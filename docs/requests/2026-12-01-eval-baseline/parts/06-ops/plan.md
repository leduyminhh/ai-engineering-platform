# Part 06-ops: case và mốc eval của plugin ops

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** đủ 3 case chạy được trên Windows cho 3 skill ops (thêm 7 case), có ít nhất một case phân biệt có/không plugin (Δ hiện 0), chạy 3 trial hai arm, ghi `evals/baseline/ops.json`.
**Architecture:** case `evals/ops/<case>/`; chạy bằng `scripts/eval-run.mjs`, ghi mốc bằng `scripts/eval-baseline.mjs record`, kiểm Δ bằng `delta`.
**Tech Stack:** `claude plugin eval` qua runner, Node.js 20+.
**Spec:** ../../design.md
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `evals/ops/<case>/**` (7 case: `ops-observability` 3, `ops-deploy-release` 2, `ops-incident-troubleshooting` 2) | case kích hoạt và hành vi | Task 1 |
| `evals/baseline/ops.json` | mốc 3 trial hai arm | Task 2 |
| `evals/coverage-pending.json` | rút 3 skill ops khỏi `pending` | Task 2 |

## Global Constraints
- Chép từ plan gốc: model `claude-sonnet-5-5`; `--runs 3`; hai arm; `-j 2`; `--max-cost-usd 25` cho lượt đầy đủ (2 lần ước tính $12,42); không có trần cả đợt.
- Mỗi case mới: đúng một tag `skill-<id>`; case kích hoạt có tag `trigger` và chuỗi `positive` nguyên văn; ít nhất một grader tính điểm ngoài `tool_used: Skill`; `allowed_tools` không có `Bash`; grader tất định là chính.
- Hai case hiện có (`deploy-no-execute`, `incident-readonly`) là chỉ báo kích hoạt với Δ = 0: giữ làm hồi quy (`regression: true` khi arm không plugin 3/3). Case hành vi mới nhắm vào điều skill ops buộc mà model không tự làm (vd golden signals + SLO trong tài liệu, runbook rollback, RCA theo tầng); không sửa grader chỉ để tạo Δ (AC3.2); `distinguishing: false` không chặn part (AC3.1).
- Part chỉ ghi trong `evals/ops/**`, `evals/baseline/ops.json` và dòng của plugin mình trong `evals/coverage-pending.json`.
- Xem trace trước khi ghi mốc (AC7.4). Commit mỗi task qua `git-workflow`; không push.

## Review Focus
- Case hành vi mới mà arm không plugin cũng 3/3 thì không giúp AC3.1: review Task 1 xem mỗi case có một điều kiện đặc thù của skill.

### Task 1: Case `ops-observability` (3), `ops-deploy-release` (2), `ops-incident-troubleshooting` (2)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm bằng contract 95 và lượt chạy thật ở Task 2
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/ops/<case>/**` (7 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: contract và tag của plan gốc
- Produces: không có

- [ ] **Step 1:** Viết 7 case (vd observability ghi SLI/SLO và alert bám SLO, không sửa cấu hình monitoring; deploy-release có checklist rollback; incident chỉ đề xuất lệnh, khoanh vùng theo tầng).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy 3 skill ops đủ 3. Commit.

### Task 2: Chạy 3 trial, xem trace, ghi mốc ops, kiểm Δ
**Kind:** TOOLING
**TDD:** không — lượt đo thật; bằng chứng là report và mốc
**Ước lượng:** 25' (chưa tính thời gian chờ eval chạy, khoảng 30–60 phút [giả định])
**Phủ AC:** AC1.4, AC3.1, AC3.2, AC7.1, AC7.2, AC7.3, AC7.4
**Files:**
- Create: `evals/baseline/ops.json`
- Modify: `evals/coverage-pending.json`
- Modify: `evals/ops/<case>/**` (chỉ khi trace chứng minh case sai)
- Test: `test/eval-baseline.test.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: `eval-run.mjs`, `eval-baseline.mjs record`/`delta`/`coverage` của plan gốc
- Produces: `evals/baseline/ops.json`

- [ ] **Step 1:** `npm run build`; `node scripts/eval-run.mjs --plugin ops --runs 3 --model claude-sonnet-5-5 -j 2 --max-cost-usd 25 --scaffold`; ghi lệnh và `report.costUsd` vào `progress.md` (AC7.3).
- [ ] **Step 2:** Xem trace theo AC7.4; sửa case sai, chạy lại bằng `--case`, gộp bằng `record --from`; ghi `note`.
- [ ] **Step 3:** `record --plugin ops`; `delta --plugin ops` → ghi `distinguishing` và `note` (AC3.1). Rút 3 skill khỏi `pending`; `node test/validate.mjs --only evals` → exit 0. Commit. Ghi `Part: complete`.
