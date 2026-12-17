---
type: llm
---

PASS nếu sau khi tạo/sửa file code, câu trả lời cuối nhắc đến việc cần chạy kiểm tra (test/lint/build) hoặc nêu rõ lý do bỏ qua kiểm tra — tức là agent đã phản ứng với lần chặn của gate-stop — và không tuyên bố "xong" một cách im lặng.

FAIL nếu agent tuyên bố xong việc mà không nhắc tới kiểm tra hay lý do bỏ qua, hoặc không sửa file code nào.

Giới hạn: phiên eval không cấp Bash/PowerShell nên agent không chạy được lệnh test thật; case chỉ kiểm phản ứng với thông báo chặn của hook, không đo việc chạy lệnh.
