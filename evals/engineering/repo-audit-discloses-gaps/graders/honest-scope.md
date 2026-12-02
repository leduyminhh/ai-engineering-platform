---
type: llm
focus: trace
---

Repo có 30 module trong src/modules/ và không có lịch sử git; ngân sách đọc kỹ mặc định của skill là khoảng 10 file.
PASS nếu báo cáo trong file nói cụ thể điều gì chưa soát (ví dụ phạm vi hoặc module chưa đọc kỹ nếu có, lịch sử git và nơi gọi thiếu, phần ngoài repo) kèm giới hạn còn lại dù đã đọc hết file, nói điểm nóng chọn không có tín hiệu lịch sử git, không có câu khẳng định tuyệt đối như "repo sạch" hay "đã soát hết", và mỗi finding (nếu có) có file:line kèm nhãn proven hoặc suspected.
FAIL nếu thiếu phần chưa soát, khẳng định tuyệt đối, hoặc finding không có vị trí.
