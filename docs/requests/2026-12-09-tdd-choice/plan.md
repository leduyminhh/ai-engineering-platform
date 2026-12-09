# Gate Kiểm thử chung Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Thêm gate Kiểm thử chung (header `**Kiểm thử:**` của `plan.md`: `TDD` hoặc `không viết test`), cho `FE-INT` được TDD, và cập nhật script, template, skill, agent, workflow cho khớp.
**Architecture:** `task-brief.mjs` đọc header qua `testMode(planText)` và tính `effectiveTdd(taskText, mode)`; `result-check.mjs`, `ledger.mjs` dùng lại; `check-request.mjs` thêm W30, W31 và đồng bộ bằng vector chung (test 33). Phần tài liệu đi qua pin `63-tdd-gate.pin.mjs`.
**Tech Stack:** Node.js ESM, zero dependency, test kiểu pin trong `test/content/` và `test/contract/`.
**Spec:** design.md
**Requirement:** không có
**Trạng thái:** approved — G2 duyệt 2026-12-09; đã thực thi đủ 11 task

Plan viết trên nhánh `claude/tdd-choice-2042c7`, chạy tuần tự (không chia part). Tổng ước lượng 259 phút (25 + 20 + 28 + 20 + 22 + 24 + 25 + 20 + 22 + 28 + 25), tới G3. Task 1–7 chỉ chạy test hẹp; Task 8 bump version, lock và chạy full suite.

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/plan-execution/scripts/task-brief.mjs` | `testMode`, `effectiveTdd(taskText, mode)`, `TDD_KINDS` thêm `FE-INT`, dòng brief | Task 1 |
| `core/skills/plan-execution/scripts/result-check.mjs` | Truyền `mode` vào `effectiveTdd` | Task 2 |
| `core/skills/plan-execution/scripts/ledger.mjs` | Truyền `mode` ở `taskCtx` | Task 2 |
| `core/skills/artifact-templates/scripts/check-request.mjs` | `FE-INT` ∈ `TDD_ALLOWED_KINDS`; W30, W31; bỏ W7–W9 cho plan `không viết test` | Task 3 |
| `core/skills/artifact-templates/references/plan.template.md` | Dòng header `**Kiểm thử:**`; chú thích `**TDD:**` | Task 4 |
| `core/skills/artifact-templates/references/quality-bar.template.md` | Câu sàn "TDD hiệu lực" | Task 4 |
| `core/skills/artifact-templates/SKILL.md` | Danh sách W thêm W30, W31 | Task 4 |
| `CLAUDE.md` | Danh sách W thêm W30, W31 | Task 4 |
| `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` | Mục "Trường TDD", header `**Kiểm thử:**`, chế độ `không viết test`, `FE-INT` là logic client | Task 5 |
| `plugins/engineering/skills/engineering-spec-writing/references/spec-structure.md` | Dòng `Kiểm thử:` ở `## Quyết định đã chốt` | Task 5 |
| `plugins/engineering/skills/engineering-tdd/SKILL.md` | Gọi trực tiếp thì viết, không hỏi gate | Task 5 |
| `core/skills/plan-execution/references/prompts/implementer.md` | Mục 3 ba nhánh; dòng `Kiểm thử:` của prompt | Task 6 |
| `core/skills/plan-execution/references/prompts/task-review.md` | Miễn kiểm test mới khi `không viết test` | Task 6 |
| `core/skills/plan-execution/references/prompts/final-review.md` | Miễn gate "mỗi AC ≥ 1 test"; `remaining_risks` | Task 6 |
| `core/skills/plan-execution/references/kinds.md` | `FE-INT` TDD khi `có`; chuỗi theo chế độ | Task 6 |
| `core/skills/plan-execution/references/task-loop.md` | TDD hiệu lực ở "Cỡ task" và sàn; chuỗi `không viết test` | Task 7 |
| `core/skills/plan-execution/references/task-size.md` | Dòng điều kiện TDD đọc "hiệu lực" | Task 7 |
| `core/skills/plan-execution/references/inline.md` | Ledger inline theo TDD hiệu lực; `không viết test` | Task 7 |
| `core/skills/plan-execution/references/quality-bar-setup.md` | Thứ tự ưu tiên khi vượt 4 câu; sàn "TDD hiệu lực" | Task 7 |
| `core/skills/plan-execution/SKILL.md` | Bước 1: thẻ Kiểm thử và `Ruling: kiểm thử` | Task 8 |
| `core/skills/plan-execution/references/ask-user.md` | Hàng "Gate Kiểm thử"; cột TDD ở G2 | Task 8 |
| `plugins/frontend/agents/frontend-data-integrator.md` | Nhánh TDD `có`; khoá `tdd` | Task 9 |
| `plugins/frontend/skills/frontend-data-integration/SKILL.md` | Bước test đỏ trước cho `FE-INT` TDD `có` | Task 9 |
| `workflows/feature/WORKFLOW.md` | Bước 2 câu Kiểm thử; dòng Gate miễn | Task 10 |
| `workflows/feature/references/clarify.md` | Câu Kiểm thử trong tin nhắn gom | Task 10 |
| `workflows/feature/references/task-loop.md` | Chuỗi `FE-INT` TDD; chế độ `không viết test` | Task 10 |
| `core/.manifest.json`, `plugins/engineering/.manifest.json`, `plugins/frontend/.manifest.json`, `workflows/.manifest.json` | Bump version | Task 11 |
| `plugins/_versions.lock.json` | Lock sau build | Task 11 |
| `test/content/33-request-parts.pin.mjs` | Vector `testMode`, `effectiveTdd`, `check-request`; golden brief | Task 1, 3 |
| `test/content/56-result-check.pin.mjs`, `test/content/32-superpowers-gap.pin.mjs` | Ca header cho `result-check` và `ledger` | Task 2 |
| `test/contract/35-artifact-templates.contract.mjs` | `TDD_ALLOWED_KINDS` có `FE-INT`; ca W21 | Task 3 |
| `test/content/63-tdd-gate.pin.mjs` | Mới: pin tài liệu của gate | Task 4–10 |

## Global Constraints

- Hai giá trị gate nguyên văn: `**Kiểm thử:** TDD` và `**Kiểm thử:** không viết test — <lý do>` (dấu `—`, lý do không rỗng). Header vắng hoặc giá trị lạ = hành vi cũ.
- Tập kind logic `BE`, `TOOLING`, `FE-INT`; `FE-UI`, `E2E`, `DB`, `CT`, `DOCS` không bao giờ có TDD hiệu lực `có`.
- Bảng hiệu lực: header vắng: `BE` có, kind khác không; header `TDD`: `BE`, `TOOLING`, `FE-INT` có, kind khác không; header `không viết test`: mọi kind không, thắng cả dòng `**TDD:** có` của task.
- Dòng `**TDD:**` của task: header `TDD` hoặc vắng thì dòng hợp lệ thắng; `có` chỉ với `BE`, `TOOLING`, `FE-INT`.
- Chú thích brief: `(mặc định theo kind)` khi header vắng, `(theo gate Kiểm thử)` khi do header; header `không viết test` thêm dòng `**Kiểm thử:** không viết test` ngay sau heading task.
- Brief của plan không có header phải giống từng byte brief sinh bởi `master` (`3f98c908`).
- W30: header sai giá trị hoặc `không viết test` thiếu lý do. W31: header `không viết test` cộng task `**TDD:** có`. Chỉ cảnh báo (exit 0).
- Gate không hỏi: việc "rõ và nhỏ → làm thẳng", `workflow-bugfix`, phiên part, subagent, skill gọi trực tiếp. `workflows/bugfix/` không đổi.
- Version: `core` 1.45.6 → 1.46.0; `engineering` 2.20.0 → 2.21.0; `frontend` 1.18.13 → 1.19.0; `workflows` 3.23.1 → 3.24.0; bump và `--lock` chỉ ở Task 11.
- Trần 14.999 ký tự cho `SKILL.md` build của `workflow-feature` (`workflows/R32`); `description` của mọi skill và workflow không đổi.
- `task-brief.mjs` và `check-request.mjs` không import nhau; đồng bộ bằng vector chung ở test 33.
- Pin 61 giữ nguyên: `quality-bar-setup.md` không thêm H2, cụm `Đã có file thì không hỏi` và `tối đa 3 câu` còn đúng một lần.
- Mỗi lệnh Bash một lần gọi, không `&&`. Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF; code và tên định danh tiếng Anh.
- Commit theo task qua skill `core:git-workflow`, header tiếng Anh `type(scope): summary`, không Co-Authored-By. Không push, không merge vào `master`.

## Review Focus

- Plan cũ không header chạy y như trước: golden brief byte-identical và vector cũ của 32/33/56 giữ nguyên (Task 1, 2).
- Header `không viết test` thắng task `**TDD:** có` ở cả bốn nơi đọc (`task-brief`, `result-check`, `ledger`, `check-request`): ca ở Task 1, 2, 3.
- `FE-UI` ghi `có` vẫn bị W21 ở mọi chế độ; `FE-INT` thì không: ca âm ở Task 3.
- Trần ký tự `workflow-feature`: Task 10 đo trước và sau khi sửa.
- Bugfix không đổi và gate không hỏi ở "rõ và nhỏ": pin Task 10 và `git diff` ở Task 11.

### Task 1: `testMode` và `effectiveTdd` theo header
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25 phút
**Phủ AC:** AC2.1, AC2.2, AC2.3
**Files:**
- Modify: `core/skills/plan-execution/scripts/task-brief.mjs`
- Test: `test/content/33-request-parts.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `testMode(planText: string): 'TDD' | 'không viết test' | undefined`; `effectiveTdd(taskText: string, mode?: 'TDD' | 'không viết test' | undefined): { value: 'có' | 'không', reason?: string, defaulted: boolean }`; `TDD_KINDS` gồm `BE`, `TOOLING`, `FE-INT`

- [ ] **Step 1 (golden):** Trước khi sửa script, chạy `task-brief.mjs` trên một plan mẫu không header (ba task: `BE` không dòng TDD, `FE-INT` không dòng TDD, `TOOLING` ghi `**TDD:** có`) và lưu ba brief vào fixture của test 33 làm chuỗi golden. Chạy `node test/validate.mjs --only request-parts`, thấy xanh (golden khớp code hiện tại).
- [ ] **Step 2 (đỏ):** Trong `33-request-parts.pin.mjs` thêm test tham số hoá `effectiveTdd` đủ 8 kind × ba trạng thái (`undefined`, `TDD`, `không viết test`) theo bảng ở Global Constraints, ca task `**TDD:** có` dưới `không viết test`, ca `**TDD:** không — lý do` dưới `TDD`, và ca `testMode` (header hợp lệ, thiếu lý do, giá trị lạ, header nằm trong khối code, header sau `### Task`). Chạy `node test/validate.mjs --only request-parts`, thấy đỏ vì `testMode` chưa có và `FE-INT` chưa thuộc `TDD_KINDS`.
- [ ] **Step 3:** Cài `testMode` (đọc dòng `**Kiểm thử:**` đầu tiên ngoài khối code, trước `### Task` đầu tiên), `effectiveTdd(taskText, mode)` và `withTddLine(taskText, mode)`; `main` gọi `testMode(planText)`. Chú thích brief theo Global Constraints. Không đổi chữ ký của `extractTask` và `taskField`.
- [ ] **Step 4:** Chạy `node test/validate.mjs --only request-parts`, thấy xanh gồm golden không đổi.
- [ ] **Step 5:** Commit `feat(plan-execution): read test gate header in task-brief` qua `core:git-workflow`.

### Task 2: `result-check` và `ledger` đọc header
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20 phút
**Phủ AC:** AC2.2, AC2.3
**Files:**
- Modify: `core/skills/plan-execution/scripts/result-check.mjs`
- Modify: `core/skills/plan-execution/scripts/ledger.mjs`
- Test: `test/content/56-result-check.pin.mjs`
- Test: `test/content/32-superpowers-gap.pin.mjs`

**Interfaces:**
- Consumes: `testMode(planText)` và `effectiveTdd(taskText, mode)` của Task 1
- Produces: không có

- [ ] **Step 1 (đỏ):** Ở `56-result-check.pin.mjs` thêm ca: plan có header `không viết test` và task `BE` ghi `**TDD:** có`, báo cáo không `tdd` thì không có `tdd-required`; plan có header `TDD`, task `FE-INT` không dòng TDD, báo cáo không `tdd` thì có `tdd-required`. Ở `32-superpowers-gap.pin.mjs` thêm ca ledger: plan header `không viết test`, task `TOOLING` ghi `**TDD:** có`, dòng complete không `red:` thì exit 0; plan header `TDD`, task `TOOLING` không dòng TDD, dòng complete thiếu `red:` thì exit 2. Chạy `node test/validate.mjs --only result-check` và `node test/validate.mjs --only superpowers-gap`, thấy các ca mới đỏ.
- [ ] **Step 2:** Sửa `result-check.mjs` (dòng gọi `effectiveTdd(taskText)`) và `taskCtx` của `ledger.mjs` để truyền `testMode(planText)`; `taskCtx` cần giữ plan text đã đọc.
- [ ] **Step 3:** Chạy lại hai lệnh trên, thấy xanh, các vector cũ giữ nguyên.
- [ ] **Step 4:** Commit `feat(plan-execution): honor test gate in result-check and ledger`.

### Task 3: `check-request` — `FE-INT`, W30, W31, bỏ W7–W9
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 28 phút
**Phủ AC:** AC2.1, AC2.4, AC2.5
**Files:**
- Modify: `core/skills/artifact-templates/scripts/check-request.mjs`
- Test: `test/content/33-request-parts.pin.mjs`
- Test: `test/contract/35-artifact-templates.contract.mjs`

**Interfaces:**
- Consumes: bộ vector `testMode`/`effectiveTdd` của Task 1 (đồng bộ bằng vector, không import)
- Produces: `TDD_ALLOWED_KINDS` = `['BE', 'TOOLING', 'FE-INT']`; cảnh báo W30, W31

- [ ] **Step 1 (đỏ):** Ở `35-artifact-templates.contract.mjs` đổi kỳ vọng `TDD_ALLOWED_KINDS` thành `BE, TOOLING, FE-INT` và thêm ca `FE-INT + có → không W21` (ca `FE-UI + có` giữ báo W21). Ở test 33 thêm vector `check-request`: header sai giá trị → W30; `không viết test` không lý do → W30; `không viết test` cộng task `**TDD:** có` → W31; plan `không viết test` chạy với `--tests` → không W7, W8, W9; plan không header → không W30, W31. Chạy `node test/validate.mjs --only artifact-templates` và `node test/validate.mjs --only request-parts`, thấy đỏ.
- [ ] **Step 2:** Sửa `check-request.mjs`: thêm `FE-INT` vào `TDD_ALLOWED_KINDS`; đọc dòng `**Kiểm thử:**` của từng plan (cùng quy tắc vùng header với `testMode`), báo W30 và W31; trong khối `if (readTest)` bỏ W8/W9 cho plan `không viết test` và bỏ W7 khi mọi plan của request đều `không viết test`. Cập nhật comment đầu file liệt kê W30, W31.
- [ ] **Step 3:** Chạy hai lệnh ở Step 1, thấy xanh. Chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-09-tdd-choice`, thấy `0 cảnh báo`.
- [ ] **Step 4:** Commit `feat(artifact-templates): warn on test gate header and allow FE-INT TDD`.

### Task 4: Template, `SKILL.md` của `artifact-templates` và `CLAUDE.md`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20 phút
**Phủ AC:** AC4.3
**Files:**
- Create: `test/content/63-tdd-gate.pin.mjs`
- Modify: `core/skills/artifact-templates/references/plan.template.md`
- Modify: `core/skills/artifact-templates/references/quality-bar.template.md`
- Modify: `core/skills/artifact-templates/SKILL.md`
- Modify: `CLAUDE.md`
- Test: `test/content/63-tdd-gate.pin.mjs`

**Interfaces:**
- Consumes: tên cảnh báo W30, W31 của Task 3
- Produces: pin module `63-tdd-gate.pin.mjs` (`export default async function run({ ok, ctx })`) để Task 5–10 thêm khối vào

- [ ] **Step 1 (đỏ):** Tạo `63-tdd-gate.pin.mjs` theo khung của `61-quality-bar-setup.pin.mjs`, khối đầu ghim: `plan.template.md` có dòng `**Kiểm thử:**` và chú thích `**TDD:**` nêu `FE-INT`; `quality-bar.template.md` mục `## Review` nêu sàn là task có TDD hiệu lực `có` (không còn cụm "`BE` có TDD"); `SKILL.md` của `artifact-templates` và `CLAUDE.md` đều nhắc `W30` và `W31`. Chạy `node test/validate.mjs --only tdd-gate`, thấy đỏ.
- [ ] **Step 2:** Sửa bốn file trên. Ở `plan.template.md` đặt dòng `**Kiểm thử:** <TDD | không viết test — lý do>` sau `**Spec:**`, kèm chú thích tuỳ chọn, vắng = theo kind. Không đổi khối comment đầu của `quality-bar.template.md` (contract 35 kiểm mục lục).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only tdd-gate`, `node test/validate.mjs --only artifact-templates` và `node test/validate.mjs --only quality-bar`, thấy xanh.
- [ ] **Step 4:** Commit `docs(artifact-templates): document test gate header and W30 W31`.

### Task 5: Tài liệu plugin `engineering`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 22 phút
**Phủ AC:** AC1.5, AC4.1
**Files:**
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md`
- Modify: `plugins/engineering/skills/engineering-spec-writing/references/spec-structure.md`
- Modify: `plugins/engineering/skills/engineering-tdd/SKILL.md`
- Test: `test/content/63-tdd-gate.pin.mjs`

**Interfaces:**
- Consumes: header `**Kiểm thử:**` và bảng hiệu lực ở Global Constraints
- Produces: không có

- [ ] **Step 1 (đỏ):** Thêm vào `63-tdd-gate.pin.mjs` khối ghim: `plan-structure.md` mục "Trường TDD" nêu header `**Kiểm thử:**`, hai giá trị, `FE-INT` được `có`, `FE-UI` không, định nghĩa `FE-INT` gồm logic client, và plan `không viết test` không có step viết test, không `Test:` trong `**Files:**`, không task `E2E`; `spec-structure.md` nêu dòng `Kiểm thử:` ở `## Quyết định đã chốt`; `engineering-tdd/SKILL.md` mục "Quan hệ với các skill khác" nêu gọi trực tiếp thì viết, không hỏi gate. Chạy `node test/validate.mjs --only tdd-gate`, thấy đỏ.
- [ ] **Step 2:** Sửa ba file. Giữ nguyên H2 của `engineering-tdd/SKILL.md` (contract 82) và mục lục của `plan-structure.md`.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only tdd-gate`, `node test/validate.mjs --only engineering` và `node test/validate.mjs --only superpowers-gap`, thấy xanh (pin 32 ghim chữ của `engineering-tdd`).
- [ ] **Step 4:** Đối chiếu khẳng định với code: bảng `khẳng định → file:line → khớp|lệch` cho mọi tên hàm, giá trị và chữ cảnh báo vừa viết (`testMode`, `TDD_KINDS`, W30, W31) với `task-brief.mjs` và `check-request.mjs`; dòng `lệch` thì sửa docs.
- [ ] **Step 5:** Commit `docs(engineering): document test gate in plan-writing, spec-writing and tdd`.

### Task 6: Prompt giao việc, review và `kinds.md`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 24 phút
**Phủ AC:** AC3.3, AC4.1, AC4.2
**Files:**
- Modify: `core/skills/plan-execution/references/prompts/implementer.md`
- Modify: `core/skills/plan-execution/references/prompts/task-review.md`
- Modify: `core/skills/plan-execution/references/prompts/final-review.md`
- Modify: `core/skills/plan-execution/references/kinds.md`
- Test: `test/content/63-tdd-gate.pin.mjs`

**Interfaces:**
- Consumes: dòng brief `**Kiểm thử:** không viết test` và `**TDD:**` hiệu lực của Task 1
- Produces: không có

- [ ] **Step 1 (đỏ):** Thêm khối ghim: `implementer.md` mục 3 có ba nhánh (TDD `có`, `không`, `không viết test`: không tạo file test, bỏ step viết test của brief) và dòng `Kiểm thử:` của prompt; `task-review.md` và `final-review.md` miễn kiểm test mới, miễn gate "mỗi AC ≥ 1 test" khi `không viết test` và ghi `remaining_risks` `không có test mới theo gate Kiểm thử`; `kinds.md` ghi `FE-INT` "TDD khi hiệu lực `có`", `FE-INT` gồm logic client, chuỗi `FE-UI` ở chế độ `không viết test` là `frontend-implementer` → `frontend-reviewer`. Ghim cả `frontend-implementer.md` còn cụm `không cần \`tdd\``. Chạy `node test/validate.mjs --only tdd-gate`, thấy đỏ.
- [ ] **Step 2:** Sửa bốn file. Giữ nguyên chữ mà pin 31 ghim (`task TDD \`có\` trong vòng task`, `mặc định của kind: BE là \`có\``).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only tdd-gate` và `node test/validate.mjs --only workflow-self-sufficient`, thấy xanh.
- [ ] **Step 4:** Commit `docs(plan-execution): add test gate branches to prompts and kinds`.

### Task 7: Vòng task, cỡ task, inline và `quality-bar-setup`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25 phút
**Phủ AC:** AC1.2, AC4.2, AC4.3
**Files:**
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Modify: `core/skills/plan-execution/references/task-size.md`
- Modify: `core/skills/plan-execution/references/inline.md`
- Modify: `core/skills/plan-execution/references/quality-bar-setup.md`
- Test: `test/content/63-tdd-gate.pin.mjs`

**Interfaces:**
- Consumes: bảng hiệu lực ở Global Constraints
- Produces: không có

- [ ] **Step 1 (đỏ):** Thêm khối ghim: sàn ở `task-loop.md` mục "Cỡ task và review từng task", `task-size.md` và `quality-bar-setup.md` đọc "task có TDD hiệu lực `có`" (không còn "task `BE` có `**TDD:** có`"); `task-loop.md` nêu chuỗi `không viết test` (bỏ `frontend-test-writer`, ledger vẫn có `tests:` với lệnh kiểm có sẵn); `inline.md` nêu `red:` theo TDD hiệu lực; `quality-bar-setup.md` mục "Hỏi một thẻ" nêu thứ tự ưu tiên câu Kiểm thử > Q1 > câu Review gộp khi vượt 4 câu. Chạy `node test/validate.mjs --only tdd-gate`, thấy đỏ.
- [ ] **Step 2:** Sửa bốn file. Không thêm H2 mới vào `quality-bar-setup.md`; giữ `Đã có file thì không hỏi` và `tối đa 3 câu` đúng một lần.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only tdd-gate`, `node test/validate.mjs --only quality-bar-setup`, `node test/validate.mjs --only quality-bar` và `node test/validate.mjs --only references`, thấy xanh.
- [ ] **Step 4:** Commit `docs(plan-execution): use effective TDD for review floor and gate priority`.

### Task 8: Thẻ Kiểm thử ở `plan-execution` chạy độc lập
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20 phút
**Phủ AC:** AC1.1, AC1.2, AC1.4, AC5.1
**Files:**
- Modify: `core/skills/plan-execution/SKILL.md`
- Modify: `core/skills/plan-execution/references/ask-user.md`
- Test: `test/content/63-tdd-gate.pin.mjs`

**Interfaces:**
- Consumes: giá trị gate và `Ruling: kiểm thử` (dòng ledger qua `ledger.mjs`)
- Produces: không có

- [ ] **Step 1 (đỏ):** Thêm khối ghim: `SKILL.md` bước 1 nêu thẻ Kiểm thử hỏi trước thẻ Cách thực thi khi plan thiếu header và ledger thiếu `^Ruling: kiểm thử`, ba lựa chọn `giữ như plan (Recommended)`, `TDD`, `Không viết test`, ghi header hoặc `Ruling: kiểm thử — giữ như plan`; `ask-user.md` có hàng "Gate Kiểm thử" đứng sau hàng G1 và trước G2, hàng G2 nêu cột TDD của bảng task và trích dòng `**Kiểm thử:**`; hàng "Cách thực thi" không đổi. Chạy `node test/validate.mjs --only tdd-gate`, thấy đỏ.
- [ ] **Step 2:** Sửa hai file; giữ hàng "Cách thực thi" nguyên vẹn (follow-up orchestrator-mode cũng sửa hàng đó). Giữ chữ mà pin `ask-execution-mode` ghim.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only tdd-gate`, `node test/validate.mjs --only ask-execution-mode` và `node test/validate.mjs --only orchestrator`, thấy xanh.
- [ ] **Step 4:** Commit `docs(plan-execution): add test gate card and G2 TDD column`.

### Task 9: Frontend — `FE-INT` TDD
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 22 phút
**Phủ AC:** AC3.1, AC3.2, AC3.3
**Files:**
- Modify: `plugins/frontend/agents/frontend-data-integrator.md`
- Modify: `plugins/frontend/skills/frontend-data-integration/SKILL.md`
- Test: `test/content/63-tdd-gate.pin.mjs`

**Interfaces:**
- Consumes: dòng brief `**TDD:** có` của task `FE-INT`; dòng `Phạm vi` `fe` của `quality-bar.md`
- Produces: khoá `tdd.red`, `tdd.green` trong `agent_result` của `frontend-data-integrator`

- [ ] **Step 1 (đỏ):** Thêm khối ghim: agent và skill nêu nhánh "Task TDD `có`": tạo chữ ký rỗng trước, viết test hook/container (Testing Library, `renderHook`, msw) chạy thấy đỏ vì assertion không phải lỗi import hay TypeScript, `tdd.red` (lệnh test hẹp theo dòng `fe`, exit khác 0, lý do) và `tdd.green` (cùng lệnh, exit 0); thiếu vitest/jest hoặc msw thì `status: blocked` kèm `questions[]`; task TDD `không` giữ nguyên. Ghim `frontend-implementer.md` và `frontend-test-writer.md` không đổi so với `master` (`git diff master --name-only` ở Task 11). Chạy `node test/validate.mjs --only tdd-gate`, thấy đỏ.
- [ ] **Step 2:** Sửa hai file. Thêm khoá `tdd` vào mục "Report trả về" của agent. Giữ H2 của skill (contract 80, 81).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only tdd-gate`, `node test/validate.mjs --only frontend` và `node test/validate.mjs --only enrich-frontend`, thấy xanh.
- [ ] **Step 4:** Commit `docs(frontend): add TDD branch for FE-INT data integration`.

### Task 10: `workflow-feature` — câu Kiểm thử và ngân sách ký tự
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 28 phút
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC4.2, AC6.2
**Files:**
- Modify: `workflows/feature/WORKFLOW.md`
- Modify: `workflows/feature/references/clarify.md`
- Modify: `workflows/feature/references/task-loop.md`
- Test: `test/content/63-tdd-gate.pin.mjs`

**Interfaces:**
- Consumes: hàng "Gate Kiểm thử" của `ask-user.md` (Task 8)
- Produces: không có

- [ ] **Step 1:** Chạy `npm run build`, rồi đo `build/claude/plugins/workflows/skills/workflow-feature/SKILL.md` bằng `node -e "console.log(require('fs').readFileSync('build/claude/plugins/workflows/skills/workflow-feature/SKILL.md','utf8').length)"`. Ghi số đo (ký tự) vào báo cáo task; trần 14.999.
- [ ] **Step 2 (đỏ):** Thêm khối ghim: `WORKFLOW.md` Bước 2 nhắc câu Kiểm thử và dòng Gate miễn "mỗi AC ≥ 1 test" khi plan `không viết test`; `clarify.md` mô tả câu Kiểm thử (hai lựa chọn tên đúng, kể cả khi `quality-bar.md` đã có, không hỏi ở "rõ và nhỏ", thay đổi nhỏ ghi `Kiểm thử:` vào `requirement.md`); `task-loop.md` của workflow nêu `FE-INT` TDD khi hiệu lực `có` và chuỗi `không viết test`; ghim `workflows/bugfix/` không nhắc "gate Kiểm thử". Chạy `node test/validate.mjs --only tdd-gate`, thấy đỏ.
- [ ] **Step 3:** Sửa ba file; chi tiết vào `clarify.md` và `task-loop.md`, giữ câu thêm ở `WORKFLOW.md` ngắn. Grep `test/` trước khi cắt bất kỳ câu nào của `WORKFLOW.md`; chỉ cắt câu không pin hay contract nào kiểm và ghi câu bị cắt vào báo cáo task.
- [ ] **Step 4:** Chạy `npm run build`, đo lại như Step 1, thấy không quá 14.999 ký tự. Chạy `node test/validate.mjs --only tdd-gate` và `node test/validate.mjs --build --only workflows`, thấy xanh.
- [ ] **Step 5:** Commit `docs(workflows): ask the test gate in feature clarify step`.

### Task 11: Version, lock và full suite
**Kind:** TOOLING
**TDD:** không — chỉ bump version và chạy kiểm tra, không có hành vi mới để viết test đỏ
**Ước lượng:** 25 phút
**Phủ AC:** AC1.3, AC6.1, AC6.2, AC6.3
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/engineering/.manifest.json`
- Modify: `plugins/frontend/.manifest.json`
- Modify: `workflows/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/contract/60-versions.contract.mjs`

**Interfaces:**
- Consumes: mọi thay đổi nội dung của Task 1–10
- Produces: không có

- [ ] **Step 1:** Bump bốn manifest theo Global Constraints.
- [ ] **Step 2:** Chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock`, rồi `node test/validate.mjs --build --only versions`, thấy xanh.
- [ ] **Step 3:** Chạy `git diff master --name-only`, thấy không có `workflows/bugfix/`, `plugins/frontend/agents/frontend-implementer.md`, `plugins/frontend/agents/frontend-test-writer.md`; chạy `node scripts/routing-score.mjs` và `git diff master -- test/routing/rank1.lock.json`, thấy lock không đổi.
- [ ] **Step 4:** Chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-09-tdd-choice`, thấy không cảnh báo mới.
- [ ] **Step 5:** Commit `chore(release): bump versions for test gate`.
- [ ] **Step 6:** Chạy `npm test` ở worktree, ghi kết quả; chỉ phép đỏ ca `P4e AC1.3` do `.claude/aip-gate.json` cục bộ. Clone nhánh vào thư mục tạm không có `.claude/aip-gate.json`, chạy `npm test` ở đó, thấy không ca đỏ mới so với `master`. Dọn thư mục tạm bằng `fs.rmSync` của Node, không dùng `rm -rf`.
