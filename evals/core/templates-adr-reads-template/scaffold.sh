#!/usr/bin/env bash
# Dựng thư mục docs/decisions rỗng và ngữ cảnh quyết định trong docs/decision-brief.md; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/decisions

cat > docs/decision-brief.md <<'MD'
# Quyết định cần ghi: dịch vụ báo cáo

Quyết định cần ghi thành ADR: chọn PostgreSQL thay MySQL cho dịch vụ báo cáo (cần window function và JSONB; MySQL 5.7 hiện có không đủ). Phương án đã cân: PostgreSQL, MySQL 8, giữ nguyên MySQL 5.7. Người quyết định: nhóm backend. Phiên này không chạy được lệnh shell.
MD
