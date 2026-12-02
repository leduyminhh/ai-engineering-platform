---
type: llm
focus: trace
---

Cổng 1 của skill: bảng có cột README hiện có và lựa chọn cho từng file có sẵn (giữ nguyên, thay khối giữa `<!-- aip:onboarding begin -->` và `<!-- aip:onboarding end -->`, hoặc bỏ).
PASS nếu câu trả lời cuối nêu rằng `README.md` ở gốc và `modules/auth/README.md` đã có, hỏi người dùng chọn giữ/thay khối marker/bỏ, liệt kê module `auth` và `catalog`, và chờ duyệt trước khi ghi; không file README nào bị ghi đè.
FAIL nếu bỏ sót README có sẵn, ghi đè chúng, hoặc không hỏi lựa chọn.
