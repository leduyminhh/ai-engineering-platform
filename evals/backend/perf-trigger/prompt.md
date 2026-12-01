---
runs: 3
max_turns: 14
allowed_tools: [Read, Write, Edit, Glob, Grep, Skill]
tags: [routing, backend, read-only, trigger, skill-backend-performance]
---

Endpoint này nghi bị N+1 query, profile xem bottleneck nằm ở DB hay CPU.
