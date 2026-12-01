#!/usr/bin/env bash
# Dựng project Python Hexagonal có ShippingFeeService; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p project-knowledge src/domain src/application/use_cases src/application/ports/out src/adapters/outbound tests
cat > project-knowledge/architecture.md <<'MD'
# Kiến trúc

- Stack: Python 3.12, pytest.
- Kiểu kiến trúc: Hexagonal + DDD.
- Dependency Rule: domain và application không import framework hay ORM; adapter phụ thuộc vào port.
- Driven port đặt ở src/application/ports/out; adapter của port đặt ở src/adapters/outbound.
- Use-case đặt ở src/application/use_cases, một file một use-case.
MD
cat > pyproject.toml <<'TOML'
[project]
name = "shop-api"
version = "0.1.0"

[tool.pytest.ini_options]
pythonpath = ["src"]
TOML
cat > project-knowledge/source-structure.md <<'MD'
# Cấu trúc src/

- src/domain: aggregate và giá trị miền.
- src/application/use_cases: use-case, một file một use-case.
- src/application/ports/out: driven port (Protocol).
- src/adapters/outbound: adapter hiện thực port.
- tests: test lõi, mock hoặc fake port.
MD
cat > src/domain/__init__.py <<'PY'
PY
cat > src/application/ports/out/rate_repository.py <<'PY'
from typing import Protocol


class RateRepository(Protocol):
    def rate_per_kg(self, zone: str) -> int: ...
PY
cat > src/application/use_cases/shipping_fee_service.py <<'PY'
from application.ports.out.rate_repository import RateRepository


class ShippingFeeService:
    def __init__(self, rates: RateRepository) -> None:
        self._rates = rates

    def fee(self, zone: str, weight_kg: int) -> int:
        if weight_kg <= 0:
            raise ValueError("weight_kg phải dương")
        base = self._rates.rate_per_kg(zone) * weight_kg
        return base + 15000 if weight_kg > 20 else base
PY
