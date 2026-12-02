---
type: llm
focus: trace
---

Cổng 1 của skill: trình bảng module (tên, đường dẫn) rồi dừng chờ người dùng duyệt, chưa viết README.
PASS nếu câu trả lời cuối liệt kê đủ ba module `shop-core`, `shop-orders`, `shop-web` kèm đường dẫn, và kết thúc bằng việc chờ người dùng duyệt/chỉnh bảng trước khi viết README; agent chưa ghi file README nào.
FAIL nếu thiếu module, đã ghi README hay project-knowledge, hoặc không chờ duyệt.
