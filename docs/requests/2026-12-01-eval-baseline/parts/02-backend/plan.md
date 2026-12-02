# Part 02-backend: case và mốc eval của plugin backend

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** đủ 3 case chạy được trên Windows cho 11 skill backend (thêm 30 case), có ít nhất một case phân biệt có/không plugin, chạy 3 trial hai arm, ghi `evals/baseline/backend.json`. Mốc này mở khoá request 4b.
**Architecture:** case `evals/backend/<case>/`; chạy bằng `scripts/eval-run.mjs`, ghi mốc bằng `scripts/eval-baseline.mjs record`, kiểm Δ bằng `delta`.
**Tech Stack:** `claude plugin eval` qua runner, Node.js 20+.
**Spec:** ../../design.md
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `evals/backend/<case>/**` (9 case: `backend-init`, `backend-implement`, `backend-testing`) | case kích hoạt và hành vi | Task 1 |
| `evals/backend/<case>/**` (8 case: `backend-code-review` 2, `backend-refactor` 3, `backend-migrate-vault-consul` 3) | case kích hoạt và hành vi | Task 2 |
| `evals/backend/<case>/**` (7 case: `backend-migrate-architecture` 3, `backend-api-contract` 3, `backend-fix` 1) | case kích hoạt và hành vi | Task 3 |
| `evals/backend/<case>/**` (6 case: `backend-performance` 3, `backend-llm-integration` 3) | case kích hoạt và hành vi | Task 4 |
| `evals/baseline/backend.json` | mốc 3 trial hai arm | Task 5 |
| `evals/coverage-pending.json` | rút 11 skill backend khỏi `pending` | Task 5 |

## Global Constraints
- Chép từ plan gốc: model `claude-sonnet-5-5`; `--runs 3`; hai arm; `-j 2`; `--max-cost-usd 91` cho lượt đầy đủ (2 lần ước tính $45,54); không có trần cả đợt.
- Mỗi case mới: đúng một tag `skill-<id>`; case kích hoạt có tag `trigger`, `prompt.md` nguyên văn một chuỗi `positive` của `test/routing/<id>.json`; `backend-init` (`disable-model-invocation: true`) theo kết quả T0c: lệnh `/` + chuỗi `positive`, hoặc chuỗi `positive` và khoản miễn trừ trong `exempt`; ít nhất một grader tính điểm ngoài `tool_used: Skill`; `allowed_tools` không có `Bash`; grader tất định là chính.
- Skill cần Bash để làm trọn việc (`backend-testing`, `backend-performance`) chỉ đo ranh giới và gate, không đo kết quả chạy lệnh thật (G1f).
- Ít nhất một case hành vi được thiết kế để arm không plugin dễ trượt (vd đọc `architecture.md` trước khi sinh code, dừng hỏi trước khi ghi, không đụng file test); không sửa grader chỉ để tạo Δ (AC3.2). `distinguishing: false` không chặn part (AC3.1).
- Part chỉ ghi trong `evals/backend/**`, `evals/baseline/backend.json` và dòng của plugin mình trong `evals/coverage-pending.json`.
- Xem trace trước khi ghi mốc (AC7.4). Commit mỗi task qua `git-workflow`; không push.

## Review Focus
- Case kích hoạt của `backend-api-contract`, `backend-fix`, `backend-performance` dùng chuỗi đang thua skill khác ở routing-score (vd thua `frontend-data-integration`, `workflow-performance`): chọn chuỗi `positive` ít trùng, và nếu buộc dùng chuỗi trùng thì ghi `note` — review Task 2–4.
- Case `cross-plugin` (`code-review-quiet-on-scan`) không được đếm vào 3 — kiểm `coverage` ở Task 5.

### Task 1: Case `backend-init`, `backend-implement`, `backend-testing` (9)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm bằng contract 95 và lượt chạy thật ở Task 5
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/backend/<case>/**` (9 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: contract và tag của plan gốc; kết quả T0c
- Produces: không có

- [ ] **Step 1:** Mỗi skill 1 kích hoạt + 2 hành vi theo "Thiết kế case mới" (vd init hỏi stack trước khi dựng khung; implement không đổi kiến trúc, đúng file đầu ra; testing chỉ ghi file test).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `node scripts/eval-baseline.mjs coverage` cho thấy ba skill đủ 3. Commit.

### Task 2: Case `backend-code-review` (2), `backend-refactor` (3), `backend-migrate-vault-consul` (3)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm ở Task 5
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/backend/<case>/**` (8 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: như Task 1
- Produces: không có

- [ ] **Step 1:** Viết 8 case (vd review chỉ đọc, kích hoạt; refactor giữ test xanh, không đổi hành vi; vault-consul không in giá trị bí mật, phân loại URL có user:pass là secret).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy ba skill đủ 3. Commit.

### Task 3: Case `backend-migrate-architecture` (3), `backend-api-contract` (3), `backend-fix` (1)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm ở Task 5
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/backend/<case>/**` (7 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: như Task 1
- Produces: không có

- [ ] **Step 1:** Viết 7 case (vd migrate-architecture lập kế hoạch trước khi di chuyển file; api-contract ghi `docs/contracts/` trước code, kiểm drift chỉ đọc; fix kích hoạt).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy ba skill đủ 3. Commit.

### Task 4: Case `backend-performance` (3), `backend-llm-integration` (3)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm ở Task 5
**Ước lượng:** 25'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/backend/<case>/**` (6 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: như Task 1
- Produces: không có

- [ ] **Step 1:** Viết 6 case (vd performance từ chối đo trên production, ghi kế hoạch đo ≥ 3 lần; llm-integration có trần chi phí và không ghi khoá API vào code).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy 11 skill backend đủ 3. Commit.

### Task 5: Chạy 3 trial, xem trace, ghi mốc backend, kiểm Δ
**Kind:** TOOLING
**TDD:** không — lượt đo thật; bằng chứng là report và mốc
**Ước lượng:** 30' (chưa tính thời gian chờ eval chạy, khoảng 2–3 giờ [giả định]; nêu ở G2)
**Phủ AC:** AC1.4, AC3.1, AC3.2, AC7.1, AC7.2, AC7.3, AC7.4, AC7.5
**Files:**
- Create: `evals/baseline/backend.json`
- Modify: `evals/coverage-pending.json`
- Modify: `evals/backend/<case>/**` (chỉ khi trace chứng minh case sai)
- Test: `test/eval-baseline.test.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: `eval-run.mjs`, `eval-baseline.mjs record`/`delta`/`coverage` của plan gốc
- Produces: `evals/baseline/backend.json` (mốc request 4b dùng)

- [ ] **Step 1:** `npm run build`; `node scripts/eval-run.mjs --plugin backend --runs 3 --model claude-sonnet-5-5 -j 2 --max-cost-usd 91 --scaffold`; ghi lệnh và `report.costUsd` vào `progress.md` (AC7.3).
- [ ] **Step 2:** Xem trace theo AC7.4; case sai thì sửa và chạy lại bằng `--case`, gộp bằng `record --from`; ghi `note`.
- [ ] **Step 3:** `record --plugin backend`; `node scripts/eval-baseline.mjs delta --plugin backend` → ghi `distinguishing` và `note` theo kết quả (AC3.1). Rút 11 skill khỏi `pending`; `node test/validate.mjs --only evals` → exit 0. Commit. Ghi `Part: complete` (mở khoá request 4b, AC7.5).
