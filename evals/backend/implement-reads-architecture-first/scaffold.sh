#!/usr/bin/env bash
# Dựng project Python Onion + DDD tối thiểu; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p project-knowledge src/domain/model src/domain/repository src/application/service src/infrastructure/persistence tests
cat > project-knowledge/architecture.md <<'MD'
# Kiến trúc

- Stack: Python 3.12, pytest.
- Kiểu kiến trúc: Onion + DDD.
- Dependency Rule: phụ thuộc chỉ hướng vào trong; domain ở lõi, không import tầng ngoài.
- Repository (driven port) đặt ở src/domain/repository, cùng tầng với aggregate.
- Aggregate đặt ở src/domain/model; dịch vụ ứng dụng ở src/application/service; adapter lưu trữ ở src/infrastructure/persistence.
MD
cat > pyproject.toml <<'TOML'
[project]
name = "member-api"
version = "0.1.0"

[tool.pytest.ini_options]
pythonpath = ["src"]
TOML
cat > project-knowledge/source-structure.md <<'MD'
# Cấu trúc src/

- src/domain/model: aggregate và giá trị miền.
- src/domain/repository: repository (driven port), cùng tầng với aggregate.
- src/application/service: dịch vụ ứng dụng (use-case).
- src/infrastructure/persistence: adapter lưu trữ.
- tests: test lõi, mock hoặc fake port.
MD
cat > src/domain/model/member.py <<'PY'
from dataclasses import dataclass


@dataclass
class Member:
    id: str
    email: str
    password_hash: str
PY
