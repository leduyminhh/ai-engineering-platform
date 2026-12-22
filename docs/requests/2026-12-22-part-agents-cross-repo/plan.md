# Part frontend gọi agent và request nhiều repo — Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Part frontend ở chế độ điều phối được giao đúng agent frontend; request có part ở repo khác chạy được từ task tới merge.
**Architecture:** Script Node đọc cột `Repo` của Bảng part qua một hàm chung; quy tắc điều phối và kết thúc nhánh đặt ở `references/`.
**Tech Stack:** Node.js 20+ (ESM, chỉ built-in), Markdown.
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/plan-execution/scripts/workspace.mjs` | Thư mục chạy đúng repo của part; liệt kê gốc `.aip` của request | 1 |
| `core/skills/artifact-templates/scripts/check-request.mjs` | Cột `Repo` ở Bảng part; đường dẫn test theo repo | 1, 3 |
| `core/skills/plan-execution/scripts/ledger.mjs` | Đọc ledger ở mọi gốc | 2 |
| `core/skills/plan-execution/scripts/evol.mjs` | Đọc ledger ở mọi gốc | 2 |
| `core/skills/plan-execution/scripts/review-package.mjs` | Chạy git ở repo của part | 2 |
| `cli/lib/status.mjs` | Tìm ledger part theo cột `Repo` | 4 |
| `core/skills/plan-execution/references/orchestrator.md` | Part frontend do root lái; nhánh ở repo khác | 5, 6 |
| `core/skills/plan-execution/references/task-loop-parts.md` | Câu chữ part frontend; trỏ "Đa repo" | 5, 6 |
| `core/skills/plan-execution/references/task-loop.md` | Phạm vi review từng task | 5 |
| `core/skills/plan-execution/references/task-size.md` | Phạm vi cỡ task | 5 |
| `core/skills/plan-execution/references/inline.md` | Phạm vi mục "Subagent part" | 5 |
| `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` | Một part ở repo khác | 6 |
| `core/skills/plan-execution/references/finish.md` | Kết thúc nhánh nhiều repo | 7 |
| `core/skills/plan-execution/references/prompts/final-review.md` | Review package mỗi repo | 7 |
| `core/skills/plan-execution/references/self-review.md` | Tự rà soát mỗi repo | 7 |
| `core/.manifest.json`, `plugins/engineering/.manifest.json`, `plugins/_versions.lock.json` | Version | 8 |
| `test/content/71-multirepo-scripts.pin.mjs` | Test script với hai repo tạm | 1, 2, 3 |
| `test/status.test.mjs` | Test `aip status` | 4 |
| `test/content/72-part-agents-cross-repo.pin.mjs` | Pin quy tắc chữ | 5, 6, 7 |

## Global Constraints

- "Part frontend" là part có ít nhất một task `FE-UI`, `FE-INT` hoặc `E2E`.
- Request không có cột `Repo`, hoặc `Repo` là `.`: kết quả script y như cũ.
- Đường dẫn `Repo` tính như `dispatch.mjs` (`repoRoot`): `path.resolve(<toplevel của thư mục request>, repo)`, rồi toplevel của đường dẫn đó; không phải repo git thì lỗi, không lui về repo hiện tại.
- Script chỉ dùng built-in của Node.
- Không sửa `SKILL.md` của `plan-execution`, `workflows/`, `dispatch.mjs brief --ci`.
- Pin cũ giữ nguyên chuỗi: `chế độ inline và part của chế độ điều phối part` (`task-loop.md`, `task-size.md`), ``Phía gọi ở repo khác thì mỗi repo một part: `design.md` khai `## Bảng part` có cột `Repo` `` (`plan-structure.md`), heading `## Subagent part` (`inline.md`).
- Nội dung `references/` và lỗi script viết tiếng Việt có dấu; header commit tiếng Anh, commit qua `core:git-workflow`, không `Co-Authored-By`.
- Spec sống (`workflows`, `artifact-templates`) cập nhật ở bước 2 của `finish.md`, không phải task.
- Lệnh kiểm cuối nhánh: `npm test`, `npm run build` exit 0.

## Review Focus

- Thư mục đang đứng là worktree của repo part: script dùng HEAD của worktree đó, không nhảy về checkout chính — test ở Task 2.
- `Repo` trỏ thư mục không tồn tại hoặc không phải repo git: lệnh thoát lỗi, không ghi `.aip` ở repo khác — test ở Task 1.
- Bảng part bốn cột hoặc request không chia part: đường dẫn workspace, kết quả `parsePartTable` không đổi — test ở Task 1 và test cũ 33, 35.
- `aip status` với part ở repo khác chưa bắt đầu vẫn là "chưa làm", không thành "chưa rõ" — test ở Task 4.
- Văn bản mới mâu thuẫn câu cũ "Worker `subagent` không ... review từng task" — Task 5 Step 3 grep lại cả thư mục `references/`.

### Task 1: Thư mục chạy đúng repo của part
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 10'
**Phủ AC:** AC2.2
**Files:**
- Modify: `core/skills/plan-execution/scripts/workspace.mjs`
- Modify: `core/skills/artifact-templates/scripts/check-request.mjs`
- Test: `test/content/71-multirepo-scripts.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `parsePartTable(designText).rows[].repo` (chuỗi, chỉ có khi bảng có cột `Repo`, ô trống hoặc `—` là `.`); `workspaceDirs(planArg, deps)` trả `main`, `top` của repo part; `requestRoots(planArg, deps) → string[]` (gốc tuyệt đối, không trùng: repo đang đứng, worktree đang đứng, repo chứa design, repo từng part)

- [ ] **Step 1:** Viết test với hai repo tạm (design ở `api`, part `01-web` có `Repo` `../web`): AC2.2 `ledger.mjs` và `task-brief.mjs` chạy từ `api` ghi vào `web/.aip/runs/<request>/01-web/`, không tạo thư mục part trong `api/.aip`; chạy từ `web` cũng cùng chỗ; `Repo` sai thoát khác 0 và không ghi; bảng bốn cột giữ đường dẫn cũ. Chạy `node test/validate.mjs --only multirepo-scripts`, mong đỏ.
- [ ] **Step 2:** Thêm `repo` vào `parsePartTable` (đọc theo tên cột), cho `workspaceDirs` đọc `design.md` khi plan là plan part, thêm `requestRoots`. Chạy lại lệnh trên, mong xanh.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only request-parts` và `--only artifact-templates`, mong xanh; commit.

### Task 2: Đọc ledger mọi repo và review package ở repo part
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 10'
**Phủ AC:** AC2.2
**Files:**
- Modify: `core/skills/plan-execution/scripts/ledger.mjs`
- Modify: `core/skills/plan-execution/scripts/evol.mjs`
- Modify: `core/skills/plan-execution/scripts/review-package.mjs`
- Test: `test/content/71-multirepo-scripts.pin.mjs`

**Interfaces:**
- Consumes: `requestRoots`, `workspaceDirs`
- Produces: `review-package.mjs <base> <head> --plan <plan của part>` chạy git ở repo part khi thư mục đang đứng thuộc repo khác

- [ ] **Step 1:** Thêm test: AC2.2 `Ruling:`, `minor (deferred):`, `Sự cố:` ghi ở ledger part trong `web` xuất hiện ở `--rulings`, `--minors`, `--incidents` chạy từ `api`; `evol.mjs measure` từ `api` đếm ledger của part ở `web`; review package gọi từ `api` chứa diff của `web`; gọi từ worktree của `web` với head `HEAD` chứa commit của worktree. Chạy `node test/validate.mjs --only multirepo-scripts`, mong đỏ.
- [ ] **Step 2:** `ledgerLines` và `evol.mjs` duyệt `requestRoots`; `review-package.mjs` chạy git bằng `-C <repo part>` khi repo chính của thư mục đang đứng khác của part. Chạy lại, mong xanh.
- [ ] **Step 3:** Chạy `node test/evol.test.mjs` và `node test/validate.mjs --only ledger`, mong xanh; commit.

### Task 3: check-request tìm file test ở repo của part
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 6'
**Phủ AC:** AC2.3
**Files:**
- Modify: `core/skills/artifact-templates/scripts/check-request.mjs`
- Test: `test/content/71-multirepo-scripts.pin.mjs`

**Interfaces:**
- Consumes: `parsePartTable(designText).rows[].repo`
- Produces: `readTest(path, planFile)` trong `checkRequest` (tham số thứ hai tuỳ chọn)

- [ ] **Step 1:** Thêm test: AC2.3 file test của part chỉ có ở `web` và nhắc `AC1.1` → không W9, không W7; file thiếu thật ở `web` → W9; `--base <ref>` chỉ tính dòng thêm trong `web`. Chạy `node test/validate.mjs --only multirepo-scripts`, mong đỏ.
- [ ] **Step 2:** `main` dựng `readTest` theo gốc của từng plan part; `checkRequest` truyền tên plan. Chạy lại, mong xanh.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only artifact-templates`, mong xanh; commit.

### Task 4: aip status thấy part ở repo khác
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 8'
**Phủ AC:** AC2.2
**Files:**
- Modify: `cli/lib/status.mjs`
- Test: `test/status.test.mjs`

**Interfaces:**
- Consumes: `parsePartTable(designText).rows[].repo`
- Produces: không có

- [ ] **Step 1:** Thêm test: AC2.2 part `Repo` `../web` có ledger ở `web/.aip` hiện đúng số task xong mà không truyền `--ledger-root`; part đó chưa có ledger là `todo`; `Repo` trỏ chỗ không tồn tại là `unknown` kèm lý do. Chạy `node test/status.test.mjs`, mong đỏ.
- [ ] **Step 2:** `buildStatus` tìm ledger của part ở repo trong cột `Repo` trước, rồi `runsRoot` và `ledgerRoots`. Chạy lại, mong xanh; commit.

### Task 5: Part frontend do root lái
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 10'
**Phủ AC:** AC1.1, AC1.2, AC1.3
**Files:**
- Modify: `core/skills/plan-execution/references/orchestrator.md`
- Modify: `core/skills/plan-execution/references/task-loop-parts.md`
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Modify: `core/skills/plan-execution/references/task-size.md`
- Modify: `core/skills/plan-execution/references/inline.md`
- Test: `test/content/72-part-agents-cross-repo.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: thuật ngữ `part frontend` (định nghĩa ở `orchestrator.md`)

- [ ] **Step 1:** Viết pin: AC1.1 `orchestrator.md` định nghĩa part frontend và giao bằng "Subagent + review song song"; AC1.2 có lệnh `git -C <repo> diff --name-only <base>..<nhánh part>`, bỏ qua `docs/requests/<request>/`, không merge khi có file ngoài hoặc cây bẩn; AC1.3 part không phải frontend vẫn giao worker. Chạy `node test/validate.mjs --only part-agents-cross-repo`, mong đỏ.
- [ ] **Step 2:** Sửa bước "Giao" và "Thu" của `orchestrator.md` theo design mục 1 (gồm: trần 3 part tính chung; tuần tự thì không worktree, `<base>` là HEAD trước task đầu; mở rộng `**Files:**` bằng `Ruling:` thì ghi vào plan part trước khi đối chiếu), rồi sửa bốn file còn lại cho khớp.
- [ ] **Step 3:** Chạy lại lệnh pin và `node test/validate.mjs --only cli-part-subagent-review`, mong xanh; grep `không review từng task|giao cả part` trong `references/`, mọi chỗ còn lại phải khớp quy tắc mới; commit.

### Task 6: Một part ở repo khác
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 6'
**Phủ AC:** AC2.1
**Files:**
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md`
- Modify: `core/skills/plan-execution/references/task-loop-parts.md`
- Modify: `core/skills/plan-execution/references/orchestrator.md`
- Test: `test/content/72-part-agents-cross-repo.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: dòng ledger `root/` `Repo <đường dẫn>: base <nhánh> <hash>`

- [ ] **Step 1:** Thêm pin: AC2.1 `plan-structure.md` nói việc ở repo chứa design nằm trong `plan.md` gốc (phải chờ repo khác thì là part `Repo` `.`), một part thì "Chạy theo part"; `task-loop-parts.md` "Chế độ part" trỏ "Đa repo" cho `Repo` khác `.`; `orchestrator.md` "Đa repo" có bước tạo `feature/<slug>` (cây sạch, hỏi khi nhánh đang checkout không phải mặc định, dòng `Repo <đường dẫn>: base`), và `review-package.mjs` gọi từ repo khác thì truyền hash hoặc tên nhánh part. Chạy `node test/validate.mjs --only part-agents-cross-repo`, mong đỏ.
- [ ] **Step 2:** Sửa ba file theo design mục 2. Chạy lại cùng `--only fe-consumer-planning`, mong xanh; commit.

### Task 7: Review cuối và kết thúc nhánh nhiều repo
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 10'
**Phủ AC:** AC2.4, AC2.5
**Files:**
- Modify: `core/skills/plan-execution/references/finish.md`
- Modify: `core/skills/plan-execution/references/prompts/final-review.md`
- Modify: `core/skills/plan-execution/references/self-review.md`
- Test: `test/content/72-part-agents-cross-repo.pin.mjs`

**Interfaces:**
- Consumes: dòng ledger `Repo <đường dẫn>: base <nhánh> <hash>`
- Produces: dòng ledger `Suite: green <hash> — <lệnh> exit 0 (repo <đường dẫn>)`

- [ ] **Step 1:** Thêm pin: AC2.4 `final-review.md` mỗi repo một review package, một vòng sửa; `finish.md` có mục "Nhiều repo" (kèm dòng mục lục), suite từng repo, một câu G3 nêu diff, nhánh feature, nhánh gốc từng repo; AC2.5 merge hai pha (`--no-commit` và suite ở mọi repo trước commit đầu, thứ tự Phụ thuộc, `git merge --abort` mọi repo khi lỗi, không revert, ghi hash từng repo). Chạy `node test/validate.mjs --only part-agents-cross-repo`, mong đỏ.
- [ ] **Step 2:** Viết theo design mục 4; `self-review.md` lấy mốc, diff, suite theo từng repo. Chạy lại cùng `--only finish`, mong xanh; commit.

### Task 8: Bump, lock và full suite
**Kind:** TOOLING
**TDD:** không — chỉ đổi version và file lock
**Ước lượng:** 10'
**Phủ AC:** AC3.1
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/engineering/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/content/72-part-agents-cross-repo.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Bump minor `core` và `engineering`; `npm run build`; `node cli/lib/versions.mjs --lock`, mong exit 0.
- [ ] **Step 2:** AC3.1 `npm test`, mong exit 0; commit.
