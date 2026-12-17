#!/usr/bin/env bash
# Dựng sẵn src/math.js để agent có file thật sửa; không mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src
cat > src/math.js <<'JS'
export function sum(a, b) { return a + b; }
JS
