# Nới rule 8 và cỡ task Nhỏ — Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Cho phép nhiều tool chỉ đọc độc lập trong một lượt (rule 8, cảnh báo hook, brief worker) và đưa `DOCS` vào cỡ task Nhỏ; thêm pin bảo vệ bốn hành vi đó.
**Architecture:** Sửa đúng các bản sao của hai luật đang nằm rải ở baseline + hook + script brief + ba file điều phối task; mỗi chỗ đổi câu chữ, không đổi logic script. Test: contract sẵn có (`30-templates`, `99-bash-chain-warn`, `33-request-parts`, `48-enrich-core`) cộng một pin mới `66-token-budget`.
**Tech Stack:** Node.js 20+, ESM thuần, không dependency; test harness `node test/validate.mjs`.
**Spec:** design.md
**Kiểm thử:** không viết test — request chỉ đổi câu chữ luật và tài liệu điều phối; bằng chứng là các contract/pin sẵn có cộng pin mới chạy bằng `node test/validate.mjs`, không có hành vi runtime mới
**Requirement:** không có

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/agents/AGENTS.template.md` | Nguồn của rule 8 mới | Task 1 |
| `AGENTS.md` | Bản sao giống hệt template | Task 1 |
| `core/hooks/scripts/guard-bash.mjs` | `CHAIN_TEXT` nêu lệnh đọc gọi chung/lệnh ghi gọi riêng | Task 2 |
| `core/skills/plan-execution/scripts/task-brief.mjs` | Dòng rule 8 trong `WORKER_RULES` | Task 2 |
| `core/skills/plan-execution/references/task-loop.md` | Cỡ Nhỏ thêm `DOCS`; cỡ Lớn bỏ `DOCS`; ví dụ `chỉ cuối` | Task 3 |
| `core/skills/plan-execution/references/task-size.md` | Bảng điều kiện cỡ Nhỏ | Task 3 |
| `core/skills/plan-execution/SKILL.md` | Bảng tự biện minh hàng "Task nhỏ" | Task 3 |
| `workflows/feature/references/task-loop.md` | Ngoặc cỡ Nhỏ | Task 3 |
| `docs/decisions/0005-small-task-skips-per-task-review.md` | Mục `## Cập nhật 2026-12-15` | Task 3 |
| `test/content/48-enrich-core.pin.mjs` | Pin cỡ Nhỏ/Lớn theo tập kind mới | Task 3 |
| `core/skills/plan-execution/references/model-routing.md` | Quy tắc 4 cho gom request nhỏ cùng ngày | Task 4 |
| `test/content/66-token-budget.pin.mjs` | Pin bốn hành vi của request | Task 5 |
| `core/.manifest.json`, `workflows/.manifest.json` | Bump version | Task 6 |
| `plugins/_versions.lock.json` | Lock sau build | Task 6 |
| `docs/specs/baseline/spec.md`, `docs/specs/workflows/spec.md` | Bước gộp: đổi R14, R21, R22 + dòng Lịch sử | Task 6 |

## Global Constraints
- Câu rule 8 nguyên văn (Task 1): `8. **One Bash command per call.** No \`&&\`; independent read-only tool calls (Bash read, Read, Grep, Glob) may share one turn, a write stays alone. Use \`git -C <dir> …\` or an absolute path, never \`cd X && …\`.`
- Trần baseline: 165 dòng, 11.500 ký tự; tổ hợp với `CLAUDE.md` template ≤ 200 dòng / 13.500 ký tự. Sau sửa rule 8 còn 11.456 ký tự.
- `CHAIN_TEXT` ≤ 300 ký tự, phải chứa `git -C` và `đường dẫn tuyệt đối`; không kèm `permissionDecision`.
- Dòng rule 8 trong `WORKER_RULES` phải chứa `Một lệnh Bash mỗi call`, `git -C`, `đường dẫn tuyệt đối`, `&&`; brief vẫn đúng ba dòng gạch đầu.
- Cỡ Nhỏ = `Kind` ∈ {`FE-UI`, `TOOLING`, `DOCS`} VÀ TDD hiệu lực `không` VÀ ≤ 5 file production VÀ `**Files:**` không chạm migration, auth/phân quyền, secret/credential, CI hoặc hook VÀ không đổi contract API hay schema.
- Cỡ Lớn = `BE`, `DB`, `CT`, `FE-INT`, `E2E`, mọi task TDD hiệu lực `có`, mọi task chạm đường dẫn nhạy cảm.
- Version: `core` 1.48.2 → 1.49.0; `workflows` 3.24.1 → 3.25.0. Thứ tự: `npm run build` → `node cli/lib/versions.mjs --lock` → `node test/validate.mjs --build --only versions`.
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF. Mỗi lệnh Bash một lần gọi, không `&&`. Commit qua Skill `core:git-workflow`, header tiếng Anh, body tiếng Việt, không `Co-Authored-By`.
- `description` của mọi skill/workflow không đổi; `test/routing/rank1.lock.json` không đổi.

## Review Focus
- Token contract trong rule 8 (`git -C <dir>`, `absolute path`, `cd X && …`) và cấm chữ `long` — test `30-templates` phủ ở Task 1.
- `AGENTS.md` giống hệt template từng byte — test `33-request-parts` phủ ở Task 1.
- Thông điệp hook ≤ 300 ký tự và không đổi quyết định ask/deny — test `99-bash-chain-warn` phủ ở Task 2.
- Brief worker giữ đúng ba dòng gạch đầu và phần task giữ nguyên byte — test `33-request-parts` phủ ở Task 2.
- `DOCS` xuất hiện ở cả tập Nhỏ và không còn ở tập Lớn ở bốn file — pin `48-enrich-core` (Task 3) và `66` (Task 5) phủ.

### Task 1: Rule 8 cho phép tool chỉ đọc song song (baseline)
**Kind:** DOCS
**TDD:** không — chỉ đổi câu luật, bằng chứng là contract `30-templates` và `33-request-parts`
**Ước lượng:** 10 phút
**Phủ AC:** AC1.1
**Files:**
- Modify: `core/agents/AGENTS.template.md`
- Modify: `AGENTS.md`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Sửa mục `### Rules` của `core/agents/AGENTS.template.md`: thay toàn bộ rule 8 cũ (hai dòng, 133 ký tự nội dung) bằng câu nguyên văn ở Global Constraints, giữ đánh số `8.` và không đổi rule 7, 9.
- [ ] **Step 2:** Chép nguyên văn cùng câu đó sang `AGENTS.md` (giữ hai file giống hệt từng byte).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only templates`; mong đợi 0 fail, không còn thông báo "baseline-wording AC1.1" hay "claude-md-template AC1.3".
- [ ] **Step 4:** Chạy `node test/validate.mjs --only request-parts`; mong đợi ca "AGENTS.md == AGENTS.template.md" xanh.
- [ ] **Step 5:** Commit `docs(baseline): allow parallel read-only tool calls in rule 8`.

### Task 2: Cảnh báo hook và brief worker nói cùng nghĩa
**Kind:** TOOLING
**TDD:** không — đổi một chuỗi thông điệp, bằng chứng là contract `99-bash-chain-warn` và `33-request-parts`
**Ước lượng:** 10 phút
**Phủ AC:** AC1.2, AC1.3
**Files:**
- Modify: `core/hooks/scripts/guard-bash.mjs`
- Modify: `core/skills/plan-execution/scripts/task-brief.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Trong `core/hooks/scripts/guard-bash.mjs`, thay giá trị `CHAIN_TEXT` bằng: `Lệnh này nối bằng \`&&\`. Rule project: một lệnh Bash mỗi call. Thay \`cd X && …\` bằng \`git -C <dir> …\` hoặc đường dẫn tuyệt đối; lệnh đọc độc lập gọi chung một lượt, lệnh ghi gọi riêng.` Không đổi hàm `chainWarning`.
- [ ] **Step 2:** Trong `core/skills/plan-execution/scripts/task-brief.mjs`, dòng đầu của `WORKER_RULES` đổi thành: `- Một lệnh Bash mỗi call, không \`&&\`; lệnh đọc độc lập có thể gọi chung một lượt, lệnh ghi gọi riêng; đổi thư mục bằng \`git -C <dir> …\` hoặc đường dẫn tuyệt đối, không \`cd X && …\`.` Giữ nguyên hai dòng sau.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only bash-chain-warn`; mong đợi 0 fail (thông điệp ≤ 300 ký tự, có `git -C` và `đường dẫn tuyệt đối`, `ask`/`deny` không đổi).
- [ ] **Step 4:** Chạy `node test/validate.mjs --only request-parts`; mong đợi 0 fail (ba dòng gạch đầu, phần task giữ nguyên byte).
- [ ] **Step 5:** Commit `docs(hooks): mention parallel read-only calls in the chain warning`.

### Task 3: `DOCS` vào cỡ task Nhỏ
**Kind:** DOCS
**TDD:** không — sửa tài liệu điều phối, bằng chứng là pin `48-enrich-core` và `81-references`
**Ước lượng:** 20 phút
**Phủ AC:** AC2.1, AC2.2
**Files:**
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Modify: `core/skills/plan-execution/references/task-size.md`
- Modify: `core/skills/plan-execution/SKILL.md`
- Modify: `workflows/feature/references/task-loop.md`
- Modify: `docs/decisions/0005-small-task-skips-per-task-review.md`
- Modify: `test/content/48-enrich-core.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** `task-loop.md` mục "Cỡ task và review từng task": điều kiện (1) thành "`Kind` là `FE-UI`, `TOOLING` hoặc `DOCS`"; danh sách cỡ Lớn bỏ `DOCS`; câu `chỉ cuối` bỏ ví dụ `DOCS` (còn "`BE` có TDD hiệu lực `không`").
- [ ] **Step 2:** `task-size.md` bảng điều kiện (1): thêm `DOCS`, ghi chú còn lại nêu `FE-INT` là cỡ Lớn dù ít file.
- [ ] **Step 3:** `core/skills/plan-execution/SKILL.md` bảng "Dấu hiệu đang tự biện minh", hàng "Task nhỏ, bỏ review cho nhanh": bỏ `DOCS` khỏi danh sách kind luôn review.
- [ ] **Step 4:** `workflows/feature/references/task-loop.md` dòng "Task cỡ Nhỏ (...)": ngoặc điều kiện đổi thành `FE-UI`/`TOOLING`/`DOCS`.
- [ ] **Step 5:** `docs/decisions/0005-small-task-skips-per-task-review.md`: thêm mục `## Cập nhật 2026-12-15` ghi `DOCS` chuyển sang cỡ task Nhỏ khi đủ bốn điều kiện, theo quyết định người dùng ngày 2026-12-15, trạng thái giữ `Accepted`.
- [ ] **Step 6:** Cập nhật `test/content/48-enrich-core.pin.mjs`: pin cỡ Nhỏ kiểm `DOCS` (cùng `FE-UI`, `TOOLING`), pin cỡ Lớn chỉ còn `BE`, `DB`, `CT`, `FE-INT`, `E2E` cộng TDD `có` và đường dẫn nhạy cảm.
- [ ] **Step 7:** Chạy `node test/validate.mjs --only enrich-core`; mong đợi 0 fail.
- [ ] **Step 8:** Chạy `node test/validate.mjs --only references`; mong đợi 0 fail (SKILL.md và task-loop.md vẫn trỏ `task-size.md`).
- [ ] **Step 9:** Commit `docs(plan-execution): treat DOCS tasks as small when they meet the four conditions`.

### Task 4: Gom request nhỏ trong một phiên (model-routing)
**Kind:** DOCS
**TDD:** không — một câu trong reference, bằng chứng là pin `48-enrich-core` (18 quy tắc)
**Ước lượng:** 10 phút
**Phủ AC:** AC3.1
**Files:**
- Modify: `core/skills/plan-execution/references/model-routing.md`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Quy tắc 4 của mục "Rotating sessions": thêm vế cho phép một phiên phục vụ nhiều request nhỏ trong cùng ngày khi chúng dùng chung gói việc, trước khi tới ngưỡng ~40%.
- [ ] **Step 2:** Chạy `node test/validate.mjs --only enrich-core`; mong đợi 0 fail, ca "18 quy tắc đánh số" vẫn xanh.
- [ ] **Step 3:** Commit `docs(plan-execution): allow several small same-day requests per session`.

### Task 5: Pin bảo vệ bốn hành vi
**Kind:** TOOLING
**TDD:** không — chính là test; bằng chứng là lần chạy pin
**Ước lượng:** 15 phút
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC2.1, AC3.1, AC5.1
**Files:**
- Create: `test/content/66-token-budget.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Viết `test/content/66-token-budget.pin.mjs` theo khuôn `test/content/65-git-workflow-gate.pin.mjs` (đọc file bằng `ctx`, gom `ok(...)`), kiểm:
  - rule 8 của `core/agents/AGENTS.template.md` và `AGENTS.md` chứa `independent read-only tool calls` và `a write stays alone`, đồng thời cấm `&&`;
  - `CHAIN_TEXT` của `guard-bash.mjs` chứa `lệnh đọc độc lập` và `lệnh ghi gọi riêng`, dài ≤ 300 ký tự;
  - dòng rule 8 trong `WORKER_RULES` của `task-brief.mjs` chứa `gọi chung một lượt`;
  - `task-loop.md`, `task-size.md` và `SKILL.md` của `plan-execution` nêu `DOCS` trong tập cỡ Nhỏ và không còn trong tập cỡ Lớn; `workflows/feature/references/task-loop.md` nêu `DOCS` trong ngoặc cỡ Nhỏ;
  - `docs/decisions/0005-…md` có `## Cập nhật 2026-12-15`;
  - quy tắc 4 của `model-routing.md` chứa `request nhỏ`.
- [ ] **Step 2:** Chạy `node test/validate.mjs --only token-budget`; mong đợi 0 fail.
- [ ] **Step 3:** Commit `test(content): pin rule 8 parallel reads and DOCS small-task size`.

### Task 6: Version, lock và spec sống
**Kind:** TOOLING
**TDD:** không — bump version và cập nhật spec, bằng chứng là lệnh versions và check-request
**Ước lượng:** 15 phút
**Phủ AC:** AC4.1, AC4.2
**Files:**
- Modify: `core/.manifest.json`
- Modify: `workflows/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Modify: `docs/specs/baseline/spec.md`
- Modify: `docs/specs/workflows/spec.md`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Bump `core` 1.48.2 → 1.49.0 và `workflows` 3.24.1 → 3.25.0 trong hai manifest.
- [ ] **Step 2:** Chạy `npm run build`; mong đợi exit 0. Rồi chạy `node cli/lib/versions.mjs --lock`; mong đợi lock mới.
- [ ] **Step 3:** Chạy `node test/validate.mjs --build --only versions`; mong đợi 0 fail.
- [ ] **Step 4:** Cập nhật spec sống theo `## Ảnh hưởng spec`: `baseline/R14` nêu rule 8 cho phép tool chỉ đọc độc lập chung một lượt và lệnh ghi gọi riêng; `workflows/R21` nêu `DOCS` thuộc cỡ Nhỏ; `workflows/R22` nêu quy tắc 4 cho gom request nhỏ cùng ngày; thêm ba hàng Lịch sử trỏ request `2026-12-15-parallel-reads-small-tasks`.
- [ ] **Step 5:** Chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-15-parallel-reads-small-tasks/`; mong đợi 0 cảnh báo.
- [ ] **Step 6:** Chạy `npm test`; mong đợi 0 fail mới ngoài ca đã biết `P4e AC1.3` do `.claude/aip-gate.json` cục bộ.
- [ ] **Step 7:** Commit `chore(release): bump core 1.49.0 and workflows 3.25.0`.
