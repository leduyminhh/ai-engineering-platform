# Vòng task — giao thức từng task

Session chính chạy giao thức này cho từng task của `plan.md`, lần lượt, không song song trong cùng một cây làm việc.
Định dạng trường (`agent_result`, `spec_verdict`, `tdd`, finding, `rulings`) theo contract đầu ra (`core:principles`); luật của session chính ở `output-contract.md`.
Mọi lệnh chạy từ gốc project, gọi thẳng `node <thư mục skill plan-execution>/scripts/<script>.mjs …` (không prefix `cd … &&`, không bọc PowerShell: quyền `Bash(node *)` theo mẫu lệnh sẽ không khớp); đường dẫn
`plan.md` tương đối theo gốc project (script tự tính workspace `.aip/` từ plan).

Vòng task chia làm bốn file; đọc `task-loop.md` trước, phần còn lại đọc khi đến bước tương ứng:

| Bước hoặc tình huống | Mục | File |
|---|---|---|
| Trước Task 1; bước 1–9 của một task; cỡ task; gom task nhỏ; review cuối | Rà plan trước khi chạy; Các bước của một task; Việc phát sinh ngoài plan; Cỡ task và review từng task; Gom task nhỏ; Review cuối và các điểm cố định | `task-loop.md` |
| Bước 7–8 của task: xếp finding, sửa, re-review; hết vòng 3; loại dừng | Nhận review; Vòng sửa; Breaker và `Ruling:` | [task-loop-review.md](task-loop-review.md) |
| Request chia part; part bị vướng | Chế độ part; Part vướng | [task-loop-parts.md](task-loop-parts.md) |
| Sau mỗi dòng `Task <n>: complete`; bước 9 ghi dòng ledger | Báo tiến độ; Ledger | [task-loop-ledger.md](task-loop-ledger.md) |

## Mục lục

- Rà plan trước khi chạy
- Các bước của một task
- Việc phát sinh ngoài plan
- Cỡ task và review từng task
- Gom task nhỏ
- Review cuối và các điểm cố định

## Rà plan trước khi chạy

Một lượt đọc `plan.md` trước Task 1, ghi kết quả vào ledger bằng một dòng `Ruling:` nếu có quyết định:

- Chỉ xét task có `**Interfaces:**` nối nhau (`Produces` của task A là `Consumes` của task B) hoặc cùng sửa một file:
  tên, kiểu, chữ ký phải khớp từng ký tự; lệch thì phán một hướng và ghi `Ruling:`.
- Không có task nào chung interface hay file → không cần ghi gì thêm.
- Soát quyết định plan còn `để ngỏ` (lựa chọn giữa hai cách, giá trị chưa chốt) mà implementer sẽ phải hỏi; gom vào `thẻ Cách thực thi` trước Task 1, không thêm điểm dừng, tôn trọng trần `4 câu` của [ask-user.md](ask-user.md). Sau thẻ đó, `` `blocked` `` của implementer được trả lời bằng `` `Ruling:` `` trừ `sáu loại dừng` ở "Ranh giới an toàn" của `SKILL.md`.
- Bước rà này không thay `check-request.mjs`; plan còn cảnh báo ngoài W9 và W11 của năng lực chỉ khai `thêm` mà chưa có `docs/specs/<năng-lực>/spec.md` (skill `branch-finish` tạo spec ở bước gộp) thì quay lại `engineering-plan-writing`.

## Các bước của một task

1. **Ghi BASE** bằng `git rev-parse HEAD` trước khi giao việc. Không dùng `HEAD~1`. Mất BASE sau khi compact thì lấy
   `<b>` của dòng `Task <n-1>: complete` gần nhất (hoặc `<hash>` của dòng `Task <n>: start` gần nhất) trong ledger và đối chiếu `git log`. Ghi ngay vào ledger
   `Task <n>: start (base <hash>)` (`<hash>` = BASE); dòng này cho `aip status` biết task đang chạy và là mốc để dựng lại BASE.
2. **Cắt brief**: `node <thư mục skill plan-execution>/scripts/task-brief.mjs <plan.md> <n>` ghi `task-<n>-brief.md` vào workspace `.aip/` của plan và in đường
   dẫn. Brief là nguyên văn mục `### Task <n>`; không tóm tắt lại, không chép nội dung task vào context của session chính.
3. **Giao việc** theo `kind` (chuỗi agent: [kinds.md](kinds.md)) bằng mẫu `prompts/implementer.md`. Prompt giao việc
   chỉ gồm một dòng bối cảnh, đường dẫn brief, `Produces` của task trước mà task này dùng, và model; không dán lịch sử
   hội thoại. Task `DOCS` giao `general-purpose` với `model: haiku`; task `TOOLING` do session chính tự làm theo brief, rồi ghi báo cáo `task-<n>-report.md` dạng `agent_result` (`status`, `summary`,
   `changes`, `validation`; task TDD `có` thêm `tdd.red`/`tdd.green`) vào cùng thư mục workspace `.aip/` với brief. Mỗi mục `changes.added/modified/deleted` là đúng một đường dẫn tương đối, không chú thích, không glob, không commit hash; mô tả đưa vào `summary` (contract, mục "Khoá bỏ được").
4. **Nhận `agent_result`**: session chính lưu nguyên văn vào `<workspace>/task-<n>-report.md` (workspace `.aip/` của plan, như bước 2), rồi chạy `node <thư mục skill plan-execution>/scripts/result-check.mjs <workspace>/task-<n>-report.md --role implementer --plan <plan.md> --task <n>` (không có `plan.md` thì thay `--plan` và `--task` bằng `--tdd` khi task là TDD `có`). Task `TOOLING` do session chính làm chạy `--role worker` với cùng cờ, vì contract miễn `assumptions` cho vai này. Luật ở `not_run` không tính là đạt. `violations` không rỗng là đầu ra hỏng; luật và cách đọc JSON ở `output-contract.md` (mục "Kiểm bằng script"), không chép lại ở đây. Task TDD `có` (dòng `**TDD:**` trong brief; thiếu dòng thì theo dòng `Kiểm thử:` của prompt giao việc: `TDD` thì `BE`, `TOOLING` và `FE-INT` là `có`, `không viết test` thì mọi task là `không` (cỡ thay đổi nhỏ không có plan: không dùng `--tdd`), vắng thì chỉ `BE` là `có`): thiếu
   `tdd.red`/`tdd.green` là đầu ra hỏng; task `không` không bị đòi `tdd`. Task `TOOLING` TDD `có` do session chính làm:
   thiếu `tdd.red`/`tdd.green` trong `task-<n>-report.md` là hỏng. Ánh xạ trạng thái:
   - `completed` và `remaining_risks` rỗng → qua bước 5.
   - `completed` kèm `remaining_risks` → xong kèm lo ngại: đọc từng lo ngại; liên quan đúng/phạm vi thì xử lý trước khi
     review, không thì chuyển cho reviewer.
   - `blocked` kèm `questions[]` → session chính thử trả lời từ spec/plan/design; trả lời được thì gửi lại câu trả lời
     (ghi `Ruling:` nếu là quyết định), không hỏi người dùng. Chỉ hỏi người dùng khi thuộc loại dừng bên dưới. Blocked vì
     thiếu file trong `**Files:**`: mở rộng theo đúng hai loại của mục "Nhận review" (đoạn sau ba nhóm). File thuộc phía
     khác (backend/frontend) hay repo khác, hoặc nằm ngoài hai loại nhưng phải sửa để phía gọi giữ hành vi: theo mục "Việc
     phát sinh ngoài plan". File còn lại ngoài hai loại là đổi hành vi ngoài AC, đi thẻ G3.
   - `failed` → đừng bắt cùng agent thử lại y nguyên: đổi bối cảnh, tách task nhỏ hơn hoặc dùng agent mạnh hơn; vẫn không
     được thì coi như plan hỏng cho task đó.
5. **Kiểm chứng của session chính**: tự chạy lệnh test nêu trong task (chỉ test hẹp, không chạy full suite ở từng task)
   và so với `Expected:` của plan; báo cáo "xanh" của agent chỉ là đầu vào, không phải bằng chứng.
6. **Commit**: session chính gọi công cụ Skill `core:git-workflow` trước commit đầu của phiên (gọi lại sau compact; nhắc tên skill không thay cho lời gọi), rồi commit sau mỗi task theo skill đó; agent không tự commit. Một task có ≥ 1 commit; vòng
   sửa sinh thêm commit, không amend hay squash. Ghi `head` = `git rev-parse HEAD` sau commit.
   Task `TOOLING` TDD `có` do session chính làm: commit test đỏ riêng trước (`test(<scope>): …`, chỉ stage file test),
   rồi commit code xanh; reviewer kiểm thứ tự và file của từng commit qua mục Commits của review package. Hook pre-commit của repo chặn commit
   đỏ thì ghi `Ruling:` (nêu hook chặn) và gộp thành một commit, bằng chứng đỏ vẫn đi vào dòng ledger ở bước 9.
7. **Task review**: `node <thư mục skill plan-execution>/scripts/review-package.mjs <BASE> <head> --plan <plan.md>`
   (luôn có `--plan` để package ghi vào workspace `.aip/` của plan, đã được git bỏ qua, và script in đường dẫn; diff không
   đổ vào context của session chính), rồi gọi
   `backend-reviewer`/`frontend-reviewer` (task `DOCS`: `general-purpose` nạp skill review phù hợp; task `TOOLING`: xem câu cuối bước này) bằng
   `prompts/task-review.md`. Reviewer trả **cả hai**: `spec_verdict` (Missing / Extra / Misunderstood) và finding chất
   lượng; thiếu một trong hai là đầu ra hỏng. Task có chuỗi hai agent (vd FE-UI) chỉ review một lần, sau cả hai. Task `TOOLING` review bằng `general-purpose` không nạp skill domain, tiêu chí là `prompts/task-review.md`; đưa reviewer đường dẫn `<workspace>/task-<n>-report.md` (bước 3) cùng review package. Session chính lưu nguyên văn `agent_result` của reviewer vào `<workspace>/task-<n>-review-<vòng>.md` (`<vòng>` như bước 8) và chạy `result-check.mjs` theo contract: `--role task-review --implementer-report <workspace>/task-<n>-report.md` ở lần review đầu. Ở re-review, session chính trước hết lưu `agent_result` của vòng sửa vào `<workspace>/task-<n>-fix-<vòng>-report.md` (chạy `result-check.mjs` với `--role implementer`, task `TOOLING` dùng `--role worker`, KHÔNG kèm `--plan --task` vì `tdd-required` chỉ áp cho báo cáo đầu của task; báo cáo chỉ gồm giả định mới của vòng sửa), rồi mới giao re-review và chạy `--role re-review --findings <k> --implementer-report <workspace>/task-<n>-fix-<vòng>-report.md` (`<k>` là số finding đã giao cho vòng sửa, đánh số trong prompt re-review, không phải tổng finding của lần review trước).
8. **Xử lý kết quả review**: `violations` của `result-check.mjs` (bước 7) không rỗng là đầu ra hỏng, giao lại theo mục "Kiểm bằng script" của `output-contract.md`. `spec_verdict: cannot_verify` do session chính giải quyết (đọc code, chạy lệnh) rồi mới
   tiếp. Trong `assumption_review[]`, mục `wrong` được xử lý như finding đi kèm nó, mục `unverifiable` như `cannot_verify` (session chính kiểm, không đoán); giả định `wrong` mà hướng đã duyệt ở G1 dựa vào là loại dừng 6. Xếp từng finding theo mục "Nhận review". Chỉ finding `blocker`/`major` trong phạm vi hoặc `spec_verdict` khác `compliant` mới vào vòng sửa; `minor`/`nit` ghi vào
   ledger dạng `minor (deferred): <finding> — task <n>` để chuyển cho review cuối. Sau mỗi lần review (task review, rồi
   mỗi re-review) ghi `Task <n>: review <vòng> <spec_verdict> <blocker>/<major>/<minor>` (`<vòng>` đếm lần review của task
   từ 1; `spec_verdict` ∈ `compliant` | `issues` | `cannot_verify`; ba số là số finding trong phạm vi còn mở theo severity; finding ngoài AC đã ghi `Ruling:` hoặc `minor (deferred)` không tính). Mục plan bắt buộc mà thiếu vẫn là
   `major`; vi phạm AC hay tiêu chí đã duyệt cũng là `major` trở lên, reviewer xếp `minor` thì session chính nâng lên trước khi ghi `minor (deferred)`. Không tự sửa finding: sửa do agent, trừ task `TOOLING` do session chính sửa (re-review vẫn do agent).
9. **Ghi ledger** khi task kết thúc, với `<a>` = BASE và `<b>` = `head` cuối cùng, và chỉ khi đã có evidence test:
   - review sạch (`review clean` = `spec_verdict: compliant`, hoặc `cannot_verify` session chính đã giải quyết ở bước 8 mà không ra lệch, và không còn finding `blocker`/`major` mở **trong phạm vi**; các dòng `minor (deferred)` của task đứng trước dòng `complete`; task `TOOLING` TDD `có`: mẫu ở gạch cuối): `node <thư mục skill plan-execution>/scripts/ledger.mjs <plan.md> "Task <n>: complete (commits <a>..<b>, review clean)"`;
   - qua breaker (còn finding mở sau vòng 3, đã phán hết): các dòng `Ruling:` của task đứng trước, rồi
     `Task <n>: complete (commits <a>..<b>, <k> ruled)` với `<k>` là số finding đã phán. Không có dòng complete thì lần
     làm tiếp sẽ làm lại task, nên task chưa bao giờ kết thúc mà thiếu dòng này;
   - task `TOOLING` TDD `có` do session chính làm: dòng có dạng
     `Task <n>: complete (commits <a>..<b>, review clean|<k> ruled, red: <lệnh> exit <n khác 0>, tests: <lệnh> exit 0)`.
     `ledger.mjs` từ chối (exit 2, không ghi) dòng của task này thiếu `red: <lệnh>` hoặc `tests: <lệnh> exit 0`, hay kèm exit khác 0 ngoài `red:`. Ở chế độ inline, dòng theo `inline.md` (bước 6).
   - task thuộc phía `không viết test` (brief có dòng `**Kiểm thử:** không viết test`; cỡ thay đổi nhỏ không có plan: dòng `Kiểm thử:` của prompt giao việc là `không viết test`): chuỗi `FE-UI` bỏ `frontend-test-writer` (xem `kinds.md`), không task nào cần `red:`, và dòng `Task <n>: complete` ghi thêm `tests: <lệnh kiểm có sẵn> exit 0` (build, lint hoặc suite hiện có; `ledger.mjs` chỉ bắt buộc ở task inline); dòng cỡ nhỏ cũng thêm `, tests: <lệnh> exit 0` trước dấu `)`.

## Việc phát sinh ngoài plan

Đang chạy request mà phải sửa code không task nào phủ (gồm phía gọi API như frontend), và không thuộc trường hợp mở rộng
`**Files:**` cho file cùng phía trong cùng repo (mục "Nhận review" của `task-loop-review.md`): thêm `### Task <n>` có
`**Kind:**` và `**Files:**` (đủ trường như mẫu task của plan) vào `plan.md`, rồi chạy vòng task theo cách chạy hiện hành.
Không sửa ngoài vòng task và không giao `general-purpose` cho việc đó; người làm vẫn theo [kinds.md](kinds.md).
Task mới thuộc phía (backend hay frontend) chưa có giá trị Kiểm thử và ledger thiếu `Ruling: kiểm thử` cho phía đó thì hỏi trước khi giao, theo mục "Câu Kiểm thử theo phía" của `ask-user.md`.

Xét theo thứ tự, dừng ở dòng đầu khớp:

- `design.md` hay `requirement.md` ghi `không sửa` mà thực tế phải sửa: giả định đã duyệt bị bác (loại dừng 6), hỏi người dùng.
- Thêm hay đổi hành vi ngoài AC: không thêm task, đi thẻ G3 theo `task-loop-review.md`.
- Ở repo khác chưa có part: thuộc loại dừng "tác động ngoài repo", hỏi người dùng một lần trước khi thêm part hay tạo nhánh ở repo đó.
- Còn lại (cùng repo hoặc repo đã có part), khi việc đó nằm trong AC đã duyệt, hoặc cần để phía gọi giữ hành vi khi thay đổi
  contract đó đã có trong AC hay design đã duyệt: thêm task, ghi `Ruling:`, không hỏi. Câu Kiểm thử ở trên vẫn áp dụng.

Trong part, worker hay phiên part không tự thêm task: trả `blocked` kèm `questions[]`; phiên gốc ghi task vào plan của part
giữ repo và phía đó rồi giao lại. Repo đã có part mà không part chưa `merged` nào giữ phía đó: phiên gốc thêm part mới cho
repo đó vào `## Bảng part` kèm `parts/<nn>-<part-slug>/plan.md`, khai Phụ thuộc vào part làm phát sinh việc, ghi `Ruling:`.

Không có `plan.md` (cỡ "thay đổi nhỏ"): ghi task dưới `## Task phát sinh` ở cuối `requirement.md`, `<n>` là số kế sau task id
lớn nhất đang có (tính cả task id ở mục "Cỡ thay đổi nhỏ" của `startup-details.md` và các task đã thêm), ghi rõ `**TDD:**`
theo dòng `Kiểm thử:` và Kind (dòng của phía task: `Kiểm thử BE:`, `Kiểm thử FE:`, vắng thì dòng chung), và truyền đường dẫn file `requirement.md` (không phải thư mục request) cho `task-brief.mjs`,
`ledger.mjs`, `review-package.mjs`.

## Cỡ task và review từng task

Cỡ suy ra từ `**Kind:**`, TDD hiệu lực (dòng `**TDD:**` của brief, đã tính header `**Kiểm thử:**`) và `**Files:**` của task, không cần trường mới trong plan. Lý do: task Nhỏ (giao diện thuần, tooling hoặc tài liệu, ít file, không TDD, không đường dẫn nhạy cảm) ít rủi ro hơn chi phí một lượt review riêng, nên dồn về review cuối toàn nhánh; cách đọc từng điều kiện nằm ở [task-size.md](task-size.md).

- **Nhỏ** khi đủ cả bốn: (1) `Kind` là `FE-UI`, `TOOLING` hoặc `DOCS`; (2) TDD hiệu lực `không` (dòng `**TDD:** không` của brief); (3) không quá 5 file production; (4) `**Files:**` không có đường dẫn migration, auth/phân quyền, secret/credential, CI hoặc hook, và task không đổi contract API hay schema.
- **Nhỏ theo diff** là nấc xếp cỡ trước khi làm, đọc từ plan: `Kind` là `BE` hoặc `FE-INT`, TDD hiệu lực `không` (kể cả phía của task chọn `không viết test`), không quá 3 file production (không đếm dòng `Test:`), `**Files:**` không có đường dẫn nhạy cảm ở điều kiện (4) và task không đổi contract API hay schema; tổng dòng thêm cộng xoá không quá 80 dòng chỉ kiểm sau commit (đối chiếu sau commit bên dưới); ngưỡng 80 là [Unverified], lấy từ một run thật ở project khác.
- **Lớn** là mọi task còn lại: `BE`/`FE-INT` ngoài Nhỏ theo diff, `DB`, `CT`, `E2E`, mọi task có TDD hiệu lực `có` (dòng `**TDD:** có` của brief), hoặc task chạm đường dẫn nhạy cảm ở điều kiện (4). Task Lớn đi vòng đầy đủ như các mục trên (implementer, task review, vòng sửa).
- **Vừa** là các task nhỏ liên tiếp gom thành cụm theo mục "Gom task nhỏ" bên dưới; task thuộc sàn không vào cụm. Cụm gồm toàn task Nhỏ vẫn là Nhỏ (không review cụm, chỉ chịu review cuối).

Khoá `Review từng task` trong mục `## Review` của `project-knowledge/quality-bar.md` (`chỉ cuối`, `theo cỡ`, `mọi task`; thiếu khoá thì lấy `theo cỡ`) đổi cách xếp cỡ:

- **`theo cỡ`** (mặc định): xếp như các mục Nhỏ, Lớn và Vừa ở trên.
- **`mọi task`**: mọi task là Lớn; không có cỡ Nhỏ (kể cả Nhỏ theo diff) và không gom cụm, mỗi task review riêng, nên đối chiếu sau commit không áp dụng.
- **`chỉ cuối`**: trước khi làm, chỉ sàn là Lớn; mọi task ngoài sàn xếp Nhỏ, không xét điều kiện cỡ Nhỏ (kể cả `BE` có TDD hiệu lực `không`) và không áp ngưỡng 80 dòng. Đối chiếu sau commit vẫn áp dụng nhưng chỉ kiểm file ngoài `**Files:**` và đường dẫn nhạy cảm: task Nhỏ lệch ở hai điểm này vẫn bị nâng lên Lớn.
- **Sàn** (mọi giá trị, kể cả `chỉ cuối`): task đụng đường dẫn nhạy cảm ở điều kiện (4), hoặc task có TDD hiệu lực `có`, luôn review từng task và không vào cụm gom; `chỉ cuối` không hạ các task này xuống Nhỏ.

Đường một lượt ([task-size.md](task-size.md), mục "Đường một lượt"): task đạt điều kiện thì không giao task review, không re-review, ghi dòng ledger `` `Task <n>: complete (commits <a>..<b>, review gộp)` `` và chỉ chạy một lượt review độc lập (lượt gộp ở `prompts/final-review.md`) sau commit cuối. Đây là ngoại lệ của sàn TDD `có` (lượt gộp đọc cùng dải diff, ADR-0010 của repo aip); khoá `Review từng task` = `mọi task` thì không áp đường một lượt. Task `TOOLING` TDD `có` do session chính làm thì dòng `complete` vẫn kèm `red:`/`tests:` như bước 9.

Task cỡ Nhỏ bỏ task review và vòng sửa, chỉ chịu review cuối toàn nhánh; implementer, brief, commit và ledger giữ nguyên. Phạm vi: các chế độ còn review từng task (tuần tự không part; part chạy Phiên riêng (`partRunner: session`), Tuần tự trong session gốc hoặc Subagent + review từng task, song song (`partRunner: subagent`)). Cỡ Nhỏ, sàn review và gom task nhỏ áp cho part `subagent` có review như vòng task thường. Chỉ chế độ inline và part của chế độ điều phối part (`orchestrator.md`, `dispatch.mjs consume`), trừ part frontend (root lái, review từng task), giữ nguyên vì giao cả part cho một worker, bỏ review từng task; ở các chế độ này sàn không thêm lượt review từng task, review cuối toàn nhánh đọc kỹ diff các task thuộc sàn.

**Đối chiếu sau commit.** Với task cỡ Nhỏ (`theo cỡ` và `chỉ cuối`), ngay sau commit session chính chạy `git diff --name-only <BASE>..HEAD` và so với `**Files:**` của task:

- Có file ngoài `**Files:**`, hoặc một file chạm đường dẫn nhạy cảm của điều kiện (4): nâng task lên cỡ Lớn, giao task review thường theo các bước trên (không ghi dòng cỡ nhỏ).
- Task Nhỏ theo diff (không áp cho `chỉ cuối`): chạy thêm `git diff --numstat <BASE>..HEAD`; tổng thêm cộng xoá của file production không quá 80. Vượt 80, hoặc có file ngoài `**Files:**`, đường dẫn nhạy cảm hay file nhị phân (numstat in `-` thay cho số dòng): nâng lên Lớn và giao task review thường ngay. Cách đọc ở [task-size.md](task-size.md).
- Không lệch: ghi dòng `Task <n>: complete (commits <a>..<b>, review cuối — cỡ nhỏ)` và sang task kế; final-review đọc kỹ diff các task ghi `cỡ nhỏ`.

## Gom task nhỏ

Nhiều task nhỏ liên tiếp (nội dung không cần giống nhau) giao từng task, đo sau mỗi commit và chỉ review một lần ở cuối cụm như một đơn vị. Cụm là các task liên tiếp thỏa đủ:

- cùng part, cùng `Kind` và cùng tầng (lớp kiến trúc: domain, application, adapter; phía FE: hook, store, container; không xác định được tầng thì coi là khác tầng);
- TDD hiệu lực `không` và không thuộc sàn: task TDD hiệu lực `có` hoặc chạm đường dẫn nhạy cảm không vào cụm, review từng task ở mọi giá trị của khoá `Review từng task`;
- tổng dòng đổi không quá 150 dòng, đo sau commit (cách đo ở [task-size.md](task-size.md)); ngưỡng 150 là [Unverified], lấy từ một run thật ở project khác.

Task khác part, `Kind` hoặc tầng bắt đầu cụm mới; khoá `mọi task` không gom. Một lần task review cho khoảng từ BASE của task đầu cụm tới head của task cuối cụm; brief vẫn liệt kê từng file và reviewer kiểm **mỗi file có hunk tương ứng**, file nào không có hunk là `Missing`. Ledger vẫn ghi một dòng `Task <n>: complete` cho từng task. Tổng đo sau commit vượt 150: đóng cụm ở task vừa xong và review ngay đơn vị đã có, không thêm task kế vào cụm. Cụm toàn task Nhỏ: bỏ review cụm, đối chiếu `git diff --name-only <BASE>..HEAD` với hợp các `**Files:**` của cụm, rồi ghi dòng `review cuối — cỡ nhỏ` cho từng task.

## Review cuối và các điểm cố định

- Sau task cuối, một lần review toàn nhánh (`MERGE_BASE..HEAD`) theo `prompts/final-review.md`: session chính lưu `agent_result` của reviewer vào `<workspace>/final-review-<vòng>.md` và chạy `result-check.mjs` với `--role final-review`; re-review của review cuối chạy `--role re-review` như bước 7. Reviewer chạy `model: opus`; review cuối toàn nhánh luôn chạy, ở mọi giá trị của khoá `Review từng task`.
  `engineering-quality-auditor` chạy ở bước này khi `Auditor ở review cuối` là `bật` (mặc định), không chạy theo task; `tắt` bỏ auditor và không tính là bỏ review cuối. Chỉ một lần sửa cho toàn bộ finding và một
  lần re-review có phạm vi; phần còn lại trình người dùng ở bước kết thúc nhánh, không có làn sửa thứ hai.
- **Công cụ quét ở review cuối:** khi `Công cụ quét ở review cuối` là tên công cụ, reviewer của review cuối chạy lệnh trong `project-knowledge/quality-bar.md`, mục `## Lệnh kiểm`, có `Phạm vi` `toàn project` và tên công cụ trong cột Lệnh (so không phân biệt hoa thường; lint và build không tính). Không có dòng nào khớp thì reviewer ghi `chưa quét` vào `remaining_risks` của `agent_result`; nhiều dòng thì chạy tất cả. Giá trị `tắt` thì không chạy.
- Full suite của mọi component bị chạm chạy **một lần** sau vòng sửa cuối, không chạy ở từng task. Chế độ part chạy thêm full suite của component bị chạm và component phụ thuộc sau mỗi merge part (mục "Chế độ part"), ngoài lần cuối này.
- Không có tool subagent, người dùng nói rõ chạy inline, hoặc chọn Inline ở thẻ Cách thực thi: làm theo `inline.md` (session chính làm mọi task, review cuối thay
  review từng task).
