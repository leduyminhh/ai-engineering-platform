# Reference TOC Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** 27 file `references/**/*.md` dài hơn 100 dòng có `## Mục lục`; mọi reference được `SKILL.md` nêu trực tiếp; một contract test khoá cả hai.
**Architecture:** chỉ đổi file nguồn `.md` của skill, một contract test ở `test/contract/`, các `.manifest.json` và file lock; không đổi code CLI, hook hay adapter.
**Tech Stack:** Node ESM thuần, harness `test/validate.mjs` (module contract nhận `{ ok, ctx }`).
**Spec:** design.md
**Requirement:** không có

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `test/contract/81-references.contract.mjs` | khoá hai bất biến: mục lục cho reference dài, reference đi thẳng từ SKILL.md | Task 1 |
| `core/skills/git-workflow/references/commit-convention.md`, `commit-templates.md` | thêm `## Mục lục` | Task 2 |
| `core/skills/plan-execution/references/finish.md`, `task-loop.md` | thêm `## Mục lục` | Task 2 |
| `core/skills/plan-execution/SKILL.md` | thêm link `references/task-size.md` vào `## Tham chiếu` | Task 2 |
| `core/.manifest.json` | bump 1.38.1 → 1.38.2 | Task 2 |
| `plugins/backend/skills/backend-code-review/references/review-dimensions.md`, `backend-performance/references/k6.md` | thêm `## Mục lục` | Task 3 |
| `plugins/data/skills/data-db-migration/references/README.md`, `change/change-patterns.md`, `data-oltp-implement/references/schema-and-migration.md` | thêm `## Mục lục` | Task 3 |
| `plugins/backend/.manifest.json`, `plugins/data/.manifest.json` | bump 1.16.1 → 1.16.2, 1.8.0 → 1.8.1 | Task 3 |
| `plugins/engineering/skills/*/references/*.md` (12 file: `adr-structure`, `readme-structure`, `subagent-prompts`, `plan-structure`, `blackduck`, `coverity`, `report-template`, `sonarqube`, `triage-and-fix`, `zap-nessus`, `spec-structure`, `output-formats`) | thêm `## Mục lục` | Task 4 |
| `plugins/engineering/.manifest.json` | bump 2.17.3 → 2.17.4 | Task 4 |
| `plugins/frontend/skills/*/references/*.md` (6 file: `review-dimensions`, `contract-and-codegen`, `playwright-config-and-auth`, `refactor-catalog`, `react-testing-patterns`, `test-strategy`; đường dẫn đủ ở Task 5) | thêm `## Mục lục` | Task 5 |
| `plugins/frontend/.manifest.json` | bump 1.18.3 → 1.18.4 | Task 5 |
| `plugins/_versions.lock.json` | khớp build sau bump | Task 6 |

## Global Constraints
- Mục lục: mục `## Mục lục` đặt ngay trước H2 đầu tiên (ngoài khối code) của file; mỗi H2 còn lại một dòng `- <tiêu đề>` chép nguyên văn, đúng thứ tự, không link anchor; sau dòng cuối có đúng một dòng trống rồi tới H2 đầu tiên.
- Ngưỡng: file dài hơn 100 dòng (đếm như `wc -l`). Miễn: file có khối `<!-- artifact-template` (`task.template.md`, `workflow.template.md`), giữ nguyên byte.
- Chỉ thêm dòng: mỗi file sửa có 0 dòng xoá và `<số H2> + 3` dòng thêm (`git diff --numstat`). Riêng `plan-execution/SKILL.md` đúng 1 dòng thêm hoặc đổi trong `## Tham chiếu`, không xoá dòng khác.
- Version: bump patch như bảng Bản đồ file, trong cùng commit đổi nội dung chiếu của chủ sở hữu; lock chỉ ở Task 6. Giữa Task 2 và Task 6 contract `versions lock khớp build` đỏ là bình thường.
- Script tạm chèn mục lục nằm ở scratchpad của phiên (`apply-toc.mjs`, nhận tiền tố đường dẫn, `--dry` chỉ in); không commit script.
- Commit: qua skill `git-workflow`, header tiếng Anh dạng `type(scope): summary`, body tiếng Việt có dấu, `git commit -F`, không `Co-Authored-By`. Nhánh `claude/reference-toc-eab701`; không push, không merge.
- Mỗi lệnh Bash một lần gọi; Windows: không `rm -rf` thư mục có junction.

## Review Focus
- H2 nằm trong khối code bị tính nhầm vào mục lục (`commit-templates.md`, `report-template.md` có khung markdown mẫu): fixture của Task 1 và mục lục của `report-template.md` ở Task 4 (chỉ 2 H2 ngoài khối code).
- Reference chỉ được nêu qua thư mục cha (`references/python/`, `references/project-knowledge/`) bị báo nhầm là lồng: fixture của Task 1 và lần chạy xanh của Task 5.
- Hai template `task.template.md`, `workflow.template.md` bị sửa nhầm: `git diff --stat` rỗng cho `core/skills/artifact-templates/` ở Task 2.
- Mục lục chèn làm đổi nội dung (xoá dòng, đổi thứ tự H2): `git diff --numstat` ở Task 2–5.
- Mục lục lệch H2 sau này không bị bắt: fixture "mục lục thiếu H2" của Task 1.

### Task 1: Contract `81-references`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 15 phút
**Phủ AC:** AC2.2, AC3.1
**Files:**
- Create: `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `81-references.contract.mjs` (module contract mặc định `run({ ok, ctx })`), oracle cho Task 2–5

- [ ] **Step 1:** viết contract: duyệt `core/skills/*` và `plugins/*/skills/*` có `SKILL.md`; hai hàm thuần (tìm lỗi mục lục của một văn bản, kiểm một file có được `SKILL.md` nêu trực tiếp) và các `ok` trên cây thật; hai `ok` chặn quét ít (≥ 150 file reference, ≥ 25 file dài hơn 100 dòng); thông báo lỗi mục lục in khối mong đợi.
- [ ] **Step 2:** thêm fixture trong chính file (xanh ngay): thiếu mục lục, mục lục thiếu một H2, H2 trong khối code không bị tính, file có khối `<!-- artifact-template` được miễn, reference nêu qua thư mục cha là trực tiếp, reference không được nêu là lỗi.
- [ ] **Step 3:** chạy `node test/validate.mjs --only references`; kết quả mong đợi: fixture xanh, đúng 27 `ok` mục lục đỏ và 1 `ok` reference lồng đỏ (`task-size.md`); ghi lệnh và số đỏ vào ledger làm `tdd.red`.
- [ ] **Step 4:** commit qua `git-workflow` (`test(contract): add references toc and one-level check`), nêu trong body rằng contract đỏ cho tới Task 5.

### Task 2: Core — mục lục và link `task-size.md`
**Kind:** TOOLING
**TDD:** không — contract của Task 1 đã đỏ là oracle chung; mỗi task 2–5 chuyển phần của nó sang xanh
**Ước lượng:** 8 phút
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC2.1, AC4.1
**Files:**
- Modify: `core/skills/git-workflow/references/commit-convention.md`
- Modify: `core/skills/git-workflow/references/commit-templates.md`
- Modify: `core/skills/plan-execution/references/finish.md`
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Modify: `core/skills/plan-execution/SKILL.md`
- Modify: `core/.manifest.json`

(Vượt trần 5 file: bốn file mục lục cùng một phép chèn cơ học và hai file một dòng, không tách được thành task có chu trình test riêng.)

**Interfaces:**
- Consumes: `81-references.contract.mjs` (đỏ trước task này)
- Produces: không có

- [ ] **Step 1:** chạy script tạm với tiền tố `core/` (`--dry` trước, rồi thật); kết quả mong đợi: đúng 4 file.
- [ ] **Step 2:** thêm một dòng `[references/task-size.md](references/task-size.md): …` vào `## Tham chiếu` của `plan-execution/SKILL.md`, cạnh dòng `task-loop.md`, nêu ngắn nó giải thích điều kiện cỡ Nhỏ.
- [ ] **Step 3:** bump `core/.manifest.json` 1.38.1 → 1.38.2.
- [ ] **Step 4:** chạy `git diff --numstat` (0 dòng xoá, đủ `<số H2> + 3` mỗi file) và `git diff --stat -- core/skills/artifact-templates` (rỗng); chạy `node test/validate.mjs --only references`, mong đợi phần `core/` xanh, còn lại đỏ.
- [ ] **Step 5:** commit qua `git-workflow` (`docs(core): add toc to long references and link task-size from SKILL.md`).

### Task 3: Backend và data — mục lục
**Kind:** TOOLING
**TDD:** không — oracle là contract của Task 1
**Ước lượng:** 8 phút
**Phủ AC:** AC1.1, AC1.2, AC4.1
**Files:**
- Modify: `plugins/backend/skills/backend-code-review/references/review-dimensions.md`
- Modify: `plugins/backend/skills/backend-performance/references/k6.md`
- Modify: `plugins/data/skills/data-db-migration/references/README.md`
- Modify: `plugins/data/skills/data-db-migration/references/change/change-patterns.md`
- Modify: `plugins/data/skills/data-oltp-implement/references/schema-and-migration.md`
- Modify: `plugins/backend/.manifest.json`
- Modify: `plugins/data/.manifest.json`

(Vượt trần 5 file: cùng lý do Task 2.)

**Interfaces:**
- Consumes: `81-references.contract.mjs`
- Produces: không có

- [ ] **Step 1:** chạy script tạm với tiền tố `plugins/backend/` rồi `plugins/data/`; kết quả mong đợi: 2 file và 3 file.
- [ ] **Step 2:** bump `plugins/backend/.manifest.json` 1.16.1 → 1.16.2 và `plugins/data/.manifest.json` 1.8.0 → 1.8.1.
- [ ] **Step 3:** kiểm `git diff --numstat` như Task 2 và chạy `node test/validate.mjs --only references`; phần `backend`, `data` xanh.
- [ ] **Step 4:** commit qua `git-workflow` (`docs(backend,data): add toc to long references`).

### Task 4: Engineering — mục lục
**Kind:** TOOLING
**TDD:** không — oracle là contract của Task 1
**Ước lượng:** 12 phút
**Phủ AC:** AC1.1, AC1.2, AC4.1
**Files:**
- Modify: `plugins/engineering/skills/engineering-adr/references/adr-structure.md`
- Modify: `plugins/engineering/skills/engineering-codebase-onboarding/references/readme-structure.md`
- Modify: `plugins/engineering/skills/engineering-codebase-onboarding/references/subagent-prompts.md`
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md`
- Modify: `plugins/engineering/skills/engineering-quality-gate/references/blackduck.md`
- Modify: `plugins/engineering/skills/engineering-quality-gate/references/coverity.md`
- Modify: `plugins/engineering/skills/engineering-quality-gate/references/report-template.md`
- Modify: `plugins/engineering/skills/engineering-quality-gate/references/sonarqube.md`
- Modify: `plugins/engineering/skills/engineering-quality-gate/references/triage-and-fix.md`
- Modify: `plugins/engineering/skills/engineering-quality-gate/references/zap-nessus.md`
- Modify: `plugins/engineering/skills/engineering-spec-writing/references/spec-structure.md`
- Modify: `plugins/engineering/skills/engineering-task-breakdown/references/output-formats.md`
- Modify: `plugins/engineering/.manifest.json`

(Vượt trần 5 file: 12 file cùng một phép chèn cơ học, mỗi file độc lập, kiểm bằng cùng contract và `numstat`; tách ra chỉ thêm commit.)

**Interfaces:**
- Consumes: `81-references.contract.mjs`
- Produces: không có

- [ ] **Step 1:** chạy script tạm với tiền tố `plugins/engineering/`; kết quả mong đợi: đúng 12 file.
- [ ] **Step 2:** bump `plugins/engineering/.manifest.json` 2.17.3 → 2.17.4.
- [ ] **Step 3:** kiểm `git diff --numstat` như Task 2; `report-template.md` chỉ thêm 2 mục (H2 ngoài khối code); chạy `node test/validate.mjs --only references`.
- [ ] **Step 4:** commit qua `git-workflow` (`docs(engineering): add toc to long references`).

### Task 5: Frontend — mục lục
**Kind:** TOOLING
**TDD:** không — oracle là contract của Task 1; sau task này contract xanh hoàn toàn
**Ước lượng:** 10 phút
**Phủ AC:** AC1.1, AC1.2, AC4.1, AC3.1 (xanh)
**Files:**
- Modify: `plugins/frontend/skills/frontend-code-review/references/review-dimensions.md`
- Modify: `plugins/frontend/skills/frontend-data-integration/references/contract-and-codegen.md`
- Modify: `plugins/frontend/skills/frontend-e2e-testing/references/playwright-config-and-auth.md`
- Modify: `plugins/frontend/skills/frontend-refactor/references/refactor-catalog.md`
- Modify: `plugins/frontend/skills/frontend-testing/references/react-testing-patterns.md`
- Modify: `plugins/frontend/skills/frontend-testing/references/test-strategy.md`
- Modify: `plugins/frontend/.manifest.json`

(Vượt trần 5 file: cùng lý do Task 4.)

**Interfaces:**
- Consumes: `81-references.contract.mjs`
- Produces: không có

- [ ] **Step 1:** chạy script tạm với tiền tố `plugins/frontend/`; kết quả mong đợi: đúng 6 file.
- [ ] **Step 2:** bump `plugins/frontend/.manifest.json` 1.18.3 → 1.18.4.
- [ ] **Step 3:** kiểm `git diff --numstat` như Task 2; chạy `node test/validate.mjs --only references`, mong đợi xanh toàn bộ (ghi làm `tdd.green` của Task 1).
- [ ] **Step 4:** commit qua `git-workflow` (`docs(frontend): add toc to long references`).

### Task 6: Build, lock và kiểm toàn bộ
**Kind:** TOOLING
**TDD:** không — chỉ chạy lệnh có sẵn để chốt lock
**Ước lượng:** 10 phút
**Phủ AC:** AC4.1, AC4.2
**Files:**
- Modify: `plugins/_versions.lock.json`

**Interfaces:**
- Consumes: năm `.manifest.json` đã bump ở Task 2–5
- Produces: không có

- [ ] **Step 1:** `npm run build`; mong đợi exit 0, năm plugin cộng core.
- [ ] **Step 2:** `node cli/lib/versions.mjs --lock`; mong đợi lock đổi đúng năm mục; chạy `node cli/lib/versions.mjs` không kèm cờ để thấy báo khớp.
- [ ] **Step 3:** `node test/validate.mjs --build`; mong đợi chỉ còn đỏ `P4e AC1.3` (và test thời gian `hook-copy-alias-brace AC3.4` nếu máy bận: chạy lại riêng bằng `--only hook-copy-alias-brace` để xác nhận dao động).
- [ ] **Step 4:** chạy riêng từng suite còn lại của `npm test` (mỗi lệnh một lần gọi): `node test/install.test.mjs`, `wizard.test.mjs`, `managed-block.test.mjs`, `init.test.mjs`, `pack-guard.test.mjs`, `args.test.mjs`, `transcript-stats.test.mjs`, `transcript-usage.test.mjs`, `mode.test.mjs`, `eval-run.test.mjs`, `statusline.test.mjs`, `status.test.mjs`, `route.test.mjs`; mong đợi exit 0.
- [ ] **Step 5:** commit qua `git-workflow` (`chore(versions): lock after reference toc bumps`).
