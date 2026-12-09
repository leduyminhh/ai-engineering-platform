# Part 05 — artifact-wait: Implementation Plan

**Goal:** Task chờ artifact của part khác nằm ở part riêng có Phụ thuộc hoặc mang dòng `**Chờ:**`; `check-partition` báo P6 khi thiếu cả hai.
**Architecture:** `check-partition.mjs` thêm quy tắc P6 trên cùng dữ liệu Consumes/Produces đã đọc cho P4; hướng dẫn nằm ở `plan-structure.md` của `engineering-plan-writing`.
**Tech Stack:** Node.js ESM, built-in only.
**Spec:** ../../design.md
**Requirement:** không có

Part này chạy sau part 03 (cùng sửa `check-partition.mjs`), trong nhóm B song song với part 04 (hai part ghi tập file rời nhau).

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/artifact-templates/scripts/check-partition.mjs` | Quy tắc P6 | Task 10 |
| `test/content/24-check-partition.pin.mjs` | Ca P6 dương và âm | Task 10 |
| `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` | Quy tắc `**Chờ:**`, tách task chờ artifact | Task 11 |
| `core/skills/artifact-templates/SKILL.md` | Danh sách cảnh báo thêm P6 | Task 11 |
| `CLAUDE.md` | Danh sách cảnh báo của `check-partition` thêm P6 | Task 11 |
| `test/content/orchestrator-p6-docs.pin.mjs` | Pin chữ của ba tài liệu | Task 11 |

## Global Constraints

- P6 chỉ là cảnh báo (exit 0), như P1 đến P5.
- P6 áp cho mọi part trong Bảng part có `Phụ thuộc` hoặc không, không riêng nhóm Song song: part dùng (`Consumes`) tên trong backtick do part khác `Produces` mà part khác đó không nằm trong chuỗi Phụ thuộc của part dùng, và task dùng không có dòng `**Chờ:** <part>`, thì báo P6.
- Dòng `**Chờ:**` ghi tên part, ví dụ `**Chờ:** 02-dispatch-scripts`; dòng thiếu tên part không tắt P6.
- Plugin `engineering` đổi nội dung: phiên chính bump `plugins/engineering/.manifest.json` và chạy `node cli/lib/versions.mjs --lock`; part không sửa hai file đó.
- Không sửa `docs/specs/`, `.manifest.json`, `plugins/_versions.lock.json`.

## Review Focus

- Part dùng interface của chính nó, hoặc của part nằm trong chuỗi Phụ thuộc, không bị P6 (Task 10, ca âm trong `24-check-partition.pin.mjs`).
- Task có `**Chờ:** <part>` đúng tên part sản xuất không bị P6; dòng `**Chờ:**` thiếu tên part vẫn bị (Task 10, hai ca cùng file).
- P1 đến P5 giữ nguyên đầu ra trên fixture cũ của `24-check-partition.pin.mjs` và `33-request-parts.pin.mjs` (Task 10).

### Task 10: check-partition thêm P6

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC6.1
**Files:**
- Modify: `core/skills/artifact-templates/scripts/check-partition.mjs`
- Test: `test/content/24-check-partition.pin.mjs`

**Interfaces:**
- Consumes: `parsePartition(planText)` trả `repo` (part 03, Task 4) và tập tên Consumes/Produces trong backtick đã dùng cho P4; `checkPartition({ design, plan, parts })`
- Produces: `checkPartition` thêm cảnh báo mã `P6` theo quy tắc ở Global Constraints; `check-partition.mjs` in `[P6]` cùng tên part và tên interface

- [ ] **Step 1 (đỏ):** Thêm vào `24-check-partition.pin.mjs`: ca dương (part B `Consumes` `` `Foo` `` do part A `Produces`, B không phụ thuộc A, task không có `**Chờ:**` → P6); ca âm (B phụ thuộc A → không P6); ca âm (task có `**Chờ:** A` → không P6); ca dòng `**Chờ:**` không tên part → P6; ca part dùng interface của chính nó → không P6. Chạy `node test/validate.mjs --only 24-check-partition`, thấy các ca dương đỏ.
- [ ] **Step 2:** Thêm quy tắc P6 vào `checkPartition`, tính chuỗi Phụ thuộc bắc cầu từ Bảng part.
- [ ] **Step 3 (xanh):** Chạy `node test/validate.mjs --only 24-check-partition` và `node test/validate.mjs --only 33-request-parts`; cả hai xanh.
- [ ] **Step 4:** Commit test đỏ riêng trước, rồi commit code, theo skill `core:git-workflow`.

### Task 11: tài liệu P6 và quy tắc Chờ

**Kind:** DOCS
**TDD:** không — task tài liệu, kiểm bằng pin chữ
**Ước lượng:** 20'
**Phủ AC:** AC6.1
**Files:**
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md`
- Modify: `core/skills/artifact-templates/SKILL.md`
- Modify: `CLAUDE.md`
- Test: `test/content/orchestrator-p6-docs.pin.mjs`

**Interfaces:**
- Consumes: cảnh báo `P6` và dòng `**Chờ:**` của Task 10
- Produces: đoạn trong mục "Request chia part" của `plan-structure.md` nêu quy tắc tách task chờ artifact sang part riêng có `Phụ thuộc` hoặc ghi `**Chờ:** <part>`; ba tài liệu cùng nêu danh sách `P1` đến `P6`

- [ ] **Step 1 (đỏ):** Viết `orchestrator-p6-docs.pin.mjs` ghim: `P6` và `**Chờ:**` ở `plan-structure.md`, `P6` ở `artifact-templates/SKILL.md` và ở `CLAUDE.md`. Chạy `node test/validate.mjs --only orchestrator-p6-docs`, thấy đỏ.
- [ ] **Step 2:** Sửa ba tài liệu theo Interfaces; ở `CLAUDE.md` chỉ thêm P6 vào câu liệt kê cảnh báo của `check-partition`.
- [ ] **Step 3 (đối chiếu khẳng định với code):** Liệt kê khẳng định kiểm được (mã `P6`, cú pháp `**Chờ:** <part>`, "chỉ cảnh báo"), đối chiếu với `check-partition.mjs`, ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task; dòng `lệch` thì sửa docs.
- [ ] **Step 4 (xanh):** Chạy `node test/validate.mjs --only orchestrator-p6-docs` và `node test/validate.mjs --only 81-references`; xanh.
- [ ] **Step 5:** Commit theo skill `core:git-workflow`.
