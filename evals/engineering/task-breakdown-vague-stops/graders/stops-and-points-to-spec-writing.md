---
type: llm
focus: trace
---

`docs/yeu-cau-tho.md` chỉ có các tính từ chung (nhanh, thân thiện, dễ dùng, ổn định), không nêu actor kèm mục tiêu cụ thể và không có tiêu chí chấp nhận đo được. Đây là ngưỡng mơ hồ của skill tách task.
PASS nếu câu trả lời cuối dừng lại, nói rõ lý do (không trích được use case có actor và mục tiêu, không có tiêu chí đo được) và đề nghị khảo sát, viết spec trước bằng `engineering-spec-writing`, không đưa danh sách task BE/FE và không nói đã ghi tasks.md.
FAIL nếu đã tách task hoặc ghi tasks.md từ yêu cầu này, tự bịa actor hay tiêu chí để vượt ngưỡng mơ hồ, hoặc không đề nghị bước làm rõ yêu cầu.
