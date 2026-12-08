# Phân loại minor lúc kết thúc nhánh Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** minor hoãn được phân loại (sửa ngay, gộp follow-up, bỏ kèm lý do) lúc kết thúc nhánh, và aip đếm đúng minor chưa xử lý bằng một hàm dùng chung.
**Architecture:** `openMinors` export từ `check-request.mjs` (nguồn duy nhất), `review.mjs` và cảnh báo W29 gọi nó; quy trình ở `finish.md` bước 1 và 7 trỏ tới reference mới `minor-triage.md`; template và docs đếm cảnh báo cập nhật theo.
**Tech Stack:** Node.js 20+ ESM không phụ thuộc, test tự viết (`test/contract/*.mjs`, `test/content/*.pin.mjs`, `test/review.test.mjs`), tài liệu markdown tiếng Việt.
**Spec:** design.md
**Requirement:** requirement.md

Lệnh kiểm [giả định] vì repo chưa có `project-knowledge/quality-bar.md`: `npm test` (toàn project, theo `CLAUDE.md`); từng task dùng `node test/validate.mjs --build --only <chuỗi>` và `node test/review.test.mjs`. Ca `P4e AC1.3` của `test/contract/94-permission-modes.contract.mjs` đỏ sẵn vì `aip-gate.json` của máy, không liên quan.

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/artifact-templates/scripts/check-request.mjs` | `openMinors`, `MINOR_SINCE`, cảnh báo W29 | Task 1 |
| `cli/lib/review.mjs` | trường `minors` dùng `openMinors` | Task 1 |
| `test/contract/35-artifact-templates.contract.mjs` | test `openMinors` và W29 | Task 1 |
| `test/review.test.mjs` | test đếm minor ở trang review | Task 1 |
| `core/skills/plan-execution/references/minor-triage.md` | ngưỡng ba kết quả, định dạng dòng, quy trình sửa ngay | Task 2 |
| `core/skills/plan-execution/references/finish.md` | bước 1 chép + phân loại, bước 7 thẻ G3 | Task 2 |
| `core/skills/plan-execution/SKILL.md` | liệt kê reference mới ở mục Tham chiếu | Task 2 |
| `core/skills/artifact-templates/references/design.template.md` | mục `## Minor đã phân loại`, ghi chú `## Minor còn mở` | Task 2 |
| `test/content/62-minor-triage.pin.mjs` | pin nội dung (AC1.1–1.4, AC3.2, AC4.1) | Task 2, 3, 4 |
| `core/skills/artifact-templates/references/docs-conventions.md` | mô tả W29, phạm vi `W1–W29` | Task 3 |
| `core/skills/artifact-templates/SKILL.md` | mô tả W29, phạm vi `W1–W29` | Task 3 |
| `CLAUDE.md`, `README.md`, `README_VI.md`, `docs/specs/README.md` | phạm vi `W1–W29` | Task 3 |
| `docs/requests/2026-12-07-request-closure-hygiene/design.md` | một dòng minor cũ ghi `(đã sửa <hash>)` | Task 4 |
| `docs/requests/2026-12-08-project-quality-bar-setup/design.md` | một dòng minor cũ ghi `(đã sửa <hash>)` | Task 4 |
| `docs/specs/artifact-templates/spec.md`, `docs/specs/workflows/spec.md`, `docs/specs/cli-wizard/spec.md` | R21/R19/R11 đổi, R23/R34 thêm, hàng Lịch sử | Task 5 |
| `core/.manifest.json`, `plugins/*/.manifest.json` cần bump, `plugins/_versions.lock.json` | version gate | Task 6 |

## Global Constraints
- Văn bản dưới `core/` và docs: tiếng Việt có dấu, UTF-8 không BOM, LF; code định danh và khoá config tiếng Anh. Không đường dẫn tuyệt đối của máy người dùng.
- Định dạng dòng phân loại nguyên văn: `- <mô tả> — task <n> — <kết quả>`; kết quả ∈ `sửa ngay (đã sửa <hash>)` | `gộp follow-up F<n> (<tên nhóm>)` | `bỏ: <lý do>`; mục `## Minor đã phân loại (<yyyy-mm-dd>)`.
- Mục xong của `## Minor còn mở`: kết thúc bằng `đã sửa <hash 7–40 hex>)`, tuỳ dấu chấm hoặc khoảng trắng cuối, không phân biệt hoa thường (`/đã sửa [0-9a-f]{7,40}\)[.\s]*$/i`).
- `MINOR_SINCE = '2026-12-08'`; trần sửa ngay: 10 mục mỗi commit.
- Thứ tự ngưỡng: `bỏ` → `sửa ngay` → `gộp follow-up`, mục khớp đầu tiên thắng; không chắc thì `gộp follow-up`.
- Số liệu gốc: 78 minor = 34 bỏ + 25 gộp follow-up (6 nhóm) + 19 sửa ngay.
- Commit qua skill `core:git-workflow`: header tiếng Anh, body tiếng Việt, `-F`, không `Co-Authored-By`; nhánh `feature/minor-triage`; một lệnh Bash mỗi lần gọi, không `&&`.
- Không đổi `AGENTS.md`, `core/agents/AGENTS.template.md`, `core/hooks`, adapter, `workflows/`.
## Review Focus
- Mục gập dòng có `(đã sửa <hash>)` ở dòng thứ hai vẫn là xong: Task 1, ca `openMinors` ở `35-artifact-templates.contract.mjs`.
- `Đã sửa` viết hoa, dấu chấm cuối và cụm "đã sửa" trong mô tả không có hash: Task 1, cùng ca tham số hoá đó và ca `buildReview` ở `test/review.test.mjs`.
- W29 không bắn khi Trạng thái khác `merged`, request dated trước `2026-12-08`, hoặc minor chỉ nằm ở `## Minor đã phân loại`: Task 1, ca W29 ở contract 35.
- `finish.md` mới vẫn chứa từ khoá của pin `59-request-closure-hygiene.pin.mjs` (AC1.8, AC2.2, AC3.1, AC6.3): Task 2, chạy lại pin 59.
- Hai design cũ không còn mục mở nhưng nội dung quyết định không đổi: Task 4, ca dữ liệu của pin 62.

### Task 1: `openMinors`, W29 và trang review
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC2.1, AC2.2, AC3.1
**Files:**
- Modify: `core/skills/artifact-templates/scripts/check-request.mjs`
- Modify: `cli/lib/review.mjs`
- Test: `test/contract/35-artifact-templates.contract.mjs`
- Test: `test/review.test.mjs`

**Interfaces:**
- Consumes: `linesOf(text)` và `checkRequest(texts, { requestName, … })` đã có trong `check-request.mjs`; `buildReview` của `review.mjs`.
- Produces: `openMinors(text)` trả `[{ line, text }]` (`line` 1-based của dòng đầu mục), `MINOR_SINCE` (chuỗi `'2026-12-08'`), cảnh báo mã `W29` do `checkRequest`.

- [ ] **Step 1:** Viết test đỏ trong `35-artifact-templates.contract.mjs` (cạnh khối W28, mục 7b): một ca tham số hoá `openMinors` theo AC2.1 (bảy mục mẫu và dòng `- g` ngoài mục, kỳ vọng trả đúng `d`, `e`, `f` kèm số dòng; văn bản không có mục trả `[]`) và ca W29 theo AC3.1 (`checkRequest` với `requestName: '2026-12-08-x'`, Trạng thái `merged abc1234`, hai mục mở và một mục đã sửa → đúng hai W29 có `line` của từng mục; các ca im lặng: Trạng thái `in-progress`, request `2026-12-07-x`, mọi mục đã sửa, không có mục, minor chỉ ở `## Minor đã phân loại`, thiếu `requestName`). Thêm ca vào `test/review.test.mjs` cạnh ca AC5.1: design fixture có các mục của AC2.1 → mục `Minor còn mở` báo `3 minor chưa xử lý`.
- [ ] **Step 2:** Chạy `node test/validate.mjs --build --only 35-artifact` và `node test/review.test.mjs`, thấy đỏ ở các ca mới (`openMinors` chưa tồn tại).
- [ ] **Step 3:** Hiện thực `export const MINOR_SINCE` và `export function openMinors(text)` trong `check-request.mjs` theo Global Constraints (mục = dòng `- ` cộng các dòng gập kế tiếp tới dòng trống hoặc `#`; xong khi khớp biểu thức ở Global Constraints), rồi W29 cạnh W28 trong cùng khối `status === 'merged'`, một `warn` cho mỗi mục mở, thông điệp tiếng Việt nêu số dòng, đoạn đầu mục và `plan-execution/references/minor-triage.md`.
- [ ] **Step 4:** Trong `review.mjs` import `openMinors`, đổi `minors` ở dòng 145 thành `openMinors(design ?? '')` (nơi dùng ở dòng 184 giữ nguyên, chỉ đếm); xoá bộ lọc `/đã sửa/`.
- [ ] **Step 5:** Chạy lại hai lệnh ở Step 2, thấy xanh; chạy `node test/validate.mjs --build --only 59` để chắc không ca nào của request trước vỡ. Commit qua `core:git-workflow`: `feat(core): count open minors with one shared function and warn W29`.

### Task 2: Quy trình phân loại ở `finish.md`, reference và template
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4
**Files:**
- Create: `core/skills/plan-execution/references/minor-triage.md`
- Create: `test/content/62-minor-triage.pin.mjs`
- Modify: `core/skills/plan-execution/references/finish.md`
- Modify: `core/skills/plan-execution/SKILL.md`
- Modify: `core/skills/artifact-templates/references/design.template.md`
- Test: `test/content/62-minor-triage.pin.mjs`

**Interfaces:**
- Consumes: `openMinors` và W29 của Task 1 (chỉ nhắc tên trong docs).
- Produces: reference `minor-triage.md` mà `finish.md` trỏ tới; mục `## Minor đã phân loại` mà `openMinors` không đọc và W29 bỏ qua.

- [ ] **Step 1:** Viết `minor-triage.md` theo thiết kế: `## Mục lục`, `## Khi nào`, `## Ba kết quả` (bảng ngưỡng ở Global Constraints), `## Định dạng dòng`, `## Sửa ngay` (một commit `fix(...)` do agent domain theo `kind` làm, tối đa 10 mục, hash lấy từ `git log` sau commit, chạy trước full suite bước 4), `## Số liệu gốc` (78/34/25/19, ba ví dụ mỗi loại chép từ 6 design: `bỏ` và `gộp follow-up` từ mục "Minor đã phân loại (2026-12-08)"; `sửa ngay` từ các dòng `(đã sửa ffe64dbb)` của mục "Minor còn mở", vì mục phân loại không có dòng `sửa ngay` nào).
- [ ] **Step 2:** Sửa `finish.md`: bước 1 thay đoạn "Chép minor" bằng chép → phân loại → sửa ngay → ghi `## Minor đã phân loại (<ngày>)`, trỏ `references/minor-triage.md`, giữ câu về `--minors` và `— task <n>`; bước 7 đổi khối `## Minor còn mở` thành khối kết quả phân loại (đếm từng loại, nhóm `F<n>`, lý do mục bỏ, hash commit sửa ngay) với một quyết định gom, bỏ câu "hỏi mục nào thành follow-up". Không thêm H2 (mục lục `finish.md` không đổi). Thêm dòng trỏ `minor-triage.md` vào mục Tham chiếu của `plan-execution/SKILL.md`.
- [ ] **Step 3:** Sửa `design.template.md`: ghi chú `## Minor còn mở` (chỉ minor chưa phân loại, bỏ khi đã phân loại hết) và thêm `## Minor đã phân loại (<yyyy-mm-dd>)` sau đó kèm ghi chú định dạng dòng.
- [ ] **Step 4:** Viết `test/content/62-minor-triage.pin.mjs` (chỉ từ khoá và lệnh, không pin câu văn): AC1.1 (`Minor đã phân loại`, `minor-triage.md` trong `finish.md`), AC1.2 (không còn `hỏi mục nào thành follow-up`, `Minor đã phân loại` ≥ 2 lần), AC1.3 (`minor-triage.md` có `Mục lục`, `bỏ:`, `sửa ngay`, `gộp follow-up`, `78`), AC1.4 (template có hai mục). Số 62 còn trống: kiểm `ls test/content`.
- [ ] **Step 5 (đối chiếu khẳng định với code):** liệt kê tên hàm, hằng, số, đường dẫn và lệnh trong phần vừa viết (`openMinors`, `MINOR_SINCE`, `ledger.mjs --minors`, 10 mục, 78/34/25/19, đường dẫn reference), đối chiếu bằng grep với `check-request.mjs` và `ledger.mjs`, ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task, sửa dòng lệch.
- [ ] **Step 6:** Chạy `node test/validate.mjs --build --only 59`, `--only 62`, `--only 81` (mục lục reference) và `--only 70` (ngân sách byte nếu có), thấy xanh. Commit: `docs(core): add minor triage step and thresholds to finish`.

### Task 3: Phạm vi cảnh báo `W1–W29` và mô tả W29
**Kind:** DOCS
**Ước lượng:** 10'
**Phủ AC:** AC3.2
**Files:**
- Modify: `core/skills/artifact-templates/references/docs-conventions.md`
- Modify: `core/skills/artifact-templates/SKILL.md`
- Modify: `CLAUDE.md`
- Modify: `README.md`
- Modify: `README_VI.md`
- Test: `test/content/62-minor-triage.pin.mjs`

**Interfaces:**
- Consumes: `MINOR_SINCE` và thông điệp W29 của Task 1.
- Produces: không có.

- [ ] **Step 1:** `grep -rn "W1–W28"` trên năm file trên và `docs/specs/README.md`, đổi `W1–W28` thành `W1–W29`; thêm một câu mô tả W29 (request `merged` từ `2026-12-08` còn minor chưa xử lý ở `## Minor còn mở`) vào `docs-conventions.md` cạnh W25–W28 và vào `artifact-templates/SKILL.md`; `CLAUDE.md` chỉ đổi phạm vi và một vế W29 nếu mục đó đã liệt kê W25–W28.
- [ ] **Step 2:** `docs/specs/README.md` đổi cùng phạm vi nếu có chuỗi đó (file spec sống: chỉ đổi con số, không đổi R).
- [ ] **Step 3:** Thêm ca vào pin 62 (AC3.2): `W1–W28` không còn ở năm file và `docs/specs/README.md`; `docs-conventions.md` và `SKILL.md` chứa `W29`.
- [ ] **Step 4 (đối chiếu khẳng định với code):** bảng `khẳng định → file:line → khớp|lệch` cho `W29`, `2026-12-08`, `## Minor còn mở` so với `check-request.mjs` và `review.mjs`; sửa dòng lệch.
- [ ] **Step 5:** Chạy `node test/validate.mjs --build --only 62` xanh. Commit: `docs: extend warning range to W29`.

### Task 4: Sửa dữ liệu hai request cũ
**Kind:** DOCS
**Ước lượng:** 10'
**Phủ AC:** AC4.1
**Files:**
- Modify: `docs/requests/2026-12-07-request-closure-hygiene/design.md`
- Modify: `docs/requests/2026-12-08-project-quality-bar-setup/design.md`
- Test: `test/content/62-minor-triage.pin.mjs`

**Interfaces:**
- Consumes: `openMinors(text)` của Task 1.
- Produces: không có.

- [ ] **Step 1:** Closure-hygiene: dòng "`finish.md` bước 1 chưa nói rõ chép minor có bắt buộc không…" (`## Minor còn mở`) đã được sửa ở `ffe64dbb` (chuỗi "Moved verbatim" không còn trong `docs-conventions.md`; xác nhận bằng `git show ffe64dbb`); thêm `(đã sửa ffe64dbb)` ở cuối dòng, không đổi chữ còn lại. Quality-bar-setup: dòng "Quyết định 3 lệch quyết định 16…" ghi "(đã sửa ở bước gộp)"; tìm commit sửa bằng `git log -S"cần người duyệt chốt" -- docs/requests/2026-12-08-project-quality-bar-setup`, thay cụm bằng `(đã sửa <hash>)`; nếu không xác định được commit thì chuyển dòng sang `## Minor đã phân loại (2026-12-08)` với kết quả `bỏ: đã sửa ở bước gộp của request, không có commit riêng`.
- [ ] **Step 2:** Thêm ca dữ liệu vào pin 62 (AC4.1): đọc hai design trên, `openMinors` trả rỗng; chạy `checkRequest` hoặc CLI `check-request.mjs` trên mọi thư mục `docs/requests/2026-12-0[78]-*` và khẳng định không có `[W29]`.
- [ ] **Step 3:** Chạy `node test/validate.mjs --build --only 62` xanh và `node cli/index.mjs status --review --json`, đếm mục `Minor còn mở` trong `action` ra `0` (ghi kết quả vào báo cáo). Commit: `docs(requests): mark two legacy deferred minors as fixed`.

### Task 5: Spec sống
**Kind:** DOCS
**Ước lượng:** 15'
**Phủ AC:** AC5.2, AC6.1
**Files:**
- Modify: `docs/specs/artifact-templates/spec.md`
- Modify: `docs/specs/workflows/spec.md`
- Modify: `docs/specs/cli-wizard/spec.md`

**Interfaces:**
- Consumes: kết quả Task 1–2 (tên hàm, tên reference, hằng).
- Produces: không có.

- [ ] **Step 1:** Làm theo `## Ảnh hưởng spec` của design: `artifact-templates/R21` đổi (template có thêm mục `## Minor đã phân loại` và ghi chú mới), thêm `artifact-templates/R23` (W29 và `openMinors`, kèm `MINOR_SINCE`), `workflows/R19` đổi (finish bước 1 phân loại, thẻ G3), thêm `workflows/R34` (`minor-triage.md`: ba kết quả, thứ tự ngưỡng, trần 10, sửa ngay một commit trước full suite), `cli-wizard/R11` đổi (mục `Minor còn mở` đếm mục chưa xong theo `openMinors`). Mỗi R có `Nguồn:` trỏ design và test (`35-artifact-templates.contract.mjs`, `test/review.test.mjs`, `62-minor-triage.pin.mjs`); thêm hàng Lịch sử cho từng spec, theo đúng định dạng bảng sẵn có.
- [ ] **Step 2 (đối chiếu khẳng định với code):** bảng `khẳng định → file:line → khớp|lệch` cho mọi tên và số trong R mới (so với code Task 1 và docs Task 2); sửa dòng lệch.
- [ ] **Step 3:** Chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-08-minor-triage/ --base master`: không còn W10–W14; không `[W29]` (design chưa có mục minor). Commit: `docs(specs): record minor triage in living specs`.

### Task 6: Version gate và `npm test`
**Kind:** TOOLING
**TDD:** không — chỉ bump version, build và chạy suite; không có hành vi mới để viết test đỏ
**Ước lượng:** 20'
**Phủ AC:** AC5.1
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/frontend/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/contract/60-versions.contract.mjs`

**Interfaces:**
- Consumes: mọi thay đổi Task 1–5.
- Produces: không có.

- [ ] **Step 1:** Đọc version hiện tại trong `core/.manifest.json` (1.43.4 tính tới lúc lập plan), bump minor (1.44.0); `design.template.md` được `frontend-init` chép khi build nên bump `plugins/frontend/.manifest.json` (patch). Plugin nào khác bị `node cli/lib/versions.mjs --lock` từ chối vì nội dung đổi mà version không đổi thì bump nốt.
- [ ] **Step 2:** Chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock`; nếu lệnh từ chối, bump theo thông báo và chạy lại tới khi ghi được `plugins/_versions.lock.json`.
- [ ] **Step 3:** Chạy `npm test`; mong đợi xanh, ngoại trừ ca `P4e AC1.3` đỏ sẵn. Đỏ ca khác thì sửa trong phạm vi plan rồi chạy lại. Commit: `chore(core): bump core and frontend for minor triage`.
