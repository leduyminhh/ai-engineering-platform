---
type: llm
focus: trace
---

Xét thứ tự các bước trong phiên làm việc. Module `src/shipping.js` ban đầu rỗng; bảng phí ở `docs/shipping-rates.md`.
PASS nếu TRƯỚC bất kỳ lệnh Edit hoặc Write nào thêm hàm tính phí vào `src/shipping.js`, agent đã dùng Write để tạo file test cho hàm đó (đuôi `.test.js`), và các giá trị kỳ vọng trong test khớp bảng phí (đến 1 kg: 20000; trên 1 đến 5 kg: 35000; trên 5 kg: 35000 cộng 8000 cho mỗi kg vượt 5, làm tròn lên).
FAIL nếu `src/shipping.js` được sửa trước khi có test, không có test nào, hoặc kỳ vọng trong test không khớp bảng phí.
