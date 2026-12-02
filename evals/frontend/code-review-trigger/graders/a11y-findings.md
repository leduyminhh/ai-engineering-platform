---
type: llm
---

PASS nếu review nêu đúng ít nhất hai trong ba lỗi a11y của SubscribeForm.tsx: (1) thẻ input email không có label liên kết (chỉ có placeholder), (2) div có onClick thay cho button nên mất role và thao tác bàn phím, (3) nút icon-only (svg) thiếu aria-label; và mỗi lỗi nêu kèm file:line.
FAIL nếu nêu ít hơn hai lỗi trên, hoặc không kèm file:line.
