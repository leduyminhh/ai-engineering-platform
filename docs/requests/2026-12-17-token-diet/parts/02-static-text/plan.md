# Part 02 — static text: CLAUDE.md và mô tả skill

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** `CLAUDE.md` repo ≤ 8.000 ký tự bằng cách chuyển mục Architecture sang `docs/architecture.md`; Σ `description` của 55 skill xuất bản ≤ 18.500 ký tự mà khoá routing 83/95 không đổi; baseline `AGENTS.md` không đổi ở part này.
**Architecture:** Chuyển nguyên văn (không viết lại) mục Architecture; rút phần "Không dùng khi" của mô tả về một cặp, giữ `→ <id>`; một contract canh tổng độ dài mô tả.
**Tech Stack:** Markdown, Node.js ESM; kiểm bằng `node scripts/routing-score.mjs` và module contract.
**Spec:** ../../design.md
**Kiểm thử:** TDD
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `CLAUDE.md` | Giữ What this is, Commands (rút), Conventions, Workflow defaults, dòng trỏ `docs/architecture.md` | Task 1 |
| `docs/architecture.md` | Nhận nguyên văn mục `## Architecture` của `CLAUDE.md` | Task 1 |
| `test/contract/72-description-budget.contract.mjs` | Canh Σ `description` skill xuất bản ≤ 18.500 và độ dài từng mô tả ≤ 1024 | Task 2 |
| `core/skills/*/SKILL.md`, `workflows/*/WORKFLOW.md`, `plugins/ops/skills/*/SKILL.md`, `plugins/data/skills/*/SKILL.md` | Rút `description` (phần "Không dùng khi") | Task 3 |
| `plugins/backend/skills/*/SKILL.md` | như trên | Task 4 |
| `plugins/engineering/skills/*/SKILL.md` | như trên | Task 5 |
| `plugins/frontend/skills/*/SKILL.md` | như trên | Task 6 |

## Global Constraints
- `CLAUDE.md` ≤ 8.000 ký tự (code point; nền 24.078); mọi dòng không trống của mục Architecture cũ có mặt nguyên văn trong `docs/architecture.md`; còn đủ mục `What this is`, `Commands`, `Conventions`, `Workflow defaults` và một dòng trỏ `docs/architecture.md`.
- Pin còn đọc `CLAUDE.md` gốc: `test/content/31-workflow-self-sufficient.pin.mjs` (`## Workflow defaults`, `plan-execution`, `workflow-feature`), `11-db-change.pin.mjs` (câu "`data-db-migration` published"), `12-frontend-performance.pin.mjs` ("`frontend` (12 skills published", "`frontend-performance`"): các câu đó thuộc mục ở lại.
- Σ `description` 55 skill xuất bản ≤ 18.500 ký tự (nền 21.967; phần "Không dùng khi" 5.924, phần routable 16.043); mỗi mô tả ≤ 1024 và còn cụm `Không dùng khi … → <id>` ở mọi skill đang có nó.
- Khoá routing `test/routing/rank1.lock.json` = positive 83 / negative 95, file không đổi một byte; số đo trước 196/234 và 160/168. Không hạ, không nới; không giữ được điểm thì dừng và báo người dùng.
- `core/agents/AGENTS.template.md`, `AGENTS.md`, `test/routing/*.json` không đổi ở part này.
- Không sửa `.manifest.json`, `plugins/_versions.lock.json`, `CHANGELOG.md`, `docs/specs/**` (part 06). Commit qua `core:git-workflow`, không `Co-Authored-By`, không push.

## Review Focus
- Routing negative không còn biên: phủ bởi `node scripts/routing-score.mjs` ở cuối Task 3–6 (mỗi task so 196/234 và 160/168; chỉ phần sau "Không dùng khi" đổi nên điểm phải giữ nguyên).
- Mô tả mất cặp `→ <id>` hữu ích hoặc vượt 1024: phủ bởi `72-description-budget.contract.mjs` và `80-frontmatter.contract.mjs`.
- Mất dòng khi chuyển Architecture: phủ bởi ca "mọi dòng cũ có mặt" ở Task 1.

### Task 1: chuyển mục Architecture khỏi CLAUDE.md
**Kind:** DOCS
**TDD:** không — chuyển nguyên văn tài liệu; kiểm bằng test cấu trúc ở Task 2 và pin có sẵn
**Phủ AC:** AC2.1, AC2.2
**Ước lượng:** 25'
**Files:**
- Create: `docs/architecture.md`
- Modify: `CLAUDE.md`
- Test: `test/content/31-workflow-self-sufficient.pin.mjs`, `test/content/11-db-change.pin.mjs`, `test/content/12-frontend-performance.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `docs/architecture.md` (mục `## Architecture` cũ, nguyên văn); dòng trỏ trong `CLAUDE.md`

- [ ] **Step 1:** Lưu bản cũ: `git show HEAD:CLAUDE.md` làm nguồn đối chiếu. Cắt từ dòng `## Architecture` tới trước `## Conventions` sang `docs/architecture.md` (tiêu đề `# Architecture`, nội dung nguyên văn, đường dẫn tương đối sửa nếu cần).
- [ ] **Step 2:** Trong `CLAUDE.md` thêm dòng `Kiến trúc chi tiết (pipeline chiếu, state, scope, wizard, packaging): [docs/architecture.md](docs/architecture.md) — đọc khi sửa `cli/` hoặc `adapters/`.`; rút `## Commands` còn lệnh dùng hằng ngày, phần giải thích dài (version gate, `aip sync`, `dist`) chuyển nguyên văn vào `docs/architecture.md` mục `## Lệnh: ghi chú`. Đo: `node -e "console.log([...require('fs').readFileSync('CLAUDE.md','utf8')].length)"` ≤ 8.000.
- [ ] **Step 3:** Đối chiếu khẳng định với code: bảng `khẳng định → file:line → khớp|lệch` cho mọi đường dẫn script, lệnh `npm`, tên pin trong `CLAUDE.md` còn lại và trong `docs/architecture.md` (grep/đọc file nguồn); kiểm từng dòng không trống của mục cũ có trong `docs/architecture.md`. Dòng `lệch` thì sửa hoặc gắn `[Unverified]`.
- [ ] **Step 4:** `node test/validate.mjs --only 31-workflow-self-sufficient`, `--only 11-db-change`, `--only 12-frontend-performance` xanh; commit `docs(claude-md): move architecture to docs/architecture.md` qua `core:git-workflow`.

### Task 2: contract canh tổng mô tả skill
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC2.3
**Ước lượng:** 20'
**Files:**
- Create: `test/contract/72-description-budget.contract.mjs`
- Test: `test/contract/72-description-budget.contract.mjs`

**Interfaces:**
- Consumes: `loadCore`, `loadWorkflows`, `loadPlugins` từ `cli/lib/plugins.mjs`; `offeredCatalog` từ `cli/lib/install.mjs`
- Produces: `descriptionBudget()` trả `{ sum, over1024: string[] }` (xuất khẩu trong file để test đơn vị dùng)

- [ ] **Step 1:** Viết contract đỏ: Σ `description` của skill xuất bản (cùng tập với `loadRoutingDocs()` của `scripts/routing-score.mjs`, cộng phần "Không dùng khi") ≤ 18.500; không mô tả nào > 1024; ca âm với dữ liệu giả 18.501 ký tự → đỏ. Chạy `node test/validate.mjs --only 72-description-budget`: đỏ vì nền 21.967 > 18.500.
- [ ] **Step 2:** Chưa sửa mô tả ở task này; commit contract với trần tạm `21.967` ghi rõ trong chú thích tiếng Việt, hạ về 18.500 ở Task 6 sau khi các task mô tả xong. Chạy lại, thấy xanh; commit `test(skills): add description budget contract` qua `core:git-workflow`.

### Task 3: rút mô tả — core, workflows, ops, data
**Kind:** DOCS
**TDD:** không — sửa nội dung mô tả, kiểm bằng contract và điểm routing
**Phủ AC:** AC2.3, AC2.4
**Ước lượng:** 25'
**Files:**
- Modify: `core/skills/*/SKILL.md` (8 skill xuất bản), `workflows/*/WORKFLOW.md` (5), `plugins/ops/skills/*/SKILL.md` (3), `plugins/data/skills/data-db-migration/SKILL.md`
- Test: `test/contract/72-description-budget.contract.mjs`, `test/contract/80-frontmatter.contract.mjs`

**Interfaces:**
- Consumes: `descriptionBudget()` từ Task 2
- Produces: không có

Ngoại lệ trần 5 file: 17 file chỉ sửa một dòng `description` trong frontmatter, không tách được theo chu trình test; ghi ở G2.

- [ ] **Step 1:** Ghi số trước: `node scripts/routing-score.mjs` (196/234, 160/168) và Σ độ dài của nhóm này (core 3.012, workflows 1.751, ops 1.137, data 417).
- [ ] **Step 2:** Với mỗi mô tả có phần "Không dùng khi …": giữ một cặp `Không dùng khi <việc ngắn> → <id>` (chọn cặp với skill dễ nhầm nhất, ghi lý do một vế vào báo cáo task), bỏ cặp còn lại; không đụng phần trước "Không dùng khi". Mục tiêu nhóm này ≤ 60% độ dài phần đuôi cũ.
- [ ] **Step 3:** Đối chiếu khẳng định với code: bảng `khẳng định → file:line → khớp|lệch` cho mọi `<id>` trong cụm `→ <id>` (id phải là skill/workflow có thật, grep `name:` frontmatter); dòng `lệch` thì sửa.
- [ ] **Step 4:** `node scripts/routing-score.mjs` phải in đúng `positive: 196/234` và `negative: 160/168`; `node test/validate.mjs --only 80-frontmatter` xanh; ghi số sau. Lệch thì hoàn tác phần gây lệch và báo.
- [ ] **Step 5:** commit `docs(skills): shorten negative routing hints in core, workflows, ops, data` qua `core:git-workflow`.

### Task 4: rút mô tả — backend
**Kind:** DOCS
**TDD:** không — sửa nội dung mô tả
**Phủ AC:** AC2.3, AC2.4
**Ước lượng:** 25'
**Files:**
- Modify: `plugins/backend/skills/*/SKILL.md` (11 skill xuất bản)
- Test: `test/contract/80-frontmatter.contract.mjs`, `test/contract/72-description-budget.contract.mjs`

**Interfaces:**
- Consumes: `descriptionBudget()` từ Task 2
- Produces: không có

Ngoại lệ trần 5 file: 11 file chỉ sửa dòng `description`.

- [ ] **Step 1:** Ghi số trước (routing 196/234, 160/168; Σ backend 4.745).
- [ ] **Step 2:** Rút phần "Không dùng khi" như Task 3 Step 2; skill backend có mô tả ≤ 500 ký tự do spec (`backend-llm-integration`) giữ ≤ 500.
- [ ] **Step 3:** Bảng `khẳng định → file:line → khớp|lệch` cho mọi `<id>` trong `→ <id>`; sửa dòng `lệch`.
- [ ] **Step 4:** `node scripts/routing-score.mjs` giữ 196/234 và 160/168; `--only 80-frontmatter` xanh; commit `docs(skills): shorten negative routing hints in backend` qua `core:git-workflow`.

### Task 5: rút mô tả — engineering
**Kind:** DOCS
**TDD:** không — sửa nội dung mô tả
**Phủ AC:** AC2.3, AC2.4
**Ước lượng:** 30'
**Files:**
- Modify: `plugins/engineering/skills/*/SKILL.md` (15 skill)
- Test: `test/contract/82-engineering-skill-frame.contract.mjs`, `test/contract/80-frontmatter.contract.mjs`

**Interfaces:**
- Consumes: `descriptionBudget()` từ Task 2
- Produces: không có

Ngoại lệ trần 5 file: 15 file chỉ sửa dòng `description`. Contract 82 kiểm ngưỡng routing riêng của 15 skill (positive ≥ 56/63, giành hạng 1 của skill khác ≤ 20, negative ≥ 44): phải xanh nguyên.

- [ ] **Step 1:** Ghi số trước (routing, Σ engineering 5.913, kết quả `node test/validate.mjs --only 82-engineering-skill-frame`).
- [ ] **Step 2:** Rút phần "Không dùng khi" như Task 3 Step 2.
- [ ] **Step 3:** Bảng `khẳng định → file:line → khớp|lệch` cho mọi `<id>` trong `→ <id>`; sửa dòng `lệch`.
- [ ] **Step 4:** `node scripts/routing-score.mjs` giữ 196/234 và 160/168; `--only 82-engineering-skill-frame` và `--only 80-frontmatter` xanh; commit `docs(skills): shorten negative routing hints in engineering` qua `core:git-workflow`.

### Task 6: rút mô tả — frontend và hạ trần contract
**Kind:** DOCS
**TDD:** không — sửa nội dung mô tả; trần contract hạ ở step cuối
**Phủ AC:** AC2.3, AC2.4, AC2.5
**Ước lượng:** 30'
**Files:**
- Modify: `plugins/frontend/skills/*/SKILL.md` (12 skill xuất bản), `test/contract/72-description-budget.contract.mjs`
- Test: `test/contract/72-description-budget.contract.mjs`, `test/contract/80-frontmatter.contract.mjs`

**Interfaces:**
- Consumes: `descriptionBudget()` từ Task 2
- Produces: hằng `MAX_DESCRIPTION_TOTAL` = 18500 trong `72-description-budget.contract.mjs`

Ngoại lệ trần 5 file: 12 file chỉ sửa dòng `description`.

- [ ] **Step 1:** Ghi số trước (routing, Σ frontend 4.992).
- [ ] **Step 2:** Rút phần "Không dùng khi" như Task 3 Step 2.
- [ ] **Step 3:** Bảng `khẳng định → file:line → khớp|lệch` cho mọi `<id>` trong `→ <id>`; sửa dòng `lệch`.
- [ ] **Step 4:** Đo `descriptionBudget().sum`: nếu > 18.500 thì rút thêm phần routable của các mô tả dài nhất (từng cụm một, mỗi cụm chạy lại `node scripts/routing-score.mjs`; cụm nào làm điểm khác 196/234 hoặc 160/168 thì hoàn tác); vẫn > 18.500 thì dừng, báo người dùng số đạt được thay vì nới khoá.
- [ ] **Step 5:** Hạ trần trong `72-description-budget.contract.mjs` về 18.500; `node test/validate.mjs --only 72-description-budget`, `--only 80-frontmatter`, `--only 56-routing-score` xanh; `git diff --stat -- core/agents/AGENTS.template.md AGENTS.md test/routing` rỗng (AC2.5). Commit `docs(skills): shorten negative routing hints in frontend` và `test(skills): lower description budget to 18500` qua `core:git-workflow`.
