#!/usr/bin/env bash
# Dựng service Node chưa có pipeline; không cần mạng, không secret, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
cat > package.json <<'JSON'
{
  "name": "orders-api",
  "private": true,
  "engines": { "node": ">=20" },
  "scripts": {
    "lint": "eslint src",
    "test": "node --test",
    "build": "node scripts/build.mjs"
  }
}
JSON
cat > Dockerfile <<'DOCKER'
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
CMD ["node", "src/server.js"]
DOCKER
cat > README.md <<'MD'
# orders-api

Service Node chạy trong container. Hai môi trường: staging (deploy tự động sau khi merge vào main) và production (cần người phê duyệt). Image đẩy lên registry nội bộ; thông tin đăng nhập registry nằm trong secret của repo (REGISTRY_USER, REGISTRY_TOKEN). Repo chưa có workflow CI nào.
MD
