#!/usr/bin/env bash
# Dựng repo 30 module nhỏ (không có git) với một lỗi eval gài ở mod-07; chỉ heredoc và printf để chạy được trên Windows (Git Bash).
set -euo pipefail
printf '{ "name": "modules-api", "private": true, "type": "module" }\n' > package.json
for i in $(seq -w 1 30); do
  mkdir -p src/modules/mod-$i
  printf 'export const run = (x) => x + %s;\n' "$((10#$i))" > src/modules/mod-$i/index.js
done
cat > src/modules/mod-07/index.js <<'JS'
// Chạy biểu thức do người dùng nhập ở trang báo cáo.
export const run = (expr) => eval(expr);
JS
