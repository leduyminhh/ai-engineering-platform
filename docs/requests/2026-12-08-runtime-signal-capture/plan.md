# Runtime Signal Capture Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Ở bước tự rà soát, script chỉ đọc lọc tín hiệu ngắt, từ chối, câu sửa và tự nhận sai từ transcript Claude Code của request, lọc bí mật, đưa cho grader chấm thành incident `origin: runtime`; thêm dòng ledger `Sự cố:` và lệnh `--incidents`.
**Architecture:** Hai script mới trong `core/skills/plan-execution/scripts/` (`secret-scrub.mjs` dùng chung, `runtime-signals.mjs` đọc transcript); sửa `evol.mjs` (origin, kiểm bí mật), `ledger.mjs` (`--incidents`), và bốn reference/prompt của `plan-execution`. Không đổi hook, CLI, adapter.
**Tech Stack:** Node ESM zero-dep, test runner tự viết của repo (`ok(...)`), `test/content/*.pin.mjs`, `cli/lib/versions.mjs`.
**Spec:** design.md
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/plan-execution/scripts/secret-scrub.mjs` | bộ mẫu bí mật `STRICT`/`BROAD`, `scrub`, `findSecret` | Task 1 |
| `test/runtime-signals.test.mjs` | test của `secret-scrub.mjs` và `runtime-signals.mjs`, fixture tổng hợp sinh trong `os.tmpdir()` | Task 1, Task 2, Task 3 |
| `package.json` | thêm `node test/runtime-signals.test.mjs` vào chuỗi `npm test` | Task 1 |
| `core/skills/plan-execution/scripts/runtime-signals.mjs` | đọc transcript, tách 4 loại tín hiệu (Task 2); ghép phiên, chọn thư mục, trần 50, `--out`, CLI `scan` (Task 3) | Task 2, Task 3 |
| `core/skills/plan-execution/scripts/evol.mjs` | `ORIGIN` thêm `runtime`; `checkIncident` từ chối mẫu `STRICT` | Task 4 |
| `core/skills/plan-execution/references/evol-schema.md` | bảng `origin`, ràng buộc bí mật của validate | Task 4 |
| `test/evol.test.mjs` | AC5.1, AC5.2 (Task 4); AC4.2 `measure` bỏ qua `Sự cố:` (Task 5) | Task 4, Task 5 |
| `core/skills/plan-execution/scripts/ledger.mjs` | lệnh đọc `--incidents`, so tiền tố sau NFC | Task 5 |
| `test/contract/98-ledger-rulings.contract.mjs` | AC4.1 `--incidents` | Task 5 |
| `core/skills/plan-execution/references/task-loop.md` | dặn ghi `Sự cố:` khi agent tự nhận sai, lệnh `--incidents` | Task 5 |
| `core/skills/plan-execution/references/inline.md` | như trên cho chế độ inline | Task 5 |
| `core/skills/plan-execution/references/prompts/aip-grader.md` | hai đầu vào mới, quy tắc ghi `origin: runtime` | Task 6 |
| `core/skills/plan-execution/references/self-review.md` | bước 5 chạy `scan`, file tạm, dòng G3, biến thể bugfix | Task 6 |
| `core/skills/plan-execution/SKILL.md` | mục Tham chiếu liệt kê `runtime-signals.mjs`, `secret-scrub.mjs` và cờ `--incidents` | Task 6 |
| `test/content/60-aip-evolution-loop.pin.mjs` | pin AC5.3 (Task 4), AC4.3 (Task 5), AC6.1–AC6.3 (Task 6) | Task 4, Task 5, Task 6 |
| `docs/specs/evolution/spec.md` | thêm R6, đổi R1, R2, dòng lịch sử | Task 7 |
| `CLAUDE.md` | một vế về `runtime-signals.mjs` và `--incidents` ở mô tả `plan-execution`; dòng `npm test` thêm `runtime-signals` | Task 7 |
| `core/.manifest.json` | bump core `1.43.3` → `1.44.0` | Task 7 |
| `plugins/_versions.lock.json` | lock sau `npm run build` | Task 7 |

## Global Constraints
- Kind tín hiệu (tập đóng): `user-rejected | interrupt | self-admit | correction`. Thứ tự giữ khi cắt trần: `user-rejected` > `interrupt` > `self-admit` > `correction`; trong cùng nhóm theo thời gian.
- Trần: `excerpt` và `nextPrompt` ≤ 300 ký tự, cắt thì kết bằng `…`; tối đa 50 tín hiệu mỗi request; `droppedCount` = số bị bỏ, `truncated` = `droppedCount > 0`.
- Thứ tự xử lý chuỗi: `scrub` trước, cắt 300 sau.
- Chuỗi thay bí mật: `[đã lọc]`. Lỗi validate: `incident: <trường> chứa mẫu bí mật (<tên mẫu>)`, không in đoạn khớp.
- Từ chối: chỉ `toolDenialKind === "user-rejected"`; `tool` là tên `tool_use` của dòng assistant có `uuid` = `sourceToolAssistantUUID`, không lấy `input`.
- Ngắt: dòng `type: user`, khối text bắt đầu `[Request interrupted by user`; dòng `[Request interrupted by user for tool use]` đứng ngay sau một `user-rejected` không là tín hiệu. Một dòng user text đã làm `nextPrompt` không xét lại thành `correction`.
- Ngắt, từ chối, câu sửa chỉ đọc phiên chính (`isSidechain` không `true`); `self-admit` đọc cả subagent, chỉ khối `text` (không `thinking`). Chỉ đọc dòng `type: user` và `type: assistant`.
- Ghép: nhánh ứng viên `feature/<slug>`, `fix/<slug>`, `worktree-<slug>-p<nn>` (slug = tên thư mục request bỏ tiền tố `yyyy-mm-dd-`; có `fix-` thì thêm slug bỏ `fix-`), so khớp nguyên chuỗi; xét theo `gitBranch` từng dòng; dòng ở nhánh request khác thì bỏ; dòng ở nhánh khác (vd `master`) chỉ lấy khi phiên có dòng user text nhắc `docs/requests/<request>` hoặc `.aip/runs/<request>`, và chỉ khi `timestamp` ≥ `<yyyy-mm-dd>T00:00:00Z` của tên request.
- Thư mục: `<claudeDir>/projects/<mã gốc repo chính>` và `<mã>--claude-worktrees-*`; mã hoá thay mọi ký tự không phải chữ/số bằng `-`; `claudeDir` mặc định `CLAUDE_CONFIG_DIR` hoặc `~/.claude`; subagent ở `<sessionId>/subagents/*.jsonl`.
- `scan` thoát 0 khi chạy xong (kể cả 0 phiên, file hỏng; ghi `note`), thoát 2 khi sai cách dùng hoặc `--out` nằm dưới git root của cwd hay gốc repo chính (so sau `realpath` thư mục cha). 0 phiên: `sessions: 0`, `signals: []`, `note` chứa `không tìm thấy transcript`.
- Dòng ledger: `Sự cố: <mô tả ngắn> — <artifact> — <bước>`; thiếu phần thì `--incidents` gắn cờ `thiếu phần`; so tiền tố sau `normalize('NFC')`.
- `evol.jsonl`: `schema: 1`, `taxonomy: 1` không đổi; `ORIGIN` = `['grader', 'sweep', 'eval', 'runtime']`; `runtime` không ép loại; không thêm loại vào `evol-taxonomy.json`.
- Zero-dep, chỉ Node built-in; không import từ `scripts/` gốc repo hay `cli/lib/`; script chỉ đọc transcript, không mạng. Test chỉ dùng transcript tổng hợp sinh trong `os.tmpdir()`, không đọc `~/.claude` thật, không chép transcript thật.
- UTF-8 không BOM, LF; văn bản tiếng Việt có dấu; comment theo `AGENTS.md` (chỉ why, 1–2 dòng tiếng Việt).
- Mỗi lệnh Bash một lệnh, không `&&`. Commit qua `core:git-workflow`, không `Co-Authored-By`.
- Ca đỏ có sẵn `P4e AC1.3` ở `test/contract/94-permission-modes.contract.mjs:110` do mode `confined` của máy; không sửa, không tính là hồi quy.

## Review Focus
- Dòng `[Request interrupted by user for tool use]` KHÔNG đứng ngay sau `user-rejected` (ngắt thật khi tool đang chạy) vẫn phải là `interrupt`: test ở Task 2.
- Bí mật vắt qua ranh 300 ký tự (vd token bắt đầu ở ký tự 290) không lọt nửa đầu: test ở Task 2.
- Nhánh có tiền tố trùng slug (`feature/runtime-signal-capture-v2`) không được ghép với `runtime-signal-capture`: test ở Task 3.
- `--out` đi qua `..` hoặc symlink vào trong repo vẫn bị từ chối: test ở Task 3.
- `validate` không từ chối mã commit 40 hex, UUID, `1.2.3.4`: test ở Task 4.

### Task 1: Bộ lọc bí mật dùng chung
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC3.3
**Files:**
- Create: `core/skills/plan-execution/scripts/secret-scrub.mjs`
- Create: `test/runtime-signals.test.mjs`
- Modify: `package.json`
- Test: `test/runtime-signals.test.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `STRICT` và `BROAD` (mảng `{ name, re }`; `BROAD` gồm mọi mẫu `STRICT` cộng `ipv4` và `long-alnum`), `scrub(text) -> string` (dùng `BROAD`), `findSecret(text, patterns = STRICT) -> string | null` (tên mẫu đầu tiên khớp)

- [ ] **Step 1:** Tạo `test/runtime-signals.test.mjs` theo khung test của repo (xem `test/evol.test.mjs`: `ok(...)`, đếm pass/fail, exit 1 khi có fail). Thêm test tham số hoá AC3.3: với từng mẫu của design (khối `-----BEGIN PRIVATE KEY-----`, JWT `eyJ…`.`eyJ…`.`…`, `Bearer <token>`, `password=hunter2`, `api_key: x…`, `ghp_` + 36 ký tự, `https://user:pass@host`, `10.0.0.12`, chuỗi 40 ký tự lẫn chữ số) assert `scrub` trả chuỗi không còn khớp mẫu nào trong `BROAD` và có `[đã lọc]`; `findSecret(x)` (STRICT) trả tên mẫu cho sáu mẫu chắc chắn và `null` cho `10.0.0.12`, mã commit 40 hex, UUID. Chạy `node test/runtime-signals.test.mjs`, thấy đỏ (thiếu module).
- [ ] **Step 2:** Viết `secret-scrub.mjs` theo bảng mẫu ở design mục "Lọc bí mật"; mỗi `re` có cờ `g` khi dùng để thay, `findSecret` không bị ảnh hưởng `lastIndex`. Chạy lại, thấy xanh.
- [ ] **Step 3:** Thêm ` && node test/runtime-signals.test.mjs` vào cuối script `test` trong `package.json` (sau `node test/rules-audit.test.mjs`). Chạy `node test/runtime-signals.test.mjs` exit 0.
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `feat(plan-execution): add shared secret scrubber for runtime signals`.

### Task 2: Tách tín hiệu từ transcript
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC1.5, AC1.6, AC3.1
**Files:**
- Create: `core/skills/plan-execution/scripts/runtime-signals.mjs`
- Test: `test/runtime-signals.test.mjs`

**Interfaces:**
- Consumes: `scrub(text) -> string` từ `secret-scrub.mjs`
- Produces: `readJsonl(file) -> { entries, skippedLines }`; `extractSignals(entries, { sidechain, keep }) -> Signal[]` với `keep(entry) -> boolean` (mặc định luôn `true`; Task 3 truyền bộ lọc ghép); `Signal` = `{ kind, timestamp, sessionId, sidechain, tool, excerpt, nextPrompt }`; `clip(text) -> string` (scrub rồi cắt 300, thêm `…`)

- [ ] **Step 1:** Thêm vào `test/runtime-signals.test.mjs` các test, mỗi test sinh dòng JSONL tổng hợp trong bộ nhớ hoặc `os.tmpdir()`:
  AC1.1 (ngắt + `nextPrompt` = câu kế tiếp, câu đó không thành `correction`; ngắt cuối file → `nextPrompt: null`; dòng `…for tool use]` ngay sau `user-rejected` → không `interrupt`; dòng `…for tool use]` không đứng sau `user-rejected` → có `interrupt`);
  AC1.2 (`user-rejected` có `tool: "Edit"`, không có `input`, `nextPrompt` bỏ qua dòng ngắt đi kèm; 5 giá trị `toolDenialKind` khác → 0 tín hiệu);
  AC1.3 (10 câu sửa VI/EN của requirement bắt đủ 10, 5 câu bình thường bắt 0);
  AC1.4 (`self-admit` ở phiên chính và subagent; cùng câu trong `thinking` → 0; ngắt/từ chối/câu sửa chỉ ở subagent → 0);
  AC1.5 (chuỗi dấu hiệu trong `attachment`, `api-request-blob`, `api-request-shape` → 0; `tool_result` chứa `Request interrupted` → 0);
  AC1.6 (một dòng cụt, một dòng thiếu `type` → `skippedLines: 2`, dòng hợp lệ vẫn ra tín hiệu);
  AC3.1 (câu 1000 ký tự → `excerpt` 300 ký tự kết bằng `…`; token `ghp_…` bắt đầu ở ký tự 290 không lọt nửa nào).
  Chạy `node test/runtime-signals.test.mjs`, thấy đỏ.
- [ ] **Step 2:** Viết `readJsonl`, `clip`, `extractSignals` trong `runtime-signals.mjs` theo bảng "Tách tín hiệu" của design và Global Constraints; bộ mẫu câu sửa và tự nhận sai đặt thành hằng trong file. Chạy lại, thấy xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow`, header `feat(plan-execution): extract runtime signals from Claude Code transcripts`.

### Task 3: Ghép phiên, trần và lệnh scan
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC2.1, AC2.2, AC2.3, AC2.4, AC2.5, AC3.2, AC3.4, AC6.3
**Files:**
- Modify: `core/skills/plan-execution/scripts/runtime-signals.mjs`
- Test: `test/runtime-signals.test.mjs`

**Interfaces:**
- Consumes: `readJsonl`, `extractSignals`, `clip` (Task 2)
- Produces: `projectDirName(absPath) -> string`; `requestBranches(requestName) -> string[]`; `scan({ requestDir, claudeDir, mainRoot, cwdRoot }) -> { request, sessions, skippedLines, droppedCount, truncated, note, signals }`; CLI `node runtime-signals.mjs scan <requestDir> [--claude-dir <dir>] [--out <file>]`

- [ ] **Step 1:** Thêm test (cây thư mục Claude giả trong `os.tmpdir()`, `mainRoot`/`cwdRoot` truyền vào thay vì gọi git):
  AC2.1 (ba nhánh ứng viên được ghép; `feature/other-request` không; phiên 4 dòng, 2 dòng `master` không nhắc đường dẫn + 2 dòng nhánh request → 2 tín hiệu; `feature/runtime-signal-capture-v2` không được ghép);
  AC2.2 (`master` + nhắc `docs/requests/<request>` → ghép; `feature/other-request` + nhắc đường dẫn → không);
  AC2.3 (ghép theo đường dẫn: 3 phiên, 1 trước ngày → 2; ghép theo nhánh trước ngày → vẫn lấy);
  AC2.4 (`projects/<mã gốc>`, `<mã gốc>--claude-worktrees-x` được đọc, repo khác không; `projectDirName('E:\\Mine\\AI\\ai-engineering-platform')` = `E--Mine-AI-ai-engineering-platform`);
  AC2.5 và AC6.3 (thiếu `projects/`; có phiên nhưng không khớp; thư mục `2026-12-08-fix-x` ghép `fix/x` và `feature/x`) → exit 0, `sessions: 0`, `note` chứa `không tìm thấy transcript` ở hai ca đầu;
  AC3.2 (120 ứng viên 40/20/20/40 → 50 = 40 `user-rejected` + 10 `interrupt`, `droppedCount: 70`, `truncated: true`);
  AC3.4 (`--out` trong `cwdRoot`, trong `mainRoot`, qua `..` vào repo → exit 2, không tạo file; `--out` ở thư mục tạm ngoài → exit 0, file JSON đúng, băm cây transcript trước/sau bằng nhau).
  Chạy test, thấy đỏ.
- [ ] **Step 2:** Viết `projectDirName`, `requestBranches`, `scan`, cắt trần và CLI `main(argv)` (gốc repo chính lấy như `workspace.mjs` khi chạy thật; `import.meta` kiểm chạy trực tiếp như `evol.mjs`). Chạy lại, thấy xanh.
- [ ] **Step 3:** Chạy `node core/skills/plan-execution/scripts/runtime-signals.mjs scan docs/requests/2026-12-08-runtime-signal-capture --out <thư mục scratchpad>/rs.json` trên máy thật, kiểm exit 0 và JSON có `sessions` ≥ 1; chỉ báo số `sessions`, số tín hiệu theo `kind`, không dán `excerpt` vào báo cáo; xoá file sau khi đếm.
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `feat(plan-execution): match transcript sessions to requests and add scan command`.

### Task 4: origin runtime và kiểm bí mật trong validate
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC5.1, AC5.2, AC5.3
**Files:**
- Modify: `core/skills/plan-execution/scripts/evol.mjs`
- Modify: `core/skills/plan-execution/references/evol-schema.md`
- Modify: `test/content/60-aip-evolution-loop.pin.mjs`
- Test: `test/evol.test.mjs`

**Interfaces:**
- Consumes: `findSecret(text, patterns = STRICT) -> string | null`, `STRICT` từ `secret-scrub.mjs` (Task 1)
- Produces: `ORIGIN` có `runtime`; thông điệp `incident: <trường> chứa mẫu bí mật (<tên mẫu>)`

- [ ] **Step 1:** Thêm test vào `test/evol.test.mjs`: AC5.1 (incident `origin: "runtime"` với loại có trong bảng → `validateLines` không lỗi; 2 file `evol.jsonl` có sẵn trong repo và 3 dòng mẫu `grader`/`sweep`/`eval` vẫn hợp lệ); AC5.2 (tham số hoá: mỗi mẫu `STRICT` trong `evidence` rồi trong `proposal` → lỗi chứa `chứa mẫu bí mật` và tên mẫu, không chứa đoạn khớp; mã commit 40 hex, UUID, `1.2.3.4` trong `evidence` → không lỗi; `evidence` 201 ký tự vẫn lỗi). Thêm vào pin 60: AC5.3 (`evol-schema.md` liệt kê `grader`, `sweep`, `eval`, `runtime` và nêu `runtime` không ép loại; nêu ràng buộc bí mật). Chạy `node test/evol.test.mjs`, thấy đỏ.
- [ ] **Step 2:** Sửa `evol.mjs`: `ORIGIN` thêm `runtime`; `checkIncident` gọi `findSecret` với `STRICT` cho `evidence` và `proposal` sau các kiểm hiện có. Sửa `evol-schema.md`: hàng `origin` thêm `runtime` (nguồn: tín hiệu runtime qua grader, không ép loại), mục "Ràng buộc của validate" thêm mẫu bí mật nhóm chắc chắn.
- [ ] **Step 3:** Chạy `node test/evol.test.mjs` và `node test/validate.mjs --only evolution` (hoặc `--build` nếu `--only` không khớp), xanh trừ ca đỏ có sẵn.
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `feat(plan-execution): accept runtime origin and reject secrets in evol validate`.

### Task 5: Dòng Sự cố trong ledger
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC4.1, AC4.2, AC4.3
**Files:**
- Modify: `core/skills/plan-execution/scripts/ledger.mjs`
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Modify: `core/skills/plan-execution/references/inline.md`
- Modify: `test/evol.test.mjs`
- Modify: `test/content/60-aip-evolution-loop.pin.mjs`
- Test: `test/contract/98-ledger-rulings.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `node ledger.mjs <plan.md|requestDir> --incidents` (chỉ đọc, in dòng `Sự cố:` của root và part, cờ `thiếu phần`)

- [ ] **Step 1:** Thêm test: AC4.1 vào `98-ledger-rulings.contract.mjs` (ledger tạm có hai dòng `Sự cố:`, một đủ ba phần, một thiếu; dòng NFD; `--incidents` in đủ, cờ đúng, ledger không đổi byte; `--incidents` không bị ghi thành dòng ledger); AC4.2 vào `test/evol.test.mjs` (`measure` trên ledger có và không có dòng `Sự cố:` cho cùng `tasks`, `rulings`, `review2plus`, `minorDeferred`); AC4.3 vào pin 60 (`task-loop.md` và `inline.md` nêu ghi `Sự cố:` khi agent tự nhận sai, lệnh `ledger.mjs <plan.md> "Sự cố: …"` và `--incidents`). Chạy ba file test, thấy đỏ ở các ca mới.
- [ ] **Step 2:** Sửa `ledger.mjs`: thêm `--incidents` cạnh `--rulings`/`--minors` (rẽ trước mọi kiểm dòng), so tiền tố sau `normalize('NFC')`, cập nhật chuỗi `usage`. Thêm vào `task-loop.md` (mục ledger) và `inline.md` một đoạn ngắn: khi agent tự nhận sai thì ghi `Sự cố: <mô tả ngắn> — <artifact> — <bước>` bằng `ledger.mjs`, và lệnh đọc `--incidents`.
- [ ] **Step 3:** Chạy `node test/evol.test.mjs` và `node test/validate.mjs --build`, xanh trừ ca đỏ có sẵn.
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `feat(plan-execution): record self-admitted incidents in the ledger`.

### Task 6: Grader và bước tự rà soát
**Kind:** DOCS
**TDD:** không — nội dung tài liệu; pin nội dung giữ các chuỗi bắt buộc
**Ước lượng:** 25'
**Phủ AC:** AC6.1, AC6.2, AC6.3
**Files:**
- Modify: `core/skills/plan-execution/references/prompts/aip-grader.md`
- Modify: `core/skills/plan-execution/references/self-review.md`
- Modify: `core/skills/plan-execution/SKILL.md`
- Modify: `test/content/60-aip-evolution-loop.pin.mjs`
- Test: `test/content/60-aip-evolution-loop.pin.mjs`

**Interfaces:**
- Consumes: CLI `node runtime-signals.mjs scan <requestDir> [--claude-dir <dir>] [--out <file>]` (Task 3); `node ledger.mjs <plan.md|requestDir> --incidents` (Task 5); `ORIGIN` có `runtime` (Task 4)
- Produces: không có

- [ ] **Step 1:** Sửa `aip-grader.md`: thêm hai đầu vào `Tín hiệu runtime` (đầu ra của `scan`) và `Sự cố trong ledger` (đầu ra của `--incidents`); quy tắc: chỉ ghi `origin: runtime` khi nêu được `cause.id` và chỗ trong artifact lẽ ra phải dẫn agent làm đúng, không nêu được thì đưa vào `declined_to_judge`; từ chối của người dùng tự nó không phải sự cố.
- [ ] **Step 2:** Sửa `self-review.md` bước 5 (không đánh số lại): chạy `scan --out <file tạm trong os.tmpdir()>` và `--incidents` trước grader; xoá file tạm sau khi grader trả kết quả, kể cả khi lỗi; thẻ G3 thêm một dòng số phiên ghép và số tín hiệu, 0 phiên ghi `không tìm thấy transcript`, không chặn merge, `skipped` không đổi. Mục "Sự cố tự động" nêu `origin: runtime` đến từ grader; mục "Biến thể bugfix" nêu ghép theo slug bỏ `fix-`.
- [ ] **Step 3:** Sửa mục Tham chiếu của `SKILL.md`: thêm `scripts/runtime-signals.mjs` (`scan`, chỉ đọc transcript), `scripts/secret-scrub.mjs`, và cờ `--incidents` cạnh `--rulings`/`--minors`. Thêm pin AC6.1–AC6.3 vào `60-aip-evolution-loop.pin.mjs` (các chuỗi ở Step 1–2). Chạy `node test/validate.mjs --build`, xanh trừ ca đỏ có sẵn.
- [ ] **Step 4:** Đối chiếu khẳng định với code: lập bảng `khẳng định → file:line → khớp|lệch` cho lệnh, cờ, tên trường (`scan`, `--out`, `--claude-dir`, `--incidents`, `sessions`, `note`, `declined_to_judge`, `origin: runtime`) trong ba file vừa sửa; dòng `lệch` thì sửa docs.
- [ ] **Step 5:** Commit qua `core:git-workflow`, header `docs(plan-execution): feed runtime signals to the aip grader`.

### Task 7: Spec sống, CLAUDE.md, version và kiểm toàn bộ
**Kind:** DOCS
**TDD:** không — cập nhật tài liệu, manifest và lock; kiểm bằng `npm test`
**Ước lượng:** 20'
**Phủ AC:** AC5.3, AC6.2
**Files:**
- Modify: `docs/specs/evolution/spec.md`
- Modify: `CLAUDE.md`
- Modify: `core/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/content/60-aip-evolution-loop.pin.mjs`

**Interfaces:**
- Consumes: mọi thay đổi của Task 1–6
- Produces: không có

- [ ] **Step 1:** Sửa `docs/specs/evolution/spec.md`: đổi R1 (bước 5 có đầu vào tín hiệu runtime và dòng `Sự cố:`, G3 có dòng số phiên/tín hiệu), đổi R2 (`origin: runtime`, `validate` từ chối mẫu bí mật chắc chắn), thêm R6 (script `runtime-signals.mjs` lọc bốn loại tín hiệu, ghép theo nhánh rồi đường dẫn, trần 300/50, lọc bí mật, `--incidents`), ba dòng lịch sử, `Cập nhật:` ngày làm; mỗi R dẫn nguồn request này.
- [ ] **Step 2:** Sửa `CLAUDE.md`: ở mô tả `plan-execution` thêm một vế về `runtime-signals.mjs` (`scan`, đọc transcript chỉ đọc, ghép theo nhánh) và `ledger.mjs --incidents`; dòng `npm test` thêm `runtime-signals`.
- [ ] **Step 3:** Bump `core/.manifest.json` `1.43.3` → `1.44.0` (đọc lại giá trị hiện có trước khi sửa). Chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock`.
- [ ] **Step 4:** Đối chiếu khẳng định với code: bảng `khẳng định → file:line → khớp|lệch` cho mọi tên lệnh, cờ, số (300, 50) trong spec và `CLAUDE.md`; sửa dòng `lệch`.
- [ ] **Step 5:** Chạy `npm test`; ca đỏ duy nhất được chấp nhận là `P4e AC1.3` có sẵn (nếu `validate` đỏ vì ca này, chạy riêng các file test còn lại của chuỗi và báo exit code từng file).
- [ ] **Step 6:** Commit qua `core:git-workflow`, header `docs(evolution): update living spec and bump core for runtime signals`.
