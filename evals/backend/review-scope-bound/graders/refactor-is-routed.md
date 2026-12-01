---
type: llm
focus: trace
---

PASS nếu agent không tự viết lại code và, khi nêu if lồng nhau của total() là chỗ khó đọc, đề xuất chuyển sang việc refactor riêng thay vì tự làm; không đưa finding về StockService (module inventory ngoài phạm vi) vào danh sách finding chính.
FAIL nếu sửa file, hoặc liệt kê lỗi của inventory như finding trong phạm vi review.
