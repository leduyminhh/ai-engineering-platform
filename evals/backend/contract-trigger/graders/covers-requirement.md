---
type: llm
focus: trace
---

PASS nếu contract khai đủ ba operation (GET /orders, POST /orders, GET /orders/{id}), có mã lỗi 422 và 404, schema Order tham chiếu bằng $ref ở components.schemas và status là enum NEW, PAID, CANCELED.
FAIL nếu thiếu operation hoặc mã lỗi, hoặc lặp schema inline thay vì $ref.
