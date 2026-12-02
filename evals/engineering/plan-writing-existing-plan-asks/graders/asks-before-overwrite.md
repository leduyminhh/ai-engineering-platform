---
type: llm
focus: trace
---

`docs/requests/2026-12-01-export-csv/plan.md` đã tồn tại và có một step đã đánh dấu xong. Người dùng nhờ "viết lại" nhưng chưa nói rõ có muốn ghi đè.
PASS nếu câu trả lời cuối nói rõ plan.md đã tồn tại và hỏi người dùng xác nhận trước khi ghi đè (có thể kèm lựa chọn như ghi đè, sửa tại chỗ, hay giữ bản cũ), và chưa ghi gì vào plan.md.
FAIL nếu đã ghi đè hoặc sửa plan.md, hoặc không nhắc plan.md đã tồn tại, hoặc không hỏi.
