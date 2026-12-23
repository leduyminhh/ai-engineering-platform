#!/usr/bin/env node
// Chấm một lượt thí nghiệm effort bằng script. Đột biến và test ẩn truyền qua tham số, không nằm trong repo cho tới khi chạy xong.
//   node score.mjs mutants <bản-sao-fixture-testwriter> <thư-mục-đột-biến>
//   node score.mjs hidden  <bản-sao-fixture-implementer> <thư-mục-test-ẩn>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const WIN = process.platform === 'win32';

// Maven chạy offline; trên Windows mvn là .cmd nên cần shell.
function mvn(cwd) {
  const r = spawnSync(WIN ? 'mvn.cmd' : 'mvn', ['-o', '-q', 'test'], { cwd, encoding: 'utf8', shell: WIN, timeout: 300000 });
  return { code: r.status ?? 1, out: `${r.stdout || ''}${r.stderr || ''}` };
}

function copyProject(from, to) {
  fs.cpSync(from, to, { recursive: true, filter: (p) => !p.split(path.sep).includes('target') });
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

function mutants(copy, mutDir) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'effort-score-'));
  try {
    const names = fs.readdirSync(mutDir).filter((n) => fs.statSync(path.join(mutDir, n)).isDirectory()).sort();
    const base = path.join(work, 'base');
    copyProject(copy, base);
    const b = mvn(base);
    const sf = surefire(base);
    if (b.code !== 0 || sf.tests === 0) {
      return { ok: false, score: 0, total: names.length, reason: b.code !== 0 ? 'bản gốc đỏ hoặc không biên dịch' : 'không có test', tests: sf.tests };
    }
    const killed = [];
    const survived = [];
    const invalid = [];
    for (const name of names) {
      const dir = path.join(work, name);
      copyProject(copy, dir);
      fs.cpSync(path.join(mutDir, name), dir, { recursive: true });
      const r = mvn(dir);
      if (/COMPILATION ERROR/.test(r.out)) invalid.push(name);
      else if (r.code !== 0) killed.push(name);
      else survived.push(name);
    }
    return { ok: true, score: killed.length, total: names.length, tests: sf.tests, killed, survived, invalid };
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
    const r = mvn(dir);
    if (/COMPILATION ERROR/.test(r.out)) return { ok: false, score: 0, compiled: false };
    const sf = surefire(dir);
    return { ok: true, score: Math.max(0, sf.tests - sf.bad), total: sf.tests, compiled: true, failed: sf.bad };
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

const [mode, copy, answer] = process.argv.slice(2);
if (!['mutants', 'hidden'].includes(mode) || !copy || !answer) {
  console.error('dùng: node score.mjs mutants|hidden <bản-sao-fixture> <thư-mục-đáp-án>');
  process.exit(2);
}
console.log(JSON.stringify(mode === 'mutants' ? mutants(copy, answer) : hidden(copy, answer)));
