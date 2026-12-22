// Nơi đọc <git-root>/.claude/aip-gate.json duy nhất cho hook, CLI và script plan-execution; không phải hook, chỉ được import.
// Có bản sao giống hệt byte ở core/skills/plan-execution/scripts/gate-file.mjs vì script đó chạy ở skills mode, nơi không có cây hook;
// sửa file này thì chép nguyên sang bản kia (test/contract/98-gate-file.contract.mjs báo lệch). Chỉ import built-in `node:`.
import { readFileSync, existsSync, realpathSync, lstatSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

// `untracked`: khoá nới quyền, chỉ có hiệu lực khi file không bị git theo dõi, vì file đã commit đến từ clone mà người dùng chưa xét.
// `any`: khoá siết hoặc trung tính, file đã commit chỉ làm hook chặt hơn hoặc đổi thông tin hiển thị.
export const GATE_KEYS = Object.freeze({
  mode: { type: 'string', trust: 'untracked' },
  autonomy: { type: 'object', trust: 'untracked' },
  allowEnvFiles: { type: 'boolean', trust: 'untracked' },
  stopGate: { type: 'boolean', trust: 'untracked' },
  exemptAgents: { type: 'array', trust: 'untracked' },
  // Mẫu như "." biến mọi lệnh thành lệnh test, tức tắt Stop gate mà không cần stopGate: false.
  testCommands: { type: 'array', trust: 'untracked' },
  // Chép file đã commit sang worktree rồi chạy aip mode full sẽ mở push và cho ghi ngoài project, nên bốn khoá full* cũng là khoá nới quyền.
  fullKeep: { type: 'array', trust: 'untracked' },
  fullRoots: { type: 'array', trust: 'untracked' },
  fullReadRoots: { type: 'array', trust: 'untracked' },
  fullPaths: { type: 'array', trust: 'untracked' },
  mcpAllow: { type: 'array', trust: 'any' },
  mcpDeny: { type: 'array', trust: 'any' },
  bootstrapInject: { type: 'boolean', trust: 'any' },
  handoffInject: { type: 'boolean', trust: 'any' },
  ledgerInject: { type: 'boolean', trust: 'any' },
  resumeWarn: { type: 'boolean', trust: 'any' },
  handoffPath: { type: 'string', trust: 'any' },
  handoffMaxAgeHours: { type: 'number', trust: 'any' },
  statusStaleMinutes: { type: 'number', trust: 'any' },
  // File đã commit chỉ tắt được một cảnh báo không chặn, không nới quyền nào.
  bashChainWarn: { type: 'boolean', trust: 'any' },
  // Hook chỉ ghi nháp handoff.md vào .aip/ (git bỏ qua) và nhắc; tắt hoặc đổi ngưỡng không nới quyền nào.
  handoffAuto: { type: 'boolean', trust: 'any' },
  handoffAutoTokens: { type: 'number', trust: 'any' },
  // Guard chỉ từ chối một lời gọi Agent thiếu model (không bao giờ ask); file đã commit chỉ bật hoặc tắt nó, không nới quyền nào.
  agentModelGuard: { type: 'string', trust: 'any' },
  agentModelTypes: { type: 'array', trust: 'any' },
  // Chỉ tắt một dòng nhắc ở SessionStart, không nới quyền nào.
  modelHint: { type: 'boolean', trust: 'any' },
  // `global`: chỉ có nghĩa ở file global; ở file project và trong scope bị bỏ qua.
  scopes: { type: 'object', trust: 'global' },
});

const gateFileOf = (root) => path.join(root, '.claude', 'aip-gate.json');

// lstat vì git nhận cả HEAD là symlink trỏ tới ref chưa có file.
const looksBare = (d) => {
  const has = (n) => existsSync(path.join(d, n));
  try { lstatSync(path.join(d, 'HEAD')); } catch { return false; }
  return has('commondir') || (has('objects') && has('refs'));
};

// Repo bare commit được như file thường nên git chạy trong đó đọc config của người tạo repo. Trả thư mục gần nhất nằm ngoài
// mọi thư mục như vậy, không phụ thuộc phiên bản git; gặp `.git` thì dừng như git (không commit được tên đó).
export function outsideBare(dir) {
  let out = path.resolve(dir);
  for (let d = out; !existsSync(path.join(d, '.git')) && path.dirname(d) !== d; d = path.dirname(d)) {
    if (looksBare(d)) out = path.dirname(d);
  }
  return out;
}

// Lớp thứ hai cho ls-files, status, log (chạy được lệnh trong config) khi outsideBare bỏ sót; git cũ hơn 2.38 bỏ qua.
export function safeGitEnv(env = process.env) {
  const n = Number(env.GIT_CONFIG_COUNT) || 0;
  return { ...env, GIT_CONFIG_COUNT: String(n + 1), [`GIT_CONFIG_KEY_${n}`]: 'safe.bareRepository', [`GIT_CONFIG_VALUE_${n}`]: 'explicit' };
}

const defaultGit = (args, cwd) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] }).trim();

// null = file thiếu hẳn; { invalid } = tồn tại nhưng không đọc/parse được hoặc không phải đối tượng; { config } = hợp lệ.
export const readGateAt = (root) => readJsonFile(gateFileOf(root));

function readJsonFile(file) {
  let raw;
  try { raw = readFileSync(file, 'utf8'); } catch (e) { return e?.code === 'ENOENT' ? null : { invalid: true }; }
  try {
    const config = JSON.parse(raw.replace(/^﻿/, ''));
    return config && typeof config === 'object' && !Array.isArray(config) ? { config } : { invalid: true };
  } catch { return { invalid: true }; }
}

// Gốc worktree trước rồi tới gốc repo chính: worktree con tạo trước khi commit file cấu hình vẫn theo project.
// Thư mục có thể chưa tồn tại (Write tạo mới) nên đi lên thư mục cha gần nhất đã có.
// Ngoài repo git: đọc thẳng <cwd>/.claude/aip-gate.json, inRepo=false (hook tự quyết bỏ qua, CLI và script vẫn đọc).
export function locateGate(cwd, { git = defaultGit } = {}) {
  let d = path.resolve(cwd || '.');
  while (!existsSync(d) && path.dirname(d) !== d) d = path.dirname(d);
  d = outsideBare(d);
  let top;
  try { top = path.resolve(git(['rev-parse', '--show-toplevel'], d)); } catch {
    // git lỗi nhưng có .git ở trên: vẫn là repo (không xác định được trạng thái theo dõi), không được coi là ngoài repo.
    let up = d;
    while (!existsSync(path.join(up, '.git')) && path.dirname(up) !== up) up = path.dirname(up);
    const found = existsSync(path.join(up, '.git'));
    const at = found ? up : d;
    return { inRepo: found, gitUnknown: found, top: at, main: null, roots: [at], ...pick(readGateAt(at), at), mainInvalid: null };
  }
  let main = null;
  try {
    const common = git(['rev-parse', '--path-format=absolute', '--git-common-dir'], d);
    // Submodule: common-dir là <cha>/.git/modules/<tên>, dirname của nó nằm trong .git của repo cha; dùng gốc của chính submodule.
    main = path.resolve(path.basename(common) === '.git' ? path.dirname(common) : top);
  } catch { /* chỉ còn gốc worktree */ }
  const roots = [...new Set([top, main].filter(Boolean))];
  const base = { inRepo: true, gitUnknown: false, top, main, roots, mainInvalid: null };
  const own = readGateAt(top);
  // File worktree hỏng vẫn che file repo chính: rơi về repo chính sẽ dùng một cấu hình mà người dùng đã cố ghi đè.
  if (own || !main || main === top) return { ...base, ...pick(own, top) };
  const fromMain = readGateAt(main);
  if (fromMain?.invalid) return { ...base, config: null, file: null, source: null, mainInvalid: gateFileOf(main) };
  return { ...base, ...(fromMain ? { config: fromMain.config, file: gateFileOf(main), source: 'main' } : pick(null, top)) };
}

function pick(state, root) {
  if (!state) return { config: null, file: null, source: null };
  if (state.invalid) return { config: null, file: gateFileOf(root), source: 'worktree-invalid' };
  return { config: state.config, file: gateFileOf(root), source: 'worktree' };
}

const trackedCache = new Map();
export const lsFiles = (dir, spec) => { execFileSync('git', ['-C', dir, 'ls-files', '--error-unmatch', '--', spec], { timeout: 3000, stdio: ['ignore', 'ignore', 'ignore'], env: safeGitEnv() }); return 0; };

// true/false khi git trả đúng exit 0/1; mọi kết quả khác (128, không có git, quá giờ, run trả không phải số) là null.
// Hỏi repo thật sự chứa file (realpath: .claude có thể là symlink hay submodule) bằng pathspec icase: FS không phân biệt hoa thường
// còn pathspec thì có, nên AIP-GATE.json đã commit vẫn được hook đọc mà ls-files thường báo chưa theo dõi.
// Symlink: file hay thư mục chứa nó là link đã commit thì đích có thể chưa theo dõi nên kiểm cả đường dẫn logic lẫn đường dẫn thật;
// một trong hai theo dõi ⇒ true, không xác định được ⇒ null. Tối đa 2 lời gọi git mỗi file.
// Có `run` (seam test) thì bỏ qua cache để đếm lời gọi xác định.
export function gateTracked(file, { run = lsFiles } = {}) {
  const useCache = run === lsFiles;
  if (useCache && trackedCache.has(file)) return trackedCache.get(file);
  const ask = (dir, name) => {
    if (outsideBare(dir) !== path.resolve(dir)) return null;
    try { const r = run(dir, `:(icase)${name}`); return r === 0 ? true : r === 1 ? false : null; } catch (e) { return e?.status === 1 ? false : null; }
  };
  const dir = path.dirname(file);
  let linkedDir = false;
  try { linkedDir = lstatSync(dir).isSymbolicLink(); } catch { /* realpath bên dưới sẽ báo null */ }
  // Thư mục chứa là link: ls-files không báo lỗi mà trả exit 1 cho đường dẫn xuyên link, nên hỏi chính mục link; link chưa commit ⇒ không đoán được ⇒ null.
  const logical = linkedDir ? (ask(path.dirname(dir), path.basename(dir)) === true ? true : null) : ask(dir, path.basename(file));
  let real;
  try { const rp = realpathSync.native(file); real = ask(path.dirname(rp), path.basename(rp)); } catch { real = null; }
  const res = logical === true || real === true ? true : logical === null || real === null ? null : false;
  if (useCache) trackedCache.set(file, res);
  return res;
}

// Khoá `untracked` chỉ trả giá trị khi file không bị theo dõi; bị theo dõi hoặc không xác định ⇒ undefined để consumer rơi về mặc định.
// Chỉ hỏi git khi khoá thật sự có trong config, nên phiên thường không tốn lần spawn nào. Cấu hình tiêm (không có `file`) coi là đáng tin.
export function trustedValue(gate, key, { tracked = gateTracked } = {}) {
  const cfg = gate?.config;
  if (!cfg || !Object.hasOwn(cfg, key)) return undefined;
  if (GATE_KEYS[key]?.trust !== 'untracked' || gate.inRepo === false || !gate.file) return cfg[key];
  return tracked(gate.file) === false ? cfg[key] : undefined;
}

const typeOf = (v) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v);

// Chỉ xét tên khoá và kiểu; miền giá trị (vd mode: "foo") để consumer coi như mặc định.
export function lintGate(config) {
  const unknown = [];
  const badType = [];
  for (const [k, v] of Object.entries(config ?? {})) {
    const meta = GATE_KEYS[k];
    if (!meta) unknown.push(k);
    else if (typeOf(v) !== meta.type) badType.push(k);
  }
  return { unknown, badType };
}

// Theo hồ sơ tài khoản, không theo HOME/USERPROFILE/CLAUDE_CONFIG_DIR: repo lạ có thể đặt các biến đó để trỏ gốc tin cậy vào chính nó.
export function globalGateFile(homedir) {
  if (homedir == null) {
    try { homedir = os.userInfo().homedir; } catch { return null; }
  }
  return homedir ? path.join(homedir, '.claude', 'aip-gate.json') : null;
}

export const normDir = (p) => {
  const n = path.resolve(p).replace(/\\/g, '/').replace(/\/+$/, '');
  return process.platform === 'win32' ? n.toLowerCase() : n;
};

export function scopeKeyError(key, value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'giá trị scope không phải đối tượng';
  if (key.startsWith('~')) return 'khoá scope bắt đầu bằng ~';
  if (/[$`]/.test(key)) return 'khoá scope chứa $ hoặc backtick';
  if (/^[\\/]{2}/.test(key)) return 'khoá scope là đường dẫn UNC';
  if (process.platform === 'win32' && !/^[A-Za-z]:[\\/]/.test(key)) return 'khoá scope thiếu ổ đĩa (hoặc dạng MSYS)';
  if (!path.isAbsolute(key)) return 'khoá scope không phải đường dẫn tuyệt đối';
  return null;
}

// Giao mcpAllow giữa các tầng rỗng phải nghĩa là "không server nào"; [] thì guard-mcp coi là không khai và cho qua mọi server.
// Ký tự NUL không thể có trong tên server nên giá trị này không khớp server nào.
export const MCP_NONE = '\u0000';

const UNION = new Set(['fullRoots', 'fullReadRoots', 'fullPaths', 'mcpDeny']);

// Tầng ưu tiên tăng dần: cấp cao nhất file global → scope chứa dir (nông → sâu) → file project (chỉ trong repo git).
// Kiểm tin cậy chạy ở đây nên config trả về không còn `file`; khoá untracked của file project bị theo dõi rơi về tầng dưới.
// Chỉ đọc file global khi được truyền `globalFile`, để thư viện và test không phụ thuộc home thật.
export function resolveLayered(dir, { git = defaultGit, tracked = gateTracked, globalFile = null } = {}) {
  const ignored = [];
  const layers = [];
  const take = (label, cfg, skip = () => null) => {
    const vals = {};
    for (const [k, v] of Object.entries(cfg)) {
      const meta = GATE_KEYS[k];
      if (!meta) continue;
      const why = skip(k) ?? (typeOf(v) !== meta.type ? `sai kiểu (cần ${meta.type})` : null);
      if (why) ignored.push({ key: k, layer: label, reason: why });
      else vals[k] = v;
    }
    layers.push({ label, vals });
  };

  let globalInvalid = null;
  const scopeLayers = [];
  const g = globalFile ? readJsonFile(globalFile) : null;
  if (g?.invalid) globalInvalid = globalFile;
  else if (g) {
    take('global', g.config, (k) => (k === 'mode' ? 'tầng global không nhận mode' : null));
    const scopes = layers[0].vals.scopes;
    delete layers[0].vals.scopes;
    const byNorm = new Map();
    for (const [key, value] of Object.entries(scopes ?? {})) {
      const why = scopeKeyError(key, value);
      if (why) { ignored.push({ key: `scopes.${key}`, layer: 'global', reason: why }); continue; }
      const n = normDir(key);
      byNorm.set(n, [...(byNorm.get(n) ?? []), key]);
    }
    const target = normDir(dir || '.');
    for (const [n, keys] of byNorm) {
      if (keys.length > 1) {
        for (const key of keys) ignored.push({ key: `scopes.${key}`, layer: 'global', reason: `khoá scope trùng sau chuẩn hoá (${keys.join(', ')})` });
      } else if (target === n || target.startsWith(`${n}/`)) {
        scopeLayers.push({ key: keys[0], depth: n.split('/').filter(Boolean).length });
      }
    }
    scopeLayers.sort((a, b) => a.depth - b.depth);
    for (const s of scopeLayers) {
      take(`scope ${s.key}`, scopes[s.key], (k) => (k === 'scopes' ? 'scopes lồng trong scope' : null));
      s.layer = layers[layers.length - 1];
    }
  }

  const project = locateGate(dir, { git });
  if (project.inRepo && project.config) {
    const label = `project ${project.file}`;
    const hasUntracked = Object.keys(project.config).some((k) => GATE_KEYS[k]?.trust === 'untracked');
    const state = hasUntracked ? tracked(project.file) : false;
    const why = state === true ? 'file project bị git theo dõi' : 'không xác định file project có bị git theo dõi';
    take(label, project.config, (k) => (k === 'scopes' ? 'scopes chỉ đọc ở file global'
      : GATE_KEYS[k]?.trust === 'untracked' && state !== false ? why : null));
  }

  const config = {};
  const sources = {};
  for (const key of Object.keys(GATE_KEYS)) {
    const has = layers.filter((l) => Object.hasOwn(l.vals, key));
    if (!has.length) continue;
    if (UNION.has(key)) {
      const out = [];
      for (const l of has) for (const v of l.vals[key]) if (typeof v !== 'string' || !out.includes(v)) out.push(v);
      config[key] = out;
      sources[key] = has.map((l) => l.label);
    } else if (key === 'mcpAllow') {
      // Tầng chỉ có phần tử sai/rỗng coi như không khai (khớp nameList của guard-mcp).
      const lists = has.map((l) => [...new Set(l.vals[key].filter((x) => typeof x === 'string').map((x) => x.trim()).filter(Boolean))]).filter((x) => x.length);
      const inter = lists.reduce((acc, l) => acc.filter((v) => l.includes(v)), lists[0] ?? []);
      config[key] = lists.length > 1 && !inter.length ? [MCP_NONE] : inter;
      sources[key] = has.map((l) => l.label);
    } else if (key === 'autonomy') {
      const out = {};
      const won = {};
      for (const l of has) for (const [f, v] of Object.entries(l.vals[key])) { out[f] = v; won[f] = l.label; }
      if (!Object.keys(out).length) continue;
      config[key] = out;
      sources[key] = has.map((l) => l.label).filter((lb) => Object.values(won).includes(lb));
    } else {
      const last = has[has.length - 1];
      config[key] = last.vals[key];
      sources[key] = [last.label];
    }
  }

  // File project hỏng hoặc git không xác định: không biết project định siết gì, nên khoá nới quyền của scope và global cũng bỏ (Ruling F1).
  if (layers.length && project.inRepo && (project.gitUnknown || project.source === 'worktree-invalid' || project.mainInvalid)) {
    for (const k of Object.keys(config)) {
      if (GATE_KEYS[k]?.trust !== 'untracked') continue;
      delete config[k];
      delete sources[k];
      ignored.push({ key: k, layer: 'project', reason: 'file project hỏng hoặc không xác định được git' });
    }
  }

  const modeScope = [...scopeLayers].reverse().find((s) => Object.hasOwn(s.layer.vals, 'mode'));
  const roots = project.inRepo ? project.roots : modeScope ? [path.resolve(modeScope.key)] : [];
  const modeSet = Boolean(modeScope) || Boolean(project.inRepo && project.file);
  return { config: layers.length ? config : null, sources, ignored, roots, inRepo: project.inRepo, project, modeSet, globalInvalid };
}
