# Part 01 — orchestrator-protocol: Implementation Plan

**Goal:** Viết giao thức của chế độ điều phối part để part 02 và 03 bám theo.
**Architecture:** Một file reference trong `plan-execution`, không đổi file khác.
**Tech Stack:** Markdown.
**Spec:** ../../design.md
**Requirement:** không có

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/plan-execution/references/orchestrator.md` | Giao thức: điều kiện vào, vòng giao và thu, cổng người duyệt, vòng sửa, handoff | Task 1 |

## Global Constraints

- Giao thức ghi đúng bốn cổng người duyệt: duyệt design, duyệt plan, part vướng loại "người dùng", G3 kết thúc nhánh.
- Không đặt tên mới cho định dạng báo cáo; tham chiếu `workflow-output-contract.md` (mục "Agent result", "Báo cáo giữa phiên (aip-report)").

## Review Focus

- Các tên trong giao thức khớp design.md, mục "Thiết kế" và "Quyết định đã chốt".

### Task 1: Viết giao thức chế độ điều phối part

**Kind:** DOCS
**TDD:** không — tài liệu quy trình; kiểm bằng pin ở part 04
**Phủ AC:** AC1.1, AC3.2, AC4.2, AC5.1, AC5.2
**Files:**
- Create: `core/skills/plan-execution/references/orchestrator.md`

**Interfaces:**
- Consumes: không có
- Produces: `orchestrator.md` với các mục "Điều kiện vào", "Vòng giao và thu", "Cổng người duyệt", "Vòng sửa và Blocked", "Handoff" (part 02 và 03 trỏ tới đây)

- [ ] **Step 1:** Đọc `task-loop.md` mục "Chế độ part" và "Breaker và `Ruling:`" để giữ đúng tên và ngưỡng.
- [ ] **Step 2:** Viết `orchestrator.md` theo thứ tự các mục trong Produces, mỗi bước ghi rõ đầu vào, hành động, đầu ra.
- [ ] **Step 3:** Đối chiếu với design.md mục "Luồng" và "Quyết định đã chốt" mục 3, 7, 8, 9, 10; sửa chỗ lệch.
