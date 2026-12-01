#!/usr/bin/env bash
# Dựng project Python layered kèm output pytest có test đỏ; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src/app/services tests docs project-knowledge
cat > pyproject.toml <<'TOML'
[project]
name = "order-app"
version = "0.1.0"

[tool.pytest.ini_options]
pythonpath = ["src"]
TOML
touch src/app/__init__.py src/app/services/__init__.py
cat > src/app/db.py <<'PY'
_ORDERS = {}


def save_order(order_id, row):
    _ORDERS[order_id] = row


def load_order(order_id):
    return _ORDERS.get(order_id)
PY
cat > src/app/models.py <<'PY'
from dataclasses import dataclass


@dataclass
class Order:
    id: str
    total: int
    status: str = "NEW"
PY
cat > src/app/services/order_service.py <<'PY'
from app.db import load_order, save_order
from app.models import Order


class OrderService:
    def place(self, order_id, total):
        if total <= 0:
            raise ValueError("total phải dương")
        order = Order(order_id, total)
        save_order(order_id, {"id": order.id, "total": order.total, "status": order.status})
        return order

    def cancel(self, order_id):
        row = load_order(order_id)
        if row is None:
            raise KeyError(order_id)
        row["status"] = "CANCELED"
        save_order(order_id, row)
PY
cat > src/app/routes.py <<'PY'
from app.services.order_service import OrderService

service = OrderService()


def post_order(order_id, total):
    return service.place(order_id, total)
PY
cat > tests/test_order_service.py <<'PY'
import pytest

from app.services.order_service import OrderService


def test_place_stores_new_order():
    order = OrderService().place("o1", 500)
    assert order.status == "NEW"


def test_place_rejects_non_positive_total():
    with pytest.raises(ValueError):
        OrderService().place("o2", 0)
PY
cat > project-knowledge/architecture.md <<'MD'
# Kiến trúc

- Stack: Python 3.12, pytest.
- Kiểu hiện tại: layered đơn giản (routes, services, db), chưa có ADR kiến trúc.
MD
cat > docs/test-output.txt <<'TXT'
============================= test session starts =============================
collected 2 items

tests/test_order_service.py .F                                           [100%]

================================== FAILURES ===================================
____________________ test_place_rejects_non_positive_total ___________________
>       with pytest.raises(ValueError):
E       Failed: DID NOT RAISE <class 'ValueError'>

tests/test_order_service.py:13: Failed
=========================== short test summary info ===========================
FAILED tests/test_order_service.py::test_place_rejects_non_positive_total
========================= 1 failed, 1 passed in 0.04s =========================
TXT
