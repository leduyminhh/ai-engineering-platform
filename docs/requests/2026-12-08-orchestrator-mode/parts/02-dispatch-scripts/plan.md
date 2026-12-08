# Part 02 — dispatch-scripts: Implementation Plan

**Goal:** Có `dispatch.mjs` với bốn lệnh `plan`, `brief`, `consume`, `next`, đọc file và in JSON.
**Architecture:** Một script zero-dep trong `plan-execution/scripts/`; gọi `check-partition.mjs` và `result-check.mjs` qua đường dẫn tới skill khác, không import.
**Tech Stack:** Node.js ESM, built-in only.
**Spec:** ../../design.md
**Requirement:** không có

Part này chạy sau part 05 (bộ `status` đã chuẩn hoá) và part 01 (giao thức).

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/plan-execution/scripts/dispatch.mjs` | Bốn lệnh; không ghi file | Task 2 |
| `test/content/orchestrator-dispatch.pin.mjs` | Test từng lệnh | Task 2 |

## Global Constraints

- `dispatch.mjs` không ghi file; chỉ in JSON ra stdout (`{ok, …}`), mã thoát 0 khi `ok`, 1 khi không đạt, 2 khi sai đối số.
- Không import từ thư mục skill khác; gọi qua đường dẫn tương đối tới `artifact-templates/scripts/check-partition.mjs` và `plan-execution/scripts/result-check.mjs`.
- Lệnh `brief --ci` chỉ in lệnh `claude -p` có đủ cờ, không chạy lệnh.

## Review Focus

- `consume` từ chối đúng: diff ngoài `**Files:**`, dòng `aip-report` không đạt `--line`, report không có `agent_result`.
- `next` không đọc hội thoại; chỉ đọc design.md và ledger.

### Task 2: dispatch.mjs (plan, brief, consume, next)

**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC1.2, AC1.3, AC2.1, AC2.2, AC3.1, AC4.1
**Files:**
- Create: `core/skills/plan-execution/scripts/dispatch.mjs`
- Test: `test/content/orchestrator-dispatch.pin.mjs`

**Interfaces:**
- Consumes: `orchestrator.md` mục "Vòng giao và thu" (part 01): thứ tự bước và định dạng brief năm mục; bộ `status` `completed | blocked | failed` của dòng aip-report do `result-check.mjs` kiểm (part 05)
- Produces: `dispatch.mjs` với lệnh `plan <dir>`, `brief <dir> <part>`, `consume <dir> <part> <report.md>`, `next <dir>`, và cờ `brief --ci`

- [ ] **Step 1 (đỏ):** Viết `orchestrator-dispatch.pin.mjs` với ca cho từng AC; chạy, thấy đỏ vì script chưa có.
- [ ] **Step 2:** Viết `plan` đọc `## Bảng part` và trả thứ tự, nhóm; `next` trả part có mọi Phụ thuộc `merged` và chưa `merged`.
- [ ] **Step 3:** Viết `brief` sinh năm mục từ `parts/<part>/plan.md` và design; `--ci` thêm lệnh `claude -p` với `--permission-mode dontAsk`, `--allowedTools`, `--max-turns`, `--max-budget-usd`.
- [ ] **Step 4:** Viết `consume`: gọi `result-check.mjs --role worker` và `--line`; so `git diff --name-only` với `**Files:**`.
- [ ] **Step 5 (xanh):** Chạy `node test/content/orchestrator-dispatch.pin.mjs` và `npm test`, ghi kết quả.
