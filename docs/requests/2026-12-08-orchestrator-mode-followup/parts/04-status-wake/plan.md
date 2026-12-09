# Part 04 — status-wake: Implementation Plan

**Goal:** Phiên gốc phân biệt phiên part "đang chờ" với "im lặng", có dòng tổng trạng thái khi tỉnh dậy, và `aip status` hiển thị từng repo.
**Architecture:** `dispatch.mjs status` đọc ledger và `git log` của từng repo, so với ngưỡng stale (mặc định 30 phút, cùng giá trị mặc định của khoá `statusStaleMinutes` ở `cli/lib/status.mjs`); `cli/lib/status.mjs` gom ledger của các repo con khi thư mục chạy không có ledger riêng.
**Tech Stack:** Node.js ESM, built-in only.
**Spec:** ../../design.md
**Requirement:** không có

Part này chạy sau part 03 (cùng sửa `dispatch.mjs` và `orchestrator.md`), trong nhóm B song song với part 05 (hai part ghi tập file rời nhau).

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/plan-execution/scripts/dispatch.mjs` | Lệnh `status` | Task 7 |
| `test/content/orchestrator-status.pin.mjs` | Test `dispatch.mjs status` | Task 7 |
| `cli/lib/status.mjs` | `aip status` đọc nhiều repo | Task 8 |
| `test/status.test.mjs` | Ca nhiều repo | Task 8 |
| `core/skills/plan-execution/references/orchestrator.md` | Idle và im lặng, dòng tổng, `Paused until` | Task 9 |
| `core/skills/aip-status/SKILL.md` | Nêu chế độ nhiều repo | Task 9 |
| `test/content/orchestrator-status-docs.pin.mjs` | Pin chữ của giao thức | Task 9 |

## Global Constraints

- `dispatch.mjs status` chỉ đọc file và chạy `git -C <repo> log`, in JSON `{ok, parts, line}`; không ghi file; ngưỡng stale nhận qua `--stale-minutes <số>`, mặc định 30.
- Trạng thái của một part thuộc tập đóng `merged`, `bỏ`, `chưa làm`, `đang làm`, `im lặng`; chỉ `im lặng` mang `report_user: true`.
- `cli/lib/status.mjs` chỉ đọc; chế độ nhiều repo chỉ bật khi thư mục chạy không có ledger riêng (`pickRequest` rỗng) và có thư mục con là repo git có `.aip/runs`.
- Lịch đánh thức chỉ là hỗ trợ: tài liệu không coi nó là cơ chế bảo đảm; trạng thái dừng nằm trong ledger root.
- Không sửa `docs/specs/`, `.manifest.json`, `plugins/_versions.lock.json`.

## Review Focus

- Part có ledger hoặc commit đổi trong ngưỡng không bao giờ mang `report_user: true` (Task 7, ca ranh giới đúng ngưỡng và quá ngưỡng trong `orchestrator-status.pin.mjs`).
- `status` không ghi file: pin đọc cây thư mục trước và sau (Task 7).
- Thư mục chạy có ledger riêng thì `aip status` hành xử y như cũ, không quét repo con (Task 8, ca hồi quy trong `test/status.test.mjs`).
- Ledger có dòng `Paused until` không làm `ledger.mjs` hoặc `buildStatus` lỗi (Task 9, step kiểm ledger).

### Task 7: dispatch.mjs status

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC4.1, AC4.2
**Files:**
- Modify: `core/skills/plan-execution/scripts/dispatch.mjs`
- Test: `test/content/orchestrator-status.pin.mjs`

**Interfaces:**
- Consumes: `readPartTable(dir)` trả `repo` và `runner` (part 03, Task 5); ledger `.aip/runs/<request>/<part>/progress.md`
- Produces: `dispatch.mjs status <dir> [--stale-minutes <số>]` in `{ok, parts: [{part, repo, state, task, last_activity, waiting_on, report_user}], line}`; `line` là một dòng tổng, ví dụ `01-session-open đang làm Task 2 (4 phút trước); 03-multi-repo chờ 01-session-open`

- [ ] **Step 1 (đỏ):** Viết `orchestrator-status.pin.mjs`: fixture hai part với ledger và một repo tạm; ca `đang làm` có ledger mới hơn ngưỡng → `state: "đang làm"`, `report_user: false`; ca ledger và commit cũ hơn ngưỡng → `state: "im lặng"`, `report_user: true`; ca part `chưa làm` có Phụ thuộc chưa merged → `waiting_on` liệt kê đúng; ca `line` có đủ từng part; ca cây thư mục không đổi sau khi chạy. Chạy `node test/validate.mjs --only orchestrator-status`, thấy đỏ.
- [ ] **Step 2:** Thêm `statusCmd` vào `dispatch.mjs`: tính `last_activity` là lớn hơn của mtime ledger part và `git -C <repo> log -1 --format=%ct`; task đang làm là `Task <n>: start` gần nhất chưa có `Task <n>: complete`.
- [ ] **Step 3:** Nối lệnh `status` và cờ `--stale-minutes` vào `main`, cập nhật `USAGE`.
- [ ] **Step 4 (xanh):** Chạy `node test/validate.mjs --only orchestrator-status` và `node test/validate.mjs --only orchestrator-dispatch`; xanh, ghi kết quả.
- [ ] **Step 5:** Commit test đỏ riêng trước, rồi commit code, theo skill `core:git-workflow`.

### Task 8: aip status đọc nhiều repo

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC7.1
**Files:**
- Modify: `cli/lib/status.mjs`
- Test: `test/status.test.mjs`

**Interfaces:**
- Consumes: `pickRequest(runsRoot)`, `buildStatus({ docsRoot, runsRoot, request, … })`, `renderText`, `renderHtml` có sẵn trong `status.mjs`
- Produces: `runStatus` ở thư mục không có ledger riêng nhưng có repo con có `.aip/runs` trả mô hình có mảng `repos` (mỗi phần tử `{repo, model}`) và hai bộ render in từng repo một mục; thư mục có ledger riêng giữ nguyên đầu ra cũ

- [ ] **Step 1 (đỏ):** Thêm vào `test/status.test.mjs` ca, tên ca bắt đầu bằng `AC7.1:`: thư mục cha chứa hai repo con (mỗi repo một ledger dở) → đầu ra text và HTML nêu tên cả hai repo và không trống; ca hồi quy: thư mục có ledger riêng → đầu ra không đổi. Chạy `node test/status.test.mjs`, thấy ca nhiều repo đỏ.
- [ ] **Step 2:** Thêm hàm gom repo con (một cấp, bỏ thư mục không có `.git` hoặc không có `.aip/runs`) và nhánh `repos` trong `runStatus`.
- [ ] **Step 3:** Sửa `renderText` và `renderHtml` in một mục cho mỗi repo khi mô hình có `repos`.
- [ ] **Step 4 (xanh):** Chạy `node test/status.test.mjs`; xanh, ghi kết quả.
- [ ] **Step 5:** Commit test đỏ riêng trước, rồi commit code, theo skill `core:git-workflow`.

### Task 9: giao thức trạng thái và đánh thức

**Kind:** DOCS
**TDD:** không — task tài liệu, kiểm bằng pin chữ
**Ước lượng:** 20'
**Phủ AC:** AC4.1, AC4.2, AC7.1
**Files:**
- Modify: `core/skills/plan-execution/references/orchestrator.md`
- Modify: `core/skills/aip-status/SKILL.md`
- Test: `test/content/orchestrator-status-docs.pin.mjs`

**Interfaces:**
- Consumes: `dispatch.mjs status` với `report_user` và `line` (Task 7); `aip status` nhiều repo (Task 8)
- Produces: mục "Trạng thái và đánh thức" trong `orchestrator.md`: tỉnh dậy thì in `line` từ `dispatch.mjs status` trước bước kế; chỉ báo người dùng khi `report_user` là `true`; tạm dừng thì ghi `Paused until <giờ>` vào ledger root; lịch đánh thức chỉ hỗ trợ; đoạn ở `aip-status/SKILL.md` nêu `aip status` chạy được ở thư mục chứa nhiều repo

- [ ] **Step 1 (đỏ):** Viết `orchestrator-status-docs.pin.mjs` ghim các cụm: `report_user`, `dispatch.mjs status`, `Paused until`, "im lặng", và câu nhiều repo ở `aip-status/SKILL.md`. Chạy `node test/validate.mjs --only orchestrator-status-docs`, thấy đỏ.
- [ ] **Step 2 (kiểm ledger):** Tìm trong `core/skills/plan-execution/scripts/ledger.mjs` và `cli/lib/status.mjs` cách xử lý dòng ledger không có tiền tố đã biết. Dòng `Paused until` được bỏ qua êm thì giữ nguyên định dạng; nếu một trong hai script báo lỗi, dừng `blocked` kèm câu hỏi chọn định dạng thay thế.
- [ ] **Step 3:** Viết mục "Trạng thái và đánh thức" trong `orchestrator.md` và đoạn nhiều repo trong `aip-status/SKILL.md`.
- [ ] **Step 4 (đối chiếu khẳng định với code):** Liệt kê khẳng định kiểm được (khoá `report_user`, `line`, giá trị `im lặng`, cờ `--stale-minutes`, ngưỡng mặc định 30), đối chiếu với `dispatch.mjs` và `cli/lib/status.mjs`, ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task; dòng `lệch` thì sửa docs.
- [ ] **Step 5 (xanh):** Chạy `node test/validate.mjs --only orchestrator`; xanh.
- [ ] **Step 6:** Commit theo skill `core:git-workflow`.
