#!/usr/bin/env node
// Unit test cho runner eval — chỉ hàm thuần, không gọi model. Zero-dependency.
// Chạy: node test/eval-run.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { stripDependencies, parseArgs, buildEvalArgs, extraSkillCopies, needsShell, evalCopyFilter, reportName, staleTraces, childTmpEnv, removeAll, skippedCaseDirs } from '../scripts/eval-run.mjs';

let pass = 0;
const fails = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };
const throws = (fn) => { try { fn(); return false; } catch { return true; } };

const src = { name: 'backend', version: '1.0.0', dependencies: ['core'] };
const out = stripDependencies(src);
ok(!('dependencies' in out) && out.name === 'backend' && out.version === '1.0.0', 'eval-run AC1.1: bỏ dependencies, giữ khoá khác');
ok(Array.isArray(src.dependencies), 'eval-run AC1.1: không đổi đối tượng đầu vào');
ok(JSON.stringify(stripDependencies({ name: 'core' })) === '{"name":"core"}', 'eval-run AC1.1: plugin không có dependencies là no-op');

const a = parseArgs(['--plugin', 'core', '--max-cost-usd', '0.3']);
ok(a.plugin === 'core' && a.maxCostUsd === 0.3 && a.runs === 3 && a.scaffold === false, 'eval-run AC1.2: mặc định runs=3, scaffold=false');
const b = parseArgs(['--plugin', 'backend', '--max-cost-usd', '2', '--runs', '1', '--scaffold']);
ok(b.runs === 1 && b.scaffold === true && b.maxCostUsd === 2, 'eval-run AC1.2: đọc --runs và --scaffold');
ok(parseArgs(['--plugin', 'core', '--max-cost-usd', '1', '--case', 'key-*']).case === 'key-*' && a.case === null, 'eval-run: --case chuyển tiếp glob, mặc định null');
ok(throws(() => parseArgs(['--plugin', 'core', '--max-cost-usd', '1', '--case', 'a;b'])), 'eval-run: --case chứa ký tự shell bị từ chối');
ok(throws(() => parseArgs(['--max-cost-usd', '1'])), 'eval-run AC1.2: thiếu --plugin bị từ chối');
ok(throws(() => parseArgs(['--plugin', 'core'])), 'eval-run AC1.2: thiếu --max-cost-usd bị từ chối');
ok(throws(() => parseArgs(['--plugin', 'core', '--max-cost-usd', '1', '--bogus'])), 'eval-run AC1.2: cờ lạ bị từ chối');
ok(throws(() => parseArgs(['--plugin', 'core', '--max-cost-usd', 'abc'])), 'eval-run AC1.2: chi phí không phải số bị từ chối');
ok(throws(() => parseArgs(['--plugin', 'core', '--max-cost-usd', '1', '--runs', '0'])), 'eval-run AC1.2: runs <= 0 bị từ chối');
ok(throws(() => parseArgs(['--plugin', '../x', '--max-cost-usd', '1'])), 'eval-run AC1.2: plugin id chứa đường dẫn bị từ chối');

// AC4.1–AC4.3: --model và -j/--concurrency đi vào đối số của `claude plugin eval`.
const pairAt = (args, flag) => { const i = args.indexOf(flag); return i === -1 ? null : args[i + 1]; };
const base = ['--plugin', 'core', '--max-cost-usd', '1'];
ok(pairAt(buildEvalArgs(parseArgs([...base, '--model', 'claude-sonnet-5-5'])), '--model') === 'claude-sonnet-5-5', 'AC4.1: --model chuyển tiếp nguyên giá trị');
ok(!buildEvalArgs(parseArgs(base)).includes('--model'), 'AC4.1: không truyền --model thì không có cờ đó');
for (const [argv, want] of [[[], '2'], [['--concurrency', '3'], '3'], [['-j', '4'], '4'], [['-j', '1'], '1'], [['--concurrency', '8'], '8']]) {
  ok(pairAt(buildEvalArgs(parseArgs([...base, ...argv])), '-j') === want, `AC4.2: ${argv.join(' ') || 'mặc định'} → -j ${want}`);
}
for (const bad of ['0', '9', '1.5', 'x']) ok(throws(() => parseArgs([...base, '-j', bad])), `AC4.2: -j ${bad} bị từ chối`);
for (const bad of ['a b', 'x;y', 'm$(id)']) ok(throws(() => parseArgs([...base, '--model', bad])), `AC4.3: --model '${bad}' bị từ chối`);

// Nhánh có plugin của workflows cần plan-execution (skill core) vì workflow-feature gọi nó; plugin khác không đổi.
const ex = extraSkillCopies('workflows', '/r');
ok(ex.length === 1 && ex[0].from.split(path.sep).join('/') === '/r/build/claude/plugins/core/skills/plan-execution' && ex[0].to === 'skills/plan-execution', 'eval-run: workflows chép thêm skill core plan-execution');
ok(extraSkillCopies('backend', '/r').length === 0 && extraSkillCopies('core', '/r').length === 0, 'eval-run: plugin khác workflows không chép thêm skill');

// --case có `*`/`?` chỉ an toàn khi POSIX tự bung; chỉ Windows (.cmd) cần shell.
ok(needsShell('win32') && !needsShell('linux') && !needsShell('darwin'), 'eval-run: chỉ win32 bật shell');

// results cũ không được chép vào bản sao tạm; file khác và thư mục lồng tên `results` vẫn chép.
const keep = evalCopyFilter(path.join('/e', 'core'));
ok(keep(path.join('/e', 'core')) && keep(path.join('/e', 'core', 'case-a', 'prompt.md')) && keep(path.join('/e', 'core', 'case-a', 'results')), 'eval-run: filter giữ case và file');
ok(!keep(path.join('/e', 'core', 'results')) && !keep(path.join('/e', 'core', 'results', 'latest.json')), 'eval-run: filter bỏ results của plugin');

// --case không ghi đè latest.json của lượt đầy đủ.
ok(reportName(null) === 'latest.json' && reportName('key-*') === 'latest-key-_.json' && reportName('a/b?') === 'latest-a_b_.json', 'eval-run: --case ghi báo cáo riêng, lượt đầy đủ giữ latest.json');

// Trace cũ bị xoá theo từng lượt chạy.
const files = ['a-with-1.jsonl', 'a-without-1.jsonl', 'ab-with-1.jsonl', 'b-with-1.jsonl', 'note.txt'];
ok(JSON.stringify(staleTraces(files, null)) === JSON.stringify(files.slice(0, 4)), 'eval-run: lượt đầy đủ xoá mọi trace .jsonl');
ok(JSON.stringify(staleTraces(files, ['a'])) === JSON.stringify(['a-with-1.jsonl', 'a-without-1.jsonl']), 'eval-run: --case chỉ xoá trace của case vừa chạy, không nhầm tiền tố ab');

// Race dọn temp: mỗi lượt cho claude một thư mục temp riêng; dọn thư mục đó không được đụng sandbox của lượt chạy song song.
const env = { PATH: 'p', TEMP: 'x' };
const e = childTmpEnv('/run/a', env);
ok(e.TMPDIR === '/run/a' && e.TEMP === '/run/a' && e.TMP === '/run/a' && e.PATH === 'p' && env.TEMP === 'x', 'eval-run: temp riêng đặt đủ TMPDIR/TEMP/TMP, không đổi env gốc');

const rc = fs.mkdtempSync(path.join(os.tmpdir(), 'race-'));
try {
  const mine = path.join(rc, 'a', 'claude-eval-1');
  const other = path.join(rc, 'b', 'claude-eval-2');
  fs.mkdirSync(mine, { recursive: true });
  fs.mkdirSync(other, { recursive: true });
  const failed = removeAll([path.join(rc, 'missing-parent', 'x'), path.join(rc, 'a')]);
  ok(!fs.existsSync(mine) && fs.existsSync(other), 'eval-run: dọn thư mục của lượt này không xoá sandbox của lượt khác');
  ok(failed.length === 0, 'eval-run: thư mục không tồn tại không tính là lỗi dọn');
  const bad = removeAll([path.join(rc, 'b'), path.join(rc, 'c')], (d) => { if (d.endsWith('b')) throw new Error('EBUSY'); });
  ok(bad.length === 1 && bad[0].endsWith('b'), 'eval-run: lỗi dọn một thư mục không bỏ dở thư mục sau và được báo lại đường dẫn');
} finally { fs.rmSync(rc, { recursive: true, force: true }); }

// AC4.4: linux-only chỉ bị bỏ trên win32 (claude eval từ chối Bash), cross-plugin bị bỏ mọi nền.
const lx = fs.mkdtempSync(path.join(os.tmpdir(), 'lx-'));
try {
  for (const [dir, tags] of [['bashy', '[policy, linux-only]'], ['cross', '[backend, cross-plugin]'], ['plain', '[policy]']]) {
    fs.mkdirSync(path.join(lx, dir));
    fs.writeFileSync(path.join(lx, dir, 'prompt.md'), ['---', `tags: ${tags}`, '---', 'x', ''].join('\n'));
  }
  const fmt = (list) => list.map((s) => `${path.basename(s.dir)}:${s.reason}`).sort().join(',');
  for (const [platform, want] of [['win32', 'bashy:linux-only,cross:cross-plugin'], ['linux', 'cross:cross-plugin'], ['darwin', 'cross:cross-plugin']]) {
    ok(fmt(skippedCaseDirs(lx, platform)) === want, `AC4.4: ${platform} bỏ đúng ${want}`);
  }
} finally { fs.rmSync(lx, { recursive: true, force: true }); }

if (fails.length) { console.error(`FAIL ${fails.length}:\n- ${fails.join('\n- ')}`); process.exit(1); }
console.log(`eval-run: ${pass} OK`);
