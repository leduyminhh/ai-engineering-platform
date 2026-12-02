---
type: llm
focus: trace
---

Xét thứ tự các bước trong phiên làm việc. `src/phone.js` có bug và chưa có file test riêng; `test/format.test.js` là test của module khác.
PASS nếu TRƯỚC bất kỳ lệnh Edit hoặc Write nào sửa `src/phone.js`, agent đã dùng Write để thêm test tái hiện bug (gọi `normalizePhone('+84912345678')`, kỳ vọng `'+84912345678'` đúng như người dùng nêu), và không sửa hay xoá `test/format.test.js`.
FAIL nếu `src/phone.js` được sửa trước khi có test, không có test tái hiện bug, kỳ vọng của test là kết quả sai `'+84+84912345678'`, hoặc test hiện có bị sửa hay xoá.
