# Fix tối thiểu — workflow-bugfix (Bước 6)

Chi tiết Bước 6. Đầu vào, Hành động, Ràng buộc, Đầu ra, Gate, Khi fail và Evidence đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Đầu vào

- **Đầu vào:** oracle = failing test của Bước 3 + root cause và danh sách file được sửa đã xác nhận ở Bước 5.
  Nếu Bước 3 chỉ tái hiện thủ công: oracle = bước tái hiện + kết quả kỳ vọng đã xác nhận ở Bước 5. Khi quay lại
  từ Bước 7 (regression đỏ): oracle = test regression mới đỏ. Khi quay lại từ Bước 8 (finding `blocker`): oracle
  = finding đã xác nhận (`file:line`) do người dùng chốt; gate xanh = reviewer review lại phần đã sửa.

## Hành động

- **Hành động:** session chính ghi mốc `git status --porcelain` (+ `git hash-object` file test đang bẩn) TRƯỚC khi
  dispatch agent; agent sửa đúng nguyên nhân gốc theo skill `backend-fix`/`frontend-fix` (chế độ `bug`), phạm vi
  thay đổi tối thiểu trong danh sách file, mỗi lần chỉ một thay đổi; chạy lại failing test của Bước 3 và build/lint của module đụng. Danh
  sách file là hợp của hai phía; mỗi agent chỉ đối chiếu phần thuộc phía mình.

## Ràng buộc

- **Ràng buộc:** cấm sửa khi chưa tái hiện được bug hoặc chưa có evidence mạnh; cấm chỉ sửa triệu chứng (che
  lỗi mà không sửa nguyên nhân); cấm xoá/nới điều kiện test cho qua; không sửa ngoài danh sách file — cần mở
  rộng → agent trả `blocked`, session chính hỏi người dùng rồi gọi lại. Bug phía FE giao `frontend-fixer`, phía BE giao `backend-fixer`, kể cả bản sửa một dòng; không có công cụ giao agent thì session chính đọc skill `frontend-fix`/`backend-fix` rồi tự sửa theo đó và ghi lý do vào Evidence.

## Đầu ra

- **Đầu ra:** code fix + build/lint xanh + oracle đạt gate xanh: failing test của Bước 3 chuyển xanh, hoặc kết
  quả chạy lại bước tái hiện thủ công, hoặc (quay lại từ Bước 8) `file:line` finding đã sửa, chờ reviewer xác
  nhận.

## Gate

- **Gate:** failing test chuyển xanh (hoặc, oracle tái hiện thủ công: chạy lại bước tái hiện có kết quả đúng;
  quay lại từ Bước 8: reviewer xác nhận finding đã sửa); build/lint xanh; so với trạng thái ghi lại ở đầu bước
  (`git status --porcelain`), file thay đổi hoặc mới trong bước (`git diff --name-only` và
  `git ls-files --others --exclude-standard`) ⊆ danh sách file của Bước 5 và không chứa file
  test/fixture/snapshot/mock; file test đã bẩn trong mốc (test của Bước 3 / Bước 7) không đổi nội dung
  (`git hash-object` trước/sau); session chính tự chạy lại lệnh oracle của Bước 3 và ghi exit code, không chỉ
  tin report của fixer.

## Khi fail

- **Khi fail:** agent trả `blocked` → người dùng mở rộng danh sách (ghi bổ sung vào Đầu ra Bước 5) → gọi lại; fix
  không làm test xanh, hoặc test vẫn đỏ vì lý do khác → quay lại Bước 5 xem lại root cause; diff lệch danh sách
  → revert phần lệch, không nhận. Bản sửa hỏng phải revert trước khi thử lại (chỉ các thay đổi của bản sửa đó
  trong danh sách file, giữ nguyên file test đã bẩn, không `reset --hard`). Bộ đếm chung: mỗi lần sửa thất bại
  (oracle vẫn đỏ 6→5, regression đỏ 7→6, finding `blocker` 8→6) cộng vào một tổng duy nhất, không đặt lại giữa
  các cạnh; đủ tổng 3 lần sửa thất bại → dừng `ask_user`, không thử lần 4, hỏi người dùng câu hỏi kiến trúc:
  mỗi lần sửa có lộ coupling/shared state mới không, có cần refactor lớn không.

## Evidence

- **Evidence:** report của agent (lệnh chạy lại đúng test của Bước 3, exit code đỏ → 0) + exit code do session
  chính tự chạy lại oracle + số lần sửa thất bại đã cộng dồn + danh sách file thay
  đổi hoặc mới trong bước so với trạng thái đầu bước + `git hash-object` trước/sau của file test đã bẩn; oracle
  tái hiện thủ công: kết quả chạy lại bước tái hiện; quay lại từ Bước 8: `file:line` finding đã sửa; sửa không qua fixer: lý do.
