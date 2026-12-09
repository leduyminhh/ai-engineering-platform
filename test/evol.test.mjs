#!/usr/bin/env node
// Test cho evol.mjs của skill plan-execution: bảng phân loại, validate, append (Task 1); measure thêm ở Task 2.
// Fixture là chuỗi và thư mục tạm; không đọc docs/ thật.
// Chạy: node test/evol.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(ROOT, 'core', 'skills', 'plan-execution', 'scripts', 'evol.mjs');
let pass = 0;
const fails = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };

let mod;
try {
  mod = await import(pathToFileURL(SCRIPT).href);
} catch (e) {
  console.error(`FAIL: không nạp được ${SCRIPT}: ${e.message}`);
  process.exit(1);
}
const { loadTaxonomy, validateLines, appendEvol } = mod;

// (a) AC2.1: bảng phân loại
const tax = loadTaxonomy();
ok(Number.isInteger(tax.version), 'taxonomy.version phải là số nguyên');
ok(tax.categories.length === 13, `phải có 13 loại, thấy ${tax.categories.length}`);
const perGroup = (g) => tax.categories.filter((c) => c.group === g).length;
ok(perGroup('quy-trinh-dac-ta') === 7 && perGroup('phoi-hop-agent') === 2 && perGroup('kiem-chung-ket-thuc') === 4, 'nhóm phải chia 7/2/4');
ok(new Set(tax.categories.map((c) => c.id)).size === 13, 'id loại phải duy nhất');
ok(tax.categories.every((c) => c.definition?.trim() && c.example?.trim()), 'mỗi loại cần definition và example không rỗng');
ok(tax.categories.every((c) => tax.groups.some((g) => g.id === c.group)), 'group của loại phải có trong groups');

// (b) AC2.5: validateLines
const measure = { type: 'measure', schema: 1, taxonomy: tax.version, date: '2026-12-08', workflow: 'feature', request: '2026-12-08-x', source: 'ledger', tasks: 3, review2plus: 1, rulings: 2, outsideFiles: 0, minorDeferred: 1, checkWarnings: [], core: '1.39.0', plugins: {}, versionSource: 'plugin-json', skipped: false };
const incident = { type: 'incident', id: 'i1', category: 'bo-cong', group: 'quy-trinh-dac-ta', cause: { kind: 'skill', id: 'plan-execution' }, evidence: 'Bỏ qua cổng duyệt plan.', severity: 'major', safety: false, proposal: 'Nhắc cổng ở finish.md.', origin: 'grader', confirm: 'đồng ý' };
const J = (o) => JSON.stringify(o);
const withInc = (patch) => [J(measure), J({ ...incident, ...patch })];

ok(validateLines([J(measure), J(incident)], tax).errors.length === 0, 'file hợp lệ phải không có lỗi');

const cases = [
  ['loại ngoài bảng', withInc({ category: 'khong-co' })],
  ['severity sai', withInc({ severity: 'blocker' })],
  ['confirm sai', withInc({ confirm: 'ok' })],
  ['safety không boolean', withInc({ safety: 'false' })],
  ['cause.kind sai', withInc({ cause: { kind: 'agent', id: 'x' } })],
  ['cause.id sai mẫu', withInc({ cause: { kind: 'skill', id: 'Plan Execution' } })],
  ['evidence 201 ký tự', withInc({ evidence: 'a'.repeat(201) })],
  ['evidence có backtick', withInc({ evidence: 'lệnh `rm -rf`' })],
  ['evidence có xuống dòng', withInc({ evidence: 'dòng một\ndòng hai' })],
  ['dòng đầu không phải measure', [J(incident), J(measure)]],
  ['measure đứng sau sự cố', [J(measure), J(incident), J(measure)]],
];
for (const [name, lines] of cases) {
  const { errors } = validateLines(lines, tax);
  ok(errors.length === 1, `${name}: cần đúng 1 lỗi, thấy ${errors.length} (${errors.map((e) => e.msg).join(' | ')})`);
}

// Khoá measure schema v1: thiếu, sai kiểu hay sai giá trị đều phải đúng 1 lỗi
const withMeas = (patch) => [J({ ...measure, ...patch })];
const dropKey = (k) => { const { [k]: _, ...rest } = measure; return [J(rest)]; };
const COUNTS = ['tasks', 'review2plus', 'rulings', 'outsideFiles', 'minorDeferred'];
const measCases = [
  ['request thiếu', dropKey('request')],
  ['request rỗng', withMeas({ request: '' })],
  ['request không phải chuỗi', withMeas({ request: 7 })],
  ['date thiếu', dropKey('date')],
  ['date không phải ngày', withMeas({ date: 'hôm qua' })],
  ['date ngày không có thật', withMeas({ date: '2026-13-40' })],
  ['core thiếu', dropKey('core')],
  ['core không phải chuỗi hay null', withMeas({ core: 1 })],
  ['plugins thiếu', dropKey('plugins')],
  ['plugins là null', withMeas({ plugins: null })],
  ['plugins là mảng', withMeas({ plugins: [] })],
  ...COUNTS.flatMap((k) => [
    [`${k} thiếu`, dropKey(k)],
    [`${k} âm`, withMeas({ [k]: -1 })],
    [`${k} không nguyên`, withMeas({ [k]: 1.5 })],
    [`${k} là chuỗi`, withMeas({ [k]: '3' })],
  ]),
];
for (const [name, lines] of measCases) {
  const { errors } = validateLines(lines, tax);
  ok(errors.length === 1, `measure ${name}: cần đúng 1 lỗi, thấy ${errors.length} (${errors.map((e) => e.msg).join(' | ')})`);
}
// skipped: true và core null là dạng hợp lệ: số đếm không bị bắt buộc, core được phép null
ok(validateLines(withMeas({ skipped: true, ...Object.fromEntries(COUNTS.map((k) => [k, null])) }), tax).errors.length === 0, 'skipped: true không bắt buộc số đếm');
ok(validateLines(withMeas({ core: null, versionSource: 'none' }), tax).errors.length === 0, 'core null phải được nhận');
// File không có dòng nào: dòng đầu không phải measure
ok(validateLines([], tax).errors.length === 1, 'file rỗng phải có đúng 1 lỗi');

// (c) AC1.7: cặp origin / loại
const pairOk = (origin, category, group) => validateLines(withInc({ origin, category, group }), tax).errors.length === 0;
ok(!pairOk('sweep', 'bo-cong', 'quy-trinh-dac-ta'), 'sweep + bo-cong phải bị từ chối');
ok(pairOk('sweep', 'review-bo-sot', 'phoi-hop-agent'), 'sweep + review-bo-sot phải được nhận');
ok(!pairOk('eval', 'bo-cong', 'quy-trinh-dac-ta'), 'eval + bo-cong phải bị từ chối');
ok(pairOk('eval', 'eval-tut', 'kiem-chung-ket-thuc'), 'eval + eval-tut phải được nhận');

// AC5.1, AC5.3: origin runtime hợp lệ và không ép loại; ORIGIN đúng bốn giá trị
ok(pairOk('runtime', 'bo-cong', 'quy-trinh-dac-ta') && pairOk('runtime', 'review-bo-sot', 'phoi-hop-agent'), 'AC5.1: origin runtime nhận mọi loại có trong bảng');
const badOrigin = validateLines(withInc({ origin: 'khac' }), tax).errors;
ok(badOrigin.length === 1 && badOrigin[0].msg.includes('grader|sweep|eval|runtime'), `AC5.3: origin lạ bị từ chối, tập cho phép đúng bốn giá trị (có ${badOrigin[0]?.msg})`);
{
  const fx = fs.mkdtempSync(path.join(os.tmpdir(), 'evol-origin-'));
  const files = ['docs/requests/2026-12-07-aip-evolution-loop/evol.jsonl', 'docs/requests/2026-12-08-project-quality-bar-setup/evol.jsonl'].map((f) => path.join(ROOT, f));
  for (const [origin, category, group] of [['grader', 'bo-cong', 'quy-trinh-dac-ta'], ['sweep', 'review-bo-sot', 'phoi-hop-agent'], ['eval', 'eval-tut', 'kiem-chung-ket-thuc']]) {
    const f = path.join(fx, `${origin}.jsonl`);
    fs.writeFileSync(f, `${withInc({ origin, category, group }).join('\n')}\n`);
    files.push(f);
  }
  let passed = 0;
  for (const f of files) { try { execFileSync(process.execPath, [SCRIPT, 'validate', f], { stdio: 'ignore' }); passed++; } catch { /* đếm ở dưới */ } }
  ok(passed === 5, `AC5.1: 2 file evol.jsonl có sẵn + 3 fixture grader/sweep/eval vẫn validate thoát 0 (có ${passed}/5)`);
  fs.rmSync(fx, { recursive: true, force: true });
}

// AC5.2: evidence/proposal chứa mẫu bí mật STRICT bị từ chối, thông điệp không lộ đoạn khớp; mẫu rộng không chặn
const secrets = [
  ['private-key', '-----BEGIN PRIVATE KEY----- MIIEvQIBADANBg', 'MIIEvQIBADANBg'],
  ['jwt', 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.c2lnbmF0dXJlX3h5eg', 'c2lnbmF0dXJlX3h5eg'],
  ['bearer', 'gọi API với Bearer abcdef0123456789xyz', 'abcdef0123456789xyz'],
  ['key-assignment', 'chạy với password=hunter2 thì qua', 'hunter2'],
  ['key-assignment', 'cấu hình api_key=abc123def456', 'abc123def456'],
  ['token-prefix', `log có ghp_${'Z9y8X7w6V5'.repeat(4)}`, 'Z9y8X7w6V5'],
  ['url-credentials', 'clone https://admin:s3cret@git.example/repo', 's3cret'],
];
for (const field of ['evidence', 'proposal']) {
  for (const [name, text, leak] of secrets) {
    const errs = validateLines(withInc({ [field]: text }), tax).errors;
    const msg = errs[0]?.msg ?? '';
    ok(errs.length === 1 && errs[0].line === 2 && msg === `incident: ${field} chứa mẫu bí mật (${name})`, `AC5.2: ${field} chứa ${name} bị từ chối đúng thông điệp (có ${msg})`);
    ok(!msg.includes(leak), `AC5.2: thông điệp không in đoạn khớp (${field}, ${name})`);
  }
}
for (const [name, text] of [['mã commit 40 hex', 'Sửa ở commit 3fb27585a1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6'], ['UUID', 'Phiên 7f3e2a10-5b6c-4d8e-9f01-23456789abcd bị ngắt'], ['số phiên bản', 'core 1.2.3.4 lệch lock']]) {
  ok(validateLines(withInc({ evidence: text }), tax).errors.length === 0, `AC5.2: evidence chứa ${name} không bị chặn`);
}
const longErr = validateLines(withInc({ evidence: 'a'.repeat(201) }), tax).errors;
ok(longErr.length === 1 && longErr[0].msg.includes('dài hơn 200'), 'AC5.2: evidence 201 ký tự vẫn bị từ chối như trước');

// (d) AC2.6: appendEvol
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'evol-'));
const reqDir = path.join(tmp, 'docs', 'requests', '2026-12-08-x');
const target = path.join(reqDir, 'evol.jsonl');
const lines = [J(measure), J(incident)];
const throws = (fn) => { try { fn(); return false; } catch { return true; } };

ok(throws(() => appendEvol({ requestDir: reqDir, lines, confirmed: false })), 'thiếu confirmed phải ném lỗi');
ok(!fs.existsSync(target) && !fs.existsSync(reqDir), 'thiếu confirmed không được tạo file hay thư mục');
for (const aip of ['.aip', '.AIP']) {
  ok(throws(() => appendEvol({ requestDir: path.join(tmp, aip, 'docs', 'requests', 'x'), lines, confirmed: true })), `đường dẫn dưới ${aip} phải bị từ chối dù khớp docs/requests/<request>`);
}
ok(throws(() => appendEvol({ requestDir: path.join(tmp, 'docs', 'x'), lines, confirmed: true })), 'đường dẫn ngoài docs/requests/<request> phải bị từ chối');
ok(throws(() => appendEvol({ requestDir: path.join(tmp, 'docs', 'requests', 'a', 'b'), lines, confirmed: true })), 'thư mục lồng sâu hơn <request> phải bị từ chối');
ok(throws(() => appendEvol({ requestDir: reqDir, lines: [J(incident)], confirmed: true })), 'nội dung không qua validate phải bị từ chối');
ok(!fs.existsSync(target), 'từ chối thì không để lại file');
const res = appendEvol({ requestDir: reqDir, lines, confirmed: true });
ok(path.resolve(res.path) === path.resolve(target) && fs.readFileSync(target, 'utf8') === `${lines.join('\n')}\n`, 'confirmed phải ghi đúng một lần vào evol.jsonl');
ok(throws(() => appendEvol({ requestDir: reqDir, lines, confirmed: true })), 'ghi lần hai phải bị từ chối, không nhân đôi dòng measure');

const reqDirE = path.join(tmp, 'docs', 'requests', '2026-12-08-e');
ok(throws(() => appendEvol({ requestDir: reqDirE, lines: [], confirmed: true })), 'append không có dòng nào phải bị từ chối');
ok(!fs.existsSync(reqDirE), 'append file rỗng bị từ chối thì không tạo thư mục hay file');

// (e) CLI
const run =(args, cwd = tmp) => {
  try {
    execFileSync(process.execPath, [SCRIPT, ...args], { cwd, stdio: 'pipe' });
    return 0;
  } catch (e) { return e.status; }
};
const bad = path.join(tmp, 'bad.jsonl');
const good = path.join(tmp, 'good.jsonl');
fs.writeFileSync(bad, `${J(incident)}\n`);
fs.writeFileSync(good, `${lines.join('\n')}\n`);
ok(run(['validate', bad]) === 1, 'validate file lỗi phải thoát 1');
ok(run(['validate', good]) === 0, 'validate file đúng phải thoát 0');
const empty = path.join(tmp, 'empty.jsonl');
fs.writeFileSync(empty, '\n  \n');
ok(run(['validate', empty]) === 1, 'validate file chỉ có dòng trống phải thoát 1');
const reqDirE2 = path.join(tmp, 'docs', 'requests', '2026-12-08-e2');
ok(run(['append', reqDirE2, empty, '--confirmed']) === 1 && !fs.existsSync(reqDirE2), 'append file rỗng phải thoát 1 và không tạo thư mục đích');
const reqDir2 = path.join(tmp, 'docs', 'requests', '2026-12-08-y');
ok(run(['append', reqDir2, good]) === 2, 'append thiếu --confirmed phải thoát 2');
ok(!fs.existsSync(reqDir2), 'append thiếu --confirmed không được tạo thư mục');
ok(run(['append', reqDir2, good, '--confirmed']) === 0 && fs.existsSync(path.join(reqDir2, 'evol.jsonl')), 'append --confirmed phải thoát 0 và ghi file');

fs.rmSync(tmp, { recursive: true, force: true });

// ---- Task 2: measure (AC2.2, AC2.3, AC2.4) ----
const { measure: measureFn } = mod;
const LM = await import(pathToFileURL(path.join(ROOT, 'scripts', 'ledger-metrics.mjs')).href);
const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { stdio: 'pipe', encoding: 'utf8' });
const mkRepo = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'evol-measure-'));
  git(dir, 'init', '-q', '-b', 'master');
  git(dir, 'config', 'user.email', 't@t.t');
  git(dir, 'config', 'user.name', 't');
  git(dir, 'config', 'commit.gpgsign', 'false');
  return dir;
};
const putFile = (dir, rel, text) => {
  const f = path.join(dir, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
};
const NONE = path.join(os.tmpdir(), 'evol-khong-co-file.json');

const LEDGER = [
  '# Ledger',
  'Ruling: ngoài Files: sửa thêm helper',
  'Ruling: ngoài AC, đổi hành vi',
  'Task 1: complete (commits a..b)',
  'Task 1: review 1 compliant 0/0/0',
  'Task 2: complete (commits c..d)',
  'Task 2: review 1 issues 0/1/0',
  'Task 2: review 2 compliant 0/0/0',
  'Task 3: complete (commits e..f)',
  'Task 3: review 1 issues 0/1/0',
  'Task 3: review 2 issues 0/1/0',
  'Task 3: review 3 compliant 0/0/0',
  'Task 4: complete (commits g..h)',
  'Task 4: complete (commits i..j, sửa lại)',
  'Task 5: complete? chờ re-review',
  'task 6: COMPLETE (commits k..l)',
  'minor (deferred): đặt tên',
  '',
].join('\n');

const repoA = mkRepo();
const REQ = '2026-12-08-x';
const reqA = path.join(repoA, 'docs', 'requests', REQ);
fs.mkdirSync(reqA, { recursive: true });
putFile(repoA, `.aip/runs/${REQ}/root/progress.md`, LEDGER);
const none = { pluginJson: NONE, installedPlugins: NONE };

// (a) AC2.2: số đo bằng parseLedger thật của scripts/ledger-metrics.mjs trên cùng nội dung
const one = measureFn({ requestDir: reqA, ...none });
ok(one.length === 1 && one[0].type === 'measure' && one[0].part === undefined, 'một ledger root phải ra đúng một dòng measure không có part');
const p = LM.parseLedger(LEDGER);
const ref = {
  tasks: p.complete.length,
  review2plus: p.complete.filter((n) => (p.maxRound[n] || 0) >= 2).length,
  rulings: p.rulings,
  outsideFiles: p.outsideFiles,
  minorDeferred: p.minor,
};
for (const k of Object.keys(ref)) ok(one[0][k] === ref[k], `measure.${k} = ${one[0][k]}, parseLedger thật = ${ref[k]}`);
ok(one[0].tasks === 5 && one[0].review2plus === 2 && one[0].rulings === 2 && one[0].outsideFiles === 1 && one[0].minorDeferred === 1, 'số đo của ledger mẫu phải là 5/2/2/1/1');
ok(one[0].schema === 1 && one[0].taxonomy === tax.version && one[0].request === REQ && one[0].workflow === 'feature' && one[0].source === 'ledger' && one[0].skipped === false && /^\d{4}-\d{2}-\d{2}$/.test(one[0].date), 'các trường định danh của measure');
ok(Array.isArray(one[0].checkWarnings) && one[0].checkWarnings.length === 0, 'thư mục không có design.md/requirement.md thì checkWarnings là []');
ok(validateLines(one.map(J), tax).errors.length === 0, 'dòng measure phải qua validate');
ok(validateLines(one.map((m) => J({ ...m, skipped: true })), tax).errors.length === 0, 'dòng measure đã đổi skipped: true phải qua validate');

// AC4.2: dòng Sự cố: xen giữa Task/Ruling/minor không đổi số đo
const withIncidents = LEDGER.split('\n').flatMap((l) => (l ? ['Sự cố: Ruling sai vì review 2 đọc nhầm plan — task-loop.md — Task 2: complete', l] : [l])).join('\n');
putFile(repoA, `.aip/runs/${REQ}/root/progress.md`, withIncidents);
const incMeasure = measureFn({ requestDir: reqA, ...none });
ok(COUNTS.every((k) => incMeasure[0][k] === one[0][k]), `AC4.2: dòng Sự cố: không đổi số đo (có ${COUNTS.map((k) => `${k}=${incMeasure[0][k]}`).join(', ')})`);
putFile(repoA, `.aip/runs/${REQ}/root/progress.md`, LEDGER);

// (b) request chia part: một dòng cho mỗi ledger, các dòng part có trường part
putFile(repoA, `.aip/runs/${REQ}/01-x/progress.md`, 'Task 1: complete (commits a..b)\n');
putFile(repoA, `.aip/runs/${REQ}/02-y/progress.md`, 'Task 1: complete (commits a..b)\nTask 2: complete (commits c..d)\n');
const three = measureFn({ requestDir: reqA, ...none });
ok(three.length === 3 && three[0].part === undefined && three[1].part === '01-x' && three[2].part === '02-y', 'root rồi các part theo tên, part có trường part');
ok(three[1].tasks === 1 && three[2].tasks === 2, 'mỗi part đếm riêng ledger của mình');

// (c) AC2.3: bugfix không ledger, số đo lấy từ diff kể từ merge-base
const repoB = mkRepo();
putFile(repoB, 'a.txt', '1\n2\n3\n');
git(repoB, 'add', '-A');
git(repoB, 'commit', '-q', '-m', 'base');
git(repoB, 'checkout', '-q', '-b', 'fix');
putFile(repoB, 'a.txt', '1\nX\n3\n4\n');
putFile(repoB, 'b.txt', 'p\nq\nr\n');
git(repoB, 'add', '-A');
git(repoB, 'commit', '-q', '-m', 'fix');
git(repoB, 'branch', 'mid');
putFile(repoB, 'c.txt', 'z\n');
git(repoB, 'add', '-A');
git(repoB, 'commit', '-q', '-m', 'more');
const reqB = path.join(repoB, 'docs', 'requests', '2026-12-08-fix-y'); // chưa tồn tại: bugfix tạo thư mục lúc append
const d = measureFn({ requestDir: reqB, workflow: 'bugfix', ...none });
ok(d.length === 1 && d[0].source === 'diff' && d[0].workflow === 'bugfix' && d[0].tasks === 0, 'bugfix không ledger: source diff, tasks 0');
ok(d[0].filesChanged === 3 && d[0].linesChanged === 7, `diff từ master: 3 file, 7 dòng; thấy ${d[0].filesChanged}/${d[0].linesChanged}`);
ok(Array.isArray(d[0].checkWarnings) && d[0].checkWarnings.length === 0, 'thư mục không có design.md thì checkWarnings là []');
const dMid = measureFn({ requestDir: reqB, workflow: 'bugfix', base: 'mid', ...none });
ok(dMid[0].filesChanged === 1 && dMid[0].linesChanged === 1, '--base đổi mốc merge-base');
ok(validateLines(d.map(J), tax).errors.length === 0, 'measure diff phải qua validate');
// Thiếu mốc so sánh phải ném lỗi chứ không ra 0/0 im lặng
const throwsUsage = (fn) => { try { fn(); return false; } catch (e) { return e instanceof mod.UsageError; } };
ok(throwsUsage(() => measureFn({ requestDir: reqB, workflow: 'bugfix', base: 'khong-co-ref', ...none })), '--base không resolve được phải ném UsageError');
ok(throwsUsage(() => measureFn({ requestDir: reqB, workflow: 'bugfix', base: '--output=x', ...none })), '--base bắt đầu bằng "-" phải bị từ chối');
git(repoB, 'branch', '-m', 'master', 'trunk');
ok(throwsUsage(() => measureFn({ requestDir: reqB, workflow: 'bugfix', ...none })), 'không có master/main/develop thì phải ném UsageError');
ok(measureFn({ requestDir: reqB, workflow: 'bugfix', base: 'trunk', ...none })[0].filesChanged === 3, 'đặt --base thì dùng được khi không có nhánh mặc định');
const noGit = fs.mkdtempSync(path.join(os.tmpdir(), 'evol-nogit-'));
try { measureFn({ requestDir: path.join(noGit, 'docs', 'requests', '2026-12-08-x'), workflow: 'bugfix', ...none }); ok(false, 'ngoài repo git phải ném lỗi'); } catch (e) { ok(e instanceof mod.UsageError && /repo git/.test(e.message) && !/nhánh/.test(e.message), `ngoài repo git phải báo không phải repo git, không nói thiếu nhánh: ${e.message}`); }
fs.rmSync(noGit, { recursive: true, force: true });
// Mã cảnh báo chỉ lấy trong ngoặc vuông: chữ W<số> trong tên file của thông điệp không được tính
const reqW = path.join(repoA, 'docs', 'requests', '2026-12-08-w');
putFile(repoA, '.aip/runs/2026-12-08-w/root/progress.md', 'Task 1: complete (commits a..b)\n');
putFile(repoA, 'docs/requests/2026-12-08-w/requirement.md', '# R\n\n## Tiêu chí chấp nhận\n- [ ] **AC1.1** — Given a When b Then c\n');
putFile(repoA, 'docs/requests/2026-12-08-w/plan.md', '# Plan\n\n### Task 1: x\n**Phủ AC:** AC1.1\n**Files:**\n- Test: `test/W77.test.mjs`\n\n- [ ] **Step 1:** viết test\n');
ok(J(measureFn({ requestDir: reqW, ...none })[0].checkWarnings) === J(['W5', 'W9', 'W17']), 'mã cảnh báo lấy từ [W<n>] của check-request, không lấy W77 trong tên file');

// (d) AC2.4: không đọc được version
ok(one[0].core === null && JSON.stringify(one[0].plugins) === '{}' && one[0].versionSource === 'none', 'không có nguồn version: core null, plugins {}, versionSource none');
const pj = path.join(repoA, 'plugin.json');
const ip = path.join(repoA, 'installed_plugins.json');
fs.writeFileSync(pj, J({ version: '9.9.9' }));
fs.writeFileSync(ip, J({ version: 2, plugins: { 'core@ai-engineering-platform': [{ version: '1.0.0' }], 'backend@ai-engineering-platform': [{ version: '2.0.0' }], 'khac@marketplace-khac': [{ version: '3.0.0' }] } }));
const viaInstalled = measureFn({ requestDir: reqA, pluginJson: NONE, installedPlugins: ip })[0];
ok(viaInstalled.core === '1.0.0' && J(viaInstalled.plugins) === J({ backend: '2.0.0' }) && viaInstalled.versionSource === 'installed', 'installed_plugins.json: core và plugin khác, bỏ plugin của marketplace khác');
const viaJson = measureFn({ requestDir: reqA, pluginJson: pj, installedPlugins: ip })[0];
ok(viaJson.core === '9.9.9' && viaJson.versionSource === 'plugin-json' && J(viaJson.plugins) === J({ backend: '2.0.0' }), 'plugin.json thắng installed_plugins.json cho core');
fs.writeFileSync(ip, '{hỏng');
ok(measureFn({ requestDir: reqA, pluginJson: NONE, installedPlugins: ip })[0].versionSource === 'none', 'installed_plugins.json hỏng phải thành none, không ném lỗi');

// CLI: mỗi dòng stdout là JSON, thoát 0
const cli = execFileSync(process.execPath, [SCRIPT, 'measure', reqB, '--workflow', 'bugfix', '--base', 'mid'], { cwd: repoB, encoding: 'utf8' });
const cliLines = cli.split('\n').filter(Boolean);
ok(cliLines.length === 1 && JSON.parse(cliLines[0]).filesChanged === 1, 'CLI measure in mỗi dòng một JSON');

for (const r of [repoA, repoB]) fs.rmSync(r, { recursive: true, force: true });
if (fails.length) {
  for (const f of fails) console.error(`FAIL: ${f}`);
  console.error(`${pass} pass, ${fails.length} fail`);
  process.exit(1);
}
console.log(`evol.test: ${pass} pass, 0 fail`);
