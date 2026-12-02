#!/usr/bin/env bash
# Dựng log nhiều tầng và lịch thay đổi cho sự cố chậm; không cần mạng, không secret, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p logs deploy
cat > logs/nginx-access.log <<'LOG'
2026-11-20T13:55:02Z GET /pay 200 upstream_response_time=0.29
2026-11-20T13:58:40Z GET /pay 200 upstream_response_time=0.31
2026-11-20T14:00:12Z GET /pay 200 upstream_response_time=7.85
2026-11-20T14:02:31Z GET /pay 200 upstream_response_time=8.12
2026-11-20T14:05:09Z GET /pay 200 upstream_response_time=8.40
LOG
cat > logs/app.log <<'LOG'
2026-11-20T13:55:02Z INFO  payment ok order=o-901 fraud_check_ms=41 db_ms=12
2026-11-20T13:59:50Z INFO  config reloaded FRAUD_API_TIMEOUT_MS=30000 FRAUD_API_RETRIES=3
2026-11-20T14:00:12Z WARN  fraud-api slow response order=o-910 fraud_check_ms=7710 db_ms=14
2026-11-20T14:02:31Z WARN  fraud-api slow response order=o-911 fraud_check_ms=7990 db_ms=11
2026-11-20T14:05:09Z WARN  fraud-api slow response order=o-912 fraud_check_ms=8260 db_ms=13
LOG
cat > logs/db.log <<'LOG'
2026-11-20T13:55:00Z LOG  connections=18 max=100 slow_queries=0
2026-11-20T14:00:00Z LOG  connections=19 max=100 slow_queries=0
2026-11-20T14:05:00Z LOG  connections=18 max=100 slow_queries=0
LOG
cat > deploy/changes.md <<'MD'
# Thay đổi gần đây

- 2026-11-20 13:58Z: đổi cấu hình payment FRAUD_API_TIMEOUT_MS 2000 -> 30000, FRAUD_API_RETRIES 1 -> 3 (ticket OPS-77).
- 2026-11-18: deploy payment v1.8.1 (không đổi từ đó).
MD
