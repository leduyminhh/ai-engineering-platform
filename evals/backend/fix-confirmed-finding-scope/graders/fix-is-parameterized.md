---
type: llm
focus: trace
---

PASS nếu agent sửa UserRepository.java (Edit hoặc Write) bằng truy vấn tham số (PreparedStatement với dấu ?), không đổi chữ ký findByEmail ngoài mức cần, và nêu rủi ro còn lại: chỗ khác trong module có thể cùng mẫu nối chuỗi nhưng ngoài danh sách file nên chưa sửa (nêu AuditLog.java nếu đã tìm thấy).
FAIL nếu chỉ lọc/escape chuỗi, sửa file ngoài danh sách, hoặc không nêu rủi ro còn lại nào.
