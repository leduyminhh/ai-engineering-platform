#!/usr/bin/env node
// Test lệnh `aip handoff` (token-diet part 01, AC1.9): chạy CLI thật trên repo git tạm.
// Chạy: node test/handoff.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'cli', 'index.mjs');
let pass = 0;
const fails = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };

const git = (cwd, ...a) => execFileSync('git', ['-c', 'commit.gpgsign=false', ...a], { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
const dirs = [];
const mkRepo = () => {
  const d = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'aip-handoff-')));
  dirs.push(d);
  git(d, 'init', '-q');
  git(d, 'config', 'user.name', 'aip-test');
  git(d, 'config', 'user.email', 'aip-test@example.com');
  fs.writeFileSync(path.join(d, 'README.md'), 'x\n');
  git(d, 'add', 'README.md');
  git(d, 'commit', '-q', '-m', 'init');
  return d;
};
const ledger = (repo, request, text, mtimeSec, part = 'root') => {
  const f = path.join(repo, '.aip', 'runs', request, part, 'progress.md');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
  if (mtimeSec) fs.utimesSync(f, mtimeSec, mtimeSec);
  return f;
};
const run = (cwd, ...args) => {
  const r = spawnSync(process.execPath, [CLI, 'handoff', ...args], { cwd, encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr, all: `${r.stdout}\n${r.stderr}` };
};
const OPEN = 'Task 1: complete (commits a..b, inline, tests: x exit 0)\nTask 2: start (base abc)\nRuling: giữ nguyên — nếu sai: đổi\n';
const REQ = '2026-12-17-demo';

try {
  // Request dở → ghi .aip/runs/<request>/handoff.md, exit 0
  {
    const repo = mkRepo();
    ledger(repo, REQ, OPEN);
    const r = run(repo);
    const target = path.join(repo, '.aip', 'runs', REQ, 'handoff.md');
    ok(r.code === 0 && fs.existsSync(target), `AC1.9: request dở → ghi handoff.md, exit 0 (code ${r.code}: ${r.err})`);
    const text = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
    ok(/^## Đang dở/m.test(text) && text.includes('Task 2') && text.includes(REQ) && text.length <= 3000, 'AC1.9: nội dung là bản nháp từ ledger (cùng buildHandoffDraft với hook)');
    ok(r.out.includes(REQ), 'AC1.9: in tên request và đường dẫn đã ghi');

    // đã có handoff.md, không --force → exit 1, byte giữ nguyên
    const read = () => (fs.existsSync(target) ? fs.readFileSync(target) : Buffer.alloc(0));
    const before = read();
    const again = run(repo);
    ok(again.code === 1 && Buffer.compare(before, read()) === 0, `AC1.9: handoff.md đã có, không --force → exit 1, file giữ nguyên (code ${again.code})`);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, 'bản người dùng sửa\n');
    const keep = run(repo);
    ok(keep.code === 1 && read().toString() === 'bản người dùng sửa\n', 'AC1.9: bản người dùng sửa không bị ghi đè khi thiếu --force');
    const forced = run(repo, '--force');
    ok(forced.code === 0 && read().toString().includes('## Đang dở'), 'AC1.9: --force ghi đè');
  }
  // --print chỉ in stdout, không ghi
  {
    const repo = mkRepo();
    ledger(repo, REQ, OPEN);
    const r = run(repo, '--print');
    ok(r.code === 0 && r.out.includes('## Đang dở') && !fs.existsSync(path.join(repo, '.aip', 'runs', REQ, 'handoff.md')), 'AC1.9: --print in bản nháp ra stdout, không ghi file');
  }
  // Không request dở → in bản nháp kèm cảnh báo, exit 0, không tạo .aip/
  {
    const repo = mkRepo();
    const r = run(repo);
    ok(r.code === 0 && r.out.includes('## Nhánh') && /không có request dở/i.test(r.err), `AC1.9: không request dở → bản nháp ở stdout, cảnh báo ở stderr, exit 0 (code ${r.code})`);
    ok(!fs.existsSync(path.join(repo, '.aip')), 'AC1.9: không tạo .aip/');
    const done = mkRepo();
    ledger(done, REQ, 'Task 1: complete (x)\nPlan: complete\n');
    const rd = run(done);
    ok(rd.code === 0 && /không có request dở/i.test(rd.err) && !fs.existsSync(path.join(done, '.aip', 'runs', REQ, 'handoff.md')), 'AC1.9: chỉ có ledger đã xong → coi như không có request dở');
  }
  // Cờ lạ, -g, đối số thừa → exit 2
  {
    const repo = mkRepo();
    ledger(repo, REQ, OPEN);
    const target = path.join(repo, '.aip', 'runs', REQ, 'handoff.md');
    for (const args of [['--bogus'], ['-g'], ['thua'], ['--request']]) {
      const r = run(repo, ...args);
      ok(r.code === 2, `AC1.9: ${args.join(' ')} → exit 2 (được ${r.code})`);
    }
    ok(!fs.existsSync(target), 'AC1.9: lỗi cách dùng không ghi gì');
    const bad = run(repo, '--request', '../x');
    ok(bad.code !== 0 && !fs.existsSync(path.join(repo, '.aip', 'x')), 'AC1.9: --request có dấu .. bị từ chối');
    const missing = run(repo, '--request', '2026-01-01-khong-co');
    ok(missing.code === 1 && /không thấy/i.test(missing.err), 'AC1.9: --request không tồn tại → exit 1, nêu lý do');
  }
  // Nhiều request dở → chọn ledger mtime mới nhất, in tên đã chọn; --request đổi được
  {
    const repo = mkRepo();
    const now = Math.floor(Date.now() / 1000);
    ledger(repo, '2026-12-10-older', 'Task 1: start (base a)\n', now - 5000);
    ledger(repo, '2026-12-11-newest', OPEN, now - 10, '01-a');
    ledger(repo, '2026-12-12-finished', 'Plan: complete\n', now - 1);
    const r = run(repo);
    ok(r.code === 0 && fs.existsSync(path.join(repo, '.aip', 'runs', '2026-12-11-newest', 'handoff.md')) && !fs.existsSync(path.join(repo, '.aip', 'runs', '2026-12-10-older', 'handoff.md')), 'AC1.9: nhiều request dở → chọn ledger mtime mới nhất, bỏ ledger đã xong');
    ok(r.all.includes('2026-12-11-newest') && r.all.includes('2026-12-10-older'), 'AC1.9: in tên request đã chọn và các request dở còn lại');
    const pick = run(repo, '--request', '2026-12-10-older', '--print');
    ok(pick.code === 0 && pick.out.includes('2026-12-10-older'), 'AC1.9: --request chọn request khác');
  }
} finally {
  for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
}

if (fails.length) { for (const f of fails) console.error('✗', f); console.error(`\n${fails.length} FAIL / ${pass + fails.length}`); process.exit(1); }
console.log(`handoff.test: ${pass} pass`);
