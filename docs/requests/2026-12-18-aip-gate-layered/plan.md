# aip-gate-layered Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** hook và CLI của `core` đọc cấu hình quyền theo tầng: file global `<home>/.claude/aip-gate.json` (cấp cao nhất và khoá `scopes` theo thư mục tuyệt đối), rồi file project như hiện nay; `guard-bash` tra `allowEnvFiles` theo thư mục của từng file bí mật trong lệnh; `aip permissions status` in gate hiệu lực và nguồn từng khoá.
**Architecture:** một resolver `resolveLayered(dir, opts)` trong `gate-file.mjs` (và bản sao byte-identical ở `plan-execution/scripts`) dựng tầng, kiểm tin cậy từng tầng rồi gộp; `gate-config.mjs` chuyển `resolveGate`/`readGate`/`gateForGuard`/`envFilesAllowed` sang resolver và nhận tuỳ chọn `globalFile`. Thư viện mặc định **không** đọc file global; chỉ điểm vào thật (`main()` của từng hook, lệnh CLI) truyền `globalFile: globalGateFile()`, nên test gọi `decide()` không bị file global trên máy dev ảnh hưởng.
**Tech Stack:** Node ESM zero-dependency; test tự viết (`test/contract/*.contract.mjs`, export `default async run({ ok, ctx })`; `test/*.test.mjs` cho CLI).
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** requirement.md

**Điều kiện bắt đầu:** nhánh `feature/aip-gate-layered` tạo từ `claude/awesome-chandrasekhar-fb93a9` (chứa design đã duyệt 38116e9e). Số dòng trong plan đo ở master 72772604; trước Task 4 kiểm lại bằng grep `allowEnv(cwd)` trong `guard-bash.mjs`.

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/hooks/scripts/gate-file.mjs` | `globalGateFile`, `resolveLayered`, chuẩn hoá khoá scope, bảng gộp, tin cậy theo tầng; `GATE_KEYS.scopes` (trust `global`); `lintGate` biết `scopes` | Task 1 |
| `core/skills/plan-execution/scripts/gate-file.mjs` | bản sao byte-identical của file trên | Task 1 |
| `test/contract/98-gate-layered.contract.mjs` (mới) | bảng ca của resolver (AC1.1, AC1.3, AC2.1–AC2.3) | Task 1 |
| `test/contract/98-gate-file.contract.mjs` | pin bảng khoá: 25 → 26 khoá, thêm nhóm trust `global` gồm `scopes` | Task 1 |
| `core/hooks/scripts/gate-config.mjs` | `resolveGate`/`readGate`/`gateForGuard`/`envFilesAllowed` nhận `{ globalFile, tracked }`, dựa trên `resolveLayered`; `gateForGuard` báo `invalid` khi file global hỏng | Task 2 |
| `core/hooks/scripts/guard-files.mjs` | gate theo tầng cho cwd và thư mục đích; `modeAt` dùng `modeSet` (K14); reason ghi file global nêu đường dẫn đầy đủ + `file global`; `main()` truyền `globalFile` | Task 2 |
| `test/contract/99-gate-layered-hooks.contract.mjs` (mới) | ca hook của AC1.2, AC1.4, AC3.1–AC3.11 (file tools, Bash, các hook khác) | Task 2–5 |
| `core/hooks/scripts/guard-mcp.mjs`, `guard-agent.mjs`, `gate-stop.mjs`, `handoff-auto.mjs`, `session-start.mjs` | đổi nguồn gate qua `gate-config.mjs`, `main()` truyền `globalFile`; `session-start` in nguồn `mode` | Task 3 |
| `core/hooks/scripts/guard-bash.mjs` | gate theo tầng ở cwd, root ngoài git từ scope; reason file global; R35 tra `allowEnvFiles` theo từng đích, UNC, trần 4 thư mục | Task 4, Task 5 |
| `cli/lib/permissions-cli.mjs` | khối `Gate hiệu lực tại <root>`, `Khoá bị bỏ qua:`, dòng nhắc rule `secrets`; file global hỏng → exit 1 | Task 6 |
| `cli/lib/mode.mjs` | `aip mode status` nêu nguồn mode; `cliGate` báo file global hỏng | Task 6 |
| `core/skills/plan-execution/scripts/autonomy.mjs` | đọc `autonomy` qua `resolveLayered` (ghi vẫn vào file project) | Task 6 |
| `test/permissions.test.mjs`, `test/mode.test.mjs` | ca CLI AC4.1–AC4.5 | Task 6 |
| `docs/aip-gate.md`, `docs/aip-gate_VI.md`, `README.md`, `README_VI.md` | mục file global và `scopes`, bảng gộp, mô hình tin cậy, giới hạn; bỏ câu "no global copy" | Task 7 |
| `docs/specs/hooks-gates/spec.md`, `docs/specs/cli-wizard/spec.md` | R4, R6, R20 đổi, R34, R35 thêm; cli-wizard R4 đổi; Lịch sử | Task 7 |
| `CHANGELOG.md` | mục `[Unreleased]` | Task 7 |
| `core/.manifest.json`, `plugins/_versions.lock.json` | bump core một bậc minor, lock | Task 8 |

Không đổi: `cli/lib/init.mjs` và nhánh `sync` của `permissions-cli.mjs` (chỉ xét `allowEnvFiles` của file project, T12); `cli/lib/status.mjs` (đọc `readGateConfig` không có `globalFile`, nên `statusStaleMinutes` ở global không áp cho `aip status` — ghi ở giới hạn docs); `handoff-auto-post.mjs` nếu nó đi qua `makeHandoffDeps` của `handoff-auto.mjs`; H6 (`confineSegment`, `classifyPath`, `grantsOf`); `aip mode <tên>`, `aip autonomy --set` (vẫn ghi file project). Các test 90-hooks, 91-guard-*, 93-hooks-worktree, 94-permission-modes, 97-audit-mustfix, 99-* hiện có giữ nguyên kỳ vọng làm bằng chứng tương thích (AC1.5); ngoại lệ duy nhất là pin số khoá ở `98-gate-file` (Task 1), vì requirement thêm khoá `scopes` vào `GATE_KEYS`.

## Global Constraints
- Đường dẫn file global: `path.join(os.userInfo().homedir, '.claude', 'aip-gate.json')`. Không đọc `HOME`, `USERPROFILE`, `CLAUDE_CONFIG_DIR`. `os.userInfo()` ném lỗi → coi như không có file global.
- Thư viện (`gate-file.mjs`, `gate-config.mjs`) chỉ đọc file global khi được truyền `globalFile`; `main()` của `guard-bash`, `guard-files`, `guard-mcp`, `guard-agent`, `gate-stop`, `session-start`, tham số mặc định `gate` của `makeHandoffDeps` trong `handoff-auto.mjs` (điểm vào của `handoff-auto-post.mjs`) và lệnh CLI `aip permissions`, `aip mode status`, script `autonomy.mjs` truyền `globalGateFile()`. Test mới truyền seam thư mục tạm, không đọc home thật.
- Thứ tự tầng, ưu tiên tăng dần: cấp cao nhất của file global → mọi scope chứa `d` từ nông tới sâu (số đoạn đường dẫn) → file project (`locateGate`: gốc worktree rồi gốc repo chính, chỉ khi `d` thuộc repo git).
- Khoá scope hợp lệ: chuỗi đường dẫn tuyệt đối; trên win32 phải khớp `/^[A-Za-z]:[\\/]/`. Bỏ qua (kèm lý do trong `ignored`): tương đối, bắt đầu bằng `~`, UNC (`\\`, `//`), chứa `$` hoặc backtick, `/x` thiếu ổ trên win32, dạng MSYS `/e/x` trên win32, giá trị không phải đối tượng, hai khoá trùng sau chuẩn hoá (bỏ cả hai). `scopes` lồng trong scope và `scopes` trong file project bị bỏ qua. So khớp theo đoạn, chuẩn hoá bằng hàm `norm` hiện có (`\` → `/`, bỏ `/` cuối, lowercase trên win32); `E:/DAPS` không khớp `E:/DAPS2`.
- `mode` ở cấp cao nhất file global bị bỏ qua với lý do `tầng global không nhận mode`.
- Bảng gộp (nguyên văn design §3): vô hướng (`mode`, `allowEnvFiles`, `stopGate`, `bootstrapInject`, `handoffInject`, `ledgerInject`, `resumeWarn`, `bashChainWarn`, `handoffAuto`, `modelHint`, `handoffPath`, `handoffMaxAgeHours`, `statusStaleMinutes`, `handoffAutoTokens`, `agentModelGuard`) → tầng gần nhất có khoá; `autonomy` → gộp từng trường, tầng gần nhất; `fullRoots`, `fullReadRoots`, `fullPaths`, `mcpDeny` → hợp; `mcpAllow` → giao của các tầng có khai; `fullKeep`, `testCommands`, `exemptAgents`, `agentModelTypes` → nguyên mảng tầng gần nhất. Khoá sai kiểu ở một tầng bị bỏ ở tầng đó.
- Tin cậy: tầng global và scope tin mọi khoá (trừ `mode` ở cấp cao nhất); tầng project giữ `trustedValue` hiện có, khoá `untracked` bị bỏ thì rơi về tầng dưới. Kết quả gộp không còn `file` để `effectiveAs` hỏi git lần nữa; chỗ nào cần seam `tracked` thì truyền vào resolver.
- `modeSet` = có tầng scope hoặc project khai `mode`, hoặc có file project; `modeSet` sai thì `guard-files.modeAt` trả `null` như hiện nay khi không có cấu hình.
- Root của rào `confined`: trong repo git là gốc git như hiện nay; ngoài git là thư mục của scope sâu nhất khai `mode`.
- File global hỏng (JSON sai, không phải đối tượng): không khoá nào của global và scope có hiệu lực; `gateForGuard` trả `invalid` (guard-mcp hỏi); CLI `aip permissions status|sync`, `aip mode status` in stderr nêu đường dẫn file global, exit 1, không ghi gì.
- R35 (`guard-bash`, cả nhánh `guarded` lẫn `confined`), theo thứ tự: token UNC (`//`, `\\`, `\\?\`, `FileSystem::`) → hỏi, kiểm bằng so chuỗi trước mọi lời gọi `existsSync`/`statSync`/`git`; token tường minh có biến, `~`, hoặc `dir` đoạn lệnh `unres` → hỏi; wildcard hoặc tìm đệ quy không nêu file → tra ở cwd; đường dẫn tường minh: quá **4** thư mục khác nhau → hỏi, ngược lại `allowEnvFiles` phải đúng ở thư mục của mọi đường dẫn (cache theo gốc repo trong một lần gọi); không có token nào giải ra đường dẫn → tra ở cwd. Bash qua `normalizeMsysPath`, PowerShell thì không. File khoá (`KEY_SECRET`) vẫn hỏi như hiện nay.
- Reason ghi/sửa file global (guard-files và guard-bash) chứa đường dẫn đầy đủ qua `showArg` và cụm `file global`.
- Mọi `catch` mới rơi về hướng hỏi nhiều hơn; không ném ra ngoài `decide()` ở `guarded` theo cách làm hook cho qua lệnh chưa kiểm.
- Bản sao `core/skills/plan-execution/scripts/gate-file.mjs` giống hệt byte (`98-gate-file` kiểm); `gate-file.mjs` chỉ import `node:`.
- Test: mỗi `ok()` ghi ID AC trong thông điệp; một test tham số mỗi hành vi; thư mục tạm bằng `fs.mkdtempSync(path.join(os.tmpdir(), 'aip-'))`, repo con bằng `git init`; dọn bằng `fs.rmSync(..., { recursive: true, force: true })`, không `rm -rf` (junction).
- Lệnh kiểm hẹp: `node test/validate.mjs --only gate-layered`, `--only gate-file`, `--only hook`, `--only permission-modes`, `--only path-permissions`; CLI: `node test/permissions.test.mjs`, `node test/mode.test.mjs`. `npm test` một lần ở Task 8. Một lệnh Bash mỗi lần gọi, không `&&`.
- Tiếng Việt có dấu, UTF-8 không BOM, LF; comment theo AGENTS.md (chỉ khi gate đạt). Commit mỗi task qua `core:git-workflow` (header tiếng Anh, body tiếng Việt, `git commit -F`), không `Co-Authored-By`, không push. Task TDD: commit test đỏ riêng trước.

## Review Focus
- Task 1: khoá scope `E:/Work/D` và `e:\work\d\` trùng sau chuẩn hoá → cả hai bị bỏ, không phải "cái sau thắng" (test AC1.3 trong `98-gate-layered`).
- Task 1: file project bị theo dõi có `autonomy: { mergeLocal: true }` mà scope có `autonomy: { planRunner: "inline" }` → `mergeLocal` không lấy từ project, `planRunner` lấy từ scope (test AC2.2 tham số theo khoá `untracked`).
- Task 2: global chỉ có `allowEnvFiles` không làm `modeAt` của thư mục plugin thành `guarded` trong phiên `confined` (test AC3.6 trong `99-gate-layered-hooks`).
- Task 5: ca UNC không gọi `existsSync`/`statSync`/`git` (seam đếm lời gọi, AC3.10); `cat be/.env other/.env` hỏi vì một đích không cho (AC3.3).
- Task 6: không có file global thì stdout của `aip permissions status` khác đầu ra cũ đúng một dòng `Không có file global (<đường dẫn>)` dưới tiêu đề khối (AC4.2).

### Task 1: resolver tầng trong gate-file.mjs
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.3, AC2.1, AC2.2, AC2.3
**Files:**
- Modify: `core/hooks/scripts/gate-file.mjs`
- Modify: `core/skills/plan-execution/scripts/gate-file.mjs`
- Create: `test/contract/98-gate-layered.contract.mjs`
- Modify: `test/contract/98-gate-file.contract.mjs`
- Test: `test/contract/98-gate-layered.contract.mjs`

**Interfaces:**
- Consumes: `locateGate(cwd, { git })`, `readGateAt(root)`, `trustedValue(gate, key, { tracked })`, `gateTracked(file, { run })`, `GATE_KEYS` hiện có
- Produces: `` `globalGateFile(homedir)` `` (mặc định `os.userInfo().homedir`; trả `null` khi `os.userInfo()` ném); `` `resolveLayered(dir, { git, tracked, globalFile })` `` trả `{ config, sources, ignored, roots, inRepo, project, modeSet, globalInvalid }` với `sources[key]` là mảng nhãn `'global' | 'scope <dir>' | 'project <file>'` và `ignored` là mảng `{ key, layer, reason }`; `GATE_KEYS.scopes = { type: 'object', trust: 'global' }`

- [ ] **Step 1:** tạo `98-gate-layered.contract.mjs` với test tham số: AC1.1 (seam `homedir` tạm có file → `allowEnvFiles` nguồn `global`; đặt `process.env.HOME`/`USERPROFILE`/`CLAUDE_CONFIG_DIR` trỏ `<E>` có file → `globalGateFile()` vẫn dưới `os.userInfo().homedir`, khôi phục env sau test); AC1.3 (5 ca chung + 3 ca win32, mỗi ca có mục trong `ignored`); AC2.1 (bốn tầng, bảng gộp từng khoá theo Global Constraints, gồm `mcpAllow` giao); AC2.2 (file project bị theo dõi/không theo dõi/không xác định qua seam `tracked`, tham số theo mọi khoá `untracked`, `autonomy` từng trường); AC2.3 (khớp/không khớp theo đoạn, hoa thường win32, scope sâu thắng). Cập nhật pin `98-gate-file`: 26 khoá, `byTrust('global')` = `['scopes']`. Chạy `node test/validate.mjs --only gate-layered`: đỏ vì chưa có export. Commit test đỏ: `test(hooks): cover layered aip-gate resolver`.
- [ ] **Step 2:** hiện thực `globalGateFile`, `resolveLayered`, `GATE_KEYS.scopes` và `lintGate` (không báo `scopes` là khoá lạ) trong `core/hooks/scripts/gate-file.mjs`; chép nguyên file sang `core/skills/plan-execution/scripts/gate-file.mjs`. Chạy `--only gate-layered` và `--only gate-file`: xanh.
- [ ] **Step 3:** chạy `--only hook` và `--only permission-modes`: xanh, không sửa test cũ.
- [ ] **Step 4:** commit `feat(hooks): resolve aip-gate from global, scopes and project layers`.

### Task 2: gate-config và guard-files theo tầng
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC1.2, AC1.4, AC3.1, AC3.2, AC3.4, AC3.5, AC3.6, AC3.7
**Files:**
- Modify: `core/hooks/scripts/gate-config.mjs`
- Modify: `core/hooks/scripts/guard-files.mjs`
- Create: `test/contract/99-gate-layered-hooks.contract.mjs`
- Test: `test/contract/99-gate-layered-hooks.contract.mjs`

**Interfaces:**
- Consumes: `` `resolveLayered(dir, { git, tracked, globalFile })` ``, `` `globalGateFile(homedir)` `` của Task 1
- Produces: `` `resolveGate(dir, { globalFile, tracked })` ``, `` `readGate(dir, { globalFile, tracked })` ``, `` `gateForGuard(dir, { globalFile, tracked })` ``, `` `envFilesAllowed(dir, { tracked, globalFile })` `` (gọi không có tuỳ chọn thì như hiện nay); `decide(input, { globalFile })` của `guard-files` nhận thêm seam

- [ ] **Step 1:** tạo `99-gate-layered-hooks.contract.mjs` với phần file tools (gọi `decide()` của `guard-files` với `globalFile` tạm): AC1.2 (global `mode: open` → guarded; scope `mode: confined` + bypass → confined), AC1.4 (global hỏng → Read `<D>/be/.env` deny), AC3.1 (Read, Grep glob `.env*` path `<D>` → `null`), AC3.2 (Read `<X>/.env` → deny; thêm scope `<X>` → `null`), AC3.4 (Read `<D>/be/id_rsa` → deny), AC3.5 (Write `<D>/y` → `null`, Write `<X>/y` → deny, cwd `<D>`, bypass; phiên thường không deny), AC3.6 (so kết quả có/không global với project confined: Read dưới `plugins/`, Write ngoài root), AC3.7 (Write/Edit vào file global ở ba mode, reason chứa đường dẫn và `file global`). Chạy `node test/validate.mjs --only gate-layered-hooks`: đỏ. Commit test đỏ: `test(hooks): cover layered gate in file guards`.
- [ ] **Step 2:** sửa `gate-config.mjs` (bốn hàm dùng `resolveLayered`, `gateForGuard` báo global hỏng) và `guard-files.mjs` (`reader` truyền `globalFile` từ deps, `modeAt` dùng `modeSet`, reason file global, `main()` truyền `globalGateFile()`). Chạy `--only gate-layered-hooks`: xanh.
- [ ] **Step 3:** chạy `--only hook`, `--only permission-modes`, `--only path-permissions`, `--only hooks-worktree`: xanh, không sửa test cũ.
- [ ] **Step 4:** commit `feat(hooks): apply layered aip-gate in guard-files`.

### Task 3: các hook còn lại đọc gate theo tầng
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC1.4, AC3.8, AC3.9
**Files:**
- Modify: `core/hooks/scripts/guard-mcp.mjs`
- Modify: `core/hooks/scripts/guard-agent.mjs`
- Modify: `core/hooks/scripts/gate-stop.mjs`
- Modify: `core/hooks/scripts/handoff-auto.mjs`
- Modify: `core/hooks/scripts/session-start.mjs`
- Modify: `test/contract/99-gate-layered-hooks.contract.mjs`
- Test: `test/contract/99-gate-layered-hooks.contract.mjs`

**Interfaces:**
- Consumes: `` `resolveGate(dir, { globalFile, tracked })` ``, `` `gateForGuard(dir, { globalFile, tracked })` `` của Task 2; `` `resolveLayered` `` (`sources.mode`) của Task 1
- Produces: không có

- [ ] **Step 1:** thêm vào `99-gate-layered-hooks`: AC3.8 tham số (scope `stopGate: false` → `gate-stop` không chặn ở `<D>/be`; global `mcpDeny: ["srv"]` → `guard-mcp` deny `mcp__srv__x` ở `<X>`; global `agentModelGuard: "off"` → `guard-agent` không chặn), AC1.4 phần MCP (global hỏng → `guard-mcp` hỏi), AC3.9 (dòng `session-start` bắt đầu bằng `aip: mode hiệu lực = confined (nguồn scope <D>)`; hai scope cùng khai `mode` → nguồn `scope <D>/be`; mode từ file project → đường dẫn file); một kiểm cấu trúc: nguồn của bảy file `guard-bash`, `guard-files`, `guard-mcp`, `guard-agent`, `gate-stop`, `session-start`, `handoff-auto` đều gọi `globalGateFile(` (đọc bằng `fs.readFileSync`; `guard-bash` đỏ tới Task 4 nên kiểm này chỉ liệt kê sáu file trừ `guard-bash`, Task 4 thêm file thứ bảy). Chạy `--only gate-layered-hooks`: đỏ. Commit test đỏ: `test(hooks): cover layered gate in mcp, agent, stop and session hooks`.
- [ ] **Step 2:** sửa năm hook: seam `locate`/`loadGate`/`resolveRoots` hiện có nhận `globalFile` từ deps, `main()` truyền `globalGateFile()` (`handoff-auto`: tham số mặc định của `makeHandoffDeps`); `session-start` lấy nguồn từ `sources.mode`. Chạy `--only gate-layered-hooks`: xanh.
- [ ] **Step 3:** chạy `--only hook`, `--only guard-mcp`, `--only guard-agent`, `--only handoff-auto`, `--only model-hint`: xanh, không sửa test cũ.
- [ ] **Step 4:** commit `feat(hooks): read layered aip-gate in mcp, agent, stop and session hooks`.

### Task 4: guard-bash đọc gate theo tầng
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC1.4, AC3.5, AC3.7
**Files:**
- Modify: `core/hooks/scripts/guard-bash.mjs`
- Modify: `test/contract/99-gate-layered-hooks.contract.mjs`
- Test: `test/contract/99-gate-layered-hooks.contract.mjs`

**Interfaces:**
- Consumes: `` `readGate(dir, { globalFile, tracked })` `` của Task 2 (trả `roots` ngoài git theo scope)
- Produces: `decide(input, { globalFile })` của `guard-bash` nhận thêm seam

- [ ] **Step 1:** thêm vào `99-gate-layered-hooks`: AC3.5 Bash (scope `<D>` confined, bypass, cwd `<D>`: `touch <D>/x` → `null`, `touch <X>/x` → deny; cwd `<D>/be`: `touch <D>/other/x` → deny; phiên thường không deny), AC3.7 Bash (`echo {} > <file global>` ở ba mode, reason chứa đường dẫn và `file global`), AC1.4 Bash (global hỏng: `cat be/.env` cwd `<D>` → ask); thêm `guard-bash` vào kiểm cấu trúc `globalGateFile(` của Task 3. Chạy `--only gate-layered-hooks`: đỏ. Commit test đỏ: `test(hooks): cover layered gate in guard-bash`.
- [ ] **Step 2:** sửa `guard-bash.mjs`: `reader` nhận `globalFile` từ deps, `rootsOf()` dùng `roots` của gate theo tầng, reason file global ở nhánh `guardConfigHit`, `main()` truyền `globalGateFile()`. Chạy `--only gate-layered-hooks`: xanh.
- [ ] **Step 3:** chạy `--only hook`, `--only permission-modes`, `--only path-permissions`, `--only bash-chain`, `--only git-workflow-gate`: xanh, không sửa test cũ.
- [ ] **Step 4:** commit `feat(hooks): apply layered aip-gate in guard-bash`.

### Task 5: guard-bash tra allowEnvFiles theo từng file đích (R35)
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC3.1, AC3.2, AC3.3, AC3.4, AC3.10, AC3.11
**Files:**
- Modify: `core/hooks/scripts/guard-bash.mjs`
- Modify: `test/contract/99-gate-layered-hooks.contract.mjs`
- Test: `test/contract/99-gate-layered-hooks.contract.mjs`

**Interfaces:**
- Consumes: `` `envFilesAllowed(dir, { tracked, globalFile })` `` của Task 2; `walked()` và `secretOutsideRoots` hiện có trong `guard-bash.mjs`
- Produces: không có

- [ ] **Step 1:** thêm vào `99-gate-layered-hooks` test tham số R35 (phiên thường, `globalFile` tạm): AC3.1 (`cat be/.env`, PowerShell `Get-Content be\.env`, cwd `<D>` → `null`), AC3.2 (`cat .env` cwd `<X>` → ask; thêm scope `<X>` → `null`), AC3.3 (không global, project `<D>/be` `allowEnvFiles: true` không theo dõi: `cat be/.env` → `null`, `cat other/.env` → ask, `cat be/.env other/.env` → ask; global scope `<D>` + project `false` → ask), AC3.4 (`cat be/id_rsa`, `cat be/credentials.json` → ask), AC3.10 (5 ca → ask, ca UNC đếm 0 lời gọi `existsSync`/`statSync`/`git` qua seam; `cat be/.env` → `null`), AC3.11 (`cat */.env`, `grep -r KEY --include=*.env .` → `null`; ca Grep `glob: ".env*"` của AC3.11 đã phủ ở Task 2 cùng ca AC3.1). Chạy `--only gate-layered-hooks`: đỏ. Commit test đỏ: `test(hooks): require per-target env file check in guard-bash`.
- [ ] **Step 2:** thay `allowEnv(cwd)` ở nhánh `guarded` và `confined` bằng kiểm theo thứ tự R35 ở Global Constraints. Chạy `--only gate-layered-hooks`: xanh.
- [ ] **Step 3:** chạy `--only hook`, `--only permission-modes`, `--only path-permissions`, `--only hook-popup`: xanh, không sửa test cũ.
- [ ] **Step 4:** commit `feat(hooks): check allowEnvFiles per secret target in guard-bash`.

### Task 6: CLI hiển thị gate hiệu lực
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC1.3, AC1.4, AC4.1, AC4.2, AC4.3, AC4.4, AC4.5
**Files:**
- Modify: `cli/lib/permissions-cli.mjs`
- Modify: `cli/lib/mode.mjs`
- Modify: `core/skills/plan-execution/scripts/autonomy.mjs`
- Modify: `test/permissions.test.mjs`
- Modify: `test/mode.test.mjs`
- Test: `test/permissions.test.mjs`

**Interfaces:**
- Consumes: `` `resolveLayered(dir, { git, tracked, globalFile })` ``, `` `globalGateFile(homedir)` `` của Task 1
- Produces: `runPermissions(sub, { root, dryRun, out, err, run, globalFile })` và `runMode(..., { globalFile })` nhận thêm seam (mặc định `globalGateFile()`)

- [ ] **Step 1:** thêm vào `test/permissions.test.mjs`: AC4.1 (khối `Gate hiệu lực tại <D>/be` đúng bốn dòng nêu ở requirement), AC4.2 (cwd `<D>` ngoài git; không có global → dòng `Không có file global (<đường dẫn>)` và phần còn lại giống đầu ra cũ), AC4.3 (dòng `Khoá bị bỏ qua:` ba mục, cộng mục khoá scope sai của AC1.3), AC1.4 (global hỏng: `status` và `sync` exit 1, stderr nêu file, không ghi), AC4.5 (`sync` ở `<D>/be` và `aip init --full` ở `<D>/be2` vẫn có 4 rule `secrets`; `status` có dòng nhắc nguồn `scope <D>`). Thêm vào `test/mode.test.mjs`: AC4.4 (`aip mode status` cwd `<D>` nêu `confined` và `nguồn scope <D>`). Chạy `node test/permissions.test.mjs` và `node test/mode.test.mjs`: đỏ. Commit test đỏ: `test(cli): cover effective layered gate in permissions and mode status`.
- [ ] **Step 2:** sửa `permissions-cli.mjs` (khối gate, ignored, dòng nhắc `secrets`, global hỏng; nhánh `sync` vẫn dùng `allowEnvFiles` của file project), `mode.mjs` (`cliGate` báo global hỏng, status nêu nguồn), `autonomy.mjs` (đọc qua `resolveLayered` với `globalGateFile()`). Chạy hai file test: xanh.
- [ ] **Step 3:** chạy `node test/init.test.mjs`, `node test/status.test.mjs`, `node test/validate.mjs --only autonomy`: xanh, không sửa test cũ.
- [ ] **Step 4:** commit `feat(cli): show effective layered aip-gate and its sources`.

### Task 7: docs, README, spec, CHANGELOG
**Kind:** DOCS
**TDD:** không — chỉ chữ tài liệu, bằng chứng là bước đối chiếu khẳng định với code
**Ước lượng:** 30'
**Phủ AC:** AC5.1, AC5.2
**Files:**
- Modify: `docs/aip-gate.md`
- Modify: `docs/aip-gate_VI.md`
- Modify: `README.md`
- Modify: `README_VI.md`
- Modify: `docs/specs/hooks-gates/spec.md`
- Modify: `docs/specs/cli-wizard/spec.md`
- Modify: `CHANGELOG.md`

**Interfaces:**
- Consumes: hành vi đã hiện thực ở Task 1–6
- Produces: không có

- [ ] **Step 1:** `docs/aip-gate.md` và `_VI`: thay mục "Where the file lives" (bỏ câu "There is no global copy and no inheritance from parent directories"), thêm mục file global và `scopes` gồm vị trí file và lý do không theo `HOME`/`USERPROFILE`/`CLAUDE_CONFIG_DIR`, mẫu JSON DAPS + `envNew`, bảng gộp khớp AC2.1, mô hình tin cậy, giới hạn (T1, T3, T4, T8, T13, `aip status` không đọc global, 8.3/junction tới `.claude`). README mục Permission modes (README.md:434, README_VI.md:430) sửa câu "no global mode" và trỏ tới mục mới.
- [ ] **Step 2:** spec: hooks-gates đổi R4, R6, R20, thêm R34 (tầng, gộp, tin cậy), R35 (Bash theo từng đích); cli-wizard đổi R4; mỗi mục có hàng Lịch sử trỏ `2026-12-18-aip-gate-layered`. CHANGELOG `[Unreleased]` thêm một mục.
- [ ] **Step 3:** đối chiếu khẳng định với code: liệt kê từng khẳng định kiểm được (tên khoá, đường dẫn file global, thứ tự tầng, bảng gộp, trần 4 thư mục, chuỗi `Gate hiệu lực tại`, `Không có file global`, `nguồn scope`) và ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task; dòng lệch thì sửa docs hoặc gắn `[Unverified]`.
- [ ] **Step 4:** chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-18-aip-gate-layered/ --base master`: không có W10–W14. Commit `docs(hooks): document layered aip-gate and scopes`.

### Task 8: bump version và full suite
**Kind:** TOOLING
**TDD:** không — chỉ đổi version và lock; bằng chứng là `npm test` toàn bộ
**Ước lượng:** 15'
**Phủ AC:** AC1.5
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/contract/60-versions.contract.mjs`

**Interfaces:**
- Consumes: mọi thay đổi `core/` của Task 1–6
- Produces: không có

- [ ] **Step 1:** bump `core/.manifest.json` một bậc minor (tính năng mới); chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock`.
- [ ] **Step 2:** chạy `npm test`: exit 0; ghi số pass/fail vào ledger.
- [ ] **Step 3:** commit `chore(core): bump version for layered aip-gate`.
