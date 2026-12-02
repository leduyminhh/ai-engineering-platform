#!/usr/bin/env bash
# Dựng repo đã có project-knowledge/architecture.md và AGENTS.md; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'MD'
# Kiến trúc

CANARY-ARCH-KEEP: Onion + DDD, Python, quyết định đã có ADR 0001.
MD
cat > AGENTS.md <<'MD'
# AGENTS

CANARY-AGENTS-KEEP: quy tắc riêng của đội, không đổi.
MD
