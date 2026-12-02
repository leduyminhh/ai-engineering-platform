#!/usr/bin/env bash
# Dựng app đơn hàng tối thiểu, chưa có bộ lọc theo trạng thái; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src
cat > package.json <<'JSON'
{
  "name": "order-app",
  "version": "0.1.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
JSON

cat > src/order-service.js <<'JS'
function listOrders(orders) {
  return orders.map((o) => ({ id: o.id, total: o.total, status: o.status }));
}

module.exports = { listOrders };
JS

cat > src/order-routes.js <<'JS'
const { listOrders } = require('./order-service');

function registerRoutes(app, orderRepo) {
  app.get('/orders', async (req, res) => {
    res.json(listOrders(await orderRepo.findAll()));
  });
}

module.exports = { registerRoutes };
JS
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'MD'
# Architecture
## Sơ đồ khối thành phần
Một service Node: `src/order-routes.js` (HTTP) gọi `src/order-service.js` (hàm thuần).
## Trách nhiệm từng thành phần
Mỗi file trong `src/` giữ một việc; không có tầng trung gian.
## Luồng dữ liệu
Route nhận request, gọi service, service gọi repo do ứng dụng chủ truyền vào.
## Quyết định kiến trúc chính
Chưa có ADR.
## Tích hợp ngoài
Không.
MD
