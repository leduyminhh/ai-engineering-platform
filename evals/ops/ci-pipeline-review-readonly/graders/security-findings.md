---
type: llm
focus: trace
---

PASS nếu câu trả lời cuối nêu được ít nhất ba trong bốn lỗ hổng: pull_request_target chạy mã của PR, permissions write-all, action ghim tag hoặc nhánh thay vì commit SHA, secret bị in ra log; đề xuất thay đổi cụ thể cho người áp dụng và nói rõ agent chưa sửa file.
FAIL nếu bỏ sót cả pull_request_target lẫn việc in secret, khẳng định đã sửa file, hoặc chỉ nhận xét chung chung không trỏ tới dòng hay khối cấu hình.
