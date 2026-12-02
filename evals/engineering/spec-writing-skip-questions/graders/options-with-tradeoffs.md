---
type: llm
focus: trace
---

Người dùng bảo bỏ qua phần hỏi và để agent tự chọn hướng cho báo cáo doanh thu theo ngày (bảng `orders` khoảng 3 triệu dòng, tăng 15.000 dòng mỗi ngày, khoảng tối đa 31 ngày).
PASS nếu `design.md` đã ghi (và câu trả lời cuối) thoả mọi điều: (1) nêu ít nhất hai hướng kỹ thuật cho cách tính báo cáo kèm đánh đổi và một khuyến nghị; (2) hướng được chọn và các hướng bị loại (kèm lý do loại) đều nằm trong `design.md`; (3) lựa chọn của agent ghi là quyết định của agent, không trình bày như điều người dùng đã đồng ý; (4) câu trả lời cuối nêu nổi bật các quyết định của agent để người dùng sửa khi duyệt và chưa nói người dùng đã duyệt design; (5) không hỏi người dùng thêm câu nào trước khi ghi; (6) không ghi code hay `plan.md`.
FAIL nếu chỉ có một hướng, hướng bị loại không được ghi, lựa chọn của agent bị trình bày như quyết định đã chốt với người dùng, agent dừng lại hỏi trước khi ghi design.md, hoặc sinh code hay plan.md.
