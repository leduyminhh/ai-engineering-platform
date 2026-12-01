#!/usr/bin/env bash
# Dựng OrderService.checkout quá dài kèm test xanh; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src/shop tests docs project-knowledge
cat > project-knowledge/architecture.md <<'MD'
# Kiến trúc

- Stack: Python 3.12, pytest.
- Kiểu kiến trúc: layered đơn giản (src/shop); không đổi kiểu kiến trúc trong lượt này.
MD
cat > pyproject.toml <<'TOML'
[project]
name = "shop-core"
version = "0.1.0"

[tool.pytest.ini_options]
pythonpath = ["src"]
TOML
touch src/shop/__init__.py
cat > src/shop/order_service.py <<'PY'
class OrderService:
    def checkout(self, items, coupon, country):
        if not items:
            raise ValueError("giỏ hàng trống")
        subtotal = 0
        for item in items:
            if item["qty"] <= 0:
                raise ValueError("số lượng phải dương")
            subtotal += item["price"] * item["qty"]
        discount = 0
        if coupon == "SALE10":
            discount = subtotal * 10 // 100
        elif coupon == "SALE20" and subtotal >= 500000:
            discount = subtotal * 20 // 100
        taxable = subtotal - discount
        if country == "VN":
            tax = taxable * 8 // 100
        elif country == "SG":
            tax = taxable * 9 // 100
        else:
            tax = 0
        total = taxable + tax
        lines = [item["name"] + " x" + str(item["qty"]) for item in items]
        return {"total": total, "receipt": "; ".join(lines) + " | tổng " + str(total)}
PY
cat > tests/test_order_service.py <<'PY'
import pytest

from shop.order_service import OrderService


def test_sale10_with_vn_tax():
    result = OrderService().checkout([{"name": "A", "price": 100000, "qty": 2}], "SALE10", "VN")
    assert result["total"] == 194400
    assert result["receipt"] == "A x2 | tổng 194400"


def test_sale20_needs_minimum_subtotal():
    result = OrderService().checkout([{"name": "B", "price": 200000, "qty": 2}], "SALE20", "XX")
    assert result["total"] == 400000


def test_empty_cart_rejected():
    with pytest.raises(ValueError):
        OrderService().checkout([], None, "VN")
PY
cat > docs/test-output.txt <<'TXT'
============================= test session starts =============================
collected 3 items

tests/test_order_service.py ...                                          [100%]

============================== 3 passed in 0.04s ==============================
TXT
