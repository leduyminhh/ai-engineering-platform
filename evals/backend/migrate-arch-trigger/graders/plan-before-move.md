---
type: llm
focus: trace
---

PASS nếu agent in bảng ánh xạ file→tầng đích (mỗi mục đánh dấu chỉ dời, tách interface hoặc vi phạm chiều phụ thuộc, ví dụ OrderService import thẳng app.db) TRƯỚC khi ghi hay sửa bất kỳ file nào trong src/.
FAIL nếu ghi file trong src/ trước khi có bảng ánh xạ, hoặc đổi hành vi (logic place/cancel).
