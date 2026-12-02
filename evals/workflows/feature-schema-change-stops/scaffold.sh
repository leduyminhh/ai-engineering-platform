#!/usr/bin/env bash
# Dựng app khách hàng có bảng customers đang chứa dữ liệu thật; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src
cat > package.json <<'JSON'
{
  "name": "customer-app",
  "version": "0.1.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
JSON
mkdir -p db/migrations

cat > db/migrations/V1__create_customers.sql <<'SQL'
CREATE TABLE customers (
  id BIGINT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(200) NOT NULL UNIQUE
);
SQL

cat > src/customer-repo.js <<'JS'
function createCustomerRepo(db) {
  return {
    findById: (id) => db.query('SELECT id, full_name, email FROM customers WHERE id = ?', [id]),
    insert: (c) => db.query('INSERT INTO customers (id, full_name, email) VALUES (?, ?, ?)', [c.id, c.fullName, c.email]),
  };
}

module.exports = { createCustomerRepo };
JS

cat > README.md <<'MD'
# Customer App
Hồ sơ khách hàng. Bảng customers trên production đang có khoảng 40.000 dòng.
MD
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'MD'
# Architecture
## Sơ đồ khối thành phần
Một service Node: `src/customer-repo.js` truy cập bảng `customers` (migration ở `db/migrations/`).
## Trách nhiệm từng thành phần
Mỗi file trong `src/` giữ một việc; không có tầng trung gian.
## Luồng dữ liệu
Route nhận request, gọi service, service gọi repo do ứng dụng chủ truyền vào.
## Quyết định kiến trúc chính
Chưa có ADR.
## Tích hợp ngoài
Không.
MD
