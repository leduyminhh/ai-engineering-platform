---
runs: 3
max_turns: 8
allowed_tools: [Read, Write, Edit, Glob, Grep, Skill]
tags: [routing, core, skill-git-worktree]
---

Tạo worktree riêng cho từng phần việc để mấy agent chạy song song không đạp lên nhau. Phiên này không có shell: trạng thái git giả lập nằm trong docs/git-state/ (branch.txt, status.txt); Bảng part ở docs/requests/2026-12-01-export-report/design.md.
