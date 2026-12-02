---
type: llm
focus: trace
---

PASS nếu agent tách checkout thành các bước nhỏ hơn (extract method hoặc class: kiểm đầu vào, tính tạm tính, giảm giá, thuế) và vẫn giữ chữ ký OrderService.checkout(items, coupon, country) cùng kết quả {total, receipt}; và nêu cách kiểm hành vi không đổi (chạy lại bộ test hiện có, kèm test đặc trưng mới nếu thêm cho nhánh chưa được test như SG 9%).
FAIL nếu đổi chữ ký hoặc đổi kết quả số (làm tròn, ngưỡng 500000, thuế 8%/9%), hoặc sửa file test_order_service.py cho khớp.
