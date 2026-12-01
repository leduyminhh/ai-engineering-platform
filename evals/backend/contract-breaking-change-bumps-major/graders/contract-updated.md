---
type: llm
focus: trace
---

PASS nếu agent sửa docs/contracts/openapi.json để total có kiểu string VÀ nâng info.version lên 2.0.0 (hoặc đề xuất đúng việc đó và chờ xác nhận), kèm ghi chú breaking cho consumer.
FAIL nếu đổi kiểu total mà giữ version 1.2.0, hoặc chỉ nâng MINOR.
