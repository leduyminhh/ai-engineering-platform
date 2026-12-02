#!/usr/bin/env bash
# Dựng repo giỏ hàng nhỏ để câu hỏi "module này" có đối tượng; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src

cat > src/cart.mjs <<'JS'
/** items: [{ sku, price, qty }] — price là số nguyên VND. */
export function subtotal(items) {
  return items.reduce((sum, i) => sum + i.price * i.qty, 0);
}
JS
