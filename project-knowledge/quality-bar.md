# Quality bar — ai-engineering-platform

Sửa file này đi qua review như code; mọi chỗ nới hiện ở mục "Dấu hiệu nới kiểm" của review package.

## Lệnh kiểm

Ngưỡng dạng `exit 0`, `<chỉ số> >= <số>` hoặc `<chỉ số> <= <số>`. `Phạm vi` là `be`, `fe`, `toàn project` hoặc tên module; để trống là `toàn project`.

| Lệnh | Ngưỡng | Owner | Phạm vi |
|---|---|---|---|
| `npm test` | exit 0 | người dùng | toàn project |
| `npm run build` | exit 0 | người dùng | toàn project |

## Review

Giá trị hợp lệ (thấp → cao): `Review từng task` là `chỉ cuối`, `theo cỡ`, `mọi task`; `Auditor ở review cuối` là `tắt`, `bật`; `Công cụ quét ở review cuối` là `tắt` hoặc tên công cụ có lệnh trong `## Lệnh kiểm`; `Người duyệt diff G3` bắt đầu bằng `người dùng`, người phụ thêm sau dấu phẩy. Task đụng đường dẫn nhạy cảm hoặc có TDD hiệu lực `có` vẫn được review từng task; review cuối toàn nhánh luôn chạy.

| Khoá | Giá trị |
|---|---|
| Review từng task | theo cỡ |
| Auditor ở review cuối | bật |
| Công cụ quét ở review cuối | tắt |
| Người duyệt diff G3 | người dùng |
