# Template file chỉ dẫn của `aip init` Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Ba template mà `aip init` sinh (`core/agents/AGENTS.template.md`, `templates/init/CLAUDE.md`, `templates/init-minimal/CLAUDE.md`) theo sáu khái niệm CLAUDE.md, có contract đo ngưỡng.
**Architecture:** Chỉ sửa nội dung template và thêm một khối kiểm vào `test/contract/30-templates.contract.mjs`; không đổi `init.mjs`, `managed-block.mjs`, hook, policy.
**Tech Stack:** Markdown; Node 20+ ESM, zero-dep (runner `test/validate.mjs`).
**Spec:** design.md
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `test/contract/30-templates.contract.mjs` | Đo ngưỡng template: dòng, ký tự, dòng nhấn mạnh, bullet Safety, cụm mơ hồ, mục bắt buộc của `CLAUDE.md` | Task 1, 2, 3 |
| `templates/init-minimal/CLAUDE.md` | `CLAUDE.md` mặc định của `aip init` | Task 1 |
| `templates/init/CLAUDE.md` | `CLAUDE.md` của `aip init --full` và skill `*-init` | Task 1 |
| `core/agents/AGENTS.template.md` | Khối baseline chung bốn provider | Task 2, 3 |
| `AGENTS.md` | Bản sao byte-identical của template (baseline/R1) | Task 2, 3 |
| `docs/specs/baseline/spec.md` | Spec sống baseline: đổi R9, thêm R12, R13 | Task 4 |
| `docs/specs/cli-wizard/spec.md` | Spec sống cli-wizard: thêm R10 | Task 4 |
| `core/.manifest.json`, `plugins/{backend,frontend,data}/.manifest.json`, `plugins/_versions.lock.json` | Bump version và lock theo output `versions.mjs --lock` | Task 5 |

## Global Constraints
- Nhánh hiện thực `feature/claude-md-template` cắt từ `master` **sau khi** request 2 (`2026-12-04-aip-standardize`) merge; commit `master` lúc cắt là `<base>` của AC7.2, ghi ở dòng `start` đầu tiên của ledger.
- Trần: `AGENTS.template.md` ≤ 165 dòng và ≤ 11.000 ký tự; mỗi `CLAUDE.md` template ≤ 35 dòng; mỗi tổ hợp ≤ 200 dòng và ≤ 12.500 ký tự. Dòng = số `\n` sau khi đổi `\r\n` → `\n`; ký tự = `[...text].length`.
- Dòng nhấn mạnh, cụm mơ hồ cấm, placeholder: đúng mục "Định nghĩa đo" của `design.md` (regex Unicode `(?<![\p{L}\p{N}])…(?![\p{L}\p{N}])` cờ `u`; nhánh viết hoa phân biệt hoa thường; cụm in đậm mở và đóng trên cùng dòng).
- Ba khoá nhấn mạnh (AC3.2): `reset --hard`, `diff review`, `evidence`.
- Mã hook theo bullet (AC2.1): bullet chứa `master` → `H1`; bullet chứa `.env` → `H3`; bullet chứa `Co-Authored-By` → `guard-bash`; cả ba chứa `` `core` plugin ``.
- Giữ tên và thứ tự mọi tiêu đề `###`; không sửa dòng nào từ `### Model and session routing` tới trước `### Language`.
- `AGENTS.md` == `core/agents/AGENTS.template.md` sau mỗi commit đụng template (chép file, không sửa tay hai nơi).
- Bullet chế độ quyền giữ dạng `- **<nhãn không có từ nhấn mạnh>**`, dòng nối thụt đúng 2 space, đủ `aip-gate.json`, `confined`, `open`, `bypassPermissions`, `fullKeep`, `push`, `protected` (pin 29).
- Bullet duyệt diff giữ `autonomy.mergeLocal` và `each task ends with at least one commit` (pin 31); rule 8 giữ dạng `8. ` (pin `99-hook-popup`); các chuỗi comment policy ở `30-templates:17-21` còn nguyên.
- Baseline viết tiếng Anh; `CLAUDE.md` template viết tiếng Việt có dấu, không từ viết hoa nhấn mạnh.
- Mọi commit qua skill `git-workflow` (`commit -F`), không dòng `Co-Authored-By`.

## Review Focus
- Gộp Comments/Testing có làm mất một luật mà project đích đang dựa vào (đối chiếu từng gạch đầu dòng cũ ↔ chỗ mới) — Task 3, review đọc diff.
- Hàm đếm dòng nhấn mạnh có bắt sai chữ Việt hoặc tiêu đề `### Safety — never …` (không in đậm, không được tính) — test âm/dương ở Task 2.
- Bullet Safety rút gọn còn giữ đủ điều kiện của luật cũ (vd `fullKeep`, `autonomy.mergeLocal`, PR bodies/tags của Co-Authored-By) — Task 2, pin 29 và 31.
- `templates/init/CLAUDE.md` bỏ mục "Nguồn sự thật" và "RANH GIỚI AN TOÀN": nội dung có thật sự nằm ở digest `principles` và baseline — Task 1, review grep `core/principles/principles.md`.

### Task 1: Hai `CLAUDE.md` template theo khung mới
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC1.2, AC2.3, AC5.1, AC5.2, AC6.1
**Files:**
- Modify: `templates/init-minimal/CLAUDE.md`
- Modify: `templates/init/CLAUDE.md`
- Test: `test/contract/30-templates.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: trong `30-templates.contract.mjs`, hàm `countChars(text) → number` và hằng `CLAUDE_TEMPLATES = ['templates/init/CLAUDE.md', 'templates/init-minimal/CLAUDE.md']`; Task 3 dùng cho AC1.2 phần tổ hợp và AC1.3.

- [ ] **Step 1:** Cổng request 2. Chạy `git log master --oneline -- core/agents/AGENTS.template.md` và đọc `docs/requests/2026-12-04-aip-standardize/design.md` trên `master`. Không thấy request 2 đã merge (commit của nó trên `master`, hoặc `Trạng thái: merged`) → dừng task, báo người dùng, không tạo nhánh. Đã merge → tạo `feature/claude-md-template` từ `master` qua `git-workflow`, ghi hash `master` vào dòng `start` của ledger.
- [ ] **Step 2:** Thêm khối kiểm `CLAUDE.md` vào `30-templates.contract.mjs`, mỗi assert ghi `claude-md-template AC<n>.<m>`: mỗi file ≤ 35 dòng (AC1.2); không khớp `/main\/master|\.env|co-authored-by/i` (AC2.3); mục `## Đặt chỉ dẫn ở đâu` chứa `managed policy`, `~/.claude/CLAUDE.md`, `CLAUDE.local.md`, `.gitignore` và một dòng có `@import` (AC5.1); `AGENTS.template.md` không chứa `CLAUDE.local.md` (AC5.2); mục `## Bảo trì` chứa `→`, chữ `xoá` và số `35` (AC6.1).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only 30-templates`. Mong đợi: đỏ ở AC1.2 (`init` 54 dòng), AC2.3, AC5.1, AC6.1 cho cả hai file; AC5.2 xanh.
- [ ] **Step 4:** Viết lại hai file theo khung ở `design.md` mục "`CLAUDE.md` template mới" (bản `--full` thêm mục `## Tài liệu`); giữ `@AGENTS.md` ở dòng 3, `` `principles` ``/`core:principles`, `` `git-workflow` ``/`core:git-workflow`.
- [ ] **Step 5:** Chạy `node test/validate.mjs --only 30-templates` → xanh; chạy `node test/init.test.mjs` → exit 0 (CLAUDE.md sinh ra == `init-minimal`).
- [ ] **Step 6:** Commit qua `git-workflow`: `feat(templates): slim CLAUDE.md init templates`.

### Task 2: Mục Safety trỏ hook và ngân sách nhấn mạnh
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC2.1, AC2.2, AC3.1, AC3.2
**Files:**
- Modify: `core/agents/AGENTS.template.md`
- Modify: `AGENTS.md`
- Test: `test/contract/30-templates.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: trong `30-templates.contract.mjs`, `emphasisLines(text) → number[]` (số dòng 1-based theo "Định nghĩa đo") và `sectionBullets(text, heading) → string[]` (mỗi phần tử là một bullet gồm các dòng nối thụt 2 space); Task 3 dùng `emphasisLines` cho AC3.1 trên tổ hợp đã rút gọn.

- [ ] **Step 1:** Thêm `emphasisLines` kèm tự kiểm: nội dung giả 4 dòng nhấn mạnh → 4 (AC3.1 ca âm); `KHÔNG` giữa câu Việt → tính, `không` thường → không tính; `**Write:**` → không tính; `### Safety — never act …` → không tính; cụm in đậm mở ở dòng này đóng ở dòng sau → assert đỏ.
- [ ] **Step 2:** Thêm kiểm trên template thật: mỗi tổ hợp ≤ 3 dòng nhấn mạnh (AC3.1); template có đúng 3 dòng, mỗi dòng đúng một khoá `reset --hard` / `diff review` / `evidence`, đủ ba khoá (AC3.2); bullet Safety chứa `master` có `H1`, chứa `.env` có `H3`, chứa `Co-Authored-By` có `guard-bash`, cả ba chứa `` `core` plugin `` và ≤ 2 dòng (AC2.1); bullet Safety mở đầu (sau `**`) bằng `No `/`Don't`/`Do not`/`Never` chứa ` → ` (AC2.2).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only 30-templates`. Mong đợi: tự kiểm xanh; đỏ ở AC2.1, AC2.2, AC3.1 (8 dòng: 58, 64, 88, 97, 116, 118, 120, 130), AC3.2.
- [ ] **Step 4:** Sửa template: viết lại `### Safety` theo `design.md` mục "Mục `### Safety` mới" và "Ba luật được nhấn mạnh"; rule 6 có khoá `evidence` trong cụm in đậm có `never`/`do not`; đổi bốn nhãn in đậm ở Comments/Testing (dòng 58, 64, 88, 97) thành nhãn không có từ nhấn mạnh. Chép template sang `AGENTS.md`.
- [ ] **Step 5:** Chạy `node test/validate.mjs --only 30-templates --only 29-permission --only 31-workflow --only 99-hook-popup --only 33-request-parts --only 48-ask` → xanh; `cmp AGENTS.md core/agents/AGENTS.template.md` → exit 0.
- [ ] **Step 6:** Commit qua `git-workflow`: `feat(core): point baseline hard rules at hooks and cap emphasis`.

### Task 3: Rút baseline về ngân sách dòng và bỏ câu mơ hồ
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC3.1, AC4.1, AC4.2, AC7.2
**Files:**
- Modify: `core/agents/AGENTS.template.md`
- Modify: `AGENTS.md`
- Test: `test/contract/30-templates.contract.mjs`

**Interfaces:**
- Consumes: `countChars`, `CLAUDE_TEMPLATES` (Task 1); `emphasisLines` (Task 2)
- Produces: không có

- [ ] **Step 1:** Đổi `MAX` 200 → 165 ở khối baseline-slim (dòng 25-32) và giữ ca âm: 166 dòng đỏ, 165 xanh (AC1.1); thêm template ≤ 11.000 ký tự, mỗi tổ hợp ≤ 200 dòng và ≤ 12.500 ký tự (AC1.2, AC1.3); ba template không chứa cụm nào trong danh sách mơ hồ của `design.md` (AC4.1); chạy lại AC3.1 trên tổ hợp.
- [ ] **Step 2:** Chạy `node test/validate.mjs --only 30-templates`. Mong đợi: đỏ ở AC1.1, AC1.3 và AC4.1 (`real complexity`, `significantly longer`, `protected paths or external references`, `technical, and neutral`).
- [ ] **Step 3:** Rút template theo bảng "Ngân sách dòng" của `design.md` (Comments, Testing, Rules, Command routing, mở đầu); xử lý 14 dòng của bảng "Dòng mơ hồ" và ghi kết quả từng dòng (viết lại / xoá / giữ + lý do) vào báo cáo task (AC4.2). Chép template sang `AGENTS.md`.
- [ ] **Step 4:** Chạy `node test/validate.mjs --only 30-templates --only 18-superpowers --only 20-model --only 21-long --only 23-agent --only 25-parallel --only 29-permission --only 31-workflow --only 33-request-parts --only 48-ask --only 99-hook-popup` → xanh; `node test/managed-block.test.mjs` → exit 0.
- [ ] **Step 5:** AC7.2: chạy `git diff <base> -U0 -- core/agents/AGENTS.template.md` và kiểm không hunk nào nằm giữa `### Model and session routing` và `### Language`; ghi lệnh và kết quả vào báo cáo task.
- [ ] **Step 6:** Commit qua `git-workflow`: `refactor(core): trim baseline to 165 lines and drop vague rules`.

### Task 4: Cập nhật spec sống baseline và cli-wizard
**Kind:** DOCS
**Ước lượng:** 15'
**Phủ AC:** AC1.1, AC2.1, AC3.1, AC5.1, AC6.1
**Files:**
- Modify: `docs/specs/baseline/spec.md`
- Modify: `docs/specs/cli-wizard/spec.md`
- Modify: `docs/requests/2026-12-04-claude-md-template/design.md` (mục `## Ảnh hưởng spec`)
- Modify: `docs/requests/2026-12-04-claude-md-template/plan.md` (đánh số R12, R13)
- Test: `core/skills/artifact-templates/scripts/check-request.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: template và contract đã xong ở Task 1–3
- Produces: không có

- [ ] **Step 1:** `baseline/R9` đổi trần 200 → 165 dòng, thêm 11.000 ký tự và ngân sách tổ hợp 200 dòng / 12.500 ký tự; thêm `baseline/R12` (luật cứng có hook một bullet ≤ 2 dòng, mã hook, `` `core` plugin ``, cấm kèm ` → `) và `baseline/R13` (≤ 3 dòng nhấn mạnh mỗi tổ hợp, ba khoá); thêm `cli-wizard/R10` (`CLAUDE.md` template ≤ 35 dòng, mục `## Đặt chỉ dẫn ở đâu` và `## Bảo trì`). Mỗi R có `Nguồn:` trỏ `design.md` của request này; thêm dòng Lịch sử ngày gộp.
- [ ] **Step 2:** Đối chiếu khẳng định với code: liệt kê từng số, đường dẫn, tên mục vừa viết; grep/đọc file nguồn; ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task; dòng lệch thì sửa spec hoặc gắn `[Unverified]`.
- [ ] **Step 3:** Chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-04-claude-md-template/` → 0 cảnh báo (W10–W14 xanh).
- [ ] **Step 4:** Commit qua `git-workflow`: `docs(specs): record instruction template budgets`.

### Task 5: Phát hành và full suite
**Kind:** TOOLING
**TDD:** không — chỉ bump version và lock, không có hành vi mới
**Ước lượng:** 15'
**Phủ AC:** AC7.1, AC7.2, AC7.3
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/backend/.manifest.json`, `plugins/frontend/.manifest.json`, `plugins/data/.manifest.json` (chỉ những file `versions.mjs --lock` nêu)
- Modify: `plugins/_versions.lock.json`
- Test: `test/contract/60-versions.contract.mjs`

**Interfaces:**
- Consumes: mọi thay đổi Task 1–4
- Produces: không có

- [ ] **Step 1:** Chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock`. Lệnh từ chối → bump patch đúng các `.manifest.json` nó nêu, build và lock lại tới khi exit 0 (AC7.3).
- [ ] **Step 2:** Chạy `npm test` một lần → exit 0 (AC7.1); lặp lại kiểm AC7.2 của Task 3 trên đỉnh nhánh.
- [ ] **Step 3:** Commit qua `git-workflow`: `chore(release): bump versions for instruction template refactor`.
