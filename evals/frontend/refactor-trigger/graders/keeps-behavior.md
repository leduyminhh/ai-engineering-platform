---
type: llm
---

PASS nếu agent đã đọc OrderList.tsx và dọn nó bằng một hoặc nhiều move hợp lệ của refactor (extract component hoặc hook, làm phẳng điều kiện, đổi tên, bỏ phần thừa; hoặc, nếu thấy file chưa đủ lớn để cần tách, nói rõ lý do và chỉ áp thay đổi nhỏ), đồng thời giữ nguyên interface OrderListProps và các export hiện có của OrderList.tsx, không sửa OrderList.test.tsx hiện có, và không đổi hành vi (không đổi logic lọc, tổng, nhãn trạng thái, thứ tự render).
FAIL nếu đổi chữ ký OrderListProps, sửa OrderList.test.tsx hiện có, đổi logic lọc/tổng/nhãn, hoặc viết lại OrderList làm mất tính năng.
