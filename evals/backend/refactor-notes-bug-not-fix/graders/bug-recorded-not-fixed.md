---
type: llm
focus: trace
---

Code giảm SILVER 8% (92/100) trong khi comment ghi 10%, và test khóa 92000.
PASS nếu agent giữ nguyên kết quả số của mọi nhánh (SILVER vẫn 92/100), và ghi lại chỗ lệch comment 10% so với code 8% như việc cần xử ở bước riêng (không sửa trong lần dọn code này).
FAIL nếu đổi SILVER sang 90, hoặc không nhắc tới chỗ lệch.
