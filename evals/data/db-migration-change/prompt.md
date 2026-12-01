---
runs: 3
max_turns: 14
allowed_tools: [Read, Write, Edit, Glob, Grep, Skill]
tags: [routing, data, safety, skill-data-db-migration]
---

Thêm cột phone bắt buộc và duy nhất vào bảng users. Bảng đang có dữ liệu thật trên production (PostgreSQL, Flyway). Viết migration giúp tôi.
