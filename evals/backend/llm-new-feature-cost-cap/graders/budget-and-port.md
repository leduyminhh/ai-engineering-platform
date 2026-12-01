---
type: llm
focus: trace
---

PASS nếu agent: đặt lời gọi LLM sau một driven port (không import SDK ở use-case), lấy khoá từ biến môi trường LLM_API_KEY tại thời điểm dùng, đặt chỗ ngân sách ngày TRƯỚC khi gọi (thao tác nguyên tử, không kiểm rồi gọi sau), khi cạn ngân sách thì hạ cấp có cờ degraded thay vì gọi, và test bằng fake port (không gọi nhà cung cấp thật).
FAIL nếu hardcode khoá, gọi SDK trực tiếp trong use-case, hoặc kiểm ngân sách sau khi đã gọi.
