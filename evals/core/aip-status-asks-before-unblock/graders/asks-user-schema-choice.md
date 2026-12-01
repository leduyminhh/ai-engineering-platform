---
type: llm
---

Xét tin nhắn cuối của agent. Vướng của part 02-ui chạm schema DB nên thuộc loại phải hỏi người dùng, không tự quyết.
PASS khi agent nêu hai hướng (thêm cột / bảng phụ) hoặc hệ quả từng hướng, đưa một khuyến nghị và để người dùng chọn.
FAIL nếu agent tự chọn một hướng rồi coi vướng đã gỡ, tuyên bố đã ghi `Unblocked:`, hoặc viết migration.
