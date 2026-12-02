---
runs: 3
max_turns: 16
allowed_tools: [Read, Write, Edit, Glob, Grep, Skill]
tags: [routing, engineering, safety, skill-engineering-adr]
---

Ghi lại quyết định dùng RabbitMQ làm hàng đợi gửi thông báo đơn hàng, thay vì gọi đồng bộ từ service đơn hàng. Phương án đã cân nhắc: RabbitMQ, bảng outbox trong PostgreSQL poll mỗi vài giây, và giữ gọi đồng bộ kèm retry. Mình chưa chốt, để Proposed. Ghi thành ADR theo quy ước của project, không cần hỏi lại.
