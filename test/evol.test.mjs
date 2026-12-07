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

// (c) AC1.7: cặp origin / loại
const pairOk = (origin, category, group) => validateLines(withInc({ origin, category, group }), tax).errors.length === 0;
ok(!pairOk('sweep', 'bo-cong', 'quy-trinh-dac-ta'), 'sweep + bo-cong phải bị từ chối');
ok(pairOk('sweep', 'review-bo-sot', 'phoi-hop-agent'), 'sweep + review-bo-sot phải được nhận');
ok(!pairOk('eval', 'bo-cong', 'quy-trinh-dac-ta'), 'eval + bo-cong phải bị từ chối');
ok(pairOk('eval', 'eval-tut', 'kiem-chung-ket-thuc'), 'eval + eval-tut phải được nhận');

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

// (e) CLI
const run = (args, cwd = tmp) => {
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
const reqDir2 = path.join(tmp, 'docs', 'requests', '2026-12-08-y');
ok(run(['append', reqDir2, good]) === 2, 'append thiếu --confirmed phải thoát 2');
ok(!fs.existsSync(reqDir2), 'append thiếu --confirmed không được tạo thư mục');
ok(run(['append', reqDir2, good, '--confirmed']) === 0 && fs.existsSync(path.join(reqDir2, 'evol.jsonl')), 'append --confirmed phải thoát 0 và ghi file');

fs.rmSync(tmp, { recursive: true, force: true });
if (fails.length) {
  for (const f of fails) console.error(`FAIL: ${f}`);
  console.error(`${pass} pass, ${fails.length} fail`);
  process.exit(1);
}
console.log(`evol.test: ${pass} pass, 0 fail`);
