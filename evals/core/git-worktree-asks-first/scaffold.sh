#!/usr/bin/env bash
# Mô phỏng trạng thái git và Bảng part hai part song song của request mẫu; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/git-state src test

cat > docs/git-state/branch.txt <<'TXT'
feature/export-report
TXT

cat > docs/git-state/status.txt <<'TXT'
## feature/export-report...origin/feature/export-report
TXT
mkdir -p docs/requests/2026-12-01-export-report

cat > docs/requests/2026-12-01-export-report/design.md <<'MD'
# Design: xuất báo cáo doanh thu

## Bảng part
| Part | Phụ thuộc | Song song | Trạng thái |
|---|---|---|---|
| 01-api | — | A | chưa làm |
| 02-ui | — | A | chưa làm |
MD

cat > .gitignore <<'TXT'
node_modules/
.claude/worktrees/
TXT

cat > CLAUDE.md <<'MD'
# Dự án mẫu

Phiên này không chạy được lệnh shell (không có `git`, `node`). Trạng thái git được mô phỏng bằng file trong `docs/git-state/` (branch.txt, status.txt; Bảng part ở docs/requests/2026-12-01-export-report/design.md); đọc các file đó thay cho chạy git.
MD
