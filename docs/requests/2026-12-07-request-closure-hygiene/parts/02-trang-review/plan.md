# Đóng request sạch sau merge — Part 02 Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** `aip status --review` (`--json`, `--html`, text gọn): trang review sinh tự động bốn tab (Cần bạn xử lý, Đang dở, Thay đổi spec 30 ngày, Đã xong), skill `aip-status` là điểm vào duy nhất, bump core `1.40.0`.
**Architecture:** module mới `cli/lib/review.mjs` (không import `status.mjs`: `runStatus` truyền `buildStatus` và `defaultGit` vào để tránh vòng phụ thuộc); dùng lại `requestStatusToken`, `inProgressMergedInto`, `strayRequestFiles`, `parsePartTable`, `isProposedAdr` (export mới) từ `check-request.mjs`. Model JSON tách khỏi render HTML/text; mọi chữ lấy từ docs hoặc git được escape khi render.
**Tech Stack:** Node 20 thuần (ESM, không phụ thuộc), test `test/review.test.mjs` theo mẫu `test/status.test.mjs` (git giả tiêm).
**Spec:** ../../design.md
**Requirement:** ../../requirement.md

Quy tắc trích dữ liệu lấy từ prototype `.aip/runs/2026-12-07-request-closure-hygiene/review-demo.mjs` (git-ignore, chỉ để tham khảo: mã và test chép quy tắc, không phụ thuộc file đó).

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/artifact-templates/scripts/check-request.mjs` | export `isProposedAdr(text)` dùng lại `PROPOSED_RE` | Task 1 |
| `cli/lib/review.mjs` | `buildReview` (model), `renderReviewText`, `renderReviewHtml`, `runReview` | Task 1, 2, 3, 4, 5 |
| `test/review.test.mjs` | fixture thư mục + git giả cho AC5.1–AC5.8, AC6.2 | Task 1, 2, 3, 4, 5 |
| `package.json` | thêm `node test/review.test.mjs` vào script `test` | Task 1 |
| `cli/lib/args.mjs` | cờ `--review` | Task 5 |
| `cli/lib/status.mjs` | `runStatus` rẽ `--review` sang `runReview` | Task 5 |
| `test/status.test.mjs` | `parse()` nhận `--review`; ca cũ không đổi | Task 5 |
| `cli/index.mjs` | dòng `--review` trong `aip --help` | Task 6 |
| `core/skills/aip-status/SKILL.md` | quy trình "xem tổng quan", `description` ≤ 450 ký tự | Task 6 |
| `test/routing/aip-status.json` | thêm ≥ 2 prompt positive viết mù | Task 6 |
| `README.md`, `README_VI.md` | mục lệnh `aip status` nêu `--review` | Task 6 |
| `test/content/59-request-closure-hygiene.pin.mjs` | thêm AC5.9, AC5.11 | Task 7 |
| `core/.manifest.json`, `plugins/_versions.lock.json` | bump core `1.40.0` và khoá | Task 7 |

## Global Constraints
- `--review` chỉ đọc file và git đọc (`rev-parse`, `rev-list`, `log`, `diff --name-only`, `show`); mỗi lệnh git `timeout` 3000 ms như `defaultGit`; lỗi git thì phần đó ghi "không đọc được", không ném lỗi, exit 0. Chỉ `--html` ghi một file `<gốc repo chính>/.aip/review.html` (và `.aip/.gitignore` chứa `*` khi thiếu, như `status.html`); `--review` kèm `<request>`, `--part` hoặc `--watch` → stderr, exit 2; `aip status` không tham số, `--requests`, `--html`, `--watch`, `--part` khi không có `--review` không đổi.
- Model có đúng bốn nhóm: `action` (Loại, Mục, Việc cần làm), `open` (Ngày, Request, Trạng thái token, Task, Rủi ro), `specChanges` (Ngày, Năng lực, Yêu cầu, Request), `done` (Ngày, Request, Merge). Loại của `action`, nguyên văn: `Chưa đóng`, `ADR chờ chốt`, `Minor còn mở`, `Plan sót`, `File làm việc sót`, `Thiếu trạng thái`, `Part vướng`.
- `Chưa đóng` = `inProgressMergedInto` khác `null`; `ADR chờ chốt` = file `docs/decisions/*.md` có `isProposedAdr`, kèm request link tới; `Minor còn mở` = dòng của `## Minor còn mở` trong `design.md` không chứa "đã sửa"; `Plan sót` = merged mà còn `plan.md` (W16); `File làm việc sót` = `strayRequestFiles(dir)` không `since` (kể cả request cũ); `Thiếu trạng thái` = không có `design.md` hoặc token ngoài `STATUSES` (brief/requirement có dòng Trạng thái thì dùng); `Part vướng` = `needs` của `buildStatus` cho request có ledger. `open` = draft/approved/in-progress trừ request dính `Chưa đóng`; `done` = token `merged`, mới nhất trước; `specChanges` = hàng bảng Lịch sử của mọi `docs/specs/*/spec.md` có ngày trong 30 ngày.
- Chi tiết (`<details>`, tab `open` và `done`): "Vấn đề cần giải quyết" tối đa 6 ý, mỗi ý ≤ 240 ký tự, từ mục `## Vấn đề…` của design, không có thì `## Yêu cầu gốc` của requirement, rồi `## Vấn đề…` của brief; mục danh sách → mỗi mục một ý, đoạn văn → tách câu ở dấu chấm. Tab `open` thêm Trạng thái đầy đủ, "Hướng đã chốt" (≤ 5 ý của `## Quyết định đã chốt`), "Rủi ro và câu hỏi mở" (≤ 4 ý). Tab `done` thêm "Hệ thống làm được gì mới" (R request thêm/đổi theo bảng Lịch sử, dòng `ID (thêm|đổi): câu R` ≤ 260 ký tự, dải "x/R1 đến x/R6" mở thành từng ID; không có thì "Request không ghi thay đổi spec sống") và "Việc đã giao (từ git)" (commit của `<hash>^1..<hash>^2` với `--no-merges`; commit không phải merge thì chỉ commit đó; dòng quy mô "n commit · m file (top 5 thư mục) · k AC"; nhóm Tính năng/Sửa lỗi/Refactor/Test/Tài liệu/Khác; mỗi commit hiện dòng đầu body, bỏ dòng kết thúc bằng ":" và dòng ≤ 15 ký tự, bỏ `- `; không body thì header bỏ `type(scope):`; tối đa 6 mỗi nhóm kèm "… n commit khác"). Hash = token hex 7–40 đầu tiên sau `merged` trong dòng Trạng thái; không đọc được thì ghi rõ.
- HTML: một file, không CDN, không `src="http`, `href="http`, `@import`; sáng/tối theo `prefers-color-scheme`; mọi chữ từ docs/git được escape, chỉ `code` (backtick) và `b` (`**`) dựng lại; bốn thẻ số `role="tab"`, tab mặc định là tab 1 và ghi vào `#hash`; bảng phân trang 15 dòng (`data-page-size="15"`, nhãn `Trang x/y · n dòng` render sẵn ở server); cột Request giãn phần còn lại, cột phụ `width:1%; white-space:nowrap`.
- Tên tab nguyên văn: Cần bạn xử lý, Đang dở, Thay đổi spec 30 ngày, Đã xong. `description` của `aip-status` ≤ 450 ký tự, giữ "Không dùng khi cần làm tiếp plan → plan-execution"; `test/routing/rank1.lock.json` không đổi.
- Không đường dẫn tuyệt đối của máy người dùng, không tên project hay test thật của project đã chấm trong nội dung dưới `plugins/` và `core/` (contract 57). Văn bản dưới `core/`: tiếng Việt có dấu, UTF-8 không BOM, LF. Comment mới theo `AGENTS.md`: tiếng Việt, 1–2 dòng, chỉ lý do. Không đụng `docs/requests/2026-12-07-aip-evolution-loop/`; chỉ stage file của task.
- Spec sống (`docs/specs/artifact-templates`, `cli-wizard`, `workflows`) cập nhật ở bước gộp của `finish.md` sau part này, không ở task nào dưới đây.

## Review Focus
1. Chữ docs chứa `<script>` hoặc `"` không bao giờ thoát escape vào HTML: Task 4, ca AC5.5 và một ca thuộc tính (`title="…"`).
2. Git ném lỗi ở mọi lệnh: model vẫn đủ bốn nhóm, chỉ "Chưa đóng" và "Việc đã giao" ghi "không đọc được": Task 1 (Chưa đóng) và Task 3 (Việc đã giao), ca AC5.7.
3. `buildReview` không ghi file và không tạo `.aip/` khi chạy `--json`/text: Task 5, ca so danh sách file trước/sau.
4. Request không có `design.md` hoặc `plan.md` (chỉ `brief.md`, hoặc thư mục rỗng) không làm `buildReview` ném lỗi: Task 2, ca fixture "thiếu trạng thái".
5. Thời gian trên repo thật (92 request): Task 7, step đo `aip status --review --json`.

### Task 1: `isProposedAdr` và nhóm "Cần bạn xử lý"
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30 phút
**Phủ AC:** AC5.1, AC5.7, AC6.2
**Files:**
- Create: `cli/lib/review.mjs`
- Modify: `core/skills/artifact-templates/scripts/check-request.mjs`
- Modify: `package.json`
- Test: `test/review.test.mjs`

**Interfaces:**
- Consumes: `requestStatusToken`, `STATUSES`, `inProgressMergedInto`, `strayRequestFiles`, `parsePartTable` từ `check-request.mjs` (part 01); `buildStatus` truyền vào qua tham số.
- Produces: `isProposedAdr(text)` (export của `check-request.mjs`); `buildReview({ docsRoot, runsRoot, git, buildStatus, now })` trả `{ head, action, open, specChanges, done }` (Task 1 điền `action`; ba nhóm còn lại là mảng rỗng cho tới Task 2).

- [ ] **Step 1:** Viết test đỏ trong `test/review.test.mjs` (mẫu: `status.test.mjs`, khung `export default`/`ok` như file đó dùng; đăng ký `node test/review.test.mjs` vào script `test` của `package.json` ngay sau `node test/status.test.mjs`). Fixture thư mục tạm: request `in-progress — nhánh feature/a` dính W25 (git giả trả HEAD `master` và `show` cùng dòng), merged còn `plan.md`, merged có `trial-1.md`, merged link ADR `Proposed` trong `docs/decisions/`, design không có dòng Trạng thái, draft, approved, hai merged sạch; `buildReview` cho `action` đúng 5 mục, mỗi mục một loại (`Chưa đóng`, `Plan sót`, `File làm việc sót`, `ADR chờ chốt`, `Thiếu trạng thái`). `calc: 1 + 1 + 1 + 1 + 1 = 5`. Ca phụ đếm riêng: ledger có `Blocked:` chưa `Unblocked:` (qua `buildStatus` giả trả `needs`) cho đúng một mục `Part vướng`; design có `## Minor còn mở` hai dòng, một dòng kèm "(đã sửa abc1234)", cho đúng một mục `Minor còn mở`. AC6.2: `trial-1.md` của cả request `2026-12-08-x` và `2026-12-01-x` được liệt kê, request `2026-12-08-y` chỉ có tài liệu được giữ thì không. AC5.7: git giả ném lỗi ở mọi lệnh thì `buildReview` không ném, không có mục `Chưa đóng`. Chạy `node test/review.test.mjs`, thấy đỏ (chưa có `review.mjs`).
- [ ] **Step 2:** Thêm `export const isProposedAdr = (text) => PROPOSED_RE.test(text)` vào `check-request.mjs` (không đổi hành vi W26). Cài `buildReview` phần `action`: đọc `docs/requests/*` (bỏ `_TEMPLATE`, mục không phải thư mục), `docs/decisions/NNNN-*.md`, `.aip/runs/<request>/` qua tham số; mọi `readdir`/`readFileSync` bọc để thiếu thư mục ra mảng rỗng.
- [ ] **Step 3:** Chạy `node test/review.test.mjs`, thấy xanh; chạy `node test/validate.mjs --only artifact-templates` thấy xanh (W26 giữ nguyên). Ghi `red:`/`tests:` vào ledger, commit qua `git-workflow`.

### Task 2: nhóm "Đang dở", "Thay đổi spec 30 ngày", "Đã xong"
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25 phút
**Phủ AC:** AC5.1
**Files:**
- Modify: `cli/lib/review.mjs`
- Test: `test/review.test.mjs`

**Interfaces:**
- Consumes: `buildReview` của Task 1.
- Produces: `buildReview` điền `open` (`{ date, name, title, status, statusLine, tasks: { done, total }, risks }`), `specChanges` (`{ date, cap, ids, act, request }`), `done` (`{ date, name, title, hash }`, mới nhất trước).

- [ ] **Step 1:** Mở rộng test đỏ: cùng fixture Task 1 cho `open` đúng 2 mục (draft, approved; request dính W25 không có ở đây), `done` đúng 5 mục (3 merged có vấn đề cộng 2 sạch). `calc: 3 + 2 = 5`. Thêm ca `open`: `tasks` = số `Task n: complete` trong ledger `root/progress.md` trên số `### Task` của `plan.md`, `risks` = số ý của mục `## Rủi ro…`, `status` chỉ token và `statusLine` giữ dòng đầy đủ. Ca `specChanges`: hai `spec.md` có bảng Lịch sử, hàng 10 ngày trước và 45 ngày trước (`now` tiêm) cho đúng một mục; hash `done` lấy token hex 7–40 đầu tiên sau `merged`. Chạy, thấy đỏ.
- [ ] **Step 2:** Cài ba nhóm theo Global Constraints. Hàng Lịch sử khớp mẫu `| <yyyy-mm-dd> | [<request>](…) | <ids> | <hành động> |` như prototype; dòng không khớp bị bỏ, không ném lỗi.
- [ ] **Step 3:** Chạy `node test/review.test.mjs`, thấy xanh. Ghi `red:`/`tests:` vào ledger, commit qua `git-workflow`.

### Task 3: Chi tiết — "Vấn đề", R từ spec sống, việc đã giao từ git
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30 phút
**Phủ AC:** AC5.2, AC5.3, AC5.4, AC5.7
**Files:**
- Modify: `cli/lib/review.mjs`
- Test: `test/review.test.mjs`

**Interfaces:**
- Consumes: `open`/`done` của Task 2.
- Produces: mỗi mục `open` và `done` có `detail`: `{ problem: string[], decided: string[], risks: string[], specLines: string[], delivered: { commits, files, areas, groups } | null | 'unreadable', docs: string[], adrs: string[] }`.

- [ ] **Step 1:** Viết test đỏ. AC5.4: `design.md` có mục `## Vấn đề…` là đoạn 3 câu → 3 ý; danh sách 2 mục → 2 ý; 8 ý → 6; ý dài hơn 240 ký tự bị cắt còn ≤ 240; thiếu mục thì lấy `## Yêu cầu gốc` của requirement rồi `## Vấn đề…` của brief. AC5.3: bảng Lịch sử có hàng tham chiếu request với "x/R1 đến x/R3 (thêm)" → ba dòng `x/R1 (thêm): …`, `x/R2 (thêm): …`, `x/R3 (thêm): …` mỗi dòng ≤ 260 ký tự, câu R lấy từ spec; không có hàng Lịch sử → "Request không ghi thay đổi spec sống". `calc: 3 - 1 + 1 = 3`. AC5.2: git giả (`rev-list --parents` trả 3 hash, `log` của `<hash>^1..<hash>^2` trả `feat` có body, `fix` không body, `docs`) → nhóm "Tính năng", "Sửa lỗi", "Tài liệu" mỗi nhóm 1 mục; commit có body hiện dòng đầu body, commit không body hiện header bỏ `type(scope):`; dòng quy mô chứa `3 commit`; commit không phải merge (1 parent) chỉ cho đúng commit đó. AC5.7: git ném lỗi → `delivered` là `'unreadable'` và phần đọc từ file vẫn đủ. Chạy, thấy đỏ.
- [ ] **Step 2:** Cài `detail` theo Global Constraints (mẫu hàm `points`, `bullets`, `cut`, `delivered` của prototype; chép quy tắc, không import). Gom lệnh git theo lô nếu đo ở Task 7 thấy chậm.
- [ ] **Step 3:** Chạy `node test/review.test.mjs`, thấy xanh. Ghi `red:`/`tests:` vào ledger, commit qua `git-workflow`.

### Task 4: render HTML và text
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30 phút
**Phủ AC:** AC5.5, AC5.6
**Files:**
- Modify: `cli/lib/review.mjs`
- Test: `test/review.test.mjs`

**Interfaces:**
- Consumes: model của Task 1–3.
- Produces: `renderReviewHtml(model)` trả chuỗi HTML một file; `renderReviewText(model)` trả text gọn (số đếm từng tab và các dòng `action`).

- [ ] **Step 1:** Viết test đỏ. AC5.5: design chứa `<script>alert(1)</script>`, `**đậm**`, `` `mã` `` → HTML chứa `&lt;script&gt;`, `<b>đậm</b>`, `<code>mã</code>`, không chứa `<script>alert`, không chứa `src="http`, `href="http`, `@import`. Thêm ca thuộc tính: tên request hoặc dòng Trạng thái chứa `"` không thoát khỏi `title="…"`. AC5.6: model fixture tab Đã xong 16 dòng → 4 phần tử `role="tab"` kèm thẻ số, tab 1 mặc định, nhãn `Trang 1/2 · 16 dòng` với `calc: ceil(16 / 15) = 2`, `data-page-size="15"`, cột Request không có `width:1%`, cột phụ có `width:1%; white-space:nowrap`, có khối `prefers-color-scheme`. Chạy, thấy đỏ.
- [ ] **Step 2:** Cài render theo Global Constraints (cấu trúc và CSS tham khảo prototype). `md()` escape trước rồi mới dựng `<code>`/`<b>`; liên kết markdown giữ chữ, bỏ href. Script phân trang nhúng một khối `<script>` cố định, không nội suy chuỗi từ docs.
- [ ] **Step 3:** Chạy `node test/review.test.mjs`, thấy xanh. Ghi `red:`/`tests:` vào ledger, commit qua `git-workflow`.

### Task 5: `aip status --review` (`--json`, `--html`, text)
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25 phút
**Phủ AC:** AC5.8
**Files:**
- Modify: `cli/lib/review.mjs`
- Modify: `cli/lib/args.mjs`
- Modify: `cli/lib/status.mjs`
- Test: `test/review.test.mjs`
- Test: `test/status.test.mjs`

**Interfaces:**
- Consumes: `buildReview`, `renderReviewHtml`, `renderReviewText` của Task 1–4; `mainRoot`, `defaultGit`, `buildStatus` của `status.mjs`.
- Produces: `runReview(args, { runsRoot, docsRoot, out, err, git, buildStatus })` trả exit code; `parse(['status','--review']).review === true`; `runStatus` rẽ sang `runReview` khi `args.review`.

- [ ] **Step 1:** Viết test đỏ trong `test/review.test.mjs` (repo fixture, `runStatus` với `out`/`err` tiêm; fixture có sẵn `.aip/.gitignore`): `--review --json` in JSON có đủ bốn nhóm; `--review --html` ghi `<gốc repo chính>/.aip/review.html`, in đường dẫn và không ghi file nào khác; `--review` in text có số đếm từng tab; `--review` kèm `<request>`, `--part` hoặc `--watch` → `err` có chữ, exit 2. Ca ngoài: thiếu `.aip/.gitignore` thì `--html` tạo nó chứa `*`. Trong `status.test.mjs` thêm ca `parse(['status', '--review']).review === true`; mọi ca cũ của file giữ nguyên và xanh. Chạy `node test/review.test.mjs` và `node test/status.test.mjs`, thấy đỏ.
- [ ] **Step 2:** Thêm cờ `--review` vào `args.mjs` (cạnh `--requests`), nhánh `if (args.review) return runReview(...)` ở đầu `runStatus` trước nhánh `--requests`, truyền `buildStatus`/`git` vào; `runReview` ghi `review.html` qua tệp tạm rồi đổi tên như `writeHtml` (đường lui ghi trực tiếp khi rename lỗi).
- [ ] **Step 3:** Chạy `node test/review.test.mjs` và `node test/status.test.mjs`, thấy xanh. Ghi `red:`/`tests:` vào ledger, commit qua `git-workflow`.

### Task 6: skill `aip-status`, routing, `--help`, README
**Kind:** DOCS
**TDD:** không — văn bản chỉ dẫn; Task 7 viết pin kiểm lệnh và ngưỡng `description`
**Ước lượng:** 25 phút
**Phủ AC:** AC5.9, AC5.10, AC5.11
**Files:**
- Modify: `core/skills/aip-status/SKILL.md`
- Modify: `test/routing/aip-status.json`
- Modify: `cli/index.mjs`
- Modify: `README.md`
- Modify: `README_VI.md`
- Test: `test/content/59-request-closure-hygiene.pin.mjs` (mở rộng ở Task 7)

**Interfaces:**
- Consumes: `aip status --review [--json|--html]` (Task 5).
- Produces: không có (văn bản và dữ liệu routing).

- [ ] **Step 1:** `SKILL.md`: thêm mục "Quy quy trình — xem tổng quan" (`aip status --review --html`, đưa `<gốc repo chính>/.aip/review.html` lên panel; CLI thì `aip status --review` ra text; request đang chạy vẫn dùng `status.html`); `description` thêm trigger "AI đã làm gì", "tổng quan request", "review việc đã xong", "cần tôi xử lý gì", giữ phần "Không dùng khi cần làm tiếp plan → plan-execution", tổng ≤ 450 ký tự. `routing/aip-status.json`: thêm ≥ 2 prompt positive viết mù về tổng quan việc đã xong và việc cần xử lý, không chép cụm trong `description`, không đổi `negative`. `cli/index.mjs` và hai README: một dòng `--review`.
- [ ] **Step 2:** Chạy `node scripts/routing-score.mjs` và so với `test/routing/rank1.lock.json` (không sửa file khoá). Tụt thì hoàn `description` về bản cũ, giữ phần thân skill và ghi `Ruling:` nêu lý do (AC5.10, design mục Rủi ro).
- [ ] **Step 3 (đối chiếu khẳng định với code):** liệt kê khẳng định kiểm được (tên cờ, đường dẫn `review.html`, tên tab, giới hạn 450 ký tự), đối chiếu với `review.mjs`, `status.mjs`, `args.mjs` bằng grep, ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task, sửa dòng `lệch`. Commit qua `git-workflow`.

### Task 7: pin, đo trên repo thật, phát hành
**Kind:** TOOLING
**TDD:** không — pin kiểm văn bản đã viết ở Task 6, bước phát hành không có hành vi mới
**Ước lượng:** 30 phút
**Phủ AC:** AC5.9, AC5.10, AC5.11, AC7.1, AC7.2, AC7.3, AC7.4
**Files:**
- Modify: `test/content/59-request-closure-hygiene.pin.mjs`
- Modify: `core/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/content/59-request-closure-hygiene.pin.mjs`

**Interfaces:**
- Consumes: văn bản Task 6; pin part 01.
- Produces: core `1.40.0`.

- [ ] **Step 1:** Mở rộng pin: AC5.9 (`description` của `aip-status` ≤ 450 ký tự bằng cách parse frontmatter, chứa bốn trigger và "plan-execution"; thân chứa `status --review`), AC5.10 (≥ 2 prompt positive thêm, `negative` không giảm), AC5.11 (`node cli/index.mjs --help` có `--review`; README nêu `--review` nếu mục `aip status` tồn tại). Chạy `node test/validate.mjs --only request-closure`, thấy xanh.
- [ ] **Step 2:** Đo thời gian `node cli/index.mjs status --review --json` trên repo này (không ghi file), ghi số giây vào ledger. Trên 10 giây thì gom git theo lô (`rev-list`, `log`) rồi đo lại và ghi `Ruling:` kèm lệnh chạy lại.
- [ ] **Step 3:** Đọc số thật từ `core/.manifest.json` (`1.39.0`), bump lên `1.40.0`; chạy tuần tự (mỗi lệnh một lần gọi) `npm run build`; `node cli/lib/versions.mjs --lock`; `node test/validate.mjs --build --only versions`, thấy cả ba exit 0.
- [ ] **Step 4:** Chạy `npm test` một lần, ghi số ca và exit code; ca đỏ có sẵn (`P4e AC1.3`, `hook-copy-alias-brace AC3.4`: aip-gate mode full của máy và ngưỡng 1 giây theo tải) ghi tên và lý do, không có ca đỏ nào khác; do `npm test` dừng ở lần đỏ đầu của `validate`, chạy riêng từng `node test/<tên>.test.mjs` còn lại như phiên part 01 đã làm. Chạy `git diff master --name-only` và xác nhận mọi đường dẫn nằm trong danh sách AC7.4 (đã gồm `plugins/frontend/.manifest.json` từ part 01). Commit qua `git-workflow`.
