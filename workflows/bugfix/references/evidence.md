# Thu evidence — workflow-bugfix (Bước 4)

Chi tiết Bước 4. Hành động, Ràng buộc, Gate, Khi fail và Evidence đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Hành động

- **Hành động:** thu log/stacktrace/metric/truy vấn DB liên quan trực tiếp tới lỗi; đối chiếu với thời điểm
  tái hiện. Xem thay đổi gần đây của vùng nghi ngờ (`git log`/`git diff` trên file liên quan, thay đổi
  dependency, config) làm một loại evidence. Tìm một đoạn code tương tự đang chạy đúng và nêu khác biệt với
  đoạn lỗi; không có thì ghi lý do không có. Cần thêm dữ liệu thì được chèn log tạm (instrumentation) chỉ khi đã
  ghi mốc `git status --porcelain` ở đầu bước; gỡ hết log tạm trước khi sang Bước 5. Kỹ thuật truy vết ngược (pha 1 điều tra): skill `engineering-debugging` (khi skill đã cài).

## Ràng buộc

- **Ràng buộc:** không mask sai lệch hoặc bỏ qua log gây khó hiểu; không suy diễn khi chưa có evidence; log tạm
  chỉ để thu evidence, không lọt sang Bước 5–6.

## Gate

- **Gate:** ≥1 evidence (log/stacktrace/metric/DB/thay đổi gần đây) gắn với lỗi; diff sạch so với mốc đầu bước
  (`git diff --name-only` và `git ls-files --others --exclude-standard` không có thay đổi mới — log tạm đã gỡ).

## Khi fail

- **Khi fail:** không thu được evidence nào → hỏi người dùng cung cấp log/quyền truy cập cần thiết; còn log tạm
  chưa gỡ → gỡ hết rồi kiểm lại gate, không sang Bước 5.

## Evidence

- **Evidence:** trích đoạn log/stacktrace/metric/DB kèm timestamp khớp lần tái hiện ở Bước 3; kết quả
  `git log`/`git diff` của thay đổi gần đây; code tương tự đang đúng + khác biệt (hoặc lý do không có); mốc
  `git status --porcelain` đầu bước và kết quả so sánh cuối bước.
