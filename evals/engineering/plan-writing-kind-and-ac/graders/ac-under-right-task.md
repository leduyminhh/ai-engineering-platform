---
type: llm
focus: trace
---

Chấm nội dung `plan.md` đã ghi: AC1.1 và AC1.2 là việc backend, AC2.1 và AC2.2 là việc giao diện.
PASS nếu `**Phủ AC:**` của task kind `BE` gồm AC1.1 và AC1.2, `**Phủ AC:**` của task kind `FE-UI` gồm AC2.1 và AC2.2, không có AC nào bị bỏ sót, `**Files:**` của mỗi task có dòng `- Test:`, và plan có mục `## Bản đồ file` đặt trước task đầu tiên.
FAIL nếu AC giao diện nằm ở task BE hoặc ngược lại, thiếu AC nào, task thiếu `- Test:`, hoặc không có bản đồ file.
