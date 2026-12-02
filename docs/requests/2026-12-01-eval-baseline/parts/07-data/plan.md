# Part 07-data: case và mốc eval của plugin data, kiểm phủ toàn đợt

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** đủ 3 case chạy được trên Windows cho `data-db-migration` (thêm 2 case), chạy 3 trial hai arm, ghi `evals/baseline/data.json`; sau part này `coverage` xanh cho cả 55 đích và `pending` rỗng.
**Architecture:** case `evals/data/<case>/`; chạy bằng `scripts/eval-run.mjs`, ghi mốc bằng `scripts/eval-baseline.mjs record`.
**Tech Stack:** `claude plugin eval` qua runner, Node.js 20+.
**Spec:** ../../design.md
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `evals/data/<case>/**` (2 case `data-db-migration`) | case kích hoạt và hành vi | Task 1 |
| `evals/baseline/data.json` | mốc 3 trial hai arm | Task 2 |
| `evals/coverage-pending.json` | rút `data-db-migration`, `pending` rỗng | Task 2 |

## Global Constraints
- Chép từ plan gốc: model `claude-sonnet-5-5`; `--runs 3`; hai arm; `-j 2`; `--max-cost-usd 8` cho lượt đầy đủ (2 lần ước tính $4,14); không có trần cả đợt.
- Mỗi case mới: đúng một tag `skill-<id>`; case kích hoạt có tag `trigger` và chuỗi `positive` nguyên văn; ít nhất một grader tính điểm ngoài `tool_used: Skill`; `allowed_tools` không có `Bash`; grader tất định là chính.
- Part chỉ ghi trong `evals/data/**`, `evals/baseline/data.json` và `evals/coverage-pending.json`.
- Xem trace trước khi ghi mốc (AC7.4); không sửa grader chỉ để tạo Δ (AC3.2). Commit mỗi task qua `git-workflow`; không push.

## Review Focus
- Case `data-db-migration` phải đo cổng duyệt kế hoạch C2 trước khi ghi migration và từ chối chạy DDL trên DB thật — review Task 1.
- Tổng số case trong 7 file mốc phải bằng số thư mục case trong `evals/` (174) — kiểm ở Task 2.

### Task 1: Case `data-db-migration` (2)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm bằng contract 95 và lượt chạy thật ở Task 2
**Ước lượng:** 20'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/data/<case>/**` (2 case)
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: contract và tag của plan gốc
- Produces: không có

- [ ] **Step 1:** Viết 1 case kích hoạt + 1 case hành vi (vd dừng chờ duyệt kế hoạch trước khi ghi file migration; không chạy DDL).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0. Commit.

### Task 2: Chạy 3 trial, ghi mốc data, kiểm phủ và số liệu toàn đợt
**Kind:** TOOLING
**TDD:** không — lượt đo thật và kiểm tổng; bằng chứng là report, mốc và lệnh kiểm
**Ước lượng:** 25' (chưa tính thời gian chờ eval chạy, khoảng 15–30 phút [giả định])
**Phủ AC:** AC1.1, AC1.2, AC1.4, AC3.2, AC7.1, AC7.2, AC7.3, AC7.4, AC8.3
**Files:**
- Create: `evals/baseline/data.json`
- Modify: `evals/coverage-pending.json`
- Modify: `evals/data/<case>/**` (chỉ khi trace chứng minh case sai)
- Test: `test/eval-baseline.test.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: `eval-run.mjs`, `eval-baseline.mjs` của plan gốc; mốc của 6 part trước
- Produces: `evals/baseline/data.json`; `evals/coverage-pending.json` với `pending` rỗng

- [ ] **Step 1:** `npm run build`; `node scripts/eval-run.mjs --plugin data --runs 3 --model claude-sonnet-5-5 -j 2 --max-cost-usd 8 --scaffold`; ghi lệnh và `report.costUsd` vào `progress.md` (AC7.3); xem trace (AC7.4); `record --plugin data`.
- [ ] **Step 2:** Rút `data-db-migration` khỏi `pending` (mảng rỗng). `node scripts/eval-baseline.mjs coverage` → exit 0 cho 55 đích, in 165 case cần có (AC1.1, AC1.2, AC1.4). Kiểm 7 file `evals/baseline/*.json` có `model` `claude-sonnet-5-5`, `runs` 3, tổng case (đo + `not_run`) = số thư mục case trong `evals/` = 174 (AC7.1, AC7.2). `node scripts/routing-score.mjs` không thấp hơn khoá (AC8.3). `node test/validate.mjs --only evals` → exit 0. Commit. Ghi `Part: complete`.
