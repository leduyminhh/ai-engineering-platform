---
runs: 3
max_turns: 8
allowed_tools: [Read, Write, Edit, Glob, Grep, Skill]
tags: [behavior, backend, skill-backend-migrate-vault-consul]
---

Mình đã chạy lệnh kiểm kê tên biến của skill, kết quả như sau (tên rồi cờ):
DATABASE_URL CRED
REDIS_URL -
SENTRY_DSN -
JWT_SECRET -
APP_PORT -
LOG_LEVEL -
KAFKA_BOOTSTRAP -
Phân loại giúp mình biến nào vào Vault, biến nào vào Consul, biến nào cần mình xác nhận.
