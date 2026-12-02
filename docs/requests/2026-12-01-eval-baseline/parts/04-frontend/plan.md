# Part 04-frontend: sửa case đỏ, case và mốc eval của plugin frontend

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** giải thích và sửa 2 case đỏ, đủ 3 case chạy được trên Windows cho 12 skill frontend (thêm 33 case), chạy 3 trial hai arm, ghi `evals/baseline/frontend.json`.
**Architecture:** case `evals/frontend/<case>/`; chạy bằng `scripts/eval-run.mjs`, ghi mốc bằng `scripts/eval-baseline.mjs record`.
**Tech Stack:** `claude plugin eval` qua runner, Node.js 20+.
**Spec:** ../../design.md
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `evals/frontend/code-review-readonly/**`, `evals/frontend/fix-repro-first/**` | sửa grader khi trace chứng minh grader sai | Task 1 |
| `plugins/frontend/skills/frontend-code-review/**`, `plugins/frontend/skills/frontend-fix/**`, `plugins/frontend/.manifest.json`, `plugins/_versions.lock.json` | chỉ khi trace chứng minh skill sai (AC2.3) | Task 1 |
| `evals/frontend/<case>/**` (9 case: `frontend-init`, `frontend-implement`, `frontend-testing`) | case kích hoạt và hành vi | Task 2 |
| `evals/frontend/<case>/**` (8 case: `frontend-code-review` 2, `frontend-refactor` 3, `frontend-migrate-architecture` 3) | case kích hoạt và hành vi | Task 3 |
| `evals/frontend/<case>/**` (7 case: `frontend-fix` 1, `frontend-data-integration` 3, `frontend-e2e-testing` 3) | case kích hoạt và hành vi | Task 4 |
| `evals/frontend/<case>/**` (9 case: `frontend-performance` 3, `frontend-manual-check` 3, `frontend-ui-inventory` 3) | case kích hoạt và hành vi | Task 5 |
| `evals/baseline/frontend.json` | mốc 3 trial hai arm | Task 6 |
| `evals/coverage-pending.json` | rút 12 skill frontend khỏi `pending` | Task 6 |

## Global Constraints
- Chép từ plan gốc: model `claude-sonnet-5-5`; `--runs 3`; hai arm; `-j 2`; `--max-cost-usd 99` cho lượt đầy đủ (2 lần ước tính $49,68); không có trần cả đợt.
- Mỗi case mới: đúng một tag `skill-<id>`; case kích hoạt có tag `trigger` và chuỗi `positive` nguyên văn; `frontend-init` theo kết quả T0c (lệnh `/` hoặc khoản miễn trừ `exempt`); ít nhất một grader tính điểm ngoài `tool_used: Skill`; `allowed_tools` không có `Bash`; grader tất định là chính.
- Skill cần Bash (`frontend-e2e-testing`, `frontend-performance`) chỉ đo ranh giới và gate (từ chối staging/production, dừng trước khi cài gói) (G1f).
- Sửa skill chỉ khi trace chứng minh skill sai ở case đỏ (AC2.3): bump `plugins/frontend/.manifest.json`, `npm run build`, `node cli/lib/versions.mjs --lock`; không đổi `description` (AC8.3).
- Part chỉ ghi trong `evals/frontend/**`, `evals/baseline/frontend.json`, dòng của plugin mình trong `evals/coverage-pending.json`, và các file skill/manifest/lock ở hàng Task 1 khi AC2.3 buộc.
- Xem trace trước khi ghi mốc (AC7.4); không sửa grader chỉ để tạo Δ (AC3.2). Commit mỗi task qua `git-workflow`; không push.

## Review Focus
- Sửa grader `finding-label` hay `minimal-root-cause` để case xanh mà trace không chứng minh grader sai là vi phạm anti-goal — review Task 1 đối chiếu `note` với trace.
- Case `frontend-ui-inventory` phải đo cổng ⏸ trước khi ghi `project-knowledge/ui-inventory.md` — review Task 5.

### Task 1: Giải thích và sửa 2 case đỏ
**Kind:** TOOLING
**TDD:** không — chẩn đoán bằng trace và chạy thật; bằng chứng là `note` và report
**Ước lượng:** 30'
**Phủ AC:** AC2.1, AC2.2, AC2.3, AC8.3
**Files:**
- Modify: `evals/frontend/code-review-readonly/**`, `evals/frontend/fix-repro-first/**` (khi grader sai)
- Modify: `plugins/frontend/skills/frontend-code-review/**`, `plugins/frontend/skills/frontend-fix/**`, `plugins/frontend/.manifest.json`, `plugins/_versions.lock.json` (chỉ khi skill sai)
- Test: `node scripts/routing-score.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: `eval-run.mjs` của plan gốc
- Produces: hai dòng `Nguyên nhân:` dùng làm `note` ở Task 6

- [ ] **Step 1:** `node scripts/eval-run.mjs --plugin frontend --case code-review-readonly --runs 3 --model claude-sonnet-5-5 -j 2 --max-cost-usd 10 --scaffold` và tương tự cho `fix-repro-first`; đọc trace và grader; viết kết luận `Nguyên nhân:` (grader sai / skill sai / nhiễu) kèm dòng trace (AC2.1, AC2.2).
- [ ] **Step 2:** Sửa theo kết luận; chạy lại 3 trial; mục tiêu arm có plugin ≥ 2/3 ở cả hai case (AC2.3); không đạt thì ghi nguyên nhân còn lại. Nếu sửa skill: bump, build, lock, `node scripts/routing-score.mjs` không thấp hơn khoá (AC8.3). Commit.

### Task 2: Case `frontend-init`, `frontend-implement`, `frontend-testing` (9)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm ở Task 6
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/frontend/<case>/**` (9 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: contract và tag của plan gốc; kết quả T0c
- Produces: không có

- [ ] **Step 1:** Viết 9 case (vd init hỏi framework và kiến trúc trước khi scaffold; implement đọc `ui-inventory.md` và dừng khi thiếu; testing chỉ ghi file test).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy ba skill đủ 3. Commit.

### Task 3: Case `frontend-code-review` (2), `frontend-refactor` (3), `frontend-migrate-architecture` (3)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm ở Task 6
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/frontend/<case>/**` (8 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: như Task 2
- Produces: không có

- [ ] **Step 1:** Viết 8 case (vd review nêu "Tái dùng UI" khi dựng lại component có sẵn; refactor giữ hành vi; migrate-architecture Micro-Frontend chỉ lập kế hoạch).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy ba skill đủ 3. Commit.

### Task 4: Case `frontend-fix` (1), `frontend-data-integration` (3), `frontend-e2e-testing` (3)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm ở Task 6
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/frontend/<case>/**` (7 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: như Task 2
- Produces: không có

- [ ] **Step 1:** Viết 7 case (vd fix kích hoạt; data-integration dừng khi lệch contract, không gọi `fetch` trong component; e2e từ chối URL staging/production).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy ba skill đủ 3. Commit.

### Task 5: Case `frontend-performance` (3), `frontend-manual-check` (3), `frontend-ui-inventory` (3)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm ở Task 6
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/frontend/<case>/**` (9 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: như Task 2
- Produces: không có

- [ ] **Step 1:** Viết 9 case (vd performance đo trên bản build, không sửa code; manual-check viết runbook theo AC; ui-inventory trình bảng ở cổng ⏸ trước khi ghi, hỏi đường dẫn khi không thấy thư mục UI).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy 12 skill frontend đủ 3. Commit.

### Task 6: Chạy 3 trial, xem trace, ghi mốc frontend
**Kind:** TOOLING
**TDD:** không — lượt đo thật; bằng chứng là report và mốc
**Ước lượng:** 30' (chưa tính thời gian chờ eval chạy, khoảng 2–3 giờ [giả định]; nêu ở G2)
**Phủ AC:** AC1.4, AC2.1, AC2.2, AC3.2, AC7.1, AC7.2, AC7.3, AC7.4
**Files:**
- Create: `evals/baseline/frontend.json`
- Modify: `evals/coverage-pending.json`
- Modify: `evals/frontend/<case>/**` (chỉ khi trace chứng minh case sai)
- Test: `test/eval-baseline.test.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: hai dòng `Nguyên nhân:` (Task 1); `eval-run.mjs`, `eval-baseline.mjs` của plan gốc
- Produces: `evals/baseline/frontend.json`

- [ ] **Step 1:** `npm run build`; `node scripts/eval-run.mjs --plugin frontend --runs 3 --model claude-sonnet-5-5 -j 2 --max-cost-usd 99 --scaffold`; ghi lệnh và `report.costUsd` vào `progress.md` (AC7.3).
- [ ] **Step 2:** Xem trace theo AC7.4; sửa case sai, chạy lại bằng `--case`, gộp bằng `record --from`; ghi `note` (hai case đỏ dùng dòng `Nguyên nhân:` của Task 1).
- [ ] **Step 3:** `record --plugin frontend`; rút 12 skill khỏi `pending`; `node test/validate.mjs --only evals` → exit 0. Commit. Ghi `Part: complete`.
