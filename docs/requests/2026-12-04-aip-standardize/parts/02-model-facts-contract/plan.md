# Part 02 — Contract một nguồn dữ kiện model Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** contract `test/contract/37-model-facts.contract.mjs` kiểm bảng tầng model ở `core/agents/AGENTS.template.md` (nguồn) khớp bảng ở `core/skills/plan-execution/references/model-routing.md`, và mọi token model/effort trong cột Default model hợp lệ; `MODEL_ALIASES` được export để contract import.
**Architecture:** contract đọc hai file Markdown (chỉ đọc), trích hàng bảng dưới heading `### Model and session routing`, so cặp (Tier, Default model); token trong backtick của cột Default model kiểm theo hai tập (alias, effort); mutation chạy trên bản sao trong bộ nhớ.
**Tech Stack:** Node ESM thuần (không dependency), harness `test/validate.mjs` (`export default async function run({ ok, ctx })`).
**Spec:** design.md
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `cli/lib/conventions.mjs` | `const MODEL_ALIASES` thành `export const MODEL_ALIASES`; không đổi thân hàm | Task 1 |
| `test/contract/37-model-facts.contract.mjs` | trích bảng, so khớp, kiểm token, mutation trong bộ nhớ | Task 1, Task 2 |

`test/validate.mjs` nạp tự động mọi `test/contract/*.mjs` nên không file nào khác cần sửa. `AGENTS.template.md`, `AGENTS.md`, `model-routing.md` chỉ đọc.

## Global Constraints
- `core/agents/AGENTS.template.md` ≤ 200 dòng (hiện đúng 200) và `AGENTS.md` byte-identical với nó: part này không sửa hai file đó.
- Không sửa 7 file của request 1, gồm `core/skills/plan-execution/references/model-routing.md`: contract chỉ đọc file này.
- Alias hợp lệ: `MODEL_ALIASES = ['sonnet','opus','haiku','fable']`. Token đứng ngay sau chữ "effort " trong cột Default model thuộc {`medium`, `high`}; token còn lại thuộc `MODEL_ALIASES`; token ngoài hai tập làm contract đỏ.
- Không ghi model ID dạng `claude-…-N`, giá, hay tham số API vào `plugins/`, `core/`, `workflows/`: số khớp `claude-[a-z]+-[0-9.]+` và `budget_tokens|per (million|MTok)` ở ba thư mục này vẫn bằng 0 (`calc: 0 + 0 = 0`).
- Hành vi `checkAgentModel` không đổi; không test cũ nào bị sửa.
- Mutation test chỉ sửa bản sao trong bộ nhớ, không ghi file thật.
- Chú thích trong code viết tiếng Việt có dấu, chỉ giải thích lý do (AGENTS.md, mục Comments).
- Commit không có dòng `Co-authored-by`.

## Review Focus
- Bảng có hàng thừa hoặc thiếu ở một bên: Task 1, test "hai bảng cùng 5 hàng (Tier → Default model)" bắt hàng lệch.
- Token `high` ở hàng Deep subagent bị coi là alias model: Task 2, test "effort token ngoài {medium, high} làm đỏ" và "token `high` sau chữ effort không bị coi là alias" bắt cả hai chiều.
- Contract xanh vì trích bảng rỗng (regex hỏng): Task 1, test khẳng định số hàng bằng 5 trước khi so khớp.

### Task 1: Export MODEL_ALIASES và so khớp hai bảng
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC3.1, AC3.4
**Files:**
- Modify: `cli/lib/conventions.mjs`
- Create: `test/contract/37-model-facts.contract.mjs`
- Test: `test/contract/37-model-facts.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `export const MODEL_ALIASES` (từ `cli/lib/conventions.mjs`); trong contract: `extractTierTable(markdown)` trả mảng `{ tier, model }` theo thứ tự hàng của bảng dưới heading `### Model and session routing`

- [ ] **Step 1 (đỏ):** Tạo contract với test "AC3.1: hai bảng tầng có cùng 5 hàng (Tier → Default model)" gọi `extractTierTable` trên `AGENTS.template.md` và `model-routing.md`, và import `MODEL_ALIASES` từ `cli/lib/conventions.mjs` (dùng `ctx.pathToFileURL`). Chạy `node test/validate.mjs --only 37-model-facts`. Mong đợi: đỏ vì `MODEL_ALIASES` chưa được export.
- [ ] **Step 2 (xanh):** Đổi `const MODEL_ALIASES` thành `export const MODEL_ALIASES` ở `cli/lib/conventions.mjs`, không đụng thân hàm. Cài `extractTierTable` (trích hàng bảng, bỏ hàng phân cách, chuẩn hoá khoảng trắng). Chạy lại. Mong đợi: xanh, số hàng mỗi bên bằng 5.
- [ ] **Step 3:** Test "AC3.4: `MODEL_ALIASES` được export và `checkAgentModel` giữ hành vi": khẳng định `MODEL_ALIASES` deepEqual `['sonnet','opus','haiku','fable']`. Chạy `node test/validate.mjs --only 40-conventions`. Mong đợi: xanh, không test cũ nào bị sửa.
- [ ] **Step 4:** Commit qua `git-workflow` (thân tiếng Việt, nêu ca đỏ rồi xanh trong `tdd`).

### Task 2: Token model/effort, mutation và kiểm chứng cuối part
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC3.2, AC3.3, AC3.5, AC4.1, AC4.4
**Files:**
- Modify: `test/contract/37-model-facts.contract.mjs`
- Test: `test/contract/37-model-facts.contract.mjs`

**Interfaces:**
- Consumes: `extractTierTable(markdown)` và `MODEL_ALIASES` do Task 1 tạo
- Produces: `findModelFactErrors(sourceTable, detailTable)` trong contract: trả mảng lỗi (rỗng khi khớp), dùng cho cả kiểm thật và mutation

- [ ] **Step 1 (đỏ):** Thêm test "AC3.3: token backtick trong cột Default model": token sau chữ "effort " phải thuộc {`medium`,`high`}, token còn lại thuộc `MODEL_ALIASES`; viết trước với `findModelFactErrors` chưa tồn tại. Mong đợi: đỏ (thiếu hàm).
- [ ] **Step 2 (xanh):** Cài `findModelFactErrors` (so tập (tier, model) hai bảng và kiểm token theo hai tập). Chạy `node test/validate.mjs --only 37-model-facts`. Mong đợi: xanh trên trạng thái hiện tại; token `high` ở hàng Deep subagent không bị coi là alias.
- [ ] **Step 3:** Test "AC3.2: mutation trong bộ nhớ": lấy văn bản `model-routing.md`, đổi `sonnet` thành `gpt` ở một hàng (bản sao trong bộ nhớ), gọi `findModelFactErrors`; khẳng định có lỗi. Thêm một ca đổi `effort \`high\`` thành `effort \`ultra\``: khẳng định có lỗi. Bản gốc: khẳng định không lỗi. Không ghi file.
- [ ] **Step 4:** Đếm `claude-[a-z]+-[0-9.]+` và `budget_tokens|per (million|MTok)` trong `plugins/`, `core/`, `workflows/` bằng Grep: mong đợi 0 và 0 (AC3.5, `calc: 0 + 0 = 0`).
- [ ] **Step 5:** Chạy `npm test`. Mong đợi: exit 0 (nếu có lỗi chỉ ở test đã biết do `.claude/aip-gate.json` của máy thì nêu rõ). Chạy `git diff --name-only $(git merge-base HEAD master)..HEAD` và kiểm giao với 7 file của request 1 là rỗng (AC4.4).
- [ ] **Step 6:** Commit qua `git-workflow`; thân commit ghi lệnh `npm test`, exit code, số pass/fail (AC4.1) và ca đỏ rồi xanh của `tdd`.
