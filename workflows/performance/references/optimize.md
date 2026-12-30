# Tối ưu — workflow-performance (Bước 5)

Chi tiết Bước 5. Đầu vào, Hành động, Gate, Khi fail, Evidence đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Đầu vào

- **Đầu vào:** giả thuyết đã xác nhận + danh sách file/hàm bottleneck từ Bước 4 (không có test đỏ; oracle là giả
  thuyết có evidence profile). Quay lại từ Bước 8 (full suite đỏ): oracle = test đỏ, gate = lệnh full suite đó xanh. Khi quay lại từ Bước 7 (finding `blocker`): oracle = finding đã xác nhận
  (`file:line`); gate xanh = review lại.

## Hành động

- **Hành động:** session chính ghi mốc `git status --porcelain` (+ `git hash-object` file test đang bẩn) TRƯỚC khi
  dispatch agent; agent áp thay đổi theo giả thuyết theo skill `backend-fix`/`frontend-fix` (chế độ
  `performance`), trong danh sách file; chạy build/test sau mỗi thay đổi. Agent **không kết luận nhanh hơn** —
  số đo trước/sau thuộc Bước 6. Danh sách file là hợp của hai phía; mỗi agent chỉ đối chiếu phần thuộc phía
  mình.

## Gate

- **Gate:** build/test xanh, không kém số mốc Bước 1 (cùng lệnh; không thêm test đỏ so với số mốc); so với trạng thái ghi lại ở đầu bước (`git status --porcelain`), file thay đổi hoặc
  mới trong bước (`git diff --name-only` và `git ls-files --others --exclude-standard`) ⊆ danh sách file của Bước
  4 và không chứa file test/fixture/snapshot/mock; file test đã bẩn trong mốc (nếu có) không đổi nội dung
  (`git hash-object` trước/sau).

## Khi fail

- **Khi fail:** agent trả `blocked` có hai loại. Hết phạm vi file (cần file ngoài danh sách) → người dùng mở rộng
  danh sách (ghi bổ sung vào Đầu ra Bước 4) → gọi lại. Đã thất bại lần sửa thứ 3 (kèm các giả thuyết đã loại) →
  `ask_user` kèm lý do từng lần, không gọi lại tự động. Build/test đỏ → revert thay đổi đỏ (chỉ thay đổi của bản
  tối ưu đó trong danh sách file, giữ nguyên file test đã bẩn, không `reset --hard`) rồi thử một thay đổi khác,
  tối đa 3 lần thất bại rồi `ask_user`, không giữ thay đổi đỏ; diff lệch danh sách → revert phần lệch, không
  nhận.

## Evidence

- **Evidence:** report của agent (lệnh build/test + exit code) + danh sách file thay đổi hoặc mới trong bước so
  với trạng thái đầu bước + `git hash-object` trước/sau của file test đã bẩn (nếu có).
