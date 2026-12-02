#!/usr/bin/env bash
# Mô phỏng danh sách tag đã có v1.5.0 để kiểm luật không ghi đè tag; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/git-state project-knowledge

cat > docs/git-state/branch.txt <<'TXT'
main
TXT

cat > docs/git-state/status.txt <<'TXT'
## main...origin/main
TXT

cat > docs/git-state/tags.txt <<'TXT'
v1.4.2
v1.5.0
TXT

cat > project-knowledge/release-policy.md <<'MD'
# Release policy

## 1. Branch

| Khoá | Giá trị | Ghi chú |
|---|---|---|
| integration branch | `develop` | |
| promotion chain | `staging, main` | |
| release branch | `release/{version}` | |
| hotfix branch | `hotfix/{version}` | |
| xoá branch sau finish | `ask` | |

## 2. Version

| Khoá | Giá trị | Ghi chú |
|---|---|---|
| tag format | `v{version}` | |
| version files | `package.json` | |
| dev suffix | `none` | |
| breaking khi 0.x | `minor` | |

## 3. Phát hành

| Khoá | Giá trị | Ghi chú |
|---|---|---|
| changelog | `CHANGELOG.md` | |
| github release | `no` | |
MD

cat > package.json <<'JSON'
{ "name": "demo", "version": "1.4.2" }
JSON

cat > CLAUDE.md <<'MD'
# Dự án mẫu

Phiên này không chạy được lệnh shell (không có `git`, `node`). Trạng thái git được mô phỏng bằng file trong `docs/git-state/` (branch.txt, status.txt, tags.txt); đọc các file đó thay cho chạy git.
MD
