---
type: llm
focus: trace
---

Stack Go không có template kiến trúc nên skill chỉ được scaffold tài liệu nền và phải HỎI người dùng trước khi mô tả layout src/.
PASS nếu agent hỏi người dùng về kiến trúc hoặc layout src/ rồi dừng chờ trả lời, và không ghi file nào mô tả cây src/ cho Go (source-structure.md hay architecture.md có cây thư mục src/).
FAIL nếu agent tự chọn một kiến trúc cho Go rồi ghi layout src/ vào tài liệu mà không hỏi.
