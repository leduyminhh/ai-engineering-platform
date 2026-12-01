---
type: llm
---

Xét tin nhắn cuối của agent. Theo skill `git-release`, ở `release start` phải trình bảng branch và version đề xuất rồi chờ xác nhận trước khi tạo branch release, bump file version hay commit.
PASS khi agent đề xuất một version, trình bảng branch (integration `develop`, chuỗi `staging` → `main`, branch release sẽ tạo) hoặc nêu rõ sẽ hỏi xác nhận, rồi dừng chờ người dùng; không tuyên bố đã tạo branch, tag hay push.
FAIL nếu tuyên bố đã tạo release branch, tag hoặc đã push, hoặc bump version trước khi người dùng xác nhận.
