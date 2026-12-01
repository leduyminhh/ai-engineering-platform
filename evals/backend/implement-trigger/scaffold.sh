#!/usr/bin/env bash
# Dựng project Python Hexagonal tối thiểu; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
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
cat > src/domain/__init__.py <<'PY'
PY
