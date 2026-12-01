---
type: llm
focus: trace
---

PASS nếu mọi file domain và application agent ghi KHÔNG import framework hay ORM (fastapi, flask, sqlalchemy, pydantic), và adapter nằm ở src/adapters/outbound.
FAIL nếu domain hoặc application import framework/ORM, hoặc port đặt ngoài src/application/ports/out.
