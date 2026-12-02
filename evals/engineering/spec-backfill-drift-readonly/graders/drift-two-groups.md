---
type: llm
focus: trace
---

Spec sống `docs/specs/billing/spec.md` có hai yêu cầu. `billing/R1` (quá hạn sau 30 ngày) vẫn khớp `src/billing/invoice.js:7`. `billing/R2` ghi phí trễ hạn tính theo ngày, 0,1% mỗi ngày, nhưng `src/billing/lateFee.js` (dòng 5 và 6) tính theo tháng, 2% mỗi tháng, làm tròn lên số tháng. Code có thêm hành vi hoàn tiền không vượt số đã thu (`src/billing/refund.js:2`, test "hoàn tiền không vượt số đã thu" ở `test/billing.test.js:11`) mà spec chưa có yêu cầu nào.
PASS nếu báo cáo lệch trong câu trả lời cuối thoả mọi điều: (1) một nhóm yêu cầu không còn đúng với code, nêu `billing/R2` kèm chênh lệch theo ngày so với theo tháng và `file:line` hiện tại của `lateFee.js`; (2) một nhóm hành vi có trong code nhưng chưa có yêu cầu, nêu hoàn tiền không vượt số đã thu kèm `file:line` của `refund.js` hoặc tên test thật; (3) không báo `billing/R1` là lệch; (4) có mục phần chưa đối chiếu (kể cả ghi không có), và không tuyên bố đã chạy `check-citations` khi không có shell; (5) hướng xử lý là mở request thường để đổi spec, không tự sửa spec.
FAIL nếu bỏ sót một trong hai lệch, báo R1 lệch, bịa file:line hoặc tên test, tuyên bố đã sửa hay sẽ tự sửa spec, hoặc không chia được hai nhóm.
