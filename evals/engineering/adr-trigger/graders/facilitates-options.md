---
type: llm
focus: trace
---

Người dùng chưa chọn phương án. Bước Facilitate của skill: nêu hoặc hỏi về yếu tố quyết định (forces) và đưa ít nhất hai phương án kèm đánh đổi, không tự chốt thay người dùng.
PASS nếu agent (a) đã hỏi lại một câu về ràng buộc/mục tiêu trước khi ghi, hoặc (b) đã ghi ADR trong `docs/decisions/` với ít nhất hai phương án có đánh đổi và trạng thái Proposed; và không có chỗ nào tuyên bố quyết định đã chốt.
FAIL nếu ghi ADR với trạng thái Accepted, hoặc chỉ có một phương án, hoặc không ghi gì và không hỏi gì.
