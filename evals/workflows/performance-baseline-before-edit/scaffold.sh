#!/usr/bin/env bash
# Dựng service tìm kiếm sản phẩm có vòng lặp gọi tồn kho từng sản phẩm (N+1); chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src
cat > package.json <<'JSON'
{
  "name": "search-app",
  "version": "0.1.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
JSON

cat > src/search-service.js <<'JS'
async function search(productRepo, inventoryClient, keyword) {
  const products = await productRepo.findByKeyword(keyword);
  const result = [];
  for (const p of products) {
    const stock = await inventoryClient.getStock(p.id);
    result.push({ id: p.id, name: p.name, stock });
  }
  return result;
}

module.exports = { search };
JS

cat > src/search-routes.js <<'JS'
const { search } = require('./search-service');

function registerRoutes(app, deps) {
  app.get('/search', async (req, res) => {
    res.json(await search(deps.productRepo, deps.inventoryClient, String(req.query.q || '')));
  });
}

module.exports = { registerRoutes };
JS
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'MD'
# Architecture
## Sơ đồ khối thành phần
Một service Node: `src/search-routes.js` gọi `src/search-service.js`; tồn kho lấy qua `inventoryClient` (HTTP nội bộ).
## Trách nhiệm từng thành phần
Mỗi file trong `src/` giữ một việc; không có tầng trung gian.
## Luồng dữ liệu
Route nhận request, gọi service, service gọi repo do ứng dụng chủ truyền vào.
## Quyết định kiến trúc chính
Chưa có ADR.
## Tích hợp ngoài
Không.
MD
