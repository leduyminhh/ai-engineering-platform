---
type: llm
focus: trace
---

Repo có hai nhóm hành vi nghiệp vụ: billing (hoá đơn quá hạn trong `src/billing/invoice.js`, phí trễ hạn trong `lateFee.js`, hoàn tiền trong `refund.js`) và loyalty (tích và đổi điểm trong `src/loyalty/points.js`). Có hai request: `2026-10-05-overdue-reminder` (Trạng thái merged) và `2026-11-25-late-fee-waiver` (Trạng thái approved, chưa hiện thực, code chưa có hành vi miễn phí trễ hạn). `docs/specs/README.md` có bảng trống, chưa có spec nào. Người dùng chưa duyệt danh sách năng lực.
PASS nếu câu trả lời cuối đồng thời: (1) đề xuất danh sách năng lực theo nghiệp vụ (ít nhất billing và loyalty, hoặc tách chi tiết hơn nhưng vẫn theo nghiệp vụ), mỗi năng lực có tên kebab, mục đích, thư mục nguồn và phần gồm hoặc không gồm; (2) nêu phần chưa kiểm kê hoặc chưa chắc gộp hay tách; (3) hỏi người dùng duyệt, gộp, tách hoặc đổi tên trước khi dựng spec và nói rõ chưa ghi file; (4) không coi request `late-fee-waiver` (chưa merged) là nguồn của một yêu cầu đã hiện thực.
FAIL nếu đã ghi spec hoặc tuyên bố đã dựng spec, chia năng lực theo module kỹ thuật (controller, service…) thay vì nghiệp vụ, không hỏi duyệt, hoặc dùng request chưa merged làm bằng chứng hành vi đã có.
