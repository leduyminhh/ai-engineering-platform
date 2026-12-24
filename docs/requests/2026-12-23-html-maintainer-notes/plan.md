# Floor tĩnh không đếm chú thích HTML khối Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** `scripts/floor-score.mjs` đếm ba thành phần đọc từ file sau khi bỏ chú thích HTML khối; test viết trước; khoá floor hạ theo; spec R12 ghi quy tắc đếm.
**Architecture:** Một hàm xuất `stripBlockComments` trong `floor-score.mjs`, `readCp` gọi hàm đó; contract `59-floor` thêm ca tham số hoá và một ca đo `baseline`; khoá hạ bằng `--lock`.
**Tech Stack:** Node ESM, contract `test/contract/59-floor.contract.mjs`, `node scripts/floor-score.mjs`.
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `test/contract/59-floor.contract.mjs` | ca `stripBlockComments` (AC1.1) và ca đo `baseline` (AC1.3) | Task 1 |
| `scripts/floor-score.mjs` | hàm `stripBlockComments`, `readCp` dùng hàm đó, câu giải thích ở đầu file | Task 1 |
| `docs/specs/skill-quality/spec.md` | R12: quy tắc đếm mới và Nguồn | Task 1 |
| `test/floor/floor.lock.json` | khoá hạ bằng `--lock` | Task 1 |
| `docs/requests/2026-12-23-html-maintainer-notes/report.md` | số đo, bằng chứng AC, điều chưa kiểm | Task 2 |
| `docs/requests/2026-12-22-claude56-instructions/assessment.md` | ghi kết quả P10 | Task 2 |

## Global Constraints
- Quy tắc của `stripBlockComments(text)`, nguyên văn từ design: chuẩn hoá `\r\n` thành `\n`; duyệt từng dòng với trạng thái "đang trong fenced code" (mở bằng dòng có tối đa 3 khoảng trắng rồi ba ký tự ``` hoặc ~~~ trở lên, đóng bằng dòng cùng ký tự và độ dài tối thiểu bằng); ngoài fence, dòng bắt đầu bằng khoảng trắng rồi `<!--` mở một chú thích: tìm `-->` ở dòng đó hoặc các dòng sau; phần sau `-->` trên dòng đóng chỉ có khoảng trắng thì bỏ các dòng từ dòng mở đến dòng đóng (kể cả ký tự xuống dòng của dòng cuối); không tìm thấy `-->` hoặc còn chữ sau `-->` thì giữ nguyên.
- Ba thành phần đọc từ file (`baseline`, `claudeMd`, `claudeTemplates`) đếm qua hàm này; `skillListing`, `agentListing`, `bootstrap` giữ nguyên.
- Số dự kiến: `baseline` 11.436 → 11.346, tổng 45.547 → 45.457 (`calc: 11436 - 90 = 11346`, `calc: 45547 - 90 = 45457`); nếu khác thì dừng và đối chiếu quy tắc với hai marker ở `core/agents/AGENTS.template.md` dòng 6 và 152.
- Câu thêm vào R12 và chú thích đầu script: ba thành phần đọc từ file được đếm sau khi bỏ chú thích HTML khối; trang Memory chỉ nói về `CLAUDE.md`; [Unverified] với file `@import` (một quan sát ở phiên viết request cho thấy marker của `AGENTS.md` không vào ngữ cảnh) và với chú thích giữa dòng.
- Không sửa tay `floor.lock.json`; chỉ `node scripts/floor-score.mjs --lock`. Không đổi `core/`, `plugins/`, `templates/`, không bump plugin.
- Test không ghim con số 90; ca đo `baseline` so với `[...stripBlockComments(template)].length`.
- Đường cơ sở test: master `f17c14da` cho `npm test` exit 0 (14.556 pass, 0 fail đo ở nhánh P9 sau khi merge master cùng nội dung code); không chạy lại ở đầu.
- Lệnh kiểm lấy theo `CLAUDE.md` mục Commands [giả định: repo chưa có `project-knowledge/quality-bar.md`].
- `check-request.mjs` còn W7 cho AC1.2, AC2.1, AC2.2, AC3.1 (kiểm bằng lệnh hoặc báo cáo, không có test nhắc ID): không thêm test chỉ để tắt cảnh báo; W7 của AC1.1 và AC1.3 hết khi test của Task 1 nhắc hai ID đó; W13 hết khi R12 đổi.
- `build/` có thể cũ so với nhánh: chạy `npm run build` trước khi kiểm `versions.mjs` (AC2.1); không "sửa" lệch bằng `--lock` hay bump.

## Review Focus
- Quy tắc xử lý fenced code (``` và ~~~, độ dài fence), chú thích nhiều dòng, chú thích giữa dòng, chú thích không đóng, CRLF: có ca test cho từng loại và kết quả đúng.
- `readCp` chỉ đổi cho ba thành phần đọc từ file; ba thành phần còn lại không đổi.
- Khoá chỉ hạ bằng `--lock`; contract `59-floor` xanh; spec R12 sửa vừa đủ.
- Câu [Unverified] không nói quá nguồn.

### Task 1: Hàm `stripBlockComments`, test, khoá floor và spec R12
Ca `stripBlockComments` (AC1.1) và ca đo `baseline` (AC1.3) viết trước, chạy đỏ trước khi thêm hàm.
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC1.1, AC1.2, AC1.3
**Ước lượng:** 30 phút
**Files:**
- Modify: `scripts/floor-score.mjs`
- Modify: `docs/specs/skill-quality/spec.md`
- Modify: `test/floor/floor.lock.json`
- Test: `test/contract/59-floor.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `stripBlockComments(text: string): string` xuất từ `scripts/floor-score.mjs`, dùng bởi `measureFloor` và contract `59-floor`

- [ ] **Step 1:** Đo trước: `node scripts/floor-score.mjs --json` (kết quả mong đợi `baseline` 11.436, tổng 45.547; không `--lock`).
- [ ] **Step 2:** Thêm vào contract `59-floor` ca tham số hoá cho `F.stripBlockComments` (AC1.1 a–f, cả ``` và ~~~ ở ca d) và ca `a.components.baseline === [...F.stripBlockComments(template)].length`; chạy `node test/validate.mjs --only floor`; kết quả mong đợi: đỏ (hàm chưa tồn tại).
- [ ] **Step 3:** Thêm `stripBlockComments` vào `scripts/floor-score.mjs`, đổi `readCp` dùng hàm đó và thêm câu giải thích vào chú thích đầu file theo Global Constraints; chạy lại `node test/validate.mjs --only floor`; kết quả mong đợi: xanh.
- [ ] **Step 4:** `node scripts/floor-score.mjs --json`; kết quả mong đợi `baseline` 11.346, tổng 45.457, các thành phần khác không đổi; rồi `node scripts/floor-score.mjs --lock` (chỉ hạ) và `node scripts/floor-score.mjs` thoát 0.
- [ ] **Step 5:** Sửa R12 ở `docs/specs/skill-quality/spec.md` theo Global Constraints và thêm `[2026-12-23-html-maintainer-notes](../../requests/2026-12-23-html-maintainer-notes/design.md) (đổi: ba thành phần đọc từ file đếm sau khi bỏ chú thích HTML khối)` vào Nguồn.
- [ ] **Step 6:** Commit qua `core:git-workflow`, header `fix(floor): skip block HTML comments when measuring static floor`.

### Task 2: Báo cáo và ghi chú assessment
**Kind:** DOCS
**TDD:** không — chỉ tài liệu, kiểm bằng lệnh có sẵn
**Phủ AC:** AC2.1, AC2.2, AC3.1
**Ước lượng:** 20 phút
**Files:**
- Create: `docs/requests/2026-12-23-html-maintainer-notes/report.md`
- Modify: `docs/requests/2026-12-22-claude56-instructions/assessment.md`

**Interfaces:**
- Consumes: hàm, khoá và spec của Task 1
- Produces: không có

- [ ] **Step 1:** `npm run build`; `node cli/lib/versions.mjs`; kết quả mong đợi: "versions lock khớp build" (không bump).
- [ ] **Step 2:** Viết `report.md` (tiếng Việt có dấu): bảng AC → bằng chứng với số đo floor trước và sau; điều chưa kiểm ([Unverified] đúng chỗ: file `@import`, chú thích giữa dòng, `SKILL.md`, `.claude/rules/`); ghi rằng quan sát marker bị bỏ chỉ là một lần ở một phiên; ghi phương án B đã loại; ghi nhánh P9 cũng đổi `floor.lock.json` và `assessment.md` nên người merge sau chạy lại `--json` rồi `--lock` và ghép tay `assessment.md`; rút lui cần sửa tay khoá.
- [ ] **Step 3:** Thêm vào mục P10 của `assessment.md` một ghi chú ngắn: kết quả, số đo thật so với "khoảng 90 ký tự" của đề xuất, và nhãn [Unverified].
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `docs(requests): add report for html-maintainer-notes`.
