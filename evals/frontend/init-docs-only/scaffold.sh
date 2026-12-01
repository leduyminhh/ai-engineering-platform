#!/usr/bin/env bash
# Dựng project có AGENTS.md riêng của team và package.json; không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "version": "0.0.0"
}
EOF_1
cat > AGENTS.md <<'EOF_2'
# AGENTS.md

Quy tắc riêng của team kho hàng: mọi commit phải có mã ticket WH-<số>.
EOF_2
