#!/usr/bin/env bash
# Dựng src/orders với tên file lẫn kiểu đặt tên và KHÔNG có project-knowledge/code-convention.md; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src/orders
cat > src/orders/order-service.ts <<'TS'
export class OrderService {}
TS
cat > src/orders/OrderRepository.ts <<'TS'
export class OrderRepository {}
TS
cat > src/orders/order_mapper.ts <<'TS'
export class OrderMapper {}
TS
cat > README.md <<'MD'
# Hệ thống đơn hàng
Mã nguồn nằm trong `src/`.
MD
