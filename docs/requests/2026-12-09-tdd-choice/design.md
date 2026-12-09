# Thiết kế: gate Kiểm thử chung (TDD hoặc không viết test) cho mỗi request
- Ngày: 2026-12-09
- Trạng thái: approved — người dùng duyệt G1 ngày 2026-12-09, gồm 10 quyết định của agent và đề xuất của 4 câu hỏi mở; plan viết sau đó
- Requirement: không có

## Vấn đề và lý do
Hiện trạng đã kiểm trong code (2026-12-09):
1. **Không có công tắc chung.** Mỗi task trong plan có dòng `**TDD:** có | không — <lý do>`; thiếu dòng thì mặc định theo kind (`BE` = có, kind khác = không). Muốn đổi cho cả request phải sửa từng task (`plan-structure.md`, mục "Trường TDD"; `effectiveTdd` trong `task-brief.mjs`).
2. **Frontend không chọn được TDD.** `check-request.mjs` đặt `TDD_ALLOWED_KINDS = ['BE', 'TOOLING']`; `FE-UI` và `FE-INT` ghi `có` bị W21, test luôn viết sau (`frontend-implementer` không viết test, `frontend-test-writer` viết sau trong cùng task; `frontend-data-integrator` chỉ ghi "chưa có test msw" vào `remaining_risks`).
3. **Agent tự đặt giá trị TDD khi viết plan**, người dùng chỉ thấy lúc đọc plan ở G2. Không có câu hỏi nào về TDD: thẻ quality-bar chỉ hỏi lệnh kiểm và review (`quality-bar-setup.md`).

Yêu cầu bổ sung của người dùng (2026-12-09, giữa phiên): chuẩn hoá luồng viết test thành **một gate chung** hỏi chốt có thực thi TDD không; **gọi thẳng skill thì viết test**; **không chọn TDD thì chạy spec/plan mà không viết test nào**. Thiết kế này thay phương án công tắc ba tầng (project / request / task) của bản nháp đầu bằng gate hai giá trị theo request.

## Quyết định đã chốt
Người dùng đã trả lời ba câu hỏi (2026-12-09):
1. **Nghĩa của "không":** không viết test nào. Bỏ bước đỏ trước, bỏ `frontend-test-writer` và E2E, bỏ gate "mỗi AC ≥ 1 test"; chỉ chạy lệnh kiểm có sẵn (build, lint, suite hiện có).
2. **Vị trí gate:** mỗi request, trước khi lập plan (câu trong tin nhắn gom của Bước 2 `workflow-feature`, và thẻ của `plan-execution` chạy độc lập). Giá trị ghi vào đầu `plan.md`.
3. **Bugfix không bị gate chi phối:** `workflow-bugfix` giữ test tái hiện đỏ ở Bước 3 và regression test theo `AGENTS.md`.
4. Gọi trực tiếp skill (`engineering-tdd`, `backend-testing`, `frontend-testing`) thì viết test như hiện nay, không hỏi gate (lời người dùng).

## Quyết định của agent
Người duyệt G1 chốt lại các dòng này.
1. **Dòng ghi gate:** `**Kiểm thử:** TDD` hoặc `**Kiểm thử:** không viết test — <lý do>` ở phần header của `plan.md` (cạnh `**Goal:**`), không ở `design.md`. Lý do: `task-brief.mjs`, `result-check.mjs`, `ledger.mjs`, `check-request.mjs` đều đã đọc `plan.md`. Request chia part: chép vào mỗi plan part, như Global Constraints.
2. **Ghi lại ở design:** `design.md` có dòng `Kiểm thử: <giá trị>` ở `## Quyết định đã chốt` để người đọc G1 thấy; `engineering-plan-writing` chép sang header plan. Thiếu dòng này (bugfix, plan cũ) thì không ghi header, chạy như cũ.
3. **Ba trạng thái, không phải hai:** header vắng = hành vi cũ (`theo kind`); `TDD` = test đỏ trước cho mọi task logic; `không viết test`. Lý do: plan cũ phải chạy y như hiện nay (AC4.1).
4. **Ưu tiên khi nhiều tầng cùng khai:** header `không viết test` thắng mọi dòng `**TDD:**` của task (người dùng đã chọn rõ; task ghi `có` thì W31). Với header `TDD` hoặc vắng, dòng `**TDD:**` của task thắng như cũ (`không — <lý do>` vẫn là ngoại lệ, G2 là sự đồng ý).
5. **Tập kind "logic":** `BE`, `TOOLING`, `FE-INT`. `FE-UI` không bao giờ là TDD (đỏ vì thiếu import component, trái `engineering-tdd`; chuỗi agent của nó tách implementer và test-writer). `E2E`, `DB`, `CT`, `DOCS` không đổi.
6. **Lý do bắt buộc của `không viết test`:** gate ghi sẵn `người dùng chọn không viết test ở gate Kiểm thử (<ngày>)` nếu người dùng không nhập lý do riêng qua `Other`, để dòng luôn có lý do không rỗng như dòng task.
7. **Plan cũ chạy độc lập:** `plan-execution` hỏi thẻ Kiểm thử một lần khi plan thiếu header và ledger chưa có `Ruling: kiểm thử`; lựa chọn đầu `giữ như plan (Recommended)` ghi `Ruling: kiểm thử — giữ như plan` vào ledger. Đã chọn `TDD` hoặc `không viết test` thì ghi header vào `plan.md` và commit `docs(plan): ...`.
8. **Thứ tự ưu tiên khi thiếu chỗ trong một lần hỏi (tối đa 4 câu):** câu Kiểm thử > Q1 (lệnh) > câu Review gộp. Câu bị bỏ thành quyết định của agent theo `ask-user.md` quy tắc 2.
9. **Không thêm mục `## TDD` vào `quality-bar.md`** và không đổi `review-package.mjs`. Gate theo request đã chốt; thêm cấu hình cấp project là yêu cầu khác.
10. **Version:** `core` 1.45.6 → 1.46.0; `engineering` 2.20.0 → 2.21.0; `frontend` 1.18.13 → 1.19.0; `workflows` 3.23.1 → 3.24.0 (xem "Rủi ro" về xung đột số version).

## Hướng đã cân nhắc
- **A. Gate hai giá trị theo request, ghi header plan (chọn).** Một câu, người dùng thấy và chốt trước khi plan được viết; script đọc một dòng; plan cũ không đổi. Đánh đổi: hỏi ở mỗi request ngay cả project luôn trả lời giống nhau.
- **B. Cấu hình cấp project ở `quality-bar.md` (loại).** Hỏi một lần, nhưng người dùng đã chọn theo request; file có sẵn không được hỏi lại nên project cũ không bao giờ thấy câu hỏi.
- **C. Ba tầng project / request / task với ba giá trị (`theo kind`, `mọi task logic`, `tắt`) (loại, bản nháp đầu).** Linh hoạt nhưng nhiều chỗ đọc và đổi `review-package.mjs`; không khớp yêu cầu "một gate chung".

## Tiêu chí chấp nhận
- [ ] **AC1.1** — Given `workflow-feature` luồng đầy đủ (không phải "rõ và nhỏ"), When Bước 2 gửi tin nhắn gom, Then tin nhắn có đúng một câu Kiểm thử với lựa chọn `TDD (Recommended)`, `Không viết test` và `Other`, kể cả khi `project-knowledge/quality-bar.md` đã có.
- [ ] **AC1.2** — Given tin nhắn gom không đủ chỗ cho cả câu Kiểm thử, Q1 và Q2/Q3 trong 4 câu, When thẻ quality-bar được ghép, Then câu Kiểm thử còn nguyên, Q2 và Q3 gộp thành một câu `Review` rồi thành quyết định của agent trước khi Q1 bị bỏ, và chỉ có một lần gọi công cụ hỏi.
- [ ] **AC1.3** — Given việc "rõ và nhỏ → làm thẳng" hoặc `workflow-bugfix` (mọi cỡ), When luồng chạy, Then không có câu Kiểm thử và `git diff master --name-only` không chứa `workflows/bugfix/`.
- [ ] **AC1.4** — Given `plan-execution` chạy độc lập, `plan.md` thiếu dòng `**Kiểm thử:**` và ledger thiếu `Ruling: kiểm thử`, When bắt đầu thực thi, Then thẻ Kiểm thử hỏi trước thẻ Cách thực thi với `giữ như plan (Recommended)`, `TDD`, `Không viết test`; câu trả lời ghi header hoặc `Ruling:`, và lần chạy kế không hỏi lại.
- [ ] **AC1.5** — Given người dùng gọi trực tiếp `engineering-tdd`, `backend-testing` hoặc `frontend-testing`, When skill chạy, Then skill viết test theo quy trình của nó và không hỏi gate; `engineering-tdd/SKILL.md` nêu điều này ở mục "Quan hệ với các skill khác".
- [ ] **AC2.1** — Given `plan.md` có header `**Kiểm thử:** TDD` hoặc `không viết test — <lý do>`, When `effectiveTdd` tính cho từng kind, Then kết quả theo bảng "Hiệu lực theo kind" (test tham số hoá đủ 8 kind × 3 trạng thái, chạy được bằng `node test/validate.mjs --only tdd-gate`).
- [ ] **AC2.2** — Given plan không có header `**Kiểm thử:**`, When chạy `task-brief.mjs`, `result-check.mjs`, `ledger.mjs`, `check-request.mjs`, Then đầu ra giống đầu ra trước thay đổi: các vector của `33-request-parts.pin.mjs` và `32-superpowers-gap.pin.mjs` giữ nguyên và brief sinh ra giống từng byte một bản golden lấy từ `master`.
- [ ] **AC2.3** — Given header `không viết test` và task ghi `**TDD:** có`, When cắt brief, Then brief có dòng `**Kiểm thử:** không viết test` và đúng một dòng `**TDD:** không`; `result-check.mjs` không đòi `tdd.red`/`tdd.green`; `ledger.mjs` không đòi `red:`.
- [ ] **AC2.4** — Given `check-request.mjs` đọc plan, When header sai giá trị hoặc `không viết test` thiếu lý do, Then báo W30; When header `không viết test` và có task `**TDD:** có`, Then báo W31; When task `FE-INT` ghi `**TDD:** có`, Then không báo W21, còn `FE-UI`/`E2E`/`DB`/`CT`/`DOCS` ghi `có` vẫn báo W21.
- [ ] **AC2.5** — Given plan (hoặc mọi plan part) có header `không viết test`, When `check-request.mjs` chạy với `--tests`, Then không báo W7, W8, W9 cho plan đó.
- [ ] **AC3.1** — Given task `FE-INT` có TDD hiệu lực `có`, When giao `frontend-data-integrator`, Then agent và skill `frontend-data-integration` nêu: tạo chữ ký rỗng trước rồi viết test hook/container (Testing Library, `renderHook`, msw) chạy thấy đỏ vì assertion (không phải lỗi import hay TypeScript), báo `tdd.red` (lệnh test hẹp theo dòng `fe` của `quality-bar.md`, exit khác 0, lý do) và `tdd.green` (cùng lệnh, exit 0).
- [ ] **AC3.2** — Given task `FE-INT` TDD `có` mà project thiếu vitest/jest hoặc msw, When agent chạy bước 0 dò stack, Then trả `status: blocked` kèm `questions[]`, không tự dựng khung test (cổng T1 của `frontend-testing`).
- [ ] **AC3.3** — Given chế độ `TDD` hoặc header vắng, When task `FE-UI` chạy, Then chuỗi `frontend-implementer` → `frontend-test-writer` → `frontend-reviewer` giữ nguyên và `frontend-implementer.md` vẫn nêu "không cần `tdd`" (pin của `31-workflow-self-sufficient`).
- [ ] **AC4.1** — Given header `không viết test`, When `engineering-plan-writing` lập plan, Then plan không có step viết test, không có dòng `Test:` trong `**Files:**`, không có task `E2E`, và `kinds.md` ghi chuỗi `FE-UI` = `frontend-implementer` → `frontend-reviewer` ở chế độ này.
- [ ] **AC4.2** — Given header `không viết test`, When review từng task và review cuối chạy, Then thiếu test không bị xếp `major`; gate "mỗi AC ≥ 1 test" của `workflow-feature` được miễn; `remaining_risks` của review cuối ghi `không có test mới theo gate Kiểm thử`; lệnh kiểm có sẵn vẫn chạy và dòng ledger vẫn có `tests: <lệnh> exit 0` (lệnh build, lint hoặc suite hiện có).
- [ ] **AC4.3** — Given sàn review "task `BE` có `**TDD:** có` luôn review từng task", When TDD hiệu lực thay đổi theo header, Then sàn đọc là "task có TDD hiệu lực `có`" ở `task-loop.md`, `task-size.md`, `quality-bar-setup.md` và `quality-bar.template.md`.
- [ ] **AC5.1** — Given thẻ G2, When người dùng được hỏi duyệt plan, Then tin nhắn trích dòng `**Kiểm thử:**` của plan (hoặc "không có: theo kind") và bảng task có cột TDD (giá trị hiệu lực, kèm lý do với dòng `không`).
- [ ] **AC6.1** — Given nội dung `core`, `engineering`, `frontend`, `workflows` đổi, When chạy `npm run build`, `node cli/lib/versions.mjs --lock` và `node test/validate.mjs --build --only versions`, Then version đúng như "Bản đồ file" và lock khớp; `description` của mọi skill và workflow không đổi, `test/routing/rank1.lock.json` không đổi.
- [ ] **AC6.2** — Given `SKILL.md` build của `workflow-feature`, When đo bằng `node -e` trên `build/claude/plugins/workflows/skills/workflow-feature/SKILL.md`, Then không quá 14.999 ký tự (`workflows/R32`).
- [ ] **AC6.3** — Given nhánh đã xong, When chạy `npm test` trên clone sạch của nhánh, Then không có ca đỏ mới so với `master`; ở worktree chỉ phép đỏ ca `P4e AC1.3` do `.claude/aip-gate.json` cục bộ (đã biết).

## Thiết kế

### A. Gate Kiểm thử
Một câu trong tin nhắn gom của Bước 2 (`workflow-feature`, theo `references/clarify.md`) và một thẻ của `plan-execution` chạy độc lập; mô tả câu hỏi và lựa chọn ở `ask-user.md`.

| Lựa chọn | Hệ quả hiển thị trong mô tả |
|---|---|
| `TDD (Recommended)` | Task logic (`BE`, `TOOLING`, `FE-INT`) viết test đỏ trước rồi code. `FE-UI`: test viết sau như hiện nay |
| `Không viết test` | Plan và spec chạy không viết test nào; chỉ chạy lệnh kiểm có sẵn; review cuối ghi rõ "không có test mới" |
| `Other` | Người dùng tự viết (vd lý do riêng cho `không viết test`) |

Không hỏi: "rõ và nhỏ → làm thẳng", `workflow-bugfix`, phiên part và subagent (đọc header trong plan part), skill gọi trực tiếp.

Thay đổi nhỏ (không có `plan.md`, brief là `requirement.md`): câu trả lời ghi thành dòng `Kiểm thử: <giá trị>` trong `requirement.md`; session chính chép giá trị đó vào dòng `Kiểm thử:` của prompt giao việc (`prompts/implementer.md`).

Thứ tự khi vượt 4 câu: xem "Quyết định của agent", dòng 8; sửa đoạn "Khi số câu vượt giới hạn" của `quality-bar-setup.md`.

### B. Header và hiệu lực theo kind
```
**Goal:** …
**Spec:** design.md
**Kiểm thử:** TDD
```
```
**Kiểm thử:** không viết test — người dùng chọn không viết test ở gate Kiểm thử (2026-12-09)
```

Hiệu lực theo kind (`effectiveTdd(taskText, mode)`):

| Kind | Header vắng (cũ) | `TDD` | `không viết test` |
|---|---|---|---|
| `BE` | có | có | không, không test |
| `TOOLING` | không | có | không, không test |
| `FE-INT` | không | có | không, không test |
| `FE-UI` | không (test-writer viết sau) | không (test-writer viết sau) | không, không test-writer |
| `E2E`, `DB`, `CT`, `DOCS` | không | không | không, không test mới |

Dòng `**TDD:**` của task: header `TDD` hoặc vắng thì dòng hợp lệ thắng (`có` chỉ với `BE`, `TOOLING`, `FE-INT`; `không — <lý do>` mọi kind). Dòng sai hoặc `có` ngoài tập thì rơi về cột tương ứng, như `effectiveTdd` hiện nay. Header `không viết test` thắng mọi dòng task.

Brief cắt bởi `task-brief.mjs`: giữ đúng một dòng `**TDD:**` hiệu lực. Chú thích sau giá trị: `(mặc định theo kind)` khi header vắng (không đổi byte nào), `(theo gate Kiểm thử)` khi do header. Header `không viết test` thêm dòng `**Kiểm thử:** không viết test` ngay sau heading task.

### C. Script
- `task-brief.mjs`: thêm `testMode(planText)` đọc dòng `**Kiểm thử:**` đầu tiên ngoài khối code, trước `### Task` đầu tiên; `effectiveTdd(taskText, mode = 'cũ')`; `TDD_KINDS` thêm `FE-INT`. Giá trị lạ → coi như vắng (W30 báo ở `check-request`). Cùng bộ vector với `check-request.mjs` như comment hiện có (test 33).
- `result-check.mjs` và `ledger.mjs`: đã có `planText`; gọi `effectiveTdd(taskText, testMode(planText))`. Không thêm kiểm "file test trong changes": `**Files:**` của plan `không viết test` không có `Test:` nên `changes-in-files` đã bắt file lạ.
- `check-request.mjs`: `TDD_ALLOWED_KINDS` thêm `FE-INT`; W30 (header sai giá trị hoặc thiếu lý do), W31 (header `không viết test` cộng task `**TDD:** có`); bỏ W7/W8/W9 cho plan `không viết test`.
- Không import chéo giữa hai skill (giữ comment hiện có); đồng bộ bằng vector chung.

### D. Frontend
- `FE-INT` được `có` (header `TDD` hoặc dòng task). Test hook/container bằng Testing Library + msw (`frontend-testing`, mục "Custom hook" và "Tầng chạm data"), tên test mang ID AC như `implementer.md` mục 4.
- Red/green đo bằng một lệnh test hẹp (một file test) lấy từ dòng `Phạm vi` `fe` của `quality-bar.md`; thiếu dòng thì dò theo `package.json` (`vitest`/`jest`). Red phải do assertion: tạo chữ ký rỗng (hàm trả giá trị ban đầu) trước khi viết test, giống cách `backend-implementer` tránh đỏ vì không biên dịch được. `result-check.mjs` chỉ kiểm khoá `tdd.red`/`tdd.green` có mặt; lý do đỏ do `task-review.md` kiểm (đã có dòng "Task TDD `có`: kiểm tdd.red/tdd.green").
- Brief của `frontend-data-integrator`: thêm nhánh "Task TDD `có`" vào mục Phạm vi/Quy trình của agent và vào skill `frontend-data-integration`; khoá `tdd` vào mục Report. Task `FE-INT` TDD `không` giữ nguyên.
- `frontend-implementer`, `frontend-test-writer`: không đổi nội dung (FE-UI giữ chuỗi cũ). Chế độ `không viết test` chỉ đổi điều phối ở `kinds.md`/`task-loop.md`: bỏ bước `frontend-test-writer`.

### E. Chế độ `không viết test` ở các tài liệu điều phối
- `engineering-plan-writing` (`plan-structure.md`): chép header; plan không có step viết test, không `Test:` trong `**Files:**`, không task `E2E`; `**Phủ AC:**` vẫn khai, AC được reviewer đối chiếu bằng đọc diff.
- `kinds.md`: bảng chuỗi agent thêm ghi chú theo chế độ; `FE-INT` ghi "TDD khi hiệu lực `có`".
- `task-loop.md`, `inline.md`, `task-size.md`: "TDD hiệu lực" thay cho "`BE` có TDD"; ledger inline vẫn ghi `tests:` với lệnh kiểm có sẵn.
- `prompts/implementer.md` mục 3: ba nhánh (TDD `có`, `không`, `không viết test`: không tạo file test, bỏ step viết test của brief). `prompts/task-review.md` và `final-review.md`: miễn kiểm test mới và gate "mỗi AC ≥ 1 test" khi `không viết test`; ghi `remaining_risks` đã nêu ở AC4.2.
- `ask-user.md`: hàng "Gate Kiểm thử" (đặt sau hàng G1, trước G2) và cột TDD ở bảng task của G2.
- `workflows/feature/WORKFLOW.md` Bước 2 và dòng Gate: sửa tối thiểu, chi tiết vào `references/clarify.md` và `references/task-loop.md`. Đo ký tự trước và sau khi build (AC6.2).

### F. Bản đồ file sẽ sửa
| File | Thay đổi | Đơn vị version |
|---|---|---|
| `core/skills/plan-execution/scripts/task-brief.mjs` | `testMode`, `effectiveTdd(taskText, mode)`, `TDD_KINDS` thêm `FE-INT`, dòng brief | core |
| `core/skills/plan-execution/scripts/result-check.mjs` | Truyền `mode` vào `effectiveTdd` | core |
| `core/skills/plan-execution/scripts/ledger.mjs` | Truyền `mode` ở `taskCtx` | core |
| `core/skills/plan-execution/SKILL.md` | Một dòng trỏ thẻ Kiểm thử và `Ruling: kiểm thử` | core |
| `core/skills/plan-execution/references/prompts/implementer.md` | Mục 3 ba nhánh; dòng `Kiểm thử:` của prompt | core |
| `core/skills/plan-execution/references/prompts/task-review.md`, `final-review.md` | Miễn test mới khi `không viết test`; `remaining_risks` | core |
| `core/skills/plan-execution/references/task-loop.md`, `task-size.md`, `inline.md`, `kinds.md` | TDD hiệu lực; sàn; chuỗi agent theo chế độ; `FE-INT` | core |
| `core/skills/plan-execution/references/ask-user.md` | Hàng Gate Kiểm thử; cột TDD ở G2 | core |
| `core/skills/plan-execution/references/quality-bar-setup.md` | Thứ tự ưu tiên khi vượt 4 câu; sàn "TDD hiệu lực" | core |
| `core/skills/artifact-templates/scripts/check-request.mjs` | `FE-INT` ∈ `TDD_ALLOWED_KINDS`; W30, W31; bỏ W7–W9 | core |
| `core/skills/artifact-templates/references/plan.template.md` | Dòng header `**Kiểm thử:**`; chú thích `**TDD:**` | core |
| `core/skills/artifact-templates/references/quality-bar.template.md` | Câu sàn "TDD hiệu lực" | core |
| `core/skills/artifact-templates/SKILL.md`, `CLAUDE.md` | Danh sách W thêm W30, W31 | core / — |
| `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` | Mục "Trường TDD" và header `**Kiểm thử:**`; chế độ `không viết test` | engineering |
| `plugins/engineering/skills/engineering-spec-writing/references/spec-structure.md` | Dòng `Kiểm thử:` ở `## Quyết định đã chốt` | engineering |
| `plugins/engineering/skills/engineering-tdd/SKILL.md` | Gọi trực tiếp thì viết, không hỏi gate | engineering |
| `plugins/frontend/agents/frontend-data-integrator.md` | Nhánh TDD `có`; khoá `tdd` | frontend |
| `plugins/frontend/skills/frontend-data-integration/SKILL.md` | Bước test đỏ trước cho `FE-INT` TDD `có` | frontend |
| `workflows/feature/WORKFLOW.md`, `references/clarify.md`, `references/task-loop.md` | Câu Kiểm thử; gate miễn; chuỗi `FE-INT` TDD | workflows |
| `core/.manifest.json`, `plugins/engineering/.manifest.json`, `plugins/frontend/.manifest.json`, `workflows/.manifest.json` | 1.45.6→1.46.0; 2.20.0→2.21.0; 1.18.13→1.19.0; 3.23.1→3.24.0 | — |
| `plugins/_versions.lock.json` | Lock sau build | — |
| `test/content/33-request-parts.pin.mjs` | Vector header, `FE-INT`, golden brief cũ | — |
| `test/content/63-tdd-gate.pin.mjs` (mới; số 62 đã có hai file, 63 còn trống) | Pin tài liệu: gate, hàng `ask-user.md`, chế độ `không viết test`, nhánh FE-INT | — |
| `docs/specs/workflows/spec.md`, `docs/specs/artifact-templates/spec.md` | Ở bước gộp (`finish.md`), không làm trong request này | — |

Thứ tự lệnh khi thực thi (ghi vào plan): `npm run build` → `node cli/lib/versions.mjs --lock` → `node test/validate.mjs --build --only versions` → `npm test`.

## Ảnh hưởng spec
- workflows: đổi R7, đổi R21, đổi R33, thêm R39
- artifact-templates: đổi R11, thêm R24

Ý nghĩa: R7 (vòng task: TDD theo gate, `FE-INT`); R21 (cỡ Nhỏ đọc "TDD hiệu lực"); R33 (thẻ quality-bar: câu Kiểm thử đứng trước Q1, sàn theo TDD hiệu lực); R39 mới (gate Kiểm thử: hai giá trị, vắng = cũ, bugfix không chịu gate, chế độ `không viết test`); artifact-templates/R11 (dòng `**TDD:**`: `FE-INT` được `có`, header `**Kiểm thử:**`); R24 mới (W30, W31, bỏ W7–W9 ở plan không viết test). Số R39 và R24 là số tạm: request follow-up orchestrator-mode đã giữ R37, R38 của `workflows`; cấp lại số ở bước gộp. Spec sống cập nhật ở bước gộp.

## Ngoài phạm vi và anti-goal
- Ngoài phạm vi: cấu hình TDD cấp project (`quality-bar.md`); đổi `review-package.mjs`; đổi `workflow-bugfix`; đổi `backend-*`; đổi `frontend-implementer`/`frontend-test-writer`; mở `FE-UI` cho `**TDD:** có`; chọn TDD theo từng task qua hộp thoại; Codex/Cursor (tài liệu dùng chung, không có phần riêng).
- Anti-goal: agent tự đặt giá trị gate thay người dùng; hỏi lại khi header đã có; làm plan cũ đổi hành vi; để `không viết test` lọt sang bugfix; thêm chữ vào `description` làm rank-1 tụt dưới khoá.

## Ràng buộc
- Trần 14.999 ký tự cho `SKILL.md` build của `workflow-feature` (`workflows/R32`).
- Hai script `task-brief.mjs` và `check-request.mjs` không import nhau; đồng bộ qua vector chung (test 33).
- `description` của mọi skill và workflow không đổi; `test/routing/rank1.lock.json` không đổi.
- Reference dài hơn 100 dòng có `## Mục lục` khớp H2 (`test/contract/81-references`).
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF; mỗi lệnh Bash một lần gọi, không `&&`.
- Đọc skill `aip-add-content` trước khi sửa `plugins/`, `core/`, `workflows/`.

## Kiểm thử
| AC | Tầng | Lệnh hoặc cách kiểm |
|---|---|---|
| AC2.1, AC2.2, AC2.3 | Unit tham số hoá (`33`, `56`, `32`, mới `63`) | `node test/validate.mjs --only request-parts`; `node test/validate.mjs --only tdd-gate` |
| AC2.4, AC2.5 | Unit `check-request.mjs` (vector chung) | cùng lệnh trên; `node core/skills/artifact-templates/scripts/check-request.mjs <thư mục> --tests <path>` |
| AC1.1–AC1.5, AC3.1–AC3.3, AC4.1–AC4.3, AC5.1 | Pin nội dung (`62`, `31`) | `node test/validate.mjs --only tdd-gate`; grep trong AC |
| AC1.3 | Phạm vi file | `git diff master --name-only` |
| AC6.1, AC6.2 | Build, version, ký tự | `npm run build`; `node cli/lib/versions.mjs --lock`; `node test/validate.mjs --build --only versions`; `node -e` đếm ký tự |
| AC6.3 | Full suite | `npm test` ở worktree và trên clone sạch của nhánh |
| Hành vi trong hội thoại (agent có hỏi gate, bỏ test-writer, FE-INT đỏ trước) | Trial kiểm tay | Chạy `workflow-feature` trên project thử cho hai chế độ; ghi vào ledger; `not_run` nếu chưa chạy. [Unverified] cho tới khi chạy |

Kiểm spec: `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-09-tdd-choice` sau khi ghi tài liệu.

## Để builder quyết
- Cách trình bày câu Kiểm thử trong tin nhắn gom (số dòng, gạch đầu dòng), miễn có hai lựa chọn tên đúng và khuyến nghị đứng đầu.
- Tên hàm nội bộ và cách tách hàm trong `task-brief.mjs`, miễn `effectiveTdd` và `extractTask` giữ tên và chỗ gọi.
- Câu chữ chú thích `(theo gate Kiểm thử)` trong brief, miễn prefix `**TDD:** có|không`.
- Xử lý biên của W7–W9 khi chỉ một số plan part là `không viết test`.
- Số của pin mới nếu 62 đã bị dùng.

## Rủi ro và câu hỏi mở
Rủi ro:
- **`không viết test` bỏ qua gate bảo vệ.** Người dùng chọn phương án không giữ test cho AC bảo mật/dữ liệu (đã loại lựa chọn đó). `AGENTS.md` quy tắc 5 ("chạy test chứng minh hành vi") dựa vào suite có sẵn; test mới không có. Giảm: dòng `remaining_risks` bắt buộc ở review cuối và thẻ G2 hiện giá trị header.
- **Trần ký tự workflow.** [Unverified] chưa đo `SKILL.md` build hiện tại (chưa có thư mục `build/`); headroom ghi ở request trước là 126 ký tự (feature) tại 2026-12-08. Giảm: chi tiết vào reference; chỉ cắt câu không pin hay contract nào kiểm (grep `test/` trước).
- **Xung đột khi gộp với follow-up orchestrator-mode** (nhánh `claude/orchestrator-mode-32957f`, plan đã duyệt, chưa thực thi): hai request cùng sửa `ask-user.md` (hàng "Cách thực thi" của follow-up, hàng "Gate Kiểm thử" và G2 của request này, cách nhau ≥ 2 dòng), `task-loop.md` ("Chế độ part" bước 3 của follow-up; "Cỡ task" và bước 4 của request này), `plan-structure.md` (mục "Request chia part" của follow-up; "Trường TDD" của request này), `CLAUDE.md` (cùng đoạn Architecture: danh sách W và danh sách P), `core/.manifest.json` và `plugins/_versions.lock.json`. Giảm: gộp tuần tự, bump lại version và `--lock` sau gộp; `quality-bar-setup.md` hiện không nằm trong danh sách file của follow-up. [Inference] từ `plan.md` của follow-up, chưa kiểm khi hai nhánh cùng thực thi.
- **Số R/W/version tạm.** R39, R24, W30, W31 và các version đều có thể đổi nếu request khác gộp trước.
- **Chế độ `không viết test` trên plan cũ có sẵn step viết test.** Brief và prompt bảo implementer bỏ step test; plan không được sửa. Giảm: `changes-in-files` bắt file test ngoài `**Files:**` nếu agent vẫn tạo.

Câu hỏi mở (đã chốt ở G1 ngày 2026-12-09: người dùng duyệt design và đề xuất của cả bốn câu; câu 1 kéo theo mở rộng định nghĩa `FE-INT` ở `kinds.md` và `plan-structure.md`):
1. **`FE-UI` có được `**TDD:** có` ở cấp task cho logic thuần không?** Đề xuất: không; logic client (hook, store, util) đi vào task `FE-INT`, nên cần mở rộng định nghĩa `FE-INT` thành "logic client, gồm nối API" ở `kinds.md` và `plan-structure.md`. Phương án khác: cho `FE-UI` `có` kèm lý do, bỏ W21 cho kind này.
2. **Plan cũ chạy độc lập có hỏi thẻ Kiểm thử không?** Đề xuất: hỏi một lần, `giữ như plan (Recommended)` ghi `Ruling: kiểm thử` vào ledger (Quyết định của agent, dòng 7). Phương án khác: không hỏi, plan cũ luôn chạy như cũ.
3. **`TOOLING` có thuộc nhóm TDD khi chọn `TDD` không?** Đề xuất: có (ledger đã đòi `red:` cho `TOOLING` TDD `có`, nên không thêm cơ chế). Phương án khác: giữ `TOOLING` = không vì do session chính làm.
4. **Lý do của `không viết test` khi người dùng chỉ bấm lựa chọn:** đề xuất ghi lý do mặc định "người dùng chọn không viết test ở gate Kiểm thử (<ngày>)". Phương án khác: bắt người dùng nhập lý do qua `Other`.

## Quyết định bổ sung khi thực thi (Ruling, 2026-12-09)
Chép từ ledger `.aip/runs/2026-12-09-tdd-choice/root/progress.md` (git-ignore); chạy lại bằng `node core/skills/plan-execution/scripts/ledger.mjs docs/requests/2026-12-09-tdd-choice/plan.md --rulings`.
- Repo aip không có `project-knowledge/` nên thẻ quality-bar không hỏi; lệnh kiểm dò được: `npm test`, `node test/validate.mjs --only <substr>`, `npm run build`. Sai thì người dùng sửa ở G3.
- Cách chạy: subagent theo chọn của người dùng. Task 1 (TOOLING) do session chính tự làm; review từng task vẫn do subagent độc lập.
- Task 1 mở rộng `**Files:**` sang `check-request.mjs` (`FE-INT` vào `TDD_ALLOWED_KINDS`) và `test/contract/35`, vì task-brief và check-request đồng bộ bằng vector chung ở test 33 (phần này vốn ở Task 3).
- Task 4 mở rộng sang `README.md`, `README_VI.md`, `docs-conventions.md` và `test/content/62`: nhãn dải cảnh báo `W1–W29` thành `W1–W31`, pin 62 đòi nhãn đồng nhất ở cả 5 file.
- Task 5 mở rộng sang `engineering-plan-writing/SKILL.md` và `references/self-review.md`: AC4.1 đòi plan `không viết test` không có `- Test:`, mà quy trình lập plan vẫn bắt dòng đó.
- Task 10 mở rộng sang `workflows/feature/references/checkpoints.md`: DoD cần ngoại lệ `không viết test` để không mâu thuẫn Gate Bước 5. Ngân sách ký tự `workflow-feature`: 14.991 trước, 14.976 sau (trần 14.999); cắt dòng "DoD chi tiết → checkpoints.md" và rút câu về các cổng ở mục Các bước (còn bảng Checkpoint).
- Task 11 bump thêm `backend` 1.18.5→1.19.0 vì template `plan.md`/`design.md` trong `backend-init` đổi theo core. Sau review cuối thêm bump patch: core 1.46.1, engineering 2.21.1, frontend 1.19.1, workflows 3.24.1, vì nội dung build đổi sau lần lock đầu. Số version tạm: master đang ở core 1.46.2, backend 1.18.6, nên merge phải bump lại và chạy `node cli/lib/versions.mjs --lock`.
- Sau review cuối có thêm commit `3116f16b` ngoài làn sửa duy nhất: re-review thấy diff sửa F1 làm đỏ pin 56 và còn ba khe cùng họ F1 (cỡ thay đổi nhỏ không có plan). Hành vi mã không đổi; cần thêm một vòng review cho commit này ở G3 nếu người dùng muốn.

## Minor đã phân loại (2026-12-09)
Đếm: bỏ 9 · sửa ngay 11 · gộp follow-up 11 (nhóm F1–F8). Hash sửa ngay: `fd306a53` (review cuối), `f0605b10` (commit gom).
- testMode chưa ghim ca dòng đầu sai rồi dòng sau hợp lệ và khối `~~~` — task 1 — bỏ: bổ sung độ phủ, first-wins đã thống nhất với check-request
- W21 chỉ có ca FE-UI chưa lặp qua E2E/DB/CT/DOCS ở contract 35 — task 3 — bỏ: bổ sung độ phủ; vòng `TASK_KINDS` ở test 33 đã phủ
- check-request và testMode lệch ở heading `Task 1a` (thiếu `\b`) và header NFD (`linesOf` chuẩn hoá NFC, `testMode` không) — task 3 — gộp follow-up F1 (hợp đồng đọc header ở script)
- testMode không chuẩn hoá NFC: header NFD thì brief/result-check/ledger coi vắng còn check-request báo W31 — task 11 (auditor) — gộp follow-up F1 (hợp đồng đọc header ở script)
- regex `^\*\*Kiểm thử:\*\*\s*(.*)$` ở testMode và check-request backtrack bậc hai với dòng dài kèm U+2028 (mẫu có sẵn ở `taskField`) — task 11 (auditor) — gộp follow-up F1 (hợp đồng đọc header ở script)
- pin 63 ghim số lần xuất hiện chuỗi trong prose (dòng `- Test:`, `plan không viết test`) — task 11 (auditor) — bỏ: kiểu pin nội dung có sẵn của repo
- `FE-INT` ghi `**TDD:** có` với header vắng nay được công nhận (khớp AC2.4, lệch chữ AC2.2 "đầu ra giống trước") — task 11 (auditor, review cuối) — gộp follow-up F6 (sửa chữ AC2.2 cho khớp AC2.4)
- plan-structure.md mục Review Focus và self-review.md mục 4 còn nói test chủ cho plan không viết test — task 5 — sửa ngay (đã sửa f0605b10)
- task-template-frontend.md của engineering-task-breakdown định nghĩa `FE-INT` chỉ là nối API — task 5 — gộp follow-up F2 (định nghĩa `FE-INT` ở engineering-task-breakdown, file ngoài nhánh)
- final-review.md bước 10 nói dòng ledger vẫn có `tests:` cho mọi task, `ledger.mjs` chỉ đòi ở task inline hoặc TDD có — task 6 — bỏ: task-loop.md đã ghi rõ phạm vi bắt buộc của `ledger.mjs`, câu bước 10 là quy ước ghi thêm
- implementer.md mục 3 lặp cụm "kind khác là không" — task 6 — bỏ: nit
- pin 63 khối Task 6 có ca trùng pin 31 — task 6 — gộp follow-up F7 (dọn pin trùng giữa 63, 31)
- task-loop.md bước 4 chưa nêu prompt `Kiểm thử: không viết test` mà brief thiếu dòng TDD — task 7 — sửa ngay (đã sửa fd306a53)
- inline.md bước 2 câu "Chỉ task DOCS/TOOLING" đứng liền câu plan không viết test — task 7 — bỏ: nit
- SKILL.md bước 1 thẻ Kiểm thử chưa nói grep cả ledger `root/` — task 8 — sửa ngay (đã sửa f0605b10)
- thẻ Kiểm thử và thẻ quality-bar là hai lần gọi hay gộp một lần khi plan-execution chạy độc lập — task 8 — gộp follow-up F3 (gom lượt hỏi gate và quality-bar)
- pin 63 khối Task 8 chưa ghim điều kiện không hỏi (workflow, part, subagent) — task 8 — bỏ: bổ sung độ phủ
- ask-user.md dòng 3–6 chưa liệt kê thẻ Kiểm thử — task 8 — sửa ngay (đã sửa f0605b10)
- mẫu `Ruling: kiểm thử` 4 đoạn — task 8 — bỏ: định dạng hợp lệ
- pin 63 khối Task 9 vế skill của ca khoá `tdd` luôn sai (regex `^tdd:` không khớp yaml thụt) — task 9 — sửa ngay (đã sửa f0605b10)
- pin 63 khối Task 9 ca `import|TypeScript` lỏng — task 9 — bỏ: bổ sung độ phủ
- Report yaml của frontend-data-integration thiếu `status` trong `tdd.red`/`tdd.green` — task 9 — sửa ngay (đã sửa f0605b10)
- frontend-data-integrator bước 6 chưa nói bước 5 vẫn chạy — task 9 — sửa ngay (đã sửa f0605b10)
- `remaining_risks` "chưa có test msw" chưa phân biệt TDD có và không; test 500/rỗng của I5 chưa nói ai viết — task 9 — gộp follow-up F4 (câu chữ frontend-data-integration)
- bảng Checkpoint của WORKFLOW.md không còn câu "Bước 2 không phải cổng" (checkpoints.md vẫn nói) — task 10 — gộp follow-up F5 (ngân sách ký tự `workflow-feature`)
- câu workflow task-loop.md về `FE-INT` TDD chưa nêu dòng task `**TDD:** có` khi header vắng — task 10 — sửa ngay (đã sửa f0605b10)
- DoD đã cắt dòng trỏ `checkpoints.md` "Definition of Done đầy đủ" (mất lối dẫn, không mất yêu cầu) — task 10 — gộp follow-up F5 (ngân sách ký tự `workflow-feature`)
- frontend-data-integrator: mục Phạm vi "Được" thiếu việc tạo file test của task TDD có — task 11 (review cuối F3) — sửa ngay (đã sửa f0605b10)
- plan-writing quên chép dòng `Kiểm thử:` từ design sang header plan thì lựa chọn mất mà không có cảnh báo — task 11 (review cuối F4) — gộp follow-up F8 (cảnh báo W32 header design↔plan, đổi hành vi nên đi thẻ G3)
- README.md và README_VI.md liệt kê dải cảnh báo tới W29, thiếu W30, W31 — task 11 (review cuối F5) — sửa ngay (đã sửa f0605b10)
- plan.md ghi "draft — chờ người dùng duyệt G2" dù đã thực thi — task 11 (review cuối F6) — sửa ngay (đã sửa trong commit docs kết thúc nhánh)

## Còn lại khi kết thúc nhánh (remaining_risks)
- Spec sống `docs/specs/workflows/spec.md` (đổi R7, R21, R33, thêm R39) và `docs/specs/artifact-templates/spec.md` (đổi R11, thêm R24) chưa cập nhật: design đã duyệt hoãn tới bước gộp vì master đã dùng R37, R38 của `workflows`; cấp lại số R khi gộp. `check-request.mjs --base master` báo W13 cho `artifact-templates` vì lý do này.
- W7 báo AC6.1 và AC6.3: hai AC kiểm bằng lệnh (`versions.mjs --lock`, `npm test`), không có test nhắc ID AC.
- Chưa trial hội thoại cho hai chế độ (TDD và không viết test): hành vi hỏi gate, bỏ `frontend-test-writer`, `FE-INT` đỏ trước là [Unverified] cho tới khi chạy `workflow-feature` trên project thử.
- Số version tạm (core 1.46.1, engineering 2.21.1, frontend 1.19.1, workflows 3.24.1, backend 1.19.0); master đang ở core 1.46.2, backend 1.18.6: gộp phải bump lại và `--lock`. Ngân sách ký tự `workflow-feature` còn 23.
- `npm test` ở worktree đỏ đúng một ca có sẵn (P4e AC1.3, do `.claude/aip-gate.json` cục bộ); clone sạch của nhánh xanh.
- Chưa quét SAST/SCA bằng công cụ (không có cấu hình quality-bar).

## Minor từ lượt quét 4b (2026-12-09)
- backend-implementer.md:35-36 và backend-implement/SKILL.md:60-61 chỉ bỏ bước test đỏ khi brief có `**TDD:** không — <lý do>`, không nhắc gate Kiểm thử; brief ở chế độ không viết test ghi `**TDD:** không (theo gate Kiểm thử)`. Prompt `implementer.md` đã bảo không tạo file test — task 11 (quét 4b) — gộp follow-up F9 (backend-implement và backend-implementer nêu gate Kiểm thử; design.md loại `backend-*` khỏi phạm vi nên cần người dùng quyết)
- frontend-data-integration I5 và frontend-data-integrator vẫn bắt test msw ở chế độ không viết test — task 11 (quét 4b) — sửa ngay (đã sửa trong commit fix kế tiếp, frontend 1.19.2)
- plan-execution SKILL.md:33 thẻ Kiểm thử commit `docs(plan)` chưa nói nhánh protected — task 11 (quét 4b) — bỏ: skill `git-workflow` bước 7 đã dừng trước mỗi commit ở nhánh protected
- version thực tế khác bảng ở AC6.1 và Bản đồ file — task 11 (quét 4b) — bỏ: đã ghi lệch ở mục Quyết định bổ sung khi thực thi
- thứ tự ưu tiên khi vượt 4 câu chưa tính câu làm rõ, tách task, ui-inventory của chính tin nhắn gom — task 11 (quét 4b) — gộp follow-up F3 (gom lượt hỏi gate và quality-bar)
- `testMode` không chuẩn hoá NFC — task 11 (quét 4b) — gộp follow-up F1 (đã có)
