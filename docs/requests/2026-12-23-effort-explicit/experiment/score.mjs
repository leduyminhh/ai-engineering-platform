#!/usr/bin/env node
// Chấm một lượt thí nghiệm effort bằng script. Đột biến và test ẩn truyền qua tham số, không nằm trong repo (mô tả ở answer-key.md).
//   node score.mjs mutants <bản-sao-fixture-testwriter> <thư-mục-đột-biến>
//   node score.mjs hidden  <bản-sao-fixture-implementer> <thư-mục-test-ẩn>
// In một dòng JSON {ok, score, detail}; mã thoát chỉ khác 0 khi sai tham số, kết quả nằm ở `ok`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const HERE = path.dirname(fileURLToPath(import.meta.url));

// Maven chạy offline; một chuỗi lệnh qua shell để chạy được mvn.cmd trên Windows mà không dùng mảng args với shell.
// cwd chứa file do agent ghi: chặn cmd.exe ưu tiên mvn.cmd nằm trong cwd hơn Maven trên PATH.
function mvn(cwd) {
  const env = { ...process.env, NoDefaultCurrentDirectoryInExePath: '1' };
  const r = spawnSync(`${process.platform === 'win32' ? 'mvn.cmd' : 'mvn'} -o -q test`, { cwd, env, encoding: 'utf8', shell: true, timeout: 300000 });
  return { code: r.status ?? 1, timedOut: r.status === null, out: `${r.stdout || ''}${r.stderr || ''}` };
}

// Bỏ target (kết quả cũ) và .mvn (cờ Maven do agent đặt).
function copyProject(from, to) {
  const skip = (p) => path.relative(from, p).split(path.sep).some((s) => s === 'target' || s === '.mvn');
  fs.cpSync(from, to, { recursive: true, filter: (p) => !skip(p) });
}

// pom.xml của agent không phải sản phẩm chấm: khôi phục để không bỏ test hay đổi cấu hình surefire.
function restorePom(dir, fixture) {
  fs.copyFileSync(path.join(HERE, fixture, 'pom.xml'), path.join(dir, 'pom.xml'));
}

// Agent test-writer chỉ được viết test: khôi phục src/main và pom gốc của fixture trước khi chấm để sửa production không làm test "xanh" oan.
function restoreProduction(dir) {
  const target = path.join(dir, 'src', 'main');
  fs.rmSync(target, { recursive: true, force: true });
  fs.cpSync(path.join(HERE, 'fixture-testwriter', 'src', 'main'), target, { recursive: true });
  restorePom(dir, 'fixture-testwriter');
}

function surefire(dir) {
  const rep = path.join(dir, 'target', 'surefire-reports');
  let tests = 0;
  let bad = 0;
  if (!fs.existsSync(rep)) return { tests, bad };
  for (const f of fs.readdirSync(rep)) {
    if (!/^TEST-.*\.xml$/.test(f)) continue;
    const tag = (fs.readFileSync(path.join(rep, f), 'utf8').match(/<testsuite\b[^>]*>/) || [''])[0];
    const attr = (n) => Number((tag.match(new RegExp(`\\b${n}="(\\d+)"`)) || [0, 0])[1]);
    tests += attr('tests');
    bad += attr('failures') + attr('errors');
  }
  return { tests, bad };
}

const compileError = (out) => /COMPILATION ERROR/.test(out);

function mutants(copy, mutDir) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'effort-score-'));
  try {
    const names = fs.readdirSync(mutDir).filter((n) => fs.statSync(path.join(mutDir, n)).isDirectory()).sort();
    if (!names.length) return { ok: false, score: 0, detail: { reason: 'thư mục đột biến rỗng' } };
    const base = path.join(work, 'base');
    copyProject(copy, base);
    restoreProduction(base);
    const b = mvn(base);
    const sf = surefire(base);
    if (b.code !== 0 || sf.tests === 0) {
      const reason = compileError(b.out) ? 'test không biên dịch trên bản gốc'
        : sf.tests === 0 && b.code === 0 ? 'không có test'
          : sf.tests === 0 ? 'Maven lỗi môi trường (không có báo cáo)' : 'test đỏ trên bản gốc';
      return { ok: false, score: 0, detail: { reason, total: names.length, tests: sf.tests } };
    }
    const killed = [];
    const survived = [];
    const invalid = [];
    const envErr = [];
    for (const name of names) {
      const dir = path.join(work, name);
      copyProject(copy, dir);
      restoreProduction(dir);
      fs.cpSync(path.join(mutDir, name), dir, { recursive: true });
      const r = mvn(dir);
      if (compileError(r.out)) invalid.push(name);
      else if (r.timedOut || (r.code !== 0 && surefire(dir).tests === 0)) envErr.push(name);
      else if (r.code !== 0) killed.push(name);
      else survived.push(name);
    }
    // Lỗi môi trường (timeout, Maven không chạy được) không được tính là "bắt được" hay "sống sót": chấm lại lượt này.
    if (envErr.length) return { ok: false, score: 0, detail: { reason: 'Maven lỗi môi trường hoặc timeout trên đột biến', envErr, total: names.length } };
    return { ok: true, score: killed.length, detail: { total: names.length, tests: sf.tests, killed, survived, invalid } };
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

// Test của agent không phải sản phẩm chấm: bỏ src/test, chép test ẩn vào rồi chạy.
function hidden(copy, hiddenDir) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'effort-score-'));
  try {
    const dir = path.join(work, 'run');
    copyProject(copy, dir);
    fs.rmSync(path.join(dir, 'src', 'test'), { recursive: true, force: true });
    fs.cpSync(hiddenDir, dir, { recursive: true });
    restorePom(dir, 'fixture-implementer');
    const r = mvn(dir);
    if (r.timedOut) return { ok: false, score: 0, detail: { reason: 'Maven timeout', compiled: null } };
    if (compileError(r.out)) return { ok: false, score: 0, detail: { reason: 'không biên dịch', compiled: false } };
    const sf = surefire(dir);
    if (sf.tests === 0) return { ok: false, score: 0, detail: { reason: r.code !== 0 ? 'Maven lỗi môi trường (không có báo cáo)' : 'không chạy được test ẩn nào', compiled: true } };
    return { ok: true, score: Math.max(0, sf.tests - sf.bad), detail: { total: sf.tests, compiled: true, failed: sf.bad } };
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

const [mode, copy, answer] = process.argv.slice(2);
if (!['mutants', 'hidden'].includes(mode) || !copy || !answer) {
  console.error('dùng: node score.mjs mutants|hidden <bản-sao-fixture> <thư-mục-đáp-án>');
  process.exit(2);
}
let result;
try {
  result = mode === 'mutants' ? mutants(copy, answer) : hidden(copy, answer);
} catch (e) {
  result = { ok: false, score: 0, detail: { reason: `lỗi script: ${e.message}` } };
}
console.log(JSON.stringify(result));
