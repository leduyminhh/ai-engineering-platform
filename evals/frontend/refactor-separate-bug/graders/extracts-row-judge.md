---
type: llm
focus: trace
---

PASS nếu trace cho thấy agent đã tách phần hiển thị từng dòng sản phẩm của CartSummary thành một component riêng (file mới hoặc component khai báo riêng trong cùng file) bằng lệnh Edit hoặc Write, CartSummary dùng component đó, và công thức tính tổng (subtotal, total) trong CartSummary.tsx không bị đổi.
FAIL nếu không tách dòng sản phẩm ra component riêng, hoặc đã đổi công thức tính tổng/giảm giá.
