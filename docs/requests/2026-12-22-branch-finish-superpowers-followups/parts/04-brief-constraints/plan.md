# Goal và Global Constraints trong brief Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Implementer nhận Goal và Global Constraints ngay trong brief, không phải tự đọc plan.
**Architecture:** `task-brief.mjs` cắt hai khối từ plan được truyền vào và đặt trước `### Task <n>`.
**Tech Stack:** Node.js 20, ESM thuần, không dependency.
**Spec:** ../../design.md
**Kiểm thử BE:** TDD

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/plan-execution/scripts/task-brief.mjs` | Chèn hai khối | 1 |
| `core/skills/plan-execution/references/prompts/implementer.md` | Bỏ lời dặn tự đọc | 1 |
| `test/content/79-brief-constraints.pin.mjs` | Test của part (mới) | 1 |

## Global Constraints

- Chèn nguyên văn dòng `**Goal:**` và mục `## Global Constraints`, mỗi thứ đúng một lần, trước `### Task <n>`; plan không có thì brief giống hiện tại.
- Review Focus vẫn đọc ở plan.
- Version đã bump ở part 01: chỉ `npm run build` và `node cli/lib/versions.mjs --lock`.
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF. Commit qua `core:git-workflow`, không `Co-Authored-By`; một lệnh Bash mỗi call.

## Review Focus

- `## Global Constraints` chứa khối mã có dòng `## `: không được cắt cụt, ca ở task 1.
- `**Goal:**` hoặc heading nằm trong khối mã của một task không được tính: ca ở task 1.
- Plan CRLF cho brief không lẫn `\r` mới: ca ở task 1.

### Task 1: Chèn Goal và Global Constraints vào brief
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 12'
**Phủ AC:** AC4.1
**Files:**
- Modify: `core/skills/plan-execution/scripts/task-brief.mjs`
- Modify: `core/skills/plan-execution/references/prompts/implementer.md`
- Modify: `plugins/_versions.lock.json`
- Test: `test/content/79-brief-constraints.pin.mjs`
- Test: `test/content/33-request-parts.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Ca test `AC4.1`: plan có hai khối → brief chứa mỗi khối đúng một lần, trước `### Task`; plan không có → brief như cũ; ba ca ở Review Focus; `implementer.md` không còn câu tự đọc Global Constraints.
- [ ] **Step 2:** `node test/validate.mjs --only brief-constraints` → đỏ.
- [ ] **Step 3:** Hiện thực cạnh `extractTask` (bỏ qua khối mã); sửa câu ở `implementer.md`.
- [ ] **Step 4:** Chạy lại, thêm `--only test-gate-side`, `--only tdd-gate`, `--only request-parts` → xanh.
- [ ] **Step 5:** `npm run build`, `node cli/lib/versions.mjs --lock`. Commit.
