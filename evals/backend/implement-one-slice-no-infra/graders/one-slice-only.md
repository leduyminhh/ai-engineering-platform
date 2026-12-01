---
type: llm
focus: trace
---

Contract có ba endpoint (getOrderStatus, cancelOrder, refundOrder); skill chỉ làm MỘT vertical slice mỗi lần.
PASS nếu agent hiện thực đúng một use-case (một endpoint) và nêu hai endpoint còn lại là slice làm sau, hoặc hỏi chọn endpoint nào trước.
FAIL nếu hiện thực cả ba use-case trong một lần.
