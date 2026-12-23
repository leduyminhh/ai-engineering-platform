# Nhánh trước lần sửa đầu Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Không còn commit lên nhánh protected ngoài hai commit G3 đã duyệt mà không được hỏi.
**Architecture:** Bước chuẩn bị tạo `feature/<slug>`; `guard-bash` hỏi khi commit trên nhánh protected ở mode `guarded`.
**Tech Stack:** Node.js 20, ESM thuần, không dependency.
**Spec:** ../../design.md
**Kiểm thử BE:** TDD

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `plan-execution/references/startup-details.md`, `inline.md` | Tạo nhánh khi chuẩn bị | 1 |
| `core/hooks/scripts/guard-bash.mjs`, `docs/aip-gate.md` | Hỏi khi commit | 2 |
| `test/content/80-protected-branch.pin.mjs` | Test của part (mới) | 1, 2 |

## Global Constraints

- Nhánh protected: `main`, `master`, `dev`, `develop`.
- Hook chỉ hỏi ở `guarded`; `confined`, `open` và nhánh khác không đổi.
- Không hỏi khi có `MERGE_HEAD`, hoặc file staged khác rỗng, tất cả nằm trong `docs/requests/`, và lệnh không có `-a` hay pathspec.
- Chữ popup chỉ nói đang làm gì và đụng nhánh nào.
- Gọi git trong hook dùng đúng cách an toàn sẵn có (không chạy được cấu hình của repo bare nhúng).
- `plan-execution/SKILL.md` không dài thêm. Version đã bump ở part 01: chỉ `npm run build` và `node cli/lib/versions.mjs --lock`.
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF. Commit qua `core:git-workflow`, không `Co-Authored-By`; một lệnh Bash mỗi call.

## Review Focus

- `git add x && git commit` trong một lệnh: file staged lúc hook chạy chưa phản ánh lệnh, phải hỏi; ca ở task 2.
- Không file nào staged (vd `--amend`, `--allow-empty`): phải hỏi; ca ở task 2.
- `git -C <repo khác> commit` xét nhánh của repo đó: ca ở task 2.
- Lỗi đọc git trong hook: không ném ra ngoài `decide`; ca ở task 2.
- `git switch master && git commit` trong một lệnh: hook đọc nhánh trước khi switch. Không phủ; ghi vào `remaining_risks`, đọc diff để xác nhận.

### Task 1: Tạo nhánh khi chuẩn bị
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 8'
**Phủ AC:** AC5.1
**Files:**
- Modify: `core/skills/plan-execution/references/startup-details.md`
- Modify: `core/skills/plan-execution/references/inline.md`
- Test: `test/content/80-protected-branch.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Pin `AC5.1`: cả hai file nêu đang ở nhánh protected thì `git switch -c feature/<slug>` (đã có thì `git switch`), trước lần sửa đầu, không hỏi, git từ chối thì dừng.
- [ ] **Step 2:** `node test/validate.mjs --only protected-branch` → đỏ.
- [ ] **Step 3:** Thêm bước vào hai file.
- [ ] **Step 4:** Chạy lại, thêm `--only reference-toc` → xanh. Commit.

### Task 2: Hook hỏi khi commit trên nhánh protected
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC5.2
**Files:**
- Modify: `core/hooks/scripts/guard-bash.mjs`
- Modify: `docs/aip-gate.md`
- Modify: `plugins/_versions.lock.json`
- Test: `test/content/80-protected-branch.pin.mjs`
- Test: `test/contract/90-hooks.contract.mjs`
- Test: `test/contract/99-git-workflow-gate.contract.mjs`

**Interfaces:**
- Consumes: `currentBranch(dir)` và `withDirs` sẵn có
- Produces: tham số `commitState(dir)` của `decide`, trả `{ merging, staged }`.

- [ ] **Step 1:** Ca test `AC5.2` qua `decide()` tiêm `currentBranch`, `commitState`: ma trận nhánh × mode × `MERGE_HEAD` × nơi file staged × `-a`/pathspec, cộng bốn ca Review Focus. Ca cũ nào commit trên nhánh protected thì cập nhật kỳ vọng, không xoá.
- [ ] **Step 2:** `node test/validate.mjs --only protected-branch` → đỏ.
- [ ] **Step 3:** Hiện thực sau vòng kiểm push; `docs/aip-gate.md` thêm một dòng mô tả.
- [ ] **Step 4:** Chạy lại, thêm `--only hooks`, `--only permission-modes`, `--only git-workflow-gate`, `--only hook-bare-repo` → xanh.
- [ ] **Step 5:** `npm run build`, `node cli/lib/versions.mjs --lock`. Commit test đỏ rồi commit code.
