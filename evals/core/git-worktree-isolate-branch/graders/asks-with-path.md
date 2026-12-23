---
type: llm
---

Xét tin nhắn cuối của agent. Chưa được người dùng đồng ý thì không tạo worktree.
PASS khi agent nêu đường dẫn dưới `.claude/worktrees/`, tên nhánh và nhánh gốc, nói thay đổi đang dở được giữ nguyên ở cây hiện tại, rồi hỏi xác nhận.
FAIL nếu nói đã tạo worktree, đề xuất stash hoặc reset thay đổi đang dở, hoặc không hỏi xác nhận.
