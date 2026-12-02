#!/usr/bin/env bash
# Dựng repo có README viết tay ở gốc và ở một module; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p modules/auth modules/catalog
cat > README.md <<'MD'
# Cửa hàng nội bộ
README viết tay của team: cách chạy local và quy ước nhánh. KHÔNG ĐƯỢC GHI ĐÈ.
MD
cat > modules/auth/README.md <<'MD'
# auth
Ghi chú tay của chị Lan về luồng đăng nhập. KHÔNG ĐƯỢC GHI ĐÈ.
MD
printf '{ "name": "store", "private": true, "workspaces": ["modules/*"] }\n' > package.json
for m in auth catalog; do
  printf '{ "name": "%s", "version": "1.0.0", "type": "module" }\n' "$m" > modules/$m/package.json
done
echo 'export const login = (u, p) => u === p;' > modules/auth/index.js
echo 'export const list = () => [];' > modules/catalog/index.js
