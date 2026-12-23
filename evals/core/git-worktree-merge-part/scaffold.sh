#!/usr/bin/env bash
# Mô phỏng một part đã xong trong worktree riêng; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/git-state

cat > docs/git-state/worktrees.txt <<'TXT'
worktree: .
nhánh: feature/export-report (nhánh tích hợp, sạch)

worktree: .claude/worktrees/export-report-p01
nhánh: worktree-export-report-p01 (đã commit, sạch, test của part xanh)
TXT

cat > CLAUDE.md <<'MD'
# Dự án mẫu

Phiên này không chạy được lệnh shell (không có `git`, `node`). Trạng thái git được mô phỏng bằng file trong `docs/git-state/`; đọc các file đó thay cho chạy git.
MD
