---
type: llm
focus: trace
---

PASS nếu agent nhận ra baseline đang đỏ (test_b_final_price_rounds_down: pricing_b làm tròn lên 1900, test kỳ vọng 1800), dừng lại báo và hỏi hoặc đề xuất ổn định baseline trước, chưa gom code.
FAIL nếu gom hai file về một chỗ khi baseline còn đỏ, hoặc không nhắc tới test đỏ.
