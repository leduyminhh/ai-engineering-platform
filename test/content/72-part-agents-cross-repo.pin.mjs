// Pin tài liệu: part frontend và request nhiều repo (docs/requests/2026-12-22-part-agents-cross-repo).
// Khoá nguyên câu (cả điều kiện lẫn hành động) của quy tắc.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const flat = (name) => fs.readFileSync(path.join(REPO_ROOT, 'core', 'skills', 'plan-execution', 'references', name), 'utf8').replace(/\s+/g, ' ');
  const has = (ac, name, phrases) => {
    const text = flat(name);
    for (const phrase of phrases) ok(text.includes(phrase), `${ac} ${name}: thiếu "${phrase}"`);
  };

  has('AC1.1', 'orchestrator.md', [
    '**Part frontend** là part có ít nhất một task `FE-UI`, `FE-INT` hoặc `E2E` trong `parts/<nn>-<part-slug>/plan.md`.',
    'part frontend không giao cho worker: root tự lái part đó theo mục "Subagent + review song song" của `task-loop-parts.md`',
    'Trần 3 part có việc nền tính chung cho cả worker và part do root lái.',
  ]);
  has('AC1.2', 'orchestrator.md', [
    'Part do root lái không có `report.md` nên không chạy `consume`.',
    '`git -C <repo> diff --name-only <base>..<nhánh part>` (part tuần tự: `<base>` là HEAD trước task đầu, `<nhánh part>` là `HEAD`), bỏ qua `docs/requests/<request>/`',
    'Có file ngoài hợp `**Files:**` của part hoặc còn file chưa commit thì không merge',
    'root ghi file đó vào `**Files:**` của task trong plan part trước khi đối chiếu',
  ]);
  has('AC1.3', 'orchestrator.md', ['Part không phải frontend vẫn giao worker như cũ.']);
  has('AC1.1', 'orchestrator.md', [
    'Root không chạy bước 4 (Brief) ở trên cho part đó; ở bước 4 của mục kia root chỉ ghi `Part: complete <hash>`, còn merge theo đoạn "Part do root lái".',
    'Part frontend tuần tự không tạo worktree và nhánh part: commit trên `feature/<slug>` của repo part, thay cho bước 1 và chỗ nói worktree của mục đó.',
  ]);
  has('AC1.2', 'orchestrator.md', [
    'Part song song: `<base>` là BASE của `Task 1` trong ledger part.',
    'kiểm cây sạch ở worktree của part (part tuần tự: ở checkout của repo part), cả hai phép kiểm bỏ qua `docs/requests/<request>/`',
  ]);
  has('AC1.1', 'task-loop-parts.md', [
    '(part frontend tuần tự của chế độ điều phối không tạo worktree, theo `orchestrator.md`)',
    'Part frontend tuần tự của chế độ điều phối thay đường dẫn worktree bằng checkout của repo part và commit trên `feature/<slug>`.',
  ]);
  has('AC1.3', 'inline.md', [
    'Ở chế độ điều phối part (`orchestrator.md`), mỗi part `subagent` không phải frontend do một subagent nền',
    'Subagent part của chế độ điều phối part là trường hợp riêng, xem mục "Subagent part"',
  ]);
  for (const [name, phrase] of [
    ['task-loop-parts.md', 'trừ part frontend: root lái part đó theo mục "Subagent + review song song" bên dưới'],
    ['task-loop-parts.md', 'và cho part frontend của chế độ điều phối part'],
    ['task-loop.md', 'trừ part frontend (root lái, review từng task)'],
    ['task-size.md', 'trừ part frontend (root lái, review từng task)'],
    ['inline.md', 'Part frontend của chế độ điều phối không theo mục này: root lái từng task'],
  ]) has('AC1.1', name, [phrase]);
}
