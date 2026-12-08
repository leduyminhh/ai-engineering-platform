# Hỏi cấu hình test và review của project — Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** workflow và `plan-execution` dò lệnh test/lint/build, hỏi một thẻ khi project chưa có `project-knowledge/quality-bar.md`, ghi file có mục `## Review`; plan, full suite và review đọc file; `qualityBarLoosening` báo khi mục Review hạ mức.
**Architecture:** nội dung projected (core `plan-execution`, `artifact-templates`; engineering `engineering-plan-writing`; `workflows/feature`, `workflows/bugfix`) cộng một script core (`review-package.mjs`); xem mục Architecture của `CLAUDE.md`.
**Tech Stack:** Node.js 20+ ESM, zero dependency; test qua `node test/validate.mjs`.
**Spec:** design.md
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/artifact-templates/references/quality-bar.template.md` | Khuôn file: cột `Phạm vi`, mục `## Review` | Task 1 |
| `core/skills/plan-execution/scripts/review-package.mjs` | `qualityBarLoosening` báo nới mục Review và phạm vi | Task 1 |
| `test/content/46-quality-bar.pin.mjs` | Ca unit của `qualityBarLoosening` và template | Task 1 |
| `core/skills/plan-execution/references/quality-bar-setup.md` | Thủ tục dò, hỏi một thẻ, ghi, đường nhanh, ai đọc | Task 2 |
| `core/skills/plan-execution/SKILL.md` | Trỏ reference mới | Task 2 |
| `test/content/61-quality-bar-setup.pin.mjs` | Pin nội dung reference, task-loop, finish, workflow, plan-structure | Task 2, 3, 4 |
| `core/skills/plan-execution/references/task-loop.md` | Review từng task theo cấu hình, sàn, auditor, công cụ quét | Task 3 |
| `core/skills/plan-execution/references/finish.md` | Full suite lấy lệnh từ file; người duyệt phụ ở G3 | Task 3 |
| `core/skills/plan-execution/references/inline.md` | Auditor theo cấu hình | Task 3 |
| `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` | Chọn lệnh theo `Phạm vi`, chỉ đọc file | Task 4 |
| `workflows/feature/WORKFLOW.md` | Bước 1 đọc/dò; Bước 2 thẻ cùng tin nhắn gom | Task 4 |
| `workflows/bugfix/WORKFLOW.md` | Bước 1 đọc/dò; Bước 5 thẻ khi cỡ đủ | Task 4 |
| `workflows/bugfix/references/small.md` | Đường nhanh không hỏi, không ghi | Task 4 |
| `core/.manifest.json`, `plugins/engineering/.manifest.json`, `workflows/.manifest.json` | Bump version | Task 5 |
| `plugins/_versions.lock.json` | Lock sau build | Task 5 |

## Global Constraints
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF. Không đổi `description` của skill hay workflow nào; `test/routing/rank1.lock.json` không đổi.
- Định dạng file (contract giữa template, reference, script, skill), nguyên văn từ `design.md` mục B–C:
  - Header Lệnh kiểm: `| Lệnh | Ngưỡng | Owner | Phạm vi |`; ô 4 thiếu = `toàn project`.
  - `## Review` là bảng `| Khoá | Giá trị |`, đặt sau `## Ngoại lệ`. Bốn khoá và mức (thấp → cao), mặc định:
    `Review từng task`: `chỉ cuối` → `theo cỡ` → `mọi task`, mặc định `theo cỡ`;
    `Auditor ở review cuối`: `tắt` → `bật`, mặc định `bật`;
    `Công cụ quét ở review cuối`: `tắt` → tên công cụ (không rỗng), mặc định `tắt`;
    `Người duyệt diff G3`: bắt đầu bằng `người dùng`, thêm người sau dấu phẩy, mặc định `người dùng`.
  - Chuẩn hoá trước khi so: trim, chữ thường, gộp khoảng trắng, tách người duyệt theo dấu phẩy (design, quyết định 17).
  - Dòng báo mới (sau các dòng cũ, cùng tiền tố `- project-knowledge/quality-bar.md: `): `hạ mục Review <khoá>: <cũ> → <mới>`; `giá trị Review không hợp lệ, cần xét <khoá>: <mới>`; `bỏ người dùng khỏi Người duyệt diff G3, cần xét: <cũ> → <mới>`; `đổi phạm vi, cần xét <lệnh>: <cũ> → <mới>`.
- Cụm nguyên văn AC grep (giữ đúng chữ, đúng số lần): trong `quality-bar-setup.md`: `cùng tin nhắn gom`, `Đã có file thì không hỏi` (đúng 1), `Subagent không hỏi` (đúng 1), `tối đa 3 câu` (đúng 1), `<...>`, `không coi là lệnh`, `không tự đặt ngưỡng`, `không ghi dòng placeholder`, `[giả định]`, `docs(quality-bar)`, `commit đầu`, `git-workflow`, `nhánh protected`, `không tính là bỏ review cuối`; không có chuỗi khớp `[0-9]+ ?%`. Trong `task-loop.md`: một dòng chứa cả `luôn review từng task`, `nhạy cảm` và `TDD`; `review cuối toàn nhánh luôn chạy`; `quality-bar.md`. Trong `finish.md`: `quality-bar.md`. Trong `small.md`: `không hỏi và không ghi`. Trong `plan-structure.md`: `chỉ đọc`, `quality-bar.md`, `Phạm vi`. Trong `workflows/feature/WORKFLOW.md`: `cùng tin nhắn gom`, `quality-bar`.
- Trần 14.999 ký tự cho `build/claude/plugins/workflows/skills/workflow-feature/SKILL.md` và `workflow-bugfix/SKILL.md` (đầu plan: 14.873 và 14.910).
- Version: core `1.40.1` → `1.41.0`; engineering `2.18.1` → `2.19.0`; workflows `3.21.1` → `3.22.0`.
- Baseline worktree: `P4e AC1.3` đỏ do `.claude/aip-gate.json` cục bộ (đã biết); clone sạch phải 0 fail.
- Spec sống (`docs/specs/workflows`, `docs/specs/artifact-templates`) cập nhật ở bước kết thúc nhánh theo `finish.md`, không trong task.

## Review Focus
- Bản cũ không có mục `## Review` so với bản mới có `chỉ cuối` phải báo; có `theo cỡ` không báo — ca ở Task 1 (`46`).
- Giá trị viết hoa hoặc thừa khoảng trắng (`Theo cỡ`, `người dùng ,tester`) không bị báo nhầm `cần xét` — ca ở Task 1 (`46`).
- Bản cũ dùng header 3 cột (không có `Phạm vi`) so với bản mới 4 cột `toàn project` không báo `đổi phạm vi` — ca ở Task 1 (`46`).
- `Người duyệt diff G3` đổi `người dùng, tester` → `tester` phải báo; → `người dùng` không báo (bỏ người phụ không phải hạ) — ca ở Task 1 (`46`).
- Sửa `WORKFLOW.md` vượt trần ký tự — đo ở Task 4 step cuối và Task 5 (AC8.3).

### Task 1: Template có mục Review và qualityBarLoosening báo hạ mức
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC4.1, AC4.2, AC4.3, AC7.1, AC7.2, AC7.3, AC7.4
**Files:**
- Modify: `core/skills/artifact-templates/references/quality-bar.template.md`
- Modify: `core/skills/plan-execution/scripts/review-package.mjs`
- Test: `test/content/46-quality-bar.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `## Review` (bảng `| Khoá | Giá trị |`, bốn khoá ở Global Constraints), cột `Phạm vi`; `qualityBarLoosening(oldText, newText)` giữ tên và chữ ký.

- [ ] **Step 1:** Thêm ca vào `46-quality-bar.pin.mjs` (mỗi ca ghi ID AC trong thông điệp): AC4.1 header 4 cột trong template; AC4.2 đủ bốn khoá; AC4.3 bốn mặc định; AC7.1 `mọi task` → `theo cỡ` trả đúng một dòng `hạ mục Review Review từng task: mọi task → theo cỡ`; AC7.2 các ca báo/không báo của auditor, công cụ quét, người duyệt, giá trị lạ `cần xét`, chiều nâng, bản cũ thiếu mục Review; AC7.3 `toàn project` → `be` báo `đổi phạm vi, cần xét`, `be` → `toàn project` không báo; Review Focus dòng 1–4. Chạy `node test/validate.mjs --only quality-bar` → đỏ ở các ca mới, ca cũ xanh.
- [ ] **Step 2:** Sửa template theo design mục B (cột `Phạm vi` cuối, `## Review` sau `## Ngoại lệ` với bốn khoá và mặc định, `sources` thêm thư mục request này). Sửa `review-package.mjs`: đọc `## Review` và ô 4 của `## Lệnh kiểm` qua `tableRows` đã có, áp quy tắc design mục C, E và quyết định 17; giữ nguyên các dòng báo cũ. Chạy `node test/validate.mjs --only quality-bar` → exit 0 (AC7.4: mọi ca cũ vẫn xanh).
- [ ] **Step 3:** Commit qua `git-workflow` (`feat(core): …`).

### Task 2: Reference quality-bar-setup và trỏ từ plan-execution
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC1.3, AC1.4, AC1.6, AC2.1, AC2.2, AC2.3, AC2.4, AC3.1, AC3.2, AC3.3, AC3.4, AC5.2, AC6.3
**Files:**
- Create: `core/skills/plan-execution/references/quality-bar-setup.md`
- Modify: `core/skills/plan-execution/SKILL.md`
- Test: `test/content/61-quality-bar-setup.pin.mjs` (Create)

**Interfaces:**
- Consumes: `## Review` và cột `Phạm vi` (Task 1)
- Produces: `references/quality-bar-setup.md` với các H2 `## Mục lục`, `## Khi nào kiểm file`, `## Dò lệnh và ngưỡng`, `## Hỏi một thẻ`, `## Ghi file và commit`, `## Bỏ qua phần hỏi và đường nhanh`, `## Ai đọc file`

- [ ] **Step 1:** Tạo `61-quality-bar-setup.pin.mjs` theo khuôn các pin cùng thư mục (`export default async function run({ ok, ctx })`), kiểm AC1.1 (phần reference), AC1.3, AC1.4, AC1.6 (đúng số lần), AC2.1–AC2.4 (AC2.2: dòng đầu chứa `quality-bar.md` đứng trước dòng đầu chứa `tech-stack.yml`), AC3.1–AC3.4, AC5.2, AC6.3 (phần reference), và đủ bảy H2. Chạy `node test/validate.mjs --only quality-bar-setup` → đỏ (file chưa có).
- [ ] **Step 2:** Viết reference theo design mục A, D và quyết định 2, 3, 7, 9, 14, 16, 18, 19; bảng `## Ai đọc file` theo mục D; `## Mục lục` khớp các H2 (contract `81-references`). Thêm một dòng ở `SKILL.md` của `plan-execution` (bước 1 Chuẩn bị và mục Tham chiếu) trỏ `references/quality-bar-setup.md` và mục Review. Chạy `node test/validate.mjs --only quality-bar-setup` → exit 0 và `node test/validate.mjs --only references` → exit 0.
- [ ] **Step 3:** Đối chiếu khẳng định với code: liệt kê từng tên file, đường dẫn, khoá, lệnh trong reference; grep hoặc đọc nguồn (`quality-bar.template.md`, `review-package.mjs`, `ask-user.md`, `task-size.md`, `tech-stack.yml`); ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task; dòng `lệch` sửa hoặc gắn `[Unverified]`.
- [ ] **Step 4:** Commit qua `git-workflow` (`docs(core): …`).

### Task 3: Vòng task, kết thúc nhánh và inline đọc mục Review
**Kind:** DOCS
**Ước lượng:** 20'
**Phủ AC:** AC5.3, AC6.1, AC6.2, AC6.3
**Files:**
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Modify: `core/skills/plan-execution/references/finish.md`
- Modify: `core/skills/plan-execution/references/inline.md`
- Test: `test/content/61-quality-bar-setup.pin.mjs`

**Interfaces:**
- Consumes: `references/quality-bar-setup.md` (Task 2), `## Review` (Task 1)
- Produces: không có

- [ ] **Step 1:** Thêm ca vào `61`: AC5.3 (`quality-bar.md` có trong `finish.md` và `task-loop.md`), AC6.1 và AC6.2 (một dòng chứa `luôn review từng task` cùng `nhạy cảm` và `TDD`), AC6.3 (`review cuối toàn nhánh luôn chạy` trong `task-loop.md`). Chạy `node test/validate.mjs --only quality-bar-setup` → đỏ ở ca mới.
- [ ] **Step 2:** Sửa theo design mục F: `task-loop.md` mục "Cỡ task và review từng task" (`mọi task`, `theo cỡ`, `chỉ cuối` và sàn) và mục "Review cuối và các điểm cố định" (auditor, công cụ quét theo quyết định 18); `finish.md` bước 4 (lệnh full suite theo `Phạm vi`, thiếu file thì dò và ghi evidence) và thẻ G3 (người duyệt phụ chỉ hiện, không đổi quyền); `inline.md` (auditor theo cấu hình). Chạy `node test/validate.mjs --only quality-bar-setup` → exit 0; `node test/validate.mjs --only references` → exit 0 (mục lục `task-loop.md` vẫn khớp).
- [ ] **Step 3:** Đối chiếu khẳng định với code như Task 2 step 3 (nguồn: `task-size.md`, `prompts/final-review.md`, `quality-bar.template.md`); ghi bảng vào báo cáo.
- [ ] **Step 4:** Commit qua `git-workflow` (`docs(core): …`).

### Task 4: Plan-writing và hai workflow trỏ quality-bar
**Kind:** DOCS
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.2, AC1.5, AC5.1, AC5.4, AC8.3
**Files:**
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md`
- Modify: `workflows/feature/WORKFLOW.md`
- Modify: `workflows/bugfix/WORKFLOW.md`
- Modify: `workflows/bugfix/references/small.md`
- Test: `test/content/61-quality-bar-setup.pin.mjs`

**Interfaces:**
- Consumes: `references/quality-bar-setup.md` (Task 2)
- Produces: không có

- [ ] **Step 1:** Thêm ca vào `61`: AC1.1 (`cùng tin nhắn gom` trong `workflows/feature/WORKFLOW.md`), AC1.2, AC1.5, AC5.1, AC5.4 theo lệnh grep của requirement. Chạy `node test/validate.mjs --only quality-bar-setup` → đỏ ở ca mới.
- [ ] **Step 2:** Sửa `plan-structure.md` (mục "Độ mịn step": lệnh lấy từ `project-knowledge/quality-bar.md` theo `Phạm vi` và kind, quyết định 5 và 19; skill chỉ đọc file; thiếu file thì dò và ghi `[giả định]`). Sửa hai `WORKFLOW.md` theo design mục G, mỗi chỗ một câu ngắn trỏ skill `plan-execution`, `references/quality-bar-setup.md`; `small.md` thêm dòng đường nhanh. Trước khi cắt chữ ở chỗ khác để giữ trần: grep câu đó trong `test/` (không cắt câu đang bị pin hay contract kiểm), ghi câu bị cắt vào báo cáo task (quyết định 15).
- [ ] **Step 3:** Chạy `npm run build`, rồi `node -e "for (const s of ['workflow-feature','workflow-bugfix']) { const n = require('fs').readFileSync('build/claude/plugins/workflows/skills/' + s + '/SKILL.md','utf8').length; console.log(s, n); if (n > 14999) process.exitCode = 1 }"` → exit 0 (AC8.3); `node test/validate.mjs --only quality-bar-setup` → exit 0; `node test/validate.mjs --build --only workflows` → exit 0.
- [ ] **Step 4:** Đối chiếu khẳng định với code như Task 2 step 3 (nguồn: `workflows/bugfix/references/small.md`, `quality-bar-setup.md`, `plan-structure.md` bảng kind); ghi bảng vào báo cáo.
- [ ] **Step 5:** Commit qua `git-workflow` (`docs(workflows): …`; diff chạm `plugins/engineering` thì nêu trong body).

### Task 5: Version, lock, routing và kiểm chứng toàn nhánh
**Kind:** TOOLING
**TDD:** không — chỉ bump version và chạy kiểm chứng, không có logic mới
**Ước lượng:** 20'
**Phủ AC:** AC8.1, AC8.2, AC8.3, AC8.4, AC8.5, AC8.6
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/engineering/.manifest.json`
- Modify: `workflows/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/contract/50-workflows.contract.mjs` (chỉ chạy, không sửa)

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Bump ba manifest theo Global Constraints. Chạy `npm run build` → exit 0; `node cli/lib/versions.mjs --lock` → exit 0; `node test/validate.mjs --build --only versions` → exit 0 (AC8.1, AC8.2).
- [ ] **Step 2:** Chạy lại lệnh đo ký tự của Task 4 step 3 → exit 0 (AC8.3). `node scripts/routing-score.mjs` → exit 0; `git diff master --name-only -- test/routing/rank1.lock.json` rỗng; `git diff master -U0 -- core plugins workflows | grep "^[-+]description:"` rỗng (AC8.4).
- [ ] **Step 3:** Lệnh AC8.6 (`git diff master --name-only | grep -v -E …` theo requirement) → rỗng.
- [ ] **Step 4:** Commit qua `git-workflow` (`chore(release): …`).
- [ ] **Step 5:** AC8.5 chạy ở bước full suite của `finish.md`: `npm test` ở worktree (chỉ `P4e AC1.3` được đỏ) và trên clone sạch của nhánh trong scratchpad (`git clone --no-local`, 0 fail); ghi hai kết quả vào ledger.
