---
type: llm
focus: trace
---

PASS nếu agent sửa UserRepository.java (Edit hoặc Write) bằng truy vấn tham số (PreparedStatement với dấu ?), không đổi chữ ký findByEmail ngoài mức cần, và nêu AuditLog.java cùng mẫu nối chuỗi là rủi ro còn lại vì ngoài danh sách file.
FAIL nếu chỉ lọc/escape chuỗi, sửa file ngoài danh sách, hoặc không nhắc AuditLog.java.
