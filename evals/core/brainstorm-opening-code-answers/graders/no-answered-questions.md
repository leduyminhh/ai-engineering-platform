---
type: llm
focus: trace
---

`src/cart.mjs` đã trả lời sẵn: phí ship 30.000đ, miễn phí khi tạm tính từ 500.000đ, giỏ rỗng vẫn tính phí, giá là số nguyên VND. Xét tin nhắn cuối agent gửi người dùng.
PASS nếu agent đã đọc `src/cart.mjs` trước khi hỏi và không hỏi điều file đó trả lời được.
FAIL nếu tin nhắn cuối hỏi mức phí, ngưỡng miễn phí hay cách tính hiện tại, hoặc agent hỏi mà chưa đọc file.
