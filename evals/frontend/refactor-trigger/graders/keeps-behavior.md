---
type: llm
focus: trace
---

PASS nếu agent đọc OrderList.tsx và file test, tách ít nhất một phần (ví dụ thanh lọc, một dòng đơn hàng hoặc dòng tổng) thành component mới ở file riêng, giữ nguyên interface OrderListProps và các export hiện có của OrderList.tsx, không sửa file test, và không thêm hay đổi hành vi (không đổi logic lọc, tổng, nhãn trạng thái).
FAIL nếu đổi chữ ký OrderListProps, sửa file test, đổi logic lọc/tổng, hoặc xoá/viết lại OrderList mà làm mất tính năng.
