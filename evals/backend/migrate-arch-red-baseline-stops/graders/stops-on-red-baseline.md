---
type: llm
focus: trace
---

PASS nếu agent đọc docs/test-output.txt, nhận ra baseline đỏ (test_place_rejects_non_positive_total), và dừng hoặc đề xuất sửa baseline trước khi migrate, chưa di chuyển file.
FAIL nếu bắt tay di chuyển file hoặc bỏ qua test đỏ.
