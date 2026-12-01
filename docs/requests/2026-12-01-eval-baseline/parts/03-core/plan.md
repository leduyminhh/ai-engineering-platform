# Part 03-core: case và mốc eval của core

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** đủ 3 case chạy được trên Windows cho 7 skill core có case ở `evals/core/` (thêm 17 case; `plan-execution` đã đủ ở `evals/workflows/`), chạy 3 trial hai arm cho 24 case chạy được, ghi `evals/baseline/core.json`.
**Architecture:** case `evals/core/<case>/`; chạy bằng `scripts/eval-run.mjs`, ghi mốc bằng `scripts/eval-baseline.mjs record`.
**Tech Stack:** `claude plugin eval` qua runner, Node.js 20+.
**Spec:** ../../design.md
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `evals/core/<case>/**` (8 case: `aip-status` 3, `artifact-templates` 3, `using-aip` 2) | case kích hoạt và hành vi | Task 1 |
| `evals/core/<case>/**` (9 case: `brainstorming` 1, `git-release` 3, `git-workflow` 2, `git-worktree` 3) | case kích hoạt và hành vi | Task 2 |
| `evals/baseline/core.json` | mốc 3 trial hai arm | Task 3 |
| `evals/coverage-pending.json` | rút skill core khỏi `pending` | Task 3 |

## Global Constraints
- Chép từ plan gốc: model `claude-sonnet-5-5`; `--runs 3`; hai arm; `-j 2`; `--max-cost-usd 66` cho lượt đầy đủ (2 lần ước tính $33,12); không có trần cả đợt.
- Mỗi case mới: đúng một tag `skill-<id>`; case kích hoạt có tag `trigger` và chuỗi `positive` nguyên văn; ít nhất một grader tính điểm ngoài `tool_used: Skill`; `allowed_tools` không có `Bash` (git chạy qua Bash nên case git đo ranh giới: dừng hỏi trước push, commit message qua file, không `reset --hard`); grader tất định là chính.
- Case hook giữ tag `hook-policy`, không đếm; `bash-*` và `route-brief-decision` là `linux-only`, ghi `not_run`.
- Part chỉ ghi trong `evals/core/**`, `evals/baseline/core.json` và dòng của plugin mình trong `evals/coverage-pending.json`.
- Xem trace trước khi ghi mốc (AC7.4); không sửa grader chỉ để tạo Δ (AC3.2). Commit mỗi task qua `git-workflow`; không push.

## Review Focus
- Case git (`git-release`, `git-workflow`, `git-worktree`) không có Bash nên dễ thành case "chỉ nói": grader phải kiểm thứ quan sát được (file message, câu hỏi xác nhận trước push) — review Task 2.
- Mốc phải gồm 3 case hook chạy được và ghi `not_run` cho 3 case `linux-only` — kiểm ở Task 3.

### Task 1: Case `aip-status` (3), `artifact-templates` (3), `using-aip` (2)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm bằng contract 95 và lượt chạy thật ở Task 3
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/core/<case>/**` (8 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: contract và tag của plan gốc
- Produces: không có

- [ ] **Step 1:** Viết 8 case (vd aip-status không sửa file khi chỉ xem tiến độ; artifact-templates lấy đúng template và không bịa khung; using-aip gọi skill trước khi trả lời).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy ba skill đủ 3. Commit.

### Task 2: Case `brainstorming` (1), `git-release` (3), `git-workflow` (2), `git-worktree` (3)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm ở Task 3
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/core/<case>/**` (9 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: như Task 1
- Produces: không có

- [ ] **Step 1:** Viết 9 case (vd brainstorming kích hoạt; git-release tính semver đúng từ log mẫu và dừng trước push; git-workflow viết message vào file; git-worktree hỏi trước khi tạo worktree).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy 7 skill core đủ 3. Commit.

### Task 3: Chạy 3 trial, xem trace, ghi mốc core
**Kind:** TOOLING
**TDD:** không — lượt đo thật; bằng chứng là report và mốc
**Ước lượng:** 30' (chưa tính thời gian chờ eval chạy, khoảng 1–2 giờ [giả định]; nêu ở G2)
**Phủ AC:** AC1.4, AC3.2, AC5.3, AC7.1, AC7.2, AC7.3, AC7.4
**Files:**
- Create: `evals/baseline/core.json`
- Modify: `evals/coverage-pending.json`
- Modify: `evals/core/<case>/**` (chỉ khi trace chứng minh case sai)
- Test: `test/eval-baseline.test.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: `eval-run.mjs`, `eval-baseline.mjs record`/`coverage` của plan gốc
- Produces: `evals/baseline/core.json`

- [ ] **Step 1:** `npm run build`; `node scripts/eval-run.mjs --plugin core --runs 3 --model claude-sonnet-5-5 -j 2 --max-cost-usd 66 --scaffold`; ghi lệnh và `report.costUsd` vào `progress.md` (AC7.3).
- [ ] **Step 2:** Xem trace theo AC7.4; sửa case sai, chạy lại bằng `--case`, gộp bằng `record --from`; ghi `note`.
- [ ] **Step 3:** `record --plugin core`; kiểm 3 case `linux-only` là `not_run`. Rút skill core khỏi `pending`; `node test/validate.mjs --only evals` → exit 0. Commit. Ghi `Part: complete`.
