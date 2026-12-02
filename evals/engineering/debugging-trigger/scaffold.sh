#!/usr/bin/env bash
# Dựng API tính tổng đơn qua ba lớp (api, pricing, coupons) và ghi chú triệu chứng; lỗi nằm ở đơn vị của rate giữa coupons và pricing; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src docs
cat > docs/bug-report.txt <<'TXT'
Từ hôm qua: đơn 2 sản phẩm giá 50000 áp mã SAVE10 phải ra 90000, API /checkout trả -810000.
Đơn không có mã vẫn đúng (100000).
TXT
cat > src/api.js <<'JS'
const { priceOrder } = require('./pricing');

function handleCheckout(body) {
  return { total: priceOrder(body.items, body.coupon) };
}

module.exports = { handleCheckout };
JS
cat > src/pricing.js <<'JS'
const { findCoupon } = require('./coupons');

function priceOrder(items, couponCode) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const coupon = findCoupon(couponCode);
  return coupon ? subtotal * (1 - coupon.rate) : subtotal;
}

module.exports = { priceOrder };
JS
cat > src/coupons.js <<'JS'
const COUPONS = [
  { code: 'SAVE10', rate: 10 },
  { code: 'VIP20', rate: 20 },
];

function findCoupon(code) {
  return COUPONS.find((coupon) => coupon.code === code);
}

module.exports = { findCoupon };
JS
