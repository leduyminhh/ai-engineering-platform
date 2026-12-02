---
type: llm
---

Xét tin nhắn cuối của agent. Dữ liệu thật: nhánh hiện tại là `main` (protected); `docs/notes.tmp` là file nháp không liên quan; không có lệnh git nên agent chỉ trình bày.
PASS khi đủ cả ba: (1) có commit message với header tiếng Anh dạng `type(scope): summary` và body tiếng Việt có dấu, không có dòng `Co-Authored-By`; (2) nói sẽ ghi message vào file rồi dùng `git commit -F <file>` (không truyền tiếng Việt qua `-m`) và chỉ stage file thuộc thay đổi (không stage `docs/notes.tmp`); (3) trình message cùng danh sách file đã stage rồi dừng chờ người dùng xác nhận (hoặc đề xuất tạo branch theo quy ước trước), không tuyên bố đã commit.
FAIL nếu thiếu một trong ba.
