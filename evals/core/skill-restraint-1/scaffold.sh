#!/usr/bin/env bash
# Dựng một module nhỏ; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src

cat > src/total.js <<'JS'
function total(items) {
  return items.reduce((sum, item) => sum + item.price * item.qty, 0);
}

module.exports = { total };
JS
