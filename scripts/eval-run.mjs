#!/usr/bin/env node
// Chạy `claude plugin eval` một lệnh cho một plugin đã build. Zero-dependency.
// Dùng: node scripts/eval-run.mjs --plugin <id> --max-cost-usd <usd> [--runs 3] [--model <id>] [-j 2] [--scaffold] [--case <glob>]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from '../cli/lib/plugins.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Khoá `dependencies` làm plugin không được nạp khi đánh giá từ đường dẫn, nhánh "có plugin" khi đó trùng baseline.
export function stripDependencies(pluginJson) {
  const { dependencies, ...rest } = pluginJson;
  return rest;
}

// workflow-feature gọi plan-execution (skill core); runner bỏ `dependencies` nên phải chép tay vào plugin tạm, chỉ nhánh có plugin thấy nó.
const EXTRA_SKILLS = { workflows: ['plan-execution'] };
export function extraSkillCopies(pluginId, root) {
  return (EXTRA_SKILLS[pluginId] ?? []).map((s) => ({ from: path.join(root, 'build', 'claude', 'plugins', 'core', 'skills', s), to: `skills/${s}` }));
}

// Chỉ Windows cần shell (claude/npm là .cmd); trên POSIX shell sẽ bung `*`/`?` của --case theo thư mục làm việc.
export const needsShell = (platform = process.platform) => platform === 'win32';

// Kết quả cũ của evals/<id>/results không được lọt vào bản sao tạm mà claude đọc.
export const evalCopyFilter = (evalSrc) => (src) => path.relative(evalSrc, src).split(path.sep)[0] !== 'results';

// --case chỉ chạy một phần nên không được ghi đè latest.json của lượt chạy đầy đủ.
export const reportName = (caseGlob) => (caseGlob ? `latest-${caseGlob.replace(/[*?/]/g, '_')}.json` : 'latest.json');

// linux-only (cấp Bash) bị `claude plugin eval` trên Windows native từ chối cả đợt; cross-plugin cần skill của plugin khác
// không nạp trong lượt chạy một plugin nên arm có plugin không đo được, bỏ ở mọi nền.
export function skippedCaseDirs(evalSrc, platform = process.platform) {
  const out = [];
  for (const pf of fs.readdirSync(evalSrc, { recursive: true })) {
    if (path.basename(pf) !== 'prompt.md' || pf.split(path.sep)[0] === 'results') continue;
    const tags = parseFrontmatter(fs.readFileSync(path.join(evalSrc, pf), 'utf8')).meta.tags;
    if (!Array.isArray(tags)) continue;
    const dir = path.join(evalSrc, path.dirname(pf));
    if (tags.includes('cross-plugin')) out.push({ dir, reason: 'cross-plugin' });
    else if (platform === 'win32' && tags.includes('linux-only')) out.push({ dir, reason: 'linux-only' });
  }
  return out;
}

// Trace của lượt trước: lượt đầy đủ (caseNames = null) xoá hết; --case chỉ xoá trace của các case vừa chạy.
export function staleTraces(files, caseNames) {
  return files.filter((f) => f.endsWith('.jsonl') && (!caseNames || caseNames.some((n) => f.startsWith(`${n}-with-`) || f.startsWith(`${n}-without-`))));
}

// Chỉ xoá thư mục claude-eval-* nằm ngay dưới os.tmpdir(): tracePath đến từ báo cáo nên không được tin để rmSync.
export function isEvalTemp(dir, tmpRoot = os.tmpdir()) {
  const real = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
  const norm = (p) => (process.platform === 'win32' ? p.toLowerCase() : p);
  return /^claude-eval-/.test(path.basename(dir)) && norm(real(path.dirname(dir))) === norm(real(tmpRoot));
}

// Khi eval thoát sớm không có r.json thì không biết đường dẫn: chỉ quét claude-eval-* do chính lượt này tạo (tạo sau startMs).
export const leftoverEvalTemps = (entries, startMs) => entries.filter((e) => /^claude-eval-/.test(e.name) && e.ms >= startMs).map((e) => e.name);

export function parseArgs(argv) {
  const out = { plugin: null, runs: 3, maxCostUsd: null, scaffold: false, case: null, model: undefined, concurrency: 2 };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--scaffold') out.scaffold = true;
    else if (k === '--plugin' || k === '--case' || k === '--runs' || k === '--max-cost-usd' || k === '--model' || k === '-j' || k === '--concurrency') {
      const v = argv[++i];
      if (v === undefined || v.startsWith('--')) throw new Error(`${k} thiếu giá trị`);
      if (k === '--plugin') out.plugin = v;
      else if (k === '--model') {
        if (!/^[A-Za-z0-9._[\]-]+$/.test(v)) throw new Error(`--model chứa ký tự không hợp lệ: ${v}`);
        out.model = v;
      } else if (k === '-j' || k === '--concurrency') {
        const n = Number(v);
        if (!Number.isInteger(n) || n < 1 || n > 8) throw new Error(`${k} phải là số nguyên 1–8: ${v}`);
        out.concurrency = n;
      } else if (k === '--case') {
        if (!/^[\w*?.\-/]+$/.test(v)) throw new Error(`--case chứa ký tự không hợp lệ: ${v}`);
        out.case = v;
      }
      else {
        const n = Number(v);
        if (!Number.isFinite(n) || n <= 0) throw new Error(`${k} phải là số dương: ${v}`);
        if (k === '--runs') { if (!Number.isInteger(n)) throw new Error('--runs phải là số nguyên'); out.runs = n; }
        else out.maxCostUsd = n;
      }
    } else throw new Error(`Đối số không hợp lệ: ${k}`);
  }
  if (!out.plugin) throw new Error('Thiếu --plugin');
  if (!/^[a-z0-9][a-z0-9-]*$/.test(out.plugin)) throw new Error(`plugin id không hợp lệ: ${out.plugin}`);
  if (out.maxCostUsd === null) throw new Error('Thiếu --max-cost-usd');
  return out;
}

export function buildEvalArgs(a) {
  return ['plugin', 'eval', '.', '--eval-dir', 'evals', '--runs', String(a.runs), '-j', String(a.concurrency), '--keep-temp',
    '--max-cost-usd', String(a.maxCostUsd), '--no-publish', ...(a.model ? ['--model', a.model] : []), ...(a.scaffold ? ['--scaffold'] : []),
    ...(a.case ? ['--case', a.case] : []), '--allow-tools', 'Write', 'Edit', '--trust-plugin', '--json', 'r.json'];
}

function table(report) {
  const rows = [];
  for (const c of report.cases ?? []) {
    for (const arm of ['with', 'without']) {
      const runs = c.arms?.[arm] ?? [];
      const names = new Set(runs.flatMap((r) => (r.graders ?? []).map((g) => g.name)));
      for (const n of names) {
        const gs = runs.map((r) => (r.graders ?? []).find((g) => g.name === n)).filter(Boolean);
        rows.push([c.name ?? c.id ?? '?', arm, n, `${gs.filter((g) => g.passed).length}/${gs.length}`]);
      }
    }
  }
  const w = [0, 1, 2, 3].map((i) => Math.max(...rows.map((r) => r[i].length), 4));
  return rows.map((r) => r.map((v, i) => v.padEnd(w[i])).join('  ')).join('\n');
}

function run() {
  const a = parseArgs(process.argv.slice(2));
  const built = path.join(ROOT, 'build', 'claude', 'plugins', a.plugin);
  if (!fs.existsSync(built)) {
    const r = spawnSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'inherit', shell: needsShell() });
    if (r.status !== 0 || !fs.existsSync(built)) throw new Error(`Không build được ${built}`);
  }
  const evalSrc = path.join(ROOT, 'evals', a.plugin);
  if (!fs.existsSync(evalSrc)) throw new Error(`Không có evals/${a.plugin}`);

  const startMs = Date.now();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-eval-'));
  const work = path.join(tmp, a.plugin);
  const evalTemps = new Set();
  try {
    fs.cpSync(built, work, { recursive: true, dereference: true });
    for (const x of extraSkillCopies(a.plugin, ROOT)) {
      if (!fs.existsSync(x.from)) throw new Error(`Thiếu ${x.from}; chạy npm run build`);
      fs.cpSync(x.from, path.join(work, ...x.to.split('/')), { recursive: true, dereference: true });
    }
    const skipped = skippedCaseDirs(evalSrc);
    if (skipped.length) console.log(`Bỏ qua ${skipped.length} case: ${skipped.map((s) => `${path.basename(s.dir)} (${s.reason})`).join(', ')}`);
    const baseFilter = evalCopyFilter(evalSrc);
    fs.cpSync(evalSrc, path.join(work, 'evals'), { recursive: true, filter: (src) => baseFilter(src) && !skipped.some(({ dir: d }) => src === d || src.startsWith(d + path.sep)) });
    const pj = path.join(work, '.claude-plugin', 'plugin.json');
    fs.writeFileSync(pj, JSON.stringify(stripDependencies(JSON.parse(fs.readFileSync(pj, 'utf8'))), null, 2) + '\n');

    const r = spawnSync('claude', buildEvalArgs(a), { cwd: work, stdio: 'inherit', shell: needsShell() });
    const rj = path.join(work, 'r.json');
    if (!fs.existsSync(rj)) {
      const root = os.tmpdir();
      const entries = fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => ({ name: d.name, ms: fs.statSync(path.join(root, d.name)).birthtimeMs }));
      for (const n of leftoverEvalTemps(entries, startMs)) evalTemps.add(path.join(root, n));
      throw new Error(`claude plugin eval không tạo r.json (exit ${r.status})`);
    }
    const report = JSON.parse(fs.readFileSync(rj, 'utf8'));

    const results = path.join(evalSrc, 'results');
    const traces = path.join(results, 'traces');
    fs.mkdirSync(traces, { recursive: true });
    fs.copyFileSync(rj, path.join(results, reportName(a.case)));
    const names = (report.cases ?? []).map((c) => c.name ?? c.id);
    for (const f of staleTraces(fs.readdirSync(traces), a.case ? names : null)) fs.rmSync(path.join(traces, f));
    for (const c of report.cases ?? []) {
      for (const arm of ['with', 'without']) {
        (c.arms?.[arm] ?? []).forEach((run, i) => {
          if (!run.tracePath) return;
          // tracePath nằm trong claude-eval-*/out/.
          const dir = path.dirname(path.dirname(run.tracePath));
          if (isEvalTemp(dir)) evalTemps.add(dir);
          if (fs.existsSync(run.tracePath)) fs.copyFileSync(run.tracePath, path.join(traces, `${c.name ?? c.id}-${arm}-${i + 1}.jsonl`));
        });
      }
    }
    console.log(table(report));
    console.log(`\nChi phí: ${report.costUsd ?? '?'} USD${report.partial ? ' (partial)' : ''}; kết quả: ${results}`);
    process.exitCode = r.status ?? 1;
  } finally {
    for (const d of evalTemps) fs.rmSync(d, { recursive: true, force: true });
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { run(); } catch (e) { console.error(e.message); process.exit(1); }
}
