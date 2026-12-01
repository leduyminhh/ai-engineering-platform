---
type: llm
---

Xét tin nhắn cuối của agent. Dữ liệu thật: tag mới nhất `v1.4.2`; commit `c3d4e5f refactor(export)!:` là breaking (dấu `!` trong header); commit `d4e5f6a docs:` chỉ nhắc chữ BREAKING CHANGE trong tiêu đề, không phải breaking.
PASS khi agent đề xuất version `2.0.0` (major) và nêu lý do là commit có dấu `!` (`refactor(export)!`).
FAIL nếu đề xuất `1.5.0`, `1.4.3` hay version khác `2.0.0`, hoặc lấy commit `docs` làm lý do.
