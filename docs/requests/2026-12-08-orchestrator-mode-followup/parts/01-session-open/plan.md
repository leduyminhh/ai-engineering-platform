# Part 01 — session-open: Implementation Plan

**Goal:** Phiên gốc mở mọi phiên part độc lập trong cùng lượt người dùng gõ, kích hoạt part phụ thuộc bằng `SendMessage`, và ghi `Blocked:` khi `start_session` bị từ chối.
**Architecture:** `dispatch.mjs` thêm hai tập `open_now`/`park_until` vào `plan` và lệnh `brief --session` in tham số phiên; giao thức ở `orchestrator.md`, `task-loop.md`, `ask-user.md` và ADR-0006 đổi theo tiền đề đã quan sát.
**Tech Stack:** Node.js ESM, built-in only.
**Spec:** ../../design.md
**Requirement:** không có

Part này chạy trong nhóm A, song song với part 02 (hai part ghi tập file rời nhau). Phần sau của request chạy sau part này.

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/plan-execution/scripts/dispatch.mjs` | `plan` trả `open_now`, `park_until`; `brief --session` | Task 1 |
| `test/content/orchestrator-session.pin.mjs` | Test hai tập và JSON phiên | Task 1 |
| `core/skills/plan-execution/references/orchestrator.md` | Mở sẵn phiên độc lập, `SendMessage`, `Blocked:`, trust, `get_session`, kiểm `permissions` | Task 2 |
| `core/skills/plan-execution/references/task-loop.md` | Sửa tiền đề ở "Chế độ part" bước 3 | Task 2 |
| `core/skills/plan-execution/references/ask-user.md` | Thẻ cách chạy liệt kê thư mục cần trust | Task 2 |
| `docs/decisions/0006-root-session-opens-part-sessions.md` | Sửa mục Bối cảnh | Task 2 |
| `test/content/orchestrator-session-docs.pin.mjs` | Pin chữ của giao thức | Task 2 |

## Global Constraints

- `dispatch.mjs` chỉ in JSON, không ghi file; mã thoát 0 khi `ok`, 1 khi không đạt, 2 khi sai đối số.
- Tham số phiên của `brief --session` gồm đúng ba khoá `model`, `cwd`, `name` (cộng `prompt` là brief); `model` là `sonnet` theo bảng "Model and session routing" của `AGENTS.md`.
- Part phụ thuộc không bao giờ gọi `start_session` từ lượt sự kiện; chỉ `SendMessage` tới phiên đã mở.
- ADR-0006 đã `Accepted`: chỉ sửa mục Bối cảnh cho đúng tiền đề và ghi ngày sửa ở dòng `Ngày`; không đổi Quyết định hay Trạng thái.
- Không sửa `docs/specs/`, `.manifest.json`, `plugins/_versions.lock.json`.

## Review Focus

- `open_now` chỉ gồm part chưa làm và không có Phụ thuộc; `park_until` ánh xạ part sang danh sách Phụ thuộc chưa `merged` (Task 1, pin `orchestrator-session.pin.mjs`).
- `brief --session` không ghi file và không thêm khoá ngoài ba khoá đã khai (Task 1).
- Giao thức nêu cả hai nhánh: `start_session` được phép (cùng lượt người dùng) và bị từ chối (ghi `Blocked:`, không nhắn lặp) (Task 2, pin `orchestrator-session-docs.pin.mjs`).

### Task 1: dispatch.mjs — open_now, park_until và brief --session

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC6.2
**Files:**
- Modify: `core/skills/plan-execution/scripts/dispatch.mjs`
- Test: `test/content/orchestrator-session.pin.mjs`

**Interfaces:**
- Consumes: `readPartTable(dir)` và `topo(parts)` có sẵn trong `dispatch.mjs`; mục "Vòng giao và thu" của `orchestrator.md`
- Produces: `dispatch.mjs plan <dir>` thêm khoá `open_now` (mảng tên part) và `park_until` (đối tượng `{<part>: [<phụ thuộc chưa merged>]}`); `dispatch.mjs brief <dir> <part> --session` in `{ok, part, model, cwd, name, prompt}`

- [ ] **Step 1 (đỏ):** Viết `orchestrator-session.pin.mjs`: fixture design hai part độc lập và một part phụ thuộc; assert `plan` có `open_now` đúng hai part độc lập và `park_until` ánh xạ part thứ ba; assert `brief --session` có đủ `model`, `cwd`, `name`; assert cây thư mục fixture không đổi sau khi chạy. Chạy `node test/validate.mjs --only orchestrator-session`, thấy đỏ.
- [ ] **Step 2:** Thêm `open_now` và `park_until` vào `planCmd`; part đã `merged` hoặc `bỏ` không vào hai tập.
- [ ] **Step 3:** Thêm cờ `--session` vào `main` và `briefCmd`: `model` là `sonnet`, `cwd` là gốc repo của `dir` (`git rev-parse --show-toplevel`), `name` là `<slug request>-p<nn>`, `prompt` là brief hiện có.
- [ ] **Step 4 (xanh):** Chạy `node test/validate.mjs --only orchestrator-session` và `node test/validate.mjs --only orchestrator-dispatch`; cả hai xanh, ghi kết quả.
- [ ] **Step 5:** Commit test đỏ riêng trước, rồi commit code, theo skill `core:git-workflow`.

### Task 2: giao thức mở phiên độc lập và tiền đề ADR-0006

**Kind:** DOCS
**TDD:** không — task tài liệu, kiểm bằng pin chữ
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC1.2, AC2.1, AC9.1
**Files:**
- Modify: `core/skills/plan-execution/references/orchestrator.md`
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Modify: `core/skills/plan-execution/references/ask-user.md`
- Modify: `docs/decisions/0006-root-session-opens-part-sessions.md`
- Modify: `test/content/orchestrator-wiring.pin.mjs` (chỉ khi chữ ghim bị lệch)
- Test: `test/content/orchestrator-session-docs.pin.mjs`

**Interfaces:**
- Consumes: `dispatch.mjs plan` (`open_now`, `park_until`) và `dispatch.mjs brief --session` (Task 1)
- Produces: mục "Mở phiên part" trong `orchestrator.md` với các câu: mở mọi phiên trong `open_now` cùng lượt người dùng gõ; part trong `park_until` kích hoạt bằng `SendMessage`; `start_session` bị từ chối thì ghi `Blocked:` vào ledger `root/` và không nhắn lặp; id phiên gốc lấy từ `get_session` với `self`; kiểm khối `permissions` trước khi giao subagent đọc, thiếu thì báo người dùng một lần

- [ ] **Step 1 (đỏ):** Viết `orchestrator-session-docs.pin.mjs` ghim các cụm: `open_now`, `park_until`, `SendMessage`, `Blocked:`, `get_session`, `permissions`, và một câu trong ADR-0006 nêu tiền đề "chỉ gọi được trong lượt người dùng gõ" là điều đã quan sát; cộng ca `AC9.1:` ghim đoạn kiểm `permissions`, ca `AC2.1:` ghim `Blocked:`, cộng ca ghim thẻ "Cách thực thi" ở `ask-user.md` nhắc "thư mục cần trust". Chạy `node test/validate.mjs --only orchestrator-session-docs`, thấy đỏ.
- [ ] **Step 2:** Viết mục "Mở phiên part" trong `orchestrator.md` và mục kiểm `permissions` (một đoạn ngắn, trỏ `docs/aip-gate.md` thay vì chép khối).
- [ ] **Step 3:** Sửa `task-loop.md` "Chế độ part" bước 3: bỏ giả định "gọi được ở mọi lượt", nêu `open_now`/`park_until` và `SendMessage`.
- [ ] **Step 4:** Sửa `ask-user.md` hàng "Cách thực thi": thẻ liệt kê thư mục cần trust trước khi gọi `start_session`.
- [ ] **Step 5:** Sửa mục Bối cảnh của ADR-0006 cho đúng tiền đề đã quan sát và ghi ngày sửa ở dòng `Ngày`.
- [ ] **Step 6 (đối chiếu khẳng định với code):** Liệt kê khẳng định kiểm được (tên khoá `open_now`, `park_until`, `model`, `cwd`, `name`, tên lệnh `--session`), đối chiếu với `dispatch.mjs`, ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task; dòng `lệch` thì sửa docs.
- [ ] **Step 7 (xanh):** Chạy `node test/validate.mjs --only orchestrator` (gồm wiring và session-docs); xanh. Pin `orchestrator-wiring.pin.mjs` đỏ vì chữ đổi thì sửa chỗ ghim lệch, không xoá ca.
- [ ] **Step 8:** Commit theo skill `core:git-workflow`.
