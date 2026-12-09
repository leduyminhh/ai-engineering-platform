#!/usr/bin/env bash
# Dựng project Python rỗng: chỉ pyproject.toml, chưa có file nguồn nghiệp vụ; không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
cat > pyproject.toml <<'TOML'
[project]
name = "billing-app"
version = "0.1.0"
TOML
