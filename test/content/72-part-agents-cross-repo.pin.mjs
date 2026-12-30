// Pin tài liệu: part frontend và request nhiều repo (docs/requests/2026-12-22-part-agents-cross-repo).
// Khoá nguyên câu (cả điều kiện lẫn hành động) của quy tắc.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const flat = (name) => fs.readFileSync(path.join(REPO_ROOT, 'core', 'skills', name.startsWith('finish') ? 'branch-finish' : 'plan-execution', 'references', name), 'utf8').replace(/\s+/g, ' ');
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

  const planStructure = fs.readFileSync(path.join(REPO_ROOT, 'plugins', 'engineering', 'skills', 'engineering-plan-writing', 'references', 'plan-structure.md'), 'utf8').replace(/\s+/g, ' ');
  ok(planStructure.includes('Việc ở repo chứa design nằm trong `plan.md` gốc, không thành part; việc đó phải chờ repo khác thì là part `Repo` `.` có Phụ thuộc. Chỉ có một part thì chạy bằng "Chạy theo part", vì chế độ điều phối cần ít nhất hai part.'),
    'AC2.1 plan-structure.md: thiếu chỗ đặt việc của repo chứa design và cách chạy một part');
  has('AC2.1', 'task-loop-parts.md', [
    'Part có `Repo` khác `.` thì worktree, nhánh, ledger và merge theo [orchestrator-multirepo.md](orchestrator-multirepo.md) ở mọi cách chạy; chọn Inline thì chạy lần lượt trong phiên.',
  ]);
  has('AC2.1', 'task-loop-parts.md', [
    'Part có `Repo` khác `.` thì thư mục làm việc và cwd của phiên part là gốc repo của part (như `brief --session` in ra), nhánh là `feature/<slug>` của repo đó, và giữ dòng trust cho thư mục đó.',
  ]);
  has('AC2.1', 'orchestrator-multirepo.md', [
    'Trước part đầu tiên của một repo khác repo chứa `design.md`, root kiểm file đã theo dõi của repo đó sạch (`git -C <repo> status --porcelain --untracked-files=no` rỗng)',
    'tạo `feature/<slug>` từ nhánh đang checkout và ghi vào ledger `root/` dòng `Repo <đường dẫn>: base <nhánh> <hash>`',
    'Nhánh đang checkout không phải nhánh mặc định của repo thì hỏi người dùng; cây bẩn thì dừng.',
    '`review-package.mjs` gọi khi đang đứng ở repo khác repo của part thì head là hash hoặc tên nhánh part, không phải `HEAD`',
  ]);

  has('AC2.4', 'prompts/final-review.md', [
    'mỗi repo có thay đổi tạo một review package riêng, `MERGE_BASE` lấy theo base của repo đó',
    'head là `feature/<slug>` của repo đó, không phải `HEAD`',
    'Vẫn một lần sửa và một lần re-review cho cả request.',
  ]);
  has('AC2.4', 'finish.md', ['- Nhiều repo', '## Nhiều repo']);
  has('AC2.4', 'finish-multirepo.md', [
    'Full suite** chạy ở từng repo có thay đổi, theo `project-knowledge/quality-bar.md` của repo đó.',
    '`Suite: green <hash> — <lệnh> exit 0 (repo <đường dẫn>)`',
    '**G3** là một câu hỏi, nêu cho từng repo: diff, nhánh feature, nhánh gốc',
  ]);
  has('AC2.5', 'finish-multirepo.md', [
    'repo của part được phụ thuộc đứng trước; hai repo không phụ thuộc nhau thì repo chứa design đứng trước.',
    'chưa commit ở repo nào.',
    'Một repo gặp bất kỳ lỗi chặn nào của hai bước đó (cây bẩn, checkout, feature đã là tổ tiên, git từ chối bắt đầu, conflict, suite đỏ) thì `git merge --abort` chỉ ở các repo mà chính lượt này đã bắt đầu merge, không commit gì; merge dở có sẵn từ trước thì giữ nguyên.',
    'Pha hai, chỉ khi pha một xanh ở mọi repo: commit merge theo cùng thứ tự. Commit lỗi thì dừng, báo repo nào đã và chưa merge, không revert.',
    'một dòng `Merged <đường dẫn>: <hash>` cho mỗi repo khác.',
  ]);
  has('AC2.4', 'finish-multirepo.md', [
    'Repo không có commit nào so với base của nó thì bỏ khỏi suite, G3 và merge, và nêu tên trong báo cáo.',
    'G3 liệt kê mọi commit sẽ tạo (`docs(evolution)`, một commit merge cho mỗi repo, một commit docs); duyệt rõ là đồng ý đúng danh sách đó',
  ]);
  has('AC2.4', 'prompts/final-review.md', [
    'repo khác repo chứa design bắt buộc dùng plan của part ở repo đó',
    'Auditor (khi được gọi) nhận package của mọi repo.',
    'Package không chạm phía backend hay frontend thì giao cho một reviewer đã gọi, chưa gọi reviewer nào thì `general-purpose`.',
  ]);
  has('AC2.4', 'self-review.md', ['Dòng `Suite: green` giữ hậu tố `(repo <đường dẫn>)` và so theo từng repo.']);
  has('AC2.4', 'self-review.md', ['mốc so sánh, diff cả nhánh và full suite lấy theo từng repo; lượt quét nhận diff của mọi repo.']);
}
