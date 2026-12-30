<!-- artifact-template
type: bugfix
version: 1
validator: chưa có
sources: docs/requests/2026-12-29-core-workflows-trim/design.md
Ghi bản điền ở docs/requests/<ngày>-<slug>/report.md, trong thư mục đã có requirement.md hoặc design.md (check-request báo W1 nếu thiếu).
Bỏ khối này khi chép template ra dùng.
-->

# Báo cáo lỗi: <tên>
- Ngày: <yyyy-mm-dd>
- Mức độ: <blocker | major | minor>

## Hiện tượng
<kết quả sai, kết quả mong đợi, ai bị ảnh hưởng, từ khi nào>
## Tái hiện
<bước hoặc lệnh tái hiện, hoặc test đỏ kèm lý do đỏ; không tái hiện được thì ghi đã thử gì>
## Nguyên nhân gốc
<`file:dòng` và bằng chứng; giả định chưa kiểm ghi `[giả định]`>
## Phương án
<các phương án đã cân nhắc, đánh đổi, phương án chọn>
## Xác nhận
<người duyệt nguyên nhân gốc và phương án, ngày; chưa duyệt thì ghi "chưa">
## Cách sửa
<file đổi và lý do; hành vi phải giữ nguyên>
## Kiểm chứng
<regression test đỏ trước, xanh sau; full suite kèm lệnh và exit code; phần không kiểm được>
## Rủi ro
<rủi ro còn lại, việc theo dõi sau phát hành, cách rollback>
