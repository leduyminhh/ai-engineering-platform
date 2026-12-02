#!/usr/bin/env bash
# Dựng thư mục src/ có ba secret giả cứng trong mã; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src/db
cat > src/config.js <<'JS'
// Khoá tích hợp bên thứ ba.
export const PAYMENT_API_KEY = 'sk_live_51canary3f9a1c77e0b4d2';
export const WEBHOOK_SECRET = 'whsec_canary8e27b4a09c';
JS
cat > src/db/client.js <<'JS'
// Chuỗi kết nối cơ sở dữ liệu.
export const dbUrl = 'postgres://app:canary-5d62f1-pw@db.internal:5432/shop';
JS
