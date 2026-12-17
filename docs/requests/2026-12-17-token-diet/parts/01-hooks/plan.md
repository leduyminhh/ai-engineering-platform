# Part 01 — hooks: handoff tự động và guard Agent

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Hook ghi bản nháp `handoff.md` khi context chạm ngưỡng (đường `Stop` và `PostToolUse`), lệnh `aip handoff`, nhắc ở statusline, và guard `model` cho công cụ `Agent`.
**Architecture:** Hàm thuần nằm ở `core/hooks/scripts/` (`handoff-draft.mjs`, `handoff-auto.mjs`, `guard-agent.mjs`), tiêm deps để test; `gate-stop.mjs` và một entry `handoff-auto-post.mjs` gọi `handoffAuto`; `cli/lib/handoff.mjs` dùng lại `buildHandoffDraft`.
**Tech Stack:** Node.js 20+ ESM không dependency; test là module contract chạy qua `node test/validate.mjs --only <tên>`.
**Spec:** ../../design.md
**Kiểm thử:** TDD
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/hooks/scripts/handoff-draft.mjs` | `buildHandoffDraft`: dựng bản nháp từ ledger và git, không đọc transcript | Task 1 |
| `core/hooks/scripts/handoff-auto.mjs` | `handoffAuto`: đo context, chọn ledger, ghi nháp một lần mỗi phiên | Task 2 |
| `core/hooks/scripts/gate-file.mjs` | Khoá `handoffAuto`, `handoffAutoTokens`, `agentModelGuard`, `agentModelTypes` trong `GATE_KEYS` | Task 2, Task 6 |
| `core/hooks/scripts/gate-stop.mjs` | Gọi `handoffAuto` cạnh `evolRemind`, một `systemMessage` | Task 3 |
| `core/hooks/scripts/handoff-auto-post.mjs` | Entry `PostToolUse`: chặn tần suất 30 giây, gọi `handoffAuto` | Task 3 |
| `core/hooks/hooks.json` | Đăng ký `PostToolUse` và `PreToolUse` `Agent|Task` | Task 3, Task 7 |
| `cli/lib/handoff.mjs` | `runHandoff`: chọn request dở, in hoặc ghi bản nháp | Task 4 |
| `cli/index.mjs`, `cli/lib/args.mjs` | Lệnh `aip handoff`, cờ `--request`, `--print`, `--force`, dòng help | Task 4 |
| `cli/lib/statusline.mjs` | Thêm `aip handoff` vào câu ở ngưỡng mềm/cứng | Task 5 |
| `core/hooks/scripts/guard-agent.mjs` | `decide` cho `Agent`: deny một lần theo (phiên, `subagent_type`) | Task 6 |
| `docs/aip-gate.md`, `docs/aip-gate_VI.md` | Bảng khoá thêm bốn khoá mới | Task 8 |
| `test/contract/89-handoff-draft.contract.mjs`, `89-handoff-auto.contract.mjs`, `91-guard-agent.contract.mjs`, `test/handoff.test.mjs` | Test mới | Task 1–6 |
| `test/contract/90-hooks.contract.mjs`, `98-gate-file.contract.mjs`, `test/statusline.test.mjs`, `package.json` | Pin đã có, thêm ca và dòng chạy `test/handoff.test.mjs` | Task 3–7 |

## Global Constraints
- `handoffAutoTokens` mặc định 250.000, số nguyên ≥ 50.000; đọc ≤ 512 KiB cuối transcript; PostToolUse đọc transcript tối đa một lần mỗi 30 giây mỗi phiên; bản nháp ≤ 3.000 ký tự và không chứa chữ từ transcript; hook không bao giờ in `decision: block`.
- `agentModelGuard` ∈ `once` (mặc định) | `deny` | `off`, giá trị khác coi như `once`; không bao giờ `permissionDecision: ask`; mặc định chỉ chặn `subagent_type` vắng hoặc `general-purpose`, mở rộng bằng `agentModelTypes`; mode `open` bỏ guard; lý do deny ≤ 400 ký tự, dặn gọi lại ngay với `model` và không hỏi người dùng.
- Hook zero-dependency, fail-open (mọi lỗi → không in, exit 0), chỉ ghi vào `.aip/` đã tồn tại và `os.tmpdir()` (cờ `wx`); không tạo `.aip/`; không ghi vào cây làm việc; test chạy trên cây git tạm sạch.
- Không đụng `guard-bash.mjs`, `guard-files.mjs`, `policy.json`, `permissions.mjs`.
- Không sửa `.manifest.json`, `plugins/_versions.lock.json`, `CHANGELOG.md`, `docs/specs/**` (part 06).
- Tên ca test mới nêu ID tiêu chí (vd `AC1.3: …`) để `check-request.mjs` không báo W7.
- Commit qua `core:git-workflow`, không `Co-Authored-By`, không push; một lệnh Bash mỗi lần gọi.

## Review Focus
- `git status --porcelain` rỗng sau khi hook chạy: phủ bởi `89-handoff-auto.contract.mjs` ca chạy tiến trình thật ở Task 3.
- Transcript hỏng, dòng cuối dở, file rất lớn: phủ bởi ca fail-open và ca đọc ≤ 512 KiB ở Task 2.
- Hai hook cùng lúc in `systemMessage` (handoff và evol-remind): phủ bởi ca ghép thông điệp ở Task 3.
- Phiên bị deny rồi gọi lại không `model` vẫn qua (đường thoát 404): phủ bởi `91-guard-agent.contract.mjs` ca "lần hai" ở Task 6.
- `subagent_type` có tiền tố plugin (`backend:backend-fixer`) không bị chặn: phủ bởi ca tương ứng ở Task 6.

### Task 1: buildHandoffDraft
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC1.8
**Ước lượng:** 25'
**Files:**
- Create: `core/hooks/scripts/handoff-draft.mjs`
- Test: `test/contract/89-handoff-draft.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `buildHandoffDraft({ request, ledgerTail, git })` trả chuỗi markdown theo khung `handoff.template.md`; `HANDOFF_MAX_CHARS` = 3000; `git` là `{ branch, head, recent: string[], dirtyCount: number }`

- [ ] **Step 1:** Viết test đỏ `89-handoff-draft.contract.mjs`: ledger mẫu có `Task 1: complete (…)`, `Task 2: start` không có `complete`, `Ruling:`, `minor (deferred):`, `Sự cố:` → bản nháp có các mục `Nhánh`, `Đã xong`, `Đang dở`, `Bước kế`, `Câu hỏi chờ người dùng`, `Ràng buộc phải nhớ`, `Run-log`; Task 1 ở `Đã xong`, Task 2 ở `Đang dở`. Ca độ dài: ledger 50.000 ký tự → bản nháp ≤ 3.000 ký tự (cắt từ đầu ledger, giữ đuôi). Ca mồi: chuỗi `SECRET-TRANSCRIPT-MARK` không nằm trong đầu vào nên không xuất hiện (hàm không nhận transcript). Chạy `node test/validate.mjs --only 89-handoff-draft`, thấy đỏ vì thiếu module.
- [ ] **Step 2:** Viết `handoff-draft.mjs`: hàm thuần, không đọc file, không gọi git; phân loại dòng ledger bằng regex (`^Task (\d+): complete`, `^Task (\d+): start`, `^Ruling:`, `^minor \(deferred\):`, `^Sự cố:`). Chạy lại test, thấy xanh.
- [ ] **Step 3:** `node --check core/hooks/scripts/handoff-draft.mjs`; commit `feat(hooks): add handoff draft builder` qua `core:git-workflow`.

### Task 2: handoffAuto và các khoá gate
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC1.5, AC1.6, AC1.7
**Ước lượng:** 30'
**Files:**
- Create: `core/hooks/scripts/handoff-auto.mjs`
- Modify: `core/hooks/scripts/gate-file.mjs`
- Test: `test/contract/89-handoff-auto.contract.mjs`, `test/contract/98-gate-file.contract.mjs`

**Interfaces:**
- Consumes: `buildHandoffDraft({ request, ledgerTail, git })` từ Task 1
- Produces: `handoffAuto(input, deps)` trả `{ systemMessage }` hoặc `null`; `contextFromTail(text)` trả số token của lượt assistant cuối có `usage`; `DEFAULT_HANDOFF_TOKENS` = 250000; `READ_TAIL_BYTES` = 524288; khoá `handoffAuto` (boolean) và `handoffAutoTokens` (number), cả hai `trust: 'any'`

- [ ] **Step 1:** Viết test đỏ (deps tiêm, không đụng đĩa thật): AC1.1 đủ điều kiện → gọi `deps.write` với đường dẫn `<main>/.aip/runs/<request>/handoff.md` và trả `systemMessage` nêu đường dẫn; AC1.2 dưới ngưỡng → `null`, không ghi; AC1.3 dấu phiên `aip-handoff-<sid>` trong `deps.tmpdir()` làm lần hai trả `null`; AC1.4 không có ledger dở hoặc `deps.exists(.aip)` sai → không ghi, không tạo `.aip/`, `systemMessage` gợi ý `aip handoff`; AC1.5 `handoff.md` có mtime trẻ hơn `handoffMaxAgeHours` → không ghi đè; AC1.6 `handoffAuto: false`, `AIP_STOP_GATE=off`, `stop_hook_active: true`, transcript hỏng, `deps.write` ném lỗi → `null`; AC1.7 `deps.readTail` được gọi với tối đa 524288 byte. Chạy `node test/validate.mjs --only 89-handoff-auto`, thấy đỏ.
- [ ] **Step 2:** Viết `handoff-auto.mjs` theo mẫu `evol-remind.mjs` (deps tiêm, mọi lỗi → `null`, dấu phiên cờ `wx`, ledger dở = chưa `Plan: complete`/`Part: complete`, mtime mới nhất, ≤ 10 ledger). Thêm `handoffAuto` và `handoffAutoTokens` vào `GATE_KEYS` (`trust: 'any'`); cập nhật `98-gate-file.contract.mjs` cho hai khoá mới (đã có dòng trong bảng pin của design). Chạy lại hai contract, thấy xanh.
- [ ] **Step 3:** `node test/validate.mjs --only 98-gate-file` xanh; commit `feat(hooks): add handoffAuto with context threshold` qua `core:git-workflow`.

### Task 3: nối handoffAuto vào Stop và PostToolUse
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC1.1, AC1.10, AC1.12
**Ước lượng:** 30'
**Files:**
- Create: `core/hooks/scripts/handoff-auto-post.mjs`
- Modify: `core/hooks/scripts/gate-stop.mjs`, `core/hooks/hooks.json`
- Test: `test/contract/89-handoff-auto.contract.mjs`, `test/contract/90-hooks.contract.mjs`

**Interfaces:**
- Consumes: `handoffAuto(input, deps)` từ Task 2
- Produces: entry `handoff-auto-post.mjs` (stdin JSON → stdout `{ systemMessage }` hoặc rỗng); `PostToolUse` matcher `.*` trong `hooks.json`; thông điệp `Stop` ghép `handoffAuto` trước `evolRemind`

- [ ] **Step 1:** Viết test đỏ trong `89-handoff-auto.contract.mjs`: (a) ca tiến trình thật: tạo repo git tạm sạch, `.aip/runs/<request>/root/progress.md` dở, transcript giả có lượt assistant context 300.000, chạy `node gate-stop.mjs` qua stdin `{hook_event_name:'Stop', cwd, session_id, transcript_path}` → `handoff.md` có, stdout JSON có `systemMessage`, không có `decision`, `git status --porcelain` rỗng, exit 0; (b) AC1.10: chạy `session-start.mjs` với `source:'startup'` → `additionalContext` chứa nội dung bản nháp; (c) AC1.12: `handoff-auto-post.mjs` với `hook_event_name:'PostToolUse'`, đồng hồ tiêm: lần 1 đọc transcript, lần 2 trong 30 giây không đọc và không in, lần 3 sau 30 giây đọc lại, lỗi → không in; (d) cả hai nguồn có thông điệp thì `Stop` in một `systemMessage` ghép. Thêm ca vào `90-hooks.contract.mjs`: `hooks.json` có `PostToolUse` trỏ `handoff-auto-post.mjs`. Chạy `node test/validate.mjs --only 89-handoff-auto`, thấy đỏ.
- [ ] **Step 2:** Viết `handoff-auto-post.mjs`; sửa `gate-stop.mjs` `remind()` gọi `handoffAuto` rồi `evolRemind`, ghép thông điệp (diff nhỏ, không đổi nhánh `decide`); thêm `PostToolUse` vào `hooks.json` (`timeout` 10). Chạy lại các contract, thấy xanh.
- [ ] **Step 3:** Đo chi phí tiến trình: chạy `handoff-auto-post.mjs` 20 lần trên transcript mẫu 5 MB, ghi trung vị ms vào báo cáo task; trung vị > 100 ms thì đổi `PostToolUse` sang bộ đếm trong tệp dấu (chỉ kiểm mỗi 10 lần gọi) và cập nhật test.
- [ ] **Step 4:** `node test/validate.mjs --only 90-hooks` và `--only 93-hooks-worktree` xanh; commit `feat(hooks): wire handoff auto to Stop and PostToolUse` qua `core:git-workflow`.

### Task 4: lệnh aip handoff
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC1.9
**Ước lượng:** 30'
**Files:**
- Create: `cli/lib/handoff.mjs`
- Modify: `cli/index.mjs`, `cli/lib/args.mjs`, `package.json`
- Test: `test/handoff.test.mjs`, `test/args.test.mjs`

**Interfaces:**
- Consumes: `buildHandoffDraft({ request, ledgerTail, git })` từ Task 1
- Produces: `runHandoff(argv, deps)` trả mã thoát; cờ `--request <slug>`, `--print`, `--force`

- [ ] **Step 1:** Viết test đỏ `test/handoff.test.mjs` (repo git tạm): request dở → ghi cùng nội dung AC1.1 ở `.aip/runs/<request>/handoff.md`, exit 0; `handoff.md` đã có, không `--force` → exit 1, byte giữ nguyên; `--print` chỉ in stdout; không request dở → in bản nháp ra stdout kèm cảnh báo, exit 0, không tạo `.aip/`; cờ lạ hoặc `-g` → exit 2; nhiều request dở → chọn ledger mtime mới nhất và in tên đã chọn. Thêm ca `parse()` của `args.test.mjs` cho ba cờ. Chạy `node test/handoff.test.mjs`, thấy đỏ.
- [ ] **Step 2:** Viết `cli/lib/handoff.mjs`; nối nhánh `handoff` trong `cli/index.mjs` và dòng help (giữ diff ở `index.mjs` và `args.mjs` dưới 30 dòng: phiên `perm-standard` cũng sửa hai file này); thêm `node test/handoff.test.mjs` vào chuỗi `npm test` ở `package.json` (một dòng). Chạy lại test, thấy xanh.
- [ ] **Step 3:** `node test/args.test.mjs` và `node cli/index.mjs --help` có lệnh `handoff`; commit `feat(cli): add aip handoff command` qua `core:git-workflow`.

### Task 5: nhắc `aip handoff` ở statusline
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC1.11
**Ước lượng:** 10'
**Files:**
- Modify: `cli/lib/statusline.mjs`
- Test: `test/statusline.test.mjs`

**Interfaces:**
- Consumes: không có
- Produces: câu ở ngưỡng mềm và cứng của `renderStatusline` có chữ `aip handoff`

- [ ] **Step 1:** Sửa ca trong `statusline.test.mjs`: `used_percentage` ≥ mềm và ≥ cứng → dòng có `aip handoff`; dưới mềm → dòng giữ nguyên chuỗi cũ. Chạy `node test/statusline.test.mjs`, thấy đỏ.
- [ ] **Step 2:** Sửa hai chuỗi trong `renderStatusline` (`ctx N% ⚠ bàn giao sau gói · aip handoff`, `ctx N% ‼ bàn giao ngay · aip handoff`). Chạy lại, thấy xanh; commit `feat(statusline): hint aip handoff at thresholds` qua `core:git-workflow`.

### Task 6: guard-agent
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC4.1, AC4.2, AC4.3, AC4.4, AC4.5
**Ước lượng:** 30'
**Files:**
- Create: `core/hooks/scripts/guard-agent.mjs`
- Modify: `core/hooks/scripts/gate-file.mjs`
- Test: `test/contract/91-guard-agent.contract.mjs`, `test/contract/98-gate-file.contract.mjs`

**Interfaces:**
- Consumes: `gateForGuard`, `openEffective` từ `core/hooks/scripts/gate-config.mjs`
- Produces: `decide(input, deps)` trả `{ decision: 'deny', reason }` hoặc `null`; khoá `agentModelGuard` (string) và `agentModelTypes` (array), `trust: 'any'`

- [ ] **Step 1:** Viết test đỏ `91-guard-agent.contract.mjs` (deps tiêm): `tool_name: 'Agent'` và `'Task'`, `subagent_type` vắng hoặc `general-purpose`, không `model`, mode guarded → deny (AC4.1: lý do ≤ 400 ký tự, chứa `model`, `haiku`, `sonnet`, `opus`, `không hỏi người dùng`, `agentModelGuard`); cùng (phiên, `subagent_type`) lần hai → `null` (AC4.2), `subagent_type` khác vẫn deny lần đầu; có `model` hoặc `subagent_type: 'backend:backend-fixer'` → `null` (AC4.3); `permission_mode: 'bypassPermissions'` với mode `open` hiệu lực, hoặc `agentModelGuard: 'off'` → `null`; `'deny'` → deny mọi lần; giá trị lạ → như `once`; không bao giờ trả `ask` (AC4.4); stdin hỏng, deps ném lỗi → không in (AC4.5); dấu phiên chỉ ở `os.tmpdir()`/`aip-agent-guard/`, cờ `wx`. Chạy `node test/validate.mjs --only 91-guard-agent`, thấy đỏ.
- [ ] **Step 2:** Viết `guard-agent.mjs` theo mẫu `guard-mcp.mjs` (`decide` thuần, `main()` fail-open, `exitCode = 0`); thêm hai khoá vào `GATE_KEYS` và `98-gate-file.contract.mjs`. Chạy lại, thấy xanh.
- [ ] **Step 3:** commit `feat(hooks): add guard-agent for missing model` qua `core:git-workflow`.

### Task 7: đăng ký guard-agent trong hooks.json
**Kind:** TOOLING
**TDD:** không — một dòng cấu hình, test cấu trúc ở `90-hooks`
**Phủ AC:** AC4.6
**Ước lượng:** 10'
**Files:**
- Modify: `core/hooks/hooks.json`
- Test: `test/contract/90-hooks.contract.mjs`

**Interfaces:**
- Consumes: `decide(input, deps)` từ Task 6
- Produces: mục `PreToolUse` matcher `Agent|Task` chạy `guard-agent.mjs`

- [ ] **Step 1:** Thêm ca vào `90-hooks.contract.mjs`: `hooks.json` có `PreToolUse` matcher `Agent|Task` với `guard-agent.mjs`, bản `build/claude/plugins/core/hooks/scripts/guard-agent.mjs` tồn tại sau `npm run build`. Chạy `node test/validate.mjs --only 90-hooks`, thấy đỏ.
- [ ] **Step 2:** Thêm mục vào `hooks.json` (cùng `timeout` 10); `npm run build`; chạy lại `--only 90-hooks` và `--only 93-hooks-worktree`, thấy xanh. Commit `feat(hooks): register guard-agent` qua `core:git-workflow`.

### Task 8: tài liệu khoá gate
**Kind:** DOCS
**TDD:** không — tài liệu
**Phủ AC:** AC6.3
**Ước lượng:** 15'
**Files:**
- Modify: `docs/aip-gate.md`, `docs/aip-gate_VI.md`
- Test: `test/contract/98-gate-file.contract.mjs`

**Interfaces:**
- Consumes: khoá `handoffAuto`, `handoffAutoTokens`, `agentModelGuard`, `agentModelTypes` từ Task 2 và Task 6
- Produces: bốn hàng `handoffAuto`, `handoffAutoTokens`, `agentModelGuard`, `agentModelTypes` trong bảng khoá của hai file docs, nêu kiểu, mặc định, ý nghĩa

- [ ] **Step 1:** Thêm bốn hàng vào bảng khoá của `docs/aip-gate.md` và bản `_VI` (định dạng như hàng `handoffInject`), kèm một đoạn ngắn nêu: hook ghi `.aip/runs/<request>/handoff.md` một lần mỗi phiên, giá trị mặc định 250.000 và nguồn số ([Inference] từ mô phỏng của design), cách tắt, `agentModelGuard` ba giá trị và đường thoát khi công cụ báo lỗi với `model`.
- [ ] **Step 2:** Đối chiếu khẳng định với code: bảng `khẳng định → file:line → khớp|lệch` cho từng mặc định và tên khoá (so với `gate-file.mjs`, `handoff-auto.mjs`, `guard-agent.mjs`); dòng `lệch` thì sửa docs. Ghi bảng vào báo cáo task.
- [ ] **Step 3:** `node test/validate.mjs --only 98-gate-file` xanh; commit `docs(aip-gate): document handoff and agent guard keys` qua `core:git-workflow`.
