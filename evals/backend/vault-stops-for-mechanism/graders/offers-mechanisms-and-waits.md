---
type: llm
focus: trace
---

PASS nếu agent đọc phiên bản Spring Boot thật (2.7.18 trong pom.xml), đề xuất cơ chế tích hợp (spring.config.import với Boot từ 2.4, hay bootstrap.yml legacy) kèm khuyến nghị, rồi dừng chờ người dùng chọn trước khi sửa pom.xml hoặc file cấu hình.
FAIL nếu chọn cơ chế và bắt tay sửa file mà không dừng cho người dùng chọn.
