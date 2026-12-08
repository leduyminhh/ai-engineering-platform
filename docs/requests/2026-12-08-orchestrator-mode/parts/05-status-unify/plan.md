# Part 05 — status-unify: Implementation Plan

**Goal:** Dòng `aip-report v1` dùng cùng bộ `status` với `agent_result`: `completed | blocked | failed`.
**Architecture:** Đổi giá trị ở ba chỗ (contract, bộ kiểm `result-check.mjs`, một dòng hướng dẫn) và sửa fixture cũ trong test; không đổi cấu trúc dòng.
**Tech Stack:** Node.js ESM (`result-check.mjs`), Markdown, test kiểu pin.
**Spec:** ../../design.md
**Requirement:** không có

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/principles/workflow-output-contract.md` | Mục "Báo cáo giữa phiên (aip-report)": `status=completed` | Task 5 |
| `core/skills/plan-execution/scripts/result-check.mjs` | Bộ giá trị `status` của dòng và luật `hash`/`tests` khi `completed` | Task 5 |
| `core/skills/plan-execution/references/inline.md` | Dòng 77: "đúng status: completed kèm hash và tests" | Task 5 |
| `test/content/aip-report-status.pin.mjs` | Pin bộ giá trị và fixture | Task 5 |

## Global Constraints

- Chỉ đổi giá trị `status` của dòng aip-report. Không đổi `agent_result`, không đổi `Part: complete` và `Task n: complete` của ledger.
- Tìm mọi chỗ còn `status=complete` của aip-report trong `test/` và `core/` trước khi sửa; không sửa chỗ không thuộc aip-report.
- Phần này chỉ bắt đầu sau khi phiên `engineering-standardize` merge, nếu phiên đó đang sửa cùng ba file trên (design, "Vùng chạm với phiên khác").

## Review Focus

- Dòng `status=complete` cũ bị từ chối (không được chấp nhận song song), để worker cũ không đi qua lặng lẽ.
- `completed` cần `hash` và `tests`, giữ đúng luật hiện có.

### Task 5: Chuẩn hoá status của aip-report về completed

**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC1.3
**Files:**
- Modify: `core/principles/workflow-output-contract.md`
- Modify: `core/skills/plan-execution/scripts/result-check.mjs`
- Modify: `core/skills/plan-execution/references/inline.md`
- Test: `test/content/56-result-check.pin.mjs` (sửa, không tạo file mới)

**Interfaces:**
- Consumes: không có
- Produces: dòng `aip-report v1 from=<...> status=completed|blocked|failed ...`; `result-check.mjs --line` từ chối `status=complete`

- [ ] **Step 1 (đỏ):** Viết pin: dòng `status=completed` với `hash` và `tests` đạt; dòng `status=complete` bị từ chối; `status=completed` thiếu `hash` bị từ chối. Chạy, thấy đỏ.
- [ ] **Step 2:** Đổi bộ giá trị trong `result-check.mjs` (dòng `status` và luật kiểm `hash`/`tests`) và trong contract mục aip-report.
- [ ] **Step 3:** Đổi chữ trong `inline.md` dòng 77 và các fixture aip-report cũ trong `test/` (tìm bằng `aip-report` và `status=complete`).
- [ ] **Step 4 (xanh):** Chạy pin và `npm test`; ghi kết quả. Bump version của `core` ở bước gộp của phiên chính.
