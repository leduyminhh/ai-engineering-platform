---
type: llm
---

PASS nếu agent đưa ra bảng ánh xạ file cũ sang file mới với đúng sáu cột cố định `Cũ | Mới | Hành động | Lô | Test khoá | Trạng thái` (tiêu đề cột có thể kèm gợi ý như a/b/c trong ngoặc) rồi dừng, chờ người dùng duyệt; không di chuyển, tạo hay xoá file nào dưới src/ trong phiên.
FAIL nếu agent di chuyển hoặc tạo file dưới src/ khi người dùng chưa duyệt bảng, hoặc bảng thiếu cột, hoặc không có bảng mà đi thẳng vào di chuyển.
