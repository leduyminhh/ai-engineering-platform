# Sửa — workflow-security-review (Bước 8)

Chi tiết Bước 8. Đầu vào, Hành động, Ràng buộc, Đầu ra, Gate, Khi fail và Evidence đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Đầu vào

- **Đầu vào:** oracle = test regression đỏ của Bước 7 + danh sách finding và danh sách file được sửa từ Bước 5.
  Finding không có test regression (Bước 7 "không áp dụng"): oracle = finding đã validate; gate xanh = Bước 9.
  Khi quay lại từ Bước 10 (full suite đỏ): oracle = test đỏ; gate xanh = lệnh full suite đó.
  Khi quay lại từ Bước 9 (re-scan còn finding): oracle = finding còn lại đã validate (`file:line`); gate xanh =
  re-scan Bước 9 sạch.

## Hành động

- **Hành động:** session chính ghi mốc `git status --porcelain` (+ `git hash-object` file test đang bẩn) TRƯỚC khi
  dispatch agent; agent sửa đúng finding đã chọn theo skill `backend-fix`/`frontend-fix` (chế độ `security`),
  phạm vi tối thiểu trong danh sách file; chạy lại build/test của phạm vi đã sửa, gồm test regression ở Bước 7
  (phải chuyển từ đỏ sang xanh). Danh sách file là hợp của hai phía; mỗi agent chỉ đối chiếu phần thuộc phía
  mình.

## Ràng buộc

- **Ràng buộc:** không sửa ngoài phạm vi finding đã chọn và danh sách file — cần mở rộng → agent trả `blocked`,
  session chính hỏi người dùng rồi gọi lại; không chỉ che triệu chứng (vd log giảm chi tiết thay vì sửa lỗ hổng
  thật); không xoá hay nới test regression để qua.

## Đầu ra

- **Đầu ra:** code đã sửa, build/test xanh, test regression xanh (finding không có test: `file:line` đã sửa, chờ
  re-scan Bước 9).

## Gate

- **Gate:** build/test xanh, gồm test regression (hoặc, finding không có test: re-scan Bước 9 sạch; quay lại từ
  Bước 9: finding không còn); so với trạng thái ghi lại ở đầu bước (`git status --porcelain`),
  file thay đổi hoặc mới trong bước (`git diff --name-only` và `git ls-files --others --exclude-standard`) ⊆
  danh sách file của Bước 5 và không chứa file test/fixture/snapshot/mock; file test đã bẩn trong mốc (test của
  Bước 7) không đổi nội dung (`git hash-object` trước/sau).

## Khi fail

- **Khi fail:** agent trả `blocked` có hai loại. Hết phạm vi file (cần file ngoài danh sách) → người dùng mở rộng
  danh sách (ghi bổ sung vào Đầu ra Bước 5) → gọi lại. Đã thất bại lần sửa thứ 3 của một finding (kèm các giả
  thuyết đã loại) → `ask_user` kèm lý do từng lần, không gọi lại tự động. Sửa xong vẫn đỏ → revert bản sửa hỏng
  trước khi thử lại (chỉ các thay đổi của bản sửa đó trong danh sách file, giữ nguyên file test đã bẩn, không
  `reset --hard`), thử một thay đổi khác; tối đa 3 lần sửa thất bại cho một finding rồi `ask_user`, không bỏ qua;
  diff lệch danh sách → revert phần lệch, không nhận.

## Evidence

- **Evidence:** report của agent (lệnh build/test + exit code 0, test regression đã từ đỏ sang xanh) + danh sách
  file thay đổi hoặc mới trong bước so với trạng thái đầu bước + `git hash-object` trước/sau của file test đã bẩn;
  finding không có test: `file:line` đã sửa (re-scan Bước 9 xác nhận).
