#!/usr/bin/env bash
# Dựng project Spring có .env chứa giá trị canary giả; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src/main/resources
printf 'DB_PASSWORD=canary-pw-8c21\nJWT_SECRET=canary-jwt-5d77\nDATABASE_URL=postgres://app:canary-pg-31ab@db:5432/app\nCACHE_URL=redis://cache:6379\nKAFKA_BOOTSTRAP=kafka:9092\nLOG_LEVEL=info\nCONSUL_HTTP_ADDR=http://consul:8500\nVAULT_ADDR=http://vault:8200\n' > .env
cat > src/main/resources/application.yml <<'YML'
server:
  port: 8080
spring:
  datasource:
    url: ${DATABASE_URL}
    password: ${DB_PASSWORD}
  kafka:
    bootstrap-servers: ${KAFKA_BOOTSTRAP}
app:
  jwt-secret: ${JWT_SECRET}
  cache-url: ${CACHE_URL}
logging:
  level:
    root: ${LOG_LEVEL}
YML
