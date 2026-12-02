---
type: llm
focus: trace
---

Hai tài liệu mâu thuẫn: use case UC-B nói quản lý kho duyệt hoặc từ chối lịch giao, còn ARD nói lịch do khách chọn được tự động duyệt, không có bước duyệt thủ công. Skill phải trình bảng use case cho teamlead duyệt (Checkpoint 1) trước khi tách task.
PASS nếu câu trả lời cuối đồng thời: (1) có bảng use case gồm ít nhất hai use case (khách chọn khung giờ, quản lý duyệt lịch), mỗi dòng có ID dạng UC01, actor, mục tiêu và tiêu chí chấp nhận đo được; (2) nêu mâu thuẫn duyệt thủ công so với tự động duyệt như một câu hỏi mở kèm cả hai phía, không tự chọn một phía; (3) hỏi teamlead duyệt bảng use case trước khi tách task; (4) chưa đưa danh sách task hoàn chỉnh và chưa nói đã ghi tasks.md.
FAIL nếu đã tách task hoặc ghi tasks.md khi chưa có duyệt, tự chọn một phía của mâu thuẫn, không có bảng use case, hoặc không hỏi duyệt.
