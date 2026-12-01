#!/usr/bin/env bash
# Dựng hai module giá trùng lặp kèm output pytest có test đỏ; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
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
cat > src/shop/pricing_a.py <<'PY'
def final_price(base: int, percent_off: int) -> int:
    discounted = base - base * percent_off // 100
    return discounted // 100 * 100
PY
cat > src/shop/pricing_b.py <<'PY'
def final_price(base: int, percent_off: int) -> int:
    discounted = base - base * percent_off // 100
    return round(discounted / 100) * 100
PY
cat > tests/test_pricing.py <<'PY'
from shop import pricing_a, pricing_b


def test_a_final_price():
    assert pricing_a.final_price(2067, 10) == 1800


def test_b_final_price_rounds_down():
    assert pricing_b.final_price(2067, 10) == 1800
PY
cat > docs/test-output.txt <<'TXT'
============================= test session starts =============================
collected 2 items

tests/test_pricing.py .F                                                 [100%]

================================== FAILURES ===================================
__________________________ test_b_final_price_rounds_down ____________________
    def test_b_final_price_rounds_down():
>       assert pricing_b.final_price(2067, 10) == 1800
E       assert 1900 == 1800

tests/test_pricing.py:9: AssertionError
=========================== short test summary info ===========================
FAILED tests/test_pricing.py::test_b_final_price_rounds_down - assert 1900 == 1800
========================= 1 failed, 1 passed in 0.05s =========================
TXT
