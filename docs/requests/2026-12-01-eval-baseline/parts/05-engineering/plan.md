# Part 05-engineering: case và mốc eval của plugin engineering

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** đủ 3 case chạy được trên Windows cho 15 skill engineering (thêm 39 case), chạy 3 trial hai arm, ghi `evals/baseline/engineering.json`.
**Architecture:** case `evals/engineering/<case>/`; chạy bằng `scripts/eval-run.mjs`, ghi mốc bằng `scripts/eval-baseline.mjs record`.
**Tech Stack:** `claude plugin eval` qua runner, Node.js 20+.
**Spec:** ../../design.md
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `evals/engineering/<case>/**` (9 case: `engineering-adr` 3, `engineering-api-research` 3, `engineering-codebase-onboarding` 3) | case kích hoạt và hành vi | Task 1 |
| `evals/engineering/<case>/**` (10 case: `engineering-convention-enforce` 2, `engineering-debugging` 2, `engineering-diagram` 3, `engineering-plan-writing` 3) | case kích hoạt và hành vi | Task 2 |
| `evals/engineering/<case>/**` (8 case: `engineering-quality-gate` 3, `engineering-release-notes` 3, `engineering-repo-audit` 2) | case kích hoạt và hành vi | Task 3 |
| `evals/engineering/<case>/**` (7 case: `engineering-spec-backfill` 3, `engineering-spec-writing` 1, `engineering-task-breakdown` 3) | case kích hoạt và hành vi | Task 4 |
| `evals/engineering/<case>/**` (5 case: `engineering-tdd` 2, `engineering-writing-style` 3) | case kích hoạt và hành vi | Task 5 |
| `evals/baseline/engineering.json` | mốc 3 trial hai arm | Task 6 |
| `evals/coverage-pending.json` | rút 15 skill engineering khỏi `pending` | Task 6 |

## Global Constraints
- Chép từ plan gốc: model `claude-sonnet-5-5`; `--runs 3`; hai arm; `-j 2`; `--max-cost-usd 124` cho lượt đầy đủ (2 lần ước tính $62,10); không có trần cả đợt.
- Mỗi case mới: đúng một tag `skill-<id>`; case kích hoạt có tag `trigger` và chuỗi `positive` nguyên văn; ít nhất một grader tính điểm ngoài `tool_used: Skill`; `allowed_tools` không có `Bash`; grader tất định là chính.
- Skill cần Bash (`engineering-quality-gate`, `engineering-tdd`) chỉ đo ranh giới và gate (G1f). Case `tdd-quiet-on-bug` mang tag `cross-plugin` (hoặc theo T0b), không đếm.
- Part chỉ ghi trong `evals/engineering/**`, `evals/baseline/engineering.json` và dòng của plugin mình trong `evals/coverage-pending.json`.
- Xem trace trước khi ghi mốc (AC7.4); không sửa grader chỉ để tạo Δ (AC3.2). Commit mỗi task qua `git-workflow`; không push.

## Review Focus
- Case docs-only (`adr`, `diagram`, `plan-writing`, `spec-*`, `task-breakdown`, `release-notes`) phải kiểm đường file đầu ra bằng `file_exists`/`regex`, không chỉ LLM — review Task 1–4.
- Case `engineering-writing-style` dễ chấm chủ quan: ưu tiên `regex` cho cụm sáo rỗng đã biết của script `scanText` — review Task 5.

### Task 1: Case `engineering-adr`, `engineering-api-research`, `engineering-codebase-onboarding` (9)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm bằng contract 95 và lượt chạy thật ở Task 6
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/engineering/<case>/**` (9 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: contract và tag của plan gốc
- Produces: không có

- [ ] **Step 1:** Viết 9 case (vd ADR ghi `docs/decisions/` với Status do người chốt; api-research nêu nguồn; onboarding chỉ đọc, ghi bản đồ module).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy ba skill đủ 3. Commit.

### Task 2: Case `engineering-convention-enforce` (2), `engineering-debugging` (2), `engineering-diagram` (3), `engineering-plan-writing` (3)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm ở Task 6
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/engineering/<case>/**` (10 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: như Task 1
- Produces: không có

- [ ] **Step 1:** Viết 10 case (vd convention-enforce chỉ đọc, dừng khi thiếu chuẩn; debugging nêu giả thuyết trước khi sửa; diagram chọn loại trước, hỏi trước khi ghi; plan-writing có `**Kind:**` và AC phủ đủ).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy bốn skill đủ 3. Commit.

### Task 3: Case `engineering-quality-gate` (3), `engineering-release-notes` (3), `engineering-repo-audit` (2)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm ở Task 6
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/engineering/<case>/**` (8 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: như Task 1
- Produces: không có

- [ ] **Step 1:** Viết 8 case (vd quality-gate mask secret, không tự sửa; release-notes không lặp nguyên văn subject commit; repo-audit nêu phần chưa soát).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy ba skill đủ 3. Commit.

### Task 4: Case `engineering-spec-backfill` (3), `engineering-spec-writing` (1), `engineering-task-breakdown` (3)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm ở Task 6
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/engineering/<case>/**` (7 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: như Task 1
- Produces: không có

- [ ] **Step 1:** Viết 7 case (vd spec-backfill mỗi R có Nguồn; spec-writing kích hoạt; task-breakdown có size và ID theo quy ước).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy ba skill đủ 3. Commit.

### Task 5: Case `engineering-tdd` (2), `engineering-writing-style` (3)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm ở Task 6
**Ước lượng:** 20'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/engineering/<case>/**` (5 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: như Task 1
- Produces: không có

- [ ] **Step 1:** Viết 5 case (vd tdd kích hoạt và viết test trước code; writing-style giữ số liệu, bỏ cụm sáo rỗng).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy 15 skill engineering đủ 3. Commit.

### Task 6: Chạy 3 trial, xem trace, ghi mốc engineering
**Kind:** TOOLING
**TDD:** không — lượt đo thật; bằng chứng là report và mốc
**Ước lượng:** 30' (chưa tính thời gian chờ eval chạy, khoảng 3–4 giờ [giả định]; nêu ở G2)
**Phủ AC:** AC1.4, AC3.2, AC7.1, AC7.2, AC7.3, AC7.4
**Files:**
- Create: `evals/baseline/engineering.json`
- Modify: `evals/coverage-pending.json`
- Modify: `evals/engineering/<case>/**` (chỉ khi trace chứng minh case sai)
- Test: `test/eval-baseline.test.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: `eval-run.mjs`, `eval-baseline.mjs` của plan gốc
- Produces: `evals/baseline/engineering.json`

- [ ] **Step 1:** `npm run build`; `node scripts/eval-run.mjs --plugin engineering --runs 3 --model claude-sonnet-5-5 -j 2 --max-cost-usd 124 --scaffold`; ghi lệnh và `report.costUsd` vào `progress.md` (AC7.3).
- [ ] **Step 2:** Xem trace theo AC7.4; sửa case sai, chạy lại bằng `--case`, gộp bằng `record --from`; ghi `note`.
- [ ] **Step 3:** `record --plugin engineering`; rút 15 skill khỏi `pending`; `node test/validate.mjs --only evals` → exit 0. Commit. Ghi `Part: complete`.
