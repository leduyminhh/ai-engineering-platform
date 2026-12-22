#!/usr/bin/env node
// Bản ghi tiến hoá của aip: đo (measure), kiểm (validate) và ghi (append) docs/requests/<request>/evol.jsonl.
// Cách dùng: evol.mjs measure <requestDir> [--workflow feature|bugfix] [--base <ref>] | evol.mjs validate <file> | evol.mjs append <requestDir> <file> --confirmed. Thoát: validate 0/1, append 0/2 (thiếu --confirmed, đường dẫn sai), 1 khi nội dung lỗi.
// Chỉ dùng built-in của Node để chạy được ở project đích mà không cài thêm gì.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { workspaceDirs, requestRoots, hardenGit } from './workspace.mjs';
import { findSecret, STRICT } from './secret-scrub.mjs';

export class UsageError extends Error {}

const TAXONOMY_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'references', 'evol-taxonomy.json');
const SEVERITY = ['critical', 'major', 'minor'];
const CONFIRM = ['đồng ý', 'sửa', 'bác'];
const ORIGIN = ['grader', 'sweep', 'eval', 'runtime'];
const CAUSE_KIND = ['skill', 'hook', 'workflow', 'template'];
const CAUSE_ID_RE = /^[a-z0-9][a-z0-9._-]*$/;
const EVIDENCE_MAX = 200;
// Sự cố từ lượt quét hoặc eval luôn là một loại cố định: bug bị review bỏ sót, hoặc eval tụt.
const ORIGIN_CATEGORY = { sweep: 'review-bo-sot', eval: 'eval-tut' };

export function loadTaxonomy(file = TAXONOMY_FILE) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const MEASURE_COUNTS = ['tasks', 'review2plus', 'rulings', 'outsideFiles', 'minorDeferred'];
// Chuỗi YYYY-MM-DD phải quay vòng đúng qua Date: loại 2026-13-40.
const isIsoDate = (s) => {
  const t = /^\d{4}-\d{2}-\d{2}$/.test(s) ? Date.parse(`${s}T00:00:00Z`) : NaN;
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s;
};

function checkMeasure(o, taxonomy) {
  if (o.schema !== 1) return 'measure: schema phải là 1';
  if (o.taxonomy !== taxonomy.version) return `measure: taxonomy phải là ${taxonomy.version}`;
  if (!['feature', 'bugfix'].includes(o.workflow)) return 'measure: workflow phải là feature hoặc bugfix';
  if (!['ledger', 'diff'].includes(o.source)) return 'measure: source phải là ledger hoặc diff';
  if (!['plugin-json', 'installed', 'none'].includes(o.versionSource)) return 'measure: versionSource sai';
  if (typeof o.skipped !== 'boolean') return 'measure: skipped phải là boolean';
  if (typeof o.request !== 'string' || !o.request) return 'measure: request phải là chuỗi không rỗng';
  if (typeof o.date !== 'string' || !isIsoDate(o.date)) return 'measure: date phải là ngày YYYY-MM-DD có thật';
  // Dòng đã đổi skipped: true là dạng người dùng bỏ qua tự rà soát; số đếm không bắt buộc ở dạng đó.
  if (!o.skipped) {
    const bad = MEASURE_COUNTS.find((k) => !Number.isInteger(o[k]) || o[k] < 0);
    if (bad) return `measure: ${bad} phải là số nguyên không âm`;
  }
  if (o.core !== null && typeof o.core !== 'string') return 'measure: core phải là chuỗi hoặc null';
  if (!isObj(o.plugins)) return 'measure: plugins phải là đối tượng';
  return null;
}

// Trả về đúng một thông điệp cho mỗi sự cố sai để lỗi không nhân lên khi một khoá sai kéo theo khoá khác.
function checkIncident(o, taxonomy) {
  const cat = taxonomy.categories.find((c) => c.id === o.category);
  if (!cat) return `incident: category "${o.category}" không có trong bảng phân loại`;
  if (o.group !== cat.group) return `incident: group phải là ${cat.group} cho loại ${cat.id}`;
  if (typeof o.id !== 'string' || !o.id) return 'incident: id phải là chuỗi không rỗng';
  if (!SEVERITY.includes(o.severity)) return `incident: severity phải thuộc ${SEVERITY.join('|')}`;
  if (!CONFIRM.includes(o.confirm)) return `incident: confirm phải thuộc ${CONFIRM.join('|')}`;
  if (typeof o.safety !== 'boolean') return 'incident: safety phải là boolean';
  if (!ORIGIN.includes(o.origin)) return `incident: origin phải thuộc ${ORIGIN.join('|')}`;
  if (ORIGIN_CATEGORY[o.origin] && o.category !== ORIGIN_CATEGORY[o.origin]) return `incident: origin ${o.origin} chỉ đi với loại ${ORIGIN_CATEGORY[o.origin]}`;
  if (!isObj(o.cause) || !CAUSE_KIND.includes(o.cause.kind)) return `incident: cause.kind phải thuộc ${CAUSE_KIND.join('|')}`;
  if (typeof o.cause.id !== 'string' || !CAUSE_ID_RE.test(o.cause.id)) return 'incident: cause.id không khớp mẫu';
  if (typeof o.evidence !== 'string' || !o.evidence) return 'incident: evidence phải là chuỗi không rỗng';
  if (o.evidence.length > EVIDENCE_MAX) return `incident: evidence dài hơn ${EVIDENCE_MAX} ký tự`;
  if (/[`\r\n]/.test(o.evidence)) return 'incident: evidence không được có backtick hay xuống dòng';
  if (typeof o.proposal !== 'string' || !o.proposal) return 'incident: proposal phải là chuỗi không rỗng';
  // Chỉ nhóm chắc chắn: nhóm rộng khớp mã commit, UUID, số phiên bản và sẽ chặn append sau khi G3 đã duyệt. Không in đoạn khớp.
  for (const field of ['evidence', 'proposal']) {
    const hit = findSecret(o[field], STRICT);
    if (hit) return `incident: ${field} chứa mẫu bí mật (${hit})`;
  }
  return null;
}

export function validateLines(lines, taxonomy) {
  const errors = [];
  let seenIncident = false;
  if (!lines.length) errors.push({ line: 1, msg: 'file rỗng: thiếu dòng measure' });
  lines.forEach((text, i) => {
    const line = i + 1;
    const err = (msg) => errors.push({ line, msg });
    let o;
    try { o = JSON.parse(text); } catch { return err('không phải JSON'); }
    if (!isObj(o)) return err('dòng phải là một đối tượng JSON');
    if (i === 0 && o.type !== 'measure') err('dòng đầu phải là measure');
    if (o.type === 'measure') {
      if (seenIncident) return err('measure đứng sau sự cố');
      const m = checkMeasure(o, taxonomy);
      if (m) err(m);
    } else if (o.type === 'incident') {
      // Sự cố ở dòng 1 đã bị báo "dòng đầu phải là measure"; không tính nó để measure ngay sau không bị báo lần hai.
      if (i > 0) seenIncident = true;
      const m = checkIncident(o, taxonomy);
      if (m) err(m);
    } else if (i > 0) err(`type "${o.type}" không hợp lệ`);
  });
  return { errors };
}

class EvolValidationError extends Error {}

// Chỉ ghi vào docs/requests/<request>/: evol.jsonl đi cùng git của project, còn .aip/ bị git-ignore nên mất khi đổi máy.
export function appendEvol({ requestDir, lines, confirmed }, taxonomy = loadTaxonomy()) {
  if (confirmed !== true) throw new UsageError('thiếu --confirmed: chỉ ghi sau khi người dùng xác nhận sự cố');
  const dir = path.resolve(requestDir);
  const norm = dir.replace(/\\/g, '/');
  if (!/\/docs\/requests\/[^/]+$/.test(norm) || norm.toLowerCase().split('/').includes('.aip')) {
    throw new UsageError(`đường dẫn phải là docs/requests/<request>, không dưới .aip: ${requestDir}`);
  }
  const { errors } = validateLines(lines, taxonomy);
  if (errors.length) throw new EvolValidationError(errors.map((e) => `dòng ${e.line}: ${e.msg}`).join('\n'));
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, 'evol.jsonl');
  try {
    // wx: ghi lần hai sẽ nhân đôi dòng measure, nên từ chối thay vì nối thêm.
    fs.writeFileSync(target, `${lines.join('\n')}\n`, { flag: 'wx' });
  } catch (e) {
    if (e?.code === 'EEXIST') throw new UsageError(`${target} đã có, không ghi đè`);
    throw e;
  }
  return { path: target };
}

// Bản chép nhỏ của parseLedger trong scripts/ledger-metrics.mjs: script cấp repo không ship trong core nên không import được;
// test/evol.test.mjs so từng số với parseLedger thật để hai bản không lệch.
const COMPLETE_RE = /^Task (\d+): complete\b(?!\?)/i;
const REVIEW_RE = /^Task (\d+): review (\d+) (compliant|issues|cannot_verify) \d+\/\d+\/\d+/;
const OUTSIDE_RE = /ngoài\s+\**Files/i;

function parseLedger(text) {
  const complete = new Set();
  const maxRound = {};
  let rulings = 0, outsideFiles = 0, minorDeferred = 0;
  for (const line of text.split(/\r\n|\r|\n/)) {
    let m;
    if ((m = COMPLETE_RE.exec(line))) complete.add(Number(m[1]));
    else if ((m = REVIEW_RE.exec(line))) maxRound[m[1]] = Math.max(maxRound[m[1]] || 0, Number(m[2]));
    else if (line.startsWith('Ruling:')) {
      rulings++;
      if (OUTSIDE_RE.test(line)) outsideFiles++;
    } else if (line.startsWith('minor (deferred)')) minorDeferred++;
  }
  const tasks = [...complete];
  return { tasks: tasks.length, review2plus: tasks.filter((n) => (maxRound[n] || 0) >= 2).length, rulings, outsideFiles, minorDeferred };
}

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MARKETPLACE = 'ai-engineering-platform';
const BASE_CANDIDATES = ['master', 'main', 'develop'];

const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
const sh = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 10000, maxBuffer: 64 * 1024 * 1024 });

function existingAncestor(p) {
  let d = path.resolve(p);
  while (!fs.existsSync(d)) { const up = path.dirname(d); if (up === d) break; d = up; }
  return d;
}

// Core: .claude-plugin/plugin.json của bản cài (đi ngược từ script), rồi .manifest.json của core khi chạy từ source.
function coreVersionFromPlugin(pluginJson) {
  if (pluginJson !== undefined) return readJson(pluginJson)?.version ?? null;
  let dir = HERE;
  for (let i = 0; i < 4; i++, dir = path.dirname(dir)) {
    const v = readJson(path.join(dir, '.claude-plugin', 'plugin.json'))?.version ?? readJson(path.join(dir, '.manifest.json'))?.version;
    if (typeof v === 'string') return v;
  }
  return null;
}

function installedVersions(installedPlugins) {
  const file = installedPlugins ?? path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'plugins', 'installed_plugins.json');
  const map = readJson(file)?.plugins;
  const out = {};
  if (!isObj(map)) return out;
  for (const [key, entries] of Object.entries(map)) {
    const [id, market] = key.split('@');
    const v = Array.isArray(entries) ? entries[0]?.version : null;
    if (market === MARKETPLACE && typeof v === 'string') out[id] = v;
  }
  return out;
}

function versions({ installedPlugins, pluginJson }) {
  const installed = installedVersions(installedPlugins);
  const { core: installedCore, ...plugins } = installed;
  const fromPlugin = coreVersionFromPlugin(pluginJson);
  const core = fromPlugin ?? installedCore ?? null;
  const versionSource = fromPlugin ? 'plugin-json' : (core || Object.keys(plugins).length ? 'installed' : 'none');
  return { core, plugins, versionSource };
}

function checkWarnings(requestDir) {
  if (!fs.existsSync(path.join(requestDir, 'design.md')) && !fs.existsSync(path.join(requestDir, 'requirement.md'))) return [];
  const script = path.join(HERE, '..', '..', 'artifact-templates', 'scripts', 'check-request.mjs');
  if (!fs.existsSync(script)) return [];
  let out = '';
  try { out = sh(process.execPath, [script, requestDir], existingAncestor(requestDir)); } catch (e) { out = String(e.stdout ?? ''); }
  // Chỉ lấy mã trong ngoặc vuông của dòng cảnh báo; tên file hay chữ trong thông điệp có thể chứa token W<số>.
  return [...new Set([...out.matchAll(/\[(W\d+)\]/g)].map((m) => m[1]))].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
}

const refExists = (cwd, ref) => { try { sh('git', ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], cwd); return true; } catch { return false; } };

// Thiếu mốc so sánh thì ném lỗi: 0/0 im lặng trông giống một bugfix không đổi gì và sẽ đi vào evol.jsonl.
function diffStats(cwd, base) {
  try { sh('git', ['rev-parse', '--is-inside-work-tree'], cwd); } catch { throw new UsageError('không ở trong repo git và không có ledger .aip/runs/<request>: không có gì để đo'); }
  if (base !== undefined && (base.startsWith('-') || !refExists(cwd, base))) throw new UsageError(`--base ${base} không phải ref có thật trong repo`);
  const ref = base ?? BASE_CANDIDATES.find((b) => refExists(cwd, b));
  if (!ref) throw new UsageError(`không thấy nhánh ${BASE_CANDIDATES.join('/')} : truyền --base <ref>`);
  let mb;
  try { mb = sh('git', ['merge-base', 'HEAD', ref], cwd).trim(); } catch { throw new UsageError(`HEAD và ${ref} không có tổ tiên chung`); }
  let files = 0, lines = 0;
  for (const row of sh('git', ['diff', '--numstat', mb], cwd).split('\n').filter(Boolean)) {
    const [a, d] = row.split('\t');
    files++;
    // Tệp nhị phân báo "-": đếm file, không đếm dòng.
    lines += (Number(a) || 0) + (Number(d) || 0);
  }
  return { filesChanged: files, linesChanged: lines };
}

// Một dòng measure cho mỗi ledger (root rồi các part); không có ledger thì một dòng lấy số đo từ diff.
export function measure({ requestDir, workflow, base, installedPlugins, pluginJson }) {
  const dir = path.resolve(requestDir);
  const cwd = existingAncestor(dir);
  // Luôn thêm plan.md: thư mục bugfix chưa tồn tại nên workspaceDirs không tự nhận ra là thư mục request.
  const plan = path.join(dir, 'plan.md');
  const { request } = workspaceDirs(plan, { cwd });
  // Part ở repo khác ghi ledger ở repo của nó.
  const found = new Map();
  for (const root of requestRoots(plan, { cwd })) {
    const runs = path.join(root, '.aip', 'runs', request);
    try {
      for (const e of fs.readdirSync(runs, { withFileTypes: true })) {
        const f = path.join(runs, e.name, 'progress.md');
        if (e.isDirectory() && !found.has(e.name) && fs.existsSync(f)) found.set(e.name, fs.readFileSync(f, 'utf8'));
      }
    } catch { /* gốc này chưa có .aip/runs của request */ }
  }
  // Ledger part có ở hai gốc: lấy gốc của repo khai ở Bảng part (nơi plan-execution ghi), như aip status.
  for (const name of found.keys()) {
    if (name === 'root') continue;
    try {
      const { main } = workspaceDirs(path.join(dir, 'parts', name, 'plan.md'), { cwd });
      const f = path.join(main, '.aip', 'runs', request, name, 'progress.md');
      if (fs.existsSync(f)) found.set(name, fs.readFileSync(f, 'utf8'));
    } catch { /* repo của part bỏ không còn: giữ bản đã tìm thấy */ }
  }
  // root đứng đầu, các part theo tên.
  const names = [...found.keys()].sort((a, b) => (a === 'root' ? -1 : b === 'root' ? 1 : a.localeCompare(b)));
  const ledgers = names.map((n) => ({ part: n === 'root' ? undefined : n, text: found.get(n) }));

  const common = {
    type: 'measure', schema: 1, taxonomy: loadTaxonomy().version, date: new Date().toISOString().slice(0, 10),
    request,
  };
  const tail = { checkWarnings: checkWarnings(dir), ...versions({ installedPlugins, pluginJson }), skipped: false };
  if (!ledgers.length) {
    return [{ ...common, workflow: workflow ?? 'bugfix', source: 'diff', tasks: 0, review2plus: 0, rulings: 0, outsideFiles: 0, minorDeferred: 0, ...diffStats(cwd, base), ...tail }];
  }
  return ledgers.map(({ part, text }) => ({
    ...common, workflow: workflow ?? 'feature', ...(part ? { part } : {}), source: 'ledger', ...parseLedger(text), ...tail,
  }));
}

const readLines = (file) => fs.readFileSync(file, 'utf8').split(/\r\n|\r|\n/).filter((l) => l.trim() !== '');

function main(argv) {
  const [cmd, ...rest] = argv;
  try {
    if (cmd === 'measure') {
      const opts = {};
      const pos = [];
      for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '--workflow' || rest[i] === '--base') {
          const v = rest[++i];
          if (v === undefined || v.startsWith('-')) throw new UsageError(`${rest[i - 1]} thiếu giá trị`);
          opts[rest[i - 1].slice(2)] = v;
        } else if (rest[i].startsWith('--')) throw new UsageError(`cờ lạ: ${rest[i]}`);
        else pos.push(rest[i]);
      }
      if (pos.length !== 1) throw new UsageError('cách dùng: evol.mjs measure <requestDir> [--workflow feature|bugfix] [--base <ref>]');
      if (opts.workflow && !['feature', 'bugfix'].includes(opts.workflow)) throw new UsageError('--workflow phải là feature hoặc bugfix');
      for (const m of measure({ requestDir: pos[0], ...opts })) console.log(JSON.stringify(m));
      return 0;
    }
    const flags = rest.filter((a) => a.startsWith('--'));
    const args = rest.filter((a) => !a.startsWith('--'));
    if (cmd === 'validate' && args.length === 1) {
      const { errors } = validateLines(readLines(args[0]), loadTaxonomy());
      for (const e of errors) console.error(`dòng ${e.line}: ${e.msg}`);
      return errors.length ? 1 : 0;
    }
    if (cmd === 'append' && args.length === 2) {
      const res = appendEvol({ requestDir: args[0], lines: readLines(args[1]), confirmed: flags.includes('--confirmed') });
      console.log(res.path);
      return 0;
    }
    throw new UsageError('cách dùng: evol.mjs measure <requestDir> | validate <file> | append <requestDir> <file> --confirmed');
  } catch (e) {
    console.error(`evol: ${e.message}`);
    return e instanceof UsageError ? 2 : 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  hardenGit();
  process.exit(main(process.argv.slice(2)));
}
