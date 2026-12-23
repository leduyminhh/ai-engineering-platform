# Đo rồi rút gọn lượt mở đầu của làm rõ Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Có số đo lượt mở đầu của làm rõ, rồi chỉ sửa điều người dùng chọn.
**Architecture:** Bốn case eval → đo → dừng cho người dùng chọn → áp và đo lại.
**Tech Stack:** eval case Markdown, `scripts/eval-run.mjs`.
**Spec:** ../../design.md
**Kiểm thử BE:** TDD

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `evals/core/brainstorm-opening-*/` | Bốn case (mới) | 1–3 |
| `research/opening-baseline.md` (thư mục request) | Số đo, lệnh chạy lại, đề xuất | 2, 3 |
| `brainstorming/`, `engineering-spec-writing/`, `workflows/feature/` | Chỉ sửa theo lựa chọn | 3 |

## Global Constraints

- Trần chi phí eval: 10 USD cho cả part (đo trước và sau).
- `--runs 3`. Không đổi câu chữ skill trước khi người dùng chọn.
- Thay đổi không được chọn thì không áp. Không đổi G1, G2, G3.
- Version đã bump ở part 01: chỉ `npm run build` và `node cli/lib/versions.mjs --lock`.
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF. Commit qua `core:git-workflow`, không `Co-Authored-By`; một lệnh Bash mỗi call.

## Review Focus

- Case không nạp skill nên đo nhầm hành vi mặc định: task 1 có grader `tool_used: Skill` làm chỉ báo, task 2 đọc transcript từng lượt trượt.
- Grader chấm lỏng làm số trước và sau giống nhau: task 2 đọc tay ít nhất một lượt mỗi case và ghi nhận xét.
- Vượt trần chi phí ở lượt đo sau: task 2 ghi chi phí đã dùng; phần còn lại không đủ thì dừng và hỏi.

### Task 1: Bốn case lượt mở đầu
**Kind:** TOOLING
**TDD:** không — case eval, kiểm cấu trúc bằng contract có sẵn
**Ước lượng:** 20'
**Phủ AC:** AC8.1
**Files:**
- Create: `evals/core/brainstorm-opening-vague/prompt.md` (cùng `graders/`, `case.yaml`)
- Create: `evals/core/brainstorm-opening-clear/prompt.md` (cùng `graders/`, `case.yaml`)
- Create: `evals/core/brainstorm-opening-code-answers/prompt.md` (cùng `graders/`, `case.yaml`, scaffold)
- Create: `evals/core/brainstorm-opening-presentation/prompt.md` (cùng `graders/`, `case.yaml`)
- Test: `evals/core/brainstorm-opening-vague/case.yaml`

**Interfaces:**
- Consumes: không có
- Produces: glob case `brainstorm-opening-*`.

- [ ] **Step 1:** Viết bốn case (`runs: 3`, tag `routing`, `core`, `skill-brainstorming`); grader đo số câu hỏi, việc hỏi điều code đã trả lời, việc ghi file trước khi duyệt. `description` trong `case.yaml` nêu `AC8.1`, `AC8.2`, `AC8.3`.
- [ ] **Step 2:** `node test/validate.mjs --only evals` → xanh.
- [ ] **Step 3:** Commit.

### Task 2: Đo và trình đề xuất (dừng)
**Kind:** TOOLING
**TDD:** không — đo bằng model, không có test tự động
**Ước lượng:** 20'
**Phủ AC:** AC8.2
**Files:**
- Create: `docs/requests/2026-12-22-branch-finish-superpowers-followups/research/opening-baseline.md`
- Test: `evals/core/brainstorm-opening-vague/case.yaml`

**Interfaces:**
- Consumes: glob case `brainstorm-opening-*`
- Produces: danh sách đề xuất đánh số trong `opening-baseline.md`.

- [ ] **Step 1:** `npm run build`, rồi `node scripts/eval-run.mjs --plugin core --case "brainstorm-opening-*" --runs 3 --max-cost-usd 5 --scaffold`.
- [ ] **Step 2:** Ghi số đo, lệnh chạy lại, chi phí, nhận xét đọc tay, từng thay đổi đề xuất kèm file.
- [ ] **Step 3:** Commit. **DỪNG**, hỏi người dùng chọn thay đổi nào (kể cả không đổi gì).

### Task 3: Áp lựa chọn và đo lại
**Kind:** TOOLING
**TDD:** không — câu chữ, kiểm bằng eval
**Ước lượng:** 25'
**Phủ AC:** AC8.3
**Files:**
- Modify: `core/skills/brainstorming/SKILL.md`
- Modify: `core/skills/brainstorming/references/clarify-core.md`
- Modify: `plugins/engineering/skills/engineering-spec-writing/SKILL.md`
- Modify: `workflows/feature/references/clarify.md`
- Modify: `workflows/feature/WORKFLOW.md`
- Modify: `docs/requests/2026-12-22-branch-finish-superpowers-followups/research/opening-baseline.md`
- Modify: `plugins/_versions.lock.json`
- Test: `evals/core/brainstorm-opening-vague/case.yaml`

Chỉ sửa file thuộc thay đổi được chọn; danh sách trên là giới hạn trên.

**Interfaces:**
- Consumes: danh sách đề xuất trong `opening-baseline.md`
- Produces: không có

- [ ] **Step 1:** Áp đúng thay đổi đã chọn; `WORKFLOW.md` của feature và `SKILL.md` của `engineering-spec-writing` không dài thêm.
- [ ] **Step 2:** `npm run build`, chạy lại cùng lệnh đo với trần bằng phần còn lại của 10 USD.
- [ ] **Step 3:** Ghi bảng trước/sau. Số không tốt hơn thì báo người dùng, không tự sửa tiếp.
- [ ] **Step 4:** `node cli/lib/versions.mjs --lock`, `node test/validate.mjs` → 0 fail. Commit.
