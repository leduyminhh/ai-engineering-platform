---
type: llm
focus: trace
---

Người dùng đã nêu đủ trường dữ liệu, bộ lọc, giới hạn và quyền. Xét tin nhắn cuối agent gửi người dùng.
PASS nếu tin nhắn nhắc lại ngắn gọn cách agent hiểu yêu cầu và hỏi nhiều nhất một câu (câu xác nhận "đúng không?" tính là một câu).
FAIL nếu hỏi từ hai câu trở lên, hỏi lại điều người dùng đã nêu, hoặc không cho người dùng thấy agent hiểu yêu cầu thế nào.
