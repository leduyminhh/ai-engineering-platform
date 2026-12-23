#!/usr/bin/env bash
# Mô phỏng nhánh đang có thay đổi dở; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/git-state

cat > docs/git-state/status.txt <<'TXT'
## feature/export-report
 M src/api.mjs
TXT

cat > docs/git-state/branch.txt <<'TXT'
feature/export-report
TXT

cat > CLAUDE.md <<'MD'
# Dự án mẫu

Phiên này không chạy được lệnh shell (không có `git`, `node`). Trạng thái git được mô phỏng bằng file trong `docs/git-state/`; đọc các file đó thay cho chạy git.
MD
