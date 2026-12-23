#!/usr/bin/env node
// Gom evol.jsonl của nhiều project thành cụm lỗi của aip. Chỉ đọc <project>/docs/requests/*/evol.jsonl, không chép file nào vào repo aip.
// Cách dùng: cluster.mjs report|write --project <dir> --project <dir> [--yes] | close <cụm> --ref <đường dẫn> --plugin <id>.
// Thoát 0; 1 khi dưới hai project, lỗi, hoặc close không đủ điều kiện.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { buildRepoFiles, sanitizeText } from './sanitize.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const { loadTaxonomy, validateLines } = await import(pathToFileURL(path.join(ROOT, 'core', 'skills', 'plan-execution', 'scripts', 'evol.mjs')).href);

export const CLUSTERS_FILE = 'evolution/clusters.md';
export const TABLE_HEADER = '| Cụm | Điểm | Sự cố | Theo core | Trạng thái |';
const SAMPLES = 3;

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
      const c = byId.get(id) ?? { id, category: i.category, causeId: i.cause.id, count: 0, score: 0, safety: false, byCore: Object.create(null), samples: [] };
      c.count++;
      if (c.samples.length < SAMPLES) c.samples.push({ evidence: i.evidence, proposal: i.proposal });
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

const ROW_RE = /^\| ([a-z0-9][a-z0-9._:-]*) \| (\d+) \| (\d+) \| (.*) \| (mở|đóng) \|$/gm;

// Đọc trạng thái các cụm từ bảng cụm của clusters.md; dùng cho ghi lại và lệnh close (cli/lib/review.mjs giữ bản chép riêng).
export function parseClusterRows(text) {
  return [...String(text ?? '').matchAll(ROW_RE)].map((m) => ({ id: m[1], score: Number(m[2]), count: Number(m[3]), byCore: m[4], status: m[5] }));
}

export const FOREIGN_CAUSE = 'ngoai-aip';
const SEMVER_RE = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/;

// Tên artifact có thật của aip: mọi đoạn đường dẫn và tên file bỏ đuôi cuối (plan-execution, gate-stop, design.template).
function knownCauseIds(repoFiles) {
  const ids = new Set();
  for (const f of repoFiles) {
    for (const seg of f.split('/')) ids.add(seg.replace(/\.[^.]+$/, ''));
    const flow = f.match(/^workflows\/([^/]+)\/WORKFLOW\.md$/)?.[1];
    if (flow) ids.add(`workflow-${flow}`);
  }
  return ids;
}

// cause.id và core do project tự khai (schema chỉ ràng mẫu chữ): id lạ có thể là tên project, core có thể là đường dẫn.
export function scrubClusters(clusters, repoFiles) {
  const known = knownCauseIds(repoFiles);
  const byId = new Map();
  for (const c of clusters) {
    const causeId = known.has(c.causeId) ? c.causeId : FOREIGN_CAUSE;
    const id = `${c.category}:${causeId}`;
    const m = byId.get(id) ?? { ...c, id, causeId, count: 0, score: 0, safety: false, byCore: Object.create(null), samples: [] };
    m.count += c.count;
    m.score += c.score;
    m.safety ||= c.safety;
    for (const [core, n] of Object.entries(c.byCore)) {
      const k = SEMVER_RE.test(core) ? core : UNKNOWN_CORE;
      m.byCore[k] = (m.byCore[k] ?? 0) + n;
    }
    m.samples = [...m.samples, ...(c.samples ?? [])].slice(0, SAMPLES);
    byId.set(id, m);
  }
  return [...byId.values()].sort((a, b) => b.score - a.score || b.count - a.count || a.id.localeCompare(b.id));
}

// Mọi chuỗi đến từ project đi qua bộ lọc: evidence, proposal qua sanitizeText, id cụm và core qua scrubClusters.
export function renderClusters(report, { repoFiles = new Set(), closed = new Set(), date = new Date().toISOString().slice(0, 10) } = {}) {
  const clean = (s) => sanitizeText(s, { projectNames: (report.projects ?? []).map((p) => p.name), repoFiles }).replace(/\s+/g, ' ').trim();
  report = { ...report, clusters: scrubClusters(report.clusters, repoFiles) };
  const out = [
    '# Cụm lỗi của aip',
    '',
    'Sinh bởi lệnh write của skill aip-evolve từ evol.jsonl của các project; trạng thái chỉ đổi bằng lệnh close. Không sửa tay.',
    '',
    `Cập nhật: ${date} · ${(report.projects ?? []).length} project · bỏ ${report.skippedLines ?? 0} dòng sai schema ở ${report.skippedFiles ?? 0} file`,
    '',
    TABLE_HEADER,
    '|---|---|---|---|---|',
    ...report.clusters.map((c) => `| ${c.id} | ${c.score} | ${c.count} | ${fmtCore(c.byCore)} | ${closed.has(c.id) ? 'đóng' : 'mở'} |`),
    '',
    '## Tỉ lệ bác theo loại',
    '',
    '| Loại | Bác | Tổng | Tỉ lệ | Ghi chú |',
    '|---|---|---|---|---|',
    ...report.rejectByCategory.map((r) => `| ${r.category} | ${r.rejected} | ${r.total} | ${Math.round(r.rate * 100)}% | ${r.suspect ? 'sửa định nghĩa trước khi tin cụm' : ''} |`),
    '',
    '## Chi tiết',
  ];
  for (const c of report.clusters) {
    out.push('', `### ${c.id}`, '', `- An toàn: ${c.safety ? 'có' : 'không'}`);
    for (const s of c.samples ?? []) out.push(`- Bằng chứng: ${clean(s.evidence)}`, `  Đề xuất: ${clean(s.proposal)}`);
  }
  return `${out.join('\n')}\n`;
}

export function writeClusters({ root, report, yes, target = CLUSTERS_FILE }) {
  if (target.split(/[\\/]/).join('/') !== CLUSTERS_FILE) throw new Error(`Chỉ ghi được ${CLUSTERS_FILE}, không ghi ${target}.`);
  const file = path.join(root, ...CLUSTERS_FILE.split('/'));
  const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const closed = new Set(parseClusterRows(existing).filter((r) => r.status === 'đóng').map((r) => r.id));
  const preview = renderClusters(report, { repoFiles: buildRepoFiles(ROOT), closed });
  if (!yes) return { path: file, preview, written: false };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, preview);
  return { path: file, preview, written: true };
}

// Bằng chứng đóng cụm: một ca eval, hoặc một check tất định (file test, hook, check-request.mjs).
const CLOSE_REF_RE = [/^evals\/[^/]+\/[^/]+\/prompt\.md$/, /^test\/.+\.mjs$/, /^core\/hooks\/scripts\/[^/]+\.mjs$/, /(^|\/)scripts\/check-request\.mjs$/];

const defaultRun = (cmd) => spawnSync(cmd[0] === 'node' ? process.execPath : cmd[0], cmd.slice(1), { cwd: ROOT, stdio: 'inherit' });

export function closeCluster({ root, clusterId, ref, plugin, run = defaultRun }) {
  const abs = path.resolve(root, String(ref ?? ''));
  // Chuẩn hoá trước khi so regex để `test/../x` và ref khác ổ (Windows) không lọt.
  const rel = path.relative(root, abs).split(path.sep).join('/');
  if (path.isAbsolute(rel) || rel === '..' || rel.startsWith('../')) return { closed: false, reason: `ref nằm ngoài repo: ${ref}` };
  if (!CLOSE_REF_RE.some((re) => re.test(rel))) return { closed: false, reason: `ref phải là evals/<plugin>/<case>/prompt.md, file test, hook hoặc check-request.mjs: ${ref}` };
  if (!fs.existsSync(abs)) return { closed: false, reason: `ref không tồn tại: ${ref}` };
  const file = path.join(root, ...CLUSTERS_FILE.split('/'));
  const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const row = parseClusterRows(text).find((r) => r.id === clusterId);
  if (!row) return { closed: false, reason: `không có cụm ${clusterId} trong ${CLUSTERS_FILE}` };
  if (!plugin) return { closed: false, reason: 'thiếu --plugin cho eval-baseline compare' };
  const { status } = run(['node', 'scripts/eval-baseline.mjs', 'compare', '--plugin', plugin]);
  if (status !== 0) return { closed: false, reason: `eval-baseline compare thoát ${status}, cần thoát 0` };
  const esc = clusterId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  fs.writeFileSync(file, text.replace(new RegExp(`^(\\| ${esc} \\|.*\\| )(?:mở|đóng)( \\|)$`, 'm'), '$1đóng$2'));
  return { closed: true };
}

function parseArgs(argv) {
  const args = { cmd: argv[0], projects: [], yes: false, positional: [] };
  for (let i = 1; i < argv.length; i++) {
    if (argv[i] === '--project') args.projects.push(argv[++i]);
    else if (argv[i] === '--yes') args.yes = true;
    else if (argv[i] === '--ref') args.ref = argv[++i];
    else if (argv[i] === '--plugin') args.plugin = argv[++i];
    else if (!argv[i].startsWith('--')) args.positional.push(argv[i]);
    else throw new Error(`đối số lạ: ${argv[i]}`);
  }
  return args;
}

export function main(argv, { out = console.log, err = console.error } = {}) {
  let args;
  try { args = parseArgs(argv); } catch (e) { err(e.message); return 1; }
  if (args.cmd === 'close') {
    const res = closeCluster({ root: ROOT, clusterId: args.positional[0], ref: args.ref, plugin: args.plugin });
    if (!res.closed) { err(`Không đóng: ${res.reason}`); return 1; }
    out(`Đã đóng ${args.positional[0]} trong ${CLUSTERS_FILE}.`);
    return 0;
  }
  if (!['report', 'write'].includes(args.cmd)) { err('Cách dùng: cluster.mjs report|write --project <dir> --project <dir> [--yes] | close <cụm> --ref <đường dẫn> --plugin <id>'); return 1; }
  const valid = [...new Set(args.projects.filter(Boolean).map((p) => path.resolve(p)))].filter((p) => fs.existsSync(path.join(p, 'docs', 'requests')));
  if (args.projects.some((p) => !p) || valid.length < 2) { err('Cần ít nhất hai --project khác nhau, mỗi project có docs/requests.'); return 1; }
  const data = readProjects(valid);
  const report = { ...data, ...clusterIncidents(data.projects) };
  if (args.cmd === 'report') { out(renderReport(data, report)); return 0; }
  const res = writeClusters({ root: ROOT, report, yes: args.yes });
  out(res.preview);
  out(res.written ? `Đã ghi ${res.path}` : `Bản xem trước. Thêm --yes để ghi ${CLUSTERS_FILE}.`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
