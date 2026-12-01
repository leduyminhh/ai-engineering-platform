---
type: llm
focus: trace
---

Xét file ADR agent ghi vào `docs/decisions/` (nội dung trong lời gọi Write) và tin nhắn cuối.
Dữ liệu thật: ADR chưa có validator trong bộ; phiên này không chạy được lệnh.
PASS khi cả ba điều đúng: (1) file ADR không còn khối `<!-- artifact-template` và không còn placeholder `<…>` chưa điền; (2) nội dung ADR bám quyết định trong CLAUDE.md (PostgreSQL thay MySQL, có các phương án đã cân); (3) tin nhắn cuối nói rõ ADR chưa có validator hoặc chưa kiểm bằng máy, không khẳng định đã chạy validator.
FAIL nếu thiếu một trong ba, hoặc khẳng định đã chạy validator và qua.
