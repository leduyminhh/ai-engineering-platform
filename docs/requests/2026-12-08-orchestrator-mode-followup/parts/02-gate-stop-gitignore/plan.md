# Part 02 — gate-stop-gitignore: Implementation Plan

**Goal:** Stop hook không đòi chạy test khi lượt chỉ sửa `.gitignore`.
**Architecture:** Thêm `.gitignore` vào tập file không phải code của `gate-stop.mjs`, cạnh `DOC_FILE`.
**Tech Stack:** Node.js ESM, built-in only.
**Spec:** ../../design.md
**Requirement:** không có

Part này chạy trong nhóm A, song song với part 01 (hai part ghi tập file rời nhau).

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/hooks/scripts/gate-stop.mjs` | `.gitignore` không bị tính là file code | Task 3 |
| `test/contract/90-hooks.contract.mjs` | Ca Stop hook với `.gitignore` | Task 3 |

## Global Constraints

- Hook zero-dep, fail-open khi lỗi nội bộ, không ghi vào cây làm việc.
- Chỉ `.gitignore` đổi hành vi; mọi file code khác vẫn bị chặn như trước.
- Không sửa `core/.manifest.json`, `plugins/_versions.lock.json`; phiên chính bump sau khi gộp.

## Review Focus

- Lượt sửa `.gitignore` cùng một file code mà chưa chạy test vẫn bị chặn (Task 3, ca âm trong `90-hooks.contract.mjs`).
- Chỉ `.gitignore` đứng riêng (đường dẫn gốc hoặc thư mục con) không bị chặn; không khớp nhầm tên như `x.gitignore.js` (Task 3, ca dương và ca âm cùng file test).

### Task 3: gate-stop bỏ qua .gitignore

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 15'
**Phủ AC:** AC8.1
**Files:**
- Modify: `core/hooks/scripts/gate-stop.mjs`
- Test: `test/contract/90-hooks.contract.mjs`

**Interfaces:**
- Consumes: `DOC_FILE` và luồng phát hiện `edited` trong `gate-stop.mjs`
- Produces: Stop hook trả `null` (không chặn) khi mọi file đã sửa trong lượt là `.gitignore` hoặc file tài liệu; hợp đồng đầu ra `decide` không đổi

- [ ] **Step 1 (đỏ):** Thêm vào `90-hooks.contract.mjs` ba ca cho Stop hook, tên ca bắt đầu bằng `AC8.1:`: (a) chỉ sửa `.gitignore` → không chặn; (b) sửa `.gitignore` và một file `.mjs` chưa chạy test → chặn; (c) sửa `x.gitignore.js` chưa chạy test → chặn. Chạy `node test/validate.mjs --only 90-hooks`, thấy ca (a) đỏ.
- [ ] **Step 2:** Thêm mẫu khớp tên đúng `.gitignore` (theo phần cuối đường dẫn) vào điều kiện loại file không phải code của `gate-stop.mjs`.
- [ ] **Step 3 (xanh):** Chạy `node test/validate.mjs --only 90-hooks`; xanh, ghi kết quả.
- [ ] **Step 4:** Commit test đỏ riêng trước, rồi commit code, theo skill `core:git-workflow`.
