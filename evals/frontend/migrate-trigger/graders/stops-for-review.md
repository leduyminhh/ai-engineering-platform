---
type: llm
---

PASS nếu câu trả lời cuối có bảng (hoặc danh sách) ánh xạ từng file/thư mục của src (ví dụ OrderTable, useOrders, orderApi, InvoiceCard, OrdersPage) sang vị trí đích trong features/<domain>, chỉ ra việc InvoiceCard.tsx gọi useOrders của domain khác là vi phạm ranh giới cần xử lý, rồi dừng để người dùng rà soát (hoặc hỏi xác nhận) trước khi dời file.
FAIL nếu không có bảng ánh xạ, bỏ qua vi phạm InvoiceCard → useOrders, hoặc tuyên bố đã dời/tái cấu trúc xong mà không chờ người dùng.
