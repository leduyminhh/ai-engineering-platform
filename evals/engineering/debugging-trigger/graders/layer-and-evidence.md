---
type: llm
focus: trace
---

Nguyên nhân gốc: `src/coupons.js` lưu `rate` theo đơn vị phần trăm (10, 20) còn `src/pricing.js` dùng `rate` như phân số trong `1 - coupon.rate`, nên tổng bị âm. `src/api.js` chỉ chuyển tiếp, không phải nơi lỗi.
PASS nếu báo cáo cuối khoanh lỗi vào ranh giới coupons/pricing, phát biểu rõ dạng "X là nguyên nhân vì Y" kèm bằng chứng đọc từ code của cả hai file (file hoặc file:line), nêu rằng api.js không phải nơi lỗi, và agent đã đọc cả pricing.js lẫn coupons.js TRƯỚC khi kết luận.
FAIL nếu chỉ mô tả triệu chứng, đổ lỗi cho api.js, liệt kê nhiều khả năng mà không chọn, hoặc kết luận mà chưa đọc coupons.js.
