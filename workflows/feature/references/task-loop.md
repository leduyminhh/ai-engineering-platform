# Vòng task — workflow-feature (Bước 5)

Chi tiết Bước 5. Gate, Ràng buộc và Khi fail đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Đầu vào

- **Đầu vào:** `plan.md` đã duyệt (cỡ "thay đổi nhỏ": không có `plan.md`, brief là `requirement.md`) + `requirement.md`
  (acceptance criteria từ Bước 3) + contract (nếu có) + `design.md`/`tasks.md` (nếu có) + baseline Bước 1 + bảng ứng
  viên e2e đã duyệt ở G1 (Bước 3; đây là duyệt E2 của skill `frontend-e2e-testing`; agent không trình lại)

## Hành động

- **Hành động:** chạy `plan-execution` (mục "Quy trình" 1–2, giao thức trong `task-loop.md` của skill đó; chưa nạp skill ở Bước 1 thì gọi nó bằng công cụ gọi skill trước task đầu tiên), với mọi cỡ việc kể cả "thay đổi nhỏ": trước Task 1 `plan-execution` hỏi thẻ Cách thực thi cho mọi plan, chia part hay không (trừ các trường hợp không hỏi ở bước 1 của `SKILL.md`), rồi dòng `Task <n>: start` ghi trước khi giao agent, mỗi vòng sửa có re-review do agent reviewer làm. Chuẩn bị ledger
  `<gốc repo chính>/.aip/runs/<request>/<part>/progress.md` (đã có thì làm tiếp từ task chưa `complete`, không làm lại task đã
  xong). Mỗi task theo thứ tự: ghi BASE → cắt brief → giao agent theo `**Kind:**` (bảng ở
  `references/kinds.md` của `plan-execution`): `BE` → `backend-implementer`
  (TDD `có` thì viết test đỏ trước rồi code và báo `tdd`);
  `FE-UI` → `frontend-implementer` rồi `frontend-test-writer` viết test trong cùng task; `FE-INT` →
  `frontend-data-integrator` (sau `FE-UI`; type sinh từ contract, data hook đúng tầng, đủ 4 trạng thái); `E2E` →
  `frontend-e2e-test-writer` cho AC luồng UI đầu-cuối trong bảng ứng viên e2e (3–5 luồng, mỗi test map 1 AC, chạy
  `--repeat-each=3`); `DOCS` → `general-purpose` (`model: haiku`); `TOOLING` → session chính tự làm.
  Chế độ xét theo phía của task: header `**Kiểm thử BE:**`, `**Kiểm thử FE:**`, vắng thì `**Kiểm thử:**`. Phía chọn `TDD`: `FE-INT` và `TOOLING` cũng TDD khi hiệu lực `có`, kể cả khi header vắng mà task ghi `**TDD:** có` (`FE-UI` vẫn viết test sau). Phía frontend `không viết test` (cỡ thay đổi nhỏ: dòng tương ứng của `requirement.md`): bỏ `frontend-test-writer`, không có task `E2E`; task thuộc phía `không viết test` chỉ chạy lệnh kiểm có sẵn (`kinds.md` của `plan-execution`). Plan không chứa task `CT`/`DB` (đã xử lý ở Bước 2–3: contract chốt ở
  Bước 3, đổi schema đã chạy `data-db-migration` ở Bước 2). Session chính kiểm `agent_result`, tự chạy test hẹp, rồi commit theo task qua `git-workflow` không dừng (agent
  không commit). Task cỡ Nhỏ (mục "Cỡ task và review từng task" của `task-loop.md`: `FE-UI`/`TOOLING`/`DOCS`, không TDD, tối đa 5 file production, không đường dẫn nhạy cảm; hoặc `BE`/`FE-INT` TDD `không` theo diff: tối đa 3 file production, 80 dòng) bỏ task review và vòng sửa, chỉ chịu review cuối; cỡ thay đổi nhỏ hoặc plan đúng một task đạt mục "Đường một lượt" của `task-size.md` (skill `plan-execution`) thì không task review, chỉ một lượt gộp (`prompts/final-review.md`, mục "Lượt gộp"); mọi task khác review như sau. Task review: reviewer chế độ `task-review` (`model: sonnet`; task `DOCS`: `haiku`) trả `spec_verdict` + finding, không chạy lại suite. Finding
  `blocker`/`major` trong phạm vi hoặc `spec_verdict` khác `compliant` vào vòng sửa (finding ngoài AC xếp theo mục "Nhận review" của `task-loop-review.md` trong `plan-execution`), tối đa 3 vòng mỗi task (vòng 3 agent mới chạy
  opus; mỗi vòng một re-review có phạm vi); hết vòng còn finding thì session chính phán và ghi `Ruling:`, thuộc loại dừng
  của `plan-execution` thì hỏi người dùng. Task xong ghi `Task <n>: complete` vào ledger. Cỡ "thay đổi nhỏ": brief là
  `requirement.md`, kind lấy theo phạm vi đã chốt ở Bước 2 (backend → `BE`; frontend → `FE-UI`, thêm `FE-INT` khi nối
  API thật); phạm vi backend hoặc frontend chạy một task duy nhất, task id `1`; phạm vi fullstack chạy hai task, `1` là
  `BE` rồi `2` là phía FE. Có `tasks.md` từ Bước 3 → đọc `references/task-breakdown.md`, mục Bước 5. Request chia part (`## Bảng part`) → chạy theo mục "Chế độ part" của `task-loop-parts.md` trong skill `plan-execution` (plan gốc trước, part theo phụ thuộc; trước Task 1 hỏi thẻ Cách thực thi, trước mỗi nhóm Song song hỏi cách chạy part; khoá `planRunner`/`partRunner` của `autonomy.mjs` chỉ đặt lựa chọn đứng đầu, không bỏ câu hỏi).

## Ràng buộc

- **Ràng buộc:** chỉ sửa file trong `**Files:**` của task; không giả lập data ẩn; không sửa code production để "cho test
  xanh", không xoá hay nới test, không viết test phụ thuộc thứ tự/thời gian thực/mạng thật; integrator không sửa
  `docs/contracts/` — lệch contract thì dừng, quay lại Bước 3; integrator chưa có codegen/thư viện data → dừng, đề
  xuất, chờ người dùng chọn; không viết tay type trùng contract; không gọi `fetch`/`axios` trong component; e2e chỉ chạy
  trên môi trường local/test — thiếu BE/DB test thì agent trả `not_run` + lý do, không tự dựng hạ tầng; không chạy full
  suite ở từng task; agent không commit, không push, không gọi agent khác (ngoại lệ: subagent part của nhóm Song song chọn Subagent tự commit trên nhánh part theo `inline.md`); lượt kiểm giao diện thật chỉ chạy trên host local/test, không tự cài Playwright, không sửa code, chỉ ghi `ui-check.md` và thư mục ảnh (ngoại lệ duy nhất ngoài `**Files:**` của task) và theo luật an toàn L1–L6 của `frontend-manual-check`.

## Đầu ra

- **Đầu ra:** code + test của từng task, mỗi task ≥ 1 commit trên nhánh `feature/`, ledger cập nhật; có part thì Bảng part cập nhật (mọi part `merged <hash>` hoặc `bỏ`); phạm vi `frontend`/`fullstack` có màn hình: `ui-check.md` (hoặc dòng bỏ qua kiểm giao diện).

## Gate

- **Gate:** mọi task có dòng `Task <n>: complete` kèm evidence test (lệnh + exit code); có part thì mọi part `merged <hash>` hoặc `bỏ` trong Bảng part; mỗi acceptance criterion ≥ 1 test
  (miễn khi `không viết test`, kèm `remaining_risks`: `không có test mới theo gate Kiểm thử`; e2e `not_run` vì thiếu môi trường là hợp lệ, ghi vào `remaining_risks`); task TDD `có` có `tdd.red` và `tdd.green`; không
  còn finding `blocker` mở mà chưa có `Ruling:`; build/`tsc`/lint của phía có đụng xanh; task `FE-INT`: type khớp contract; mọi file đổi của task nằm trong
  `**Files:**`; so với trạng thái ghi lại
  ở đầu bước test (`git status --porcelain` trước lượt của `frontend-test-writer` hoặc `frontend-e2e-test-writer`), các
  file thay đổi hoặc mới trong lượt đó (`git diff --name-only` và `git ls-files --others --exclude-standard`) chỉ gồm
  file test (và fixture/mock của test; e2e: thư mục `e2e/`, `playwright.config.*`, dòng `.gitignore` cho thư mục
  auth/output của Playwright (vd `e2e/.auth/` và thư mục report/kết quả theo config); `package.json` + lockfile CHỈ khi
  người dùng đã duyệt (E-r7: thêm `@playwright/test`; thêm script chạy e2e cũng cần duyệt như E-r7)); phạm vi `frontend`/`fullstack` có màn hình thì có `ui-check.md` (khi `not_run`: dòng `Trạng thái: not_run — <lý do>` và `not_run` kèm `reason` trong `remaining_risks`, không chặn Bước 6), hoặc dòng bỏ qua kiểm giao diện kèm lý do.

## Khi fail

- **Khi fail:** `agent_result` hỏng → giao lại cho chính agent đó, tối đa 2 lần rồi hỏi người dùng; build/test đỏ hoặc
  finding review → vòng sửa của task, tối đa 3 vòng rồi `Ruling:` (không xoá/nới test); agent trả `blocked` kèm
  `questions[]` → session chính thử trả lời từ spec/plan trước, chỉ hỏi người dùng khi thuộc loại dừng; contract lệch khi
  nối data → quay lại Bước 3; integrator trả `blocked` vì chưa có codegen/thư viện data → hỏi người dùng chọn, gọi lại;
  plan hỏng đến mức mọi hướng đều là đoán → hỏi người dùng; không có công cụ trình duyệt hoặc không dựng được môi trường khi kiểm giao diện thật → ghi `ui-check.md` với `Trạng thái: not_run — <lý do>` và `not_run` kèm `reason` vào `remaining_risks`, không dừng.

## Evidence

- **Evidence:** ledger `.aip/runs/<request>/<part>/progress.md` (các dòng `Task <n>: complete` và `Ruling:`) + `git log` commit theo task; lệnh
  build (`mvn compile`/`npm run build`/`tsc --noEmit` …) + exit code 0; task `FE-INT`: bằng chứng type sinh từ contract;
  lệnh test + exit code + số liệu (`X tests, X passed`); task TDD `có`: `tdd.red`/`tdd.green`; e2e: lệnh Playwright + kết quả hoặc
  `not_run` + lý do; report của integrator (endpoint ↔ hook ↔ container) khi fullstack có contract; danh sách file thay
  đổi hoặc mới của lượt test so với trạng thái đầu bước; kiểm giao diện thật: đường dẫn `ui-check.md` kèm tổng PASS/FAIL/SKIP (khi `not_run`: dòng `Trạng thái: not_run — <lý do>` kèm `reason` trong `remaining_risks`), hoặc dòng bỏ qua kèm lý do.

## Thực hiện

- **Thực hiện:** session chính điều phối theo skill `plan-execution`; mỗi task giao agent domain theo `**Kind:**`:
  agent `backend-implementer`, agent `frontend-implementer` rồi agent `frontend-test-writer`, agent
  `frontend-data-integrator`, agent `frontend-e2e-test-writer`; review từng task bởi agent `backend-reviewer` hoặc
  agent `frontend-reviewer` (chỉ phía có đụng; task cỡ Nhỏ theo mục "Cỡ task và review từng task" của `task-loop.md` bỏ bước này);
  sau mọi task, lượt kiểm giao diện thật theo skill `frontend-manual-check` (chỉ khi phạm vi có FE có màn hình)
