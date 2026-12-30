# Ảnh hưởng spec khi sửa lỗi

Áp cho `workflow-bugfix`, `workflow-performance` và `workflow-security-review`: ba workflow này không viết
`design.md` để khai mục `## Ảnh hưởng spec`, nên khai ngay ở thẻ duyệt diff. Quy tắc này không thêm file, commit hay
cổng.

## Trước thẻ duyệt diff

1. Đối chiếu thay đổi sắp commit với `docs/specs/<năng-lực>/spec.md`.
2. Thẻ duyệt diff có một trong hai dạng sau (nhiều năng lực thì mỗi năng lực một dòng):
   - `Ảnh hưởng spec: <năng-lực> R<n>`: sau bản sửa, câu của `R<n>` sai hoặc thiếu, hay hành vi đó bị bỏ.
   - `Không ảnh hưởng: <lý do>`, ví dụ `Không ảnh hưởng: sửa cho code đúng với <năng-lực>/R<n>`. Repo hoặc năng lực
     đó chưa có spec thì ghi `Không ảnh hưởng: chưa có spec sống`, không tạo spec.

## Có ảnh hưởng

Sửa spec trước khi trình diff. Session chính tự sửa, không giao fixer: file spec không tính vào danh sách file được
sửa và được duyệt cùng thẻ diff.

- Thêm, sửa hoặc gạch bỏ `R<n>` (mới: `Nguồn: fix-<slug> (thêm)`; đổi: nối `; fix-<slug> (đổi)` vào `Nguồn:`; bỏ:
  `~~…~~ đã bỏ bởi fix-<slug>`); cập nhật dòng `Cập nhật:`.
- Thêm một hàng vào bảng lịch sử, cột Request ghi `fix-<slug>` dạng chữ (`<slug>` theo thư mục request hoặc tên
  nhánh). Không link: thư mục `-fix-` không có `design.md`.
- File spec vào chính commit sửa lỗi, không tách commit docs.
