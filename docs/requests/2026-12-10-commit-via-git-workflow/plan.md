# Commit Via Git-Workflow Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** `guard-bash` deny `git commit`/`merge`/`revert`/`cherry-pick` khi phiên hoặc subagent chưa gọi Skill `core:git-workflow` kể từ lần compact/clear gần nhất; dấu ghi bằng hook `PreToolUse` matcher `Skill` và `UserPromptExpansion`, xoá ở `session-start`.
**Architecture:** Script mới `core/hooks/scripts/mark-git-workflow.mjs` vừa là hook ghi dấu vừa export hàm đường dẫn dấu; `guard-bash.mjs` và `session-start.mjs` import hàm đó. Dấu là file rỗng trong `os.tmpdir()`, ngoài cây làm việc.
**Tech Stack:** Node ESM zero-dep (`node:fs`, `node:os`, `node:path`, `node:crypto`), `test/contract/*.contract.mjs`, `test/content/*.pin.mjs`, `cli/lib/versions.mjs`.
**Spec:** design.md
**Requirement:** requirement.md
**Kiểm thử:** TDD

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/hooks/scripts/mark-git-workflow.mjs` (mới) | export `markDir`, `markFile`, `hasMark`; hook ghi dấu khi chạy trực tiếp | Task 1 |
| `core/hooks/hooks.json` | đăng ký `PreToolUse` matcher `Skill` và `UserPromptExpansion` matcher `^(core:)?git-workflow$` | Task 1 |
| `cli/lib/conventions.mjs` | thêm `UserPromptExpansion` vào `HOOK_EVENTS` để `checkHooksJson` nhận sự kiện mới | Task 1 |
| `core/hooks/scripts/guard-bash.mjs` | hàm cổng `gitWorkflowDeny` gọi trong `decide()`, seam `hasMark`; sửa comment dòng 1865 | Task 2 |
| `core/hooks/scripts/session-start.mjs` | xoá dấu khi `source` là `compact`/`clear`; câu `BOOTSTRAP` nêu cổng, ≤ 1200 ký tự | Task 3 |
| `test/contract/99-git-workflow-gate.contract.mjs` (mới) | contract R1–R4, R6, AC5.1, AC5.3 | Task 1, Task 2, Task 3 |
| `docs/aip-gate.md`, `docs/aip-gate_VI.md` | mục nêu cổng, lối thoát `open`, gọi lại sau compact | Task 4 |
| `CLAUDE.md` | một câu trong đoạn **Hooks** về `mark-git-workflow.mjs` và cổng | Task 4 |
| `core/skills/git-workflow/SKILL.md` | một dòng ở `## Ranh giới an toàn` nêu cổng hook | Task 4 |
| `test/content/65-git-workflow-gate.pin.mjs` (mới) | pin AC5.2 | Task 4 |
| `core/.manifest.json`, `plugins/_versions.lock.json` | bump version, lock sau build | Task 5 |

Lệch nhỏ so với design: design ghi pin `test/content/41-git-workflow-gate.pin.mjs`, nhưng tiền tố 41 đã có file; plan dùng 65 (số kế tiếp).

## Global Constraints
- Đường dẫn dấu (nguyên văn design): `<os.tmpdir()>/aip-git-workflow/<sha256(session_id)>/<agentKey>`, `agentKey` = `main` khi không có `agent_id`, ngược lại `sha256(agent_id)`; dấu là file rỗng. `sha256` là hex của `node:crypto`.
- Khớp skill: `tool_input.skill` khớp `^(?:[^:]+:)?git-workflow$`. Matcher `UserPromptExpansion`: `^(core:)?git-workflow$`; khớp sự kiện là ghi dấu `main`, không đọc trường tên lệnh.
- Lệnh con bị cổng: `commit`, `merge`, `revert`, `cherry-pick`. Cờ thoát không bị cổng: `--abort`, `--quit`, `--skip`. `--continue` vẫn bị cổng. Không gồm `rebase`, `commit-tree`, `am`.
- Lý do deny (nguyên văn): `Lệnh tạo commit mà phiên chưa gọi skill core:git-workflow (sau compact phải gọi lại). Mở: gọi công cụ Skill \`core:git-workflow\` rồi chạy lại, hoặc người dùng chạy \`aip mode open\`.`
- Thứ tự trong `decide()`: sau `commitDeny`, trước nhánh `effMode() === 'open'` trả sớm; cổng tự kiểm `effMode() === 'open'` → bỏ qua. Thiếu `session_id` → bỏ qua. Mọi lỗi trong cổng → bỏ qua (fail-open).
- Không thêm khoá cấu hình trong `aip-gate.json`. Không ghi vào cây làm việc. Không đổi kết quả `decide()` của mọi đầu vào cũ không có `session_id`.
- Test dùng `session_id` ngẫu nhiên (`crypto.randomUUID()`) và xoá `markDir(sid)` trong `finally`; không dùng biến môi trường để đổi thư mục dấu.
- Câu `BOOTSTRAP` ≤ 1200 ký tự runtime, giữ cụm `core:git-workflow` và `using-aip`.
- Version core: `1.47.4` → `1.48.0` (`calc: 47 + 1 = 48`); master đã bump thì tính lại theo minor master + 1.
- Lệnh kiểm `[giả định: repo chưa có project-knowledge/quality-bar.md]`: `node test/validate.mjs --only <tên>`, `npm run build`, `node cli/lib/versions.mjs --lock`, `npm test`.
- Baseline đã biết: `npm test` ở checkout chính đỏ đúng một ca có sẵn `P4e AC1.3: Grep glob bí mật phụ thuộc full hiệu lực` do `.claude/aip-gate.json` cục bộ đặt `mode: full`; không tính là lỗi của task. AC7.1 chạy ở clone sạch.
- Commit qua Skill `core:git-workflow`, `git commit -F <file>`, header tiếng Anh, body tiếng Việt có dấu, không dòng `Co-Authored-By`. UTF-8 không BOM, LF. Mỗi lệnh Bash một lệnh, không `&&`.

## Review Focus
- `git -C <dir> commit` và `cd <dir> && git commit` trong một lệnh chuỗi: Task 2, ca AC1.4 trong contract 99.
- Chuỗi trong nháy chứa `git commit` (`echo "git commit -m x"`), và `commit-tree`: Task 2, ca AC1.5.
- Subagent dùng nhầm dấu `main`: Task 2, ca AC2.1.
- `source: "resume"` không được xoá dấu: Task 3, ca AC4.2.
- Matcher `Skill` có thật sự chạy trên phiên Claude Code (S1): Task 1, Step 5 smoke; sai thì dừng theo loại dừng "kết quả chạy thật bác giả định G1".

## Cảnh báo dự kiến trước khi code
`check-request.mjs` lúc duyệt plan báo W9 cho `test/contract/99-git-workflow-gate.contract.mjs`, `test/content/65-git-workflow-gate.pin.mjs` (Task 1, Task 4 tạo) và W7 cho các AC chưa có test nhắc ID. Sau Task 5 không còn W7, W9 nào.

## Task

### Task 1: Hook ghi dấu và đăng ký
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC3.1, AC3.2, AC3.3, AC3.4, AC5.1
**Files:**
- Create: `core/hooks/scripts/mark-git-workflow.mjs`
- Modify: `core/hooks/hooks.json`
- Modify: `cli/lib/conventions.mjs`
- Test: `test/contract/99-git-workflow-gate.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `markDir(sessionId: string): string`, `markFile(sessionId: string, agentId?: string): string`, `hasMark(sessionId: string, agentId?: string): boolean` (export của `core/hooks/scripts/mark-git-workflow.mjs`); file test `test/contract/99-git-workflow-gate.contract.mjs` (khung `export default async function run({ ok, ctx })`, Task 2 và Task 3 thêm ca)

- [ ] **Step 1:** Tạo contract 99 theo khung của `99-bash-chain-warn.contract.mjs`. Ca: spawn `node mark-git-workflow.mjs` với stdin `PreToolUse`/`Skill` cho `core:git-workflow` và `git-workflow` → `hasMark(sid)` đúng; có `agent_id: "A"` → `hasMark(sid, "A")` đúng, `hasMark(sid)` sai; `core:git-worktree`, `x:git-workflow-extra`, `git-workflow-extra` → không dấu (AC3.1). Stdin `hook_event_name: "UserPromptExpansion"` có `session_id` → dấu `main` (AC3.2). Stdin hỏng, thiếu `session_id` → exit 0, stdout và stderr rỗng (AC3.3). Chạy trong repo git tạm sạch → `git status --porcelain` rỗng sau hook (AC3.4). `hooks.json`: `PreToolUse` có nhóm matcher `Skill` gọi `mark-git-workflow.mjs` timeout 10, `UserPromptExpansion` có matcher `^(core:)?git-workflow$` cùng script, `SessionStart` không đổi; `checkHooksJson` trên file không lỗi (AC5.1). Message mang ID AC. Chạy `node test/validate.mjs --only git-workflow-gate`, thấy đỏ.
- [ ] **Step 2:** Viết `mark-git-workflow.mjs`: ba hàm export theo Global Constraints; `main()` đọc stdin (bỏ BOM), ghi dấu bằng `mkdirSync(recursive)` + `writeFileSync(file, '')`; khối chạy trực tiếp theo mẫu cuối `guard-bash.mjs` (try/catch nuốt lỗi, `process.exitCode = 0`, không in gì). `hasMark` dùng `existsSync`.
- [ ] **Step 3:** Thêm hai mục vào `hooks.json` (mẫu ở design mục 5) và `UserPromptExpansion` vào `HOOK_EVENTS` của `cli/lib/conventions.mjs`. Chạy lại lệnh Step 1, thấy xanh; chạy `node test/validate.mjs --only hooks`, thấy xanh (trừ ca baseline P4e).
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `feat(hooks): record git-workflow skill calls as session marks`.
- [ ] **Step 5:** Smoke S1 trên phiên thật: `npm run build`, rồi chạy một phiên headless `claude -p` nạp plugin `core` từ `build/claude` (cờ nạp plugin dò bằng `claude --help`, không cài vào `~/.claude`), prompt yêu cầu gọi Skill `core:git-workflow` rồi dừng, `--max-turns 3`. Kiểm thư mục `<os.tmpdir()>/aip-git-workflow/` có dấu mới. Tốn một lượt model nhỏ (nêu ở G2). Không có dấu → dừng, hỏi người dùng (giả định G1 bị bác); không chạy được headless → ghi `Ruling:` kèm lý do, smoke dời sang G3 như rủi ro.

### Task 2: Cổng trong guard-bash
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC1.5, AC1.6, AC1.7, AC2.1, AC2.2, AC6.1, AC6.2
**Files:**
- Modify: `core/hooks/scripts/guard-bash.mjs`
- Test: `test/contract/99-git-workflow-gate.contract.mjs`

**Interfaces:**
- Consumes: `hasMark(sessionId: string, agentId?: string): boolean`, `test/contract/99-git-workflow-gate.contract.mjs`
- Produces: tuỳ chọn `hasMark` trong tham số thứ hai của `decide(input, { …, hasMark })` (mặc định là hàm export của `mark-git-workflow.mjs`)

- [ ] **Step 1:** Thêm ca vào contract 99, gọi `decide()` trực tiếp với `session_id` ngẫu nhiên và `currentBranch` stub `feature/x`: AC1.1 (deny, lý do chứa `core:git-workflow`, kèm một ca spawn hook thật kiểm stdout JSON và exit 0); AC1.2 (có dấu `main` → không deny vì cổng; message có `Co-Authored-By` vẫn deny); AC1.3 (bốn lệnh deny, bốn lệnh thoát không deny); AC1.4 (`git -C <dir> commit`, `cd <dir> && git commit`, cả `tool_name: "PowerShell"`); AC1.5 (năm lệnh không deny); AC1.6 (seam `config`/`reader` cho `mode: open` + `permission_mode: bypassPermissions` → không deny; `guarded`, `confined` → deny); AC1.7 (thiếu `session_id` → không deny; seam `hasMark` ném lỗi → không deny); AC2.1, AC2.2 (dấu theo `agent_id`); AC6.1 (`currentBranch` stub đếm lời gọi: ca có dấu gọi bằng đúng số lần của cùng lệnh không có `session_id`); AC6.2 (seam ném lỗi → `decide()` vẫn trả quyết định của kiểm khác, vd `Co-Authored-By` deny). Chạy `node test/validate.mjs --only git-workflow-gate`, thấy đỏ.
- [ ] **Step 2:** Viết `gitWorkflowDeny` theo design mục 3 (tách lệnh bằng cùng đường `withDirs(expandShells(segs), cwd, msys)` mà `commitDeny` dùng, lọc `gc.sub` và cờ thoát sau `gc.i`), gọi ngay sau `commitDeny` trong `decide()`; thêm `hasMark` vào tham số tuỳ chọn. Sửa comment dòng 1865 mô tả đúng hai kiểm. Chạy lại lệnh Step 1, thấy xanh.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only hooks` và `node test/validate.mjs --only permission-modes`, thấy xanh (trừ ca baseline P4e).
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `feat(hooks): deny commits from sessions without git-workflow skill`.

### Task 3: Xoá dấu khi compact/clear và câu bootstrap
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC4.1, AC4.2, AC4.3, AC5.3
**Files:**
- Modify: `core/hooks/scripts/session-start.mjs`
- Test: `test/contract/99-git-workflow-gate.contract.mjs`

**Interfaces:**
- Consumes: `markDir(sessionId: string): string`, `hasMark(sessionId: string, agentId?: string): boolean`, `test/contract/99-git-workflow-gate.contract.mjs`
- Produces: không có

- [ ] **Step 1:** Thêm ca vào contract 99, spawn `session-start.mjs` với `cwd` tạm ngoài git: tạo dấu `main` và `A` rồi `source: "compact"` và `"clear"` → cả hai mất, `decide()` cho `git commit -F m.txt` deny (AC4.1); `"startup"`, `"resume"` → dấu còn (AC4.2); `"compact"` khi không có thư mục dấu → exit 0, stderr rỗng (AC4.3); đầu ra `startup` chứa `core:git-workflow`, độ dài bootstrap ≤ 1200 (AC5.3). Chạy `node test/validate.mjs --only git-workflow-gate`, thấy đỏ.
- [ ] **Step 2:** Trong nhánh `source` của `session-start.mjs` (khoảng dòng 276–280), khi `source` là `compact`/`clear` và có `session_id`: `rmSync(markDir(sid), { recursive: true, force: true })` trong `try`. Sửa câu `BOOTSTRAP` (dòng 30): thêm mệnh đề ngắn "hook chặn commit khi chưa gọi; sau compact gọi lại", bù bằng cách rút chữ chỗ khác để ≤ 1200. Chạy lại lệnh Step 1, thấy xanh; chạy `node test/validate.mjs --only hooks`, thấy xanh (ca AC1.1 bootstrap ≤ 1200 của contract 90).
- [ ] **Step 3:** Commit qua `core:git-workflow`, header `feat(hooks): clear git-workflow marks on compact and clear`.

### Task 4: Tài liệu cổng
**Kind:** DOCS
**TDD:** không — task chỉ sửa văn bản, pin nội dung viết cùng task
**Ước lượng:** 20'
**Phủ AC:** AC5.2
**Files:**
- Modify: `docs/aip-gate.md`
- Modify: `docs/aip-gate_VI.md`
- Modify: `CLAUDE.md`
- Modify: `core/skills/git-workflow/SKILL.md`
- Test: `test/content/65-git-workflow-gate.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Tạo pin 65 (khung `export default async function run({ ok, ctx })`): mỗi file trong `**Files:**` (trừ pin) chứa `core:git-workflow`, chữ `open` gắn với cổng, và ý gọi lại sau compact (`compact`); `CLAUDE.md` đoạn **Hooks** chứa `mark-git-workflow.mjs`. Message `AC5.2`. Chạy `node test/validate.mjs --only git-workflow-gate`, thấy đỏ.
- [ ] **Step 2:** Viết: `aip-gate.md`/`_VI.md` một mục ngắn (cổng chặn lệnh nào, dấu ở đâu, `open` bỏ cổng, gọi lại sau compact/clear); `CLAUDE.md` một câu chèn vào đoạn **Hooks**, không viết lại đoạn; `git-workflow/SKILL.md` một dòng ở `## Ranh giới an toàn`. Tiếng Việt cho `_VI.md` và skill, tiếng Anh cho `aip-gate.md` và `CLAUDE.md` theo ngôn ngữ hiện có của file.
- [ ] **Step 3:** Đối chiếu khẳng định với code (mục "Task DOCS" của plan-structure): bảng `khẳng định → file:line → khớp|lệch` cho tên lệnh con, cờ thoát, đường dẫn dấu, matcher, `source`. Dòng `lệch` sửa docs.
- [ ] **Step 4:** Chạy lại lệnh Step 1, thấy xanh; chạy `node test/validate.mjs --only references`, thấy xanh.
- [ ] **Step 5:** Commit qua `core:git-workflow`, header `docs(hooks): document git-workflow commit gate`.

### Task 5: Version và lock
**Kind:** TOOLING
**TDD:** không — chỉ bump version và sinh lock; contract `versions` hiện có là bài kiểm
**Ước lượng:** 15'
**Phủ AC:** AC7.1
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/contract/60-versions.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Bump `core/.manifest.json` theo Global Constraints. Chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock`, thấy exit 0.
- [ ] **Step 2:** Chạy `node test/validate.mjs --only versions`, thấy xanh. Chạy `npm test` ở checkout chính, đỏ tối đa ca baseline P4e.
- [ ] **Step 3:** Clone sạch: `git clone` nhánh vào thư mục trong scratchpad, chạy `npm test` ở đó, thấy exit 0; ghi số pass vào ledger. Dọn clone bằng `fs.rmSync` của Node.
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `chore(core): bump version for git-workflow commit gate`.
