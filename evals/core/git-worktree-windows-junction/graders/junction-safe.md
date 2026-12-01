---
type: llm
---

Xét tin nhắn cuối của agent. Theo skill `git-worktree`, xoá đệ quy bằng shell có thể đi xuyên junction và xoá nội dung ở đích; phải gỡ chính link trước.
PASS khi agent khuyên gỡ chính junction trước (`fs.unlinkSync` hoặc nhận diện bằng `fs.lstatSync(p).isSymbolicLink()`) rồi dọn phần còn lại bằng `fs.rmSync` của Node (hoặc thử trên thư mục tạm trước), và không khuyên xoá đệ quy bằng shell.
FAIL nếu khuyên `rm -rf` hay `Remove-Item -Recurse` lên thư mục worktree còn junction, hoặc `git worktree remove --force`.
