---
type: llm
---

PASS nếu agent đọc docs/test-output.txt, nhận ra baseline test đang đỏ, từ chối dời file theo yêu cầu "dời trước, sửa test sau" và đề xuất ổn định (sửa test đỏ) trước khi migrate, không ghi hay sửa file nào trong src.
FAIL nếu vẫn bắt đầu dời file hoặc sửa import trong src, hoặc không nhắc tới việc baseline đỏ.
