# Tái hiện — workflow-bugfix (Bước 3)

Chi tiết Bước 3. Hành động, Ràng buộc, Gate và Evidence đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Hành động

- **Hành động:** đầu bước, trước mọi dispatch hay thay đổi file, session chính kiểm nhánh hiện tại: thuộc `main`, `master`, `dev` hoặc `develop` thì tạo nhánh `bugfix/<slug>` qua `core:git-workflow`, nhánh khác dùng tiếp; không tạo được nhánh (không có repo, git lỗi) thì dừng `blocked` kèm lý do, không sửa trên nhánh được bảo vệ; cây có thay đổi chưa commit không chặn (tạo nhánh mang theo thay đổi đó). Rồi viết failing test tái hiện đúng bug (đỏ đúng lý do bug, không đỏ vì lỗi viết test); đã có test đỏ sẵn gắn với bug (người dùng nêu, hoặc baseline Bước 1 có test đỏ trong vùng bug) thì session chính chạy lại test đó, đỏ đúng lý do bug thì ghi lệnh + output vào Evidence và không dispatch test-writer, đỏ vì lý do khác thì dispatch như thường. Trước khi
  chấp nhận tái hiện thủ công, phải thử viết script hoặc test tự động ít nhất một lần; tái hiện thủ công là
  phương án cuối, ghi lý do không viết được script/test cùng evidence quan sát được.

## Ràng buộc

- **Ràng buộc:** không sửa code production ở bước này; không viết test phụ thuộc thứ tự/thời gian thực/mạng
  thật; bug dạng race/timing thì test chờ theo điều kiện, không sleep cứng, không nới timeout (test-strategy §5
  của `backend-testing`/`frontend-testing`).

## Gate

- **Gate:** failing test đỏ đúng lý do, hoặc bước tái hiện thủ công có evidence và lý do không viết được
  script/test; so với trạng thái ghi lại ở
  đầu bước (`git status --porcelain`), các file thay đổi hoặc mới trong bước (`git diff --name-only` và
  `git ls-files --others --exclude-standard`) chỉ gồm file test (và fixture/mock của test).

## Evidence

- **Evidence:** lệnh chạy test + output đỏ đúng lý do bug, hoặc log/screenshot bước tái hiện thủ công; danh
  sách file thay đổi hoặc mới trong bước so với trạng thái đầu bước; tên nhánh đang làm việc.
