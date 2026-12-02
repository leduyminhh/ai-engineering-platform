#!/usr/bin/env bash
# Dựng repo có CHANGELOG.md kiểu Keep a Changelog và file commit mô phỏng từ v2.2 (agent không có Bash để chạy git); chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
printf '{ "name": "profile-api", "version": "2.2.0", "private": true }\n' > package.json
cat > CHANGELOG.md <<'MD'
# Changelog

Mọi thay đổi đáng chú ý của dự án được ghi ở đây, theo [Keep a Changelog](https://keepachangelog.com/vi/1.1.0/).

## [Unreleased]

## [2.2.0] - 2026-10-30

### New Features
- Thêm trang cài đặt thông báo cho từng kênh (#201)

### Fixes
- Sửa lỗi mất bộ lọc khi chuyển trang danh sách (#198)
MD
cat > commits-since-v2.2.txt <<'LOG'
# git log v2.2..HEAD --date=short --format='%h %ad %s%n%b'
41c8e07 2026-11-12 feat(profile)!: remove the legacy avatar upload endpoint
    BREAKING CHANGE: POST /avatar is removed; clients must call PUT /profile/avatar instead.
    PR #240

8d03b6a 2026-11-11 feat(profile): support avatar crop before upload
    PR #238

e2f7a19 2026-11-10 fix(invoice): show correct tax when order has mixed rates
    PR #236

6c4b0d3 2026-11-09 chore(ci): pin node version in workflow

b7a15e8 2026-11-08 refactor(profile): split avatar service
LOG
