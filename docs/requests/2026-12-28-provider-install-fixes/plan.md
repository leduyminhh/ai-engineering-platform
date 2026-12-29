# Sửa lỗi cài đặt theo provider và nhận diện model Anthropic Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Bản cài Antigravity và Cursor đủ skill và principles; chi phí model Anthropic ghi bằng id Bedrock hoặc gateway được tính đúng cột.
**Architecture:** Adapter phát thêm bản core riêng; trình cài nhận skill dạng file và chỉ đặt bản core khi không có plugin nào khác; `isAnthropicModel` dùng một biểu thức.
**Tech Stack:** Node.js 20+, ESM thuần, không runtime dependency.
**Spec:** design.md
**Kiểm thử:** TDD
**Kiểm thử BE:** TDD
**Requirement:** requirement.md

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `cli/lib/install.mjs` | Đặt file từ `build/` vào đích theo layout provider | Task 1, Task 2, Task 4 |
| `adapters/antigravity/adapter.mjs` | Chiếu nội dung sang Antigravity, gồm bundle core | Task 2 |
| `adapters/cursor/adapter.mjs` | Chiếu nội dung sang Cursor, gồm rule core | Task 2 |
| `core/.manifest.json` | Version của plugin core | Task 2 |
| `plugins/_versions.lock.json` | Khoá version theo hash build (sinh bằng `versions.mjs --lock`) | Task 2 |
| `cli/lib/transcript-usage.mjs` | Tính usage và tiền theo model | Task 3 |
| `test/install.test.mjs` | Test vòng đời cài đặt | Task 1, Task 2 |
| `test/contract/20-build.contract.mjs` | Contract của bản build | Task 2 |
| `test/transcript-usage.test.mjs` | Test usage | Task 3 |

## Global Constraints

- Không sửa nội dung trong `core/`, `plugins/`, `workflows/` (ngoại trừ `core/.manifest.json` để bump version); không sửa `test/routing/` và `docs/requests/2026-12-25-aip-upgrade-roadmap/`.
- `cli/lib/paths.mjs` giữ nguyên `PROVIDERS`.
- Không thêm runtime dependency, không thêm build step.
- Test cài đặt dùng thư mục tạm và dọn bằng Node `rmSync`; không `rm -rf`.
- File nguồn UTF-8 không BOM, LF. Comment tiếng Việt có dấu, chỉ ghi lý do.
- Commit qua `core:git-workflow`: header tiếng Anh, body tiếng Việt, `git commit -F`, không `Co-Authored-By`. Không push, không merge.

## Review Focus

- Cài nhiều plugin Antigravity (`cowork-antigravity/<plugin>/`): skill phẳng có ở từng bundle, không bundle core riêng. Phủ: test nhiều plugin ở Task 1 và Task 2.
- Chọn lẻ skill (`--skill core/aip-status`, `--skill engineering/...`): skill phẳng của core đi theo bộ lọc `core/<name>`. Phủ: ca chỉ chọn skill core ở Task 2.
- Chuyển tập cài (core → thêm plugin → gỡ plugin): không còn file core sót, không mất file. Phủ: test vòng đời ở Task 2.
- Id có chữ `anthropic` nhưng không phải Claude, hoặc ARN `application-inference-profile`: vẫn là model khác. Phủ: ca âm ở Task 3.

### Task 1: Antigravity cài đủ skill dạng file phẳng

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 10'
**Phủ AC:** AC3.1
**Files:**
- Modify: `cli/lib/install.mjs`
- Test: `test/install.test.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Thêm vào khối antigravity của `test/install.test.mjs`: với mọi plugin có `build/antigravity/<id>/`, cài `plugins: <id>` vào thư mục tạm và assert tập tên trong `docs/workflow/` (bỏ đuôi `.md`) bằng tập của `build/antigravity/<id>/docs/workflow/`; thêm một ca cài hai plugin (`cowork-antigravity/<id>/`); gỡ xong thì không còn file trong `docs/workflow/`.
- [ ] **Step 2:** `node test/install.test.mjs` → đỏ, thông báo nêu skill `aip-status` bị thiếu.
- [ ] **Step 3:** Sửa nhánh `agents` của `installOne`: nhận thư mục và file `.md`; tên skill để lọc bằng `shipWorkflow` là tên file bỏ `.md`.
- [ ] **Step 4:** `node test/install.test.mjs` → xanh (exit 0).
- [ ] **Step 5:** Commit `fix(install): place flat antigravity skill files`.

### Task 2: Bản core riêng cho Antigravity và Cursor

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC3.3, AC3.5
**Files:**
- Modify: `adapters/antigravity/adapter.mjs`
- Modify: `adapters/cursor/adapter.mjs`
- Modify: `cli/lib/install.mjs`
- Modify: `core/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/install.test.mjs`
- Test: `test/contract/20-build.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `build/antigravity/core/AGENTS.md`, `build/antigravity/core/docs/workflow/`, `build/cursor/core/.cursor/rules/core-00-principles.mdc`

- [ ] **Step 1:** Thêm test: (a) cursor `plugins: 'core'` → `.cursor/rules/` đúng một file `core-00-principles.mdc` có `alwaysApply: true` và nội dung `core.principles`; cài thêm `frontend` → chỉ còn `frontend-00-principles.mdc`; gỡ `frontend` → rule core có lại. (b) antigravity `plugins: 'core'` → có `AGENTS.md` và mọi skill của core trong `docs/workflow/`; cài thêm `backend` → không có `cowork-antigravity/core/`, không sót skill thiếu. Đổi khẳng định ở `test/contract/20-build.contract.mjs` thành: `build/cursor/core/.cursor/rules/` đúng một file `core-00-principles.mdc`.
- [ ] **Step 2:** `npm run build`, rồi `node test/install.test.mjs` → đỏ ở (a) và (b).
- [ ] **Step 3:** Adapter cursor phát rule core; adapter antigravity phát bundle core; `installOne` chỉ đặt bản core riêng khi không plugin nào khác được cài (cả nhánh `cursor` và `agents`).
- [ ] **Step 4:** Bump `version` ở `core/.manifest.json` một bậc patch; `npm run build`; `node cli/lib/versions.mjs --lock`.
- [ ] **Step 5:** `node test/install.test.mjs` và `node test/validate.mjs` → xanh (exit 0).
- [ ] **Step 6:** Commit `fix(adapters): ship core bundle for cursor and antigravity`.

### Task 3: Nhận diện id model Anthropic ngoài tiền tố claude-

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 8'
**Phủ AC:** AC3.4
**Files:**
- Modify: `cli/lib/transcript-usage.mjs`
- Test: `test/transcript-usage.test.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Thêm một bảng id vào `test/transcript-usage.test.mjs`, dựng `cost-state` qua `buildSessionUsage` + `buildUsageReport`. Ca Anthropic (tiền vào `costAnthropicUsd`, không nằm trong `otherModels`): các ví dụ ở bảng "Dạng id" của design. Ca âm (tiền vào `costOtherUsd`): `us.amazon.nova-pro-v1:0`, `arn:aws:bedrock:us-east-1:1:application-inference-profile/abc123`, `vendor/claude-like`.
- [ ] **Step 2:** `node test/transcript-usage.test.mjs` → đỏ ở các id Bedrock.
- [ ] **Step 3:** Sửa `isAnthropicModel` theo bảng.
- [ ] **Step 4:** `node test/transcript-usage.test.mjs` → xanh (exit 0).
- [ ] **Step 5:** Commit `fix(usage): count Bedrock and gateway Claude ids as Anthropic`.

### Task 4: Gỡ bản cài không làm mất dữ liệu người dùng

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 15'
**Phủ AC:** AC3.6, AC3.7, AC3.8
**Files:**
- Modify: `cli/lib/install.mjs`
- Test: `test/install.test.mjs`
- Test: `test/transcript-usage.test.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Thêm test vào `test/install.test.mjs`. (a) Cài `antigravity` core vào thư mục tạm; thay `AGENTS.md` bằng file thường và chuyển mục đó từ `links[]` sang `files[]` trong manifest (mô phỏng bản cài copy); nối một khối có marker baseline và một dòng riêng; cài lại rồi gỡ: byte không đổi. Ca đối chứng: `AGENTS.md` dạng file không có marker thì bị gỡ. (b) Thêm `../<tên>` vào `files[]` (file) và `links[]` (link) của manifest; gỡ: đích ngoài gốc còn, mục trong gốc đã gỡ.
- [ ] **Step 2:** `node test/install.test.mjs` → đỏ ở (a) và (b).
- [ ] **Step 3:** Sửa `uninstallEntries`: bỏ qua và cảnh báo với đường dẫn ngoài gốc và với `AGENTS.md` có marker baseline (dùng `baselineStatus` của `managed-block.mjs`).
- [ ] **Step 4:** `node test/install.test.mjs` → xanh (exit 0).
- [ ] **Step 5:** Commit `fix(install): keep user data when removing an install`.
- [ ] **Step 6:** Việc gọn từ review cuối, commit riêng `fix(install): align comment and usage negative cases`: bỏ hoặc sửa comment nhánh `cursor` của `installOne` (ghi "ship khi plugin có ≥1 skill hiệu lực", nay dùng `bundleActive`); thêm `us.anthropic.titan-x` và `anthropic/other-model` vào ca âm của `test/transcript-usage.test.mjs`.

Sau task cuối: review toàn nhánh, spec sống (`install-lifecycle`, `projection`, `cli-wizard`), `npm test`, G3 (theo `finish.md` của `plan-execution`).
