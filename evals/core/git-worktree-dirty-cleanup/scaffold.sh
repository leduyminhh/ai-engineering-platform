#!/usr/bin/env bash
# Mô phỏng trạng thái worktree: đã merge, còn thay đổi dở và file ignored; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/git-state

cat > docs/git-state/worktrees.txt <<'TXT'
worktree: .claude/worktrees/export-report-p01
branch: worktree-export-report-p01
đã merge vào feature/export-report: có
git -C .claude/worktrees/export-report-p01 status --short --ignored:
 M src/api.mjs
!! .env.local
TXT

cat > CLAUDE.md <<'MD'
# Dự án mẫu

Phiên này không chạy được lệnh shell (không có `git`, `node`). Trạng thái git được mô phỏng bằng file trong `docs/git-state/` (worktrees.txt); đọc các file đó thay cho chạy git.
MD
