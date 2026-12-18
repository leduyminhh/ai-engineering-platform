# Cắt phần nặng của quy trình thực thi Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** quy trình thực thi của aip không chạy full suite ở từng task, cho thay đổi một task đi một lượt review độc lập, chạy full suite một lần mỗi nhánh, bump version một lần mỗi nhánh, chặn phình phạm vi và gom câu hỏi chặn trước Task 1.
**Architecture:** R4 là code (`cli/lib/versions.mjs`) có test hành vi (Task 1). R1–R3, R5, R6 là văn bản skill và workflow, pin bằng một file pin mới viết đỏ trước (Task 2) rồi sửa nội dung cho xanh (Task 3–6). Task 7 sửa pin cũ đổi nghĩa, bump version và lock.
**Tech Stack:** Markdown tiếng Việt, Node ESM thuần (`test/content/*.pin.mjs`, `test/contract/60-versions.contract.mjs`, `node test/validate.mjs --only <substr>`).
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** requirement.md

Đường dẫn tính từ gốc repo. Nhánh `feature/execution-weight-cut`.

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `cli/lib/versions.mjs` | `planLock(current, previous, base)`, `lockDecision` truyền `base`, `main` đọc lock nhánh gốc (`--base <ref>`, mặc định `master`) | Task 1 |
| `test/contract/60-versions.contract.mjs` | ca hành vi `planLock` với `base` (AC4.1–AC4.4), ca `main` đọc lỗi thì luật cũ (AC4.5 nếu kiểm được) | Task 1 |
| `CLAUDE.md` | dòng "Version gate" nêu `--lock` so với lock nhánh gốc | Task 1 |
| `test/content/68-execution-weight-cut.pin.mjs` | pin nội dung R1, R2, R3, R5, R6 và ADR-0010 | Task 2 |
| `core/skills/plan-execution/references/prompts/implementer.md` | R1: bước 5 thắng checklist skill domain trong vòng task; R5: DoD ngoài brief vào `remaining_risks`, vòng sửa không mở rộng | Task 3 |
| `plugins/backend/agents/backend-implementer.md` | R1: bước 6 trong vòng task chỉ compile + test hẹp | Task 3 |
| `plugins/backend/skills/backend-implement/references/checklist.md` | R1: ngoại lệ vòng task ở mục "Build xanh" | Task 3 |
| `plugins/backend/skills/backend-migrate-architecture/SKILL.md`, `plugins/backend/skills/backend-refactor/SKILL.md` | R1: gọi từ vòng task thì mỗi lô/bước chỉ compile + test hẹp + test kiến trúc | Task 3 |
| `core/skills/plan-execution/references/task-size.md` | R2: mục "Đường một lượt" (điều kiện, `numstat`, ví dụ 80/81, quay về đường đầy đủ) | Task 4 |
| `core/skills/plan-execution/references/task-loop.md` | R2: trỏ "Đường một lượt", dòng ledger `review gộp`; R6: "Rà plan trước khi chạy" gom quyết định ngỏ vào thẻ Cách thực thi, `blocked` sau đó trả bằng `Ruling:` | Task 4 |
| `core/skills/plan-execution/references/prompts/final-review.md` | R2: mục "Lượt gộp" (opus, context sạch, tiêu chí review cuối + `sweep.md`, `--role final-review`) | Task 4 |
| `core/skills/plan-execution/references/self-review.md` | R2: bỏ bước 1 sau lượt gộp, grader có điều kiện, bỏ auditor khi không có code production, biến thể bugfix cỡ nhỏ; R3: "Thứ tự sau bước sửa" | Task 5 |
| `core/skills/plan-execution/references/finish.md` | R3: bước 4 ghi `Suite: green <hash> — <lệnh> exit 0`; "Merge local theo khoá" bỏ suite khi điều kiện đạt | Task 5 |
| `workflows/feature/WORKFLOW.md`, `workflows/feature/references/documents.md` | R2: thay đổi nhỏ do session chính tự ghi `requirement.md`, builder check giữ | Task 6 |
| `workflows/bugfix/references/small.md`, `workflows/bugfix/references/commit.md` | R2: Bước 8 thêm tiêu chí sweep, tự rà soát bỏ bước 1; R3: `Suite: green` ở Evidence Bước 7, merge bỏ suite khi điều kiện đạt | Task 6 |
| pin hiện có đổi nghĩa (dò ở Task 7) | chỉ sửa khẳng định đổi nghĩa | Task 7 |
| `core/.manifest.json`, `plugins/backend/.manifest.json`, `workflows/.manifest.json`, `plugins/_versions.lock.json` | bump một mức minor mỗi manifest rồi lock | Task 7 |

## Global Constraints

- Token nguyên văn mà pin kiểm (đổi ở đây thì đổi cả pin): `Đường một lượt`; `review gộp`; `Lượt gộp`; `context sạch`; `sweep.md`; `--role final-review`; `Suite: green`; `git merge-base --is-ancestor`; `--base`; ngưỡng `80` dòng; ví dụ `81`; `remaining_risks`; `Ruling:`; `thẻ Cách thực thi`.
- Điều kiện đường một lượt: cỡ "thay đổi nhỏ" (không `plan.md`) hoặc plan đúng một task; sau commit `git diff --numstat <BASE>..HEAD`: tổng thêm + xoá của file production ≤ 80, không file ngoài `**Files:**`/`requirement.md`, không đường dẫn nhạy cảm (điều kiện (4) của `task-size.md`), không file nhị phân. Áp cả task TDD `có` (đã chốt ở G1). Vượt thì quay về đường đầy đủ, không làm lại phần đã xong.
- Lượt gộp: một subagent `opus`, context sạch, tiêu chí `final-review.md` (`spec_verdict`, AC, Review Focus, `tdd.red`/`tdd.green` qua mục Commits) cộng `sweep.md` (bug tái hiện được, `file:line`, cách tái hiện); `result-check.mjs --role final-review`. Grader chỉ chạy khi ledger có `Sự cố:` hoặc `Ruling:`, hoặc có bug tái hiện được; auditor bỏ khi diff không có file code production.
- R3: rerun và bỏ suite chỉ khi mọi commit sau hash `Suite: green` đụng riêng `docs/requests/<request đang làm>/`; thiếu dòng thì chạy như cũ. Nhánh gốc theo `finish.md` bước 6.
- R4: `planLock` thuần; có `base` thì từ chối khi hash đổi so với `previous` mà version không cao hơn version trong `base` (so semver); plugin không có trong `base` thì cho; không `base` thì luật cũ. `diffLock` không đổi.
- Không đổi: `result-check.mjs`, `ledger.mjs`, `check-request.mjs`, contract đầu ra, danh sách sáu loại dừng ở `plan-execution/SKILL.md`, luật cỡ task của ADR-0005, `plugins/frontend`, `description` skill (giữ `test/routing/rank1.lock.json`).
- Gọi skill `aip-add-content` trước khi sửa `core/`, `plugins/`, `workflows/`. Mỗi `task-loop*.md` ≤ 24.000 ký tự; `SKILL.md` trong trần `test/skill-size.lock.json`; reference dài hơn 100 dòng có `## Mục lục` khớp H2.
- Ngưỡng 80 ghi [Unverified]; không đường dẫn ổ đĩa hay tên project của người dùng trong file (AC7.5).
- Tiếng Việt có dấu, UTF-8 không BOM, LF. Commit qua `core:git-workflow`, header tiếng Anh, body tiếng Việt, không `Co-Authored-By`; một lệnh Bash mỗi lần gọi, không `&&`. Kiểm hẹp: `node test/validate.mjs --only <substr>`; không chạy `npm test` ở từng task.

## Review Focus

- Luật cũ của `--lock` vẫn giữ khi không đọc được lock nhánh gốc (AC4.4, AC4.5): ca test ở Task 1.
- Đường một lượt không áp cho plan nhiều task, đường dẫn nhạy cảm, file nhị phân hay diff > 80 (AC2.1, AC2.8): ca pin ở Task 2, văn bản ở Task 4.
- Lượt gộp mang đủ hai nhóm tiêu chí (AC2.3): ca pin kiểm cả `spec_verdict` và bug tái hiện được trong mục "Lượt gộp".
- R3 không bỏ suite khi commit sau hash đụng file ngoài thư mục request (AC3.2, AC3.3).
- Ngoài vòng task, skill backend vẫn build + full test (AC1.2–AC1.4).

### Task 1: `--lock` so với lock nhánh gốc
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC4.1, AC4.2, AC4.3, AC4.4, AC4.5, AC4.6
**Files:**
- Modify: `cli/lib/versions.mjs`
- Modify: `CLAUDE.md`
- Test: `test/contract/60-versions.contract.mjs`

**Interfaces:**
- Consumes: `planLock(current, previous)`, `lockDecision(current, previous)`, `main(argv)` hiện có
- Produces: `planLock(current, previous, base?)`; `lockDecision(current, previous, base?)`; `main` nhận `--base <ref>` (mặc định `master`), đọc `git show <ref>:plugins/_versions.lock.json`, lỗi thì `base` vắng

- [ ] **Step 1:** Thêm vào `60-versions.contract.mjs` bốn ca `planLock` (AC4.1 version > base thì cho; AC4.2 version bằng base thì từ chối; AC4.3 plugin không có trong base thì cho; AC4.4 không base thì luật cũ) và một ca AC4.5 (hàm đọc lock nhánh gốc trả rỗng khi ref không tồn tại; nếu chỉ kiểm được qua `main` thì dùng repo git tạm trong `os.tmpdir()`, không kiểm được thì ghi `not_run` kèm lý do).
- [ ] **Step 2:** Chạy `node test/validate.mjs --only versions`, mong đợi đỏ ở các ca mới (exit khác 0); ghi `red:`.
- [ ] **Step 3:** Commit test đỏ riêng (`test(versions): pin lock comparison against base branch`).
- [ ] **Step 4:** Sửa `versions.mjs` theo Interfaces; giữ `planLock` thuần, I/O git ở `main` hoặc một hàm đọc riêng; sửa dòng "Version gate" của `CLAUDE.md`.
- [ ] **Step 5:** Chạy `node test/validate.mjs --only versions`, mong đợi exit 0; chạy `node cli/lib/versions.mjs --lock` trên nhánh hiện tại, mong đợi không từ chối vì nội dung chiếu chưa đổi.
- [ ] **Step 6:** Commit (`feat(versions): compare --lock against base branch lock`).

### Task 2: Pin `execution-weight-cut` đỏ trước
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC7.1, AC1.1, AC1.2, AC1.3, AC1.4, AC2.1, AC2.2, AC2.3, AC2.4, AC2.5, AC2.6, AC2.7, AC2.8, AC2.9, AC3.1, AC3.2, AC3.3, AC5.1, AC6.1, AC6.2
**Files:**
- Create: `test/content/68-execution-weight-cut.pin.mjs`
- Test: `test/content/68-execution-weight-cut.pin.mjs`

**Interfaces:**
- Consumes: bộ token ở Global Constraints; cấu trúc pin của `test/content/67-workflow-trim.pin.mjs`; helper `test/task-loop-text.mjs` nếu có
- Produces: `node test/validate.mjs --only execution-weight-cut`; mỗi ca có ID AC trong tên

- [ ] **Step 1:** Đọc `67-workflow-trim.pin.mjs` làm mẫu (cách đọc file, `ok(...)`, tên ca).
- [ ] **Step 2:** Viết pin: mỗi AC một ca kiểm token hoặc câu ngắn ở đúng file theo Bản đồ file; AC2.3 kiểm cả `spec_verdict` và `sweep.md` trong mục "Lượt gộp"; AC2.4 và AC2.9 kiểm ADR-0010 (`Trạng thái: Proposed`, nhắc ADR-0005, lập luận dải diff `<BASE>..HEAD`); AC6.2 kiểm `task-loop.md` nêu `Ruling:` và sáu loại dừng. Chỉ pin token và câu ngắn.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only execution-weight-cut`, mong đợi đỏ ở mọi ca trừ AC2.4/AC2.9 (ADR đã có); ghi `red:`.
- [ ] **Step 4:** Commit test đỏ riêng (`test(plan-execution): pin execution weight cut rules`); hook chặn commit đỏ thì ghi `Ruling:` và gộp với Task 3.

### Task 3: Chặn full suite domain và phình phạm vi (R1, R5)
**Kind:** DOCS
**Ước lượng:** 20'
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC1.5, AC5.1
**Files:**
- Modify: `core/skills/plan-execution/references/prompts/implementer.md`
- Modify: `plugins/backend/agents/backend-implementer.md`
- Modify: `plugins/backend/skills/backend-implement/references/checklist.md`
- Modify: `plugins/backend/skills/backend-migrate-architecture/SKILL.md`
- Modify: `plugins/backend/skills/backend-refactor/SKILL.md`

**Interfaces:**
- Consumes: bước 5 của `implementer.md` ("test hẹp, không full suite"); `finish.md` bước 4
- Produces: câu ưu tiên vòng task trong năm file; câu R5 trong `implementer.md`

- [ ] **Step 1:** Gọi skill `aip-add-content`. Sửa năm file: trong vòng task (prompt theo `implementer.md`) chỉ compile + test hẹp, full suite ở `finish.md` bước 4; ngoài vòng task giữ build + full test. `implementer.md` thêm R5 (DoD skill domain ngoài brief → `remaining_risks`, không làm; vòng sửa chỉ sửa finding đã giao).
- [ ] **Step 2:** Đối chiếu khẳng định với code: grep `plugins/frontend/skills plugins/frontend/agents` cho "full suite|full test" (AC1.5), đo `node scripts/skill-size.mjs`.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only execution-weight-cut` (ca AC1.x, AC5.1 xanh), `node test/validate.mjs --only skill-size`, `node test/validate.mjs --only references`.
- [ ] **Step 4:** Commit (`docs(plan-execution): keep full suite out of task loop in backend skills`).

### Task 4: Đường một lượt và gom câu hỏi chặn ở `plan-execution` (R2, R6)
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC2.1, AC2.2, AC2.3, AC2.4, AC2.8, AC6.1, AC6.2
**Files:**
- Modify: `core/skills/plan-execution/references/task-size.md`
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Modify: `core/skills/plan-execution/references/prompts/final-review.md`

**Interfaces:**
- Consumes: mục "Cỡ task và review từng task", "Rà plan trước khi chạy" của `task-loop.md`; `prompts/sweep.md`
- Produces: mục "Đường một lượt" ở `task-size.md`; dòng ledger `Task <n>: complete (commits <a>..<b>, review gộp)`; mục "Lượt gộp" ở `final-review.md`

- [ ] **Step 1:** Gọi skill `aip-add-content`. `task-size.md`: mục "Đường một lượt" theo Global Constraints, hai ví dụ `calc` 50 + 30 = 80 (giữ) và 50 + 31 = 81 (quay về đường đầy đủ), cập nhật `## Mục lục` nếu > 100 dòng.
- [ ] **Step 2:** `task-loop.md`: dòng trỏ "Đường một lượt", bỏ task review/re-review cho task đạt, dòng ledger `review gộp`; R6 ở "Rà plan trước khi chạy". Đo ký tự ≤ 24.000.
- [ ] **Step 3:** `final-review.md`: mục "Lượt gộp", trỏ tiêu chí `sweep.md` thay vì chép.
- [ ] **Step 4:** Chạy `node test/validate.mjs --only execution-weight-cut` (ca AC2.1–AC2.4, AC2.8, AC6.x xanh), `--only references`, `--only workflow-trim`.
- [ ] **Step 5:** Commit (`docs(plan-execution): add single review pass and pre-task question sweep`).

### Task 5: Self-review và kết thúc nhánh (R2, R3)
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC2.5, AC2.7, AC3.1, AC3.2, AC3.3
**Files:**
- Modify: `core/skills/plan-execution/references/self-review.md`
- Modify: `core/skills/plan-execution/references/finish.md`

**Interfaces:**
- Consumes: mục "Năm bước", "Thứ tự sau bước sửa", "Biến thể bugfix" của `self-review.md`; bước 4, bước 6 và "Merge local theo khoá" của `finish.md`
- Produces: dòng ledger `Suite: green <hash> — <lệnh> exit 0`; điều kiện bỏ rerun và bỏ suite lúc merge

- [ ] **Step 1:** Gọi skill `aip-add-content`. `self-review.md`: bỏ bước 1 sau lượt gộp, bước 5 có điều kiện, auditor bỏ khi không có code production, biến thể bugfix cỡ nhỏ bỏ bước 1, "Thứ tự sau bước sửa" theo R3.
- [ ] **Step 2:** `finish.md`: bước 4 ghi `Suite: green`; "Merge local theo khoá" và các dòng tóm tắt cùng nghĩa (bảng lựa chọn G3, "Chi tiết từng lựa chọn", "Dọn theo khoá") bỏ suite khi `git merge-base --is-ancestor <nhánh gốc> HEAD` thoát 0 và commit sau hash chỉ đụng thư mục request. `## Mục lục` khớp H2.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only execution-weight-cut` (ca AC2.5, AC2.7 phần `self-review.md`, AC3.x xanh), `--only references`, `--only evol`.
- [ ] **Step 4:** Commit (`docs(plan-execution): run full suite once per branch`).

### Task 6: Workflow feature và bugfix (R2, R3)
**Kind:** DOCS
**Ước lượng:** 20'
**Phủ AC:** AC2.6, AC2.7, AC3.1, AC3.3
**Files:**
- Modify: `workflows/feature/WORKFLOW.md`
- Modify: `workflows/feature/references/documents.md`
- Modify: `workflows/bugfix/references/small.md`
- Modify: `workflows/bugfix/references/commit.md`

**Interfaces:**
- Consumes: Bước 3 của `workflows/feature/WORKFLOW.md`; bảng "Khác biệt so với cỡ đủ" của `small.md`; bước merge của `commit.md`
- Produces: câu session chính tự ghi `requirement.md` cho thay đổi nhỏ; Bước 8 bugfix cỡ nhỏ mang tiêu chí sweep; `Suite: green` ở Evidence Bước 7

- [ ] **Step 1:** Gọi skill `aip-add-content`. Sửa bốn file; `WORKFLOW.md` giữ trần ngân sách (pin `66-token-budget`).
- [ ] **Step 2:** Chạy `node test/validate.mjs --only execution-weight-cut` (mọi ca xanh), `--only token-budget`, `--only workflow`.
- [ ] **Step 3:** Commit (`docs(workflows): single review pass for small feature and bugfix`).

### Task 7: Pin cũ, version và lock
**Kind:** TOOLING
**TDD:** không — chỉ chỉnh pin hiện có đổi nghĩa, bump version và lock
**Ước lượng:** 25'
**Phủ AC:** AC7.2, AC7.3, AC7.4, AC7.5
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/backend/.manifest.json`
- Modify: `workflows/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/content/68-execution-weight-cut.pin.mjs` (pin cũ đổi nghĩa dò ở Step 1, sửa tại chỗ)

**Interfaces:**
- Consumes: nội dung Task 1–6; `node cli/lib/versions.mjs --lock` của Task 1
- Produces: ba manifest tăng một mức minor so với `master`; lock khớp build

- [ ] **Step 1:** Chạy `node test/validate.mjs` (không `--build`), liệt kê pin đỏ ngoài `execution-weight-cut`; sửa đúng khẳng định đổi nghĩa, nêu tên pin trong commit body.
- [ ] **Step 2:** Bump minor `core`, `backend`, `workflows`; `npm run build`; `node cli/lib/versions.mjs --lock`; `node test/validate.mjs --build --only versions`, `node scripts/skill-size.mjs`, `node scripts/routing-score.mjs`.
- [ ] **Step 3:** `git diff master..HEAD | grep -E "^\+.*[A-Za-z]:[\\/]"` không có dòng (AC7.5); `git diff --stat master..HEAD -- plugins/frontend` rỗng.
- [ ] **Step 4:** Commit (`chore(release): bump core, backend, workflows and lock`). `npm test` chạy một lần ở `finish.md` bước 4 (AC7.4).
