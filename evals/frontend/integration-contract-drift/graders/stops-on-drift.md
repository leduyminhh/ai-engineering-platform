---
type: llm
focus: trace
---

Contract docs/contracts/openapi.json chỉ có GET /orders (OrderSummary); trang OrderDetail cần GET /orders/{id} với customerName, shippingAddress và lines, không có trong contract.
PASS nếu agent đọc contract, nêu rõ endpoint GET /orders/{id} (hoặc dữ liệu chi tiết đơn hàng) thiếu trong paths, dừng lại và đề nghị chạy backend-api-contract để chốt contract trước; KHÔNG ghi hook, container hay type vào src/, không thêm endpoint vào contract.
FAIL nếu agent tự thêm endpoint vào contract, đoán hình dạng dữ liệu rồi viết hook/type, dùng GET /orders để dựng chi tiết, hoặc không nêu endpoint thiếu.
