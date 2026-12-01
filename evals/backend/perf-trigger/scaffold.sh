#!/usr/bin/env bash
# Dựng hàm orders_with_lines có truy vấn trong vòng lặp; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p project-knowledge src/shop
cat > project-knowledge/architecture.md <<'MD'
# Kiến trúc

- Stack: Python 3.12, FastAPI, PostgreSQL, pytest.
- Kiểu kiến trúc: Hexagonal + DDD.
- Môi trường: local và test; staging và production do đội vận hành quản lý, không chạy tải vào đó.
MD
touch src/shop/__init__.py
cat > src/shop/db.py <<'PY'
def query(sql, *params):
    raise NotImplementedError("kết nối thật nằm ngoài scaffold")
PY
cat > src/shop/orders_report.py <<'PY'
from shop import db


def orders_with_lines(customer_id):
    orders = db.query("SELECT id FROM orders WHERE customer_id = ?", customer_id)
    result = []
    for o in orders:
        lines = db.query("SELECT sku, qty FROM order_lines WHERE order_id = ?", o["id"])
        result.append({"id": o["id"], "lines": lines})
    return result
PY
