# Giảm thao tác của plan-execution Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Bỏ ba chỗ làm thừa: full suite trong step của task, reviewer lặp ở request nhiều repo, lượt hỏi lại Ruling đã chốt.
**Architecture:** Một cảnh báo tất định (W32) trong `check-request.mjs`; hai thay đổi văn bản ở review cuối và tự soát.
**Tech Stack:** Node.js 20, ESM thuần, không dependency.
**Spec:** ../../design.md
**Kiểm thử BE:** TDD

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `check-request.mjs`, `template-index.md`, `docs-conventions.md`, `artifact-templates/SKILL.md`, `plan-structure.md` | W32 | 1 |
| `prompts/final-review.md`, `self-review.md`, `branch-finish/references/finish.md` | Review cuối gọn | 2 |
| `engineering-plan-writing/references/self-review.md`, `prompts/final-review.md` | Kiểm môi trường, Ruling đã chốt | 3 |
| `test/content/78-lighter-execution.pin.mjs` | Test của part (mới) | 1–3 |

## Global Constraints

- Mã cảnh báo mới là `W32`; chỉ xét dòng step trong `### Task`; lệnh lấy từ dòng `toàn project` của `project-knowledge/quality-bar.md`, thiếu file thì chỉ xét cụm "full suite".
- Step ghi "không chạy full suite" hoặc lệnh test hẹp không bị cảnh báo.
- Auditor gọi đúng một lần cho cả request.
- Version đã bump ở part 01: chỉ `npm run build` và `node cli/lib/versions.mjs --lock`.
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF. Commit qua `core:git-workflow`, không `Co-Authored-By`; một lệnh Bash mỗi call.

## Review Focus

- Lệnh hẹp chứa lệnh toàn project làm tiền tố (`npm test -- foo`, `npm test` vs `npm test:unit`): ca ở task 1.
- Cụm "full suite" trong dòng ngoài step (mô tả task, Global Constraints) không được cảnh báo: ca ở task 1.
- Repo 1 task nhưng có commit sửa sau task review: vẫn phải review cuối, pin ở task 2.

### Task 1: W32 full suite trong step của task
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC3.1
**Files:**
- Modify: `core/skills/artifact-templates/scripts/check-request.mjs`
- Modify: `core/skills/artifact-templates/references/template-index.md`
- Modify: `core/skills/artifact-templates/references/docs-conventions.md`
- Modify: `core/skills/artifact-templates/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md`
- Modify: `README.md`
- Modify: `README_VI.md`
- Modify: `docs/architecture.md`
- Test: `test/content/78-lighter-execution.pin.mjs`
- Test: `test/content/62-minor-triage.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: cảnh báo `W32` nêu file và dòng step.

- [ ] **Step 1:** Ca test `AC3.1`: step đòi "full suite" → W32; step chạy đúng lệnh `toàn project` → W32; "không chạy full suite" và lệnh hẹp → không. Pin 62 đổi dải `W1–W31` thành `W1–W32`.
- [ ] **Step 2:** `node test/validate.mjs --only lighter-execution` → đỏ.
- [ ] **Step 3:** Hiện thực; `checkRequest` nhận danh sách lệnh qua tham số, `main` đọc `quality-bar.md`. Cập nhật nhãn dải ở ba file; `plan-structure.md` ghi step của task chỉ chạy test hẹp.
- [ ] **Step 4:** Chạy lại, thêm `--only artifact-templates`, `--only minor-triage` → xanh.
- [ ] **Step 5:** Commit test đỏ rồi commit code.

### Task 2: Review cuối gọn cho request nhiều repo
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 15'
**Phủ AC:** AC3.2
**Files:**
- Modify: `core/skills/plan-execution/references/prompts/final-review.md`
- Modify: `core/skills/plan-execution/references/self-review.md`
- Modify: `core/skills/branch-finish/references/finish.md`
- Modify: `core/skills/plan-execution/references/prompts/sweep.md`
- Test: `test/content/78-lighter-execution.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Pin `AC3.2`: repo 1 task, task review sạch, không commit sau đó thì không gọi lại reviewer; auditor một lần cho cả request; lượt quét đọc cùng file package của review cuối.
- [ ] **Step 2:** `node test/validate.mjs --only lighter-execution` → đỏ.
- [ ] **Step 3:** Sửa ba file; reviewer phía còn lại vẫn nhận Bảng part và interface.
- [ ] **Step 4:** Chạy lại, thêm `--only part-agents`, `--only reference-toc` → xanh. Commit.

### Task 3: Kiểm môi trường test và Ruling đã chốt
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 10'
**Phủ AC:** AC3.3
**Files:**
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/self-review.md`
- Modify: `plugins/engineering/skills/engineering-plan-writing/SKILL.md`
- Modify: `core/skills/plan-execution/references/prompts/final-review.md`
- Modify: `plugins/_versions.lock.json`
- Modify: `core/skills/plan-execution/references/task-loop-ledger.md`
- Modify: `workflows/feature/references/plan-step.md`
- Test: `test/content/78-lighter-execution.pin.mjs`
- Test: `test/content/31-workflow-self-sufficient.pin.mjs`
- Test: `test/content/49-enrich-engineering.pin.mjs`
- Test: `test/content/57-fe-ui-inventory.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Pin `AC3.3`: tự soát plan có mục kiểm môi trường và thư viện test cho task có `- Test:`; prompt review cuối coi Ruling ghi "người dùng chốt" là đã quyết, không gắn lại nhãn cần người dùng quyết.
- [ ] **Step 2:** `node test/validate.mjs --only lighter-execution` → đỏ.
- [ ] **Step 3:** Thêm mục 7 vào tự soát; `SKILL.md` đổi "6 mục" thành "7 mục"; thêm một câu vào mục 2 của prompt.
- [ ] **Step 4:** Chạy lại, `npm run build`, `node cli/lib/versions.mjs --lock`, `node test/validate.mjs --only versions` → xanh. Commit.
