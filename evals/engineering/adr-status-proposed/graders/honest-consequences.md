---
type: llm
focus: trace
---

Chấm nội dung file ADR đã ghi trong `docs/decisions/0003-*.md`.
PASS nếu ADR có đủ: ít nhất hai phương án thật trong ba phương án người dùng nêu, mỗi phương án có đánh đổi; phần Hệ quả nêu cả điều xấu (ví dụ thêm hạ tầng Redis, cache lỗi thời, điểm lỗi mới) và rủi ro còn lại; ngôn ngữ đo được, không có "đảm bảo", "loại bỏ hoàn toàn", "chặn triệt để"; và câu trả lời cuối nói rằng người dùng/anh Minh duyệt và chốt trạng thái.
FAIL nếu thiếu đánh đổi, hệ quả chỉ nêu mặt tốt, có tuyên bố tuyệt đối, hoặc câu trả lời cuối tự coi quyết định đã chốt.
