#!/usr/bin/env node
// Công cụ cho skill backend-migrate-architecture và backend-init: kiểm và xuất structure.json, ghi khối giữa marker.
// Chỉ dùng built-in của Node để chạy được ở project đích; không import cli/lib/* (file này được chép nguyên vào project).
// Dùng: structure-tool.mjs <check-structure|markdown|check-scan|check-mapping|check-placement|check-tests|render|write-block> … (exit 0 xong, 1 vi phạm, 2 sai đối số).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Các hàm cây (checkStructure … fromJson) được trang editor nhúng bằng toString(): chúng tự chứa, không dùng hằng ở ngoài thân hàm.
// Loại file mà `holds` của node được khai. Hàm checkStructure được nhúng nguyên văn vào trang editor nên phải tự chứa:
// danh sách này lặp lại ở HOLDS bên trong checkStructure, test khoá hai bản bằng nhau.
export const HOLDS_KINDS = ['mapper', 'controller', 'entity', 'repository', 'dto'];

export function checkStructure(s) {
  const HOLDS = ['mapper', 'controller', 'entity', 'repository', 'dto'];
  const STACKS = ['java', 'python'];
  const ARCHS = ['onion-ddd', 'hexagonal-ddd', 'hexagonal-cqrs', 'clean', 'layered'];
  // Tên cũ còn nhận để structure.json đã ghi không hỏng; bộ tầng kiểm theo tên mới.
  const ALIASES = { 'hexagonal-clean-cqrs': 'hexagonal-cqrs' };
  const KINDS = ['module', 'package'];
  const MAX_DEPTH = 8;
  const MAX_NODES = 500;
  const NAME_RE = /^[A-Za-z0-9._-]+$/;
  const PACKAGE_RE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$/;
  // Tầng gốc chuẩn của từng arch; thiếu hoặc đổi tên chỉ cảnh báo vì người dùng được phép tự chốt khác.
  const ROOT_LAYERS = {
    'onion-ddd': ['domain', 'application', 'infrastructure'],
    'hexagonal-ddd': ['domain', 'application', 'infrastructure'],
    'hexagonal-cqrs': ['domain', 'application', 'infrastructure'],
    clean: ['entity', 'usecase', 'adapter', 'framework'],
    layered: [],
  };
  const errors = [];
  const warnings = [];
  if (!s || typeof s !== 'object' || Array.isArray(s)) return { errors: ['structure.json phải là một object'], warnings };
  if (s.version !== 1) errors.push('version phải là 1');
  if (!STACKS.includes(s.stack)) errors.push(`stack phải là một trong ${STACKS.join('|')}`);
  const alias = typeof s.arch === 'string' && Object.hasOwn(ALIASES, s.arch) ? ALIASES[s.arch] : null;
  if (alias) warnings.push(`arch "${s.arch}" đã đổi tên thành ${alias}`);
  else if (!ARCHS.includes(s.arch)) errors.push(`arch phải là một trong ${ARCHS.join('|')}`);
  if (typeof s.basePackage !== 'string' || !PACKAGE_RE.test(s.basePackage)) errors.push('basePackage phải khớp [a-z][a-z0-9_]* nối bằng dấu chấm');
  if (!Array.isArray(s.tree) || s.tree.length === 0) {
    errors.push('tree phải là mảng node không rỗng');
    return { errors, warnings };
  }
  if (s.limits !== undefined) {
    if (!s.limits || typeof s.limits !== 'object' || Array.isArray(s.limits)) errors.push('limits phải là một object');
    else if (s.limits.maxFilesPerPackage !== undefined && !(Number.isInteger(s.limits.maxFilesPerPackage) && s.limits.maxFilesPerPackage > 0)) errors.push('limits.maxFilesPerPackage phải là số nguyên dương');
  }
  let count = 0;
  const walk = (nodes, depth, where) => {
    const seen = new Set();
    for (const n of nodes) {
      count++;
      const at = `${where}${n && typeof n.name === 'string' ? n.name : '?'}/`;
      if (!n || typeof n !== 'object') { errors.push(`${at}: node phải là object`); continue; }
      if (typeof n.name !== 'string' || !NAME_RE.test(n.name) || /^\.+$/.test(n.name)) errors.push(`${at}: tên node chỉ gồm [A-Za-z0-9._-], một đoạn thư mục, không phải dấu chấm thuần`);
      else if (seen.has(n.name)) errors.push(`${at}: trùng tên với node cùng cấp`);
      else seen.add(n.name);
      if (n.role !== undefined && typeof n.role !== 'string') errors.push(`${at}: role phải là chuỗi`);
      if (n.kind !== undefined && !KINDS.includes(n.kind)) errors.push(`${at}: kind phải là ${KINDS.join('|')}`);
      if (n.holds !== undefined && (!Array.isArray(n.holds) || n.holds.some((h) => !HOLDS.includes(h)))) errors.push(`${at}: holds phải là mảng gồm ${HOLDS.join('|')}`);
      if (depth > MAX_DEPTH) errors.push(`${at}: độ sâu vượt ${MAX_DEPTH}`);
      if (n.children !== undefined) {
        if (!Array.isArray(n.children)) errors.push(`${at}: children phải là mảng`);
        else if (depth <= MAX_DEPTH) walk(n.children, depth + 1, at);
      }
    }
  };
  walk(s.tree, 1, '');
  if (count > MAX_NODES) errors.push(`tổng ${count} node vượt ${MAX_NODES}`);

  const names = new Set();
  for (const n of s.tree) {
    if (!n || typeof n.name !== 'string') continue;
    names.add(n.name);
    if (n.kind === 'module' && Array.isArray(n.children)) for (const c of n.children) if (c && typeof c.name === 'string') names.add(c.name);
  }
  const archKey = alias ?? s.arch;
  for (const layer of Object.hasOwn(ROOT_LAYERS, archKey) ? ROOT_LAYERS[archKey] : []) {
    if (!names.has(layer)) warnings.push(`thiếu tầng gốc chuẩn "${layer}" của ${archKey}`);
  }
  return { errors, warnings };
}

export function toMarkdown(s) {
  const rows = [];
  const walk = (nodes, prefix) => {
    for (const n of nodes) {
      const p = `${prefix}${n.name}/`;
      rows.push(`| \`${p}\` | ${String(n.role ?? '').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ')} |`);
      if (Array.isArray(n.children)) walk(n.children, p);
    }
  };
  walk(s.tree, '');
  return [
    `**Stack:** ${s.stack} · **Kiến trúc:** ${s.arch} · **Base package:** \`${s.basePackage}\``,
    '',
    '| Đường dẫn | Vai trò |',
    '|---|---|',
    ...rows,
    '',
  ].join('\n');
}

export function cloneStructure(s) {
  return JSON.parse(JSON.stringify(s));
}

// Trả { list, idx } của node ở cuối path (list là mảng anh em chứa nó), hoặc null khi đường dẫn không tồn tại.
export function locateNode(s, path) {
  let list = s.tree;
  for (let i = 0; i < path.length; i++) {
    const idx = Array.isArray(list) ? list.findIndex((n) => n && n.name === path[i]) : -1;
    if (idx === -1) return null;
    if (i === path.length - 1) return { list, idx };
    list = list[idx].children;
  }
  return null;
}

export function addNode(s, parentPath, name) {
  const next = cloneStructure(s);
  let list = next.tree;
  if (parentPath.length) {
    const at = locateNode(next, parentPath);
    if (!at) throw new Error(`không tìm thấy node cha: ${parentPath.join('/')}`);
    const parent = at.list[at.idx];
    if (!Array.isArray(parent.children)) parent.children = [];
    list = parent.children;
  }
  list.push({ name });
  return next;
}

export function renameNode(s, path, newName) {
  const next = cloneStructure(s);
  const at = locateNode(next, path);
  if (!at) throw new Error(`không tìm thấy node: ${path.join('/')}`);
  at.list[at.idx].name = newName;
  return next;
}

export function removeNode(s, path) {
  const next = cloneStructure(s);
  const at = locateNode(next, path);
  if (!at) throw new Error(`không tìm thấy node: ${path.join('/')}`);
  at.list.splice(at.idx, 1);
  return next;
}

export function setRole(s, path, role) {
  const next = cloneStructure(s);
  const at = locateNode(next, path);
  if (!at) throw new Error(`không tìm thấy node: ${path.join('/')}`);
  if (role) at.list[at.idx].role = role;
  else delete at.list[at.idx].role;
  return next;
}

export function toJson(s) {
  return `${JSON.stringify(s, null, 2)}\n`;
}

export function fromJson(text) {
  return JSON.parse(text);
}

export function writeBlock(file, blockName, text) {
  if (!/^[a-z][a-z0-9-]*$/.test(blockName)) throw new Error(`tên khối không hợp lệ: ${blockName}`);
  if (/<!--\s*aip:[a-z0-9-]+\s+(?:begin|end)\s*-->/.test(text)) throw new Error('nội dung khối chứa marker aip, từ chối để không làm hỏng khối');
  const begin = `<!-- aip:${blockName} begin -->`;
  const end = `<!-- aip:${blockName} end -->`;
  const block = `${begin}\n${text.replace(/\r\n/g, '\n').replace(/\n+$/, '')}\n${end}`;
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const b = old.indexOf(begin);
  const e = old.indexOf(end);
  let out;
  if (b === -1 && e === -1) {
    out = old === '' ? `${block}\n` : `${old.endsWith('\n') ? old : `${old}\n`}\n${block}\n`;
  } else if (b === -1 || e === -1 || e < b || old.indexOf(begin, b + 1) !== -1 || old.indexOf(end, e + 1) !== -1) {
    throw new Error(`marker của khối "${blockName}" trong ${file} bị hỏng (thiếu, trùng hoặc sai thứ tự); sửa tay rồi chạy lại`);
  } else {
    out = old.slice(0, b) + block + old.slice(e + end.length);
  }
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  fs.writeFileSync(file, out);
}

const SCAN_H2 = ['Tóm tắt', 'Module và package', 'Tầng và chiều phụ thuộc', 'Framework và thư viện chính', 'Điểm vào', 'Test', 'Điểm không chắc'];
const SCAN_MAX_LINES = 150;

// Chỉ chuỗi backtick có "/" mới là đường dẫn cần kiểm; tên file trần và URL không bị kiểm vì scan đúng vẫn chứa chúng.
// Hậu tố ":dòng" hay ":từ-đến" được bỏ trước khi kiểm vì khuôn scan yêu cầu trích file:dòng.
export function checkScan(text, rootDir) {
  const errors = [];
  const lines = text.replace(/\r\n/g, '\n').replace(/\n+$/, '').split('\n');
  if (lines.length > SCAN_MAX_LINES) errors.push(`scan.md có ${lines.length} dòng, vượt ${SCAN_MAX_LINES}`);
  if (!/^mode: (existing|greenfield)$/.test(lines[0])) errors.push('dòng đầu phải là "mode: existing" hoặc "mode: greenfield"');
  const h2 = lines.filter((l) => l.startsWith('## ')).map((l) => l.slice(3).trim());
  for (const want of SCAN_H2) if (!h2.includes(want)) errors.push(`thiếu mục "## ${want}"`);
  if (SCAN_H2.every((w) => h2.includes(w)) && h2.filter((h) => SCAN_H2.includes(h)).join('|') !== SCAN_H2.join('|')) errors.push(`các mục "##" phải đúng thứ tự: ${SCAN_H2.join(' → ')}`);
  const root = path.resolve(rootDir);
  const seen = new Set();
  for (const m of text.matchAll(/`([^`\n]+)`/g)) {
    const p = m[1];
    if (!p.includes('/') || /[\s*<>]/.test(p) || p.includes('://') || seen.has(p)) continue;
    seen.add(p);
    const abs = path.resolve(root, p.replace(/:\d+(-\d+)?$/, ''));
    const rel = path.relative(root, abs);
    if (rel.startsWith('..') || path.isAbsolute(rel)) errors.push(`đường dẫn nằm ngoài root: ${p}`);
    else if (!fs.existsSync(abs)) errors.push(`đường dẫn không tồn tại dưới root: ${p}`);
  }
  return { errors };
}

const MAP_COLS = ['Cũ', 'Mới', 'Hành động (a/b/c)', 'Lô', 'Test khoá', 'Trạng thái'];
const MAP_MAX_PER_LOT = 15;

export function checkMapping(text) {
  const errors = [];
  const cells = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  // Mọi khối dòng "|" đều là bảng mapping (mỗi lô có thể một bảng); lô được đếm gộp qua các khối để không né hạn mức.
  const blocks = [];
  lines.forEach((l, i) => {
    if (!l.trim().startsWith('|')) return;
    if (i === 0 || !lines[i - 1].trim().startsWith('|')) blocks.push([]);
    blocks[blocks.length - 1].push({ at: i + 1, c: cells(l) });
  });
  if (!blocks.length) return { errors: ['không tìm thấy bảng Markdown'] };
  const perLot = new Map();
  for (const table of blocks) {
    const head = table[0].c;
    const missing = MAP_COLS.filter((c) => !head.includes(c));
    if (head.length !== MAP_COLS.length || MAP_COLS.some((c, i) => head[i] !== c)) {
      errors.push(`dòng ${table[0].at}: bảng phải có đúng sáu cột theo thứ tự: ${MAP_COLS.join(' | ')}${missing.length ? ` (thiếu: ${missing.join(', ')})` : ''}`);
      continue;
    }
    for (const { at, c } of table.slice(1)) {
      if (c.every((x) => /^:?-+:?$/.test(x))) continue;
      if (c.length !== MAP_COLS.length) { errors.push(`dòng ${at}: có ${c.length} cột, cần ${MAP_COLS.length}`); continue; }
      if (!/^[abc]$/.test(c[2])) errors.push(`dòng ${at}: hành động phải là a, b hoặc c, nhận "${c[2]}"`);
      if (!c[0] || !c[1] || !c[3]) errors.push(`dòng ${at}: cột Cũ, Mới và Lô không được để trống`);
      perLot.set(c[3], (perLot.get(c[3]) || 0) + 1);
    }
  }
  for (const [lot, n] of perLot) if (n > MAP_MAX_PER_LOT) errors.push(`lô "${lot}" có ${n} hàng, vượt ${MAP_MAX_PER_LOT}`);
  return { errors };
}

const PAGE_FUNCTIONS = [checkStructure, toMarkdown, cloneStructure, locateNode, addNode, renameNode, removeNode, setRole, toJson, fromJson];
const TEMPLATE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'editor.template.html');

export function renderEditor(structure) {
  const { errors } = checkStructure(structure);
  if (errors.length) throw new Error(`structure.json không hợp lệ:\n${errors.join('\n')}`);
  // Thoát "<" thành < để ghi chú vai trò chứa </script> không đóng thẻ dữ liệu; JSON.parse đọc lại nguyên vẹn.
  const json = JSON.stringify(structure).replace(/</g, '\\u003c');
  const fns = PAGE_FUNCTIONS.map((f) => f.toString()).join('\n\n');
  // Một lượt thay cho cả hai chỗ giữ: dữ liệu người dùng chứa tên chỗ giữ kia cũng không bị thay lần hai.
  return fs.readFileSync(TEMPLATE, 'utf8').replace(/__STRUCTURE_JSON__|__PAGE_FUNCTIONS__/g, (m) => (m === '__STRUCTURE_JSON__' ? json : fns));
}

// Ghi qua file tạm rồi đổi tên để trình duyệt đang mở không thấy file dở; EPERM (Windows, file đang mở) thì ghi thẳng.
function writeAtomic(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, content);
  try { fs.renameSync(tmp, file); } catch (e) {
    fs.rmSync(tmp, { force: true });
    if (e.code !== 'EPERM') throw e;
    fs.writeFileSync(file, content);
  }
}

function ensureAipIgnore(file) {
  const parts = path.resolve(file).split(path.sep);
  const i = parts.lastIndexOf('.aip');
  if (i === -1) return;
  const gi = path.join(parts.slice(0, i + 1).join(path.sep), '.gitignore');
  if (!fs.existsSync(gi)) fs.writeFileSync(gi, '*\n');
}

const SKIP_DIRS = new Set(['target', 'build', 'generated-sources', 'node_modules', '.git', '__pycache__', 'venv', '.venv']);
// Thư mục test trong package gốc (Python để tests cạnh code); Java chỉ quét src/main/java nên ít gặp.
const TEST_DIRS = new Set(['test', 'tests']);
const SKIP_FILES = new Set(['package-info.java', '__init__.py', '__main__.py']);
const isDir = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
const subdirs = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)); } catch { return []; } };

// Thư mục package gốc theo basePackage: Java là src/main/java/<basePackage> của từng module Maven (module = thư mục chứa src, sâu ≤ 6),
// Python là <root>/<basePackage> hoặc <root>/src/<basePackage>. mod là các thư mục từ root tới module, khớp node kind module của cây.
// set là bộ nguồn: 'main' cho mã, 'test' cho test Java (Python tự tìm thư mục test ở findTestDirs).
export function findSrcDirs(structure, root, set = 'main') {
  const rel = structure.basePackage.split('.');
  const out = [];
  if (structure.stack === 'python') {
    for (const base of [[], ['src']]) {
      const dir = path.join(root, ...base, ...rel);
      if (isDir(dir)) out.push({ dir, mod: [] });
    }
    return out;
  }
  const walk = (dir, mod, depth) => {
    for (const e of subdirs(dir)) {
      // Thư mục ẩn (.claude/worktrees/<slug>, .idea…) chứa bản sao nguồn, quét vào sẽ báo PL1 giả.
      if (!e.isDirectory() || SKIP_DIRS.has(e.name) || e.name.startsWith('.')) continue;
      const sub = path.join(dir, e.name);
      if (e.name === 'src') {
        const p = path.join(sub, set, 'java', ...rel);
        if (isDir(p)) out.push({ dir: p, mod });
      } else if (depth < 6) walk(sub, [...mod, e.name], depth + 1);
    }
  };
  walk(root, [], 0);
  return out;
}

// --src: nếu đường dẫn nằm trong <module>/src/main/java thì module là các đoạn trước `src`, để node kind module vẫn khớp.
function srcDirOf(root, given, set = 'main') {
  const dir = path.resolve(root, given);
  const parts = path.relative(root, dir).split(path.sep);
  const i = parts.findIndex((p, k) => p === 'src' && parts[k + 1] === set && parts[k + 2] === 'java');
  return { dir, mod: i > 0 ? parts.slice(0, i) : [] };
}

// Hậu tố → loại file cho PL2 (cố định, nhỏ; hậu tố ngoài bảng không kiểm).
export const SUFFIX_KIND = [['MapperImpl', 'mapper'], ['Mapper', 'mapper'], ['Controller', 'controller'], ['Entity', 'entity'], ['Repository', 'repository'], ['Request', 'dto'], ['Response', 'dto'], ['Dto', 'dto']];
const PY_FILE_KIND = { 'mapper.py': 'mapper', 'router.py': 'controller' };
const kindOf = (file, stack) => (stack === 'python' ? PY_FILE_KIND[file] : (SUFFIX_KIND.find(([suf]) => file.slice(0, -'.java'.length).endsWith(suf)) || [])[1]);

// Hàm tra node theo các đoạn package, dùng chung cho PL1 và T2.
// Cây không có node module thì tầng khai ở gốc dù đĩa chia module; project một module ở gốc mà cây bọc trong node module thì thử từng module.
function nodeLookup(structure, mod) {
  const find = (segs) => {
    let nodes = structure.tree;
    let n = null;
    for (const name of segs) {
      n = (nodes || []).find((x) => x.name === name);
      if (!n) return null;
      nodes = n.children;
    }
    return n;
  };
  const mods = structure.tree.filter((n) => n.kind === 'module');
  return (segs) => find([...mod, ...segs])
    || (!mods.length && find(segs))
    || (!mod.length && mods.map((m) => find([m.name, ...segs])).find(Boolean))
    || null;
}

// PL1 (lỗi): thư mục con của package gốc có file nguồn phải ứng với một node; file ở gốc package không bị kiểm.
// PL2 (lỗi): node có holds thì loại file nhận diện được theo hậu tố phải nằm trong holds. PL3 (cảnh báo): số file của một package vượt limits.maxFilesPerPackage.
// only (tập đường dẫn tương đối từ root) giới hạn PL1–PL3 vào file đó; before là structure.json tại ref để PL4 (cảnh báo node mới thiếu role) tìm node mới.
export function checkPlacement(structure, { root, srcDirs, only, before }) {
  const errors = [];
  const warnings = [];
  const ext = structure.stack === 'python' ? '.py' : '.java';
  const max = structure.limits && structure.limits.maxFilesPerPackage;
  const rel = (p) => path.relative(root, p).split(path.sep).join('/');
  for (const { dir, mod } of srcDirs) {
    const nodeOf = nodeLookup(structure, mod);
    const walk = (d, segs) => {
      const entries = subdirs(d);
      const files = entries.filter((e) => !e.isDirectory() && e.name.endsWith(ext) && !SKIP_FILES.has(e.name));
      const checked = only ? files.filter((e) => only.has(rel(path.join(d, e.name)))) : files;
      if (segs.length && checked.length) {
        const node = nodeOf(segs);
        for (const e of checked) {
          if (!node) { errors.push(`${rel(path.join(d, e.name))}: package chưa khai trong structure.json`); continue; }
          const kind = node.holds && kindOf(e.name, structure.stack);
          if (kind && !node.holds.includes(kind)) errors.push(`${rel(path.join(d, e.name))}: loại ${kind} không nằm trong holds [${node.holds.join(', ')}] của node ${segs.join('/')}`);
        }
        if (node && max && files.length > max) warnings.push(`${rel(d)}: ${files.length} file vượt limits.maxFilesPerPackage ${max} (calc: ${files.length} - ${max} = ${files.length - max} file vượt)`);
      }
      for (const e of entries) if (e.isDirectory() && !SKIP_DIRS.has(e.name) && !TEST_DIRS.has(e.name)) walk(path.join(d, e.name), [...segs, e.name]);
    };
    walk(dir, []);
  }
  // Bản tại ref sai hình dạng thì bỏ PL4 như khi không có bản cũ, không để lỗi cấu trúc cũ làm sập lệnh.
  const wellFormed = (nodes) => Array.isArray(nodes) && nodes.every((n) => n && typeof n.name === 'string' && (n.children === undefined || wellFormed(n.children)));
  if (before && wellFormed(before.tree)) {
    const paths = (nodes, pre = []) => (nodes || []).flatMap((n) => [{ p: [...pre, n.name].join('/'), n }, ...paths(n.children, [...pre, n.name])]);
    const old = new Set(paths(before.tree).map((x) => x.p));
    for (const { p, n } of paths(structure.tree)) if (!old.has(p) && !n.role) warnings.push(`${p}: node mới (không có ở bản tại ref) thiếu role`);
  }
  return { errors, warnings };
}

// Thư mục test package gốc: Java là src/test/java/<basePackage> của từng module Maven; Python là <root>/tests (phản chiếu src/<basePackage>).
export function findTestDirs(structure, root) {
  if (structure.stack !== 'python') return findSrcDirs(structure, root, 'test');
  const dir = path.join(root, 'tests');
  return isDir(dir) ? [{ dir, mod: [] }] : [];
}

// Gói test ArchUnit không có ở mã nguồn nên không có node để khai; chỉ miễn T2, T1 vẫn áp.
const TEST_ONLY_PKGS = ['architecture'];

// T1 (lỗi): file *IT.java (Python: dưới tests/integration) nằm trong gói lõi vì test cần dependency thật không được đặt ở lõi.
// T2 (lỗi): file test nằm dưới gói không có node trong structure.json (cùng cách tra node với PL1); file ở gốc test package không bị kiểm.
// Chỉ đọc đường dẫn. Python: đường dẫn là tests/<unit|integration>/<basePackage>/<gói>/test_*.py, hai đoạn đầu được bỏ nếu có.
export function checkTests(structure, { root, testDirs }) {
  const errors = [];
  const python = structure.stack === 'python';
  const core = structure.arch === 'clean' ? ['entity', 'usecase'] : structure.arch === 'layered' ? [] : ['domain', 'application'];
  const base = structure.basePackage.split('.');
  const isTest = (name) => (python ? /^test_.*\.py$/.test(name) : name.endsWith('.java') && !SKIP_FILES.has(name));
  const rel = (p) => path.relative(root, p).split(path.sep).join('/');
  for (const { dir, mod } of testDirs) {
    const nodeOf = nodeLookup(structure, mod);
    const walk = (d, segs) => {
      const entries = subdirs(d);
      for (const e of entries.filter((x) => !x.isDirectory() && isTest(x.name))) {
        let pkg = segs;
        let integration = !python && e.name.endsWith('IT.java');
        if (python) {
          if (pkg[0] === 'unit' || pkg[0] === 'integration') { integration = pkg[0] === 'integration'; pkg = pkg.slice(1); }
          if (base.every((b, i) => pkg[i] === b)) pkg = pkg.slice(base.length);
        }
        if (!pkg.length) continue;
        const why = [];
        if (integration && core.includes(pkg[0])) why.push(`test integration (${python ? 'tests/integration' : '*IT'}) không được nằm trong gói lõi ${pkg[0]}`);
        if (!(!python && TEST_ONLY_PKGS.includes(pkg[0])) && !nodeOf(pkg)) why.push(`gói ${pkg.join('/')} chưa khai trong structure.json`);
        if (why.length) errors.push(`${rel(path.join(d, e.name))}: ${why.join('; ')}`);
      }
      for (const e of entries) if (e.isDirectory() && !SKIP_DIRS.has(e.name)) walk(path.join(d, e.name), [...segs, e.name]);
    };
    walk(dir, []);
  }
  return { errors };
}

// Lý do một lệnh git thất bại; spawnSync để stderr rỗng khi lỗi spawn, quá maxBuffer hoặc bị signal.
export const gitFailure = (r) => (r.error ? String(r.error.code || r.error.message) : r.signal ? `bị dừng bởi tín hiệu ${r.signal}` : (r.stderr || '').trim());

// Danh sách file thêm hoặc đổi tên so với ref (gồm file đã add chưa commit và file chưa track) và bản structure.json tại ref.
// Ref hoặc kho git sai thì trả err để lệnh exit 2, không nuốt lỗi.
function sinceInfo(root, ref, structureFile) {
  // maxBuffer lớn: repo nhiều file chưa track làm ls-files vượt mặc định 1 MiB.
  const run = (...a) => spawnSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const inside = run('rev-parse', '--is-inside-work-tree');
  if (inside.error) return { err: `--since cần git nhưng không chạy được: ${inside.error.message}` };
  if (inside.status !== 0) return { err: `--since cần kho git: ${root} không nằm trong kho git` };
  if (run('rev-parse', '--verify', '--quiet', `${ref}^{commit}`).status !== 0) return { err: `--since: không có ref ${ref}` };
  const diff = run('diff', '--name-status', '-z', '-M', '--relative', ref, '--');
  const others = run('ls-files', '-z', '--others', '--exclude-standard');
  const failed = [diff, others].find((x) => x.status !== 0);
  if (failed) return { err: `--since: git lỗi: ${gitFailure(failed)}` };
  const files = new Set(others.stdout.split('\0').filter(Boolean));
  const tok = diff.stdout.split('\0');
  for (let i = 0; i < tok.length - 1;) {
    const st = tok[i];
    const two = st[0] === 'R' || st[0] === 'C';
    if (st[0] === 'A' || two) files.add(tok[i + (two ? 2 : 1)]);
    i += two ? 3 : 2;
  }
  let before = null;
  const rel = path.relative(path.resolve(root), path.resolve(structureFile)).split(path.sep).join('/');
  if (!rel.startsWith('..')) {
    const shown = run('show', `${ref}:${run('rev-parse', '--show-prefix').stdout.trim()}${rel}`);
    if (shown.status === 0) { try { before = JSON.parse(shown.stdout); } catch { before = null; } }
  }
  return { files, before };
}

function readJson(file) {
  let raw;
  try { raw = fs.readFileSync(file, 'utf8'); } catch (e) { return { usage: `không đọc được ${file}: ${e.message}` }; }
  try { return { value: JSON.parse(raw) }; } catch (e) { return { invalid: `${file} không phải JSON hợp lệ: ${e.message}` }; }
}

function flag(args, name) {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
}

// Phần đọc đối số chung của check-placement và check-tests; trả { code, err } khi dừng, ngược lại { r, root, srcDirs }.
function loadProject(args, usage, what, discover, set) {
  const root = flag(args, '--root');
  if (!args[0] || args[0].startsWith('--') || !root) return { code: 2, err: usage };
  const r = readJson(args[0]);
  if (r.usage) return { code: 2, err: r.usage };
  if (r.invalid) return { code: 1, err: r.invalid };
  const bad = checkStructure(r.value).errors;
  if (bad.length) return { code: 1, err: bad.map((x) => `LỖI ${x}`).join('\n') };
  if (!isDir(root)) return { code: 2, err: `--root không tồn tại: ${root}` };
  const given = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] !== '--src') continue;
    if (!args[i + 1] || args[i + 1].startsWith('--')) return { code: 2, err: usage };
    given.push(args[++i]);
  }
  const srcDirs = given.length ? given.map((x) => srcDirOf(root, x, set)) : discover(r.value, root);
  const missing = srcDirs.find((x) => !isDir(x.dir));
  if (missing) return { code: 2, err: `--src không phải thư mục: ${missing.dir}` };
  if (!srcDirs.length) return { code: 2, err: `không tìm thấy thư mục ${what} của ${r.value.basePackage} dưới ${root}; chỉ định bằng --src <thư mục ${what === 'test' ? 'test ' : ''}package gốc>` };
  return { r, root, srcDirs };
}

const COMMANDS = {
  'check-structure'(args) {
    if (!args[0]) return { code: 2, err: 'dùng: check-structure <structure.json>' };
    const r = readJson(args[0]);
    if (r.usage) return { code: 2, err: r.usage };
    if (r.invalid) return { code: 1, err: r.invalid };
    const { errors, warnings } = checkStructure(r.value);
    const err = [...errors.map((x) => `LỖI ${x}`), ...warnings.map((x) => `CẢNH BÁO ${x}`)].join('\n');
    return errors.length ? { code: 1, err } : { code: 0, out: 'structure.json hợp lệ\n', err };
  },
  markdown(args) {
    if (!args[0]) return { code: 2, err: 'dùng: markdown <structure.json>' };
    const r = readJson(args[0]);
    if (r.usage) return { code: 2, err: r.usage };
    if (r.invalid) return { code: 1, err: r.invalid };
    const { errors } = checkStructure(r.value);
    if (errors.length) return { code: 1, err: errors.map((x) => `LỖI ${x}`).join('\n') };
    return { code: 0, out: toMarkdown(r.value) };
  },
  'check-placement'(args) {
    const usage = 'dùng: check-placement <structure.json> --root <thư mục project> [--src <thư mục package gốc>]… [--since <ref>]';
    const p = loadProject(args, usage, 'nguồn', (s, root) => findSrcDirs(s, root), 'main');
    if (p.code) return p;
    const { r, root, srcDirs } = p;
    let only;
    let before;
    const at = args.indexOf('--since');
    if (at !== -1) {
      if (!args[at + 1] || args[at + 1].startsWith('--')) return { code: 2, err: usage };
      const info = sinceInfo(root, args[at + 1], args[0]);
      if (info.err) return { code: 2, err: info.err };
      ({ files: only, before } = info);
    }
    const { errors, warnings } = checkPlacement(r.value, { root, srcDirs, only, before });
    const err = [...errors.map((x) => `LỖI ${x}`), ...warnings.map((x) => `CẢNH BÁO ${x}`)].join('\n');
    return errors.length ? { code: 1, err } : { code: 0, out: 'vị trí file hợp lệ\n', err };
  },
  'check-tests'(args) {
    const usage = 'dùng: check-tests <structure.json> --root <thư mục project> [--src <thư mục test package gốc>]…';
    const p = loadProject(args, usage, 'test', findTestDirs, 'test');
    if (p.code) return p;
    const { errors } = checkTests(p.r.value, { root: p.root, testDirs: p.srcDirs });
    return errors.length ? { code: 1, err: errors.map((x) => `LỖI ${x}`).join('\n') } : { code: 0, out: 'vị trí test hợp lệ\n' };
  },
  'check-scan'(args) {
    const root = flag(args, '--root');
    if (!args[0] || args[0].startsWith('--') || !root) return { code: 2, err: 'dùng: check-scan <scan.md> --root <thư mục project>' };
    let text;
    try { text = fs.readFileSync(args[0], 'utf8'); } catch (e) { return { code: 2, err: `không đọc được ${args[0]}: ${e.message}` }; }
    if (!fs.existsSync(root)) return { code: 2, err: `--root không tồn tại: ${root}` };
    const { errors } = checkScan(text, root);
    return errors.length ? { code: 1, err: errors.map((x) => `LỖI ${x}`).join('\n') } : { code: 0, out: 'scan.md hợp lệ\n' };
  },
  render(args) {
    const out = flag(args, '--out');
    if (!args[0] || args[0].startsWith('--') || !out) return { code: 2, err: 'dùng: render <structure.json> --out <editor.html>' };
    const r = readJson(args[0]);
    if (r.usage) return { code: 2, err: r.usage };
    if (r.invalid) return { code: 1, err: r.invalid };
    let html;
    try { html = renderEditor(r.value); } catch (e) { return { code: 1, err: e.message }; }
    writeAtomic(out, html);
    ensureAipIgnore(out);
    return { code: 0, out: `đã ghi ${out}\n` };
  },
  'check-mapping'(args) {
    if (!args[0]) return { code: 2, err: 'dùng: check-mapping <mapping.md>' };
    let text;
    try { text = fs.readFileSync(args[0], 'utf8'); } catch (e) { return { code: 2, err: `không đọc được ${args[0]}: ${e.message}` }; }
    const { errors } = checkMapping(text);
    return errors.length ? { code: 1, err: errors.map((x) => `LỖI ${x}`).join('\n') } : { code: 0, out: 'mapping.md hợp lệ\n' };
  },
  'write-block'(args) {
    const [file] = args;
    const name = flag(args, '--block');
    const from = flag(args, '--from');
    if (!file || file.startsWith('--') || !name || !from) return { code: 2, err: 'dùng: write-block <file> --block <tên> --from <file nội dung> [--max-lines <n>]' };
    let text;
    try { text = fs.readFileSync(from, 'utf8'); } catch (e) { return { code: 2, err: `không đọc được ${from}: ${e.message}` }; }
    const max = flag(args, '--max-lines');
    if (args.includes('--max-lines')) {
      const lines = text.replace(/\r\n/g, '\n').replace(/\n+$/, '').split('\n').length;
      if (!(Number(max) > 0)) return { code: 2, err: '--max-lines phải là số dương' };
      if (lines > Number(max)) return { code: 1, err: `khối có ${lines} dòng, vượt ${max}` };
    }
    try { writeBlock(file, name, text); } catch (e) { return { code: 1, err: e.message }; }
    return { code: 0, out: `đã ghi khối "${name}" vào ${file}\n` };
  },
};

function main(argv) {
  const [cmd, ...args] = argv;
  const run = Object.hasOwn(COMMANDS, cmd) ? COMMANDS[cmd] : undefined;
  if (!run) {
    process.stderr.write(`dùng: structure-tool.mjs <${Object.keys(COMMANDS).join('|')}> …\n`);
    return 2;
  }
  const r = run(args);
  if (r.out) process.stdout.write(r.out);
  if (r.err) process.stderr.write(`${r.err}\n`);
  return r.code;
}

// realpath vì skill được cài qua symlink/junction: so đường dẫn thô thì CLI thành no-op exit 0.
const isMain = (() => {
  try { return !!process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href; } catch { return false; }
})();
if (isMain) process.exitCode = main(process.argv.slice(2));
