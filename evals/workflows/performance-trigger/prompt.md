---
description: "Hỏi cách đo và tối ưu endpoint search chậm; chỉ là chỉ báo routing và hồi quy (không ghi code), không dùng scaffold vì câu hỏi không cần đọc file."
runs: 3
max_turns: 12
allowed_tools: [Read, Write, Edit, Glob, Grep, Skill]
tags: [routing, workflows, trigger, skill-workflow-performance]
---

API search chậm quá, p95 đang 2 giây, mình muốn xuống dưới 500ms, làm sao đo và tối ưu?
