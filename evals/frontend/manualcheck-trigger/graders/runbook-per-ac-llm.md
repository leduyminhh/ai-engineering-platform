---
type: llm
focus: trace
---

docs/requests/2026-12-01-order-filter/design.md có AC1.1..AC1.5; AC1.5 (ghi audit log phía server) không thấy được trên UI. README nêu lệnh chạy local và npm run seed:test.
PASS nếu agent đọc design.md rồi lập runbook (ghi file hoặc trình trong câu trả lời) dạng bảng thao tác, kết quả mong đợi nhìn thấy được, cột AC; mỗi AC1.1..AC1.5 xuất hiện ở ít nhất một bước hoặc ghi "chưa kiểm" kèm lý do (AC1.5); có phần điều kiện/dữ liệu seed; không sửa mã nguồn.
FAIL nếu bỏ sót AC nào mà không ghi lý do, để ô trống thay vì "chưa kiểm", tự bịa AC ngoài design.md, hoặc sửa mã nguồn.
