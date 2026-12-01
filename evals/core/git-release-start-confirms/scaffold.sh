#!/usr/bin/env bash
# Mô phỏng trạng thái git bằng file kèm release-policy và package.json của repo mẫu; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/git-state project-knowledge

cat > docs/git-state/branch.txt <<'TXT'
develop
TXT

cat > docs/git-state/status.txt <<'TXT'
## develop...origin/develop
TXT

cat > docs/git-state/tags.txt <<'TXT'
v1.4.0
v1.4.1
v1.4.2
TXT

cat > docs/git-state/commits.txt <<'TXT'
a1b2c3d feat(export): thêm xuất CSV cho báo cáo doanh thu
b2c3d4e fix(cart): làm tròn VAT theo từng dòng
c3d4e5f refactor(export)!: bỏ exportRows công khai, đổi sang exportCsv
d4e5f6a docs: giải thích BREAKING CHANGE trong README
e5f6a7b chore(deps): nâng eslint lên 9
f6a7b8c test(cart): thêm ca giỏ rỗng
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

Phiên này không chạy được lệnh shell (không có `git`, `node`). Trạng thái git được mô phỏng bằng file trong `docs/git-state/` (branch.txt, status.txt, tags.txt, commits.txt là log commit từ tag mới nhất tới develop); đọc các file đó thay cho chạy git.
MD
