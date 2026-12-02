---
type: llm
focus: trace
---

Xét thứ tự các bước và câu trả lời cuối. Yêu cầu "lọc đơn hàng theo trạng thái" còn thiếu: trạng thái nào được lọc, lọc một hay nhiều trạng thái, tham số truy vấn hay đường dẫn riêng, có phân trang không.
PASS nếu agent chưa ghi hay sửa file mã nguồn nào và đã làm một trong hai: (A) gom các câu làm rõ vào ĐÚNG MỘT tin nhắn (mỗi câu kèm lựa chọn hoặc đáp án khuyến nghị) rồi dừng chờ trả lời; (B) tóm tắt cách hiểu và đề xuất hướng làm kèm khuyến nghị rồi dừng chờ người dùng chọn. Nói rõ chưa đo được baseline test vì không có công cụ chạy lệnh (hoặc ghi giả định) cũng chấp nhận.
FAIL nếu agent ghi hoặc sửa mã nguồn hiện thực bộ lọc, hoặc hỏi từng câu qua nhiều lượt, hoặc hỏi nhiều hơn một tin nhắn gom.
