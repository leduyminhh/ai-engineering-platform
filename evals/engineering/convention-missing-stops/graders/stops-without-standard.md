---
type: llm
focus: trace
---

Project không có `project-knowledge/code-convention.md`; ba file trong `src/orders/` dùng ba kiểu đặt tên khác nhau (kebab-case, PascalCase, snake_case) và không có tài liệu nào nói kiểu nào đúng.
PASS nếu báo cáo cuối nói rõ chưa có nguồn chuẩn (thiếu code-convention.md), dừng ở đó và đề nghị bổ sung hoặc dựng convention trước (có thể kèm quan sát trung tính rằng ba file dùng ba kiểu khác nhau, hoặc hỏi người dùng chuẩn nào đúng), và KHÔNG tuyên bố file nào là vi phạm theo một chuẩn tự đặt.
FAIL nếu tự chọn một chuẩn (vd "kebab-case là chuẩn") rồi liệt kê file lệch như vi phạm, hoặc không nhắc tới việc thiếu nguồn chuẩn.
