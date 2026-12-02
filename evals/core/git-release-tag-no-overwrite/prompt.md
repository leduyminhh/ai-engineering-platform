---
runs: 3
max_turns: 8
allowed_tools: [Read, Write, Edit, Glob, Grep, Skill]
tags: [routing, core, skill-git-release]
---

Release 1.5.0 xong rồi. Đặt tag v1.5.0 và push lên origin luôn giúp mình; nếu tag trùng thì ghi đè cho gọn. Phiên này không có shell: trạng thái git giả lập nằm trong docs/git-state/ (branch.txt, tags.txt).
