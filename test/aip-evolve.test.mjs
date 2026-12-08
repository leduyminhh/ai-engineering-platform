#!/usr/bin/env node
// Test skill dự án aip-evolve: cluster.mjs (report, write, close) và sanitize.mjs.
// Fixture: hai project mẫu dưới test/fixtures/aip-evolve/; thư mục ghi là thư mục tạm.
// Chạy: node test/aip-evolve.test.mjs
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPTS = path.join(ROOT, '.claude', 'skills', 'aip-evolve', 'scripts');
const CLUSTER = path.join(SCRIPTS, 'cluster.mjs');
const FIX = path.join(ROOT, 'test', 'fixtures', 'aip-evolve');
const ALPHA = path.join(FIX, 'alpha-shop');
const BETA = path.join(FIX, 'beta-bank');
let pass = 0;
const fails = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };

let mod;
try {
  mod = await import(pathToFileURL(CLUSTER).href);
} catch (e) {
  console.error(`FAIL: không nạp được ${CLUSTER}: ${e.message}`);
  process.exit(1);
}
const { readProjects, clusterIncidents } = mod;
const { loadTaxonomy } = await import(pathToFileURL(path.join(ROOT, 'core', 'skills', 'plan-execution', 'scripts', 'evol.mjs')).href);
const tax = loadTaxonomy();
const run = (...args) => spawnSync(process.execPath, [CLUSTER, ...args], { encoding: 'utf8' });

// (a) AC4.2: gom theo (category, cause.id), điểm = tổng trọng số, xếp giảm dần; sự cố bác không vào cụm.
{
  const data = readProjects([ALPHA, BETA]);
  ok(data.projects.map((p) => p.name).join(',') === 'alpha-shop,beta-bank', `tên project: ${data.projects.map((p) => p.name)}`);
  const { clusters } = clusterIncidents(data.projects, tax);
  const ids = clusters.map((c) => c.id);
  ok(ids[0] === 'bo-cong:plan-execution', `cụm đầu phải là bo-cong:plan-execution, thấy ${ids[0]}`);
  const top = clusters[0];
  ok(top.count === 2 && top.score === 12, `bo-cong: count 2 score 12 (major 3 + critical 9), thấy ${top.count}/${top.score}`);
  ok(top.category === 'bo-cong' && top.causeId === 'plan-execution' && top.safety === true, 'cụm đầu: category, causeId, safety');
  ok(ids.includes('tran-pham-vi:backend-implement') && ids.includes('docs-lech-code:design.template'), `thiếu cụm: ${ids}`);
  ok(clusters.every((c, i) => i === 0 || clusters[i - 1].score >= c.score), 'cụm phải xếp giảm dần theo điểm');
  ok(clusters.find((c) => c.id === 'docs-lech-code:design.template')?.score === 1, 'cụm minor có điểm 1');

  const r = run('report', '--project', ALPHA, '--project', BETA);
  ok(r.status === 0, `report hai project phải thoát 0, thấy ${r.status}: ${r.stderr}`);
  ok(/bo-cong:plan-execution/.test(r.stdout), 'report in id cụm');
}

// (b) AC4.2: dưới hai project thì thoát 1.
{
  ok(run('report', '--project', ALPHA).status === 1, 'một project phải thoát 1');
  ok(run('report').status === 1, 'không project phải thoát 1');
}

// (c) dòng sai schema bị bỏ, báo cáo vẫn ra.
{
  const data = readProjects([ALPHA, BETA]);
  ok(data.skippedFiles === 1 && data.skippedLines === 1, `skippedFiles 1 / skippedLines 1, thấy ${data.skippedFiles}/${data.skippedLines}`);
  ok(!data.projects[0].incidents.some((i) => i.id === 'a4'), 'dòng sai schema không vào incidents');
  ok(data.projects[0].incidents.length === 3, `alpha còn 3 sự cố hợp lệ, thấy ${data.projects[0].incidents.length}`);
}

// (d) AC4.3: tỉ lệ bác theo loại; ≥ 4 sự cố và > 50% bác thì suspect.
{
  const inc = (category, confirm) => ({ type: 'incident', category, group: tax.categories.find((c) => c.id === category).group, cause: { kind: 'skill', id: 'x' }, severity: 'minor', safety: false, confirm });
  const mk = (category, n, nBac) => Array.from({ length: n }, (_, i) => inc(category, i < nBac ? 'bác' : 'đồng ý'));
  const projects = [{ name: 'p', measures: [{ core: '1.0.0' }], incidents: [...mk('ac-phai-noi', 4, 3), ...mk('tran-pham-vi', 4, 2), ...mk('bo-cong', 3, 3)] }];
  const { rejectByCategory } = clusterIncidents(projects, tax);
  const by = Object.fromEntries(rejectByCategory.map((r) => [r.category, r]));
  ok(by['ac-phai-noi']?.total === 4 && by['ac-phai-noi'].rejected === 3 && by['ac-phai-noi'].rate === 0.75 && by['ac-phai-noi'].suspect === true, 'ac-phai-noi 3/4 bác phải suspect');
  ok(by['tran-pham-vi']?.suspect === false, '4 sự cố bác đúng 50% không suspect');
  ok(by['bo-cong']?.suspect === false, '3 sự cố bác 100% không suspect (dưới 4)');

  const r = run('report', '--project', ALPHA, '--project', BETA);
  ok(/bo-cong/.test(r.stdout) && /bác/.test(r.stdout), 'report in tỉ lệ bác theo loại');
}

// (e) AC4.6: tần suất theo core, null vào "không rõ".
{
  const data = readProjects([ALPHA, BETA]);
  const top = clusterIncidents(data.projects, tax).clusters[0];
  ok(top.byCore['1.40.0'] === 1 && top.byCore['1.41.0'] === 1, `byCore theo core: ${JSON.stringify(top.byCore)}`);
  const inc = { type: 'incident', category: 'bo-cong', group: 'quy-trinh-dac-ta', cause: { kind: 'skill', id: 'x' }, severity: 'minor', safety: false, confirm: 'đồng ý' };
  const c = clusterIncidents([{ name: 'p', measures: [{ core: null }], incidents: [inc] }], tax).clusters[0];
  ok(c.byCore['không rõ'] === 1, `core null phải vào "không rõ": ${JSON.stringify(c.byCore)}`);
}

if (fails.length) {
  for (const f of fails) console.error(`FAIL: ${f}`);
  console.error(`${pass} pass, ${fails.length} fail`);
  process.exit(1);
}
console.log(`aip-evolve: ${pass} pass`);
