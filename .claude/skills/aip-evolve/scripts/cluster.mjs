#!/usr/bin/env node
// Gom evol.jsonl của nhiều project thành cụm lỗi của aip. Chỉ đọc <project>/docs/requests/*/evol.jsonl, không chép file nào vào repo aip.
// Cách dùng: cluster.mjs report --project <dir> --project <dir>. Thoát 0; 1 khi dưới hai project hoặc lỗi.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const { loadTaxonomy, validateLines } = await import(pathToFileURL(path.join(ROOT, 'core', 'skills', 'plan-execution', 'scripts', 'evol.mjs')).href);

export const SEVERITY_WEIGHT = { critical: 9, major: 3, minor: 1 };
// Loại bị bác nhiều thì định nghĩa loại có vấn đề, chưa nên tin cụm của loại đó.
export const SUSPECT_MIN_TOTAL = 4;
export const SUSPECT_MIN_RATE = 0.5;
export const UNKNOWN_CORE = 'không rõ';
const REJECTED = 'bác';

export function readProjects(dirs, taxonomy = loadTaxonomy()) {
  let skippedFiles = 0;
  let skippedLines = 0;
  const projects = dirs.map((dir) => {
    const reqRoot = path.join(dir, 'docs', 'requests');
    const measures = [];
    const incidents = [];
    const reqs = fs.existsSync(reqRoot) ? fs.readdirSync(reqRoot, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : [];
    for (const req of reqs) {
      const file = path.join(reqRoot, req, 'evol.jsonl');
      if (!fs.existsSync(file)) continue;
      const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l.trim());
      const bad = new Set(validateLines(lines, taxonomy).errors.map((e) => e.line));
      if (bad.size) { skippedFiles++; skippedLines += bad.size; }
      const good = lines.filter((_, i) => !bad.has(i + 1)).map((l) => JSON.parse(l));
      const fileMeasures = good.filter((o) => o.type === 'measure');
      const core = fileMeasures.find((m) => m.core != null)?.core ?? null;
      measures.push(...fileMeasures);
      incidents.push(...good.filter((o) => o.type === 'incident').map((o) => ({ ...o, core })));
    }
    return { name: path.basename(path.resolve(dir)), measures, incidents };
  });
  return { projects, skippedFiles, skippedLines };
}

export function clusterIncidents(projects, taxonomy = loadTaxonomy()) {
  const byId = new Map();
  const byCategory = new Map();
  for (const p of projects) {
    for (const i of p.incidents) {
      const cat = byCategory.get(i.category) ?? { category: i.category, total: 0, rejected: 0 };
      cat.total++;
      if (i.confirm === REJECTED) cat.rejected++;
      byCategory.set(i.category, cat);
      if (i.confirm === REJECTED) continue;
      const id = `${i.category}:${i.cause.id}`;
      const c = byId.get(id) ?? { id, category: i.category, causeId: i.cause.id, count: 0, score: 0, safety: false, byCore: {} };
      c.count++;
      c.score += SEVERITY_WEIGHT[i.severity] ?? 0;
      c.safety ||= i.safety === true;
      const core = (i.core !== undefined ? i.core : p.measures[0]?.core) ?? UNKNOWN_CORE;
      c.byCore[core] = (c.byCore[core] ?? 0) + 1;
      byId.set(id, c);
    }
  }
  const clusters = [...byId.values()].sort((a, b) => b.score - a.score || b.count - a.count || a.id.localeCompare(b.id));
  const order = taxonomy.categories.map((c) => c.id);
  const rejectByCategory = [...byCategory.values()]
    .map((r) => {
      const rate = r.total ? r.rejected / r.total : 0;
      return { ...r, rate, suspect: r.total >= SUSPECT_MIN_TOTAL && rate > SUSPECT_MIN_RATE };
    })
    .sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
  return { clusters, rejectByCategory };
}

const fmtCore = (byCore) => Object.entries(byCore).map(([k, n]) => `${k}: ${n}`).join(' · ');

export function renderReport(data, report) {
  const out = [`aip-evolve: ${data.projects.length} project, ${report.clusters.length} cụm, bỏ ${data.skippedLines} dòng sai schema ở ${data.skippedFiles} file`, '', 'Cụm (điểm giảm dần):'];
  for (const c of report.clusters) out.push(`  ${String(c.score).padStart(3)}  ${c.id}  ${c.count} sự cố${c.safety ? '  an toàn' : ''}  core ${fmtCore(c.byCore)}`);
  out.push('', 'Tỉ lệ bác theo loại:');
  for (const r of report.rejectByCategory) out.push(`  ${r.category}: ${r.rejected}/${r.total} bác (${Math.round(r.rate * 100)}%)${r.suspect ? ' — sửa định nghĩa trước khi tin cụm' : ''}`);
  return out.join('\n');
}

function parseArgs(argv) {
  const args = { cmd: argv[0], projects: [] };
  for (let i = 1; i < argv.length; i++) {
    if (argv[i] === '--project') args.projects.push(argv[++i]);
    else throw new Error(`đối số lạ: ${argv[i]}`);
  }
  return args;
}

export function main(argv, { out = console.log, err = console.error } = {}) {
  let args;
  try { args = parseArgs(argv); } catch (e) { err(e.message); return 1; }
  if (args.cmd !== 'report') { err('Cách dùng: cluster.mjs report --project <dir> --project <dir>'); return 1; }
  if (args.projects.length < 2 || args.projects.some((p) => !p)) { err('Cần ít nhất hai --project.'); return 1; }
  const data = readProjects(args.projects);
  out(renderReport(data, clusterIncidents(data.projects)));
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
