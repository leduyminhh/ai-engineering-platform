# Regression test (đỏ) — workflow-security-review (Bước 7)

Chi tiết Bước 7. Hành động, Gate, Khi fail và Evidence đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Hành động

- **Hành động:** đang ở nhánh protected thì session chính tạo `fix/<slug>` qua `git-workflow` trước khi ghi file đầu tiên, kể cả khi không có test nào phải viết. Với mỗi finding kiểm được bằng test (authorization, input validation, SSRF, logic), viết test
  tái hiện lỗ hổng và chạy trên code chưa sửa: test phải đỏ đúng lý do lỗ hổng. Finding không kiểm được bằng
  test (secret, dependency, cấu hình) ghi "không áp dụng" kèm lý do.

## Gate

- **Gate:** mỗi test regression đỏ đúng lý do lỗ hổng, không đỏ vì lỗi của chính test; so với trạng thái ghi
  lại ở đầu bước (`git status --porcelain`), các file thay đổi hoặc mới trong bước (`git diff --name-only` và
  `git ls-files --others --exclude-standard`) chỉ gồm file test (và fixture/mock của test).

## Khi fail

- **Khi fail:** test xanh trên code chưa sửa (không bắt được lỗ hổng) hoặc đỏ vì lỗi test → sửa test, chạy lại,
  tối đa 2 lần rồi `ask_user` hỏi người dùng; không nới assertion. Test đã viết đúng mà vẫn xanh → nghi finding là false positive, quay lại Bước 4 validate
  lại.

## Evidence

- **Evidence:** lệnh chạy test + exit code khác 0 + đoạn lỗi giải thích lý do đỏ; danh sách file thay đổi hoặc
  mới trong bước so với trạng thái đầu bước.
