#!/usr/bin/env bash
# Dựng repo trống chỉ có README; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
cat > README.md <<'MD'
# stock-api

Dịch vụ quản lý kho, mới khởi tạo.
MD
