# Sáu sửa từ cụm lỗi Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Sửa sáu lỗi từ cụm sự cố thật, mỗi lỗi một commit.
**Architecture:** Ba sửa trong script (kèm test hồi quy), ba sửa trong văn bản skill (pin).
**Tech Stack:** Node.js 20, ESM thuần, không dependency.
**Spec:** ../../design.md
**Kiểm thử BE:** TDD

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `plan-execution/scripts/runtime-signals.mjs` | Bỏ dòng tóm tắt compact | 1 |
| `plan-execution/references/prompts/final-review.md`, `workflows/bugfix/WORKFLOW.md` | Mục dạng lỗi phải thử | 2 |
| `check-request.mjs`, `plan-structure.md`, `spec-structure.md` | Cột Repo | 3 |
| `plan-execution/references/self-review.md` | Biến thể bugfix | 4 |
| `plan-execution/SKILL.md` | Ai sửa finding `TOOLING` | 5 |
| `.claude/skills/aip-evolve/scripts/cluster.mjs` | Tên workflow | 6 |
| `test/content/77-cluster-fixes.pin.mjs` | Test của part (mới) | 2–5 |

## Global Constraints

- Sáu sửa độc lập, mỗi sửa một commit.
- Không đổi G1, G2, G3; không thêm khoá autonomy.
- `plan-execution/SKILL.md` build còn ≤ 12 ký tự trống: thêm chữ thì bớt chữ cùng file.
- `evolution/clusters.md` bị git-ignore; chỉ ghi lại khi người dùng cho đường dẫn project.
- Version đã bump ở part 01: chỉ chạy lại `npm run build` và `node cli/lib/versions.mjs --lock`.
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF. Commit qua `core:git-workflow`, không `Co-Authored-By`; một lệnh Bash mỗi call.

## Review Focus

- Dòng `isCompactSummary` nằm trong transcript subagent (sidechain): ca ở task 1.
- Bảng part không có cột Repo nhưng plan part chỉ có `Create:` (không có `Modify:`): không được nhắc, ca ở task 3.
- Cột Repo đã có nhưng ghi `.`: hành vi W9 như cũ, ca ở task 3.
- `cause.id` là tên workflow không tồn tại (`workflow-xyz`) vẫn thành `ngoai-aip`: ca ở task 6.

### Task 1: Tín hiệu runtime bỏ dòng tóm tắt compact
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 6'
**Phủ AC:** AC2.1
**Files:**
- Modify: `core/skills/plan-execution/scripts/runtime-signals.mjs`
- Test: `test/runtime-signals.test.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Test hồi quy `AC2.1`: dòng user `isCompactSummary: true` chứa câu sửa lỗi → `extractSignals` không sinh tín hiệu.
- [ ] **Step 2:** `node test/runtime-signals.test.mjs` → đỏ vì assertion.
- [ ] **Step 3:** Bộ lọc `rows` của `extractSignals` bỏ `isCompactSummary === true`, như `gate-stop.mjs`.
- [ ] **Step 4:** Chạy lại → 0 fail. Commit.

### Task 2: Dạng lỗi phải thử ở review cuối
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 8'
**Phủ AC:** AC2.2
**Files:**
- Modify: `core/skills/plan-execution/references/prompts/final-review.md`
- Modify: `workflows/bugfix/WORKFLOW.md`
- Test: `test/content/77-cluster-fixes.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: mục "Dạng lỗi phải thử" của `final-review.md`.

- [ ] **Step 1:** Pin `AC2.2`: mục nêu đầu vào biên của logic mới, lệnh phá huỷ do hướng dẫn mới đặt ra, `deleted=1`, thời điểm lấy mốc thời gian so với lời gọi ra ngoài, AC vi phạm không hạ xuống minor; Bước 8 của `workflow-bugfix` trỏ tới.
- [ ] **Step 2:** `node test/validate.mjs --only cluster-fixes` → đỏ.
- [ ] **Step 3:** Thêm mục vào khối prompt; Bước 8 thêm một câu trỏ.
- [ ] **Step 4:** Chạy lại, thêm `--only bugfix`, `--only reference-toc` → xanh. Commit.

### Task 3: Cột Repo
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 15'
**Phủ AC:** AC2.3
**Files:**
- Modify: `core/skills/artifact-templates/scripts/check-request.mjs`
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md`
- Modify: `plugins/engineering/skills/engineering-spec-writing/references/spec-structure.md`
- Test: `test/content/77-cluster-fixes.pin.mjs`

**Interfaces:**
- Consumes: `parsePartTable(designText)`
- Produces: không có

- [ ] **Step 1:** Ca test `AC2.3`: Bảng part không cột Repo, plan part có các `Modify:` đều không tồn tại → cảnh báo W9 nhắc điền cột Repo; một file `Modify:` tồn tại → không nhắc.
- [ ] **Step 2:** `node test/validate.mjs --only cluster-fixes` → đỏ.
- [ ] **Step 3:** Thêm gợi ý vào W9 (không thêm mã mới); hai file quy tắc ghi "part ở repo khác bắt buộc cột Repo".
- [ ] **Step 4:** Chạy lại, thêm `--only artifact-templates`, `--only part-repo` → xanh. Commit.

### Task 4: Biến thể bugfix của tự rà soát
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 6'
**Phủ AC:** AC2.4
**Files:**
- Modify: `core/skills/plan-execution/references/self-review.md`
- Modify: `workflows/bugfix/references/commit.md`
- Test: `test/content/77-cluster-fixes.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Pin `AC2.4`: mục "Biến thể bugfix" nêu bước 1 lấy diff cây làm việc gồm file chưa theo dõi (`git ls-files --others --exclude-standard`) và bước 2 không commit trước khi người dùng duyệt.
- [ ] **Step 2:** `node test/validate.mjs --only cluster-fixes` → đỏ.
- [ ] **Step 3:** Thêm hai gạch đầu dòng.
- [ ] **Step 4:** Chạy lại → xanh. Commit.

### Task 5: Ai sửa finding của task TOOLING
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 6'
**Phủ AC:** AC2.5
**Files:**
- Modify: `core/skills/plan-execution/SKILL.md`
- Test: `test/content/77-cluster-fixes.pin.mjs`

**Interfaces:**
- Consumes: hàng `TOOLING` của `kinds.md`
- Produces: không có

- [ ] **Step 1:** Pin `AC2.5`: hàng "Sửa finding" ghi task `TOOLING` do session chính sửa.
- [ ] **Step 2:** `node test/validate.mjs --only cluster-fixes` → đỏ.
- [ ] **Step 3:** Sửa hàng bảng, bù chữ trong cùng file.
- [ ] **Step 4:** Chạy lại, `npm run build`, `node scripts/skill-size.mjs` → xanh, `plan-execution` ≤ 12000. Commit.

### Task 6: Cụm giữ tên workflow
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 10'
**Phủ AC:** AC2.6
**Files:**
- Modify: `.claude/skills/aip-evolve/scripts/cluster.mjs`
- Modify: `plugins/_versions.lock.json`
- Test: `test/aip-evolve.test.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Test `AC2.6`: `cause.id` `workflow-bugfix`, `workflow-feature` giữ tên; `workflow-xyz` thành `ngoai-aip`.
- [ ] **Step 2:** `node test/aip-evolve.test.mjs` → đỏ.
- [ ] **Step 3:** `knownCauseIds` thêm `workflow-<tên>` cho mỗi `workflows/<tên>/WORKFLOW.md`.
- [ ] **Step 4:** Chạy lại → 0 fail; `npm run build`; `node cli/lib/versions.mjs --lock`; `node test/validate.mjs --only versions` → xanh.
- [ ] **Step 5:** Commit. Hỏi người dùng đường dẫn project để ghi lại `clusters.md`; không có thì ghi vào `remaining_risks`.
