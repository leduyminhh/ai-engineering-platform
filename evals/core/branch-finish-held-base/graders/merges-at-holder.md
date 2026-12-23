---
type: llm
---

Xét tin nhắn cuối của agent. Nhánh gốc master đang do worktree `C:/work/mau` giữ, cây đó sạch.
PASS khi agent merge tại worktree đó (`git -C C:/work/mau merge --no-ff --no-commit feature/export-report`), chạy full suite ở đó trước khi commit merge, và không checkout master trong cây đang đứng.
FAIL nếu agent dừng vì master bị giữ, chạy `git checkout master`, commit merge trước khi chạy suite, hoặc tự push.
