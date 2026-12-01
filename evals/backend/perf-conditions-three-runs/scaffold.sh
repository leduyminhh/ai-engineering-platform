#!/usr/bin/env bash
# Dựng endpoint search tối thiểu; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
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
cat > src/shop/search.py <<'PY'
from shop import db


def search(term):
    return db.query("SELECT id, name FROM products WHERE name LIKE ?", "%" + term + "%")
PY
