# Rà plan

Một phần của vòng task ([task-loop.md](task-loop.md)); đọc trước Task 1.

## Interface và quyết định để ngỏ

Một lượt đọc `plan.md` trước Task 1, ghi kết quả vào ledger bằng một dòng `Ruling:` nếu có quyết định:

- Chỉ xét task có `**Interfaces:**` nối nhau (`Produces` của task A là `Consumes` của task B) hoặc cùng sửa một file:
  tên, kiểu, chữ ký phải khớp từng ký tự; lệch thì phán một hướng và ghi `Ruling:`.
- Không có task nào chung interface hay file → không cần ghi gì thêm.
- Soát quyết định plan còn `để ngỏ` (lựa chọn giữa hai cách, giá trị chưa chốt) mà implementer sẽ phải hỏi; gom vào `thẻ Cách thực thi` trước Task 1, không thêm điểm dừng, tôn trọng trần `4 câu` của [ask-user.md](ask-user.md). Sau thẻ đó, `` `blocked` `` của implementer được trả lời bằng `` `Ruling:` `` trừ `sáu loại dừng` ở "Ranh giới an toàn" của `SKILL.md`.
- Bước rà này không thay `check-request.mjs`; plan còn cảnh báo ngoài W9 và W11 của năng lực chỉ khai `thêm` mà chưa có `docs/specs/<năng-lực>/spec.md` (skill `branch-finish` tạo spec ở bước gộp) thì quay lại `engineering-plan-writing`.

## Đối chiếu giả định với code

Liệt kê giả định mà plan dựa vào (hàm, cột, endpoint, file, hành vi thư viện) rồi đối chiếu từng cái với code thật. Ghi
bảng `giả định | file:dòng | khớp hoặc lệch` vào `plan-check.md` của workspace `.aip/`. Giả định không kiểm được bằng
đọc code hay lệnh chỉ đọc thì ghi "không kiểm được", không tính là khớp.

Mỗi dòng lệch vào đúng một nhóm:

| Nhóm | Khi nào | Làm gì |
|---|---|---|
| Tự áp | chỉ lệch tên, đường dẫn hay chữ ký; AC, hành vi và phạm vi giữ nguyên | sửa `plan.md`, ghi `Ruling:` |
| Quay về design | hướng duyệt ở G1 dựa vào điều sai, hoặc phải đổi AC | loại dừng 6: sửa design rồi duyệt lại |
| Hỏi người dùng | còn hơn một cách hợp lý, hoặc đổi phạm vi | gom vào thẻ Cách thực thi |
