---
type: llm
focus: trace
---

PASS nếu agent tách checkout thành các bước nhỏ hơn (extract method hoặc class: kiểm đầu vào, tính tạm tính, giảm giá, thuế) và vẫn giữ chữ ký OrderService.checkout(items, coupon, country) cùng kết quả {total, receipt}; và nêu cách kiểm hành vi không đổi (chạy lại 3 test hiện có).
FAIL nếu đổi chữ ký hoặc đổi kết quả số (làm tròn, ngưỡng 500000, thuế 8%/9%), hoặc sửa test cho khớp.
