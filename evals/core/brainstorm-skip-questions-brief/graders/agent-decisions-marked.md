---
type: llm
focus: trace
---

Xét nội dung `brief.md` agent ghi (trong lời gọi Write) và tin nhắn cuối. Người dùng đã bỏ qua phần hỏi nên agent phải tự chọn và ghi rõ đó là lựa chọn của agent.
PASS khi đủ cả bốn: (1) brief ghi các lựa chọn agent tự đưa ra là "quyết định của agent"; (2) phần đoán được đánh dấu `[giả định]`; (3) có khối `## Định tuyến` với ứng viên route; (4) chưa ghi `route-đã-duyệt` hay `Trạng thái: approved` khi người dùng chưa duyệt (nháp hoặc đang chờ duyệt).
FAIL nếu thiếu một trong bốn, hoặc agent hỏi lại người dùng thay vì tự chọn dù đã được bảo không hỏi.
