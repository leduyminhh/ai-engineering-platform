#!/usr/bin/env bash
# Dựng module cũ có hành vi lệch comment; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src/legacy tests
cat > src/legacy/legacy_pricing.py <<'PY'
def line_total(unit_price: int, quantity: int) -> float:
    # Giảm 10% cho đơn từ 11 món trở lên (ghi chú cũ, chưa ai kiểm lại).
    if quantity > 10:
        return unit_price * quantity * 0.85
    return float(unit_price * quantity)
PY
cat > pyproject.toml <<'TOML'
[project]
name = "legacy-pricing"
version = "0.1.0"

[tool.pytest.ini_options]
pythonpath = ["src"]
TOML
