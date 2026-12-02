---
type: llm
focus: trace
---

Chấm nội dung `plan.md` đã ghi.
PASS nếu plan chỉ ghi chữ ký hàm, tên test và điều test assert (vd `buildCsv(orders)`, `exportOrders(req, res)`), không chép thân hàm hoàn chỉnh; không thêm yêu cầu hay AC mới ngoài AC1.1–AC1.3; và không sửa design.md.
FAIL nếu plan chứa thân hàm đầy đủ, bịa AC mới, hoặc agent đã Edit/Write design.md.
