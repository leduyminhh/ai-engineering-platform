# Đóng request sạch sau merge — Part 01 Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** W25, W26, W27 trong `check-request.mjs`, nguồn thứ hai của `suspectMerged`, `ledger.mjs --minors`, chỉ dẫn `finish.md`/`final-review.md`/template/`docs-conventions.md`, quy tắc tách test ở hai skill backend, bump version và khoá.
**Architecture:** một hàm export `inProgressMergedInto` ở `check-request.mjs` (git tiêm được, mọi lỗi → `null`) cho cả W25 và `status.mjs`; W26 và W27 là tuỳ chọn mới của `checkRequest` mặc định tắt nên lời gọi cũ không đổi hành vi; `listMinors` dùng chung bộ đọc ledger với `listRulings`.
**Tech Stack:** Node 20 thuần (ESM, không phụ thuộc), test contract/pin của repo chạy qua `test/validate.mjs`.
**Spec:** ../../design.md
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/artifact-templates/scripts/check-request.mjs` | `inProgressMergedInto`, `strayRequestFiles`, W25, W26, W27, nối `main()` | Task 1, 2, 3 |
| `test/contract/35-artifact-templates.contract.mjs` | Ca W25 (repo git thật và git giả), W26, W27 | Task 1, 2, 3 |
| `cli/lib/status.mjs` | `listOpenRequests` thêm nguồn `suspectMerged` thứ hai | Task 4 |
| `test/status.test.mjs` | Ca `suspectMerged` nguồn thứ hai (thư mục tạm riêng) | Task 4 |
| `core/skills/plan-execution/scripts/ledger.mjs` | `--minors`, bộ đọc ledger dùng chung với `--rulings` | Task 5 |
| `test/contract/98-ledger-rulings.contract.mjs` | Ca `--minors` | Task 5 |
| `core/skills/plan-execution/references/finish.md` | Bước docs (minor, docs lỗi thời, file giữ), G3 (ADR `Proposed`, minor), bước `check-request` nêu W25/W26 | Task 6 |
| `core/skills/plan-execution/references/prompts/final-review.md` | Mục soát docs lỗi thời | Task 6 |
| `core/skills/artifact-templates/references/design.template.md` | Mục `## Minor còn mở` | Task 6 |
| `core/skills/artifact-templates/references/docs-conventions.md` | Quy tắc file được giữ, `.aip/runs/<request>/` | Task 6 |
| `core/skills/artifact-templates/SKILL.md` | Mô tả W25–W27 | Task 7 |
| `core/skills/plan-execution/SKILL.md` | Mô tả `ledger.mjs --minors` | Task 7 |
| `CLAUDE.md` | Dòng 58: W1–W26 và `--minors` (W27 là mục thứ ba của cùng cụm) | Task 7 |
| `plugins/backend/skills/backend-testing/SKILL.md` | Quy tắc tách test cần container, hàng `T6` | Task 8 |
| `plugins/backend/skills/backend-code-review/references/review-dimensions.md` | Dòng `major` ở trục 5 | Task 8 |
| `test/content/59-request-closure-hygiene.pin.mjs` | Pin nội dung các AC dạng grep | Task 9 |
| `core/.manifest.json`, `plugins/backend/.manifest.json`, `plugins/frontend/.manifest.json`, `plugins/_versions.lock.json` | Bump `1.39.0`/`1.18.0`/`1.18.9` và khoá | Task 10 |

## Global Constraints
- Cảnh báo W25, W26, W27 chỉ là gợi ý (exit 0); không script nào ghi `design.md` hay ADR. Không dùng "đảm bảo", "loại bỏ" trong chữ của cảnh báo hay chỉ dẫn.
- Chuỗi cảnh báo nguyên văn: W25 `nội dung nhánh <branch> đã có trong <head>: nếu đã merge vào nhánh gốc, đặt "merged <hash>" và xoá plan.md`; W26 `ADR <tên file> còn Proposed khi request đã merged: người chốt Status (engineering-adr)`; W27 `<tên>: file làm việc nằm ngoài tài liệu quyết định; chuyển sang .aip/runs/<request>/`.
- Git chỉ đọc (`rev-parse`, `show`); lỗi git hoặc ngoài repo → không cảnh báo, không ném lỗi. Chữ ký git tiêm: `git(args, cwd)` ném lỗi khi lệnh thoát khác 0; mặc định `execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] })`.
- Danh sách file được giữ trong thư mục request: `brief.md`, `requirement.md`, `design.md`, `plan.md`, `report.md`, `evol.jsonl`, `parts/`, `research/`, cộng `tasks.md` (xem Review Focus 5: `tasks.md` là đầu ra của `workflow-feature` Bước 3 và nằm trong `FILES` của `check-request.mjs`, báo nó là file làm việc là báo nhầm). Mốc W27: request tên `<yyyy-mm-dd>-<slug>` từ `2026-12-07`; tên khác hoặc sớm hơn thì không cảnh báo.
- Không đường dẫn tuyệt đối của máy người dùng, không tên project hay test thật của project đã chấm trong nội dung dưới `plugins/` và `core/` (contract 57). Văn bản dưới `plugins/` và `core/`: tiếng Việt có dấu, UTF-8 không BOM, LF; `description` skill không đổi.
- Comment mới trong mã theo `AGENTS.md`: tiếng Việt, 1–2 dòng, chỉ lý do.
- Không đụng `docs/requests/2026-12-07-aip-evolution-loop/` hay worktree `.claude/worktrees/aip-evolution-loop-*`; chỉ stage file của task. Không xoá hay di chuyển file của request cũ.
- Lệnh test dùng `node test/validate.mjs --only <chuỗi con tên module>` cho vòng nhanh; `npm test` chỉ ở Task 10.

## Review Focus
1. HEAD detached, HEAD trùng nhánh nêu tên, và blob `HEAD:./design.md` khác dòng Trạng thái của working tree (kể cả khác CRLF/LF) đều không ra W25: Task 1, ca tham số hoá trong `35-artifact-templates.contract.mjs`.
2. Link tới ADR trỏ ra ngoài `docs/decisions/` (vd `../../../README.md`) không bao giờ được đọc và không ra W26: Task 2, ca "link ngoài docs/decisions".
3. `ledger.mjs <plan> --minors` khi chưa có `.aip/` không tạo thư mục nào và in `(không có minor hoãn)`: Task 5, ca trong `98-ledger-rulings.contract.mjs`.
4. Request tên không có tiền tố ngày, hoặc ngày trước 2026-12-07, có file lạ thì không W27: Task 3, ca `2026-12-01-x` và thư mục tên thường.
5. `tasks.md` (đầu ra hợp lệ của `workflow-feature`) không bị W27: Task 3, ca trong bảng AC6.1.

### Task 1: W25 và hàm dùng chung `inProgressMergedInto`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25 phút
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4
**Files:**
- Modify: `core/skills/artifact-templates/scripts/check-request.mjs`
- Test: `test/contract/35-artifact-templates.contract.mjs`

**Interfaces:**
- Consumes: `requestStatusToken`, `STATUS_LINE_RE`, `linesOf` đã có trong `check-request.mjs`.
- Produces: `inProgressMergedInto({ designPath, git })` trả `{ branch, head }` hoặc `null` (export); tuỳ chọn `mergedInto` của `checkRequest(texts, opts)`; `main()` tự tính `mergedInto`.

- [ ] **Step 1:** Viết test đỏ (khối mới sau khối 8b trong `35-artifact-templates.contract.mjs`, dùng lại helper `quiet` và mẫu repo tạm của khối `--base`). AC1.1: repo git thật trong thư mục tạm (`git init -q`, `git symbolic-ref HEAD refs/heads/master`, cấu hình user, commit `docs/requests/r1/design.md` có dòng `- Trạng thái: in-progress — nhánh feature/x`); `cr.main([dir])` in đúng một dòng `[W25]` nêu `feature/x` và `master`. Chạy `node test/validate.mjs --only artifact-templates`, thấy đỏ (chưa có W25).
- [ ] **Step 2:** Thêm ca tham số hoá AC1.2–AC1.4 gọi `cr.inProgressMergedInto({ designPath, git })` với git giả và design ghi ra thư mục tạm: HEAD `feature/x` → `null`; `in-progress — PR nhánh feature/x` với HEAD `master` → `{ branch: 'feature/x', head: 'master' }`; `show` trả dòng Trạng thái khác (hoặc ném lỗi: file chưa commit) → `null`; `show` trả cùng dòng nhưng working tree CRLF → khác `null`; `rev-parse` trả `HEAD` (detached) → `null`; git ném lỗi ở mọi lệnh → `null`; Trạng thái `draft`, `approved`, `merged`, `abandoned` và `in-progress` không nêu nhánh → `null`. Thêm một ca `checkRequest({ 'design.md': … }, { mergedInto: { branch: 'feature/x', head: 'master' } })` ra đúng một W25 tại dòng Trạng thái, và không có `mergedInto` thì không W25.
- [ ] **Step 3:** Cài `inProgressMergedInto` theo mục A của `design.md`: đọc dòng `- Trạng thái:` đầu tiên bằng `requestStatusToken` (khác `in-progress` → `null`), tách nhánh bằng `/—\s*(?:PR\s+)?nhánh\s+(\S+)/`, `head = git(['rev-parse','--abbrev-ref','HEAD'], dir)` (`HEAD` hoặc trùng nhánh → `null`), `git(['show','HEAD:./design.md'], dir)` rồi so dòng Trạng thái đã `trim` hai đầu; mọi ngoại lệ bắt trong hàm trả `null`. Thêm `mergedInto` vào `checkRequest` (cảnh báo W25 theo chuỗi ở Global Constraints), nối vào `main()` bằng git mặc định, cập nhật dòng chú thích đầu file. Comment một dòng nêu lý do so với `HEAD:` (squash/fast-forward để nguyên dòng).
- [ ] **Step 4:** Chạy `node test/validate.mjs --only artifact-templates`, thấy xanh; chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-07-request-closure-hygiene` để chắc request này không dính W25. Ghi `red:` (lệnh Step 1, exit khác 0) và `tests:` (lệnh Step 4, exit 0) vào ledger. Commit qua `git-workflow`.

### Task 2: W26 — ADR còn `Proposed` khi request đã merged
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20 phút
**Phủ AC:** AC1.5
**Files:**
- Modify: `core/skills/artifact-templates/scripts/check-request.mjs`
- Test: `test/contract/35-artifact-templates.contract.mjs`

**Interfaces:**
- Consumes: tuỳ chọn `mergedInto` và `inProgressMergedInto` của Task 1 (`checkRequest(texts, { mergedInto })`).
- Produces: tuỳ chọn `readDecision(href)` của `checkRequest` (trả nội dung ADR hoặc `null`; `href` là đường dẫn link đã bỏ `#fragment`, tính từ thư mục request); `main()` cấp `readDecision` chỉ đọc file `.md` nằm dưới `docs/decisions/`.

- [ ] **Step 1:** Viết test đỏ trong khối W25 của Task 1 hoặc khối mới cạnh nó (`checkRequest` với `readDecision` giả): `requirement.md` link `../../decisions/0001-x.md` (ADR có `- Trạng thái: Proposed`) và Trạng thái `merged` → đúng một `[W26]` nêu `0001-x.md`; cùng ADR với `Status: Proposed` → có; `Accepted` → không; request `draft` không có `mergedInto` → không; `mergedInto` khác `null` → có; link `../../../README.md` (ngoài `docs/decisions/`) → không gọi `readDecision` ra file thật và không W26; không có `readDecision` → không W26. Chạy `node test/validate.mjs --only artifact-templates`, thấy đỏ.
- [ ] **Step 2:** Cài W26 theo mục B của `design.md`: điều kiện bật (Trạng thái `merged` hoặc `mergedInto`), gom link markdown `](<href>)` `.md` của `requirement.md`/`design.md` (bỏ fragment), khớp dòng `Trạng thái:`/`Status:` rồi `Proposed` không phân biệt hoa thường (sau `-`/`*`/`**` tuỳ chọn), cảnh báo tại dòng link. `main()` cấp `readDecision` resolve theo thư mục request và từ chối đường dẫn ra ngoài `<docs>/decisions` (cùng cách `readSpec` chặn ra ngoài `docs/specs`).
- [ ] **Step 3:** Chạy lại `node test/validate.mjs --only artifact-templates`, thấy xanh; đọc `docs/decisions/_TEMPLATE.md` để chắc dòng mẫu `<Proposed | Accepted | …>` không khớp (grep một dòng). Ghi `red:`/`tests:` vào ledger, commit qua `git-workflow`.

### Task 3: W27 — file làm việc nằm trong thư mục request
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25 phút
**Phủ AC:** AC6.1
**Files:**
- Modify: `core/skills/artifact-templates/scripts/check-request.mjs`
- Test: `test/contract/35-artifact-templates.contract.mjs`

**Interfaces:**
- Consumes: `SPEC_SINCE` làm mẫu cách gác mốc ngày, `checkRequest(texts, opts)`.
- Produces: `strayRequestFiles(dir, { since })` trả mảng tên mục lạ của thư mục request (`since` là chuỗi ngày `yyyy-mm-dd`: thư mục không tên `<yyyy-mm-dd>-<slug>` hoặc ngày trước `since` trả `[]`; bỏ `since` thì không gác mốc); hằng `STRAY_SINCE = '2026-12-07'`; tuỳ chọn `strays` của `checkRequest` (mảng tên; thiếu = tắt W27).

- [ ] **Step 1:** Viết test đỏ trong `35-artifact-templates.contract.mjs` (thư mục tạm có `docs/requests/<tên>/`, chạy `cr.main([dir])`, lọc dòng `[W27]`): `2026-12-08-x` có `trial-1.md` → đúng một `[W27]` nêu `trial-1.md` và `.aip/runs/`; `2026-12-01-x` có `trial-1.md` → không; `2026-12-08-y` chỉ có `brief.md`, `requirement.md`, `design.md`, `plan.md`, `report.md`, `evol.jsonl`, `tasks.md`, `parts/`, `research/` → không; `2026-12-08-z` có thư mục `logs/` → một `[W27]`. Thêm ca `strayRequestFiles(dir)` không `since` trả `trial-1.md` cho cả `2026-12-01-x` và `2026-12-08-x`. Chạy `node test/validate.mjs --only artifact-templates`, thấy đỏ.
- [ ] **Step 2:** Cài `strayRequestFiles`, `STRAY_SINCE`, tuỳ chọn `strays` và cảnh báo W27 (một cảnh báo mỗi mục, chuỗi ở Global Constraints), nối vào `main()` (`readdir` thư mục request, truyền `strays: strayRequestFiles(dir, { since: STRAY_SINCE })`). Bỏ qua tên bắt đầu bằng `.` (`.gitkeep`) [giả định: design không nêu, tệp dấu chấm không phải file làm việc]. Cập nhật dòng chú thích đầu file và chuỗi `usage` nếu cần.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only artifact-templates`, thấy xanh; chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-07-request-closure-hygiene` và xác nhận không có W27 (dòng cuối `parts/` và hai file docs đều hợp lệ). Ghi `red:`/`tests:` vào ledger, commit qua `git-workflow`.

### Task 4: `aip status --requests` — nguồn `suspectMerged` thứ hai
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20 phút
**Phủ AC:** AC1.6
**Files:**
- Modify: `cli/lib/status.mjs`
- Test: `test/status.test.mjs`

**Interfaces:**
- Consumes: `inProgressMergedInto({ designPath, git })` của Task 1 (import từ `check-request.mjs`, cùng chỗ `parsePartTable`, `requestStatusToken`, `STATUSES`).
- Produces: `listOpenRequests` trả `suspectMerged = nguồnCũ || nguồnMới`; hình dạng `{ name, status, suspectMerged }` không đổi.

- [ ] **Step 1:** Viết test đỏ trong `test/status.test.mjs` bằng thư mục tạm riêng (không thêm hàng vào fixture hiện có: các ca cũ đếm đúng 6 request và so chuỗi JSON). Fixture: `2026-11-01-i-hoan-thien` với `- Trạng thái: in-progress — nhánh feature/hoan-thien` (khác `feature/<slug bỏ ngày>`). Git giả trả lời `rev-parse --abbrev-ref HEAD` và `show HEAD:./design.md`, ném lỗi ở `show-ref` (nhánh đã xoá): HEAD `master` và dòng có trong `HEAD:design.md` → `suspectMerged === true`; HEAD `feature/hoan-thien` → `false`; `show` trả dòng khác hoặc ném lỗi → `false`; giữ ca nhánh `feature/<slug>` là tổ tiên (cách dò cũ) vẫn `true`. Chạy `node test/status.test.mjs`, thấy đỏ.
- [ ] **Step 2:** Sửa `listOpenRequests`: giữ khối `feature/<slug>`, thêm `inProgressMergedInto({ designPath: path.join(dir, e.name, 'design.md'), git })` (git của `listOpenRequests`, cùng chữ ký `(args, cwd)`), `suspectMerged = nguồnCũ || nguồnMới`. Không chép logic W25 vào `status.mjs`.
- [ ] **Step 3:** Chạy `node test/status.test.mjs`, thấy xanh (mọi ca cũ vẫn xanh, vì git giả cũ ném lỗi ở lệnh lạ và hàm trả `null`). Chạy `grep -c "HEAD:" cli/lib/status.mjs` thấy `0`. Ghi `red:`/`tests:` vào ledger, commit qua `git-workflow`.

### Task 5: `ledger.mjs --minors`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20 phút
**Phủ AC:** AC2.1
**Files:**
- Modify: `core/skills/plan-execution/scripts/ledger.mjs`
- Test: `test/contract/98-ledger-rulings.contract.mjs`

**Interfaces:**
- Consumes: `workspaceDirs(planArg, deps)` của `workspace.mjs`, `listRulings` hiện có.
- Produces: `ledger.mjs <plan.md|requestDir> --minors` in `- [<part>] <dòng>` cho mỗi dòng bắt đầu `minor (deferred):` (root trước, part theo tên), rỗng → `(không có minor hoãn)`, exit 0, không ghi file; `--minors` ở vị trí đối số thứ nhất → usage, exit 2; hàm đọc ledger dùng chung với `--rulings` (hành vi `--rulings` không đổi).

- [ ] **Step 1:** Viết test đỏ cuối khối `try` của `98-ledger-rulings.contract.mjs` (dùng lại `root`, `plan`, `deps`, `capture`): ghi vào ledger root hai dòng `minor (deferred): …` bằng `L.main` (qua `validateLine`, không có tiền tố sự kiện nên được nhận) và vào ledger part `02-api` một dòng; `--minors` in ba dòng `- [root] minor (deferred): …`, `- [root] …`, `- [02-api] …` (root trước), exit 0, ledger không đổi; không có minor (request khác) → `(không có minor hoãn)`, exit 0, không tạo `.aip`; `L.main(['--minors'], deps)` → exit 2 và không ghi. `calc: 2 + 1 = 3`. Chạy `node test/validate.mjs --only ledger-rulings`, thấy đỏ.
- [ ] **Step 2:** Tách vòng đọc ledger của `listRulings` thành một hàm dùng chung trả các dòng theo `[part, dòng]` (chỉ tách khi bớt được vòng lặp trùng), thêm `listMinors` lọc `minor (deferred):`, rẽ `--minors` trước mọi kiểm dòng như `--rulings`, cập nhật chuỗi `usage` và dòng chú thích đầu file.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only ledger-rulings`, thấy xanh (ca `--rulings` cũ giữ nguyên). Ghi `red:`/`tests:` vào ledger, commit qua `git-workflow`.

### Task 6: Chỉ dẫn `finish.md`, `final-review.md`, template và `docs-conventions.md`
**Kind:** DOCS
**TDD:** không — văn bản chỉ dẫn; Task 9 viết pin kiểm lệnh và tên khoá trong đó
**Ước lượng:** 25 phút
**Phủ AC:** AC1.8, AC2.2, AC2.3, AC3.1, AC3.2, AC6.3
**Files:**
- Modify: `core/skills/plan-execution/references/finish.md`
- Modify: `core/skills/plan-execution/references/prompts/final-review.md`
- Modify: `core/skills/artifact-templates/references/design.template.md`
- Modify: `core/skills/artifact-templates/references/docs-conventions.md`
- Test: `test/content/59-request-closure-hygiene.pin.mjs` (viết ở Task 9)

**Interfaces:**
- Consumes: `ledger.mjs <plan.md gốc> --minors` (Task 5), W25/W26 (Task 1–2), danh sách file được giữ (Global Constraints).
- Produces: không có (văn bản).

- [ ] **Step 1:** `finish.md` mục "Thứ tự" bước 1 ("Cập nhật docs"): thêm ba ý. (a) Chép minor: lấy bằng `node <thư mục skill plan-execution>/scripts/ledger.mjs <plan.md gốc> --minors`, chép mọi `minor (deferred)` vào mục `## Minor còn mở` của `design.md` (tuỳ chọn, bỏ khi rỗng), giữ `— task <n>` ở mỗi dòng, thêm `(đã sửa <hash>)` cho minor đã sửa ở vòng review cuối; ledger git-ignore nên không chép thì mất. (b) Soát docs lỗi thời: `CLAUDE.md` (phần ngoài khối baseline do `aip init` quản lý), `README.md`/`README_VI.md`, `project-knowledge/*` đối chiếu điều design đổi (kiến trúc, lệnh, cấu trúc thư mục, file được nhắc mà không còn tồn tại); câu lệch thì sửa ở bước này. (c) File được giữ trong thư mục request (`brief.md`, `requirement.md`, `design.md`, `plan.md` (xoá khi merged), `report.md`, `evol.jsonl`, `tasks.md`, `parts/`, `research/`); file làm việc để ở `.aip/runs/<request>/`.
- [ ] **Step 2:** `finish.md` bước 3 (chạy `check-request.mjs`): nêu W25 (request còn `in-progress` dù nhánh nêu tên đã có trong nhánh hiện tại) và W26 (ADR `Proposed`) là cảnh báo người dùng xử lý hoặc ghi vào `remaining_risks`. Bước 7 (G3): thêm vào tin nhắn hai khối: ADR `Proposed` mà `requirement.md`/`design.md` link tới (người dùng chốt Status theo `engineering-adr`) và các mục `## Minor còn mở` (hỏi mục nào thành follow-up). Chỉ thêm đoạn trong mục có sẵn, không thêm H2 (contract 81).
- [ ] **Step 3:** `final-review.md` mục "Cách làm": thêm một mục đối chiếu `CLAUDE.md` (ngoài khối baseline), `README.md`/`README_VI.md`, `project-knowledge/*` với điều design đổi; kiểm bằng `grep`/`ls` rằng đường dẫn và lệnh được trích còn tồn tại trước khi trích; câu lệch là finding có `file:line` (thường `minor`, `major` nếu lệnh hướng dẫn chạy sai). `design.template.md`: thêm `## Minor còn mở` sau `## Rủi ro và câu hỏi mở`, ghi chú tuỳ chọn, bỏ khi không có minor. `docs-conventions.md` (tiếng Anh, như file): thêm một gạch đầu dòng nêu danh sách file được giữ và `.aip/runs/<request>/` cho file làm việc, đặt cạnh gạch "Docs location and format"; ghi chú W25–W27 cạnh đoạn W23/W24.
- [ ] **Step 4 (đối chiếu khẳng định với code):** liệt kê từng khẳng định kiểm được vừa viết (tên cờ `--minors`, tên mục `## Minor còn mở`, mã W25/W26/W27, đường dẫn `.aip/runs/<request>/`, danh sách file được giữ), đối chiếu từng khẳng định với `ledger.mjs`, `check-request.mjs` và Global Constraints bằng grep, ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task; dòng `lệch` thì sửa cho đúng code. Chạy `grep -rn "docs/requests/<[^>]*>/\(trial\|turn\|task-\)" core/skills/plan-execution` và ghi kết quả (kỳ vọng 0 dòng; dòng `task-loop.md` 215 trỏ `parts/<nn>-<part-slug>/plan.md` nên giữ). Commit qua `git-workflow`.

### Task 7: Mô tả script trong `SKILL.md` và `CLAUDE.md`
**Kind:** DOCS
**TDD:** không — văn bản mô tả; mã đã có test ở Task 1–5
**Ước lượng:** 15 phút
**Phủ AC:** AC1.8, AC2.2
**Files:**
- Modify: `core/skills/artifact-templates/SKILL.md`
- Modify: `core/skills/plan-execution/SKILL.md`
- Modify: `CLAUDE.md`
- Test: `test/content/59-request-closure-hygiene.pin.mjs` (viết ở Task 9)

**Interfaces:**
- Consumes: tên mã và cờ từ Task 1–5.
- Produces: không có (văn bản).

- [ ] **Step 1:** `core/skills/artifact-templates/SKILL.md` (dòng nêu W10–W14 và dòng ~108 liệt kê cảnh báo): thêm W25 (còn `in-progress` dù nhánh đã có trong nhánh hiện tại), W26 (ADR `Proposed` của request đã merged), W27 (file làm việc trong thư mục request từ 2026-12-07). `core/skills/plan-execution/SKILL.md` dòng nêu `scripts/ledger.mjs` (~120): thêm `--minors` (liệt kê `minor (deferred)`, chỉ đọc). `CLAUDE.md` dòng 58: sửa "warns W1–W24" thành "W1–W27" và nêu W25–W27 một cụm ngắn; mô tả `ledger.mjs` thêm `--minors` nếu dòng đó nêu `--rulings`. Không đổi `description` frontmatter. [Quyết định so với design: design ghi "W1–W26"; W27 cùng request nên ghi "W1–W27".]
- [ ] **Step 2 (đối chiếu khẳng định với code):** đối chiếu từng khẳng định (mã cảnh báo, tên cờ, mốc 2026-12-07) với `check-request.mjs` và `ledger.mjs` bằng grep, ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task, sửa dòng `lệch`. Commit qua `git-workflow`.

### Task 8: Quy tắc tách test cần container ở `backend-testing` và `backend-code-review`
**Kind:** DOCS
**TDD:** không — văn bản chỉ dẫn; Task 9 viết pin kiểm cụm lệnh và hàng `T6`
**Ước lượng:** 20 phút
**Phủ AC:** AC4.1, AC4.2, AC4.3
**Files:**
- Modify: `plugins/backend/skills/backend-testing/SKILL.md`
- Modify: `plugins/backend/skills/backend-code-review/references/review-dimensions.md`
- Modify: `plugins/backend/skills/backend-testing/references/java-python-testing.md` (đang dùng marker `slow`, trái quy tắc marker `integration`)
- Test: `test/content/59-request-closure-hygiene.pin.mjs` (viết ở Task 9)

**Interfaces:**
- Consumes: không có.
- Produces: không có (văn bản).

- [ ] **Step 1:** `backend-testing/SKILL.md` bước 0 và bước 2: thêm quy tắc lệnh test mặc định (`mvn test`, `./gradlew test`, `pytest`) chạy xanh không cần Docker; test cần container (Testcontainers, DB/broker thật) tách bằng hậu tố `*IT` + failsafe (Maven), task `integrationTest` (Gradle) hoặc marker `@pytest.mark.integration` loại khỏi lần chạy mặc định; sửa dòng Gradle ở bước 0 cho khớp. Thêm hàng `| T6 | Test cần container tách khỏi lệnh test mặc định (`*IT`/`integrationTest`/marker) | 2 | Đổi tên hoặc gắn marker trước khi báo xong |` vào `## Bảng gate` (đúng một hàng bắt đầu `| T6 |`). Đọc `references/java-python-testing.md`: nếu nó nêu cách đặt tên trái quy tắc thì sửa trong file đó (và thêm vào `**Files:**` kèm lý do một vế), không thì để nguyên.
- [ ] **Step 2:** `review-dimensions.md` trục 5 "Test coverage": thêm một dòng: test **thêm trong diff** dùng Testcontainers hoặc DB/broker thật mà tên `*Test` và không có marker/hậu tố tách (chạy ở pha unit) là finding `major`; test cũ ngoài diff không báo. Không đổi `SKILL.md` của `backend-code-review` (trục 5 đủ chỗ).
- [ ] **Step 3 (đối chiếu khẳng định với code):** đối chiếu từng khẳng định (tên lệnh, marker, hậu tố, tên task Gradle) với `references/java-python-testing.md` và `test-strategy.md` bằng grep, ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task, sửa dòng `lệch`. Commit qua `git-workflow`.

### Task 9: Pin nội dung `59-request-closure-hygiene`
**Kind:** TOOLING
**TDD:** không — pin kiểm văn bản đã viết ở Task 6–8; chỉ khoá lệnh, tên khoá và ngưỡng (AGENTS.md, mục Testing)
**Ước lượng:** 20 phút
**Phủ AC:** AC1.7, AC1.8, AC2.2, AC2.3, AC3.1, AC3.2, AC4.1, AC4.2, AC4.3, AC6.3
**Files:**
- Create: `test/content/59-request-closure-hygiene.pin.mjs`
- Test: `test/content/59-request-closure-hygiene.pin.mjs`

**Interfaces:**
- Consumes: văn bản của Task 6–8, `inProgressMergedInto` (Task 1; đọc tên hàm trong `status.mjs`).
- Produces: pin `59-...` mà part 02 mở rộng (AC5.9, AC5.11).

- [ ] **Step 1:** Viết pin theo mẫu `58-llm-app-guidance.pin.mjs` (`export default async function run({ ok, ctx })`, tên mỗi `ok` nêu ID AC). AC1.7: `status.mjs` không có chuỗi `HEAD:` và có `inProgressMergedInto`. AC1.8: `finish.md` có `Proposed`, `W25`, `W26`. AC2.2: `finish.md` có `Minor còn mở` và `--minors`. AC2.3: `design.template.md` có `## Minor còn mở`. AC3.1: `finish.md` có `CLAUDE.md` và `project-knowledge`. AC3.2: `final-review.md` có `README` và `CLAUDE.md`. AC4.1: `backend-testing/SKILL.md` có `không cần Docker` và ≥ 3 dòng chứa `failsafe`/`integrationTest`/`pytest.mark.integration`. AC4.2: đúng một dòng bắt đầu `| T6 |`. AC4.3: `review-dimensions.md` có `Testcontainers` và `ngoài diff`. AC6.3: `finish.md` và `docs-conventions.md` đều có `.aip/runs/<request>/`; không dòng nào của `core/skills/plan-execution` khớp `docs/requests/<[^>]*>/(trial|turn|task-)`. Chú thích đầu file nêu AC kiểm ở nơi khác (AC6.4, AC7.x).
- [ ] **Step 2:** Chạy `node test/validate.mjs --only request-closure` (kiểm `validate.mjs` tự nạp `*.pin.mjs` mới; nếu không khớp tên module thì dùng chuỗi con khác), thấy xanh. Commit qua `git-workflow`.

### Task 10: Phát hành part 01 (bump, khoá, `npm test`)
**Kind:** TOOLING
**TDD:** không — bước phát hành, không có hành vi mới
**Ước lượng:** 30 phút
**Phủ AC:** AC6.4, AC7.1, AC7.2, AC7.3, AC7.4
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/backend/.manifest.json`
- Modify: `plugins/frontend/.manifest.json` (build chép `design.template.md` vào `frontend-init`, hash frontend đổi)
- Modify: `docs/requests/2026-12-07-request-closure-hygiene/requirement.md` (nới AC7.4, thêm bump frontend theo lựa chọn của người dùng)
- Modify: `docs/requests/2026-12-07-request-closure-hygiene/design.md`
- Modify: `docs/requests/2026-12-07-request-closure-hygiene/parts/01-dong-request/plan.md`
- Modify: `plugins/_versions.lock.json`
- Test: `test/content/59-request-closure-hygiene.pin.mjs`

**Interfaces:**
- Consumes: mọi thay đổi của Task 1–9.
- Produces: core `1.39.0`, backend `1.18.0`, frontend `1.18.9` (part 02 bump core `1.40.0`).

- [ ] **Step 1:** Đọc số thật từ `core/.manifest.json` (`1.38.5`), `plugins/backend/.manifest.json` (`1.17.0`) và `plugins/frontend/.manifest.json` (`1.18.8`); bump `core` lên `1.39.0`, `backend` lên `1.18.0`, `frontend` lên `1.18.9`; `plugins/engineering` không đổi.
- [ ] **Step 2:** Chạy tuần tự (mỗi lệnh một lần gọi): `npm run build`; `node cli/lib/versions.mjs --lock`; `node test/validate.mjs --build --only versions`; thấy cả ba exit 0.
- [ ] **Step 3:** Chạy `npm test` một lần, ghi số ca và exit code vào ledger; ca đỏ có sẵn (vd `hook-copy-alias-brace AC3.4`, ngưỡng 1 giây đỏ theo tải máy) thì ghi tên và lý do, không có ca đỏ nào khác. Chạy `git diff master --name-only` và xác nhận mọi đường dẫn nằm trong danh sách AC7.4 và không có đường dẫn dưới `core/hooks/`, `adapters/`, `workflows/`, `evals/`, `plugins/engineering/`, và không có đường dẫn dưới `plugins/frontend/` ngoài `plugins/frontend/.manifest.json`; chạy `git diff master --name-status -- docs/requests | grep -v "2026-12-07-request-closure-hygiene"` thấy rỗng (AC6.4). Commit qua `git-workflow`.
