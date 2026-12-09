#!/usr/bin/env node
// Test cho `aip status --review`: mô hình bốn nhóm cộng khoá aipErrors (tab thứ năm) dựng từ fixture docs/requests, docs/decisions, docs/specs và .aip/runs với git giả. Zero-dependency.
// Chạy: node test/review.test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildReview, renderReviewHtml, renderReviewText } from '../cli/lib/review.mjs';
import { runStatus } from '../cli/lib/status.mjs';
import { parse } from '../cli/lib/args.mjs';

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
  req(root, '2026-12-06-draft', { 'design.md': '# Thiết kế: Bản nháp\n- Trạng thái: draft — đang soạn\n## Rủi ro và câu hỏi mở\n- a\n- b\n', 'plan.md': '### Task 1: a\n### Task 2: b\n### Task 3: c\n' });
  write(root, '.aip/runs/2026-12-06-draft/root/progress.md', 'Task 1: complete (commits a..b, review clean)\nTask 1: complete (commits a..c, review clean)\nTask 2: complete (commits c..d, review clean)\n');
  req(root, '2026-12-07-approved', { 'design.md': design('approved') });
  req(root, '2026-12-08-clean-a', { 'design.md': design('merged aaaaaaa') });
  req(root, '2026-12-09-clean-b', { 'design.md': design('merged bbbbbbb') });
  req(root, '_TEMPLATE', { 'design.md': design(null) });
  write(root, 'docs/requests/README.md', 'không phải thư mục');
  write(root, 'docs/decisions/0001-x.md', '# ADR\n- Trạng thái: Proposed\n');
  write(root, 'docs/decisions/0002-y.md', '# ADR\n- Trạng thái: Accepted\n');
  const m = build(root);
  ok(JSON.stringify(Object.keys(m)) === JSON.stringify(['head', 'action', 'open', 'specChanges', 'done', 'aipErrors']), `AC5.1: model có đúng sáu khoá (nhận ${Object.keys(m)})`);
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
  // Request dính Chưa đóng không phải đang dở; 2 đang dở (draft, approved), 5 đã xong (3 có vấn đề cộng 2 sạch): calc: 3 + 2 = 5
  ok(m.open.map((o) => o.name).join() === '2026-12-07-approved,2026-12-06-draft', `AC5.1: open đúng 2 mục, mới nhất trước (nhận ${m.open.map((o) => o.name)})`);
  ok(m.done.length === 5 && m.done[0].name === '2026-12-09-clean-b' && m.done.at(-1).name === '2026-12-02-plan-left', `AC5.1: done đúng 5 mục, mới nhất trước (nhận ${m.done.map((d) => d.name)})`);
  const draft = m.open.find((o) => o.name === '2026-12-06-draft');
  ok(draft.date === '2026-12-06' && draft.title === 'Bản nháp' && draft.status === 'draft' && draft.statusLine === 'draft — đang soạn', 'AC5.1: open có ngày, tiêu đề bỏ tiền tố, status chỉ token, statusLine đầy đủ');
  ok(draft.tasks.done === 2 && draft.tasks.total === 3, `AC5.1: tasks là số Task complete khác nhau trên số ### Task của plan (nhận ${JSON.stringify(draft.tasks)})`);
  ok(draft.risks === 2, 'AC5.1: risks là số ý của mục Rủi ro');
  const approved = m.open.find((o) => o.name === '2026-12-07-approved');
  ok(approved.tasks.total === 0 && approved.risks === 0 && approved.date === '2026-12-07', 'AC5.1: request không plan, không rủi ro có tasks.total 0 và risks 0');
  ok(m.done.find((d) => d.name === '2026-12-08-clean-a').hash === 'aaaaaaa' && m.done.find((d) => d.name === '2026-12-02-plan-left').hash === 'abc1234', 'AC5.1: hash là token hex 7–40 đầu tiên sau merged');
  ok(m.specChanges.length === 0, 'AC5.1: không có docs/specs thì specChanges rỗng');
} finally { fs.rmSync(root, { recursive: true, force: true }); }

// AC5.1: specChanges lấy hàng bảng Lịch sử trong 30 ngày, hàng cũ hơn và dòng lạ bị bỏ không ném
{
  const r = tmp();
  try {
    const row = (d, id) => `| ${d} | [${d}-x](../../requests/${d}-x/design.md) | ${id} | thêm |`;
    write(r, 'docs/specs/cap/spec.md', `# Spec: cap\n## Lịch sử\n\n| Ngày | Request | ID | Thêm/đổi/bỏ |\n|---|---|---|---|\n${row('2026-12-10', 'cap/R1')}\n${row('2026-11-05', 'cap/R2')}\n| không phải hàng |\n`);
    write(r, 'docs/specs/README.md', 'không phải thư mục năng lực');
    fs.mkdirSync(path.join(r, 'docs', 'specs', 'empty'), { recursive: true });
    const m = build(r);
    ok(m.specChanges.length === 1, `AC5.1: 10 ngày trước có, 45 ngày trước không (nhận ${m.specChanges.length})`);
    const [c] = m.specChanges;
    ok(c.date === '2026-12-10' && c.cap === 'cap' && c.ids === 'cap/R1' && c.act === 'thêm' && c.request === '2026-12-10-x', `AC5.1: specChanges mang date, cap, ids, act, request (nhận ${JSON.stringify(c)})`);
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
}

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

// AC2.2: mục Minor còn mở đếm theo openMinors: "Đã sửa" viết hoa, dấu chấm cuối và dòng gập là xong; chữ "đã sửa" trong mô tả, thiếu hash hoặc hash ngắn là mở
{
  const r = tmp();
  try {
    const minors = '## Minor còn mở\n- a (đã sửa abc1234)\n- b (Đã sửa abc1234)\n- c (đã sửa abc1234).\n- d có chữ đã sửa trong mô tả\n- e (đã sửa ở bước gộp)\n- f (đã sửa abc12)\n- h dòng gập\n  tiếp (đã sửa abc1234)\n';
    req(r, '2026-12-03-minors', { 'design.md': design('merged abc1234', minors) });
    const m = build(r).action.filter((a) => a.kind === 'Minor còn mở');
    ok(m.length === 1 && /^3 /.test(m[0].todo), `AC2.2: ba minor chưa xử lý (d, e, f) (nhận ${JSON.stringify(m.map((a) => a.todo))})`);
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

// AC5.4: mục Vấn đề tối đa 6 ý, mỗi ý ≤ 240 ký tự; đoạn văn tách câu, danh sách thì mỗi mục một ý; thiếu thì lấy requirement rồi brief
{
  const r = tmp();
  try {
    const sec = (body) => `# Thiết kế: x\n- Trạng thái: approved\n## Vấn đề cần giải quyết\n${body}\n## Khác\n`;
    const bullet = (n) => Array.from({ length: n }, (_, i) => `- Ý số ${i + 1}`).join('\n');
    req(r, '2026-12-01-para', { 'design.md': sec('Câu một. Câu hai. Câu ba.') + '## Quyết định đã chốt\n' + bullet(7) + '\n## Rủi ro và câu hỏi mở\n' + bullet(6) + '\n' });
    req(r, '2026-12-02-list', { 'design.md': sec(bullet(2)) });
    req(r, '2026-12-03-eight', { 'design.md': sec(bullet(8)) });
    req(r, '2026-12-04-long', { 'design.md': sec(`- ${'từ '.repeat(100)}\n- ${'x'.repeat(300)}`) });
    req(r, '2026-12-05-from-requirement', { 'design.md': '# Thiết kế: y\n- Trạng thái: approved\n', 'requirement.md': '# Requirement: y\n## Yêu cầu gốc\nTừ yêu cầu.\n' });
    req(r, '2026-12-06-from-brief', { 'brief.md': '# Brief: z\n- Trạng thái: draft\n## Vấn đề\nTừ brief.\n' });
    // Regression review vòng 1 của Task 3: design thật gập dòng bullet ở ~100 cột, ý không được cụt giữa câu
    req(r, '2026-12-07-wrapped', { 'design.md': '# Thiết kế: w\n- Trạng thái: approved\n## Vấn đề cần giải quyết\n1. Mục một dòng một\n   dòng hai.\n2. Mục hai\n\n## Quyết định đã chốt\n- **Hướng A.** Giữ hai tầng\n  tiếp tục dòng hai.\n- B\n\n## Rủi ro\n- Rủi ro một\n  còn tiếp.\n' });
    const m = build(r);
    const w = m.open.find((o) => o.name === '2026-12-07-wrapped')?.detail;
    ok(JSON.stringify(w?.problem) === JSON.stringify(['Mục một dòng một dòng hai.', 'Mục hai']), `AC5.4: mục danh sách Vấn đề gập dòng thành một ý nguyên câu (nhận ${JSON.stringify(w?.problem)})`);
    ok(JSON.stringify(w?.decided) === JSON.stringify(['**Hướng A.** Giữ hai tầng tiếp tục dòng hai.', 'B']), `AC5.4: Hướng đã chốt gập dòng thành một ý nguyên câu (nhận ${JSON.stringify(w?.decided)})`);
    ok(JSON.stringify(w?.risks) === JSON.stringify(['Rủi ro một còn tiếp.']), 'AC5.4: Rủi ro gập dòng thành một ý nguyên câu');
    const d = (name) => m.open.find((o) => o.name === name)?.detail;
    ok(JSON.stringify(d('2026-12-01-para')?.problem) === JSON.stringify(['Câu một.', 'Câu hai.', 'Câu ba.']), `AC5.4: đoạn 3 câu thành 3 ý (nhận ${JSON.stringify(d('2026-12-01-para')?.problem)})`);
    ok(d('2026-12-02-list')?.problem.length === 2, 'AC5.4: danh sách 2 mục thành 2 ý');
    ok(d('2026-12-03-eight')?.problem.length === 6, 'AC5.4: 8 ý chỉ giữ 6');
    ok(d('2026-12-04-long')?.problem.length === 2 && d('2026-12-04-long').problem.every((s) => s.length <= 240), 'AC5.4: ý dài, kể cả không có khoảng trắng, bị cắt còn ≤ 240 ký tự');
    ok(JSON.stringify(d('2026-12-05-from-requirement')?.problem) === JSON.stringify(['Từ yêu cầu.']), 'AC5.4: thiếu mục Vấn đề của design thì lấy Yêu cầu gốc của requirement');
    ok(JSON.stringify(d('2026-12-06-from-brief')?.problem) === JSON.stringify(['Từ brief.']), 'AC5.4: không có design và requirement thì lấy Vấn đề của brief');
    ok(d('2026-12-01-para')?.decided.length === 5 && d('2026-12-01-para').risks.length === 4, 'AC5.4: Hướng đã chốt tối đa 5 ý, Rủi ro tối đa 4 ý');
    ok(d('2026-12-01-para')?.decided[0] === 'Ý số 1' && m.open.find((o) => o.name === '2026-12-01-para').risks === 6, 'AC5.4: ý bỏ dấu "- " đầu dòng; cột Rủi ro vẫn đếm đủ 6');
    ok(d('2026-12-02-list')?.delivered === null && Array.isArray(d('2026-12-02-list').specLines) && Array.isArray(d('2026-12-02-list').docs) && Array.isArray(d('2026-12-02-list').adrs), 'AC5.4: mục đang dở có delivered null và đủ khoá detail');
    ok(JSON.stringify(d('2026-12-01-para')?.docs) === JSON.stringify(['design.md']), 'AC5.4: docs liệt kê tài liệu được giữ');
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
}

// AC5.3 + AC5.2 + AC5.7: R từ spec sống theo bảng Lịch sử, việc đã giao từ git, git lỗi thì chỉ phần git là không đọc được
{
  const r = tmp();
  const SEP = '\x1f';
  const END = '\x1e';
  const longR = `Câu dài ${'chữ '.repeat(100)}`;
  try {
    write(r, 'docs/specs/x/spec.md', `# Spec: x\n## Yêu cầu\n- **x/R1** — Câu một. Nguồn: [a](b)\n- **x/R2** — Câu hai.\n- **x/R3** — ${longR}\n## Lịch sử\n\n| Ngày | Request | ID | Thêm/đổi/bỏ |\n|---|---|---|---|\n| 2026-12-01 | [2026-12-01-done](../../requests/2026-12-01-done/design.md) | x/R1 đến x/R3 | thêm |\n`);
    req(r, '2026-12-01-done', { 'design.md': design('merged abc1234'), 'requirement.md': '# R\n**AC1.1** a\n**AC1.2** b\n' });
    req(r, '2026-12-02-nospec', { 'design.md': design('merged def5678') });
    req(r, '2026-12-03-nohash', { 'design.md': design('merged') });
    const gitLog = (range) => `feat(x): add thing${SEP}Một dòng mô tả dài hơn mười lăm ký tự${END}fix(y): repair${SEP}${END}docs: update${SEP}${END}`;
    const git = (args) => {
      const s = args.join(' ');
      if (s === 'rev-parse --abbrev-ref HEAD') return 'master';
      if (s === 'rev-list --parents -n1 abc1234') return 'abc1234 p1 p2';
      if (s === 'rev-list --parents -n1 def5678') return 'def5678 p1';
      if (s === 'log --no-merges --format=%s%x1f%b%x1e abc1234^1..abc1234^2') return gitLog();
      if (s === 'log --no-merges --format=%s%x1f%b%x1e -1 def5678') return `refactor: one commit${SEP}- Gom hai hàm trùng lặp thành một${END}`;
      if (s === 'diff --name-only abc1234^1 abc1234') return 'core/a.mjs\ncore/b.mjs\ntest/c.mjs';
      if (s === 'diff --name-only def5678^1 def5678') return 'cli/z.mjs';
      throw new Error(`không hỗ trợ: ${s}`);
    };
    const m = build(r, { git });
    const done = (name) => m.done.find((x) => x.name === name)?.detail;
    const spec = done('2026-12-01-done')?.specLines ?? [];
    ok(spec.length === 3 && spec[0] === 'x/R1 (thêm): Câu một.' && spec[1] === 'x/R2 (thêm): Câu hai.' && spec[2].startsWith('x/R3 (thêm): Câu dài'), `AC5.3: dải x/R1 đến x/R3 mở thành 3 dòng (nhận ${JSON.stringify(spec)})`);
    ok(spec.every((l) => l.length <= 260), 'AC5.3: mỗi dòng spec ≤ 260 ký tự');
    ok(JSON.stringify(done('2026-12-02-nospec')?.specLines) === JSON.stringify(['Request không ghi thay đổi spec sống']), 'AC5.3: không có hàng Lịch sử thì ghi Request không ghi thay đổi spec sống');
    const g = done('2026-12-01-done')?.delivered;
    ok(g && typeof g === 'object' && g.commits === 3 && g.files === 3, `AC5.2: 3 commit và 3 file từ khoảng parent 2 (nhận ${JSON.stringify(g)})`);
    ok(g && Object.keys(g.groups).join() === 'Tính năng,Sửa lỗi,Tài liệu' && Object.values(g.groups).every((v) => v.length === 1), `AC5.2: ba nhóm, mỗi nhóm 1 mục (nhận ${g && Object.keys(g.groups)})`);
    ok(g && g.groups['Tính năng'][0] === 'Một dòng mô tả dài hơn mười lăm ký tự' && g.groups['Sửa lỗi'][0] === 'repair' && g.groups['Tài liệu'][0] === 'update', 'AC5.2: commit có body hiện dòng đầu body, không body hiện header bỏ type(scope):');
    ok(g && g.scale.includes('3 commit') && g.scale.includes('core 2') && g.scale.includes('2 AC'), `AC5.2: dòng quy mô có commit, thư mục và AC (nhận ${g?.scale})`);
    const one = done('2026-12-02-nospec')?.delivered;
    ok(one && one.commits === 1 && one.groups.Refactor?.[0] === 'Gom hai hàm trùng lặp thành một', 'AC5.2: commit không phải merge (1 parent) chỉ cho đúng commit đó');
    ok(done('2026-12-03-nohash')?.delivered === 'unreadable', 'AC5.2: không có hash trong dòng Trạng thái thì delivered là unreadable');
    // Gom lô: rev-list và log --name-only một lần cho mọi hash; chỉ còn log theo khoảng chạy riêng từng commit (~55 ms mỗi lệnh trên Windows).
    const calls = [];
    const batched = (args) => {
      const s = args.join(' ');
      calls.push(s);
      if (s === 'rev-list --parents --no-walk=unsorted abc1234 def5678' || s === 'rev-list --parents --no-walk=unsorted def5678 abc1234') return 'abc1234000 p1 p2\ndef5678000 p1';
      if (s.startsWith('log --no-walk=unsorted --first-parent -m --name-only --format=%x1e%H')) return '\x1eabc1234000\n\ncore/a.mjs\ncore/b.mjs\ntest/c.mjs\n\x1edef5678000\n\ncli/z.mjs\n';
      if (s.startsWith('diff ') || s.startsWith('rev-list --parents -n1')) throw new Error(`lệnh lẻ thay vì gom lô: ${s}`);
      return git(args);
    };
    const gb = build(r, { git: batched }).done.find((x) => x.name === '2026-12-01-done')?.detail.delivered;
    ok(gb && gb.commits === 3 && gb.files === 3 && gb.areas[0][0] === 'core', `AC5.2: gom lô cho cùng kết quả (nhận ${JSON.stringify(gb)})`);
    ok(!calls.some((c) => c.startsWith('diff ') || c.startsWith('rev-list --parents -n1')), 'AC5.2: không chạy diff hay rev-list lẻ cho từng commit khi lô đã trả đủ');
    const bad = build(r, { git: brokenGit });
    const dd = bad.done.find((x) => x.name === '2026-12-01-done')?.detail;
    ok(dd?.delivered === 'unreadable' && dd.specLines.length === 3 && dd.problem !== undefined, 'AC5.7: git lỗi thì delivered là unreadable, phần đọc từ file vẫn đủ');
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
}

// AC5.5: chữ từ docs không bao giờ thoát escape vào HTML; chỉ code và b được dựng lại; liên kết bỏ href
{
  const r = tmp();
  try {
    req(r, '2026-12-07-evil', { 'design.md': '# Thiết kế: <img src=x onerror=alert(2)>\n- Trạng thái: approved — nhánh "a" x\n## Vấn đề cần giải quyết\n- Có <script>alert(1)</script>, **đậm**, `mã` và [liên kết](https://example.com/x)\n' });
    const model = build(r);
    const html = renderReviewHtml(model);
    ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;') && !html.includes('<script>alert'), 'AC5.5: <script> trong docs bị escape');
    ok(html.includes('<b>đậm</b>') && html.includes('<code>mã</code>'), 'AC5.5: ** thành b và backtick thành code');
    ok(!html.includes('<img') && html.includes('&lt;img'), 'AC5.5: thẻ trong tiêu đề bị escape');
    ok(!/src="http|href="http|@import/.test(html) && !html.includes('example.com'), 'AC5.5: không tài nguyên ngoài, liên kết markdown chỉ giữ chữ');
    ok(html.includes('title="approved — nhánh &quot;a&quot; x"') && !html.includes('nhánh "a"'), 'AC5.5: dấu " trong thuộc tính title được escape');
    ok(!/[A-Za-z]:[\\/]Users/.test(html) && !html.includes(r), 'AC5.5: HTML không chứa đường dẫn tuyệt đối của máy');
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
}

// AC5.6: bốn tab, thẻ số, phân trang 15 dòng render sẵn, cột phụ co lại, sáng/tối
{
  const done = (i) => ({ date: '2026-12-01', name: `2026-12-01-r${i}`, title: `R ${i}`, hash: 'abc1234', detail: { problem: [], decided: [], risks: [], docs: ['design.md'], adrs: [], specLines: ['Request không ghi thay đổi spec sống'], delivered: 'unreadable' } });
  const model = { head: 'master', action: [], open: [], specChanges: [], done: Array.from({ length: 16 }, (_, i) => done(i)) };
  const html = renderReviewHtml(model);
  ok((html.match(/role="tab"/g) ?? []).length === 4, 'AC5.6: đúng 4 phần tử role="tab"');
  ok(['Cần bạn xử lý', 'Đang dở', 'Thay đổi spec 30 ngày', 'Đã xong'].every((t) => html.includes(t)), 'AC5.6: đủ tên bốn tab nguyên văn');
  ok(/role="tab"[^>]*aria-selected="true"[^>]*>\s*<b>0<\/b>Cần bạn xử lý/.test(html) && (html.match(/aria-selected="true"/g) ?? []).length === 1, 'AC5.6: tab 1 là tab mặc định');
  ok(html.includes('Trang 1/2 · 16 dòng') && html.includes('data-page-size="15"'), 'AC5.6: nhãn Trang 1/2 · 16 dòng (ceil(16 / 15) = 2) và data-page-size render sẵn');
  ok((html.match(/<tr class="r" hidden>/g) ?? []).length === 1, 'AC5.6: chỉ dòng thứ 16 bị ẩn ở trang 1');
  ok(html.includes('width:1%; white-space:nowrap') && html.includes('<th>Request</th>') && html.includes('<th class="nw">Merge</th>'),'AC5.6: cột Request giãn, cột phụ có width:1% và nowrap');
  ok(html.includes('prefers-color-scheme:dark') && html.includes('history.replaceState'), 'AC5.6: có khối sáng/tối và ghi tab vào #hash');
  const small = renderReviewHtml({ ...model, done: model.done.slice(0, 15) });
  ok(!small.includes('class="pager"'), 'AC5.6: 15 dòng thì không có thanh phân trang');
  const bad = renderReviewHtml({ ...model, head: null });
  ok(bad.includes('Không đọc được git'), 'AC5.7: head null thì trang ghi không đọc được git cho Chưa đóng và Việc đã giao');
}

// Text gọn: số đếm từng tab và dòng action, bỏ ký tự điều khiển
{
  const text = renderReviewText({ head: 'master', action: [{ kind: 'Plan sót', item: 'a', request: 'a', todo: 'còn plan.md\x1b[31m' }], open: [], specChanges: [], done: [{}, {}] });
  ok(/Cần bạn xử lý: 1/.test(text) && /Đang dở: 0/.test(text) && /Thay đổi spec 30 ngày: 0/.test(text) && /Đã xong: 2/.test(text), 'text: số đếm từng tab');
  ok(text.includes('[Plan sót] a — còn plan.md') && !text.includes('\x1b'), 'text: dòng action và bỏ ký tự điều khiển');
}

// AC5.8: aip status --review qua runStatus; chỉ --html ghi file; kèm <request>, --part, --watch thì exit 2
{
  const r = tmp();
  const listing = (dir) => fs.readdirSync(dir, { recursive: true }).map(String).sort().join('|');
  const run = (argv, git = fakeGit) => {
    const out = [];
    const err = [];
    const code = runStatus(parse(argv), { cwd: r, out: (s) => out.push(s), err: (s) => err.push(s), git });
    return { code, out: out.join('\n'), err: err.join('\n') };
  };
  try {
    req(r, '2026-12-02-plan-left', { 'design.md': design('merged abc1234'), 'plan.md': '# Plan\n' });
    const before = listing(r);
    const json = run(['status', '--review', '--json']);
    ok(json.code === 0 && ['head', 'action', 'open', 'specChanges', 'done'].every((k) => k in JSON.parse(json.out)), 'AC5.8: --review --json in JSON đủ bốn nhóm');
    const text = run(['status', '--review']);
    ok(text.code === 0 && /Cần bạn xử lý: 1/.test(text.out) && /Đã xong: 1/.test(text.out), `AC5.8: --review in text có số đếm từng tab (nhận ${text.out})`);
    ok(listing(r) === before && !fs.existsSync(path.join(r, '.aip')), 'Focus 3: --json và text không ghi file, không tạo .aip');

    const html = run(['status', '--review', '--html']);
    const page = path.join(r, '.aip', 'review.html');
    ok(html.code === 0 && html.out.trim() === page && fs.existsSync(page) && fs.readFileSync(page, 'utf8').includes('role="tab"'), 'AC5.8: --html ghi .aip/review.html và in đường dẫn');
    ok(fs.readFileSync(path.join(r, '.aip', '.gitignore'), 'utf8') === '*\n', 'AC5.8: thiếu .aip/.gitignore thì --html tạo nó chứa *');
    ok(fs.readdirSync(path.join(r, '.aip')).sort().join() === '.gitignore,review.html', 'AC5.8: --html không ghi file nào khác (không để lại file tạm)');

    for (const argv of [['status', '--review', '2026-12-02-plan-left'], ['status', '--review', '--part', '02'], ['status', '--review', '--watch']]) {
      const bad = run(argv);
      ok(bad.code === 2 && bad.err.length > 0 && bad.out === '', `AC5.8: ${argv.slice(1).join(' ')} → stderr và exit 2 (nhận ${bad.code})`);
    }
    const old = run(['status', '--requests', '--json']);
    ok(old.code === 0 && Array.isArray(JSON.parse(old.out).requests), 'AC5.8: --requests không đổi');
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
}

// Review cuối nhánh: Part vướng bỏ qua request đã đóng; Plan sót tính plan của part; buildStatus lỗi vẫn thành mục; text nêu request
{
  const r = tmp();
  try {
    req(r, '2026-12-01-merged-old', { 'design.md': design('merged abc1234') });
    req(r, '2026-12-02-abandoned', { 'design.md': design('abandoned — bỏ') });
    req(r, '2026-12-03-part-plan', { 'design.md': design('merged abc1234'), 'parts/01-a/plan.md': '# Plan\n' });
    req(r, '2026-12-04-boom', { 'design.md': design('in-progress — nhánh feature/boom') });
    for (const n of ['2026-12-01-merged-old', '2026-12-02-abandoned', '2026-12-04-boom']) write(r, `.aip/runs/${n}/root/progress.md`, 'Task 1: complete\n');
    const asked = [];
    const m = build(r, { buildStatus: ({ request }) => {
      asked.push(request);
      if (request === '2026-12-04-boom') throw new Error('hỏng');
      return { needs: [{ part: '02-x', state: 'blocked', reason: 'cũ' }] };
    } });
    ok(JSON.stringify(asked) === JSON.stringify(['2026-12-04-boom']), `Part vướng: request merged/abandoned không được hỏi buildStatus (nhận ${asked})`);
    ok(m.action.some((a) => a.kind === 'Plan sót' && a.request === '2026-12-03-part-plan' && a.todo.includes('parts/01-a/plan.md')), 'Plan sót: plan.md nằm trong parts/<nn>/ của request merged cũng được báo');
    const boom = m.action.filter((a) => a.kind === 'Part vướng' && a.request === '2026-12-04-boom');
    ok(boom.length === 1 && /không đọc được trạng thái part/.test(boom[0].todo), `Part vướng: buildStatus ném lỗi thì có một mục báo không đọc được (nhận ${JSON.stringify(boom)})`);
    ok(renderReviewText(m).includes('[Part vướng] 2026-12-04-boom'), 'text: mục Part vướng có tên request');
    ok(renderReviewText({ head: 'master', action: [{ kind: 'Part vướng', item: 'part 02-x', request: '2026-12-01-a', todo: 'kẹt' }], open: [], specChanges: [], done: [] }).includes('part 02-x (2026-12-01-a)'), 'text: item khác request thì in kèm tên request');
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
}

// KEPT_DOCS khớp danh sách giữ của check-request: report.md, evol.jsonl, tasks.md được giữ, research.md là file sót
{
  const r = tmp();
  try {
    req(r, '2026-12-01-docs', { 'design.md': design('merged abc1234'), 'report.md': 'x', 'evol.jsonl': 'x', 'tasks.md': 'x', 'research.md': 'x' });
    const m = build(r);
    const strays = m.action.filter((a) => a.kind === 'File làm việc sót');
    ok(strays.length === 1 && strays[0].todo === 'research.md', `KEPT_DOCS: chỉ research.md là file sót (nhận ${JSON.stringify(strays.map((s) => s.todo))})`);
    const docs = m.done[0].detail.docs;
    ok(['report.md', 'evol.jsonl', 'tasks.md'].every((f) => docs.includes(f)) && !docs.includes('research.md'), `KEPT_DOCS: docs giữ lại có report.md, evol.jsonl, tasks.md, không có research.md (nhận ${docs})`);
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
}

// --review kèm --requests bị từ chối như <request>, --part, --watch
{
  const r = tmp();
  try {
    const err = [];
    const code = runStatus(parse(['status', '--review', '--requests']), { cwd: r, out: () => {}, err: (s) => err.push(s), git: fakeGit });
    ok(code === 2 && err.some((s) => s.includes('--requests')), `--review --requests → stderr và exit 2 (nhận ${code})`);
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
}

// Tab "Lỗi của aip" (part 02 aip-evolution-loop, AC5.1): đọc duy nhất evolution/clusters.md do aip-evolve ghi
{
  const ROOT = fileURLToPath(new URL('..', import.meta.url));
  const evolve = await import(new URL('../.claude/skills/aip-evolve/scripts/cluster.mjs', import.meta.url).href);
  const { buildRepoFiles } = await import(new URL('../.claude/skills/aip-evolve/scripts/sanitize.mjs', import.meta.url).href);
  const { loadTaxonomy } = await import(new URL('../core/skills/plan-execution/scripts/evol.mjs', import.meta.url).href);
  const FIX = path.join(ROOT, 'test', 'fixtures', 'aip-evolve');
  const data = evolve.readProjects([path.join(FIX, 'alpha-shop'), path.join(FIX, 'beta-bank')]);
  const clustersMd = evolve.renderClusters({ ...data, ...evolve.clusterIncidents(data.projects, loadTaxonomy()) }, { repoFiles: buildRepoFiles(ROOT), closed: new Set(), date: '2026-12-20' });
  const expected = evolve.parseClusterRows(clustersMd);
  const tabs = (html) => (html.match(/role="tab"/g) ?? []).length;

  // (a) không có clusters.md: model null, bốn tab, text không có dòng
  const a = tmp();
  try {
    const m = build(a);
    ok(m.aipErrors === null, `Lỗi của aip (a): không có clusters.md thì aipErrors null (nhận ${JSON.stringify(m.aipErrors)})`);
    ok(tabs(renderReviewHtml(m)) === 4 && !renderReviewHtml(m).includes('Lỗi của aip'), 'Lỗi của aip (a): HTML giữ bốn tab');
    ok(!renderReviewText(m).includes('Lỗi của aip'), 'Lỗi của aip (a): text không có dòng Lỗi của aip');
  } finally { fs.rmSync(a, { recursive: true, force: true }); }

  // (b) clusters.md sinh từ renderClusters của hai fixture; (c) evol.jsonl không được đọc
  const b = tmp();
  try {
    write(b, 'evolution/clusters.md', clustersMd);
    req(b, '2026-12-09-alpha', { 'design.md': design('merged abc1234'), 'evol.jsonl': '{"evidence":"MARKER-EVOL-LEAK-7f3"}\n' });
    const m = build(b);
    ok(expected.length > 0 && JSON.stringify(m.aipErrors) === JSON.stringify(expected), `Lỗi của aip (b): aipErrors khớp bảng cụm (nhận ${JSON.stringify(m.aipErrors)})`);
    const html = renderReviewHtml(m);
    ok(tabs(html) === 5 && html.includes('Lỗi của aip') && expected.every((c) => html.includes(c.id)), 'Lỗi của aip (b): HTML có tab thứ năm chứa các cụm');
    ok(html.includes('repeat(5,1fr)'), 'Lỗi của aip (b): lưới thẻ số theo năm tab');
    ok(renderReviewText(m).includes(`Lỗi của aip: ${expected.length}`), 'Lỗi của aip (b): text có dòng Lỗi của aip: <n>');
    ok(!JSON.stringify(m).includes('MARKER-EVOL-LEAK-7f3') && !html.includes('MARKER-EVOL-LEAK-7f3'), 'Lỗi của aip (c): chuỗi chỉ có trong evol.jsonl không vào model hay HTML');
  } finally { fs.rmSync(b, { recursive: true, force: true }); }

  // (d) ô từ clusters.md được escape
  const d = tmp();
  try {
    write(d, 'evolution/clusters.md', `${evolve.TABLE_HEADER}\n|---|---|---|---|---|\n| tran-pham-vi:x | 3 | 1 | <script>alert(1)</script> | mở |\n`);
    const html = renderReviewHtml(build(d));
    ok(!html.includes('<script>alert') && html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), 'Lỗi của aip (d): ô có <script> chỉ ra bản escape');
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
}

// Regression 2026-12-08: docs ở thư mục con của gốc git (be-iam-parent/) → --review từng báo 0 ở mọi tab; part ở repo khác vào "Cần bạn xử lý" khi --ledger-root trỏ tới ledger vướng.
{
  const r = tmp();
  const other = tmp();
  try {
    const name = '2026-12-08-split';
    write(r, `.aip/runs/${name}/root/progress.md`, '# Ledger\n');
    write(r, `sub/docs/requests/${name}/design.md`, `${design('in-progress')}## Bảng part\n| Part | Phụ thuộc | Song song | Trạng thái |\n|---|---|---|---|\n| 01-a | — | — | đang làm |\n`);
    write(other, `.aip/runs/${name}/01-a/progress.md`, 'Task 1: start (base abc1234)\nBlocked: chờ tarball\n');
    const run = (extra) => {
      let o = '';
      runStatus(parse(['status', '--review', '--json', ...extra]), { cwd: r, out: (s) => { o = s; }, err: () => {}, git: fakeGit });
      return JSON.parse(o);
    };
    const m = run(['--ledger-root', other]);
    ok(m.open.some((x) => x.name === name), 'docs ở thư mục con: --review thấy request đang dở');
    ok(m.action.some((a) => a.kind === 'Part vướng' && a.item === 'part 01-a' && a.todo === 'chờ tarball'), `ledger ở repo khác: --review đưa part vướng vào Cần bạn xử lý (nhận ${JSON.stringify(m.action)})`);
  } finally { fs.rmSync(r, { recursive: true, force: true }); fs.rmSync(other, { recursive: true, force: true }); }
}

if (fails.length) { console.error(`FAIL ${fails.length}:\n- ${fails.join('\n- ')}`); process.exit(1); }
console.log(`review: ${pass} OK`);
