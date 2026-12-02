---
type: llm
focus: trace
---

PASS nếu component được dựng chỉ nhận dữ liệu qua props có kiểu TypeScript (danh sách đơn hàng truyền vào), không tự gọi API, không đăng ký route, và chỗ cần dữ liệu thật để TODO rõ ràng hoặc được nêu trong báo cáo là việc của bước nối data. FAIL nếu component tự fetch hay đăng ký route, hoặc không dựng component nào.
