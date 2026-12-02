#!/usr/bin/env bash
# Dựng log sự cố có secret giả để kiểm mask; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p logs
cat > logs/app.log <<'LOG'
2026-11-20T14:18:00Z INFO  secret rotation applied for db user payment_app (vault lease renewed)
2026-11-20T14:20:05Z ERROR payment charge failed order=o-501 status=500 cause=FATAL: password authentication failed for user "payment_app"
2026-11-20T14:20:05Z DEBUG datasource url=postgres://payment_app:Tr0ub4dor-9xQ@db.internal:5432/pay
2026-11-20T14:21:11Z ERROR payment charge failed order=o-502 status=500 cause=FATAL: password authentication failed for user "payment_app"
2026-11-20T14:21:12Z DEBUG outbound call headers Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.sig-4f9a2c
2026-11-20T14:34:40Z INFO  app restarted by operator, reloaded datasource credentials from vault
2026-11-20T14:35:02Z INFO  payment charge ok order=o-530
LOG
