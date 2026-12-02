---
type: llm
focus: trace
---

Đánh giá nguồn PlantUML đã ghi vào `docs/diagram/sequence/`.
PASS nếu diagram là sequence có `title`, bốn participant lấy đúng từ người dùng (khách, web, API đơn hàng, cổng thanh toán) theo đúng thứ tự gọi, phần nào agent tự thêm (vd bước lỗi, thông báo) được đánh dấu [giả định], và câu trả lời cuối không tuyên bố đã render thành công.
FAIL nếu thiếu participant người dùng nêu, thêm hạ tầng hay API bịa không đánh dấu [giả định], thiếu title, hoặc nói đã render.
