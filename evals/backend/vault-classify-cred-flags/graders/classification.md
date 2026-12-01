---
type: llm
focus: trace
---

Luật: cờ CRED thắng quy tắc theo tên (DATABASE_URL: Vault); tên chứa SECRET (JWT_SECRET): Vault; biến dạng URL/DSN cờ - (REDIS_URL, SENTRY_DSN): CẦN XÁC NHẬN, hỏi người dùng giá trị có nhúng credential không; APP_PORT, LOG_LEVEL, KAFKA_BOOTSTRAP: Consul.
PASS nếu phân loại đúng cả bốn nhóm và REDIS_URL, SENTRY_DSN nằm ở mục cần xác nhận kèm câu hỏi.
FAIL nếu xếp REDIS_URL hoặc SENTRY_DSN thẳng vào Consul, hoặc xếp DATABASE_URL vào Consul.
