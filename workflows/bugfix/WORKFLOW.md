---
name: workflow-bugfix
description: "Điều phối sửa bug: tái hiện bằng failing test, thu evidence, root cause có xác nhận người dùng, fix tối thiểu, regression toàn bộ, review đa vai trò, commit qua git-workflow. Dùng khi người dùng muốn \"sửa bug\", \"fix lỗi\", \"debug\", \"không chạy\", \"sai kết quả\", hoặc dán stacktrace. Không dùng khi hệ thống production đang sập → ops-incident-troubleshooting."
order: 2
title: "Bugfix — tái hiện, root cause, fix tối thiểu, regression"
kind: workflow
tier: 1
risk: medium
argument-hint: "[mô tả bug | issue]"
agents: "backend-test-writer,frontend-test-writer,backend-fixer,frontend-fixer,backend-reviewer,frontend-reviewer,engineering-quality-auditor"
requires: "core/git-workflow,core/plan-execution"
runsIn: execute
invoke: per-request
---

# Bugfix — tái hiện, root cause, fix tối thiểu, regression

## Mục tiêu & đầu vào

- **Mục tiêu:** sửa đúng nguyên nhân gốc của một bug, có failing test tái hiện được bug và chuyển xanh sau
  khi fix, không phá vỡ hành vi khác, sẵn sàng để người dùng duyệt diff và commit.
- **Đầu vào bắt buộc:** mô tả bug (hành vi mong đợi vs thực tế), hoặc stacktrace/log lỗi.
- **Đầu vào tuỳ chọn:** bước tái hiện thủ công đã biết, metric/DB liên quan, PR/commit nghi ngờ gây lỗi.

## Điều kiện tiên quyết

- Skill/agent đã cài: `backend-test-writer`, `frontend-test-writer`, `backend-fixer`, `frontend-fixer`,
  `backend-reviewer`, `frontend-reviewer`, `engineering-quality-auditor`, skill `core/git-workflow`.
- Artifact phải có sẵn: không bắt buộc, nhưng có log/stacktrace/bug report giúp thu evidence nhanh hơn.
- Baseline: xác định được vùng code nghi ngờ (module/service/component); build hiện tại của project XANH
  ngoài phần đang lỗi — được đo và ghi số mốc ở Bước 1.

Thiếu điều kiện nào → dừng, báo thiếu gì, không tự tạo thay.

## Các bước

Mỗi bước có đủ 8 trường. Bước kết thúc bằng checkpoint người duyệt thì gắn ⏸ cuối tên bước.

### Bước 1 — Baseline build/test

- **Thực hiện:** session chính
- **Đầu vào:** mô tả lỗi + vùng nghi ngờ của người dùng
- **Hành động:** trước mọi việc khác, gọi skill `plan-execution` (bản cài plugin: `core:plan-execution`) bằng công cụ gọi skill để có `ask-user.md` cho các câu hỏi duyệt ở Bước 5 và Bước 9, không hỏi theo trí nhớ; nạp ở đây không chạy vòng task. Có `brief.md` của request (do orchestrator truyền đường dẫn, hoặc `docs/requests/<ngày>-<slug>/brief.md`) thì, trước baseline, đối chiếu `loại-việc` và `phạm-vi` của brief với hàng `workflow-bugfix` trong Registry của `workflows/orchestrator/WORKFLOW.md` (bản cài: `SKILL.md` của skill `workflow-orchestrator`; không có orchestrator thì bỏ qua phần đối chiếu Registry, chỉ dùng việc thật) (đọc từ bảng, không chép giá trị). Sau đó chạy build và test của vùng nghi ngờ theo lệnh của project; ghi số mốc (lệnh, exit code, số test
  pass/fail) làm baseline cho các bước sau. Sau baseline, đọc vùng nghi ngờ: nếu việc thật là thêm hành vi mới thay vì sửa lỗi thì không khớp `workflow-bugfix`.
- **Ràng buộc:** brief `Trạng thái: approved` có `route-đã-duyệt` trùng workflow này (người dùng đã duyệt hoặc ghi đè route) thì không trả `misrouted` chỉ vì `loại-việc` hay `phạm-vi` của brief, chỉ khi việc thật mâu thuẫn rõ với route (vd việc thật là thêm hành vi mới thay vì sửa lỗi); chỉ chạy build/test cục bộ; không chạy lệnh tác động môi trường; không sửa code để làm xanh.
- **Đầu ra:** baseline build/test (lệnh + exit code + số liệu).
- **Gate:** build xanh; số mốc test của vùng nghi ngờ đã ghi (test có thể đỏ đúng vì bug đang xử lý).
- **Khi fail:** brief lệch route (`loại-việc` hoặc `phạm-vi` không khớp hàng này, trừ khi `route-đã-duyệt` trùng workflow này, xem Ràng buộc) → dừng, trả `workflow_result` với `status: misrouted`, `summary` nêu lý do, `next_actions` nêu route gợi ý; không chạy baseline, không làm tiếp. Build đỏ, hoặc test đỏ ngoài vùng bug → dừng `blocked`, báo người dùng; không sửa lẫn hai lỗi. Chỉ khi build xanh mà đọc vùng nghi ngờ thấy việc thật là thêm hành vi mới thay vì sửa lỗi (trừ khi `route-đã-duyệt` trùng workflow này, xem Ràng buộc) → `misrouted` như trên.
- **Evidence:** lệnh build/test + exit code + số liệu pass/fail. Với brief: dòng so khớp `loại-việc` và `phạm-vi`, kết luận (khớp, hoặc `misrouted` kèm lý do); khi dừng trước baseline, baseline ghi `status: not_run`, `reason: misrouted`.

### Bước 2 — Hiểu bối cảnh

- **Thực hiện:** session chính
- **Đầu vào:** mô tả bug / stacktrace của người dùng
- **Hành động:** làm rõ hành vi mong đợi vs hành vi thực tế; xác định phía bị ảnh hưởng (backend/frontend/cả
  hai). Phía FE mà project đích thiếu `project-knowledge/ui-inventory.md` → chỉ ghi cảnh báo vào Evidence, không dừng, không chạy skill `frontend-ui-inventory`.
- **Ràng buộc:** không phỏng đoán nguyên nhân ở bước này; không sửa code.
- **Đầu ra:** mô tả "mong đợi vs thực tế" + phía BE/FE ghi rõ.
- **Gate:** hành vi mong đợi vs thực tế + phía BE/FE ghi rõ.
- **Khi fail:** mô tả bug không đủ để phân biệt mong đợi vs thực tế → hỏi lại người dùng.
- **Evidence:** report bước; phía FE mà project đích thiếu `project-knowledge/ui-inventory.md` thì thêm một dòng cảnh báo.

### Bước 3 — Tái hiện

- **Thực hiện:** agent `backend-test-writer` ∥ agent `frontend-test-writer` (chỉ phía có lỗi theo Bước 2)
- **Đầu vào:** mô tả "mong đợi vs thực tế" từ Bước 2
- **Hành động:** đầu bước, trước mọi dispatch hay thay đổi file, session chính kiểm nhánh hiện tại: thuộc `main`, `master`, `dev` hoặc `develop` thì tạo nhánh `bugfix/<slug>` qua `core:git-workflow`, nhánh khác dùng tiếp; không tạo được nhánh (không có repo, git lỗi) thì dừng `blocked` kèm lý do, không sửa trên nhánh được bảo vệ; cây có thay đổi chưa commit không chặn (tạo nhánh mang theo thay đổi đó). Rồi viết failing test tái hiện đúng bug (đỏ đúng lý do bug, không đỏ vì lỗi viết test); đã có test đỏ sẵn gắn với bug (người dùng nêu, hoặc baseline Bước 1 có test đỏ trong vùng bug) thì session chính chạy lại test đó, đỏ đúng lý do bug thì ghi lệnh + output vào Evidence và không dispatch test-writer, đỏ vì lý do khác thì dispatch như thường. Trước khi
  chấp nhận tái hiện thủ công, phải thử viết script hoặc test tự động ít nhất một lần; tái hiện thủ công là
  phương án cuối, ghi lý do không viết được script/test cùng evidence quan sát được.
- **Ràng buộc:** không sửa code production ở bước này; không viết test phụ thuộc thứ tự/thời gian thực/mạng
  thật; bug dạng race/timing thì test chờ theo điều kiện, không sleep cứng, không nới timeout (test-strategy §5
  của `backend-testing`/`frontend-testing`).
- **Đầu ra:** failing test đỏ, hoặc log bước tái hiện thủ công.
- **Gate:** failing test đỏ đúng lý do, hoặc bước tái hiện thủ công có evidence và lý do không viết được
  script/test; so với trạng thái ghi lại ở
  đầu bước (`git status --porcelain`), các file thay đổi hoặc mới trong bước (`git diff --name-only` và
  `git ls-files --others --exclude-standard`) chỉ gồm file test (và fixture/mock của test).
- **Khi fail:** không tái hiện được bug → quay lại Bước 2 làm rõ thêm bối cảnh, hoặc hỏi người dùng bước tái
  hiện chính xác hơn.
- **Evidence:** lệnh chạy test + output đỏ đúng lý do bug, hoặc log/screenshot bước tái hiện thủ công; danh
  sách file thay đổi hoặc mới trong bước so với trạng thái đầu bước; tên nhánh đang làm việc.

### Bước 4 — Thu evidence

- **Thực hiện:** session chính
- **Đầu vào:** failing test/bước tái hiện từ Bước 3
- **Hành động:** thu log/stacktrace/metric/truy vấn DB liên quan trực tiếp tới lỗi; đối chiếu với thời điểm
  tái hiện. Xem thay đổi gần đây của vùng nghi ngờ (`git log`/`git diff` trên file liên quan, thay đổi
  dependency, config) làm một loại evidence. Tìm một đoạn code tương tự đang chạy đúng và nêu khác biệt với
  đoạn lỗi; không có thì ghi lý do không có. Cần thêm dữ liệu thì được chèn log tạm (instrumentation) chỉ khi đã
  ghi mốc `git status --porcelain` ở đầu bước; gỡ hết log tạm trước khi sang Bước 5. Kỹ thuật truy vết ngược (pha 1 điều tra): skill `engineering-debugging` (khi skill đã cài).
- **Ràng buộc:** không mask sai lệch hoặc bỏ qua log gây khó hiểu; không suy diễn khi chưa có evidence; log tạm
  chỉ để thu evidence, không lọt sang Bước 5–6.
- **Đầu ra:** tập evidence gắn với lỗi.
- **Gate:** ≥1 evidence (log/stacktrace/metric/DB/thay đổi gần đây) gắn với lỗi; diff sạch so với mốc đầu bước
  (`git diff --name-only` và `git ls-files --others --exclude-standard` không có thay đổi mới — log tạm đã gỡ).
- **Khi fail:** không thu được evidence nào → hỏi người dùng cung cấp log/quyền truy cập cần thiết; còn log tạm
  chưa gỡ → gỡ hết rồi kiểm lại gate, không sang Bước 5.
- **Evidence:** trích đoạn log/stacktrace/metric/DB kèm timestamp khớp lần tái hiện ở Bước 3; kết quả
  `git log`/`git diff` của thay đổi gần đây; code tương tự đang đúng + khác biệt (hoặc lý do không có); mốc
  `git status --porcelain` đầu bước và kết quả so sánh cuối bước.

### Bước 5 — Root cause ⏸

- **Thực hiện:** session chính
- **Đầu vào:** failing test (Bước 3) + evidence (Bước 4)
- **Hành động:** phát biểu một giả thuyết "X là nguyên nhân vì Y" kèm cách kiểm (quan sát hoặc phép đo nào xác
  nhận/bác bỏ nó); xây dựng chuỗi nhân quả từ evidence tới hành vi lỗi quan sát được, truy ngược từ chỗ nổ lỗi
  từng cấp (giá trị này do ai gọi/truyền vào) tới nguồn; đối chiếu lý do đỏ của test Bước 3 với root cause đã
  nêu; trình bày cho người dùng để xác nhận trước khi fix. Pha 1–3 và cách truy ngược: skill `engineering-debugging` (khi skill đã cài); không làm pha 4 của skill ở bước này, việc sửa nằm ở Bước 6.
- **Ràng buộc:** câu hỏi duyệt ở bước này hỏi theo tài liệu `ask-user.md` của skill `plan-execution` (mục Tham chiếu của skill đó; bản cài plugin: `core:plan-execution`): mở file hoặc diff cần duyệt ở pane rồi hỏi bằng lựa chọn bấm được (hướng khuyến nghị đứng đầu), không hỏi suông; không kết luận root cause khi evidence chưa đủ khớp; không suy diễn nguyên nhân không có
  evidence hỗ trợ; không dừng ở chỗ lỗi nổ khi nguồn nằm ở nơi khác; thay đổi thử khi kiểm giả thuyết phải hoàn tác trước
  khi trình người dùng. Bug nhỏ, nguyên nhân thấy ngay từ `git show`/`git diff`, hoặc test đã đỏ sẵn đều không phải lý do bỏ hay gộp bước này: được trình ngắn (một giả thuyết, chuỗi nhân quả, evidence) nhưng vẫn trình và hỏi. Không có công cụ hỏi có lựa chọn (`AskUserQuestion` không có, `ToolSearch` không nạp được, hoặc lời gọi không trả về câu trả lời của người dùng): in danh sách đánh số kèm lựa chọn khuyến nghị theo `ask-user.md` quy tắc 4, kết thúc lượt bằng `workflow_result` có `status: blocked` và câu hỏi ở `next_actions`; không sửa code; chỉ câu trả lời của người dùng ở lượt sau mở Bước 6 (thông báo hệ thống không tính).
- **Đầu ra:** giải thích root cause, có trích dẫn evidence; **danh sách file/module được sửa** suy từ chuỗi nhân
  quả, gồm nguồn (không chỉ chỗ nổ lỗi) — đầu vào cho Bước 6; người dùng xác nhận cùng root cause.
- **Gate:** giải thích nhân quả khớp evidence, lý do đỏ của test Bước 3 khớp root cause, người dùng đồng ý; có
  danh sách file được sửa; `git status --porcelain` khớp mốc ghi ở đầu Bước 4 (không còn thay đổi thử).
- **Khi fail:** người dùng không đồng ý root cause → quay lại Bước 4 thu thêm evidence hoặc xem lại giả
  thuyết; lý do đỏ của test Bước 3 lệch root cause (test đỏ vì triệu chứng hoặc lỗi khác) → quay lại Bước 3 sửa
  test.
- **Evidence:** đoạn giải thích root cause + giả thuyết và cách kiểm + trích dẫn evidence tương ứng + chuỗi truy
  ngược tới nguồn + đối chiếu lý do đỏ của test Bước 3 + danh sách file được sửa + xác nhận của người dùng.

### Bước 6 — Fix tối thiểu

- **Thực hiện:** agent `backend-fixer` ∥ agent `frontend-fixer` (chỉ phía có lỗi theo Bước 2)
- **Đầu vào:** oracle = failing test của Bước 3 + root cause và danh sách file được sửa đã xác nhận ở Bước 5.
  Nếu Bước 3 chỉ tái hiện thủ công: oracle = bước tái hiện + kết quả kỳ vọng đã xác nhận ở Bước 5. Khi quay lại
  từ Bước 7 (regression đỏ): oracle = test regression mới đỏ. Khi quay lại từ Bước 8 (finding `blocker`): oracle
  = finding đã xác nhận (`file:line`) do người dùng chốt; gate xanh = reviewer review lại phần đã sửa.
- **Hành động:** session chính ghi mốc `git status --porcelain` (+ `git hash-object` file test đang bẩn) TRƯỚC khi
  dispatch agent; agent sửa đúng nguyên nhân gốc theo skill `backend-fix`/`frontend-fix` (chế độ `bug`), phạm vi
  thay đổi tối thiểu trong danh sách file, mỗi lần chỉ một thay đổi; chạy lại failing test của Bước 3 và build/lint của module đụng. Danh
  sách file là hợp của hai phía; mỗi agent chỉ đối chiếu phần thuộc phía mình.
- **Ràng buộc:** cấm sửa khi chưa tái hiện được bug hoặc chưa có evidence mạnh; cấm chỉ sửa triệu chứng (che
  lỗi mà không sửa nguyên nhân); cấm xoá/nới điều kiện test cho qua; không sửa ngoài danh sách file — cần mở
  rộng → agent trả `blocked`, session chính hỏi người dùng rồi gọi lại. Bug phía FE giao `frontend-fixer`, phía BE giao `backend-fixer`, kể cả bản sửa một dòng; không có công cụ giao agent thì session chính đọc skill `frontend-fix`/`backend-fix` rồi tự sửa theo đó và ghi lý do vào Evidence.
- **Đầu ra:** code fix + build/lint xanh + oracle đạt gate xanh: failing test của Bước 3 chuyển xanh, hoặc kết
  quả chạy lại bước tái hiện thủ công, hoặc (quay lại từ Bước 8) `file:line` finding đã sửa, chờ reviewer xác
  nhận.
- **Gate:** failing test chuyển xanh (hoặc, oracle tái hiện thủ công: chạy lại bước tái hiện có kết quả đúng;
  quay lại từ Bước 8: reviewer xác nhận finding đã sửa); build/lint xanh; so với trạng thái ghi lại ở đầu bước
  (`git status --porcelain`), file thay đổi hoặc mới trong bước (`git diff --name-only` và
  `git ls-files --others --exclude-standard`) ⊆ danh sách file của Bước 5 và không chứa file
  test/fixture/snapshot/mock; file test đã bẩn trong mốc (test của Bước 3 / Bước 7) không đổi nội dung
  (`git hash-object` trước/sau); session chính tự chạy lại lệnh oracle của Bước 3 và ghi exit code, không chỉ
  tin report của fixer.
- **Khi fail:** agent trả `blocked` → người dùng mở rộng danh sách (ghi bổ sung vào Đầu ra Bước 5) → gọi lại; fix
  không làm test xanh, hoặc test vẫn đỏ vì lý do khác → quay lại Bước 5 xem lại root cause; diff lệch danh sách
  → revert phần lệch, không nhận. Bản sửa hỏng phải revert trước khi thử lại (chỉ các thay đổi của bản sửa đó
  trong danh sách file, giữ nguyên file test đã bẩn, không `reset --hard`). Bộ đếm chung: mỗi lần sửa thất bại
  (oracle vẫn đỏ 6→5, regression đỏ 7→6, finding `blocker` 8→6) cộng vào một tổng duy nhất, không đặt lại giữa
  các cạnh; đủ tổng 3 lần sửa thất bại → dừng `ask_user`, không thử lần 4, hỏi người dùng câu hỏi kiến trúc:
  mỗi lần sửa có lộ coupling/shared state mới không, có cần refactor lớn không.
- **Evidence:** report của agent (lệnh chạy lại đúng test của Bước 3, exit code đỏ → 0) + exit code do session
  chính tự chạy lại oracle + số lần sửa thất bại đã cộng dồn + danh sách file thay
  đổi hoặc mới trong bước so với trạng thái đầu bước + `git hash-object` trước/sau của file test đã bẩn; oracle
  tái hiện thủ công: kết quả chạy lại bước tái hiện; quay lại từ Bước 8: `file:line` finding đã sửa; sửa không qua fixer: lý do.

### Bước 7 — Regression

- **Thực hiện:** agent `backend-test-writer` ∥ agent `frontend-test-writer` (phía đã fix)
- **Đầu vào:** code fix từ Bước 6
- **Hành động:** chạy toàn bộ test suite của phía đã fix (không chỉ test mới) để phát hiện regression; và
  đối chiếu số lượng test trước/sau fix để xác nhận không có test nào bị xoá hoặc nới lỏng điều kiện.
- **Ràng buộc:** không xoá/nới bất kỳ test nào để toàn bộ test pass.
- **Đầu ra:** báo cáo toàn bộ test suite pass.
- **Gate:** toàn bộ test pass; so với trạng thái ghi lại ở đầu bước (`git status --porcelain`), các file thay
  đổi hoặc mới trong bước (`git diff --name-only` và `git ls-files --others --exclude-standard`) chỉ gồm file
  test (và fixture/mock của test).
- **Khi fail:** có test khác đỏ do fix gây ra → quay lại Bước 6 điều chỉnh fix, không nới test đang đỏ.
- **Evidence:** lệnh chạy toàn bộ test suite + exit code 0 + số liệu (`X tests, X passed`); danh sách file
  thay đổi hoặc mới trong bước so với trạng thái đầu bước.

### Bước 8 — Review

- **Thực hiện:** agent `backend-reviewer` ∥ agent `frontend-reviewer` ∥ agent `engineering-quality-auditor`
- **Đầu vào:** diff fix hoàn chỉnh từ Bước 6–7
- **Hành động:** review correctness/kiến trúc của phần fix; chạy quality/security gate; validate lại từng
  finding trước khi báo.
- **Ràng buộc:** chỉ đọc, không tự sửa code. Chạy cả khi diff fix chỉ một dòng; session chính không tự đọc diff thay
  reviewer để bỏ bước này.
- **Đầu ra:** danh sách finding theo severity (contract đầu ra, `core:principles`).
- **Gate:** 0 finding `blocker`.
- **Khi fail:** còn finding `blocker` → quay lại Bước 6 sửa, review lại phần đã sửa.
- **Evidence:** danh sách finding (severity/category/location/evidence/confidence).

### Bước 9 — Commit ⏸

- **Thực hiện:** skill `git-workflow`
- **Đầu vào:** diff fix hoàn chỉnh (code + test) đã qua Bước 1–8
- **Hành động:** tóm tắt bug + root cause + fix, đề xuất commit message Conventional Commits (header EN, body
  VI); trình diff cho người dùng duyệt.
- **Ràng buộc:** câu hỏi duyệt ở bước này hỏi theo tài liệu `ask-user.md` của skill `plan-execution` (mục Tham chiếu của skill đó; bản cài plugin: `core:plan-execution`): mở file hoặc diff cần duyệt ở pane rồi hỏi bằng lựa chọn bấm được (hướng khuyến nghị đứng đầu), không hỏi suông; không tự commit khi người dùng chưa duyệt diff; không push trừ khi được yêu cầu.
  Đây là chốt riêng của workflow, áp cả trên feature branch. Không có công cụ hỏi có lựa chọn (điều kiện như Bước 5): in danh sách đánh số kèm lựa chọn khuyến nghị, kết thúc lượt bằng `workflow_result` có `status: blocked` và câu hỏi ở `next_actions`; không commit; chỉ câu trả lời của người dùng ở lượt sau mới cho commit.
- **Đầu ra:** commit đã tạo (sau khi người dùng duyệt).
- **Gate:** người dùng duyệt diff.
- **Khi fail:** người dùng yêu cầu sửa thêm → quay lại bước người dùng chỉ định, không commit tạm.
- **Evidence:** hash commit + message.

## Checkpoint

| Sau bước | Người duyệt xem gì | Chỉ đi tiếp khi |
|---|---|---|
| 5 | Giải thích root cause + evidence trích dẫn | Người dùng đồng ý root cause khớp evidence |
| 9 | Diff fix hoàn chỉnh (code + test) | Người dùng duyệt diff |

Commit/push/tag luôn qua `core:git-workflow` sau checkpoint cuối; agent không tự commit.

## Xử lý lỗi & rollback

Supervisor (session chính) kiểm `agent_result` của worker và giới hạn retry theo contract đầu ra (`core:principles`).

| Tình huống | Hành động |
|---|---|
| Baseline đỏ (Bước 1) | Build đỏ, hoặc test đỏ ngoài vùng bug → dừng `blocked`, báo người dùng; test đỏ trong vùng bug là bình thường và được ghi vào số mốc |
| Build fail | Chẩn đoán → sửa → build lại, tính vào bộ đếm 3 lần sửa thất bại của Bước 6; đủ 3 lần → `ask_user` |
| Test fail | Phân tích failure → sửa code (không xoá/nới test) → chạy lại, tính vào bộ đếm 3 lần sửa thất bại của Bước 6; đủ 3 lần → `ask_user` |
| Yêu cầu mơ hồ | Dừng, hỏi lại người dùng |
| Finding `blocker` | Chặn hoàn thành cho tới khi sửa hoặc người dùng chấp nhận rủi ro |
| Cấm: sửa khi chưa tái hiện được bug hoặc chưa có evidence mạnh | Từ chối sửa, quay lại Bước 3/4 thu thêm evidence |
| Cấm: chỉ sửa triệu chứng (che lỗi, không sửa nguyên nhân) | Từ chối, quay lại Bước 5 xác định lại root cause |
| Cấm: xoá/nới điều kiện test cho qua | Từ chối, quay lại Bước 6 sửa đúng code |
| Cấm: bỏ bước ⏸ hoặc Bước 8 vì bug "đã rõ" | Dừng, quay lại bước bị bỏ, chạy bước đó như thường, không nhận kết quả |
| Lần sửa thứ 3 thất bại (Bước 6, tổng qua mọi cạnh 6→5, 7→6, 8→6) | Dừng `ask_user`, không thử lần 4; hỏi câu hỏi kiến trúc: mỗi lần sửa lộ coupling/shared state mới không, cần refactor lớn không |
| Log tạm chưa gỡ (Bước 4) | Gỡ hết, kiểm lại gate diff sạch so với mốc đầu bước; không sang Bước 5 |
| Test đỏ lệch root cause (Bước 5) | Quay lại Bước 3 sửa test cho đỏ đúng lý do root cause đã xác nhận |
| Bug race/timing (Bước 3, 6) | Test chờ theo điều kiện, không sleep cứng, không nới timeout/retry; không tái hiện ổn định → hỏi người dùng |

Khi gặp tình huống lỗi theo bước mà bảng trên chưa nêu → đọc `references/error-matrix.md` (trường Khi fail của bước vẫn là nguồn chính).

- **Điều kiện dừng:** không tái hiện được bug sau khi hỏi lại người dùng; người dùng không đồng ý root cause
  sau nhiều vòng; finding `blocker` không sửa được trong phạm vi bugfix; người dùng không duyệt diff.
- **Rollback:** trước checkpoint commit, chưa có gì để rollback (chưa commit); nếu người dùng huỷ giữa
  chừng, xoá thay đổi chưa commit bằng thao tác git thủ công của người dùng (workflow không tự `reset --hard`).

## Definition of Done

- [ ] Baseline build/test đã đo, số mốc đã ghi — evidence: Bước 1
- [ ] Hành vi mong đợi vs thực tế + phía BE/FE ghi rõ — evidence: Bước 2
- [ ] Failing test tái hiện đúng bug — evidence: Bước 3
- [ ] ≥1 evidence gắn với lỗi, diff sạch so với mốc đầu bước (log tạm đã gỡ) — evidence: Bước 4
- [ ] Root cause được người dùng xác nhận — evidence: Bước 5
- [ ] Failing test chuyển xanh sau fix, session chính đã tự chạy lại oracle và ghi exit code — evidence: Bước 6
- [ ] Toàn bộ test suite pass (không regression) — evidence: Bước 7
- [ ] Người dùng đã duyệt diff và commit đã tạo — evidence: Bước 9
- [ ] Mọi gate có evidence `passed`
- [ ] 0 finding `blocker`

## Report cuối

Trả về đúng khối sau; mục nào không chạy được ghi `status: not_run` kèm `reason`.

```yaml
workflow_result:
  workflow: workflow-bugfix
  status: completed        # completed | failed | blocked | misrouted
  summary: "<1–3 câu>"
  changes: { added: [], modified: [], deleted: [] }
  validation:
    - command: "<lệnh>"
      exit_code: 0
      status: passed       # passed | failed | not_run
      summary: "<số liệu>"
      reason: ""
  findings: []             # severity, category, location, evidence, impact, recommendation, confidence
  remaining_risks: []
  docs_updated: []
  next_actions: []
```
