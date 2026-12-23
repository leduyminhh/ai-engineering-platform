# Kiểm câu chữ bằng eval Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Thêm hoặc sửa chỉ dẫn định hình hành vi phải có số đo trước và sau, có nhóm đối chứng.
**Architecture:** Một mục quy trình trong `aip-add-content`; `evals/README*.md` khớp.
**Tech Stack:** Markdown, pin Node.js.
**Spec:** ../../design.md
**Kiểm thử BE:** TDD

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `.claude/skills/aip-add-content/SKILL.md` | Bước kiểm câu chữ | 1 |
| `evals/README.md`, `evals/README_VI.md` | Mô tả cùng quy trình | 1 |
| `test/content/81-wording-eval.pin.mjs` | Test của part (mới) | 1 |

## Global Constraints

- Lệnh: `node scripts/eval-run.mjs --plugin <id> --case <glob> --max-cost-usd <usd>`.
- Eval chạy model thật, tốn tiền: chỉ chạy khi người dùng đã đồng ý trần chi phí.
- Chỉ sửa skill dự án và README eval: không bump version.
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF. Commit qua `core:git-workflow`, không `Co-Authored-By`; một lệnh Bash mỗi call.

## Review Focus

- Tên cờ trong tài liệu khác cờ thật của `eval-run.mjs`: đối chiếu ở step 3 của task 1.

### Task 1: Bước kiểm câu chữ
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 12'
**Phủ AC:** AC7.1
**Files:**
- Modify: `.claude/skills/aip-add-content/SKILL.md`
- Modify: `evals/README.md`
- Modify: `evals/README_VI.md`
- Test: `test/content/81-wording-eval.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Pin `AC7.1`: ba file nêu lệnh eval, chạy trước khi viết và chạy lại sau, nhóm đối chứng.
- [ ] **Step 2:** `node test/validate.mjs --only wording-eval` → đỏ.
- [ ] **Step 3:** Thêm mục: chạy một case có đối chứng trước, chọn dạng chỉ dẫn theo loại lỗi (cấm đoán cho lỗi kỷ luật, công thức đầu ra cho lỗi hình dạng), chạy lại. Đối chiếu từng cờ với `node scripts/eval-run.mjs --help`.
- [ ] **Step 4:** Chạy lại → xanh. Commit.
