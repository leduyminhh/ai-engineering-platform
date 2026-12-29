# Bảng kiểm chứng trước G3

Lập ở bước 7 của [finish.md](finish.md), sau full suite. Bảng và kết luận nằm trong tin nhắn G3; request có `design.md`
thì chép vào mục `## Kiểm chứng` trước khi trình.

## Bảng AC → code → test

| AC | Code | Test | Kết quả |
|---|---|---|---|
| AC1.1 | `src/order/cancel.ts:42` | `cancel.test.ts:18`, `npm test` exit 0 | đạt |
| AC1.2 | `src/order/cancel.ts:57` | không có test tự động | chưa kiểm: cần SMTP thật |

- Mỗi `AC` của request một hàng; request chia part gom ở `design.md` gốc.
- Cột Code ghi `file:dòng` đọc được ở HEAD; cột Test ghi test và lệnh đã chạy kèm exit code.
- Lệnh chạy 0 test hoặc khớp 0 file không phải bằng chứng.
- Request không có AC (bugfix cỡ nhỏ): một hàng cho mỗi tiêu chí thành công.

## Phần không kiểm được

Liệt kê từng điều chưa kiểm được (cần môi trường thật, thiết bị, dữ liệu production, người thao tác): điều gì, vì sao,
cách người dùng tự kiểm. Không có thì ghi "không".

## Kết luận

Một trong hai, ghi ngay trên bảng:

- **Đạt:** mọi AC có test hoặc lệnh kiểm đã chạy xanh, và phần không kiểm được là "không".
- **Đạt có điều kiện:** còn AC chỉ kiểm được bằng đọc code, hoặc kiểm tay chưa làm; nêu điều kiện phải thoả trước khi dùng.

Có AC không đạt thì chưa trình G3: sửa trong phạm vi plan, hoặc báo `blocked`.
