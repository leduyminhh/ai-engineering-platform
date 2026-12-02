# Benchmark và so sánh — workflow-performance (Bước 6)

Chi tiết Bước 6. Hành động, Gate, Khi fail, Evidence đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Hành động

- **Hành động:** session chính ghi mốc `git status --porcelain`, đọc mốc `git hash-object` của script và bảng
  điều kiện đã ghi ở Evidence Bước 3, rồi dispatch;
  agent build + khởi chạy lại ứng dụng từ working tree theo hàng Khởi chạy ứng dụng (không tự làm được →
  `blocked` hỏi người dùng), xác nhận là tiến trình mới (PID/thời điểm start khác baseline, hoặc version/actuator
  info) trước warm-up, rồi chạy lại đúng script + bảng điều kiện của Bước 3 (≥ 3 lần), so với baseline, lập bảng
  baseline vs sau. Khi phạm vi có phía FE → đọc `references/frontend.md`, mục Bước 6. Mỗi agent chỉ tự đối chiếu
  diff của phía mình, không revert file của phía kia.

## Gate

- **Gate:** bảng baseline vs sau cùng điều kiện; đạt ngưỡng hoặc báo không đạt, kết luận đạt/không đạt theo
  từng phía; độ lệch vượt ngưỡng P3 (nhiễu) → không kết luận; script và bảng điều kiện Bước 3 không đổi
  (`git hash-object` của từng phía, gồm `assets-baseline.txt` (FE), bằng mốc Bước 3); file mới chỉ
  trong `perf/`/`bench/` (output); diff code production của working tree (`git diff --name-only` +
  `git ls-files --others --exclude-standard`) chỉ gồm danh sách file Bước 5, cộng file ở hợp của hai bảng Config
  tool đo (một mốc, diff chứa file của cả hai phía).

## Khi fail

- **Khi fail:** không đạt ngưỡng → báo rõ, quay lại Bước 4 tìm hướng khác hoặc dừng theo quyết định người dùng;
  điều kiện lệch Bước 3 → chạy lại đúng điều kiện; nhiễu vượt ngưỡng → đo lại, tối đa 2 lần rồi `ask_user` hỏi người dùng, nếu do hai pha đo chồng nhau trên cùng máy → đo lại từng phía tuần tự, vẫn trong giới hạn tối đa 2 lần đo lại; agent trả `blocked` + câu hỏi →
  session chính hỏi người dùng, ghi quyết định vào report Bước 6, gọi lại agent; quyết định làm đổi điều kiện đo
  (môi trường, dữ liệu seed, tải, warm-up, số lần lặp, config tool đo) → quay lại Bước 3 đo lại baseline.

## Evidence

- **Evidence:** report của agent (bảng baseline vs sau + lệnh đo) + `git hash-object` hiện tại của script,
  bảng điều kiện của từng phía và `assets-baseline.txt` (FE) so với mốc Bước 3.
