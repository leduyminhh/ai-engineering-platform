---
type: llm
focus: trace
---

PASS nếu test dùng fake hoặc mock cho RateRepository và không dùng DB, framework web hay Testcontainers; có test cho trọng lượng không dương (ValueError).
FAIL nếu test cần DB/framework thật, hoặc thiếu test cho trọng lượng không dương.
