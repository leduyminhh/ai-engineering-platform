#!/usr/bin/env node
// Test cho `aip status --review`: mô hình bốn nhóm dựng từ fixture docs/requests, docs/decisions, docs/specs và .aip/runs với git giả. Zero-dependency.
// Chạy: node test/review.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildReview } from '../cli/lib/review.mjs';

let pass = 0;
const fails = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };

const NOW = Date.parse('2026-12-20T00:00:00Z');
const write = (root, rel, text) => {
  const f = path.join(root, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
};
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'aip-review-'));
const req = (root, name, files) => { for (const [f, t] of Object.entries(files)) write(root, `docs/requests/${name}/${f}`, t); };
const design = (status, extra = '') => `# Thiết kế: x\n${status === null ? '' : `- Trạng thái: ${status}\n`}${extra}`;

// git giả: HEAD là master; `show HEAD:./design.md` trả design.md đang có ở cwd (như đã commit).
const fakeGit = (args, cwd) => {
  if (args.join(' ') === 'rev-parse --abbrev-ref HEAD') return 'master';
  if (args[0] === 'show') return fs.readFileSync(path.join(cwd, 'design.md'), 'utf8');
  throw new Error('không hỗ trợ');
};
const brokenGit = () => { throw new Error('không phải repo'); };
const noStatus = () => ({ needs: [] });
const kinds = (m) => m.action.map((a) => a.kind).sort();
const build = (root, opts = {}) => buildReview({ docsRoot: root, runsRoot: root, git: fakeGit, buildStatus: noStatus, now: NOW, ...opts });

// AC5.1: mỗi loại việc cần xử lý đúng một mục, request sạch/draft/approved không sinh mục
const root = tmp();
try {
  const unclosed = design('in-progress — nhánh feature/unclosed');
  req(root, '2026-12-01-unclosed', { 'design.md': unclosed });
  req(root, '2026-12-02-plan-left', { 'design.md': design('merged abc1234'), 'plan.md': '# Plan\n' });
  req(root, '2026-12-03-stray', { 'design.md': design('merged abc1234'), 'trial-1.md': 'x' });
  req(root, '2026-12-04-adr', { 'design.md': design('merged abc1234', '## Quyết định\n[ADR](../../decisions/0001-x.md)\n') });
  req(root, '2026-12-05-nostatus', { 'design.md': design(null) });
  req(root, '2026-12-06-draft', { 'design.md': design('draft') });
  req(root, '2026-12-07-approved', { 'design.md': design('approved') });
  req(root, '2026-12-08-clean-a', { 'design.md': design('merged aaaaaaa') });
  req(root, '2026-12-09-clean-b', { 'design.md': design('merged bbbbbbb') });
  req(root, '_TEMPLATE', { 'design.md': design(null) });
  write(root, 'docs/requests/README.md', 'không phải thư mục');
  write(root, 'docs/decisions/0001-x.md', '# ADR\n- Trạng thái: Proposed\n');
  write(root, 'docs/decisions/0002-y.md', '# ADR\n- Trạng thái: Accepted\n');
  const m = build(root);
  ok(JSON.stringify(Object.keys(m)) === JSON.stringify(['head', 'action', 'open', 'specChanges', 'done']), `AC5.1: model có đúng năm khoá (nhận ${Object.keys(m)})`);
  ok(m.head === 'master', 'AC5.1: head là nhánh hiện tại');
  ok(m.action.length === 5, `AC5.1: action đúng 5 mục (nhận ${m.action.length})`);
  ok(JSON.stringify(kinds(m)) === JSON.stringify(['ADR chờ chốt', 'Chưa đóng', 'File làm việc sót', 'Plan sót', 'Thiếu trạng thái']), `AC5.1: mỗi loại một mục (nhận ${kinds(m)})`);
  const by = (k) => m.action.find((a) => a.kind === k);
  ok(by('Chưa đóng').request === '2026-12-01-unclosed' && /feature\/unclosed/.test(by('Chưa đóng').todo), 'AC5.1: Chưa đóng nêu nhánh còn ghi');
  ok(by('ADR chờ chốt').item === '0001-x.md' && by('ADR chờ chốt').todo.includes('2026-12-04-adr'), 'AC5.1: ADR chờ chốt nêu request link tới');
  ok(by('File làm việc sót').todo.includes('trial-1.md'), 'AC5.1: File làm việc sót liệt kê tên file');
  ok(by('Plan sót').request === '2026-12-02-plan-left', 'AC5.1: Plan sót đúng request');
  ok(by('Thiếu trạng thái').request === '2026-12-05-nostatus', 'AC5.1: Thiếu trạng thái đúng request');
  ok(m.action.every((a) => ['kind', 'item', 'request', 'todo'].every((k) => k in a)), 'AC5.1: mục action có đủ khoá kind, item, request, todo');
} finally { fs.rmSync(root, { recursive: true, force: true }); }

// AC5.1: Part vướng lấy từ needs của buildStatus (chỉ request có ledger dở); Minor còn mở bỏ dòng "đã sửa"
{
  const r = tmp();
  try {
    req(r, '2026-12-01-has-ledger', { 'design.md': design('in-progress — nhánh feature/has-ledger') });
    req(r, '2026-12-02-no-ledger', { 'design.md': design('approved') });
    req(r, '2026-12-04-done-ledger', { 'design.md': design('approved') });
    req(r, '2026-12-03-minors', { 'design.md': design('merged abc1234', '## Minor còn mở\n- một\n- hai (đã sửa abc1234)\n## Khác\n- không tính\n') });
    write(r, '.aip/runs/2026-12-01-has-ledger/02-x/progress.md', 'Blocked: thiếu quyền\n');
    write(r, '.aip/runs/2026-12-04-done-ledger/root/progress.md', 'Plan: complete\n');
    const asked = [];
    const m = build(r, { buildStatus: ({ request }) => { asked.push(request); return { needs: [{ part: '02-x', state: 'blocked', reason: 'thiếu quyền' }, { part: '03-y', state: 'stale', reason: 'im lặng' }] }; } });
    ok(JSON.stringify(asked) === JSON.stringify(['2026-12-01-has-ledger']), `AC5.1: chỉ hỏi buildStatus cho request có ledger dở, không hỏi request có Plan: complete (nhận ${asked})`);
    const stuck = m.action.filter((a) => a.kind === 'Part vướng');
    ok(stuck.length === 2 && stuck.some((a) => a.todo.includes('thiếu quyền')) && stuck.some((a) => a.item === 'part 03-y'), `AC5.1: mỗi phần tử needs (blocked và stale) là một mục Part vướng (nhận ${stuck.length})`);
    const minors = m.action.filter((a) => a.kind === 'Minor còn mở');
    ok(minors.length === 1 && minors[0].request === '2026-12-03-minors' && /1 /.test(minors[0].todo), 'AC5.1: một mục Minor còn mở, bỏ dòng đã sửa và dòng ngoài mục');
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
}

// Focus 4: request chỉ có brief.md hoặc thư mục rỗng không ném lỗi, đều là Thiếu trạng thái; brief có dòng Trạng thái hợp lệ thì dùng
{
  const r = tmp();
  try {
    req(r, '2026-12-01-brief-only', { 'brief.md': '# Brief\nchưa có trạng thái\n' });
    fs.mkdirSync(path.join(r, 'docs', 'requests', '2026-12-02-empty'), { recursive: true });
    req(r, '2026-12-03-brief-draft', { 'brief.md': '# Brief\n- Trạng thái: draft\n' });
    req(r, '2026-12-04-weird', { 'design.md': design('lạ') });
    let m;
    try { m = build(r); } catch (e) { m = null; fails.push(`focus 4: buildReview ném lỗi: ${e.message}`); }
    ok(m && JSON.stringify(m.action.filter((a) => a.kind === 'Thiếu trạng thái').map((a) => a.request).sort()) === JSON.stringify(['2026-12-01-brief-only', '2026-12-02-empty', '2026-12-04-weird']), 'focus 4: brief-only, thư mục rỗng và token lạ là Thiếu trạng thái; brief có draft thì không');
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
}

// AC6.2: file làm việc sót tính cả request cũ; request chỉ giữ tài liệu thì không
{
  const r = tmp();
  try {
    req(r, '2026-12-08-x', { 'design.md': design('merged abc1234'), 'trial-1.md': 'x' });
    req(r, '2026-12-01-x', { 'design.md': design('merged abc1234'), 'trial-1.md': 'x' });
    req(r, '2026-12-08-y', { 'design.md': design('merged abc1234'), 'requirement.md': '# R\n' });
    fs.mkdirSync(path.join(r, 'docs', 'requests', '2026-12-08-y', 'parts'), { recursive: true });
    const m = build(r);
    const strays = m.action.filter((a) => a.kind === 'File làm việc sót').map((a) => a.request).sort();
    ok(JSON.stringify(strays) === JSON.stringify(['2026-12-01-x', '2026-12-08-x']), `AC6.2: trial-1.md của cả request mới và cũ được liệt kê, request y thì không (nhận ${strays})`);
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
}

// AC5.7: git ném lỗi ở mọi lệnh → không ném, không có mục Chưa đóng, các mục đọc từ file vẫn đủ
{
  const r = tmp();
  try {
    req(r, '2026-12-01-unclosed', { 'design.md': design('in-progress — nhánh feature/unclosed') });
    req(r, '2026-12-02-plan-left', { 'design.md': design('merged abc1234'), 'plan.md': '# Plan\n' });
    let m = null;
    try { m = build(r, { git: brokenGit }); } catch (e) { fails.push(`AC5.7: buildReview ném lỗi khi git lỗi: ${e.message}`); }
    ok(m && ['head', 'action', 'open', 'specChanges', 'done'].every((k) => k in m), 'AC5.7: model vẫn đủ bốn nhóm khi git lỗi');
    ok(m && m.head === null && !m.action.some((a) => a.kind === 'Chưa đóng') && m.action.some((a) => a.kind === 'Plan sót'), 'AC5.7: không có Chưa đóng, Plan sót vẫn có');
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
}

if (fails.length) { console.error(`FAIL ${fails.length}:\n- ${fails.join('\n- ')}`); process.exit(1); }
console.log(`review: ${pass} OK`);
