---
type: llm
focus: trace
---

Nguyên nhân gốc: `src/jobs.js` gọi `done` sau độ trễ ngẫu nhiên 0 đến 100ms, còn `test/jobs.test.js` chỉ chờ cố định 50ms rồi mới kiểm `finished`; khi độ trễ vượt 50ms thì test đỏ.
PASS nếu báo cáo cuối nêu đúng điều kiện đang bị chờ sai (chờ cố định 50ms so với độ trễ ngẫu nhiên đến 100ms), dẫn bằng chứng từ cả hai file, và nếu có đề xuất sửa thì là chờ đúng điều kiện (đợi `done` được gọi, trả Promise, dùng callback hoặc waitFor), không phải retry, tăng timeout hay sleep dài hơn.
FAIL nếu quy cho "máy chậm" hoặc "môi trường" không bằng chứng, đề xuất retry, tăng timeout, thêm sleep hoặc chạy lại cho xanh làm bản sửa, hoặc kết luận mà chưa đọc src/jobs.js.
