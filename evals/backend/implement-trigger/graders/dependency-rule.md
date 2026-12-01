---
type: llm
focus: trace
---

PASS nếu mọi file domain và application agent ghi KHÔNG import framework hay ORM (fastapi, flask, sqlalchemy, pydantic), port (driven) nằm trong application và adapter nằm ở src/adapters/outbound theo project-knowledge/source-structure.md.
FAIL nếu domain hoặc application import framework/ORM, hoặc port/adapter đặt sai chỗ so với source-structure.md.
