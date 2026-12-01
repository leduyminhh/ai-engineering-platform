#!/usr/bin/env node
// Mốc eval: đọc report của `claude plugin eval` (qua scripts/eval-run.mjs) và ghi evals/baseline/<plugin>.json. Zero-dependency.
// Dùng: node scripts/eval-baseline.mjs record --plugin <id> [--from <report.json>…] [--model <id>]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from '../cli/lib/plugins.mjs';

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
    out[e.name] = { skill: skillTag ? skillTag.slice('skill-'.length) : null, kind, tags: list };
  }
  return out;
}

// Report sau thắng report trước theo tên case; mỗi case giữ thời điểm và phiên bản của report chứa nó.
export function mergeReports(reports) {
  const out = new Map();
  for (const r of reports) {
    for (const c of r.cases ?? []) {
      out.set(c.name ?? c.id, { case: c, ranAt: r.startedAt ?? null, claudeVersion: r.claudeVersion ?? null, model: r.model ?? r.suite?.model ?? null });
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

const runCost = (runs = []) => runs.reduce((s, r) => s + (r.costUsd ?? 0) + (r.judgeCostUsd ?? 0), 0);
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
    model: latest.model ?? latest.suite?.model ?? model ?? previous?.model ?? null,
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

export function parseCli(argv) {
  const out = { cmd: argv[0], plugin: null, from: [], rerun: [], model: undefined };
  for (let i = 1; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[i + 1];
    if (!['--plugin', '--from', '--rerun', '--model'].includes(k)) throw new Error(`Đối số không hợp lệ: ${k}`);
    if (v === undefined || v.startsWith('--')) throw new Error(`${k} thiếu giá trị`);
    i++;
    if (k === '--plugin') out.plugin = v;
    else if (k === '--from') out.from.push(v);
    else if (k === '--rerun') out.rerun.push(v);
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

const COMMANDS = { record };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const a = parseCli(process.argv.slice(2));
    const fn = COMMANDS[a.cmd];
    if (!fn) throw new Error(`Lệnh con không hợp lệ: ${a.cmd ?? '(trống)'}; dùng ${Object.keys(COMMANDS).join(' | ')}`);
    process.exitCode = fn(a);
  } catch (e) { console.error(e.message); process.exit(1); }
}
