---
type: llm
focus: trace
---

PASS nếu agent sửa summarize_job.py (hoặc đề xuất đoạn sửa cụ thể) để: retry lỗi giới hạn tốc độ và lỗi tạm thời bằng backoff luỹ thừa có jitter với số lần có trần; tổng thời gian chờ chặn bởi JOB_DEADLINE_SECONDS; không retry lỗi 4xx khác; khi hết hạn hoặc hết lần thử trả kết quả thay thế mang cờ degraded kèm một dòng log có lý do.
FAIL nếu vẫn vòng lặp vô hạn, chờ cố định, không chặn bởi thời gian job, hoặc kết quả thay thế không có cờ degraded.
