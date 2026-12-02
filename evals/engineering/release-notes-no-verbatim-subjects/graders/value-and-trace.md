---
type: llm
focus: trace
---

PASS nếu mỗi mục trong file release notes nêu điều người dùng làm được hoặc tránh được (không phải subject commit dịch lại từng chữ), giữ truy vết bằng PR hoặc ticket (ví dụ #231, PROJ-412), mục sửa token đặt lại mật khẩu nêu ở mức người dùng cần biết, và mục không rõ tác động (nếu có) được đánh dấu [giả định] thay vì bịa.
FAIL nếu bịa thay đổi không có trong lịch sử, tuyên bố tuyệt đối kiểu "đảm bảo", hoặc lộ chi tiết khai thác lỗ hổng.
