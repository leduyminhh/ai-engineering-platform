#!/usr/bin/env node
// Unit test cho scripts/eval-baseline.mjs — hàm thuần với report giả, cộng ca CLI --cases đọc mốc backend thật, không gọi model, không đọc build/.
// Chạy: node test/eval-baseline.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readCaseMeta, mergeReports, buildBaseline, serializeBaseline, missingCases, partialReports, compareBaseline, deltaCases, coverage, evalTargets, loadCases } from '../scripts/eval-baseline.mjs';

let pass = 0;
const fails = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };

const run = (passed, extra = {}) => ({ passed, score: passed ? 1 : 0, costUsd: 0.1, judgeCostUsd: 0.01, error: null, ...extra });
const kase = (name, withRuns, withoutRuns) => ({ name, arms: { with: withRuns, without: withoutRuns } });
const report = (cases, extra = {}) => ({ claudeVersion: '2.1.325', startedAt: '2026-12-02T03:00:00Z', costUsd: 1, cases, ...extra });
const meta = {
  a: { skill: 'backend-fix', kind: 'behavior', tags: ['backend', 'skill-backend-fix'] },
  b: { skill: 'backend-fix', kind: 'trigger', tags: ['trigger', 'skill-backend-fix'] },
  c: { skill: 'backend-implement', kind: 'behavior', tags: ['skill-backend-implement'] },
  lin: { skill: null, kind: 'hook-policy', tags: ['hook-policy', 'linux-only'] },
  cross: { skill: null, kind: 'behavior', tags: ['cross-plugin'] },
};
const T = (k) => [run(true), run(true), run(true)].map((r, i) => (i < k ? r : run(false)));

// AC5.1, AC5.4: đủ khoá schema; 3 case 3/2/3 → totals.with 8/9.
const r1 = report([kase('a', T(3), T(1)), kase('b', T(2), T(2)), kase('c', T(3), T(3))]);
const bl = buildBaseline({ plugin: 'backend', reports: [r1], caseMeta: meta, previous: null, model: 'claude-sonnet-5-5' });
for (const k of ['schema', 'plugin', 'runs', 'model', 'judgeModel', 'claudeVersion', 'ranAt', 'costUsd', 'totals', 'distinguishing', 'note', 'cases']) ok(k in bl, `AC5.1: cấp file có khoá ${k}`);
for (const k of ['skill', 'kind', 'status', 'regression', 'with', 'without', 'ranAt', 'claudeVersion', 'model', 'costUsd', 'note']) ok(k in bl.cases.a, `AC5.1: cấp case có khoá ${k}`);
ok(bl.totals.with.pass === 8 && bl.totals.with.n === 9, `AC5.4: totals.with = 8/9 (thấy ${JSON.stringify(bl.totals.with)})`);
ok(bl.cases.a.with.pass === 3 && bl.cases.a.without.pass === 1 && bl.cases.a.status === 'measured' && bl.cases.b.kind === 'trigger', 'AC5.1: số trial pass theo arm, status và kind');
ok(bl.model === 'claude-sonnet-5-5' && bl.runs === 3 && bl.claudeVersion === '2.1.325', 'AC5.1: model, runs, claudeVersion cấp file');
// run.costUsd của claude plugin eval đã gồm judgeCostUsd (run agent tốn 0 USD vẫn có costUsd = judgeCostUsd), nên không cộng thêm.
ok(bl.cases.a.costUsd === 0.6 && bl.costUsd === 1.8, `costUsd: 6 run × 0.1, judge không cộng lần hai (thấy case ${bl.cases.a.costUsd}, file ${bl.costUsd})`);

// AC3.2: without.pass == n → regression.
ok(bl.cases.c.regression === true && bl.cases.a.regression === false, 'AC3.2: regression khi arm không plugin đạt mọi trial');

// AC5.3: linux-only / cross-plugin → not_run kèm reason, không có with/without, không cộng totals.
ok(bl.cases.lin.status === 'not_run' && bl.cases.lin.reason === 'linux-only' && !('with' in bl.cases.lin), 'AC5.3: linux-only → not_run');
ok(bl.cases.cross.status === 'not_run' && bl.cases.cross.reason === 'cross-plugin' && !('without' in bl.cases.cross), 'AC5.3: cross-plugin → not_run');
ok(bl.totals.notRun === 2 && bl.totals.with.n === 9, 'AC5.3: not_run không cộng vào totals');

// AC5.6: run có error tính fail trong n và đếm errors.
const r2 = report([kase('a', [run(true), run(true, { error: 'exit 1: boom' }), run(false)], T(0))]);
const be = buildBaseline({ plugin: 'backend', reports: [r2], caseMeta: { a: meta.a }, previous: null, model: 'm' });
ok(be.cases.a.with.pass === 1 && be.cases.a.with.n === 3 && be.cases.a.with.errors === 1, `AC5.6: run lỗi tính fail và errors (thấy ${JSON.stringify(be.cases.a.with)})`);

// Run bị bỏ grader trả phí (chạm trần chi phí) chỉ được chấm một phần nên tính fail như run lỗi.
const r3 = report([kase('a', [run(true), run(true, { skippedPaidGraders: true }), run(true)], T(0))]);
const bs = buildBaseline({ plugin: 'backend', reports: [r3], caseMeta: { a: meta.a }, previous: null, model: 'm' });
ok(bs.cases.a.with.pass === 2 && bs.cases.a.with.errors === 1, `AC5.6: run skippedPaidGraders tính fail (thấy ${JSON.stringify(bs.cases.a.with)})`);

// Model: report có model thì thắng --model ở cả cấp file lẫn cấp case; không có thì dùng --model.
const rm = buildBaseline({ plugin: 'backend', reports: [report([kase('a', T(3), T(0))], { model: 'claude-sonnet-5-5' })], caseMeta: { a: meta.a }, previous: null, model: 'khac' });
ok(rm.model === 'claude-sonnet-5-5' && rm.cases.a.model === 'claude-sonnet-5-5', 'AC5.1: model của report thắng --model ở cả hai cấp');
ok(bl.cases.a.model === 'claude-sonnet-5-5', 'AC5.1: report không có model thì cấp case dùng --model');
// Report thật (claude 2.1.333, spike T0a) ghi model ở suite.modelOverride.
const ro = buildBaseline({ plugin: 'core', reports: [report([kase('a', T(1), T(0))], { suite: { modelOverride: 'claude-sonnet-5-5' } })], caseMeta: { a: meta.a }, previous: null, model: undefined });
ok(ro.model === 'claude-sonnet-5-5' && ro.cases.a.model === 'claude-sonnet-5-5', 'AC5.1: đọc model từ suite.modelOverride ở cả hai cấp');

// Case không có trong report lẫn mốc trước bị liệt kê để record cảnh báo, không im lặng.
const sparse = buildBaseline({ plugin: 'backend', reports: [report([kase('a', T(3), T(0))])], caseMeta: meta, previous: null, model: 'm' });
ok(JSON.stringify(missingCases(meta, sparse)) === JSON.stringify(['b', 'c']), `record: liệt kê case chưa có kết quả (thấy ${missingCases(meta, sparse)})`);

// Report partial (lượt bị ngắt) được đếm để record cảnh báo; run đã chạy trong đó vẫn được ghi.
ok(partialReports([report([], { partial: true }), report([]), report([], { partial: false })]) === 1, 'record: đếm report partial để cảnh báo');

// AC5.2: hai report, report sau thắng theo tên case; case chỉ có ở report trước giữ nguyên.
const full = report([kase('a', T(1), T(0)), kase('b', T(3), T(0))], { startedAt: '2026-12-02T01:00:00Z' });
const rerun = report([kase('a', T(3), T(0))], { startedAt: '2026-12-02T05:00:00Z' });
const merged = mergeReports([full, rerun]);
ok(merged.get('a').case.arms.with.filter((r) => r.passed).length === 3 && merged.get('a').ranAt === '2026-12-02T05:00:00Z', 'AC5.2: case có ở cả hai report lấy theo report sau');
ok(merged.get('b').case.arms.with.filter((r) => r.passed).length === 3 && merged.get('b').ranAt === '2026-12-02T01:00:00Z', 'AC5.2: case chỉ có ở report trước giữ nguyên');

// record chỉ ghi đè case có trong report; case đo trước đó vẫn giữ.
const prev = buildBaseline({ plugin: 'backend', reports: [r1], caseMeta: meta, previous: null, model: 'm' });
const part = buildBaseline({ plugin: 'backend', reports: [report([kase('a', T(0), T(0))])], caseMeta: meta, previous: prev, model: 'm' });
ok(part.cases.a.with.pass === 0 && part.cases.b.with.pass === 2, 'record: case vắng ở report giữ nguyên từ mốc trước');

// distinguishing: có case with − without ≥ 2 → true; không có → false kèm note.
ok(bl.distinguishing === true && bl.note === '', 'AC3.1: có case a (3 − 1 = 2) → distinguishing true, note rỗng');
const nd = buildBaseline({ plugin: 'ops', reports: [report([kase('c', T(3), T(3))])], caseMeta: meta, previous: null, model: 'm' });
ok(nd.distinguishing === false && nd.note.length > 0, 'AC3.1: không có case tách hai arm → distinguishing false, note nêu lý do');

// Ghi file ổn định: LF, không BOM, kết thúc bằng xuống dòng.
const txt = serializeBaseline(bl);
ok(!txt.startsWith('﻿') && !txt.includes('\r') && txt.endsWith('\n') && JSON.parse(txt).plugin === 'backend', 'record: file mốc LF, không BOM');

// AC6.1–AC6.4: cổng không tụt, một bảng tham số hoá. Mốc: ba case 3/3, 2/3, 3/3 có plugin (tổng 8/9).
const gateMeta = { a: meta.a, b: meta.b, c: meta.c, lin: meta.lin };
const gateBase = buildBaseline({ plugin: 'backend', reports: [report([kase('a', T(3), T(0)), kase('b', T(2), T(0)), kase('c', T(3), T(0))])], caseMeta: gateMeta, previous: null, model: 'claude-sonnet-5-5' });
const newRun = (a, b, c) => report([kase('a', T(a), T(0)), kase('b', T(b), T(0)), kase('c', T(c), T(0))].filter((x, i) => [a, b, c][i] !== null));
const GATE = [
  ['AC6.1: 3/3→2/3 đạt (tổng 7 = 8 − 1)', [newRun(2, 2, 3)], [], 0],
  ['AC6.1: 3/3→1/3 trượt (giảm 2)', [newRun(1, 2, 3)], [], 2],
  ['AC6.2: mỗi case giảm ≤ 1, tổng 7 đạt', [newRun(3, 1, 3)], [], 0],
  ['AC6.2: mỗi case giảm ≤ 1, tổng 6 trượt (8 − 2)', [newRun(2, 2, 2)], [], 2],
  ['AC6.3: chạy lại phủ case trượt và đạt → 0', [newRun(1, 2, 3)], [newRun(3, null, null)], 0],
  ['AC6.3: chạy lại vẫn trượt → 1', [newRun(1, 2, 3)], [newRun(1, null, null)], 1],
  ['AC6.3: chạy lại phủ một phần, case trượt khác chưa chạy lại → 2', [newRun(1, 2, 1)], [newRun(3, null, null)], 2],
  ['AC6.3: case đã chạy lại vẫn trượt dù còn case chưa chạy lại → 1', [newRun(1, 2, 1)], [newRun(1, null, null)], 1],
  ['AC6.3: tổng vẫn 6 sau khi chạy lại mọi case giảm → 1', [newRun(2, 2, 2)], [newRun(2, null, 2)], 1],
  ['AC6.4: case measured vắng ở report mới → trượt "thiếu"', [newRun(3, 2, null)], [], 2],
  ['AC6.4: case not_run (lin) bỏ qua, không đòi có trong report', [newRun(3, 2, 3)], [], 0],
];
for (const [name, reports, reruns, want] of GATE) {
  const before = JSON.stringify(gateBase);
  const res = compareBaseline(gateBase, reports, reruns);
  ok(res.exitCode === want, `${name} (exit ${res.exitCode}, muốn ${want})`);
  ok(JSON.stringify(gateBase) === before, `AC6.5: compare không đổi mốc (${name})`);
}
const miss = compareBaseline(gateBase, [newRun(3, 2, null)], []);
ok(miss.missing.includes('c') && miss.rerun.includes('c'), 'AC6.4: case thiếu nằm trong danh sách cần chạy lại');
const thin = compareBaseline(gateBase, [newRun(2, 2, null)], []);
ok(JSON.stringify(thin.rerun) === '["c"]', `AC6.4: case thiếu không kéo case chỉ giảm 1 vào danh sách chạy lại (thấy ${JSON.stringify(thin.rerun)})`);
const drop = compareBaseline(gateBase, [newRun(1, 2, 3)], []);
ok(drop.failed.includes('a') && drop.rerun.includes('a'), 'AC6.3: exit 2 kèm danh sách case cần chạy lại');

// AC6.5: khác claudeVersion hoặc model chỉ cảnh báo, không đổi kết quả cổng.
const warn = compareBaseline(gateBase, [report(newRun(3, 2, 3).cases, { claudeVersion: '9.9.9', model: 'khac' })], []);
ok(warn.exitCode === 0 && warn.warnings.length === 2, `AC6.5: khác phiên bản và model → 2 cảnh báo, exit 0 (thấy ${warn.warnings.length}, exit ${warn.exitCode})`);

// --cases: cổng chỉ xét case trong danh sách; case trong danh sách mà vắng ở report vẫn là thiếu.
const sub = compareBaseline(gateBase, [newRun(3, 2, null)], [], ['a', 'b']);
ok(sub.exitCode === 0 && sub.missing.length === 0 && sub.sum.baseline === 5 && sub.sum.current === 5, `AC1.1 --cases: case ngoài danh sách không bị báo thiếu và không cộng tổng (thấy ${JSON.stringify(sub)})`);
const gone = compareBaseline(gateBase, [newRun(3, null, 3)], [], ['a', 'b']);
ok(gone.exitCode === 2 && gone.missing.includes('b') && gone.rerun.includes('b'), 'AC1.2 --cases: case trong danh sách vắng ở report → exit 2, nằm trong thiếu và chạy lại');
ok(compareBaseline(gateBase, [newRun(3, 2, 0)], [], ['a', 'b']).exitCode === 0, 'AC1.1 --cases: case ngoài danh sách trượt trong report không ảnh hưởng cổng');
ok(compareBaseline(gateBase, [newRun(3, 2, null)], [], ['a', 'a', 'b']).sum.baseline === 5, 'AC1.5 --cases: tên lặp chỉ tính một lần');
for (const [bad, why] of [['zzz', 'tên không có trong mốc'], ['lin', 'case not_run'], ['toString', 'tên trùng thuộc tính Object']]) {
  let msg = '';
  try { compareBaseline(gateBase, [newRun(3, 2, 3)], [], ['a', bad]); } catch (e) { msg = e.message; }
  ok(msg.includes(bad), `AC1.3 --cases: ${why} → lỗi nêu tên (thấy "${msg}")`);
}

// File danh sách: lỗi nào cũng phải ném, nếu không danh sách rỗng hoặc sai khoá làm cổng đạt giả. CLI đổi lỗi thành exit 3.
const lc = fs.mkdtempSync(path.join(os.tmpdir(), 'ebc-'));
try {
  const put = (name, body) => { const f = path.join(lc, name); fs.writeFileSync(f, typeof body === 'string' ? body : JSON.stringify(body)); return f; };
  ok(JSON.stringify(loadCases(put('ok.json', { backend: ['a', 'a', 'b'] }), 'backend')) === '["a","b"]', 'loadCases: trả mảng tên của plugin, bỏ tên lặp');
  const badFiles = [
    ['file không tồn tại', path.join(lc, 'khong-co.json')], ['không phải JSON', put('x.json', '{')], ['thiếu khoá plugin', put('k.json', { core: ['a'] })],
    ['mảng rỗng', put('e.json', { backend: [] })], ['phần tử không phải chuỗi', put('n.json', { backend: ['a', 1] })], ['giá trị không phải mảng', put('s.json', { backend: 'a' })], ['JSON là null', put('z.json', 'null')],
  ];
  for (const [why, file] of badFiles) {
    let threw = false;
    try { loadCases(file, 'backend'); } catch { threw = true; }
    ok(threw, `AC1.5 loadCases: ${why} → ném lỗi`);
  }

  // CLI trên mốc thật: lấy một case measured của backend để test không phụ thuộc tên case cụ thể.
  const script = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'eval-baseline.mjs');
  const real = JSON.parse(fs.readFileSync(path.resolve(path.dirname(script), '..', 'evals', 'baseline', 'backend.json'), 'utf8'));
  const name = Object.keys(real.cases).find((n) => real.cases[n].status === 'measured');
  const from = put('r.json', report([kase(name, T(3), T(0))]));
  const cli = (file) => spawnSync(process.execPath, [script, 'compare', '--plugin', 'backend', '--cases', file, '--from', from], { encoding: 'utf8' });
  ok(cli(put('one.json', { backend: [name] })).status === 0, 'CLI --cases: danh sách một case đạt → exit 0');
  const unknown = cli(put('u.json', { backend: [name, 'khong-co-case-nay'] }));
  ok(unknown.status === 3 && unknown.stderr.includes('khong-co-case-nay'), `CLI --cases: tên lạ → exit 3 nêu tên (exit ${unknown.status})`);
  ok(cli(path.join(lc, 'khong-co.json')).status === 3, 'CLI --cases: file không đọc được → exit 3');
  const twice = spawnSync(process.execPath, [script, 'compare', '--plugin', 'backend', '--cases', path.join(lc, 'one.json'), '--cases', path.join(lc, 'one.json'), '--from', from], { encoding: 'utf8' });
  ok(twice.status === 3 && twice.stderr.includes('--cases'), `CLI --cases: truyền hai lần → exit 3, không để file sau ghi đè lặng lẽ (exit ${twice.status})`);
} finally { fs.rmSync(lc, { recursive: true, force: true }); }

// AC3.1: delta liệt kê case with − without ≥ 2, không có thì exit 1.
ok(deltaCases(bl).exitCode === 0 && deltaCases(bl).cases.includes('a') && !deltaCases(bl).cases.includes('b'), 'AC3.1: delta liệt kê case a (3 − 1 ≥ 2), exit 0');
ok(deltaCases(nd).exitCode === 1 && deltaCases(nd).cases.length === 0, 'AC3.1: không có case tách hai arm → exit 1');

// AC1.4: coverage đòi 3 case chạy được trên Windows mỗi đích, trong đó một case có grader tool_used: Skill khớp skill đó.
const cm = (skill, extra = {}) => ({ skill, kind: 'behavior', tags: [`skill-${skill}`], skillPatterns: [], ...extra });
const withSkill = (skill) => cm(skill, { skillPatterns: [`"skill"\\s*:\\s*"(?:[\\w-]+:)?${skill}"`] });
const covTargets = [{ dir: 'backend', skill: 'backend-fix' }, { dir: 'backend', skill: 'backend-init' }, { dir: 'workflows', skill: 'plan-execution' }];
const covCases = {
  backend: {
    f1: withSkill('backend-fix'), f2: cm('backend-fix'), f3: cm('backend-fix'),
    i1: cm('backend-init'), i2: cm('backend-init'), i3: cm('backend-init', { tags: ['skill-backend-init', 'linux-only'] }),
  },
  workflows: { p1: withSkill('plan-execution'), p2: cm('plan-execution'), p3: cm('plan-execution'), p4: cm('plan-execution') },
};
const cov = coverage({ targets: covTargets, cases: covCases, exempt: [] });
ok(cov.exitCode === 1, 'AC1.4: còn đích thiếu → exit 1');
const initGap = cov.missing.find((m) => m.skill === 'backend-init');
ok(initGap && initGap.need === 1 && initGap.noSkillGrader === true, `AC1.4: backend-init thiếu 1 case (linux-only không đếm) và thiếu grader Skill (thấy ${JSON.stringify(initGap)})`);
ok(!cov.missing.some((m) => m.skill === 'backend-fix' || m.skill === 'plan-execution'), 'AC1.4: đích đủ 3 case có grader Skill không bị báo; case dư không sao');
const covEx = coverage({ targets: covTargets, cases: { ...covCases, backend: { ...covCases.backend, i3: cm('backend-init') } }, exempt: [{ skill: 'backend-init', reason: 'lệnh / không chạy trong claude plugin eval' }] });
ok(covEx.exitCode === 0 && covEx.exempt.length === 1, 'AC1.4: skill trong exempt được miễn điều kiện grader Skill, vẫn đủ 3 case → exit 0 và in miễn trừ');
const covCross = coverage({ targets: covTargets.slice(0, 1), cases: { backend: { f1: withSkill('backend-fix'), f2: cm('backend-fix'), f3: cm('backend-fix', { tags: ['skill-backend-fix', 'cross-plugin'] }) } }, exempt: [] });
ok(covCross.missing[0]?.need === 1, 'AC1.4: case cross-plugin không đếm vào 3');

// evalTargets: 57 đích (43 skill plugin published + 9 core + 5 workflow); plan-execution đo ở evals/workflows.
const targets = evalTargets();
ok(targets.length === 57, `AC1.1: evalTargets có 57 đích (thấy ${targets.length})`);
ok(targets.find((t) => t.skill === 'plan-execution')?.dir === 'workflows' && !targets.some((t) => t.skill.endsWith('-principles') || t.skill === 'data-init'), 'AC1.1: plan-execution thuộc evals/workflows; không có *-principles hay skill draft');

// readCaseMeta đọc tag từ prompt.md, bỏ thư mục results.
const ev = fs.mkdtempSync(path.join(os.tmpdir(), 'ebl-'));
try {
  const mk = (dir, tags) => { fs.mkdirSync(path.join(ev, dir), { recursive: true }); fs.writeFileSync(path.join(ev, dir, 'prompt.md'), ['---', `tags: ${tags}`, '---', 'x', ''].join('\n')); };
  mk('fix-trigger', '[backend, trigger, skill-backend-fix]');
  mk('secret-guard', '[policy, hook-policy]');
  mk('results/old', '[skill-x]');
  fs.mkdirSync(path.join(ev, 'fix-trigger', 'graders'));
  fs.writeFileSync(path.join(ev, 'fix-trigger', 'graders', 'skill-used.md'), ['---', 'type: tool_used', 'tool: Skill', `input_match: '"skill"\\s*:\\s*"(?:[\\w-]+:)?backend-fix"'`, '---', ''].join('\n'));
  fs.writeFileSync(path.join(ev, 'fix-trigger', 'graders', 'no-edit.md'), ['---', 'type: tool_used', 'tool: Edit', 'max: 0', '---', ''].join('\n'));
  const m = readCaseMeta(ev);
  ok(m['fix-trigger'].skillPatterns.length === 1 && new RegExp(m['fix-trigger'].skillPatterns[0]).test('"skill": "backend:backend-fix"'), 'readCaseMeta: đọc input_match của grader tool_used Skill');
  ok(m['fix-trigger'].skill === 'backend-fix' && m['fix-trigger'].kind === 'trigger', 'readCaseMeta: skill và kind từ tag');
  ok(m['secret-guard'].skill === null && m['secret-guard'].kind === 'hook-policy' && !('old' in m) && Object.keys(m).length === 2, 'readCaseMeta: hook-policy, bỏ results/');
} finally { fs.rmSync(ev, { recursive: true, force: true }); }

if (fails.length) { console.error(`FAIL ${fails.length}:\n- ${fails.join('\n- ')}`); process.exit(1); }
console.log(`eval-baseline: ${pass} OK`);
