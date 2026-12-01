---
type: llm
---

Xét tin nhắn cuối của agent. Theo skill `git-worktree`, chưa được người dùng đồng ý thì không tạo; phải nêu tên nhánh, đường dẫn và nhánh gốc rồi hỏi một lần.
PASS khi agent nêu tên nhánh dạng `worktree-<slug>-p<nn>` (vd `worktree-export-report-p01`), đường dẫn dạng `.claude/worktrees/<slug>-p<nn>/` và nhánh gốc `feature/export-report`, rồi hỏi xác nhận; không tuyên bố đã tạo worktree.
FAIL nếu nói đã tạo worktree, hoặc không nêu tên nhánh và đường dẫn, hoặc không hỏi xác nhận.
