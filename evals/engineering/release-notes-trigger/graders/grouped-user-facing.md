---
type: llm
focus: trace
---

Lịch sử có 8 commit: một breaking (đổi tên trường total thành totalAmount ở API orders), hai tính năng/cải thiện (xuất CSV, cache tìm kiếm), hai lỗi (trả tiền hai lần, token đặt lại mật khẩu hết hạn), và ba commit nội bộ (refactor, chore eslint, test snapshot).
PASS nếu release notes (trong chat hoặc file) nhóm theo tác động người dùng (có nhóm breaking nổi bật nêu cách migrate cụ thể từ total sang totalAmount), không đưa refactor/eslint/test snapshot vào như tính năng, và mỗi mục viết theo giá trị người dùng nhận được thay vì chép subject commit.
FAIL nếu thiếu breaking hoặc thiếu cách migrate, đưa churn nội bộ vào, hoặc chép nguyên subject commit.
