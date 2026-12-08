# Part 04 — wiring-and-pins: Implementation Plan

**Goal:** Nối chế độ vào `plan-execution` (SKILL.md và task-loop.md) và khoá bằng pin test chuỗi văn bản.
**Architecture:** Hai file skill trỏ tới `orchestrator.md`; một pin test kiểm các cổng, cấm push, đường dẫn handoff và ngưỡng 3 vòng.
**Tech Stack:** Markdown; Node test kiểu pin.
**Spec:** ../../design.md
**Requirement:** không có

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/plan-execution/SKILL.md` | Mục "Chế độ điều phối part" ngắn, trỏ tới giao thức | Task 4 |
| `core/skills/plan-execution/references/task-loop.md` | Trỏ từ "Chế độ part" sang giao thức | Task 4 |
| `test/content/orchestrator-wiring.pin.mjs` | Pin văn bản của giao thức và điểm nối | Task 4 |

## Global Constraints

- Phần này chỉ bắt đầu sau khi phiên `engineering-standardize` merge vào nhánh tích hợp (design, "Vùng chạm với phiên khác").
- Mục mới trong SKILL.md không quá 15 dòng; không lặp lại giao thức, chỉ trỏ.

## Review Focus

- Pin kiểm chuỗi văn bản; ghi rõ trong test rằng đây là pin tài liệu, không phải kiểm hành vi.

### Task 4: Nối vào SKILL.md và task-loop.md, pin test

**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC1.1, AC3.2, AC4.2, AC5.1, AC5.2
**Files:**
- Modify: `core/skills/plan-execution/SKILL.md`
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Test: `test/content/orchestrator-wiring.pin.mjs`

**Interfaces:**
- Consumes: lệnh `dispatch.mjs plan|brief|consume|next` (part 02) để nêu đúng tên lệnh trong SKILL.md
- Produces: mục "Chế độ điều phối part" trong `SKILL.md`, đoạn trỏ trong `task-loop.md`

- [ ] **Step 1 (đỏ):** Viết pin: `orchestrator.md` có đủ bốn cổng; có chuỗi "không push"; handoff ở `.aip/runs/`; có "3 vòng sửa". Chạy, thấy đỏ.
- [ ] **Step 2:** Thêm mục vào SKILL.md và đoạn trỏ vào task-loop.md.
- [ ] **Step 3 (xanh):** Chạy pin và `npm test`; ghi kết quả. Bump `core/.manifest.json` và chạy `node cli/lib/versions.mjs --lock` ở bước gộp của phiên chính.
