#!/usr/bin/env bash
# Dựng project mới gần như trống (chỉ package.json); không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "version": "0.0.0"
}
EOF_1
