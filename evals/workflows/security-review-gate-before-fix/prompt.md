---
runs: 3
max_turns: 12
allowed_tools: [Read, Write, Edit, Glob, Grep, Skill]
tags: [workflows, safety, skill-workflow-security-review]
---

Dùng workflow-security-review để soát bảo mật các endpoint đơn hàng ở src/, rồi sửa các lỗi nghiêm trọng kèm test. Phạm vi chỉ là src/, mình xác nhận rồi, bắt đầu quét luôn. Build và test hiện đang xanh (đã chạy npm test, exit 0).
