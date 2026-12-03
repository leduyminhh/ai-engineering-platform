# Profile và giả thuyết — workflow-performance (Bước 4)

Chi tiết Bước 4. Hành động, Ràng buộc, Gate, Khi fail, Evidence đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Hành động

- **Hành động:** session chính ghi mốc `git status --porcelain`, đọc mốc `git hash-object` của script và bảng
  điều kiện ghi ở Evidence Bước 3, rồi dispatch; agent profile theo thứ tự DB → CPU/alloc → I/O trong lúc chạy
  tải của Bước 3, nêu bottleneck + giả thuyết kèm evidence đo được, đề xuất danh
  sách file/hàm cho Bước 5; session chính trình người dùng xác nhận hướng tối ưu. Khi phạm vi có phía FE → đọc
  `references/frontend.md`, mục Bước 4.

## Ràng buộc

- **Ràng buộc:** câu hỏi duyệt ở bước này hỏi theo tài liệu `ask-user.md` của skill `plan-execution` (mục Tham chiếu của skill đó; bản cài plugin: `core:plan-execution`): mở file hoặc diff cần duyệt ở pane rồi hỏi bằng lựa chọn bấm được (hướng khuyến nghị đứng đầu), không hỏi suông; không tối ưu khi giả thuyết chưa có evidence; không sửa bảng điều kiện và script đo của Bước 3 —
  lệnh/config bật đếm query hay profiler ghi vào report Bước 4 (hoặc `perf/profile-<luồng>.md`).

## Gate

- **Gate:** bottleneck có evidence đo được (không chỉ đọc code); có danh sách file được sửa; so với mốc đầu bước,
  file thay đổi hoặc mới (`git diff --name-only`, `git ls-files --others --exclude-standard`) chỉ gồm `perf/`,
  `bench/`, config tool đo đã liệt kê ở hàng Config tool đo của bảng điều kiện (đối chiếu với hợp của hai bảng
  Config tool đo, vì mốc là một và diff chứa file của cả hai phía; mỗi agent chỉ tự kiểm phía mình); script, bảng
  điều kiện Bước 3 của từng phía (BE và FE) và `assets-baseline.txt` (FE) không đổi (`git hash-object` bằng
  giá trị ở mốc Bước 3).

## Khi fail

- **Khi fail:** người dùng không đồng ý hướng tối ưu → profile lại hoặc thu thêm evidence; agent trả `blocked` +
  câu hỏi → session chính hỏi người dùng, ghi quyết định vào report Bước 4, gọi lại agent; quyết định làm đổi điều
  kiện đo (môi trường, dữ liệu seed, tải, warm-up, số lần lặp, config tool đo) → quay lại Bước 3 đo lại baseline;
  diff ngoài phạm vi (ngoài `perf/`, `bench/`, hợp hai bảng Config tool đo) → revert phần lệch, không nhận (mỗi
  agent chỉ revert file của phía mình, không đụng file của phía kia).

## Evidence

- **Evidence:** kết quả profile (file:line hoặc số đo) trong report bước + danh sách file được sửa + xác nhận
  của người dùng + `git hash-object` hiện tại của script, bảng điều kiện của từng phía và `assets-baseline.txt` (FE) so với mốc Bước 3.
