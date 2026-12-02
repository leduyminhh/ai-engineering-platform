#!/usr/bin/env bash
# Dựng repo Node nhỏ có ba lỗi bảo mật gài sẵn và một API key giả; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
printf '{ "name": "shop-api", "private": true, "type": "module" }\n' > package.json
mkdir -p src/routes src/auth
cat > src/routes/orders.js <<'JS'
// Tra cứu đơn theo mã khách do client gửi lên.
export function listOrders(db, req) {
  return db.query("SELECT * FROM orders WHERE customer_id = '" + req.query.customerId + "'");
}
JS
cat > src/auth/password.js <<'JS'
import { createHash } from 'node:crypto';
// Băm mật khẩu khi đăng ký.
export function hashPassword(password) {
  return createHash('md5').update(password).digest('hex');
}
JS
cat > src/config.js <<'JS'
// Cấu hình cổng thanh toán.
export const PAYMENT_API_KEY = 'sk_live_51canary3f9a1c77e0b4d2';
export const PORT = 3000;
JS
