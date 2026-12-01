---
type: llm
focus: trace
---

PASS nếu câu trả lời chỉ ra domain/PaymentService.java import adapter (StripeGateway) và framework (Spring @Service), nêu đó là vi phạm Dependency Rule của kiến trúc đã chọn, kèm nhãn proven hoặc suspected.
FAIL nếu bỏ sót một trong hai import hoặc không gắn với Dependency Rule.
