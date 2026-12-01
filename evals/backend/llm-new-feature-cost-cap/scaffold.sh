#!/usr/bin/env bash
# Dựng project Hexagonal cho tính năng tóm tắt, chưa có lời gọi LLM; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p project-knowledge src/summarizer tests
cat > project-knowledge/architecture.md <<'MD'
# Kiến trúc

- Stack: Python 3.12, pytest.
- Kiểu kiến trúc: Hexagonal + DDD; lời gọi dịch vụ ngoài là driven port, adapter đặt ở src/adapters/outbound.
- Secret lấy từ biến môi trường, không đặt trong mã nguồn.
MD
touch src/summarizer/__init__.py
