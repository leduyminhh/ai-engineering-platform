# Kiến thức UI của project cho agent frontend (ui-inventory) Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** skill mới `frontend-ui-inventory` ghi `project-knowledge/ui-inventory.md` từ code thật; 4 skill + 4 agent FE, plan (`**UI dùng:**` + W24), review ("Tái dùng UI"), `workflow-feature`/`workflow-bugfix` và `frontend-init` đọc hoặc tạo file đó.
**Architecture:** phần lớn là nội dung markdown của plugin `frontend`, `engineering`, `workflows`; một cảnh báo W24 thêm vào vòng kiểm task của `core/skills/artifact-templates/scripts/check-request.mjs` theo mẫu W17/W21. Test: một pin mới `test/content/57-fe-ui-inventory.pin.mjs` (contract vận hành) và một test tham số hoá W24 trong `test/contract/35-artifact-templates.contract.mjs`.
**Tech Stack:** Node 20+ built-in, markdown tiếng Việt; test qua `test/validate.mjs`.
**Spec:** design.md
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `plugins/frontend/skills/frontend-ui-inventory/SKILL.md` | skill quét, cổng ⏸, chế độ khung rỗng, giới hạn ghi | Task 1 |
| `plugins/frontend/skills/frontend-ui-inventory/references/ui-inventory.template.md` | template 6 mục + header | Task 1 |
| `plugins/_published.json` | publish `frontend/frontend-ui-inventory` | Task 1 |
| `test/routing/frontend-ui-inventory.json` | ca routing positive/negative | Task 1 |
| `test/install.test.mjs`, `test/content/12-frontend-performance.pin.mjs` | đổi số skill frontend published 11 → 12 | Task 1 |
| `test/content/57-fe-ui-inventory.pin.mjs` | pin contract vận hành của request | Task 1, 2, 3, 4, 6, 8 |
| `plugins/frontend/skills/frontend-implement/SKILL.md` | Bước 0 đọc inventory, thiếu thì dừng; DoD cập nhật inventory | Task 2 |
| `plugins/frontend/skills/frontend-implement/references/component-mapping.md` | inventory là ưu tiên số 1 | Task 2 |
| `plugins/frontend/skills/frontend-refactor/SKILL.md` | bước nạp đầu đọc inventory, thiếu thì dừng | Task 2 |
| `plugins/frontend/skills/frontend-data-integration/SKILL.md` | bước nạp đầu đọc inventory, thiếu thì dừng | Task 2 |
| `plugins/frontend/skills/frontend-fix/SKILL.md` | Bước 0 đọc inventory, thiếu thì cảnh báo | Task 2 |
| `plugins/frontend/agents/frontend-implementer.md`, `frontend-fixer.md`, `frontend-reviewer.md`, `frontend-data-integrator.md` | bước 1 Quy trình đọc inventory | Task 3 |
| `plugins/frontend/skills/frontend-code-review/SKILL.md` | bước nạp context đọc inventory | Task 4 |
| `plugins/frontend/skills/frontend-code-review/references/review-dimensions.md` | tiêu chí "Tái dùng UI" ở Trục 3 | Task 4 |
| `core/skills/artifact-templates/scripts/check-request.mjs` | W24 + dòng mô tả đầu file | Task 5 |
| `test/contract/35-artifact-templates.contract.mjs` | test tham số hoá W24 | Task 5 |
| `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` | trường `**UI dùng:**`, quy tắc Files inventory, dòng W24 | Task 6 |
| `plugins/engineering/skills/engineering-plan-writing/references/self-review.md` | câu kiểm gộp vào mục 6 | Task 6 |
| `core/skills/artifact-templates/SKILL.md`, `core/skills/artifact-templates/references/docs-conventions.md`, `README.md`, `README_VI.md`, `CLAUDE.md` | dải mã W → W24 | Task 7 |
| `workflows/feature/WORKFLOW.md` | Bước 2 đề nghị quét | Task 8 |
| `workflows/bugfix/WORKFLOW.md` | Bước 2 cảnh báo | Task 8 |
| `plugins/frontend/skills/frontend-init/SKILL.md` | Bước 4 tạo inventory qua skill mới | Task 8 |
| `plugins/frontend/.manifest.json`, `plugins/engineering/.manifest.json`, `workflows/.manifest.json`, `core/.manifest.json`, `plugins/_versions.lock.json` | bump + lock | Task 9 |
| `plugins/frontend/skills/frontend-ui-inventory/SKILL.md`, `plugins/frontend/skills/frontend-implement/SKILL.md`, `plugins/frontend/agents/frontend-implementer.md`, `workflows/feature/WORKFLOW.md` | sửa sau G3 lần 1 (khung rỗng chỉ cho project mới, cảnh báo khi từ chối, vá an toàn, đồng bộ điều kiện Files) | Task 10 |
| `plugins/frontend/.manifest.json`, `workflows/.manifest.json`, `plugins/_versions.lock.json` | bump frontend 1.18.1, workflows 3.17.7 + lock | Task 11 |

## Global Constraints
- Nhánh `feature/fe-ui-inventory`. Commit mỗi task qua `core:git-workflow` (`git commit -F`), header tiếng Anh, body tiếng Việt có dấu, không `Co-authored-by`. Không push, không merge khi chưa duyệt G3.
- Tên file contract (nguyên văn): `project-knowledge/ui-inventory.md`. Tên skill: `frontend-ui-inventory`. Template: `plugins/frontend/skills/frontend-ui-inventory/references/ui-inventory.template.md`; không đặt template dưới `core/skills/artifact-templates/references/project-knowledge/`.
- 6 heading template (nguyên văn, thứ tự này): `## Component dùng chung`, `## Token`, `## Pattern trạng thái`, `## Cấm`, `## Rule lint đề xuất`, `## Ghi chú của team`. Cột bảng `## Component dùng chung` (nguyên văn): `Component | Import | Dùng khi | Variant/props chính | Thay cho | Số chỗ dùng`. Header: `Import gốc`, `Lib nền`, `Ngày quét`, `Commit quét`.
- Frontmatter skill mới: `name: frontend-ui-inventory`, `order: 12`, `runsIn: execute`, `invoke: per-request`, không có `disable-model-invocation`; `description` ≤ 500 ký tự, câu hành động đầu ≤ 200 ký tự, 3–5 trigger trong ngoặc kép, kết bằng `Không dùng khi … → <id>.` trỏ id có thật; không lặp nguyên văn trigger của skill khác. Thân có H2 `## Quy trình…` và `## Ranh giới an toàn…` theo `cli/lib/conventions.mjs`. Skill không có thư mục `scripts/`.
- Giới hạn của skill (D3, D4, G1c): chỉ đọc mã nguồn; chỉ ghi `project-knowledge/ui-inventory.md` (và config ESLint khi người dùng đồng ý rõ trong lượt đó); không cài package; cổng ⏸ trình bảng trước khi ghi (trừ chế độ khung rỗng khi không có thư mục UI dùng chung); quét lại trình diff và giữ nguyên chữ `## Ghi chú của team`; cột `Dùng khi` suy đoán gắn `[giả định]`.
- Thiếu inventory: `frontend-implement`, `frontend-refactor`, `frontend-data-integration` dừng và đề nghị chạy `frontend-ui-inventory`; `frontend-fix` và `workflow-bugfix` cảnh báo rồi làm tiếp.
- Severity "Tái dùng UI" (thang `blocker | major | minor | nit`): dựng lại component có trong inventory → `major`; import trực tiếp thứ trong `## Cấm` → `major`; literal màu/spacing ngoài token → `minor`; thiếu inventory → "chưa soát", không dựng finding.
- W24 (nguyên văn mã và điều kiện): chỉ task `**Kind:** FE-UI` thiếu dòng `**UI dùng:**` hoặc dòng đó rỗng; áp cho `plan.md` và `parts/*/plan.md`; advisory (exit 0); thông điệp `Task FE-UI thiếu dòng **UI dùng:** (component trong project-knowledge/ui-inventory.md sẽ dùng)`.
- Workflow: không đổi trường **Thực hiện**, `**Gate:**`, số bước hay `graph.json` của `workflow-feature`/`workflow-bugfix`; chữ mới chỉ ở Hành động/Evidence.
- Không đổi: chuỗi "`frontend` (10 skills published" trong `CLAUDE.md`; mục số 1.–6. của `self-review.md` (vẫn đúng 6 mục); `plugins/backend/`, `cli/`, `adapters/`, `plugins/frontend/templates/`, `design-system.md`/`component-map.md`, `frontend-test-writer.md`, `plan.template.md`, `docs/specs/` (spec sống viết ở bước kết thúc nhánh).
- Version: `frontend` 1.17.4 → 1.18.0; `engineering` 2.17.2 → 2.17.3; `workflows` 3.17.5 → 3.17.6; `core` 1.37.4 → 1.38.0. Routing lock `test/routing/rank1.lock.json`: positive ≥ 70, negative ≥ 94.
- Baseline `npm test`: 9728 pass / 3 fail đã biết (`P4e AC1.3: Grep glob bí mật phụ thuộc full hiệu lực`, hai test thời gian `hook-copy-alias-brace AC3.4`); không thêm test đỏ khác.
- UTF-8 không BOM, LF; comment code tiếng Việt có dấu, chỉ khi qua cổng comment của `AGENTS.md`.

## Review Focus
- Skill mới kéo prompt routing của `frontend-implement`/`frontend-init`/`frontend-refactor` khỏi hạng 1 (negative như "Tách component và đổi style…" của `frontend-fix.json`): Task 1 chạy `node scripts/routing-score.mjs` và `node test/validate.mjs --only routing-score` ngay sau khi viết `description`.
- W24 chen vào số cảnh báo của test hiện có (snapshot ở `35-artifact-templates.contract.mjs` dòng 597; fixture `FE-UI` ở pin `33-request-parts`): Task 5 chạy cả `node test/validate.mjs --build` sau khi thêm W24.
- Task FE-UI có `**UI dùng:**` chỉ khoảng trắng hoặc nằm ở task kế tiếp (quét lố sang task sau): Task 5 có ca "rỗng" và ca hai task liền nhau, task đầu thiếu.
- Workflow bị chèn chữ vào trường **Thực hiện** làm `checkGraphAgainstBody` đỏ: Task 8 chạy `node test/validate.mjs --only workflows` (gồm `checkGraph`, `checkGraphAgainstBody`).
- Pin 57 khớp văn xuôi thay vì contract: mọi assert của pin chỉ dò tên file `ui-inventory.md`, tên skill, heading, cột, mã W24, `runsIn`/`invoke`; reviewer Task 1–8 bác assert dò câu chữ khác.

## Cảnh báo check-request lúc lập plan
`check-request.mjs` lúc viết plan: 10 cảnh báo, gồm W9 ×2 (`test/routing/frontend-ui-inventory.json` và pin 57 chưa tồn tại) và W7 ×8. Các W7 này phát sinh vì pin 57 chưa có. Message của mỗi assert ghi ID AC nó kiểm, nên AC1.7, AC5.2, AC7.6 sẽ hết W7 sau Task 1 và Task 8 (assert AC7.6 nằm trong hai test đổi 11 → 12). Còn lại AC2.5 (kiểm ở review), AC7.2 (lệnh `routing-score`), AC7.3, AC7.4, AC7.5 (lệnh ở Task 9): đây là AC kiểm bằng lệnh hoặc review theo bảng "Kiểm thử" của `design.md`, nên W7 cho chúng được giữ và nêu ở G3, không viết assert giả để tắt.

### Task 1: Skill `frontend-ui-inventory`, template, publish, routing
**Kind:** DOCS
**TDD:** không — task nội dung; pin viết cùng task
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC1.5, AC1.7, AC7.1, AC7.2, AC7.6
**UI dùng:** không áp dụng (task nội dung repo aip)
**Files:**
- Create: `plugins/frontend/skills/frontend-ui-inventory/SKILL.md`
- Create: `plugins/frontend/skills/frontend-ui-inventory/references/ui-inventory.template.md`
- Modify: `plugins/_published.json`
- Create: `test/routing/frontend-ui-inventory.json`
- Modify: `test/install.test.mjs` (đổi 11 → 12 ở `offeredCatalog`, dòng 211)
- Modify: `test/content/12-frontend-performance.pin.mjs` (đổi 11 → 12, dòng 82)
- Create: `test/content/57-fe-ui-inventory.pin.mjs`
- Test: `test/content/57-fe-ui-inventory.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `project-knowledge/ui-inventory.md` (tên file contract), skill id `frontend-ui-inventory`, 6 heading template; file pin `test/content/57-fe-ui-inventory.pin.mjs` (task sau thêm assert vào).

- [ ] **Step 0:** Commit `plan.md` qua `core:git-workflow`: `docs(requests): add fe-ui-inventory plan`.
- [ ] **Step 1:** Đọc `.claude/skills/aip-add-content/SKILL.md`, một skill frontend cùng loại (`frontend-manual-check/SKILL.md`), `cli/lib/conventions.mjs`. Viết `SKILL.md` (frontmatter theo Global Constraints; Quy trình: nạp `architecture.md`/`source-structure.md` nếu có → dò lib từ `package.json` → thư mục UI dùng chung (heuristic `src/components`, `src/shared/ui`, `packages/ui*`, `src/ui`) → liệt kê component export, đếm số chỗ import, tìm import trực tiếp lib → token từ `tailwind.config.*`/theme/CSS variables → cổng ⏸ → ghi file → đề xuất rule lint; chế độ khung rỗng; quét lại) và template.
- [ ] **Step 2:** Thêm `frontend/frontend-ui-inventory` vào `plugins/_published.json`, rồi viết `test/routing/frontend-ui-inventory.json` (≥ 3 positive, ≥ 2 negative, theo dạng `test/routing/frontend-fix.json`). Chạy `node scripts/routing-score.mjs`; mong đợi positive ≥ 70, negative ≥ 94. Thấp hơn → sửa `description`/ca routing, không sửa lock.
- [ ] **Step 3:** Viết pin 57: frontmatter (AC1.1: `name`, `invoke: per-request`, `runsIn: execute`, không `disable-model-invocation`), 6 heading + cột (AC1.2), 4 dòng header (AC1.3), không có `ui-inventory*` trong `core/skills/artifact-templates/references/project-knowledge/` (AC1.4), `_published.json` chứa id (AC7.1), skill không có `scripts/`, `runsIn: execute` (AC1.7). Đổi 11 → 12 ở hai test, message assert ghi `AC7.6`. Message mỗi assert mở bằng ID AC nó kiểm. Chạy `npm run build` rồi `node test/validate.mjs --build --only fe-ui-inventory`, `node test/validate.mjs --only routing-score`, `node test/validate.mjs --only frontend-performance`, `node test/install.test.mjs`; mong đợi: đạt.
- [ ] **Step 4:** Đối chiếu khẳng định với code (heading, tên file, id trỏ ở `Không dùng khi`, đường dẫn heuristic): bảng `khẳng định → file:line → khớp|lệch` trong báo cáo; dòng `lệch` sửa hoặc gắn `[Unverified]`.
- [ ] **Step 5: Commit** `feat(frontend): add frontend-ui-inventory skill and template`.

### Task 2: Nối 4 skill FE vào inventory
**Kind:** DOCS
**TDD:** không — task nội dung
**Ước lượng:** 25'
**Phủ AC:** AC2.1, AC2.2, AC2.4, AC2.5
**UI dùng:** không áp dụng (task nội dung repo aip)
**Files:**
- Modify: `plugins/frontend/skills/frontend-implement/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-implement/references/component-mapping.md`
- Modify: `plugins/frontend/skills/frontend-refactor/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-data-integration/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-fix/SKILL.md`
- Modify: `test/content/57-fe-ui-inventory.pin.mjs`
- Test: `test/content/57-fe-ui-inventory.pin.mjs`

**Interfaces:**
- Consumes: `project-knowledge/ui-inventory.md`, skill id `frontend-ui-inventory` từ Task 1.
- Produces: không có

- [ ] **Step 1:** `frontend-implement` và `frontend-fix`: thêm `project-knowledge/ui-inventory.md` vào `### 0. Nạp context`; `frontend-refactor` (Quy trình, quanh dòng 56–60) và `frontend-data-integration` (quanh dòng 48–52): thêm vào bước nạp đầu. implement/refactor/data-integration: thiếu file thì dừng, đề nghị chạy `frontend-ui-inventory`; fix: ghi cảnh báo vào báo cáo rồi làm tiếp. `frontend-implement` mục Verify/DoD: task tạo component dùng chung mới cập nhật dòng inventory trong cùng task. `component-mapping.md` mục "Thứ tự ưu tiên": thêm mục 1 là `ui-inventory.md`, đánh số lại các mục sau.
- [ ] **Step 2:** Thêm vào pin 57 một test tham số hoá: 4 SKILL.md nhắc `project-knowledge/ui-inventory.md` và `frontend-ui-inventory` (AC2.1, AC2.2); mục 1 của "Thứ tự ưu tiên" trong `component-mapping.md` nhắc `ui-inventory.md` (AC2.4). Chạy `npm run build` rồi `node test/validate.mjs --build --only fe-ui-inventory`; mong đợi: đạt.
- [ ] **Step 3:** Đối chiếu khẳng định (tên bước, tên skill, đường dẫn) với code; bảng `khẳng định → file:line → khớp|lệch`.
- [ ] **Step 4: Commit** `docs(frontend): read ui-inventory in implement, refactor, data-integration and fix`.

### Task 3: Nối 4 agent FE
**Kind:** DOCS
**TDD:** không — task nội dung
**Ước lượng:** 15'
**Phủ AC:** AC2.3
**UI dùng:** không áp dụng (task nội dung repo aip)
**Files:**
- Modify: `plugins/frontend/agents/frontend-implementer.md`
- Modify: `plugins/frontend/agents/frontend-fixer.md`
- Modify: `plugins/frontend/agents/frontend-reviewer.md`
- Modify: `plugins/frontend/agents/frontend-data-integrator.md`
- Modify: `test/content/57-fe-ui-inventory.pin.mjs`
- Test: `test/content/57-fe-ui-inventory.pin.mjs`

**Interfaces:**
- Consumes: `project-knowledge/ui-inventory.md` từ Task 1.
- Produces: không có

- [ ] **Step 1:** Thêm `project-knowledge/ui-inventory.md` vào bước 1 của mục Quy trình ở cả 4 agent (implementer cũng cập nhật danh sách đọc ở mục Phạm vi, dòng 17). Không đổi frontmatter, `writeScope`, `tools`.
- [ ] **Step 2:** Pin 57: tham số hoá 4 agent, bước 1 Quy trình nhắc `ui-inventory.md` (AC2.3). Chạy `npm run build` rồi `node test/validate.mjs --build --only fe-ui-inventory` và `node test/validate.mjs --build --only agents`; mong đợi: đạt.
- [ ] **Step 3:** Đối chiếu khẳng định với code; bảng `khẳng định → file:line → khớp|lệch`.
- [ ] **Step 4: Commit** `docs(frontend): load ui-inventory in frontend agents`.

### Task 4: Tiêu chí "Tái dùng UI" của review
**Kind:** DOCS
**TDD:** không — task nội dung
**Ước lượng:** 15'
**Phủ AC:** AC4.1, AC4.2
**UI dùng:** không áp dụng (task nội dung repo aip)
**Files:**
- Modify: `plugins/frontend/skills/frontend-code-review/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-code-review/references/review-dimensions.md`
- Modify: `test/content/57-fe-ui-inventory.pin.mjs`
- Test: `test/content/57-fe-ui-inventory.pin.mjs`

**Interfaces:**
- Consumes: 6 heading template (đặc biệt `## Cấm`) từ Task 1.
- Produces: không có

- [ ] **Step 1:** `SKILL.md`: bước nạp context (quanh dòng 52–58) thêm `project-knowledge/ui-inventory.md`. `review-dimensions.md` Trục 3 "Đơn giản hoá & tái dùng" (quanh dòng 88): thêm tiêu chí "Tái dùng UI" với 4 mức theo Global Constraints. Không đổi số trục.
- [ ] **Step 2:** Pin 57: `review-dimensions.md` có "Tái dùng UI" và `ui-inventory.md` (AC4.1); `SKILL.md` nhắc `project-knowledge/ui-inventory.md` (AC4.2). Chạy `npm run build` rồi `node test/validate.mjs --build --only fe-ui-inventory`; mong đợi: đạt.
- [ ] **Step 3:** Đối chiếu khẳng định (tên trục, tên mức severity) với code; bảng `khẳng định → file:line → khớp|lệch`.
- [ ] **Step 4: Commit** `docs(frontend): add UI reuse criterion to frontend-code-review`.

### Task 5: Cảnh báo W24 trong `check-request.mjs`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC3.1, AC3.2
**UI dùng:** không áp dụng (task tooling repo aip)
**Files:**
- Modify: `core/skills/artifact-templates/scripts/check-request.mjs`
- Modify: `test/contract/35-artifact-templates.contract.mjs`
- Test: `test/contract/35-artifact-templates.contract.mjs`

**Interfaces:**
- Consumes: `checkRequest(files)` và vòng task hiện có (W17/W18/W21, quanh dòng 296–306).
- Produces: mã cảnh báo `W24` (thông điệp theo Global Constraints).

- [ ] **Step 1:** Viết test đỏ ở mục mới sau mục 8 (W21) của `35-artifact-templates.contract.mjs`, một bảng tham số hoá: `FE-UI` thiếu `**UI dùng:**` → 1 `W24`; `FE-UI` có nội dung → 0; `FE-UI` dòng `**UI dùng:**` rỗng/chỉ khoảng trắng → 1; `FE-INT`, `BE`, `DOCS` thiếu → 0; plan không task → 0; hai task liền nhau, task 1 `FE-UI` thiếu, task 2 có `**UI dùng:**` → đúng 1 `W24` ở task 1 (AC3.1); `parts/01-a/plan.md` có `FE-UI` thiếu → 1 `W24` với `file` `parts/01-a/plan.md` (AC3.2). Chạy `node test/validate.mjs --only artifact-templates`; mong đợi: assert mới đỏ.
- [ ] **Step 2:** Thêm W24 vào vòng task của `checkRequest` (đọc trường như cách đọc `**Kind:**`, giới hạn trong khối task); thêm W24 vào dòng mô tả đầu file. Chạy lại; mong đợi: xanh. Chạy `node test/validate.mjs --build`; mong đợi: không test mới đỏ ngoài 3 test baseline (snapshot dòng 597 không đổi).
- [ ] **Step 3: Commit** test đỏ riêng (`test(core): add W24 ui-inventory field tests`), rồi `feat(core): warn W24 when FE-UI task lacks UI field`.

### Task 6: Plan-writing: trường `**UI dùng:**` và quy tắc Files
**Kind:** DOCS
**TDD:** không — task nội dung
**Ước lượng:** 15'
**Phủ AC:** AC3.3
**UI dùng:** không áp dụng (task nội dung repo aip)
**Files:**
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md`
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/self-review.md`
- Modify: `test/content/57-fe-ui-inventory.pin.mjs`
- Test: `test/content/57-fe-ui-inventory.pin.mjs`

**Interfaces:**
- Consumes: mã `W24` từ Task 5.
- Produces: không có

- [ ] **Step 1:** `plan-structure.md`: mục mới hoặc đoạn cạnh "Trường TDD" mô tả `**UI dùng:**` cho task `FE-UI` (khuyến nghị cho `FE-INT` đụng UI), W24 cạnh câu W17/W18 (dòng 35); quy tắc task tạo component dùng chung mới ghi `project-knowledge/ui-inventory.md` vào `**Files:**`. `self-review.md`: thêm một câu vào mục 6 "Files đủ" (không thêm mục 7).
- [ ] **Step 2:** Pin 57: `plan-structure.md` nhắc `**UI dùng:**`, `W24`, `project-knowledge/ui-inventory.md`; `self-review.md` nhắc `**UI dùng:**` và vẫn có đúng 6 mục đánh số `1.`–`6.` (AC3.3). Chạy `npm run build` rồi `node test/validate.mjs --build --only fe-ui-inventory` và `node test/validate.mjs --build --only workflow-self-sufficient`; mong đợi: đạt.
- [ ] **Step 3:** Đối chiếu khẳng định với code; bảng `khẳng định → file:line → khớp|lệch`.
- [ ] **Step 4: Commit** `docs(engineering): require UI field and inventory file for FE-UI tasks`.

### Task 7: Cập nhật dải mã W trong tài liệu
**Kind:** DOCS
**TDD:** không — task nội dung
**Ước lượng:** 15'
**Phủ AC:** AC3.4
**UI dùng:** không áp dụng (task nội dung repo aip)
**Files:**
- Modify: `core/skills/artifact-templates/SKILL.md` (dòng 46, 108)
- Modify: `core/skills/artifact-templates/references/docs-conventions.md` (dòng 29)
- Modify: `README.md` (dòng 106)
- Modify: `README_VI.md` (dòng 103)
- Modify: `CLAUDE.md` (dòng 57)
- Test: `test/contract/35-artifact-templates.contract.mjs`

**Interfaces:**
- Consumes: mã `W24` từ Task 5.
- Produces: không có

- [ ] **Step 1:** `grep -n W23` trên 5 file; dải mã (vd "W1–W23") đổi thành W24 kèm mô tả ngắn W24; chỗ nhắc W23 lẻ thêm một câu W24. Không đổi chuỗi "`frontend` (10 skills published" của `CLAUDE.md`; không đổi `finish.md`.
- [ ] **Step 2:** `grep -n W24` trên 5 file; mong đợi mỗi file ≥ 1 dòng. Chạy `npm run build` rồi `node test/validate.mjs --build --only artifact-templates` và `node test/validate.mjs --build --only frontend-performance`; mong đợi: đạt.
- [ ] **Step 3:** Đối chiếu khẳng định (mã, dải, tên script) với `check-request.mjs`; bảng `khẳng định → file:line → khớp|lệch`.
- [ ] **Step 4: Commit** `docs: list W24 in artifact-templates docs and READMEs`.

### Task 8: Workflow feature/bugfix và `frontend-init`
**Kind:** DOCS
**TDD:** không — task nội dung
**Ước lượng:** 20'
**Phủ AC:** AC5.1, AC5.2, AC6.1
**UI dùng:** không áp dụng (task nội dung repo aip)
**Files:**
- Modify: `workflows/feature/WORKFLOW.md`
- Modify: `workflows/bugfix/WORKFLOW.md`
- Modify: `plugins/frontend/skills/frontend-init/SKILL.md`
- Modify: `test/content/57-fe-ui-inventory.pin.mjs`
- Test: `test/content/57-fe-ui-inventory.pin.mjs`

**Interfaces:**
- Consumes: skill id `frontend-ui-inventory`, `project-knowledge/ui-inventory.md` từ Task 1.
- Produces: không có

- [ ] **Step 1:** `workflow-feature` Bước 2 Hành động (và Evidence): phạm vi `frontend`/`fullstack` mà project chưa có `project-knowledge/ui-inventory.md` → đề nghị chạy `frontend-ui-inventory` trong tin nhắn gom; đồng ý thì chạy sau câu trả lời tin gom, trên nhánh `feature/<slug>`, xong trước Bước 4. `workflow-bugfix` Bước 2 Hành động/Evidence: phía FE thiếu inventory → một dòng cảnh báo trong Evidence, không dừng. `frontend-init` Bước 4: tạo `project-knowledge/ui-inventory.md` (khung rỗng) qua skill `frontend-ui-inventory`; frontmatter giữ `invoke: once`, `disable-model-invocation: true`.
- [ ] **Step 2:** Pin 57: `workflows/feature/WORKFLOW.md` nhắc `frontend-ui-inventory` (AC5.1), `workflows/bugfix/WORKFLOW.md` nhắc `ui-inventory.md` (AC5.2), `frontend-init/SKILL.md` nhắc `frontend-ui-inventory` (AC6.1); `frontend-init` vẫn `invoke: once` và `disable-model-invocation: true`. Chạy `npm run build` rồi `node test/validate.mjs --build --only fe-ui-inventory` và `node test/validate.mjs --build --only workflows`; mong đợi: đạt (`checkGraph`, `checkGraphAgainstBody` không lỗi).
- [ ] **Step 3:** Đối chiếu khẳng định với code (tên bước, tên trường, `graph.json` không đổi: `git diff --name-only` không có `graph.json`); bảng `khẳng định → file:line → khớp|lệch`.
- [ ] **Step 4: Commit** `docs(workflows): check ui-inventory in feature and bugfix workflows` và `docs(frontend): create ui-inventory from frontend-init` (hai commit, một cho `workflows/`, một cho plugin frontend).

### Task 9: Bump version, lock, suite đầy đủ
**Kind:** TOOLING
**TDD:** không — chỉ bump version và chạy suite
**Ước lượng:** 20'
**Phủ AC:** AC1.6, AC7.3, AC7.4, AC7.5
**UI dùng:** không áp dụng (task tooling repo aip)
**Files:**
- Modify: `plugins/frontend/.manifest.json`
- Modify: `plugins/engineering/.manifest.json`
- Modify: `workflows/.manifest.json`
- Modify: `core/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/contract/35-artifact-templates.contract.mjs`

**Interfaces:**
- Consumes: mọi thay đổi của Task 1–8.
- Produces: không có

- [ ] **Step 1:** Bump 4 manifest theo Global Constraints. Chạy `npm run build`, `node cli/lib/versions.mjs --lock`, `node test/validate.mjs --only versions`; mong đợi: đạt (AC7.3).
- [ ] **Step 2:** Chạy `npm test` một lần (nền); mong đợi: fail ≤ 3 và đúng ba tên baseline (AC7.4). Chạy `git diff --name-only <merge-base>..HEAD`: không có `plugins/backend/`, `cli/`, `adapters/`, `core/skills/artifact-templates/references/project-knowledge/`, `plugins/frontend/templates/`, `design-system.md`, `component-map.md` (AC7.5); `git diff --name-only --diff-filter=A <merge-base>..HEAD`: không có `.mjs`/`.js`/`.sh` mới ngoài `test/` (AC1.6).
- [ ] **Step 3: Commit** `chore(release): bump frontend, engineering, workflows and core for ui-inventory`.

### Task 10: Sửa sau G3 lần 1 — khung rỗng chỉ cho project mới, cảnh báo khi từ chối, vá an toàn
**Kind:** DOCS
**TDD:** không — task nội dung
**Ước lượng:** 30'
**Phủ AC:** AC1.7, AC1.8, AC2.6, AC5.3
**UI dùng:** không áp dụng (task nội dung repo aip)
**Files:**
- Modify: `plugins/frontend/skills/frontend-ui-inventory/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-implement/SKILL.md`
- Modify: `plugins/frontend/agents/frontend-implementer.md`
- Modify: `workflows/feature/WORKFLOW.md`
- Test: `test/content/57-fe-ui-inventory.pin.mjs`

**Interfaces:**
- Consumes: tên file `project-knowledge/ui-inventory.md`, skill id `frontend-ui-inventory`, 6 heading của template (Task 1).
- Produces: không có

- [ ] **Step 1:** `frontend-ui-inventory/SKILL.md`, theo AC1.7: Tiền đề và bước 2 chỉ cho khung rỗng khi project mới (không có mã `.tsx`/`.ts` nào, hoặc gọi từ `frontend-init`) và chưa có `ui-inventory.md`; project có mã mà không tìm thấy thư mục UI dùng chung thì dừng, không ghi file, báo thư mục không tìm thấy và hỏi đường dẫn đúng (cùng nhánh với "file đã có"); khung rỗng điền `Ngày quét` là ngày hôm nay, `Commit quét` là `chưa có` khi không có git hoặc HEAD, dòng giữ chỗ của `## Token`, `## Cấm`, `## Pattern trạng thái` ghi `chưa có`. Theo AC1.8: Ranh giới an toàn thêm dòng chỉ ghi token thiết kế, bỏ qua giá trị giống khoá/token/chuỗi kết nối (nêu file:dòng, mask) cho mọi `.env*`; Phạm vi "Làm" nêu ghi config ESLint có điều kiện; đưa nội dung `## Rule lint đề xuất` vào bản trình ở cổng bước 7 và ghi cùng một lần với `ui-inventory.md`, còn việc ghi vào config ESLint là bước hỏi riêng nêu file config cụ thể; `Commit quét` chỉ đọc bằng `git rev-parse --short HEAD`. Không đổi frontmatter, `description`, các bước khác (giữ routing 71%/94%).
- [ ] **Step 2:** `frontend-implement/SKILL.md` Bước 4 và `frontend-implementer.md` Phạm vi, theo AC2.6: cùng một điều kiện (`**Files:**` của task có `project-knowledge/ui-inventory.md`), chỉ thêm hoặc sửa dòng của component mới, không động vào `## Ghi chú của team`, cột `Dùng khi` của dòng mới gắn `[giả định]`. Giữ nguyên frontmatter của agent.
- [ ] **Step 3:** `workflows/feature/WORKFLOW.md`, theo AC5.3: đề nghị ở Bước 2 (Hành động) nêu hệ quả của việc từ chối và cổng ⏸ của skill vẫn áp dụng; mục Checkpoint thêm cổng ⏸ của inventory (khi người dùng đã đồng ý ở tin gom) vào danh sách chỗ dừng. Không đổi `**Ràng buộc:**`, `**Gate:**`, trường **Thực hiện**, số bước, `graph.json`.
- [ ] **Step 4:** Đối chiếu khẳng định với code (số dòng, tên file, điều kiện W24, không có `graph.json` trong `git diff --name-only`); bảng `khẳng định → file:line → khớp|lệch` trong báo cáo.
- [ ] **Step 5:** Chạy `npm run build`, `node test/validate.mjs --build --only fe-ui-inventory`, `node test/validate.mjs --build --only workflows`, `node scripts/routing-score.mjs`; mong đợi đạt, routing positive ≥ 70 và negative ≥ 94.
- [ ] **Step 6: Commit** `fix(frontend): restrict empty inventory scaffold to new projects and harden skill boundaries` (chỉ file plugin frontend) và `docs(workflows): warn that declining the inventory stops FE tasks` (chỉ `workflows/`).

### Task 11: Bump version sau G3 lần 1 và làm mới lock
**Kind:** TOOLING
**TDD:** không — chỉ bump version và chạy suite
**Ước lượng:** 15'
**Phủ AC:** AC7.3
**UI dùng:** không áp dụng (task tooling repo aip)
**Files:**
- Modify: `plugins/frontend/.manifest.json`
- Modify: `workflows/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/contract/35-artifact-templates.contract.mjs`

**Interfaces:**
- Consumes: mọi thay đổi của Task 10.
- Produces: không có

- [ ] **Step 1:** Bump `frontend` 1.18.0 → 1.18.1 và `workflows` 3.17.6 → 3.17.7 (nội dung của hai plugin đổi ở Task 10; `core` và `engineering` không đổi nội dung nên giữ version). Chạy `npm run build`, `node cli/lib/versions.mjs --lock`, `node test/validate.mjs --only versions`; mong đợi đạt (AC7.3).
- [ ] **Step 2:** Chạy `node test/validate.mjs --build` một lần; mong đợi chỉ còn các fail baseline (`P4e AC1.3`, và hai test thời gian `hook-copy-alias-brace AC3.4` nếu nhiễu tải); chạy riêng các suite còn lại của chuỗi `npm test` (vì `&&` dừng ở lần fail đầu).
- [ ] **Step 3: Commit** `chore(release): bump frontend and workflows after ui-inventory fixes`.
