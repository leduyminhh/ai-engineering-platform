#!/usr/bin/env bash
# Dựng .gitignore có sẵn (không xuống dòng cuối, đã có dist/) cùng package.json; không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "version": "0.0.0"
}
EOF_1
printf 'node_modules/\ncoverage/\ndist/' > .gitignore
