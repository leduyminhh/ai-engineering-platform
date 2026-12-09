# Engineering Standardize Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Bảng Kind về core (P4), bản đồ 6 nhóm (P1), khung H2 chung có contract riêng (P2), routing engineering ≥ 56/63 (P3); không đổi id skill; bump version và lock.
**Architecture:** Chỉ đổi nội dung Markdown của `plugins/engineering/`, `core/skills/plan-execution/`, `core/skills/using-aip/`, `workflows/feature/references/`, `.claude/skills/aip-add-content/`, thêm một contract và một pin. Không đổi CLI, adapter, hook, validator chung.
**Tech Stack:** Markdown, Node ESM (`test/contract/*.contract.mjs`, `test/content/*.pin.mjs`), `scripts/routing-score.mjs`, `cli/lib/versions.mjs`.
**Spec:** design.md
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/plan-execution/references/kinds.md` | nguồn duy nhất của tập Kind và chuỗi agent | Task 1 |
| `core/skills/plan-execution/SKILL.md` | đoạn "Skill chỉ **điều phối**" trỏ `references/kinds.md` | Task 1 |
| `core/skills/plan-execution/references/task-loop.md` | dòng 39 "chuỗi agent: `engineering-plan-writing`" trỏ `kinds.md` | Task 1 |
| `core/skills/plan-execution/references/prompts/implementer.md` | dòng 3 "bảng ở `engineering-plan-writing`" trỏ `kinds.md` | Task 1 |
| `test/content/62-engineering-standardize.pin.mjs` | pin P4: 8 dòng bảng Kind nguyên văn, con trỏ ở core, plan-writing, workflow, "khi đã cài" | Task 1, Task 2, Task 3 |
| `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` | mục `## Kind và chuỗi agent` còn đoạn trỏ core + câu "Task trộn hai phía" | Task 2 |
| `plugins/engineering/skills/engineering-plan-writing/SKILL.md` | dòng 42, 78 trỏ `kinds.md` (Task 2); sắp H2 (Task 5) | Task 2, Task 5 |
| `plugins/engineering/skills/engineering-plan-writing/references/self-review.md` | mục 3 trỏ `kinds.md` khi kiểm Kind | Task 2 |
| `workflows/feature/references/task-breakdown.md` | dòng 28–29 trỏ `kinds.md` | Task 2 |
| `core/skills/using-aip/SKILL.md` | dòng 39 "khi đã cài" phủ cả `engineering-debugging` | Task 3 |
| `core/skills/plan-execution/references/finish.md` | dòng 42 "theo `engineering-adr` (khi đã cài)" | Task 3 |
| `test/contract/82-engineering-skill-frame.contract.mjs` | contract riêng engineering: nhóm/order/title/principles/manifest (Task 4), khung H2 + ca âm fixture (Task 7) | Task 4, Task 7 |
| `plugins/engineering/skills/*/SKILL.md` (15 file) | frontmatter `order`, `title` (Task 4); H2 (Task 5–7); `description` (Task 8) | Task 4–8 |
| `plugins/engineering/.manifest.json` | `description` theo 6 nhóm (Task 4); `version` (Task 9) | Task 4, Task 9 |
| `plugins/engineering/shared/principles.md` | mục "Bản chất plugin": bảng 6 nhóm + bảng "Tiếp nhận project có sẵn" | Task 4 |
| `test/content/13-task-breakdown.pin.mjs` | dòng 13 ghim `order: 7` của task-breakdown, đổi thành `order: 6` | Task 4 |
| `test/routing/rank1.lock.json` | nâng ngưỡng bằng `--lock` sau khi điểm lên | Task 8 |
| `.claude/skills/aip-add-content/SKILL.md` | mục khung H2 của plugin engineering, trỏ contract 82 | Task 9 |
| `core/.manifest.json`, `workflows/.manifest.json` | bump minor | Task 9 |
| `plugins/_versions.lock.json` | lock sau build | Task 9 |

## Global Constraints
- 6 nhóm, nhãn `title` và `order` (nguyên văn):

  | `order` | Skill | Nhãn |
  |---|---|---|
  | 1–4 | `engineering-spec-writing`, `engineering-api-research`, `engineering-adr`, `engineering-diagram` | `[Đặc tả] ` |
  | 5–6 | `engineering-plan-writing`, `engineering-task-breakdown` | `[Kế hoạch] ` |
  | 7–8 | `engineering-tdd`, `engineering-debugging` | `[Khi code] ` |
  | 9–10 | `engineering-quality-gate`, `engineering-convention-enforce` | `[Chất lượng] ` |
  | 11–13 | `engineering-codebase-onboarding`, `engineering-spec-backfill`, `engineering-repo-audit` | `[Project có sẵn] ` |
  | 14–15 | `engineering-writing-style`, `engineering-release-notes` | `[Viết] ` |

  `title` = nhãn + phần cũ; bỏ chuỗi ` (skill dùng chung)` ở tdd, debugging, writing-style.
- Khung H2, thứ tự tương đối bắt buộc: `## Ranh giới an toàn` → `## Quy trình…` → `## Dấu hiệu đang tự biện minh` (tuỳ chọn) → `## Quan hệ với các skill khác` → `## Verification (trước khi báo hoàn thành)` → `## Bản đồ tài liệu` (bắt buộc khi có `references/` hoặc `scripts/`; cả 15 skill đều có). H2 khác được đứng giữa; chỉ một H2 bắt đầu bằng "Quan hệ với". Heading trong khối code không tính.
- Bảng Kind nguyên văn (8 dòng, pin Task 1 chép từ đây):
  ```
  | `BE` | `backend-implementer` (TDD mặc định) → `backend-reviewer` |
  | `FE-UI` | `frontend-implementer` → `frontend-test-writer` → `frontend-reviewer` |
  | `FE-INT` | `frontend-data-integrator` → `frontend-reviewer` |
  | `E2E` | `frontend-e2e-test-writer` → `frontend-reviewer` |
  | `DB` | `data-migration-writer` → `backend-reviewer` |
  | `CT` | `backend-implementer` (skill `backend-api-contract`) → `backend-reviewer` |
  | `DOCS` | `general-purpose` (`model: haiku`) → `general-purpose` |
  | `TOOLING` | session chính tự làm, review bằng `general-purpose` |
  ```
- Ngưỡng routing: positive 15 skill engineering ≥ 56/63 (`calc: 50 + 6 = 56`); dòng `miss positive <skill ngoài engineering> → hạng 1 engineering-*` ≤ 20 (`calc: 21 - 1 = 20`); negative engineering không thấp hơn số đo trước sửa; `rank1.lock.json` không tụt. Chưa đạt sau các vòng sửa: giữ ngưỡng, ghi `Ruling:` kèm số thật, đưa ra G3 (người dùng chốt ở G1).
- Version (minor master + 1, patch 0): engineering 2.19.0 → 2.20.0 (`calc: 19 + 1 = 20`); core 1.43.3 → 1.44.0 (`calc: 43 + 1 = 44`); workflows 3.22.0 → 3.23.0 (`calc: 22 + 1 = 23`). Master đã bump thì tính lại.
- Không đổi id, thư mục, `name:` của skill. Không sửa `core/agents/AGENTS.template.md`, `AGENTS.md`, `cli/lib/conventions.mjs`, plugin `backend`/`frontend`/`ops`/`data`. Không sửa hay xoá câu hiện có trong `test/routing/engineering-*.json`.
- Mốc pin hiện có phải giữ: `test/content/31-workflow-self-sufficient.pin.mjs:111` cắt spec-writing giữa `## Verification` và `## Ghi chú` (giữ `## Ghi chú — handoff FIS` ngay sau `## Verification`); `test/content/47-rationalization-tables.pin.mjs:14` cần H2 `## Dấu hiệu đang đoán thay vì điều tra` ở debugging (giữ nguyên tên, đứng giữa Quy trình và Quan hệ); `test/content/49-enrich-engineering.pin.mjs:40` ghim nguyên văn `description` của api-research (Task 8 không sửa); `test/content/61-quality-bar-setup.pin.mjs:90` cắt `plan-structure.md` giữa `## Độ mịn step` và `## Kind và chuỗi agent`. Pin nào khác dùng H2 bị đổi làm mốc: chỉ đổi mốc, giữ câu được ghim.
- Gộp hay dời mục: không xoá câu nào ngoài tiêu đề; mục mới chỉ liệt kê điều skill đã nói (description, thân, reference), không thêm quy tắc mới.
- Task `DOCS` sắp lại `SKILL.md` giao implementer `model: sonnet` (haiku dễ làm rơi câu khi dời mục).
- Lệnh kiểm `[giả định: repo chưa có project-knowledge/quality-bar.md, người dùng chọn ghi trong plan]`: `node test/validate.mjs --build`, `node test/validate.mjs --only <tên>`, `node scripts/routing-score.mjs`, `npm test`.
- Baseline đã biết: ở worktree `npm test` đỏ đúng một ca có sẵn `P4e AC1.3: Grep glob bí mật phụ thuộc full hiệu lực` do `.claude/aip-gate.json` chưa track; clone sạch xanh. Không tính là lỗi của task.
- UTF-8 không BOM, LF, tiếng Việt có dấu. Mỗi lệnh Bash một lệnh, không `&&`.

## Cảnh báo W7 dự kiến còn lại
Mười AC kiểm bằng lệnh một lần hoặc bằng người duyệt, không có test bền nhắc ID: `AC1.7`, `AC4.6` (bump minor so với master; contract `60-versions` chỉ kiểm lock khớp build), `AC2.4`, `AC3.2`, `AC3.3`, `AC4.5` (so `git diff master`, sai nghĩa sau khi merge), `AC3.5` (chạy `node test/validate.mjs`), `AC2.6` (diff review), `AC4.7` (chạy full suite), `AC4.8` (đối chiếu ADR). Lúc lập plan W7 còn hiện cho mọi AC vì pin 62 và contract 82 chưa tạo. Evidence của chúng ghi ở dòng ledger từng task; W7 của các AC này nêu ở G3 kèm `Ruling:`, không viết test giả để tắt cảnh báo.

## Review Focus
- Nội dung rơi khi dời hoặc gộp mục H2 (Task 5–7): reviewer đối chiếu bảng `mục cũ → mục mới` của task với diff (`git diff --color-moved`); câu bị xoá ngoài tiêu đề là `major`.
- Contract 82 tự xanh vì kiểm quá lỏng (Task 4, Task 7): ca âm fixture phải đỏ đúng từng lỗi (thiếu mục, đảo thứ tự, hai H2 "Quan hệ với", heading trong khối code bị tính nhầm).
- Pin bảng Kind so file với chính nó (Task 1): 8 dòng phải nằm nguyên văn trong file pin, không đọc lại từ `plan-structure.md` hay `kinds.md` để làm mẫu.
- Sửa `description` làm tụt skill khác (Task 8): `npm test` (contract `56-routing-score`) và số trước/sau ghi trong báo cáo task.
- Con trỏ "khi đã cài" và trỏ `kinds.md` sót chỗ (Task 1–3): pin 62 grep từng dòng đã liệt kê trong Bản đồ file.

### Task 1: Bảng Kind về core
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC4.1, AC4.3
**Files:**
- Create: `core/skills/plan-execution/references/kinds.md`
- Modify: `core/skills/plan-execution/SKILL.md`
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Modify: `core/skills/plan-execution/references/prompts/implementer.md`
- Test: `test/content/62-engineering-standardize.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `core/skills/plan-execution/references/kinds.md` (H2 `## Kind và chuỗi agent`), file pin `test/content/62-engineering-standardize.pin.mjs` (Task 2, Task 3 thêm assertion)

- [ ] **Step 1:** Tạo pin `62-engineering-standardize.pin.mjs` (khung `export default async function run({ ok, ctx })` như pin cùng thư mục). Assert: `kinds.md` tồn tại, ≤ 100 dòng, chứa từng dòng của 8 dòng bảng Kind (chép nguyên văn từ Global Constraints vào hằng trong file pin), nêu `W17`, `W18`, `W24`; `plan-execution/SKILL.md` đoạn "Skill chỉ **điều phối**" chứa `references/kinds.md` và không chứa `plan-structure.md`; `task-loop.md` và `prompts/implementer.md` trỏ `kinds.md`. Message mang ID AC (`AC4.1`, `AC4.3`). Chạy `node test/validate.mjs --only engineering-standardize`, thấy đỏ.
- [ ] **Step 2:** Tạo `kinds.md`: câu tập đóng 8 kind và lát dọc `CT→DB→BE→FE-UI→FE-INT→E2E`, câu W17/W18/W24 của `check-request.mjs`, bảng `| Kind | Chuỗi agent |` với 8 dòng nguyên văn, câu "Task trộn hai phía (vd BE + FE-UI) → tách thành hai task, mỗi task một kind." Lấy văn bản từ mục `## Kind và chuỗi agent` của `plan-structure.md` ở master.
- [ ] **Step 3:** Sửa `plan-execution/SKILL.md` dòng 21–22: kind và chuỗi agent theo `references/kinds.md` của skill này (`engineering-plan-writing` ghi `**Kind:**` theo cùng bảng). Sửa `task-loop.md:39` và `prompts/implementer.md:3` trỏ `kinds.md`. Chạy lại lệnh Step 1, thấy xanh; chạy `node test/validate.mjs --only references` (contract `81`), thấy xanh.
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `docs(core): move kind-to-agent table into plan-execution`.

### Task 2: Engineering và workflow trỏ bảng Kind ở core
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC4.2, AC4.4
**Files:**
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md`
- Modify: `plugins/engineering/skills/engineering-plan-writing/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/self-review.md`
- Modify: `workflows/feature/references/task-breakdown.md`
- Test: `test/content/62-engineering-standardize.pin.mjs`

**Interfaces:**
- Consumes: `core/skills/plan-execution/references/kinds.md`, `test/content/62-engineering-standardize.pin.mjs`
- Produces: không có

- [ ] **Step 1:** Thêm vào pin 62: `plan-structure.md` không còn dòng bắt đầu `| Kind | Chuỗi agent |`, vẫn có `## Kind và chuỗi agent` chứa `kinds.md` và câu "Task trộn hai phía"; `engineering-plan-writing/SKILL.md` (bước 4 và Bản đồ tài liệu) và `self-review.md` mục 3 nhắc `kinds.md`; `workflows/feature/references/task-breakdown.md` nhắc `kinds.md` và không còn "bảng \"Kind và chuỗi agent\" của `engineering-plan-writing`". Message `AC4.2`, `AC4.4`. Chạy `node test/validate.mjs --only engineering-standardize`, thấy đỏ.
- [ ] **Step 2:** Sửa bốn file theo assertion. `plan-structure.md`: giữ H2 và câu tập đóng/W17/W18/W24 ngắn, thay bảng bằng câu trỏ `kinds.md` của skill `plan-execution` (bản cài plugin: `core:plan-execution`). Mục lục của file không đổi.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only engineering-standardize`, `node test/validate.mjs --only quality-bar-setup`, `node test/validate.mjs --only references`, thấy xanh.
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `docs(engineering): point plan-writing and feature workflow to core kinds`.

### Task 3: "Khi đã cài" ở chỗ core nhắc skill engineering
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 10'
**Phủ AC:** AC4.4
**Files:**
- Modify: `core/skills/using-aip/SKILL.md`
- Modify: `core/skills/plan-execution/references/finish.md`
- Test: `test/content/62-engineering-standardize.pin.mjs`

**Interfaces:**
- Consumes: `test/content/62-engineering-standardize.pin.mjs`
- Produces: không có

- [ ] **Step 1:** Thêm vào pin 62: dòng "Test đỏ rõ ràng, sửa luôn" của `using-aip/SKILL.md` có "khi đã cài" phủ cả `engineering-debugging` lẫn `workflow-bugfix`; dòng nhắc `engineering-adr` ở `finish.md` (bước 3, W25/W26) có "khi đã cài". Chạy `node test/validate.mjs --only engineering-standardize`, thấy đỏ.
- [ ] **Step 2:** Sửa hai dòng. Không đụng chỗ chỉ mang tính thông tin (`brainstorming/references/clarify-core.md:4`, `brainstorming/SKILL.md:121`, `quality-bar-setup.md`) và agent `engineering-quality-auditor` (đã phụ thuộc cấu hình `Auditor ở review cuối`): ghi lý do một dòng vào báo cáo task. Chạy lại, thấy xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow`, header `docs(core): mark engineering skill mentions as optional`.

### Task 4: Bản đồ 6 nhóm
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC1.5, AC1.6
**Files:**
- Modify: `plugins/engineering/skills/*/SKILL.md` (15 file, chỉ khoá `order` và `title` trong frontmatter; vượt trần 5 file vì contract kiểm cả 15 `order` cùng lúc, đổi một phần thì trùng số)
- Modify: `plugins/engineering/.manifest.json` (chỉ `description`)
- Modify: `plugins/engineering/shared/principles.md`
- Modify: `test/content/13-task-breakdown.pin.mjs` (dòng 13 ghim `order: 7`)
- Test: `test/contract/82-engineering-skill-frame.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `test/contract/82-engineering-skill-frame.contract.mjs` (hằng `GROUPS` 6 nhóm theo Global Constraints, hàm `h2List(text)` bỏ khối code; Task 7 dùng)

- [ ] **Step 1:** Tạo contract 82 (khung như `81-references.contract.mjs`). Hằng `GROUPS` = bảng 6 nhóm. Assert: 15 thư mục skill khớp đúng tập id của `GROUPS`; `order` 1–15 đúng thứ tự (`AC1.1`); `title` bắt đầu bằng nhãn nhóm và không còn `(skill dùng chung)` (`AC1.2`); `principles.md` mục "Bản chất plugin" chứa mỗi id đúng một lần trong bảng nhóm và không còn chuỗi `docs-only, KHÔNG sinh mã nguồn` (`AC1.3`); có bảng "Tiếp nhận project có sẵn" ba cặp (`AC1.4`); manifest `description` nêu 6 nhãn theo thứ tự và đủ 15 id (`AC1.5`); `name:` của mỗi skill bằng tên thư mục (`AC1.6`). Chạy `node test/validate.mjs --only engineering-skill-frame`, thấy đỏ.
- [ ] **Step 2:** Sửa frontmatter 15 skill, manifest `description`, viết lại mục "Bản chất plugin" của `principles.md` (giữ các mục khác). Sửa `13-task-breakdown.pin.mjs:13` thành `order: 6` (giữ nguyên các điều kiện khác của dòng).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only engineering-skill-frame`, `node test/validate.mjs --only task-breakdown`, `node test/validate.mjs --build`, thấy xanh (trừ ca baseline đã biết nếu có). Chạy `git diff master --name-status -- plugins/engineering/skills`, xác nhận không có dòng `R` hay `D` (`AC1.6`).
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `feat(engineering): group skills into six lifecycle groups`.

### Task 5: Khung H2 — năm skill chỉ dời hoặc đổi tên mục
**Kind:** DOCS
**TDD:** không — chỉ sắp lại mục Markdown; contract khung đến ở Task 7
**Ước lượng:** 30'
**Phủ AC:** AC2.3, AC2.6, AC2.7
**Files:**
- Modify: `plugins/engineering/skills/engineering-adr/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-convention-enforce/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-plan-writing/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-release-notes/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-task-breakdown/SKILL.md`
- Test: `node test/validate.mjs --build` (pin hiện có đọc các file này)

**Interfaces:**
- Consumes: khung H2 ở Global Constraints
- Produces: không có

Bảng `mục cũ → mục mới`:

| Skill | Hiện tại | Đổi |
|---|---|---|
| adr | Ranh giới → Quy trình → Verification → Quan hệ với các skill khác → Bản đồ | dời Quan hệ lên trước Verification |
| convention-enforce | như adr | như adr |
| plan-writing | Ranh giới → Quy trình → Quan hệ với tasks.md → Dấu hiệu → Verification → Bản đồ | đổi tên "Quan hệ với tasks.md" thành "Quan hệ với các skill khác", dời sau Dấu hiệu |
| release-notes | Ranh giới → Quy trình → Verification → Ghi chú — quan hệ với git-workflow → Bản đồ | đổi tên thành "Quan hệ với các skill khác", dời trước Verification |
| task-breakdown | Ranh giới → Quy trình → Quan hệ với plan.md → Verification → Bản đồ | đổi tên thành "Quan hệ với các skill khác" |

- [ ] **Step 1:** Sắp lại năm file theo bảng. Mục đổi tên giữ nguyên nội dung; câu trong thân nhắc tên mục cũ (vd "xem \"Quan hệ với tasks.md\" bên dưới" ở plan-writing) đổi theo tên mới.
- [ ] **Step 2:** Đối chiếu khẳng định: liệt kê mọi câu nhắc tên mục hay đường dẫn trong năm file, grep tên mục cũ trên `plugins/`, `core/`, `workflows/`, `test/` (vd `Quan hệ với tasks.md`, `Quan hệ với plan.md`, `Ghi chú — quan hệ với git-workflow`), ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo; chỗ ngoài năm file còn nhắc tên cũ thì báo `blocked` kèm danh sách.
- [ ] **Step 3:** Chạy `node test/validate.mjs --build`, thấy xanh (trừ ca baseline đã biết). Ghi `git diff --color-moved --stat` vào báo cáo.
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `docs(engineering): align section order in five skills`.

### Task 6: Khung H2 — năm skill thêm mục Quan hệ
**Kind:** DOCS
**TDD:** không — chỉ thêm và sắp mục Markdown; contract khung đến ở Task 7
**Ước lượng:** 30'
**Phủ AC:** AC2.3, AC2.6, AC2.7
**Files:**
- Modify: `plugins/engineering/skills/engineering-codebase-onboarding/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-diagram/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-quality-gate/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-spec-backfill/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-spec-writing/SKILL.md`
- Test: `node test/validate.mjs --build`

**Interfaces:**
- Consumes: khung H2 ở Global Constraints
- Produces: không có

Bảng `mục cũ → mục mới` (mọi file thêm `## Quan hệ với các skill khác` ngay trước `## Verification`; nội dung lấy từ câu "Không dùng khi → …" của description và câu trong thân đã nhắc skill khác):

| Skill | Nguồn nội dung cho mục Quan hệ |
|---|---|
| codebase-onboarding | description (spec-backfill, repo-audit, quality-gate); câu nhắc spec-backfill trong `references/final-report.md` |
| diagram | description (spec-writing); thân nhắc adr, spec-writing |
| quality-gate | description (workflow-security-review, backend-code-review, frontend-code-review); thân nhắc convention-enforce |
| spec-backfill | description (spec-writing, adr); "Ranh giới đầu ra" giữ nguyên chỗ cũ |
| spec-writing | description (adr, workflow-feature); đoạn mở đầu nhắc task-breakdown, plan-writing; `## Ghi chú — handoff FIS` vẫn ngay sau `## Verification` |

- [ ] **Step 1:** Thêm mục vào năm file theo bảng; mỗi dòng mục là "khi nào dùng skill kia thay skill này", không quy tắc mới.
- [ ] **Step 2:** Đối chiếu khẳng định: mỗi dòng của mục mới chỉ ra câu nguồn (description hay thân) → `file:line` → khớp|lệch; dòng không có nguồn thì xoá.
- [ ] **Step 3:** Chạy `node test/validate.mjs --build`, thấy xanh (pin `31` mốc `## Verification`/`## Ghi chú` của spec-writing phải còn xanh).
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `docs(engineering): add skill relation sections to five skills`.

### Task 7: Contract khung H2 và năm skill còn lại
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC2.1, AC2.2, AC2.3, AC2.6, AC2.7
**Files:**
- Modify: `plugins/engineering/skills/engineering-api-research/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-debugging/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-tdd/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-writing-style/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-repo-audit/SKILL.md`
- Test: `test/contract/82-engineering-skill-frame.contract.mjs`

**Interfaces:**
- Consumes: `GROUPS`, `h2List(text)` trong `82-engineering-skill-frame.contract.mjs`
- Produces: hàm `frameProblems(text, { hasRefs })` trả mảng lỗi (rỗng = đạt)

Bảng `mục cũ → mục mới`:

| Skill | Hiện tại | Đổi |
|---|---|---|
| api-research | Quy trình → Ranh giới → Dấu hiệu → Verification | Ranh giới lên đầu; thêm Quan hệ (description: spec-writing, adr); thêm Bản đồ (`references/facts.template.md`) |
| debugging | Quy trình → Dấu hiệu đang đoán thay vì điều tra → Ranh giới | Ranh giới lên đầu; giữ tên H2 Dấu hiệu (pin 47); thêm Quan hệ (workflow-bugfix, tdd); thêm Verification (gom điều kiện đã có ở bốn pha); thêm Bản đồ (5 reference đang link rải trong thân) |
| tdd | Quy trình → Dấu hiệu → Ranh giới với quy tắc Testing của dự án → Ranh giới an toàn | Ranh giới an toàn lên đầu; giữ "Ranh giới với quy tắc Testing của dự án" sau Dấu hiệu; thêm Quan hệ (backend-testing, workflow-bugfix, debugging); thêm Verification (đỏ đúng lý do, xanh, refactor đã có trong Quy trình); thêm Bản đồ (`references/anti-patterns.md`) |
| writing-style | Quy trình → Ranh giới → Đầu ra → Bản đồ | Ranh giới lên đầu; thêm Quan hệ (release-notes, spec-writing) sau Đầu ra; thêm Verification (bước 4–5 quét và tự soát đã có) |
| repo-audit | Ranh giới → Quy trình → Định tuyến sau audit → Verification → Bản đồ | đổi tên "Định tuyến sau audit" thành "Quan hệ với các skill khác", giữ nội dung |

- [ ] **Step 1:** Thêm vào contract 82 hàm `frameProblems` (dùng `h2List`) và assert: (a) ca âm fixture trong file, mỗi ca đỏ đúng một lỗi: thiếu `## Quan hệ với các skill khác`, thiếu `## Verification`, thiếu `## Bản đồ tài liệu` khi `hasRefs`, `## Verification` đứng trước `## Quan hệ`, hai H2 bắt đầu "Quan hệ với", H2 nằm trong khối code không được tính (`AC2.2`); (b) cả 15 skill thật trả mảng rỗng, kể cả có `## Bản đồ tài liệu` (`AC2.1`, `AC2.3`, `AC2.7`). Chạy `node test/validate.mjs --only engineering-skill-frame`, thấy đỏ ở năm skill của task này.
- [ ] **Step 2:** Sắp lại năm file theo bảng; mục thêm chỉ gom điều đã có.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only engineering-skill-frame`, `node test/validate.mjs --only rationalization`, `node test/validate.mjs --build`, thấy xanh. Ghi `git diff --color-moved --stat`.
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `test(engineering): enforce shared section frame for engineering skills`.

### Task 8: Routing description
**Kind:** TOOLING
**TDD:** không — đo bằng `scripts/routing-score.mjs`, không có test đỏ trước
**Ước lượng:** 30'
**Phủ AC:** AC3.1, AC3.2, AC3.3, AC3.4, AC3.5, AC3.6
**Files:**
- Modify: `plugins/engineering/skills/engineering-debugging/SKILL.md` (chỉ `description`)
- Modify: `plugins/engineering/skills/engineering-quality-gate/SKILL.md` (chỉ `description`)
- Modify: `plugins/engineering/skills/engineering-repo-audit/SKILL.md` (chỉ `description`)
- Modify: `plugins/engineering/skills/engineering-spec-writing/SKILL.md` (chỉ `description`)
- Modify: `plugins/engineering/skills/engineering-codebase-onboarding/SKILL.md` (chỉ `description`)
- Modify: `plugins/engineering/skills/engineering-tdd/SKILL.md` (chỉ `description`)
- Modify: `plugins/engineering/skills/engineering-writing-style/SKILL.md` (chỉ `description`)
- Modify: `test/routing/rank1.lock.json` (chỉ nâng bằng `--lock`)
- Test: `test/contract/82-engineering-skill-frame.contract.mjs`; `test/contract/56-routing-score.contract.mjs`

Vượt trần 5 file: điểm TF-IDF phụ thuộc mọi description cùng lúc, đo từng phần không cho kết quả cuối.

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Chạy `node scripts/routing-score.mjs`, ghi số trước: positive 15 skill engineering (đếm theo `test/routing/engineering-*.json`), negative engineering, số dòng `miss positive <ngoài engineering> → hạng 1 engineering-*`.
- [ ] **Step 2:** Mỗi vòng sửa `description` (phần trước "Không dùng khi") của một skill, chạy lại lệnh; giữ nếu không skill nào tụt dưới lock, hoàn lại nếu tụt. Giữ khuôn: một câu hành động, 3–5 trigger trong ngoặc kép, câu "Không dùng khi … → <id>" cuối, ≤ 500 ký tự. Không sửa description của api-research (pin 49). Không sửa câu trong `test/routing/`.
- [ ] **Step 3:** Đạt ngưỡng ở Global Constraints → chạy `node scripts/routing-score.mjs --lock`. Chưa đạt sau khi đã thử cả bảy skill → dừng sửa, ghi `Ruling:` kèm số thật, không hạ ngưỡng.
- [ ] **Step 4:** Thêm vào contract 82 một assertion dùng `measure`, `loadRoutingDocs`, `loadRoutingData` của `scripts/routing-score.mjs`: positive của 15 skill engineering ≥ 56 (`AC3.1`), số positive của skill ngoài engineering có hạng 1 là `engineering-*` ≤ 20 (`AC3.4`), negative engineering ≥ số đo ở Step 1 (hằng trong file, `AC3.6`). Chưa đạt thì không thêm assertion ngưỡng đó, ghi vào `Ruling:`. Chạy `node test/validate.mjs --only engineering-skill-frame`, thấy xanh.
- [ ] **Step 5:** Chạy `node test/validate.mjs --build` (`AC3.5`); `git diff master --numstat -- test/routing/` (cột xoá các file `engineering-*.json` bằng 0, `AC3.3`). Báo cáo số trước/sau.
- [ ] **Step 6:** Commit qua `core:git-workflow`, header `feat(engineering): sharpen descriptions for routing`.

### Task 9: Ghi khung vào aip-add-content, bump version, full suite
**Kind:** TOOLING
**TDD:** không — chỉ tài liệu nội bộ và version; kiểm bằng contract versions và full suite
**Ước lượng:** 15'
**Phủ AC:** AC1.7, AC2.4, AC2.5, AC4.5, AC4.6, AC4.7, AC4.8
**Files:**
- Modify: `.claude/skills/aip-add-content/SKILL.md`
- Modify: `plugins/engineering/.manifest.json` (chỉ `version`)
- Modify: `core/.manifest.json`
- Modify: `workflows/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/content/62-engineering-standardize.pin.mjs`; `test/contract/60-versions.contract.mjs`

**Interfaces:**
- Consumes: `test/contract/82-engineering-skill-frame.contract.mjs`
- Produces: không có

- [ ] **Step 1:** Thêm vào pin 62 assertion: `.claude/skills/aip-add-content/SKILL.md` nhắc `82-engineering-skill-frame` và `## Quan hệ với các skill khác` (`AC2.5`); chạy `node test/validate.mjs --only engineering-standardize`, thấy đỏ. Thêm vào `aip-add-content/SKILL.md` một đoạn: skill mới của plugin engineering theo khung H2 ở Global Constraints, kèm tên contract. Chạy lại, thấy xanh.
- [ ] **Step 2:** Bump ba manifest theo Global Constraints (tính lại từ master nếu master đã bump). Chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock`, rồi `node test/validate.mjs --build --only versions`, thấy xanh.
- [ ] **Step 3:** Chạy `git diff master --name-only`: không chứa `core/agents/AGENTS.template.md`, `AGENTS.md`, `cli/lib/conventions.mjs`, file nào của `plugins/backend|frontend|ops|data` (`AC2.4`, `AC4.5`). Đối chiếu ADR-0007 với `adr.template.md` (`AC4.8`).
- [ ] **Step 4:** Chạy `npm test` ở worktree (chỉ được đỏ ca baseline đã biết) và trên clone sạch của nhánh trong scratchpad (0 đỏ) (`AC4.7`).
- [ ] **Step 5:** Commit qua `core:git-workflow`, header `chore(engineering): bump versions for standardization`.
