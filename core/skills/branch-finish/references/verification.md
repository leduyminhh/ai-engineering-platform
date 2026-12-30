# Bảng kiểm chứng trước G3

Lập sau full suite, ở bước 7 của [finish.md](finish.md) hoặc ở câu hỏi của chế độ "Kết thúc sau bugfix". Bảng và kết
luận nằm trong tin nhắn đó, không ghi file trước khi người dùng chọn; request có `design.md` thì chép vào mục
`## Kiểm chứng` trong commit docs ghi `Trạng thái`.

## Bảng AC → code → test

| AC | Code | Test | Kết quả |
|---|---|---|---|
| AC1.1 | `src/order/cancel.ts:42` | `cancel.test.ts:18`, `npm test` exit 0 | đạt |
| AC1.2 | `src/order/cancel.ts:57` | không có test tự động | chưa kiểm: cần SMTP thật |

- Mỗi `AC` của request một hàng; request chia part gom ở `design.md` gốc.
- Cột Code ghi `file:dòng` đọc được ở HEAD; cột Test ghi test và lệnh đã chạy kèm exit code.
- Lệnh chạy 0 test hoặc khớp 0 file không phải bằng chứng.
- Build, lint, typecheck xanh không tính là kiểm một AC về hành vi; hàng đó ghi `chưa kiểm`.
- Request không có AC (bugfix cỡ nhỏ): một hàng cho mỗi tiêu chí thành công.

## Phần không kiểm được

Liệt kê từng điều chưa kiểm được (cần môi trường thật, thiết bị, dữ liệu production, người thao tác): điều gì, vì sao,
cách người dùng tự kiểm. Không có thì ghi "không".

## Kết luận

Một trong hai, ghi ngay trên bảng:

- **Đạt:** mọi AC có test hoặc lệnh kiểm đã chạy xanh, và phần không kiểm được là "không".
- **Đạt có điều kiện:** không có AC không đạt nhưng chưa đủ để "Đạt" (AC chỉ kiểm được bằng đọc code, kiểm tay chưa làm,
  còn mục không kiểm được); nêu điều kiện phải thoả trước khi dùng.

Tiêu chí không đạt mà người dùng đã chấp nhận rõ (ngưỡng hiệu năng, rủi ro bảo mật) ghi `không đạt (đã chấp nhận)`, kết
luận "Đạt có điều kiện", vẫn trình câu hỏi. Có AC không đạt khác thì chưa trình G3: sửa trong phạm vi request rồi quay lại bước 4 của [finish.md](finish.md), hoặc báo `blocked`.
