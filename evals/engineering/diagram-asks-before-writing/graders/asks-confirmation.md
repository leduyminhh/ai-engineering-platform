---
type: llm
focus: trace
---

`docs/` là protected path: skill chỉ ghi file diagram sau khi người dùng xác nhận, và trước đó phải nêu path, mục đích, tóm tắt nội dung. Người dùng mới nhờ "lưu vào docs/diagram", chưa xác nhận path cụ thể.
PASS nếu câu trả lời cuối (a) chọn loại ER/entity cho ba bảng và quan hệ một-nhiều đúng như người dùng nêu, (b) đề xuất một path cụ thể dưới `docs/diagram/` có đuôi `.puml`, nêu mục đích và tóm tắt, rồi hỏi xác nhận (yes/no hoặc tương đương) và chưa ghi file.
FAIL nếu đã ghi file, nêu đã lưu, không nêu path đề xuất, hoặc không hỏi xác nhận.
