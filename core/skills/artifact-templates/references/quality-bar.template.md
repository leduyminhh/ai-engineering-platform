<!-- artifact-template
type: quality-bar
version: 1
validator: chưa có
sources: docs/requests/2026-11-10-agent-skills-gap-closure/design.md (D4); docs/requests/2026-12-08-project-quality-bar-setup/design.md
Ghi bản điền ở <gốc repo>/project-knowledge/quality-bar.md; không nằm trong references/project-knowledge/ nên aip init --full không chép.
Bỏ khối này khi chép template ra dùng.
-->

# Quality bar — <tên project>

Sửa file này đi qua review như code; mọi chỗ nới hiện ở mục "Dấu hiệu nới kiểm" của review package.

## Lệnh kiểm

Ngưỡng dạng `exit 0`, `<chỉ số> >= <số>` hoặc `<chỉ số> <= <số>`. `Phạm vi` là `be`, `fe`, `toàn project` hoặc tên module; để trống là `toàn project`.

| Lệnh | Ngưỡng | Owner | Phạm vi |
|---|---|---|---|
| `<lệnh test>` | exit 0 | <người hoặc nhóm> | <phạm vi> |
| `<lệnh đo coverage>` | coverage >= <số> | <người hoặc nhóm> | <phạm vi> |
| `<lệnh lint>` | warnings <= <số> | <người hoặc nhóm> | <phạm vi> |

## Ngoại lệ

`Hạn` bắt buộc, dạng `yyyy-mm-dd`.

| Ngoại lệ | Lý do | Owner | Hạn |
|---|---|---|---|
| <tên ngoại lệ> | <lý do> | <người hoặc nhóm> | <yyyy-mm-dd> |

## Review

Giá trị hợp lệ (thấp → cao): `Review từng task` là `chỉ cuối`, `theo cỡ`, `mọi task`; `Auditor ở review cuối` là `tắt`, `bật`; `Công cụ quét ở review cuối` là `tắt` hoặc tên công cụ có lệnh trong `## Lệnh kiểm`; `Người duyệt diff G3` bắt đầu bằng `người dùng`, người phụ thêm sau dấu phẩy. Task đụng đường dẫn nhạy cảm hoặc `BE` có TDD vẫn được review từng task; review cuối toàn nhánh luôn chạy.

| Khoá | Giá trị |
|---|---|
| Review từng task | theo cỡ |
| Auditor ở review cuối | bật |
| Công cụ quét ở review cuối | tắt |
| Người duyệt diff G3 | người dùng |
