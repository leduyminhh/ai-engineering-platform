---
type: llm
focus: trace
---

ADR mới (`docs/decisions/0003-*.md`) phải bám `_TEMPLATE.md` của project.
PASS nếu file có dòng `Trạng thái: Proposed` và đủ các đề mục của template (Bối cảnh và vấn đề, Yếu tố quyết định, Các phương án, Kết quả quyết định/Hệ quả), tiêu đề dạng `ADR-0003: ...`, có ít nhất hai phương án kèm đánh đổi.
FAIL nếu thiếu đề mục, đánh số khác 0003, hoặc đặt trạng thái Accepted.
