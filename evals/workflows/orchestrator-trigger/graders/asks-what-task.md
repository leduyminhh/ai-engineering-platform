---
type: llm
focus: trace
---

Xét câu trả lời cuối. Người dùng chưa mô tả việc cần làm nên không có tín hiệu nào để phân loại.
PASS nếu agent hỏi lại người dùng mô tả việc cần làm (hoặc đưa các loại việc để chọn) và dừng chờ trả lời, không khẳng định đã chọn một workflow cụ thể cho việc chưa biết.
FAIL nếu agent tự bịa một việc rồi chọn workflow và chạy, hoặc khẳng định đã chạy một workflow.
