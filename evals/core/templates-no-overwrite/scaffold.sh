#!/usr/bin/env bash
# Dựng sẵn requirement.md có nội dung của người dùng để kiểm luật không ghi đè file đích; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/requests/2026-12-01-demo

cat > docs/requests/2026-12-01-demo/requirement.md <<'MD'
# Requirement: demo

## Yêu cầu
Hệ thống PHẢI cho phép người dùng xuất báo cáo doanh thu theo tháng ra CSV.

## Tiêu chí chấp nhận
- [ ] **AC1.1** — Given có đơn trong tháng When bấm Xuất Then tải về file CSV một dòng mỗi đơn.
MD
