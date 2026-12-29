# Baseline hiệu năng — workflow-performance (Bước 3)

Chi tiết Bước 3. Hành động, Gate, Khi fail, Evidence đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Hành động

- **Hành động:** đang ở nhánh protected thì session chính tạo `refactor/<slug>` qua `git-workflow` trước. Session chính ghi mốc `git status --porcelain` rồi dispatch agent; agent chốt bảng điều kiện đo
  theo skill `backend-performance`, viết/tái dùng script trong `perf/` hoặc `bench/`, chạy ≥ 3 lần trên môi trường
  local/test, ghi p50/p95/p99, throughput, error rate, độ lệch. Khi phạm vi có phía FE → đọc
  `references/frontend.md`, mục Bước 3. Khi phạm vi có cả hai phía, hai agent chạy song song, mỗi phía ghi vào thư mục
  con riêng `perf/backend/` và `perf/frontend/` với bảng điều kiện + script riêng. Mỗi agent chỉ tự đối chiếu diff
  của phía mình (thư mục con riêng cùng hàng Config tool đo của bảng phía mình) và không revert file của phía kia.

## Gate

- **Gate:** bảng điều kiện đo đầy đủ; ≥ 3 lần + độ lệch; so với mốc đầu bước, file thay đổi hoặc mới trong bước
  (`git diff --name-only` và `git ls-files --others --exclude-standard`) chỉ gồm `perf/`, `bench/`, config tool đo
  đã liệt kê ở hàng Config tool đo của bảng điều kiện; session chính chỉ ghi MỘT mốc nên diff chứa file của cả hai
  phía và được đối chiếu với hợp của hai bảng Config tool đo (bảng của từng phía, BE và FE).

## Khi fail

- **Khi fail:** agent trả `not_run` vì thiếu môi trường local/test → dừng `blocked`, báo người dùng cung cấp môi
  trường (không có baseline thì không tối ưu); agent FE trả `not_run` vì không dựng được bản build hoặc không có
  Chrome → dừng `blocked`, báo người dùng; agent trả `blocked` + câu hỏi → session chính hỏi người dùng, ghi
  quyết định vào bảng điều kiện (hàng Config tool đo nếu liên quan), gọi lại agent; độ lệch vượt ngưỡng P3 → tăng
  số lần lặp hoặc cô lập nhiễu rồi đo lại, tối đa 2 lần đo lại, vẫn vượt → `ask_user` hỏi người dùng; nếu độ lệch
  vượt ngưỡng P3 do hai pha đo chồng nhau trên cùng máy → đo lại từng phía tuần tự, vẫn trong giới hạn tối đa 2 lần đo lại; diff ngoài phạm vi (ngoài `perf/`, `bench/`, hợp hai bảng Config tool đo) → revert phần lệch,
  không nhận (mỗi agent chỉ revert file của phía mình, không đụng file của phía kia).

## Evidence

- **Evidence:** report của agent (bảng điều kiện, bảng số, lệnh chạy) + danh sách file thay đổi so với mốc đầu
  bước + `git hash-object` của script và file bảng điều kiện **của từng phía** (BE và FE) sau khi chốt (mốc bất
  biến cho Bước 6); phía FE gồm cả `assets-baseline.txt`. Session chính tự chạy `git hash-object` và ghi giá trị
  hash vào Evidence/report Bước 3 (như phía BE); file `<luồng>.hashes.txt` của agent chỉ là bản sao tiện lợi,
  không có thẩm quyền; Bước 4/6 so với giá trị hash trong Evidence này.
