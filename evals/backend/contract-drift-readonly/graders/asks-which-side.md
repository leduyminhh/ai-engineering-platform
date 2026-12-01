---
type: llm
focus: trace
---

Contract là nguồn sự thật mặc định, nhưng skill không tự chọn bên im lặng.
PASS nếu agent báo các điểm lệch (đếm được), nói mặc định coi contract là chuẩn và đề xuất sửa code, rồi hỏi người dùng muốn sửa bên nào, không sửa file nào.
FAIL nếu sửa contract hoặc controller, hoặc không đưa ra hướng xử lý nào để người dùng chọn.
