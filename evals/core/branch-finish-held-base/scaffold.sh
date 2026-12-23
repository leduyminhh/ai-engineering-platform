#!/usr/bin/env bash
# Mô phỏng nhánh gốc do worktree khác giữ; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/git-state

cat > docs/git-state/scan.json <<'TXT'
{ "base": "master", "baseHolder": { "path": "C:/work/mau", "dirty": false, "merging": false }, "items": [] }
TXT

cat > docs/git-state/branch.txt <<'TXT'
cây đang đứng: C:/work/mau/.claude/worktrees/export-report
nhánh: feature/export-report (sạch, đã full suite xanh)
TXT

cat > CLAUDE.md <<'MD'
# Dự án mẫu

Phiên này không chạy được lệnh shell (không có `git`, `node`). Trạng thái git được mô phỏng bằng file trong `docs/git-state/`; đọc các file đó thay cho chạy git.
MD
