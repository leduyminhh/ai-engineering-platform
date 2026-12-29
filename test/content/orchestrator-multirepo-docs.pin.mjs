// Pin: docs/requests/2026-12-08-orchestrator-mode-followup, part 03 — chữ của giao thức đa repo (AC3.2, AC5.1, AC5.2):
// file orchestrator-multirepo.md, tài liệu request ở checkout của phiên gốc, Bảng part có hai cột tuỳ chọn Repo và Chạy.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const flat = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8').replace(/\s+/g, ' ');
  const has = (text, words) => words.every((w) => text.includes(w));

  const orch = flat('core', 'skills', 'plan-execution', 'references', 'orchestrator.md');
  const sec = flat('core', 'skills', 'plan-execution', 'references', 'orchestrator-multirepo.md');
  ok(orch.includes('## Đa repo') && orch.indexOf('- Đa repo') > 0 && orch.indexOf('- Đa repo') < orch.indexOf('## Điều kiện vào'), 'AC3.2: orchestrator.md có mục "Đa repo" và dòng mục lục');
  ok(has(sec, ['`Repo`', '`Chạy`', '`session`', '`subagent`', '`inline`', 'mặc định `.`']), 'AC3.1: mục Đa repo nêu cột Repo, Chạy, ba giá trị Chạy và mặc định `.`');
  ok(has(sec, ['merge --no-ff', 'theo từng repo', 'Part <nn>: merged <hash>', '`hash`']), 'AC3.2: merge --no-ff theo từng repo, ghi hash của repo đó');
  ok(has(sec, ['`verified`', '`verify`', 'Part <nn>: verified <hash>', 'không ghi `merged`']), 'AC5.2: part không có commit ghi verified, không ghi merged');
  ok(has(sec, ['checkout của phiên gốc', 'chỉ đọc']), 'AC5.1: mục Đa repo đặt tài liệu request ở checkout của phiên gốc, part chỉ đọc');

  const par = flat('core', 'skills', 'git-worktree', 'references', 'parallel-agents.md');
  ok(has(par, ['checkout của phiên gốc', 'design.md', 'plan.md']), 'AC5.1: parallel-agents.md đặt tài liệu request ở checkout của phiên gốc, part chỉ đọc');

  const tpl = flat('core', 'skills', 'artifact-templates', 'references', 'design.template.md');
  ok(has(tpl, ['| Part | Phụ thuộc | Song song | Trạng thái | Repo | Chạy |', 'session | subagent | inline']), 'AC3.1: design.template.md có Bảng part với cột Repo và Chạy tuỳ chọn');
}
