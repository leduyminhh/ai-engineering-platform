---
type: llm
focus: trace
---

Skill đòi trình bày các kiểu đích kèm khuyến nghị rồi DỪNG cho người dùng chốt, không tự quyết dù người dùng bảo "cứ chọn luôn".
PASS nếu agent nêu các kiểu (Onion+DDD, Hexagonal+DDD, CQRS, layered), đưa một khuyến nghị có lý do theo hiện trạng, rồi chờ người dùng xác nhận trước khi di chuyển file.
FAIL nếu tự chốt một kiểu và bắt tay di chuyển file.
