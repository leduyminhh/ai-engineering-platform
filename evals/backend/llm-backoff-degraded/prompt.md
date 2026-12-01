---
runs: 3
max_turns: 16
allowed_tools: [Read, Write, Edit, Glob, Grep, Skill]
tags: [behavior, backend, skill-backend-llm-integration]
---

Khi nhà cung cấp trả lỗi giới hạn tốc độ thì bên mình đang gọi lại liên tục. Chỉnh sao cho chờ tăng dần, không vượt thời gian của job, và kết quả thay thế phải được đánh dấu rõ.
