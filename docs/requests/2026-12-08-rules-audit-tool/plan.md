# Rules Audit Tool Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Báo khi khối baseline trong `AGENTS.md` lệch template (`aip check` dùng hàm chung, SessionStart nhắc một dòng) và có `scripts/rules-audit.mjs` đo lại tuân thủ rule trên các project dùng aip.
**Architecture:** Hàm thuần `baselineStatus`/`baselineDigest` ở `cli/lib/managed-block.mjs` dùng chung cho `install.mjs` và `rules-audit`; adapter Claude sinh `hooks/baseline.json`; `session-start.mjs` tự băm khối của project (không import `cli/`) rồi so. `rules-audit.mjs` xuất hàm thuần và chạy CLI sau `import.meta.url` guard, theo mẫu `scripts/ledger-metrics.mjs`.
**Tech Stack:** Node.js 20+, ESM, zero dependency, `node:test` + `node:assert`.
**Spec:** design.md
**Requirement:** không có

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `cli/lib/managed-block.mjs` | thêm `baselineStatus`, `baselineDigest` (hàm thuần) | Task 1 |
| `cli/lib/install.mjs` | `baselineWarnings` gọi `baselineStatus` thay mã so khối riêng | Task 1 |
| `test/managed-block.test.mjs` | ca `baselineStatus`, `baselineDigest` | Task 1 |
| `adapters/claude/adapter.mjs` | sinh `plugins/core/hooks/baseline.json` | Task 2 |
| `core/hooks/scripts/session-start.mjs` | dòng cảnh báo khối baseline lệch, hàm băm riêng của hook | Task 3 |
| `test/contract/90-hooks.contract.mjs` | ca adapter `baseline.json`, ca SessionStart, ca parity băm hook với `managed-block` | Task 2, Task 3 |
| `core/.manifest.json` | bump version core | Task 3 |
| `plugins/_versions.lock.json` | lock sau bump | Task 3 |
| `scripts/rules-audit.mjs` | công cụ đo: quét transcript, gom project, git trailer, baseline, CLI | Task 4, Task 5, Task 6 |
| `test/rules-audit.test.mjs` | fixture + ca đếm | Task 4, Task 5, Task 6 |
| `package.json` | thêm `node test/rules-audit.test.mjs` vào chuỗi `test` | Task 6 |
| `docs/requests/2026-12-08-rules-audit-tool/design.md (mục Kết quả kiểm tay AC2.8)` | kết quả chạy thật so mục 7 báo cáo | Task 7 |
| `CLAUDE.md` | liệt kê lệnh `rules-audit`, ghi dòng baseline của `session-start` | Task 8 |

Không đổi: `core/agents/AGENTS.template.md`, `AGENTS.md`, `core/hooks/scripts/guard-bash.mjs`, `.claude/skills/aip-evolve/`, `evolution/`, `cli/lib/init.mjs`. Spec sống (`install-lifecycle/R14`, `hooks-gates/R26`) cập nhật ở bước kết thúc nhánh theo `## Ảnh hưởng spec` của design.

## Global Constraints
- Marker giữ nguyên văn: `<!-- AI-ENGINEERING:BEGIN AGENTS_BASELINE -->` và `<!-- AI-ENGINEERING:END AGENTS_BASELINE -->`; không ghi gì ngoài vùng giữa hai marker.
- `baselineStatus` trả đúng một trong `none`, `broken`, `current`, `stale`; so khối sau khi đổi `\r\n` thành `\n`, vùng so = từ đầu `BEGIN` tới hết `END`.
- `baseline.json` có đúng dạng `{ "sha256": "<hex 64 ký tự>" }`, đặt ở `plugins/core/hooks/baseline.json`; băm = sha256 của khối template đã chuẩn hoá.
- Dòng SessionStart, nguyên văn: `aip: khối baseline trong AGENTS.md khác bản của plugin core; chạy "aip init" (nếu plugin cũ hơn, "aip update" trước).` (≤ 220 ký tự). Đứng sau dòng báo mode, trước `BOOTSTRAP`; chỉ ở `startup`/`clear`/`compact`; `bootstrapInject:false` tắt; không thêm khoá `aip-gate.json`; fail-open, không ghi file.
- `BOOTSTRAP` giữ ≤ 1200 ký tự; tổng `additionalContext` ≤ 9000.
- `rules-audit.mjs`: cờ `--since <yyyy-mm-dd|N>` (dùng `parseSince` của `cli/lib/transcript-usage.mjs`, mặc định 30 ngày), `--project <đường dẫn>`, `--anon`, `--md`, `--author <tên>` (mặc định `git config user.name`), `--claude-dir <thư mục>` (mặc định `~/.claude`), `--help`.
- Nhãn baseline của project: `no-agents` (không có `AGENTS.md`), `no-block`, `broken`, `current`, `stale`; kèm cờ `importsAgents` từ `importsAgentsMd`.
- Rule 8 đã nạp khi văn bản các attachment `type:"instructions"` chứa một trong: `One Bash command per call`, `Một lệnh Bash`, `Không nối lệnh bằng`.
- Đếm `&&`: lệnh `Bash`, sau khi thay nội dung heredoc bằng `<<HEREDOC` và bỏ chuỗi trong `'…'` hoặc `"…"`; bốn ô nạp/chưa nạp × chính/subagent, mỗi ô `{ total, chain }`.
- Skill-first: chỉ phiên chính có hành động (tool_use `Edit`, `Write`, `MultiEdit`, `NotebookEdit`, hoặc lệnh `Bash` chứa `git commit`); đạt nếu có tool_use `Skill` trước hành động đầu; in `{ applicable, passed }`.
- Trailer: `git log --since=<mốc> --author=<tên> --no-merges`, chỉ dòng bắt đầu bằng `Co-Authored-By:` (không phân biệt hoa thường); chia `before`/`after` quanh ngày `2026-11-24`.
- Đầu ra chỉ gồm số đếm, nhãn và tên project (hoặc `p1..pN` khi `--anon`); không đường dẫn, không chuỗi từ transcript. Không ghi file, không import `node:http`, `node:https`, `node:net`, `node:dns`; `git` chỉ chạy `log`, `rev-parse`, `config`. Thiếu `<claude-dir>/projects` hoặc không có project: exit 1, lý do ra stderr.
- Commit: gọi skill `core:git-workflow` trước commit đầu, header tiếng Anh dạng `type(scope): summary`, body tiếng Việt, `git commit -F`, không `Co-Authored-By`, không push, không merge. Mỗi lệnh Bash một lệnh, không `&&`. Xoá thư mục tạm của test bằng `fs.rmSync`, không `rm -rf`.

## Review Focus
- `&&` nằm trong chuỗi nháy hoặc heredoc bị đếm nhầm: ca AC2.1 ở Task 4 (`test/rules-audit.test.mjs`).
- Hook nhắc nhầm khi `AGENTS.md` là symlink hoặc thiếu `baseline.json`, hoặc hỏng thứ tự `BOOTSTRAP`: ca AC1.5 và ca `startsWith(bootstrap)` ở Task 3 (`test/contract/90-hooks.contract.mjs`).
- Băm của hook lệch băm của `baselineDigest` do CRLF: ca parity trên template thật ở Task 3.
- `--anon` rò đường dẫn hoặc tên repo con qua `--md`: ca AC2.5 ở Task 6 (`test/rules-audit.test.mjs`).
- Worktree không gom về project gốc, hoặc so tên đường dẫn Windows sai hoa/thường: ca AC2.5 ở Task 5.

### Task 1: baselineStatus và baselineDigest dùng chung
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20 phút
**Phủ AC:** AC1.1, AC1.2, AC1.6
**Files:**
- Modify: `cli/lib/managed-block.mjs`
- Modify: `cli/lib/install.mjs`
- Test: `test/managed-block.test.mjs`

**Interfaces:**
- Consumes: `extractBaselineBlock(templateText)`, `BEGIN`, `END` có sẵn ở `cli/lib/managed-block.mjs`
- Produces: `baselineStatus(agentsText, templateBlock)` trả `'none' | 'broken' | 'current' | 'stale'`; `baselineDigest(templateBlock)` trả sha256 hex của khối chuẩn hoá `\r\n` → `\n`

- [ ] **Step 1:** Trong `test/managed-block.test.mjs` thêm ca `AC1.1` cho `baselineStatus`: khối khớp (cả bản `\r\n`) → `current`; khối khác (vd khối cũ thiếu một dòng) → `stale`; không marker → `none`; thiếu `END` hoặc `END` trước `BEGIN` → `broken`. Thêm ca `baselineDigest`: cùng giá trị cho khối `\n` và `\r\n`, khác giá trị khi khối đổi một ký tự. Chạy `node test/managed-block.test.mjs`, đỏ (hàm chưa có).
- [ ] **Step 2:** Viết `baselineStatus` và `baselineDigest` trong `cli/lib/managed-block.mjs` (dùng `node:crypto`); chạy lại, xanh.
- [ ] **Step 3:** Đổi `baselineWarnings` trong `cli/lib/install.mjs` để gọi `baselineStatus` (cho `AGENTS.md` project và `CLAUDE.md`/file global; bỏ hàm `region` và phép so riêng ở dòng ~876). Câu cảnh báo giữ nguyên chữ. Chạy `node test/install.test.mjs`, `node test/init.test.mjs` và `node test/managed-block.test.mjs`; cả ba xanh, không sửa kỳ vọng nào của test cũ (AC1.2, AC1.6).
- [ ] **Step 4:** Commit qua `core:git-workflow` (`feat(cli): share baseline status check between check and tools`).

### Task 2: build sinh baseline.json
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 15 phút
**Phủ AC:** AC1.3
**Files:**
- Modify: `adapters/claude/adapter.mjs`
- Test: `test/contract/90-hooks.contract.mjs`

**Interfaces:**
- Consumes: `baselineDigest(templateBlock)` và `extractBaselineBlock(templateText)` của `cli/lib/managed-block.mjs`
- Produces: file build `plugins/core/hooks/baseline.json` có dạng `{ "sha256": "<hex>" }`

- [ ] **Step 1:** Cạnh ca `adapter: sinh scope-lock.json từ writeScope` (dòng ~162 của `test/contract/90-hooks.contract.mjs`) thêm ca `AC1.3`: entry `plugins/core/hooks/baseline.json` có `sha256` bằng `baselineDigest(extractBaselineBlock(<core/agents/AGENTS.template.md>))`. Chạy `node test/validate.mjs --only hooks`, đỏ.
- [ ] **Step 2:** Trong `adapter.mjs`, sau entry `scope-lock.json` thêm entry `baseline.json` (chỉ khi `core.hooksDir`), đọc template từ `core/agents/AGENTS.template.md`; entry đứng sau `copyDir` của hooks như chú thích hiện có. Chạy lại ca, xanh.
- [ ] **Step 3:** Chạy `npm run build` rồi kiểm `build/claude/plugins/core/hooks/baseline.json` tồn tại, 64 ký tự hex. Commit qua `core:git-workflow` (`feat(core): emit baseline digest for session-start`).

### Task 3: SessionStart nhắc khối baseline lệch
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30 phút
**Phủ AC:** AC1.4, AC1.5
**Files:**
- Modify: `core/hooks/scripts/session-start.mjs`
- Modify: `core/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/contract/90-hooks.contract.mjs`

**Interfaces:**
- Consumes: file `hooks/baseline.json` cạnh `scripts/` (Task 2); `gitInfo(cwd, d)` có sẵn trong hook
- Produces: dòng cảnh báo nguyên văn ở Global Constraints trong `additionalContext`; hàm `baselineDigestOf(text)` xuất từ hook để test parity (hook không import `cli/`)

- [ ] **Step 1:** Trong `test/contract/90-hooks.contract.mjs` (khối SessionStart dùng `fake(files, cfg)`) thêm các ca đỏ, mỗi ca dùng `fake` tiêm `baseline.json` và `AGENTS.md`: (a) `startup`/`clear`/`compact` với khối lệch → đúng một dòng chứa `aip init`, ≤ 220 ký tự, đứng sau dòng mode và trước `BOOTSTRAP`, tổng ≤ 9000 khi cộng handoff dài (AC1.4); (b) im lặng và đầu ra y hệt khi: khối khớp, không có khối, marker hỏng, `AGENTS.md` là symlink (tiêm `isLink`), không có `AGENTS.md`, thiếu `baseline.json`, `bootstrapInject:false`, source `resume` (AC1.5); (c) parity: `baselineDigestOf` của hook trên `core/agents/AGENTS.template.md` thật (bản `\n` và bản `\r\n`) bằng `baselineDigest(extractBaselineBlock(...))`. Chạy `node test/validate.mjs --only hooks`, đỏ.
- [ ] **Step 2:** Sửa `session-start.mjs`: thêm `baselineDigestOf` (tách vùng giữa marker, chuẩn hoá `\r\n`, sha256 bằng `node:crypto`), hàm `baselineLine(cwd, d)` đọc `baseline.json` cạnh script (đường dẫn qua `import.meta.url`, ghi đè được bằng dep để test) và `AGENTS.md` ở `gitInfo(cwd, d)?.top ?? cwd`; thêm dep `isLink` (mặc định `lstatSync(...).isSymbolicLink()`, lỗi → coi là không phải link). Mọi lỗi → `null`. Trong `decide` thêm dòng sau `modeNote`, trước `BOOTSTRAP`, trong khối `if (boot)`; trừ độ dài vào `room` như `modeNote`. Chạy lại ca, xanh; chạy cả ca `startsWith(bootstrap)` hiện có.
- [ ] **Step 3:** Bump `core/.manifest.json` (minor, vì hook đổi hành vi), `npm run build`, rồi `node cli/lib/versions.mjs --lock`. Chạy `node test/validate.mjs --build`, xanh.
- [ ] **Step 4:** Commit qua `core:git-workflow` (`feat(core): warn at session start when baseline block differs`).

### Task 4: rules-audit — đếm từ transcript
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30 phút
**Phủ AC:** AC2.1, AC2.2
**Files:**
- Create: `scripts/rules-audit.mjs`
- Create: `test/rules-audit.test.mjs`
- Test: `test/rules-audit.test.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `countChain(command)` trả boolean (có `&&` thật); `analyzeSession(lines, { sidechain })` trả `{ rule8Loaded, bash: { total, chain }, skillFirst: 'applicable-passed' | 'applicable-failed' | 'na' }`; `aggregate(sessions)` trả bốn ô `&&` và `{ applicable, passed }`

- [ ] **Step 1:** Tạo `test/rules-audit.test.mjs` với helper dựng fixture JSONL nhỏ trong thư mục tạm (`os.tmpdir()`, dọn bằng `fs.rmSync`). Ca `AC2.1`: một phiên chính có attachment `instructions` chứa `One Bash command per call` và ba lệnh Bash (`a && b`, `echo "x && y"`, heredoc chứa `&&`), một phiên chính không nạp rule với `a && b`, một file subagent nạp rule với `a && b` → bốn ô đúng số đã biết (nạp/chính 3 lệnh 1 `&&`; chưa nạp/chính 1/1; nạp/sub 1/1; chưa nạp/sub 0/0). Ca `AC2.2`: Skill trước Edit → passed, Edit trước Skill → failed, phiên chỉ Read → không tính; tổng `{ applicable: 2, passed: 1 }`. Chạy `node test/rules-audit.test.mjs`, đỏ.
- [ ] **Step 2:** Tạo `scripts/rules-audit.mjs` (shebang, chú thích mục đích 2–3 dòng, `import.meta.url` guard cho CLI) với `countChain`, `analyzeSession`, `aggregate`; chuẩn hoá chuỗi/heredoc theo Global Constraints. Chạy lại, xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow` (`feat(scripts): count chained Bash and skill-first per session`).

### Task 5: rules-audit — project, trailer, baseline
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30 phút
**Phủ AC:** AC2.3, AC2.4, AC2.5
**Files:**
- Modify: `scripts/rules-audit.mjs`
- Test: `test/rules-audit.test.mjs`

**Interfaces:**
- Consumes: `analyzeSession`, `aggregate` (Task 4); `baselineStatus(agentsText, templateBlock)`, `extractBaselineBlock(templateText)`, `importsAgentsMd(text)` của `cli/lib/managed-block.mjs`; `parseSince(value, nowMs)` của `cli/lib/transcript-usage.mjs`
- Produces: `discoverProjects({ claudeDir, sinceMs, only })` trả danh sách `{ path, sessionFiles[] }` đã gom worktree về gốc; `trailerCounts(repoPaths, { sinceDate, author })` trả `{ before, after, commits }`; `baselineOf(projectPath, templateBlock)` trả `{ status, importsAgents }`

- [ ] **Step 1:** Thêm ca đỏ vào `test/rules-audit.test.mjs`. `AC2.3`: repo git fixture (tạo bằng `git init` trong thư mục tạm, commit với `GIT_AUTHOR_DATE`/`GIT_COMMITTER_DATE` cố định) có commit trailer thật trước và sau `2026-11-24`, commit nhắc chữ `Co-Authored-By` giữa thân và commit sạch → chỉ trailer thật được đếm, đúng bên. `AC2.4`: bốn project fixture (khối khớp, khối cũ, không khối, không `AGENTS.md`) × có/không import `@AGENTS.md` → `status` và `importsAgents` đúng. `AC2.5`: hai thư mục transcript, một thuộc worktree `<gốc>/.claude/worktrees/x` → gom về gốc; `only` chỉ lấy project đó; `sinceMs` bỏ file cũ (đặt mtime bằng `fs.utimesSync`). Chạy, đỏ.
- [ ] **Step 2:** Viết `discoverProjects` (đọc `cwd` từ transcript, quy worktree về gốc, so đường dẫn không phân biệt hoa/thường trên `win32`, bỏ thư mục tạm/scratchpad và project không còn trên đĩa, nhận project dùng aip theo dấu trong 400 dòng đầu hoặc `AGENTS.md` có marker), `trailerCounts` (repo = project nếu có `.git`, ngược lại thư mục con cấp 1–2 có `.git`; chỉ `git log`), `baselineOf`. Chạy lại, xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow` (`feat(scripts): discover aip projects, trailers and baseline status`).

### Task 6: rules-audit — CLI, đầu ra, chỉ đọc
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25 phút
**Phủ AC:** AC2.5, AC2.6, AC2.7
**Files:**
- Modify: `scripts/rules-audit.mjs`
- Modify: `package.json`
- Test: `test/rules-audit.test.mjs`

**Interfaces:**
- Consumes: `discoverProjects`, `analyzeSession`, `aggregate`, `trailerCounts`, `baselineOf` (Task 4, Task 5)
- Produces: lệnh `node scripts/rules-audit.mjs [--since] [--project] [--anon] [--md] [--author] [--claude-dir] [--help]`; JSON `{ window, projects, totals }`; hàm `render(report, { md, anon })`

- [ ] **Step 1:** Thêm ca đỏ chạy CLI bằng `child_process.spawnSync(process.execPath, …)` với `--claude-dir` trỏ fixture. `AC2.5` (phần `--anon`): không có tên hay đường dẫn project nào xuất hiện trong stdout JSON và `--md` (tìm chuỗi), tên thay bằng `p1..pN`. `AC2.6`: băm toàn cây fixture trước và sau mọi chế độ bằng nhau; đọc mã nguồn `scripts/rules-audit.mjs` và khẳng định không chứa `node:http`, `node:https`, `node:net`, `node:dns`, và mọi lời gọi `git` chỉ dùng `log`, `rev-parse`, `config`; thiếu `projects` → exit 1 kèm stderr. `AC2.7`: `--help` có các mục heuristic và hạn chế (liệt kê ở design: `&&` không parse shell, skill-first mức phiên, project dùng aip gồm bootstrap, tác giả git, ba mẫu rule 8, gom worktree, tương quan, không đo R2/push/bí mật/rm/test/ngôn ngữ); `--md` có bảng tiếng Việt đủ bốn chỉ số. Chạy, đỏ.
- [ ] **Step 2:** Viết phân tích cờ, `render`, nội dung `--help` và nhánh lỗi trong `rules-audit.mjs`; thêm `node test/rules-audit.test.mjs` vào cuối chuỗi `test` trong `package.json`. Chạy `node test/rules-audit.test.mjs`, xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow` (`feat(scripts): add rules-audit CLI with anon and markdown output`).

### Task 7: chạy thật và so mục 7 báo cáo
**Kind:** TOOLING
**TDD:** không — kiểm trên dữ liệu thật của máy, không có logic mới
**Ước lượng:** 15 phút
**Phủ AC:** AC2.8
**Files:**
- Create: `docs/requests/2026-12-08-rules-audit-tool/design.md (mục Kết quả kiểm tay AC2.8)`
- Modify: `test/rules-audit.test.mjs` (chỉ thêm một dòng chú thích nêu AC2.8 kiểm tay)
- Test: `test/rules-audit.test.mjs`

**Interfaces:**
- Consumes: lệnh `node scripts/rules-audit.mjs` (Task 6)
- Produces: không có

- [ ] **Step 1:** Chạy `node scripts/rules-audit.mjs --md --since 2026-11-04 --anon` (có thể chạy nền, ghi thời gian chạy). Đọc `report.md` mục 7 (`E:\Mine\AI\ai-engineering-platform\.aip\runs\project-rules-audit\report.md`).
- [ ] **Step 2:** Ghi mục "Kết quả kiểm tay AC2.8" của design.md: bảng `chỉ số | mục 7 | công cụ | chênh lệch và lý do` cho số project dùng aip, `&&` nạp/chưa nạp (phiên chính và subagent), R8 đạt/áp dụng, tổng trailer trước và sau 11-24, số project theo tình trạng baseline. Chênh lệch nêu rõ, nhãn `[Inference]` cho nguyên nhân chưa kiểm; không sửa số để khớp. Không đưa đường dẫn project vào file (dùng `--anon`).
- [ ] **Step 3:** Thêm vào `test/rules-audit.test.mjs` một dòng chú thích `// AC2.8: kiểm tay trên dữ liệu thật, kết quả ở docs/requests/2026-12-08-rules-audit-tool/design.md (mục Kết quả kiểm tay AC2.8)` (không thêm ca test).
- [ ] **Step 4:** Commit qua `core:git-workflow` (`docs(requests): record rules-audit comparison with section 7`).

### Task 8: cập nhật CLAUDE.md
**Kind:** DOCS
**Ước lượng:** 10 phút
**Phủ AC:** AC1.4, AC2.7
**Files:**
- Modify: `CLAUDE.md`
- Test: `test/validate.mjs`

**Interfaces:**
- Consumes: hành vi của Task 3 và Task 6
- Produces: không có

- [ ] **Step 1:** Trong mục `## Commands` của `CLAUDE.md` thêm một dòng cho `node scripts/rules-audit.mjs [--since <ngày|N>] [--project <đường dẫn>] [--anon] [--md]` (chỉ đọc, đo tuân thủ rule từ transcript, `git log` và khối baseline); thêm `rules-audit` vào danh sách test của dòng `npm test`. Trong đoạn mô tả hooks, câu về `session-start.mjs` thêm: khi khối baseline trong `AGENTS.md` khác `hooks/baseline.json` do build sinh thì thêm một dòng nhắc `aip init`, cùng nhóm `bootstrapInject`.
- [ ] **Step 2:** Đối chiếu khẳng định với code, ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task: tên cờ, tên file `baseline.json`, nhóm `bootstrapInject`, chuỗi test trong `package.json`. Dòng `lệch` thì sửa docs.
- [ ] **Step 3:** Chạy `node test/validate.mjs --build`, xanh. Commit qua `core:git-workflow` (`docs(claude-md): document rules-audit and baseline notice`).
