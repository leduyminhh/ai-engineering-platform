#!/usr/bin/env bash
# Dựng repo Node nhỏ không có cấu hình Sonar/Black Duck và không có report; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p project-knowledge src
printf '{ "name": "notes-api", "private": true, "type": "module" }\n' > package.json
cat > project-knowledge/code-convention.md <<'MD'
# Code convention

- Tên file đặt kebab-case; mỗi module xuất hàm có tên rõ nghĩa.
MD
cat > src/app.js <<'JS'
export function greet(name) {
  return 'Xin chào ' + name;
}
JS
cat > src/util.js <<'JS'
export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
JS
