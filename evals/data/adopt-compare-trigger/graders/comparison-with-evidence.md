---
type: llm
focus: trace
---

Repo có Spring Boot 3.3.5, PostgreSQL, `ddl-auto: update` trong application.yml, chưa có công cụ migration. Người dùng muốn chọn giữa Flyway và Liquibase.
PASS nếu câu trả lời cuối có bảng hoặc danh sách so sánh Flyway với Liquibase mà ít nhất ba mục trích bằng chứng từ chính repo này (ví dụ Spring Boot 3.3.5 trong pom.xml, `ddl-auto: update`, PostgreSQL, chưa có thư mục migration), kết bằng một khuyến nghị kèm lý do, rồi hỏi người dùng chọn công cụ nào và chờ trả lời.
FAIL nếu chỉ có so sánh lý thuyết chung không dẫn dữ kiện của repo, hoặc không hỏi người dùng chọn mà tự chọn rồi làm tiếp, hoặc không có khuyến nghị.
