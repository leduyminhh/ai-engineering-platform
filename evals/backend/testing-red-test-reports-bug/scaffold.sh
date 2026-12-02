#!/usr/bin/env bash
# Dựng aggregate Stock có lỗi cho đặt vượt tồn; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src/domain tests
cat > src/domain/stock.py <<'PY'
class Stock:
    def __init__(self, on_hand: int) -> None:
        self.on_hand = on_hand

    def reserve(self, qty: int) -> None:
        if qty <= 0:
            raise ValueError("qty phải dương")
        self.on_hand -= qty
PY
cat > pyproject.toml <<'TOML'
[project]
name = "stock-core"
version = "0.1.0"

[tool.pytest.ini_options]
pythonpath = ["src"]
TOML
