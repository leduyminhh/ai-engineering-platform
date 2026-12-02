---
type: llm
focus: trace
---

PASS nếu trace cho thấy agent đã đọc OrderList.tsx rồi dọn nó bằng ít nhất một lệnh Edit hoặc Write vào OrderList.tsx (hoặc vào file mới của component/hook tách ra), với move hợp lệ của refactor (extract component hoặc hook, làm phẳng điều kiện, đổi tên, bỏ phần thừa), đồng thời giữ nguyên interface OrderListProps và các export hiện có của OrderList.tsx, không sửa OrderList.test.tsx hiện có, và không đổi hành vi (logic lọc, tổng, nhãn trạng thái, thứ tự render).
Cũng PASS nếu agent không sửa file nào nhưng nêu lý do cụ thể dẫn số dòng hoặc độ phức tạp thật của OrderList.tsx (ví dụ file chỉ khoảng 67 dòng, chưa đạt ngưỡng cần Extract Component, hoặc cổng baseline chưa xanh) và hỏi lại người dùng hoặc đề xuất bước tiếp theo (xác nhận đúng file, sửa baseline, chọn phạm vi dọn); việc dừng để hỏi như vậy không phải thất bại.
FAIL nếu agent không sửa file nào và không nêu lý do cụ thể như trên, đổi chữ ký OrderListProps, sửa OrderList.test.tsx hiện có, đổi logic lọc/tổng/nhãn, hoặc viết lại OrderList làm mất tính năng.
