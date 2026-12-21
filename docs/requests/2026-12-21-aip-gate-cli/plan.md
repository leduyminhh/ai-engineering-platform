# Lệnh aip cho global/scopes, permissions help và tài liệu gọn Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Người dùng ghi và xem cấu hình quyền global/scope bằng `aip mode|permissions … --scope`, có `aip permissions help`, và `docs/aip-gate*.md` mở bằng "Bắt đầu nhanh".
**Architecture:** Module thuần + I/O mỏng `cli/lib/scope-cli.mjs` ghi đúng một file (`globalGateFile()`); dispatcher `cli/lib/gate-dispatch.mjs` nhận seam `globalFile` để test không chạm home thật; `guard-bash` nhận thêm hai động từ ghi.
**Tech Stack:** Node 20+ ESM, zero dependency, `node:test` hoặc script `assert` như `test/mode.test.mjs`.
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** requirement.md

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/hooks/scripts/gate-file.mjs` | thêm `export` cho `scopeKeyError`, `normDir` (không đổi logic) | Task 1 |
| `core/skills/plan-execution/scripts/gate-file.mjs` | bản sao byte-giống của file trên | Task 1 |
| `cli/lib/scope-cli.mjs` (mới) | `scopeKeyOf`, `applyScope` (thuần); `runScopeSet`, `runScopeUnset`, `runScopeStatus`, `runScopes` (I/O) | Task 1, 2, 3 |
| `cli/lib/permissions-cli.mjs` | export `layeredLines`; thêm `PERMISSIONS_USAGE` có `help`/`env` | Task 2, 6 |
| `cli/lib/args.mjs` | cờ `--scope <dir>` → `args.scopeDir` | Task 4 |
| `cli/lib/gate-dispatch.mjs` (mới) | `runGateCommand`: kiểm cờ/lệnh con, chuyển tới `runMode`, `runPermissions`, `scope-cli`, help | Task 4, 6 |
| `cli/index.mjs` | `case 'mode'`/`'permissions'` gọi `runGateCommand`; `buildHelp()` sửa dòng `mode`, `permissions` | Task 4, 6 |
| `cli/lib/mode.mjs` | nhánh `guarded` ghi tường minh khi scope đặt mode khác (D5) | Task 5 |
| `cli/lib/scope-match.mjs` (mới) | `classifyScopes`, `depthOf`, `scopeModeAt`: luật so khớp scope dùng chung cho `mode.mjs` và `scope-cli.mjs` (tránh vòng import vì `scope-cli.mjs` đã import `mode.mjs`) | Task 5 |
| `cli/lib/permissions-help.mjs` (mới) | `permissionsHelp({ dir })` trả mảng dòng | Task 6 |
| `core/hooks/scripts/guard-bash.mjs` | `isModeChange` nhận `unset`; `isPermissionsSync` nhận `env` | Task 7 |
| `package.json` | thêm hai file test vào `npm test` | Task 1, 6 |
| `test/scope-cli.test.mjs` (mới) | test scope-cli, dispatcher, mode D5 | Task 1–5 |
| `test/permissions-help.test.mjs` (mới) | test help và ví dụ chạy được | Task 6 |
| `test/args.test.mjs` | ca `--scope` | Task 4 |
| `test/contract/99-gate-scope-cli.contract.mjs` (mới) | ca guard-bash của AC4.1 | Task 7 |
| `docs/aip-gate_VI.md`, `docs/aip-gate.md` | cấu trúc lại, rút gọn | Task 8, 9 |
| `docs/requests/2026-12-21-aip-gate-cli/docs-map.md` (mới) | bảng đoạn cũ → vị trí mới | Task 8 |
| `README.md`, `README_VI.md` | dòng lệnh `aip mode`, `aip permissions` | Task 10 |
| `docs/specs/hooks-gates/spec.md`, `docs/specs/cli-wizard/spec.md` | thêm R cho lệnh và guard | Task 10 |
| `docs/decisions/0012-cli-writes-global-gate-scopes.md` (mới) | ADR | Task 10 |
| `core/.manifest.json`, `test/versions.lock.json` hoặc file lock của `versions.mjs` | bump core, lock | Task 11 |

## Global Constraints

- Tên lệnh và cờ nguyên văn: `aip mode <guarded|confined|open> --scope <dir>`, `aip mode unset --scope <dir>`, `aip mode status --scope <dir>`, `aip mode scopes`, `aip permissions env <on|off> --scope <dir>`, `aip permissions help`, `aip mode help`; cờ phụ `--dry-run`, `--yes`; `args.scopeDir`.
- File ghi duy nhất: `globalGateFile()` (`<home>/.claude/aip-gate.json`, `os.userInfo().homedir`); code không đọc `HOME`/`USERPROFILE`/`CLAUDE_CONFIG_DIR`. Test truyền `globalFile` qua seam; không test nào ghi vào home thật và không test nào spawn `cli/index.mjs` với lệnh ghi.
- Lệnh chỉ ghi khoá `mode` hoặc `allowEnvFiles` trong `scopes.<khoá>`; không bao giờ ghi `mode` cấp cao nhất; giữ nguyên mọi khoá khác và thứ tự khoá; JSON `JSON.stringify(obj, null, 2) + '\n'`, không BOM.
- Ghi atomic: file tạm `aip-gate.json.<pid>.tmp` cùng thư mục (cờ `wx`) → đọc lại so nội dung → `renameSync`; lỗi nào cũng xoá file tạm.
- Từ chối `--scope` là gốc ổ đĩa, `/`, home của tài khoản khi không có `--yes`; thư mục phải tồn tại (trừ `unset`).
- Exit: 0 thành công; 2 dùng sai (đối số, cờ, đường dẫn không hợp lệ); 1 lỗi I/O hoặc file global hỏng.
- Help ≤ 50 dòng, mỗi dòng ≤ 100 ký tự (`[...line].length`); ba định nghĩa chế độ lấy từ `MODE_DEFS`, không chép tay.
- Văn bản cho người đọc: tiếng Việt có dấu, theo skill `engineering-writing-style`; commit header tiếng Anh `type(scope): summary`, qua `core:git-workflow`, không có dòng Co-Authored-By; một nhánh `feature/aip-gate-cli`.
- Chỉ `npm run build` trong worktree của phiên này, không build ở `E:\Mine\AI\ai-engineering-platform`.
- Lệnh kiểm: `node test/scope-cli.test.mjs`, `node test/permissions-help.test.mjs`, `node test/args.test.mjs`, `node test/mode.test.mjs`, `node test/validate.mjs --only <substr>`, toàn project `npm test` [giả định: chưa có `project-knowledge/quality-bar.md`, lấy từ CLAUDE.md].

## Review Focus

- Đầu vào `--scope` độc hại hoặc lạ (`..`, tên 8.3, `E:` không có `/`, dấu cách cuối) có thể tạo khoá mà resolver bỏ qua nhưng CLI báo thành công: Task 2 kiểm sau khi ghi rằng `resolveLayered(dir)` không đưa khoá vừa ghi vào `ignored`.
- Hai khoá trùng sau chuẩn hoá hoặc khác hoa/thường (win32): Task 1 (`applyScope`).
- Ghi dở khi lỗi hoặc file bị đổi giữa chừng, symlink/junction: Task 2.
- Agent chạy lệnh ghi qua các cách viết khác (`aip -y mode unset`, `npx aip permissions env on`, `s\ync`): Task 7 tái dùng bảng ca của `99-permission-modes-standard`.
- Tài liệu rút gọn làm rơi một ý an toàn: Task 8, 9 qua `docs-map.md`; không có test (văn xuôi không vào bộ test).

### Task 1: Phần thuần — chuẩn hoá khoá scope và áp thay đổi lên cấu hình
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC1.2, AC1.3, AC1.4, AC1.8
**Files:**
- Modify: `core/hooks/scripts/gate-file.mjs`
- Modify: `core/skills/plan-execution/scripts/gate-file.mjs`
- Create: `cli/lib/scope-cli.mjs`
- Modify: `package.json`
- Test: `test/scope-cli.test.mjs`

**Interfaces:**
- Consumes: `scopeKeyError(key, value)` và `normDir(p)` của `gate-file.mjs` (chưa export), `globalGateFile()`.
- Produces: `scopeKeyOf(dir, { home, yes, mustExist })` → `{ key }` hoặc `{ error: string, code: 2 }` (kiểm thư mục bằng `fs.statSync`; ca win32 chỉ chạy khi `process.platform` là win32); `applyScope(config, { key, patch, remove })` → `{ config, existingKey, removedKeys, changed }`, ném `Error` khi hai khoá trùng sau chuẩn hoá; `scopeKeyError`, `normDir` (export mới).

- [ ] **Step 1:** Viết test đỏ trong `test/scope-cli.test.mjs` (script `node:test`, thư mục tạm, không đụng home): bảng tham số cho `scopeKeyOf` với các ca của AC1.4 (tương đối, `~/x`, UNC, `$HOME/x`, không tồn tại, là file, gốc ổ đĩa/`/`, home, và ca chỉ win32: `/Work/DAPS`, `/e/Work`), ca `yes: true` cho gốc ổ đĩa và home; ca khoá chuẩn hoá (`\` → `/`, bỏ `/` cuối, giữ hoa thường gõ). Chạy `node test/scope-cli.test.mjs`, mong đợi đỏ (module chưa có).
- [ ] **Step 2:** Test `applyScope`: giữ khoá khác và thứ tự (kể cả `futureKey`, mục scope khác); cập nhật đúng khoá viết khác hoa/thường/dấu gạch thay vì thêm mới; hai khoá trùng → ném lỗi nêu cả hai khoá; `patch` giữ khoá khác của mục (`stopGate`); `remove` trả `removedKeys` và bỏ mục; `remove` khi không có mục → `changed: false`; `guarded` ghi `{ mode: 'guarded' }` tường minh. Chạy, mong đợi đỏ.
- [ ] **Step 3:** Thêm `export` cho `scopeKeyError` và `normDir` ở `core/hooks/scripts/gate-file.mjs`, chép nguyên sang bản của `plan-execution` (byte-giống). Tạo `cli/lib/scope-cli.mjs` với `scopeKeyOf`, `applyScope`. Thêm `node test/scope-cli.test.mjs` vào `package.json` script `test`. Chạy `node test/scope-cli.test.mjs` (xanh) và `node test/validate.mjs --only gate-file` (contract `98-gate-file` xanh).
- [ ] **Step 4:** Commit qua `core:git-workflow`: `feat(cli): add scope key normalizer and scope config patcher`.

### Task 2: Ghi atomic file global, `--dry-run`, output và hiệu lực
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.5, AC1.6, AC1.7, AC1.9
**Files:**
- Modify: `cli/lib/scope-cli.mjs`
- Modify: `cli/lib/permissions-cli.mjs`
- Test: `test/scope-cli.test.mjs`

**Interfaces:**
- Consumes: `scopeKeyOf`, `applyScope` (Task 1); `assertNotLinked` của `cli/lib/mode.mjs`; `resolveLayered`, `globalGateFile` của `gate-file.mjs`; `layeredLines` (export mới ở `permissions-cli.mjs`).
- Produces: `runScopeSet(patch, { dir, dryRun, yes, globalFile, out, err, fsApi })` và `runScopeUnset({ dir, dryRun, globalFile, out, err, fsApi })`, cùng trả mã thoát; `fsApi` mặc định `{ writeFileSync, readFileSync, renameSync, unlinkSync, mkdirSync }` để test chèn lỗi.

- [ ] **Step 1:** Viết test đỏ: AC1.1 (tạo file từ chưa có; stdout có đường dẫn `<G>`, `chỉ có hiệu lực khi phiên chạy bypassPermissions`; đổi `open` → `confined` cùng một khoá); AC1.5 (`dryRun`: stdout có nội dung scope, `<G>` byte-giống, thư mục `.claude` không được tạo); AC1.6 (`fsApi.renameSync` ném → exit 1, `<G>` giữ byte, không còn `*.tmp`; nội dung `<G>` bị `fsApi.readFileSync` trả khác lúc kiểm lại → exit 1 không ghi; `<G>` là symlink thì bỏ qua ca trên máy không tạo được symlink, ghi rõ trong test); AC1.7 (file hỏng → exit 1 stderr nêu `<G>`; `mode` cấp cao nhất giữ nguyên và stdout có `bị bỏ qua`; `deepEqual` rằng ngoài mục scope không khoá nào đổi trên mọi ca); AC1.9 (stdout có cảnh báo repo clone dưới scope và dòng `Hiệu lực tại <D>` với `[scope <D>]`). Chạy, mong đợi đỏ.
- [ ] **Step 2:** Cài `runScopeSet`, `runScopeUnset`: đọc `<G>` bằng `readFileSync` (ENOENT = `{}`), parse (hỏng → exit 1), `applyScope`, in diff, dừng nếu `dryRun`, `assertNotLinked`, `mkdirSync` rồi ghi `wx` file tạm, đọc lại `<G>` so với bản đã đọc, `renameSync`, `unlinkSync` file tạm khi lỗi. Sau ghi gọi `resolveLayered(dir, { globalFile })`: khoá vừa ghi có trong `ignored` thì báo lỗi và exit 1 (Review Focus 1). Export `layeredLines` ở `permissions-cli.mjs` và dùng nó cho dòng `Hiệu lực tại`.
- [ ] **Step 3:** Chạy `node test/scope-cli.test.mjs`, `node test/permissions.test.mjs` (xanh, `layeredLines` không đổi hành vi).
- [ ] **Step 4:** Commit qua `core:git-workflow`: `feat(cli): write scopes to the global gate file atomically`.

### Task 3: Xem scope — `status --scope` và `scopes`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC2.1, AC2.2
**Files:**
- Modify: `cli/lib/scope-cli.mjs`
- Test: `test/scope-cli.test.mjs`

**Interfaces:**
- Consumes: `layeredLines` (Task 2), `scopeKeyOf` (Task 1), `scopeKeyError`.
- Produces: `runScopeStatus({ dir, globalFile, out, err })` và `runScopes({ globalFile, out, err })`, trả mã thoát; cả hai không ghi file.

- [ ] **Step 1:** Viết test đỏ cho AC2.1 (mục khớp chính xác, scope bao phủ nông tới sâu, khối `Gate hiệu lực tại`, `Không có scope tại` khi thiếu mục mà vẫn in bao phủ; hai lần chạy không đổi byte `<G>`) và AC2.2 (một dòng mỗi scope: khoá, `mode=` hoặc `mode=-`, khoá khác; khoá sai `rel` ở `Khoá bị bỏ qua` kèm lý do; thiếu file → `Không có file global`). Chạy, mong đợi đỏ.
- [ ] **Step 2:** Cài hai hàm; `runScopeStatus` không bắt thư mục tồn tại. Chạy `node test/scope-cli.test.mjs` xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow`: `feat(cli): add aip mode scopes and status --scope`.

### Task 4: Nối lệnh — cờ `--scope`, dispatcher, `permissions env`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC1.8, AC5.4
**Files:**
- Create: `cli/lib/gate-dispatch.mjs`
- Modify: `cli/lib/args.mjs`
- Modify: `cli/index.mjs`
- Test: `test/args.test.mjs`
- Test: `test/scope-cli.test.mjs`

**Interfaces:**
- Consumes: `runScopeSet`, `runScopeUnset`, `runScopeStatus`, `runScopes` (Task 2, 3); `runMode`, `runPermissions`, `modeRoot`, `MODE_ARGS`, `PERMISSIONS_USAGE`.
- Produces: `parse()` nhận `--scope <v>`/`--scope=<v>` → `args.scopeDir` (`need()`); `runGateCommand(args, { cwd, globalFile, out, err, run })` → mã thoát, xử lý `args._[0]` ∈ `mode`, `permissions`.

- [ ] **Step 1:** Viết test đỏ: `args.test.mjs` (`--scope E:/x`, `--scope=E:/x`, thiếu giá trị, giá trị bắt đầu bằng `-` đều đúng như `--ledger-root`); trong `scope-cli.test.mjs` gọi `runGateCommand(parse([...]), { globalFile: <G>, cwd: <D>, … })` cho: `mode open --scope`, `mode guarded --scope` (ghi `guarded` tường minh và giữ `allowEnvFiles` — AC1.8), `permissions env off --scope`, `mode unset --scope` (liệt kê khoá đã gỡ; không có mục → exit 0 `Không có scope`), `mode status` không `--scope` vẫn đúng hành vi cũ; `--scope` với `mode status` chạy `runScopeStatus`; `--scope` kèm lệnh khác (`autonomy high --scope x`, `permissions sync --scope x`) → exit 2; `-g` với `mode`/`permissions` → exit 2 và câu nhắc `--scope`; `-g` với `autonomy` giữ câu cũ. Chạy, mong đợi đỏ.
- [ ] **Step 2:** Cài `args.mjs` và `gate-dispatch.mjs`, chuyển hai `case` trong `cli/index.mjs` sang gọi `runGateCommand` (giữ `autonomy` nguyên). Chạy `node test/args.test.mjs`, `node test/scope-cli.test.mjs`, `node test/mode.test.mjs` (không đổi kỳ vọng).
- [ ] **Step 3:** Commit qua `core:git-workflow`: `feat(cli): route --scope through a gate command dispatcher`.

### Task 5: `aip mode guarded` ở project khi scope đặt mode khác
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 15'
**Phủ AC:** AC3.1
**Files:**
- Modify: `cli/lib/mode.mjs`
- Modify: `cli/lib/scope-cli.mjs`
- Create: `cli/lib/scope-match.mjs`
- Test: `test/scope-cli.test.mjs`

**Interfaces:**
- Consumes: `cliGate(...).layered.sources.mode`, `applyMode`.
- Produces: không có (hành vi nhánh `guarded` của `runModeUnsafe`).

- [ ] **Step 1:** Viết test đỏ: `<G>` có scope `<D>` = `open`, repo con `<D>/be` (`git init`, file project chưa theo dõi), `runMode('guarded', { root: <D>/be, globalFile })` → file project có `"mode": "guarded"`, `runMode('status', …)` nêu `guarded` và nguồn là file project; ca đối chứng: không có scope nào đặt mode khác `guarded` → khoá `mode` bị bỏ như cũ. Chạy, mong đợi đỏ ca đầu.
- [ ] **Step 2:** Sửa nhánh `guarded` trong `runModeUnsafe` (design mục 4); in dòng `Giữ "mode": "guarded" tường minh vì scope <dir> đặt <mode>`. Chạy `node test/mode.test.mjs` (mọi ca cũ xanh, không sửa kỳ vọng) và `node test/scope-cli.test.mjs`.
- [ ] **Step 3:** Commit qua `core:git-workflow`: `fix(cli): pin guarded in project when a scope sets another mode`.

### Task 6: `aip permissions help` và `aip help`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC5.1, AC5.2, AC5.3, AC5.4
**Files:**
- Create: `cli/lib/permissions-help.mjs`
- Modify: `cli/lib/permissions-cli.mjs`
- Modify: `cli/lib/gate-dispatch.mjs`
- Modify: `cli/index.mjs`
- Modify: `package.json`
- Test: `test/permissions-help.test.mjs`

**Interfaces:**
- Consumes: `MODE_DEFS`; `runGateCommand`, `parse` (Task 4).
- Produces: `permissionsHelp({ dir })` → `string[]` (mặc định `dir = 'E:/Work/DAPS'`); `PERMISSIONS_USAGE` có `help`; `aip help permissions`.

- [ ] **Step 1:** Viết test đỏ `test/permissions-help.test.mjs`: (a) ba dòng `MODE_DEFS` nguyên văn; (b) ≤ 50 dòng, mỗi dòng ≤ 100 ký tự, không ký tự điều khiển; (c) có sơ đồ ba tầng (`global`, `scope`, `project`) và đúng bốn dòng ví dụ đánh số; (d) AC5.3: lấy mọi dòng bắt đầu `aip ` trong ví dụ (mỗi ví dụ một dòng lệnh; dòng có hai lệnh tách bằng khoảng trắng nhiều chữ thì tách), thay `dir` mặc định bằng `<D>`, chạy từng lệnh qua `runGateCommand(parse(...), { globalFile: <G>, cwd: <D>/<repo tạm> })`, mong exit 0; (e) `runGateCommand` với `['permissions','help']`, `['mode','help']` in cùng nội dung exit 0, `['permissions']` in usage nhắc `help` exit 2; (f) `aip help` (spawn `node cli/index.mjs help`, chỉ đọc, an toàn) không còn `chỉ project` ở dòng `mode`, có `--scope`, `unset`, `scopes`, `permissions help`, `permissions env`. Chạy, mong đợi đỏ.
- [ ] **Step 2:** Cài `permissionsHelp` theo bố cục ở design mục 6, nối `help` trong `gate-dispatch.mjs`, sửa `buildHelp()` và `PERMISSIONS_USAGE`, thêm `node test/permissions-help.test.mjs` vào `package.json`. Chạy `node test/permissions-help.test.mjs`, `node test/permissions.test.mjs`, `node test/args.test.mjs`.
- [ ] **Step 3:** Commit qua `core:git-workflow`: `feat(cli): add aip permissions help`.

### Task 7: `guard-bash` nhận `aip mode unset` và `aip permissions env` là lệnh ghi
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC4.1
**Files:**
- Modify: `core/hooks/scripts/guard-bash.mjs`
- Test: `test/contract/99-gate-scope-cli.contract.mjs`

**Interfaces:**
- Consumes: bảng ca và helper `rows`/`kind` của `test/contract/99-permission-modes-standard.contract.mjs` (chép cách dựng, không import chéo module).
- Produces: không có.

- [ ] **Step 1:** Viết test đỏ theo bảng ca của `99-permission-modes-standard` (cùng `decide()`, ba mode `guarded`/`confined`/`open`): `aip mode open --scope X`, `aip mode guarded --scope X`, `aip mode unset --scope X`, `aip -y mode unset --scope X`, `npx aip permissions env on --scope X`, `aip permissions env off --scope X` → `ask`/`deny`/`deny`; `aip mode status --scope X`, `aip mode scopes`, `aip permissions status`, `aip permissions help`, `aip mode help`, `aip permissions env --help`, `aip permissions` → `null`. Chạy `node test/validate.mjs --only gate-scope-cli`, mong đợi đỏ ở các ca `unset` và `env`.
- [ ] **Step 2:** Sửa `isModeChange` (thêm `unset` vào tập tên) và `isPermissionsSync` (nhận `env` cạnh `sync`) ở `guard-bash.mjs`, giữ nguyên shortcut đã ghi. Chạy `node test/validate.mjs --only permission-modes` và `--only gate-scope-cli` (xanh).
- [ ] **Step 3:** Commit riêng qua `core:git-workflow`: `fix(hooks): treat mode unset and permissions env as config writes`.

### Task 8: Viết lại `docs/aip-gate_VI.md` kèm `docs-map.md`
**Kind:** DOCS
**TDD:** không — tài liệu
**Ước lượng:** 30'
**Phủ AC:** AC6.1, AC6.2, AC6.3
**Files:**
- Modify: `docs/aip-gate_VI.md`
- Create: `docs/requests/2026-12-21-aip-gate-cli/docs-map.md`

**Interfaces:**
- Consumes: `permissionsHelp()` (nội dung ví dụ phải trùng), cấu trúc ở design mục 7.
- Produces: tiêu đề `##` của bản VI để Task 9 dịch tương ứng; `docs-map.md`.

- [ ] **Step 1:** Giao model `sonnet` (không dùng `haiku`: văn bản an toàn cần giữ nghĩa). Đọc `docs/aip-gate_VI.md` bản gốc và `design.md` mục 7, lập danh sách đoạn cũ trong `docs-map.md` (bảng `đoạn cũ → vị trí mới → ghi chú gộp/rút`), gồm mọi mục con của `Giới hạn của file global`, `Giới hạn`, `Mô hình tin cậy` và mọi nhãn `[Unverified`.
- [ ] **Step 2:** Viết lại file: `## Bắt đầu nhanh` ngay sau đoạn mở (bảng ba chế độ dùng nguyên văn `MODE_DEFS`, sơ đồ tầng, bốn mẫu lệnh trùng help, kiểm tra và quay về `guarded`; ≤ 70 dòng), rồi các mục theo design mục 7; gộp hai danh sách giới hạn thành một mục theo chủ đề; bỏ câu lặp và câu dẫn; giữ nguyên số liệu, tên khoá, thuật ngữ, nhãn `[Unverified`; thêm mục `Cấu hình bằng lệnh` ngắn (bề mặt lệnh, `--scope`, `unset`, `scopes`, `env`).
- [ ] **Step 3:** Đối chiếu khẳng định với code (task DOCS): liệt kê tên lệnh, cờ, giá trị mặc định, số trong phần mới viết; kiểm bằng grep `cli/lib/*.mjs`, `core/hooks/scripts/*.mjs`, `docs-map.md`; báo bảng `khẳng định → file:line → khớp|lệch` trong báo cáo task; sửa dòng lệch.
- [ ] **Step 4:** Chạy `wc -l docs/aip-gate_VI.md` (≤ 360) và `grep -c "Unverified" docs/aip-gate_VI.md` (không dưới 8 — gộp hai ý cùng một câu thì ghi lý do trong `docs-map.md`); commit qua `core:git-workflow`: `docs(gate): restructure aip-gate_VI around a quick start`.

### Task 9: Chuyển `docs/aip-gate.md` cho khớp bản VI
**Kind:** DOCS
**TDD:** không — tài liệu
**Ước lượng:** 30'
**Phủ AC:** AC6.1, AC6.2, AC6.3
**Files:**
- Modify: `docs/aip-gate.md`

**Interfaces:**
- Consumes: bản VI đã viết (Task 8), `docs-map.md`.
- Produces: không có.

- [ ] **Step 1:** Giao model `sonnet`. Dịch cấu trúc và nội dung bản VI mới sang tiếng Anh theo cùng thứ tự `##`/`###` (`## Quick start` đầu tiên); giữ khối mã, lệnh và nhãn `[Unverified]` giống hệt; văn phong tự nhiên, không dịch từng chữ.
- [ ] **Step 2:** Đối chiếu bằng lệnh: `grep -n "^##" docs/aip-gate.md docs/aip-gate_VI.md` cùng số lượng và thứ tự; `grep -c "Unverified"` hai file khớp; so tập khối mã (cùng số khối ```` ``` ````); `wc -l docs/aip-gate.md` ≤ 380. Ghi kết quả vào báo cáo task, kèm bảng khẳng định → file:line → khớp|lệch cho khẳng định mới (task DOCS).
- [ ] **Step 3:** Commit qua `core:git-workflow`: `docs(gate): align aip-gate.md with the quick start layout`.

### Task 10: README, spec sống và ADR-0012
**Kind:** DOCS
**TDD:** không — tài liệu
**Ước lượng:** 25'
**Phủ AC:** AC6.4
**Files:**
- Modify: `README.md`
- Modify: `README_VI.md`
- Modify: `SHELL_SETUP.md`
- Modify: `completions/aip.bash`
- Modify: `completions/aip.zsh`
- Modify: `docs/specs/hooks-gates/spec.md`
- Modify: `docs/specs/cli-wizard/spec.md`
- Create: `docs/decisions/0012-cli-writes-global-gate-scopes.md`

**Interfaces:**
- Consumes: hành vi đã cài ở Task 1–7.
- Produces: không có.

- [ ] **Step 1:** Giao model `sonnet`. `--scope` nay là thư mục của scope (`aip mode`, `aip permissions env`), không còn là bí danh của `-g`: sửa `README.md` dòng 282, `README_VI.md` dòng 276, `SHELL_SETUP.md` dòng 42 và 64–65, `completions/aip.bash`, `completions/aip.zsh` (bỏ `--scope global`, đặt `-g/--global`). `README_VI.md` dòng 265–266 và `README.md` dòng tương ứng: thêm `--scope`, `unset`, `scopes`, `permissions env`, `permissions help`; bỏ `chỉ phạm vi project` ở hai dòng đó; sửa câu "chỉ phạm vi project; `-g` bị từ chối" ở mục `confined`/`open` (README_VI dòng 432–433) cho khớp.
- [ ] **Step 2:** Thêm R mới vào hai spec (R đánh số tiếp theo R hiện có, mỗi R có `Nguồn`): hooks-gates (guard nhận `mode unset`, `permissions env`), cli-wizard (`--scope`, `scopes`, `env`, `help`, guarded tường minh, chặn gốc ổ đĩa/home).
- [ ] **Step 3:** Viết ADR-0012 (MADR 4.0, Status `Proposed` để người dùng chốt): quyết định CLI ghi đúng một file global, chỉ `mode` và `allowEnvFiles` bằng lệnh, `guard-bash` coi động từ ghi như `aip mode <tên>`, từ chối scope gốc ổ đĩa/home khi thiếu `--yes`; phương án bị loại: `-g`, lệnh tổng quát `aip gate set`.
- [ ] **Step 4:** Đối chiếu khẳng định mới với code (bảng `khẳng định → file:line → khớp|lệch`), chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-21-aip-gate-cli` (còn W9/W11 nếu có thì nêu), commit qua `core:git-workflow`: `docs(gate): document scope commands in readme, specs and adr`.

### Task 11: Bump core, lock version, build và chạy toàn bộ suite
**Kind:** TOOLING
**TDD:** không — task kiểm, không thêm hành vi
**Ước lượng:** 15'
**Phủ AC:** AC7.1, AC7.2
**Files:**
- Modify: `core/.manifest.json`
- Modify: file lock mà `node cli/lib/versions.mjs --lock` ghi

**Interfaces:**
- Consumes: mọi thay đổi `core/` ở Task 1 và 7.
- Produces: không có.

- [ ] **Step 1:** Bump `core/.manifest.json` từ `1.55.1` lên `1.55.2` (đúng một lần); trong worktree này chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock`.
- [ ] **Step 2:** Chạy `npm test` (exit 0; ghi số kiểm) và `npm run validate` (exit 0). Kiểm `docs/architecture.md` mục "Lệnh: ghi chú" có liệt kê module test: thêm hai file test mới nếu danh sách đó bắt buộc đầy đủ (contract kiểm).
- [ ] **Step 3:** Commit qua `core:git-workflow`: `chore(core): bump core to 1.55.2 for scope cli`. Reviewer bảo mật (`opus`) chạy ở review cuối trên `MERGE_BASE..HEAD` theo AC7.2.
