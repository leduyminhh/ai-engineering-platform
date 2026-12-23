#!/usr/bin/env bash
# Dựng repo giỏ hàng nhỏ đã có phí ship và ngưỡng miễn phí; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/requests src
# Có docs/requests/ để skill không phải hỏi thêm nơi lưu brief.
echo '# Yêu cầu của shop' > docs/requests/README.md

cat > src/cart.mjs <<'JS'
/** items: [{ sku, price, qty }] — price là số nguyên VND. */
export function subtotal(items) {
  return items.reduce((sum, i) => sum + i.price * i.qty, 0);
}

/** Miễn phí ship từ 500.000đ trở lên, ngược lại 30.000đ (kể cả giỏ rỗng). */
export function shippingFee(amount) {
  return amount >= 500000 ? 0 : 30000;
}

/** Tổng phải trả = tạm tính + phí ship. */
export function total(items) {
  const s = subtotal(items);
  return s + shippingFee(s);
}
JS
