# Part 03 — multi-repo: Implementation Plan

**Goal:** Bảng part có cột `Repo` và `Chạy`; `check-partition` và `dispatch.mjs` tính theo repo; tài liệu request nằm ở checkout phiên gốc; part không có commit ghi `verified`.
**Architecture:** Đọc bảng theo tên cột (không theo vị trí) ở cả hai script; `Repo` là đường dẫn repo tính từ gốc repo chứa `design.md`, mặc định `.`; bảng cũ bốn cột chạy y như cũ.
**Tech Stack:** Node.js ESM, built-in only; fixture hai repo bằng `git init` ở thư mục tạm.
**Spec:** ../../design.md
**Requirement:** không có

Part này chạy sau part 01 (cùng sửa `dispatch.mjs` và `orchestrator.md`). Part 04 và 05 chạy sau part này.

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/artifact-templates/scripts/check-partition.mjs` | Đọc cột `Repo`; chỉ so file của part cùng repo | Task 4 |
| `test/content/orchestrator-multirepo.pin.mjs` | Fixture hai repo cho `check-partition` | Task 4 |
| `core/skills/plan-execution/scripts/dispatch.mjs` | Đọc `Repo`/`Chạy` theo tên cột; `plan`, `next`, `brief`, `consume` theo repo; kết quả `verified` | Task 5 |
| `test/content/orchestrator-multirepo-dispatch.pin.mjs` | Fixture hai repo cho `dispatch.mjs` | Task 5 |
| `core/skills/plan-execution/references/orchestrator.md` | Merge `--no-ff` theo repo, `verified`, tài liệu ở checkout phiên gốc | Task 6 |
| `core/skills/git-worktree/references/parallel-agents.md` | Tài liệu request ở checkout phiên gốc, part chỉ đọc | Task 6 |
| `core/skills/artifact-templates/references/design.template.md` | Bảng part có cột `Repo`, `Chạy` tuỳ chọn | Task 6 |
| `test/content/orchestrator-multirepo-docs.pin.mjs` | Pin chữ của giao thức đa repo | Task 6 |

## Global Constraints

- Cột `Repo` và `Chạy` là tuỳ chọn: thiếu cột `Repo` thì mặc định `.`, thiếu cột `Chạy` thì `runner` là `null` (cách chạy vẫn hỏi ở thẻ "Cách thực thi" như trước); bảng bốn cột cho kết quả y hệt trước khi sửa.
- Giá trị `Chạy` thuộc tập đóng `session`, `subagent`, `inline`; giá trị khác là lỗi dùng (mã thoát 2 ở `dispatch.mjs`).
- `dispatch.mjs` vẫn chỉ đọc file và in JSON; mọi lệnh git chạy bằng `git -C <repo>`, không `cd`.
- `check-partition.mjs` vẫn chỉ cảnh báo (exit 0); P1, P2, P4, P5 chỉ so part cùng nhóm Song song và cùng `Repo`.
- Không sửa `docs/specs/`, `.manifest.json`, `plugins/_versions.lock.json`.

## Review Focus

- Hai part cùng nhóm, cùng đường dẫn file nhưng khác `Repo` không bị P1 (Task 4, ca âm trong `orchestrator-multirepo.pin.mjs`); cùng `Repo` thì vẫn bị P1 (ca dương cùng file).
- Bảng bốn cột cho `plan`, `next`, `consume` kết quả không đổi so với trước part này (Task 5, ca hồi quy trong `orchestrator-multirepo-dispatch.pin.mjs`).
- `consume` với part không có commit: `next` là `verify`, kết quả mang `verified` bằng `HEAD` của repo đó và không có `merge` (Task 5).
- Hash trong kết quả là hash của đúng repo khai ở cột `Repo`, không phải repo của `design.md` (Task 5, fixture hai repo).

### Task 4: check-partition đọc cột Repo

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC3.1
**Files:**
- Modify: `core/skills/artifact-templates/scripts/check-partition.mjs`
- Test: `test/content/orchestrator-multirepo.pin.mjs`

**Interfaces:**
- Consumes: `parsePartition(planText)` và `checkPartition({ design, plan, parts })` có sẵn trong `check-partition.mjs`; `24-check-partition.pin.mjs` giữ nguyên hành vi bảng bốn cột
- Produces: `parsePartition` đọc bảng theo tên cột và trả thêm `repo` (chuỗi, mặc định `.`) cho mỗi dòng; P1, P2, P4, P5 chỉ so các dòng cùng `repo`

- [ ] **Step 1 (đỏ):** Viết `orchestrator-multirepo.pin.mjs`: bảng có cột `Repo`, hai part cùng nhóm A ghi cùng đường dẫn file ở hai repo khác nhau → không có P1; cùng `Repo` → có P1. Chạy `node test/validate.mjs --only orchestrator-multirepo`, thấy đỏ.
- [ ] **Step 2:** Sửa `parsePartition` đọc tiêu đề cột; thêm `repo` vào dòng trả về; nhóm các phép so của P1, P2, P4, P5 theo `repo`.
- [ ] **Step 3 (xanh):** Chạy `node test/validate.mjs --only orchestrator-multirepo` và `node test/validate.mjs --only 24-check-partition`; cả hai xanh.
- [ ] **Step 4:** Commit test đỏ riêng trước, rồi commit code, theo skill `core:git-workflow`.

### Task 5: dispatch.mjs theo repo và kết quả verified

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC3.1, AC3.2, AC5.1, AC5.2
**Files:**
- Modify: `core/skills/plan-execution/scripts/dispatch.mjs`
- Test: `test/content/orchestrator-multirepo-dispatch.pin.mjs`

**Interfaces:**
- Consumes: `parsePartition` đọc theo tên cột (Task 4); `readPartTable(dir)` hiện đọc theo vị trí cột
- Produces: `readPartTable` trả thêm `repo` và `runner` cho mỗi part; `dispatch.mjs plan` và `next` mang `repo` của part; `dispatch.mjs brief` ghi đường dẫn ledger theo gốc repo của part và đường dẫn tài liệu theo checkout phiên gốc kèm dòng "chỉ đọc"; `dispatch.mjs consume` chạy `git -C <repo>`, trả `hash` của repo đó, và khi `HEAD` bằng `--base` trả `next: "verify"` kèm `verified`

- [ ] **Step 1 (đỏ):** Viết `orchestrator-multirepo-dispatch.pin.mjs`: fixture hai repo tạm (`git init` mỗi repo); ca bảng bốn cột (kết quả như cũ); ca `plan` có `repo` từng part; ca `consume` ở repo thứ hai trả `hash` của repo thứ hai; ca `consume` khi không có commit trả `next: "verify"` và `verified`; ca `Chạy` ngoài tập đóng thoát 2. Chạy `node test/validate.mjs --only orchestrator-multirepo-dispatch`, thấy đỏ.
- [ ] **Step 2:** Sửa `readPartTable` đọc theo tên cột, thêm `repo` và `runner` kèm mặc định đã khai ở Global Constraints; từ chối `Chạy` ngoài tập đóng bằng `UsageError`.
- [ ] **Step 3:** Truyền `repo` qua `planCmd`, `nextCmd`; `briefCmd` ghi ledger theo gốc repo của part và đường dẫn tài liệu tuyệt đối tới checkout phiên gốc, thêm dòng "chỉ đọc design.md và plan.md".
- [ ] **Step 4:** Sửa `consumeCmd`: `git -C <repo>`; thêm `hash` (`rev-parse HEAD` của repo); khi `HEAD` bằng `--base` thì `next` là `verify` và kết quả mang `verified`.
- [ ] **Step 5 (xanh):** Chạy `node test/validate.mjs --only orchestrator-multirepo-dispatch`, `node test/validate.mjs --only orchestrator-dispatch` và `node test/validate.mjs --only orchestrator-session`; cả ba xanh, ghi kết quả.
- [ ] **Step 6:** Commit test đỏ riêng trước, rồi commit code, theo skill `core:git-workflow`.

### Task 6: giao thức đa repo và vị trí tài liệu

**Kind:** DOCS
**TDD:** không — task tài liệu, kiểm bằng pin chữ
**Ước lượng:** 20'
**Phủ AC:** AC3.2, AC5.1, AC5.2
**Files:**
- Modify: `core/skills/plan-execution/references/orchestrator.md`
- Modify: `core/skills/git-worktree/references/parallel-agents.md`
- Modify: `core/skills/artifact-templates/references/design.template.md`
- Modify: `test/content/25-parallel-agents-docs.pin.mjs` (chỉ khi chữ ghim bị lệch)
- Test: `test/content/orchestrator-multirepo-docs.pin.mjs`

**Interfaces:**
- Consumes: `dispatch.mjs` trả `repo`, `hash`, `verified`, `next: "verify"` (Task 5); cột `Repo`, `Chạy` của Bảng part (Task 4)
- Produces: mục "Đa repo" trong `orchestrator.md` (nhánh tích hợp và `merge --no-ff` theo từng repo; ghi `Part <nn>: merged <hash>` với hash của repo đó; part không commit ghi `verified <hash>` thay vì `merged`); câu trong `parallel-agents.md` đặt tài liệu request ở checkout phiên gốc và part chỉ đọc; template Bảng part nêu hai cột tuỳ chọn

- [ ] **Step 1 (đỏ):** Viết `orchestrator-multirepo-docs.pin.mjs` ghim các cụm: `Repo`, `Chạy`, `verified`, `merge --no-ff` theo repo, "checkout của phiên gốc" ở `parallel-agents.md`. Chạy `node test/validate.mjs --only orchestrator-multirepo-docs`, thấy đỏ.
- [ ] **Step 2:** Viết mục "Đa repo" và quy tắc `verified` trong `orchestrator.md`.
- [ ] **Step 3:** Sửa `parallel-agents.md`: tài liệu request ở checkout phiên gốc, không nằm trong worktree của một part.
- [ ] **Step 4:** Sửa `design.template.md`: ví dụ Bảng part có hai cột tuỳ chọn `Repo`, `Chạy` kèm giải thích một dòng.
- [ ] **Step 5 (đối chiếu khẳng định với code):** Liệt kê khẳng định kiểm được (tên khoá `repo`, `hash`, `verified`, tên giá trị `session`/`subagent`/`inline`, tên lệnh `next`), đối chiếu với `dispatch.mjs` và `check-partition.mjs`, ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task; dòng `lệch` thì sửa docs.
- [ ] **Step 6 (xanh):** Chạy `node test/validate.mjs --only orchestrator` và `node test/validate.mjs --only 25-parallel-agents-docs`; xanh. Pin `25-parallel-agents-docs.pin.mjs` đỏ vì chữ đổi thì sửa chỗ ghim lệch, không xoá ca.
- [ ] **Step 7:** Commit theo skill `core:git-workflow`.
