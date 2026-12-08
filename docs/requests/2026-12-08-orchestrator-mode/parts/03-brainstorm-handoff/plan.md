# Part 03 — brainstorm-handoff: Implementation Plan

**Goal:** Brainstorming có điểm nối sang chế độ điều phối sau khi duyệt plan, khi brief đã `approved` và có ít nhất hai part.
**Architecture:** Một reference mới và một đoạn trong `SKILL.md`; không đổi route.mjs hay Registry.
**Tech Stack:** Markdown.
**Spec:** ../../design.md
**Requirement:** không có

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/brainstorming/references/orchestrator-handoff.md` | Điều kiện vào chế độ; khối bàn giao | Task 3 |
| `core/skills/brainstorming/SKILL.md` | Thêm bước nối và trỏ tới reference | Task 3 |

## Global Constraints

- Không đổi `scripts/route.mjs` và không đổi bảng Registry.
- Brainstorm vẫn "chỉ chạy ở session chính"; không để subagent nhận vai root.

## Review Focus

- Điều kiện vào khớp AC1.1 (route approved, ≥2 part, người dùng chọn ở thẻ).

### Task 3: Điểm nối brainstorm sang chế độ điều phối

**Kind:** DOCS
**TDD:** không — tài liệu điều phối; kiểm bằng pin ở part 04
**Phủ AC:** AC1.1
**Files:**
- Modify: `core/skills/brainstorming/SKILL.md`
- Create: `core/skills/brainstorming/references/orchestrator-handoff.md`

**Interfaces:**
- Consumes: `orchestrator.md` mục "Điều kiện vào" (part 01)
- Produces: `orchestrator-handoff.md` với mục "Điều kiện vào" và "Khối bàn giao" (part 04 trỏ tới)

- [ ] **Step 1:** Viết `orchestrator-handoff.md`: điều kiện vào (route `approved`, Bảng part ≥2 part, người dùng chọn ở thẻ sau khi duyệt plan) và khối bàn giao cho root.
- [ ] **Step 2:** Thêm vào `SKILL.md` một bước sau bước 11 ("Sau khi người dùng duyệt") trỏ tới reference; không sửa các bước khác.
- [ ] **Step 3:** Đối chiếu với `clarify-core.md` để không lặp câu hỏi đã có.
