#!/usr/bin/env node
// Mốc eval: đọc report của `claude plugin eval` (qua scripts/eval-run.mjs) và ghi evals/baseline/<plugin>.json. Zero-dependency.
// Dùng: node scripts/eval-baseline.mjs record --plugin <id> [--from <report.json>…] [--model <id>]
//       node scripts/eval-baseline.mjs compare --plugin <id> [--from <report.json>…] [--rerun <report.json>…] [--cases <list.json>]   (exit 0 đạt, 2 cần chạy lại, 1 trượt)
//       node scripts/eval-baseline.mjs delta --plugin <id>   (exit 0 có case tách hai arm, 1 không có)
//       node scripts/eval-baseline.mjs coverage   (exit 0 mọi đích đủ 3 case, 1 còn thiếu); lỗi dùng lệnh thoát 3
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter, loadPlugins, loadCore, loadWorkflows, loadPublished } from '../cli/lib/plugins.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_TAGS = ['cross-plugin', 'linux-only'];
// Report của claude plugin eval không ghi model judge; runner không đổi --judge-model nên dùng mặc định của CLI.
const JUDGE_MODEL = 'haiku (mặc định)';

export function readCaseMeta(evalDir) {
  const out = {};
  for (const e of fs.readdirSync(evalDir, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name === 'results') continue;
    const pf = path.join(evalDir, e.name, 'prompt.md');
    if (!fs.existsSync(pf)) continue;
    const tags = parseFrontmatter(fs.readFileSync(pf, 'utf8')).meta.tags;
    const list = Array.isArray(tags) ? tags.map(String) : [];
    const skillTag = list.find((t) => t.startsWith('skill-'));
    const kind = list.includes('hook-policy') ? 'hook-policy' : list.includes('trigger') ? 'trigger' : 'behavior';
    out[e.name] = { skill: skillTag ? skillTag.slice('skill-'.length) : null, kind, tags: list, skillPatterns: skillGraderPatterns(path.join(evalDir, e.name, 'graders')) };
  }
  return out;
}

// input_match của các grader `tool_used: Skill` (chuỗi rỗng = grader không giới hạn skill).
function skillGraderPatterns(gdir) {
  if (!fs.existsSync(gdir)) return [];
  return fs.readdirSync(gdir).filter((f) => f.endsWith('.md'))
    .map((f) => parseFrontmatter(fs.readFileSync(path.join(gdir, f), 'utf8')).meta)
    .filter((g) => g.type === 'tool_used' && g.tool === 'Skill')
    .map((g) => (g.input_match == null ? '' : String(g.input_match)));
}

export function readAllCaseMeta(evalsDir) {
  const out = {};
  for (const e of fs.readdirSync(evalsDir, { withFileTypes: true })) if (e.isDirectory() && e.name !== 'baseline') out[e.name] = readCaseMeta(path.join(evalsDir, e.name));
  return out;
}

// Đích đo: skill plugin đã published, skill core (plan-execution đo ở evals/workflows vì runner chép nó vào lượt chạy workflows) và workflow.
export function evalTargets() {
  const pub = loadPublished();
  const out = [];
  const add = (dir, s) => { if (!s.id.endsWith('-principles')) out.push({ dir, skill: s.id, dmi: s.passthrough?.['disable-model-invocation'] === true }); };
  for (const p of loadPlugins()) {
    const allow = pub ? pub[p.id] : '*';
    if (!allow) continue;
    for (const s of p.stages) if (allow === '*' || allow.includes(`${p.id}/${s.id}`)) add(p.id, s);
  }
  for (const s of loadCore().stages) add(s.id === 'plan-execution' ? 'workflows' : 'core', s);
  for (const s of loadWorkflows().stages) add('workflows', s);
  return out;
}

const matchesSkill = (pattern, id) => pattern === '' || [`"skill": "${id}"`, `"skill":"${id}"`].some((s) => new RegExp(pattern).test(s));

export function coverage({ targets, cases, exempt = [] }) {
  const exemptSet = new Set(exempt.map((e) => e.skill));
  const missing = [];
  for (const t of targets) {
    const own = Object.values(cases[t.dir] ?? {}).filter((c) => c.skill === t.skill && !SKIP_TAGS.some((x) => c.tags.includes(x)));
    const hasSkillGrader = exemptSet.has(t.skill) || own.some((c) => c.skillPatterns.some((p) => matchesSkill(p, t.skill)));
    const need = Math.max(0, 3 - own.length);
    if (need || !hasSkillGrader) missing.push({ dir: t.dir, skill: t.skill, have: own.length, need, noSkillGrader: !hasSkillGrader });
  }
  return { exitCode: missing.length ? 1 : 0, missing, exempt: exempt.filter((e) => targets.some((t) => t.skill === e.skill)) };
}

// claude plugin eval 2.1.333 ghi model của --model ở suite.modelOverride (spike T0a); report cũ không có trường nào.
const reportModel = (r) => r.model ?? r.suite?.modelOverride ?? r.suite?.model ?? null;

// Report sau thắng report trước theo tên case; mỗi case giữ thời điểm và phiên bản của report chứa nó.
export function mergeReports(reports) {
  const out = new Map();
  for (const r of reports) {
    for (const c of r.cases ?? []) {
      out.set(c.name ?? c.id, { case: c, ranAt: r.startedAt ?? null, claudeVersion: r.claudeVersion ?? null, model: reportModel(r) });
    }
  }
  return out;
}

// Run lỗi (CLI thoát) hoặc bị bỏ grader trả phí vì chạm --max-cost-usd thì `passed` chỉ phản ánh một phần grader, nên tính fail.
const brokenRun = (r) => r.error != null || r.skippedPaidGraders === true;

function armStats(runs = []) {
  const errors = runs.filter(brokenRun).length;
  const pass = runs.filter((r) => r.passed === true && !brokenRun(r)).length;
  return { pass, n: runs.length, errors };
}

// Report `partial` là lượt bị ngắt (chạm --max-cost-usd hoặc thoát sớm): case chưa chạy vắng mặt, case đã chạy vẫn dùng được.
export const partialReports = (reports) => reports.filter((r) => r.partial === true).length;

export const missingCases = (caseMeta, baseline) => Object.keys(caseMeta).filter((name) => !(name in baseline.cases));

// run.costUsd của report đã gồm judgeCostUsd; cộng thêm là tính judge hai lần.
const runCost = (runs = []) => runs.reduce((s, r) => s + (r.costUsd ?? 0), 0);
const round = (x) => Math.round(x * 1e6) / 1e6;

export function hasDistinguishingCase(cases) {
  return Object.values(cases).some((c) => c.status === 'measured' && c.with.pass - c.without.pass >= 2);
}

export function buildBaseline({ plugin, reports, caseMeta, previous, model }) {
  const merged = mergeReports(reports);
  const cases = {};
  for (const [name, m] of Object.entries(caseMeta).sort(([a], [b]) => a.localeCompare(b))) {
    const skipTag = SKIP_TAGS.find((t) => m.tags.includes(t));
    if (skipTag) { cases[name] = { skill: m.skill, kind: m.kind, status: 'not_run', reason: skipTag }; continue; }
    const got = merged.get(name);
    if (!got) { if (previous?.cases?.[name]) cases[name] = previous.cases[name]; continue; }
    const w = armStats(got.case.arms?.with);
    const wo = armStats(got.case.arms?.without);
    cases[name] = {
      skill: m.skill, kind: m.kind, status: 'measured', regression: wo.n > 0 && wo.pass === wo.n,
      with: w, without: wo, ranAt: got.ranAt, claudeVersion: got.claudeVersion, model: got.model ?? model ?? null,
      costUsd: round(runCost(got.case.arms?.with) + runCost(got.case.arms?.without)), note: previous?.cases?.[name]?.note ?? '',
    };
  }
  const measured = Object.values(cases).filter((c) => c.status === 'measured');
  const sum = (arm, k) => measured.reduce((s, c) => s + c[arm][k], 0);
  const latest = [...reports].reverse().find((r) => r.startedAt) ?? {};
  const distinguishing = hasDistinguishingCase(cases);
  const runs = Math.max(0, ...measured.map((c) => c.with.n));
  return {
    schema: 1,
    plugin,
    runs,
    model: reportModel(latest) ?? model ?? previous?.model ?? null,
    judgeModel: JUDGE_MODEL,
    claudeVersion: latest.claudeVersion ?? previous?.claudeVersion ?? null,
    ranAt: latest.startedAt ?? previous?.ranAt ?? null,
    costUsd: round(measured.reduce((s, c) => s + c.costUsd, 0)),
    totals: { with: { pass: sum('with', 'pass'), n: sum('with', 'n') }, without: { pass: sum('without', 'pass'), n: sum('without', 'n') }, notRun: Object.values(cases).length - measured.length },
    distinguishing,
    note: distinguishing ? '' : (previous?.note || 'Không có case nào có số trial pass arm có plugin hơn arm không plugin từ 2 trở lên.'),
    cases,
  };
}

export const serializeBaseline = (b) => JSON.stringify(b, null, 2) + '\n';

// Cổng không tụt: chỉ nhìn arm có plugin. Case đạt khi r ≥ b − 1; plugin đạt khi mọi case đạt và Σr ≥ Σb − 1
// (n = 3 nhiễu nên chừa một trial ở tổng). Chạy lại (--rerun) thay lượt đầu cho đúng các case nó phủ.
export function compareBaseline(baseline, reports, reruns = [], only) {
  const names = only ? [...new Set(only)] : Object.keys(baseline.cases);
  if (only) {
    const bad = names.filter((n) => !Object.hasOwn(baseline.cases, n) || baseline.cases[n].status !== 'measured');
    if (bad.length) throw new Error(`Case không có trong mốc hoặc mốc không đo: ${bad.join(', ')}`);
  }
  const first = mergeReports(reports);
  const again = mergeReports(reruns);
  const failed = [];
  const missing = [];
  const dropped = [];
  let sumB = 0;
  let sumR = 0;
  for (const name of names) {
    const c = baseline.cases[name];
    if (c.status !== 'measured') continue;
    const got = again.get(name) ?? first.get(name);
    // Case vắng đã là trượt "thiếu"; không cộng b của nó vào tổng, nếu không mọi case giảm 1 bị kéo vào danh sách chạy lại.
    if (!got) { missing.push(name); continue; }
    const r = armStats(got.case.arms?.with).pass;
    sumB += c.with.pass;
    sumR += r;
    if (r < c.with.pass) dropped.push(name);
    if (r < c.with.pass - 1) failed.push(name);
  }
  const sumFailed = sumR < sumB - 1;
  const bad = [...failed, ...missing, ...(sumFailed ? dropped.filter((n) => !failed.includes(n)) : [])];
  const warnings = [];
  const latest = [...reruns, ...reports].find((r) => r.claudeVersion || reportModel(r)) ?? {};
  if (latest.claudeVersion && baseline.claudeVersion && latest.claudeVersion !== baseline.claudeVersion) warnings.push(`claudeVersion khác mốc: ${latest.claudeVersion} ≠ ${baseline.claudeVersion}`);
  const newModel = reportModel(latest);
  if (newModel && baseline.model && newModel !== baseline.model) warnings.push(`model khác mốc: ${newModel} ≠ ${baseline.model}`);
  // Trượt dứt khoát khi một case đã chạy lại vẫn giảm quá 1, hoặc tổng vẫn thấp sau khi mọi case giảm đều đã chạy lại;
  // còn case trượt chưa chạy lại thì chưa kết luận (exit 2).
  const settled = failed.some((n) => again.has(n)) || (sumFailed && reruns.length > 0 && dropped.every((n) => again.has(n)));
  const exitCode = settled ? 1 : bad.length || sumFailed ? 2 : 0;
  return { exitCode, failed, missing, rerun: bad.filter((n) => !again.has(n)), sum: { baseline: sumB, current: sumR }, warnings };
}

export function deltaCases(baseline) {
  const cases = Object.entries(baseline.cases).filter(([, c]) => c.status === 'measured' && c.with.pass - c.without.pass >= 2).map(([n]) => n);
  return { exitCode: cases.length ? 0 : 1, cases };
}

// Danh sách rỗng hoặc sai khoá plugin sẽ làm cổng đạt mà không so case nào, nên coi là lỗi.
export function loadCases(file, plugin) {
  let data;
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { throw new Error(`Không đọc được danh sách case ${file}: ${e.message}`); }
  const list = data?.[plugin];
  if (!Array.isArray(list) || !list.length || list.some((n) => typeof n !== 'string')) throw new Error(`${file} cần mảng tên case không rỗng ở khoá "${plugin}"`);
  return [...new Set(list)];
}

export function parseCli(argv) {
  const out = { cmd: argv[0], plugin: null, from: [], rerun: [], model: undefined, cases: undefined };
  for (let i = 1; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[i + 1];
    if (!['--plugin', '--from', '--rerun', '--model', '--cases'].includes(k)) throw new Error(`Đối số không hợp lệ: ${k}`);
    if (v === undefined || v.startsWith('--')) throw new Error(`${k} thiếu giá trị`);
    i++;
    if (k === '--plugin') out.plugin = v;
    else if (k === '--from') out.from.push(v);
    else if (k === '--rerun') out.rerun.push(v);
    else if (k === '--cases') {
      if (out.cases !== undefined) throw new Error('--cases chỉ nhận một file');
      out.cases = v;
    }
    else out.model = v;
  }
  if (out.plugin !== null && !/^[a-z0-9][a-z0-9-]*$/.test(out.plugin)) throw new Error(`plugin id không hợp lệ: ${out.plugin}`);
  return out;
}

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const baselinePath = (plugin) => path.join(ROOT, 'evals', 'baseline', `${plugin}.json`);
const defaultReport = (plugin) => path.join(ROOT, 'evals', plugin, 'results', 'latest.json');

function record(a) {
  if (!a.plugin) throw new Error('Thiếu --plugin');
  const files = a.from.length ? a.from : [defaultReport(a.plugin)];
  const out = baselinePath(a.plugin);
  const previous = fs.existsSync(out) ? readJson(out) : null;
  const caseMeta = readCaseMeta(path.join(ROOT, 'evals', a.plugin));
  const reports = files.map(readJson);
  const b = buildBaseline({ plugin: a.plugin, reports, caseMeta, previous, model: a.model });
  const partial = partialReports(reports);
  if (partial) console.error(`Cảnh báo: ${partial} report là lượt bị ngắt (partial); chạy lại case còn thiếu bằng --case rồi gộp bằng --from.`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, serializeBaseline(b));
  const missing = missingCases(caseMeta, b);
  if (missing.length) console.error(`Cảnh báo: ${missing.length} case chưa có kết quả trong report hay mốc trước, không có trong mốc: ${missing.join(', ')}`);
  console.log(`Đã ghi ${path.relative(ROOT, out)}: ${b.totals.with.pass}/${b.totals.with.n} có plugin, ${b.totals.without.pass}/${b.totals.without.n} không plugin, ${b.totals.notRun} not_run`);
  return 0;
}

function loadBaseline(plugin) {
  if (!plugin) throw new Error('Thiếu --plugin');
  const p = baselinePath(plugin);
  if (!fs.existsSync(p)) throw new Error(`Chưa có mốc ${path.relative(ROOT, p)}; chạy record trước`);
  return readJson(p);
}

function compare(a) {
  const b = loadBaseline(a.plugin);
  const files = a.from.length ? a.from : [defaultReport(a.plugin)];
  const only = a.cases === undefined ? undefined : loadCases(a.cases, a.plugin);
  const res = compareBaseline(b, files.map(readJson), a.rerun.map(readJson), only);
  if (only) console.log(`Giới hạn vào ${only.length} case theo ${a.cases}`);
  for (const w of res.warnings) console.error(`Cảnh báo: ${w}`);
  console.log(`Tổng pass có plugin: ${res.sum.current} (mốc ${res.sum.baseline})`);
  if (res.failed.length) console.log(`Case giảm quá 1 trial: ${res.failed.join(', ')}`);
  if (res.missing.length) console.log(`Case đã đo trong mốc nhưng vắng ở report: ${res.missing.join(', ')}`);
  if (res.exitCode === 2) console.log(`Cần chạy lại 3 trial rồi truyền --rerun: ${res.rerun.join(', ')}`);
  console.log(res.exitCode === 0 ? 'Đạt cổng không tụt.' : res.exitCode === 1 ? 'Trượt cổng sau khi chạy lại.' : 'Chưa kết luận: cần chạy lại.');
  return res.exitCode;
}

function delta(a) {
  const res = deltaCases(loadBaseline(a.plugin));
  console.log(res.cases.length ? `Case tách được hai arm (có plugin hơn ≥ 2 trial): ${res.cases.join(', ')}` : 'Không có case nào có plugin hơn không plugin từ 2 trial trở lên.');
  return res.exitCode;
}

function coverageCmd() {
  const evalsDir = path.join(ROOT, 'evals');
  const pendingFile = path.join(evalsDir, 'coverage-pending.json');
  const exempt = fs.existsSync(pendingFile) ? readJson(pendingFile).exempt ?? [] : [];
  const targets = evalTargets();
  const res = coverage({ targets, cases: readAllCaseMeta(evalsDir), exempt });
  console.log(`Đích: ${targets.length}, cần ${targets.length * 3} case chạy được; còn thiếu ở ${res.missing.length} đích, tổng ${res.missing.reduce((s, m) => s + m.need, 0)} case.`);
  for (const m of res.missing) console.log(`- ${m.dir}/${m.skill}: có ${m.have}, thiếu ${m.need}${m.noSkillGrader ? ', chưa có grader tool_used: Skill' : ''}`);
  for (const e of res.exempt) console.log(`Miễn grader Skill: ${e.skill} — ${e.reason}`);
  return res.exitCode;
}

const COMMANDS = { record, compare, delta, coverage: coverageCmd };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const a = parseCli(process.argv.slice(2));
    const fn = COMMANDS[a.cmd];
    if (!fn) throw new Error(`Lệnh con không hợp lệ: ${a.cmd ?? '(trống)'}; dùng ${Object.keys(COMMANDS).join(' | ')}`);
    process.exitCode = fn(a);
  // Lỗi dùng lệnh thoát 3 để không lẫn với exit 1 (trượt cổng) và exit 2 (cần chạy lại) của compare/delta.
  } catch (e) { console.error(e.message); process.exit(3); }
}
