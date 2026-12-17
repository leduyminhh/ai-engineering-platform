# Chuẩn hoá cấu hình permission của aip — Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** policy permissions của aip bám schema Claude Code hiện hành: thêm nhóm `allow` (lệnh đọc cụ thể), khoá `additionalDirectories`/`blockWritesOutsideWorkingDirectories`/`blockReadsOutsideWorkingDirectories`, nhận `WebFetch(domain:…)`; thêm `aip permissions sync|status` cập nhật tập rule của aip mà giữ rule/khoá người dùng; `aip mode` nhận diện bản aip sinh theo tập hợp. H6 và mọi hook hiện có giữ nguyên (trừ nhận diện `aip permissions sync`).

**Architecture:** `core/permissions/policy.json` nâng `version: 2` thành nguồn duy nhất của rule và khoá native. `cli/lib/permissions.mjs` là nơi duy nhất dựng, kiểm và nhận diện khối `permissions` (hàm thuần); `cli/lib/permissions-cli.mjs` là lớp I/O mỏng cho lệnh mới; `cli/lib/mode.mjs` import lại thay vì giữ bản sao và chuyển từ so byte sang so theo tập hợp. Hook `guard-bash` chỉ thêm nhánh nhận diện `aip permissions sync` là thay đổi cấu hình quyền.

**Tech Stack:** Node.js 20+, ESM thuần, zero runtime dependency, không build step. Test chạy trực tiếp từ source.

**Spec:** design.md

**Kiểm thử:** TDD

**Requirement:** requirement.md

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/permissions/policy.json` | Policy v2: 5 nhóm + 4 khoá cấp gốc | Task 1 |
| `cli/lib/permissions.mjs` | Kiểm policy v2, dựng khối `permissions`, nhận diện rule aip, `syncSettings` (thuần) | Task 1, 2, 3 |
| `test/contract/92-permissions.contract.mjs` | Pin schema v2, `WebFetch(domain:)`, nhóm `allow` | Task 1 |
| `test/init.test.mjs` | Pin nội dung `settings.json` do `init --full` sinh + cảnh báo gợi ý sync | Task 1, 5 |
| `cli/lib/mode.mjs` | Bỏ bản sao helper; `isAipGenerated`; gọi `syncSettings` trước `applyMode` | Task 2, 5 |
| `test/mode.test.mjs` | Pin `statusOf`/`applyMode` theo tập hợp; AC1.8, AC5.3 | Task 2, 5 |
| `test/permissions.test.mjs` | Test mới: `syncSettings` thuần + lệnh `aip permissions` | Task 3, 4 |
| `cli/lib/permissions-cli.mjs` | Lớp I/O `runPermissions` (`sync`, `status`) | Task 4 |
| `cli/index.mjs` | Route `aip permissions sync|status` | Task 4 |
| `cli/lib/args.mjs` | Parse `--dry-run` | Task 4 |
| `package.json` | Thêm `test/permissions.test.mjs` vào script `test` | Task 4 |
| `cli/lib/init.mjs` | Cảnh báo khi `settings.json` đã có: nêu `aip permissions sync` | Task 5 |
| `core/hooks/scripts/guard-bash.mjs` | Nhận `aip permissions sync` là thay đổi cấu hình quyền | Task 6 |
| `test/contract/94-permission-modes.contract.mjs` | Test AC7.3 cho `aip permissions sync|status` | Task 6 |
| `docs/aip-gate.md`, `docs/aip-gate_VI.md` | Nêu `aip permissions`, nhóm `allow`, khoá native, bỏ câu "trùng byte" | Task 7 |
| `README.md`, `README_VI.md` | Mục Permission policy / Chính sách quyền | Task 7 |
| `docs/specs/hooks-gates/spec.md` | Thêm R30, R31; sửa chữ R7/R8/R23/R24 | Task 7 |
| `docs/specs/cli-wizard/spec.md` | R4: `aip mode` so theo tập hợp + lệnh `aip permissions` | Task 7 |
| `core/.manifest.json` | Bump minor cho nội dung policy đổi | Task 7 |

## Global Constraints

- Zero dependency, chỉ Node built-in. Không build step; mọi lệnh chạy trực tiếp từ source.
- UTF-8 **không BOM**, LF. Ghi JSON bằng `JSON.stringify(x, null, 2) + '\n'`.
- Mọi đường dẫn ghi `.claude/settings.json` đi qua `assertNotLinked` + `writeText` của `cli/lib/mode.mjs`.
- `policy.json` `version` phải là **2**; `checkPolicy` từ chối version khác, nhóm lạ, `allow` rỗng.
- Nhóm `allow` chỉ gồm đúng 8 rule (đổi từ 11 ở G3, Task 8): `Bash(ls *)`, `Bash(cat *)`, `Bash(pwd *)`, `Bash(head *)`, `Bash(tail *)`, `Bash(grep *)`, `Bash(wc *)`, `Bash(git status *)`. Không `"Bash"` trần, không `Bash(*)`, không lệnh khác.
- Tập khoá cấp gốc của policy: `additionalDirectories`, `blockWritesOutsideWorkingDirectories`, `blockReadsOutsideWorkingDirectories`, `sandbox`. **Không** có `defaultMode`, `denyInsteadOfPrompting`, `disableBypassPermissionsMode`.
- `EMPTY_PERMISSIONS` giữ nguyên nội dung `{"permissions":{"deny":[],"ask":[]}}` + `\n`.
- `permissions.mjs` **không** import `mode.mjs` (tránh import vòng); `mode.mjs` import `permissions.mjs`.
- `sync` chỉ sở hữu các **rule** trong `allow`/`deny`/`ask`. Khoá policy khai mà file khác giá trị: giữ giá trị file + cảnh báo. Khoá **không thuộc policy** (`defaultMode`, …): giữ nguyên, không cảnh báo.
- Rule không còn trong policy hiện tại được coi là rule người dùng: giữ lại.
- Không xoá `R1–R25` của `docs/specs/hooks-gates/spec.md`; chỉ thêm R30, R31 và sửa chữ R7/R8/R23/R24.
- Không đổi `MODE_DEFS`, không đổi `GATE_KEYS` 20 khoá, không đổi luật H1–H6.
- Ngôn ngữ: văn bản cho người đọc bằng tiếng Việt có dấu; identifier, khoá JSON, tên lệnh bằng tiếng Anh.
- Mỗi lệnh Bash một lần gọi, không `&&`.
- Commit qua `core:git-workflow`: header tiếng Anh `type(scope): summary`, body tiếng Việt, `git commit -F`, không `Co-Authored-By`.

## Review Focus

- **Rule người dùng trùng cú pháp rule aip:** `aipRules()` coi mọi rule thuộc policy hiện tại là của aip, nên một rule người dùng viết đúng bằng rule aip sẽ bị thay theo policy — chấp nhận, ghi trong tài liệu Task 7. Task 3 kiểm ca rule người dùng **khác** cú pháp.
- **`syncSettings` giữ byte khi không đổi:** file đã đúng phải trả `text` y hệt (không format lại JSON), nếu không chạy lại lần hai sẽ luôn "có thay đổi". Task 3 kiểm idempotent.
- **`deny: []` với `allowEnvFiles: true`:** mảng rỗng phải vẫn xuất hiện, không bị bỏ khoá. Task 1 kiểm.
- **Khoá lạ trong `permissions`:** `defaultMode` do người dùng đặt phải sống sót qua `sync` và qua `aip mode` chuyển chế độ. Task 3 + Task 5 kiểm.
- **`aip permissions status` không ghi file:** Task 4 kiểm mtime/nội dung không đổi; đây là ca dễ hỏng nhất khi tách hàm I/O.

### Task 1: Policy v2, validator và builder

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30 phút
**Phủ AC:** AC2.1, AC2.2, AC2.3, AC2.4, AC3.1, AC3.2, AC4.1
**Files:**
- Modify: `core/permissions/policy.json`
- Modify: `cli/lib/permissions.mjs`
- Test: `test/contract/92-permissions.contract.mjs`
- Test: `test/init.test.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `POLICY_VERSION = 2`, `loadPolicy(file?)`, `checkPolicy(policy) -> string[]`, `isValidRule(rule) -> boolean`, `buildClaudePermissions(policy, { allowEnvFiles }) -> { permissions: { deny, ask, allow, additionalDirectories?, blockWritesOutsideWorkingDirectories?, blockReadsOutsideWorkingDirectories?, sandbox? } }`

- [ ] **Step 1:** Sửa `test/contract/92-permissions.contract.mjs` trước: `GROUPS` thêm `allow: 'allow'`; `good()` dùng `version: 2` kèm 4 khoá cấp gốc; `ruleCases` đổi `['WebFetch(domain:x)', false]` thành `true` và thêm ca `WebFetch(domain:*.example.com)`, `WebFetch(domain:)` (false); thêm ca policy sai: `version: 1`, `allow` rỗng, `allow` chứa `Bash(*)`, `allow` chứa `Bash(rm *)`, `additionalDirectories` không phải mảng chuỗi, `blockWritesOutsideWorkingDirectories` không phải boolean, `sandbox.enabled` không phải boolean, khoá cấp gốc lạ.
- [ ] **Step 2:** Chạy `node test/validate.mjs --only 92-permissions` — mong đợi **đỏ** ở các ca mới.
- [ ] **Step 3:** Sửa `core/permissions/policy.json` lên `version: 2`, thêm nhóm `allow` ở Global Constraints (Task 8 đổi còn 8 rule) và 4 khoá cấp gốc (Task 8 gỡ chúng khỏi policy mặc định; ban đầu: `additionalDirectories: []`, `blockWritesOutsideWorkingDirectories: true`, `blockReadsOutsideWorkingDirectories: true`, `sandbox: { enabled: false, autoAllowBashIfSandboxed: false, filesystem: {}, network: {} }`).
- [ ] **Step 4:** Sửa `cli/lib/permissions.mjs`: `POLICY_VERSION = 2`; `REQUIRED_GROUPS` thành bảng `{ action, required }` gồm 5 nhóm; thêm mẫu `/^WebFetch\(domain:[^()\x00-\x1f\x7f]+\)$/`; `checkPolicy` kiểm version, đủ 5 nhóm, action đúng, `allow` không rỗng và mỗi rule thuộc tập 11 tiền tố lệnh đọc, kiểm kiểu 4 khoá cấp gốc, từ chối khoá cấp gốc lạ; `buildClaudePermissions` dựng `deny`/`ask`/`allow` + khoá native có điều kiện, không bao giờ xuất `defaultMode`.
- [ ] **Step 5:** Cập nhật `test/init.test.mjs` cho schema mới (các pin đọc `permissions` phải chấp nhận 3 mảng + khoá native).
- [ ] **Step 6:** Chạy `node test/validate.mjs --only 92-permissions` — mong đợi **xanh**. Rồi `node test/init.test.mjs` — xanh.
- [ ] **Step 7:** Commit task.

### Task 2: Nhận diện rule của aip bằng tập hợp

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30 phút
**Phủ AC:** AC5.1, AC5.2
**Files:**
- Modify: `cli/lib/permissions.mjs`
- Modify: `cli/lib/mode.mjs`
- Test: `test/mode.test.mjs`

**Interfaces:**
- Consumes: `buildClaudePermissions` (Task 1), `loadPolicy` (Task 1)
- Produces: `aipRules(policy?) -> Set<string>`, `leftoverIn(settingsText, policy?) -> string[]`, `EMPTY_PERMISSIONS: string`, `generated(allowEnvFiles) -> string`, `isAipGenerated(settingsText, allowEnvFiles) -> boolean`

- [ ] **Step 1:** Viết test mới trong `test/mode.test.mjs`: `statusOf` trả `'aip-ask'` khi file chứa đúng bộ rule aip v2 ở 3 mảng **bất kể thứ tự**; trả `'custom-with-aip-rules'` khi có thêm rule người dùng và `leftoverRules` liệt kê đúng rule aip; không coi là bản aip sinh khi lệch một phần tử; `isAipGenerated` false với file v2 thiếu rule.
- [ ] **Step 2:** Chạy `node test/mode.test.mjs` — mong đợi **đỏ**.
- [ ] **Step 3:** Chuyển `aipRules()`, `leftoverIn()`, `EMPTY_PERMISSIONS`, `generated()` từ `cli/lib/mode.mjs` sang `cli/lib/permissions.mjs` và export; mở rộng chúng sang cả 3 mảng `allow`/`deny`/`ask`; thêm `isAipGenerated` (parse JSON, chấp nhận thiếu mảng = rỗng, so tập rule từng mảng với `buildClaudePermissions`).
- [ ] **Step 4:** Sửa `cli/lib/mode.mjs`: xoá bản sao, import từ `./permissions.mjs`; `applyMode` và `statusOf` dùng `isAipGenerated` thay so byte; giữ nguyên nhánh `EMPTY_PERMISSIONS` và nhãn `SETTINGS_LABEL`.
- [ ] **Step 5:** Chạy `node test/mode.test.mjs` — xanh. Rồi `node test/validate.mjs --only 94-permission-modes --only 99-permission-modes-standard` — xanh.
- [ ] **Step 6:** Commit task.

### Task 3: `syncSettings` thuần

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30 phút
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.6
**Files:**
- Modify: `cli/lib/permissions.mjs`
- Test: `test/permissions.test.mjs`

**Interfaces:**
- Consumes: `buildClaudePermissions` (Task 1), `aipRules` (Task 2)
- Produces: `syncSettings(text, policy, { allowEnvFiles }) -> { text: string, diff: { allow: {added,removed,unchanged}, deny: {...}, ask: {...}, keys: {added, warned} }, warnings: Array<{ key, user, policy }> }`

- [ ] **Step 1:** Tạo `test/permissions.test.mjs` với các ca `syncSettings`: gỡ rule aip cũ không còn trong policy; giữ rule người dùng khác cú pháp; thêm rule aip mới theo thứ tự nhóm; khoá policy lệch → giữ giá trị file + cảnh báo; khoá `defaultMode` → giữ, **không** cảnh báo; idempotent (gọi hai lần, lần hai `text` y hệt); JSON hỏng → ném lỗi `E_SETTINGS_INVALID`; `allowEnvFiles: true` → `deny` rỗng nhưng vẫn có khoá.
- [ ] **Step 2:** Chạy `node test/permissions.test.mjs` — mong đợi **đỏ** (file chưa có hàm).
- [ ] **Step 3:** Cài `syncSettings` trong `cli/lib/permissions.mjs` theo design §3: parse (bỏ BOM), giữ rule ngoài `aipRules`, nối rule aip theo thứ tự nhóm cho từng mảng, giữ khoá khác, so 4 khoá policy, trả `text` giữ nguyên byte khi không đổi.
- [ ] **Step 4:** Chạy `node test/permissions.test.mjs` — xanh.
- [ ] **Step 5:** Commit task.

### Task 4: Lệnh `aip permissions sync|status`

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30 phút
**Phủ AC:** AC1.4, AC1.5, AC1.7, AC6.1, AC6.2, AC6.3
**Files:**
- Create: `cli/lib/permissions-cli.mjs`
- Modify: `cli/index.mjs`
- Modify: `cli/lib/args.mjs`
- Modify: `package.json`
- Test: `test/permissions.test.mjs`

**Interfaces:**
- Consumes: `syncSettings` (Task 3), `generated`, `EMPTY_PERMISSIONS` (Task 2), `cliGate`, `modeRoot`, `assertNotLinked` (mode.mjs)
- Produces: `runPermissions(sub, { root, dryRun, out, err, run }) -> number` (exit code)

- [ ] **Step 1:** Thêm test trong `test/permissions.test.mjs` dùng seam `runPermissions` (inject `out`/`err`/`run`, `root` trỏ thư mục tạm): chưa có file → tạo bản `generated`; chưa có file + mode `confined` → tạo `EMPTY_PERMISSIONS`; `--dry-run` không ghi; `-g`/sub lạ/đối số thừa → exit 2; JSON hỏng → exit 1, file không đổi; `.claude` là symlink → exit 1; `status` trên file đồng bộ in đủ mảng + không ghi.
- [ ] **Step 2:** Chạy `node test/permissions.test.mjs` — mong đợi **đỏ**.
- [ ] **Step 3:** Viết `cli/lib/permissions-cli.mjs` với `runPermissions` theo design §4: đọc `cliGate`, nhánh `text == null` theo mode, early-return khi `EMPTY_PERMISSIONS` + `confined`/`open`, in diff, `assertNotLinked` rồi `writeText` khi không `--dry-run`, `status` chỉ đọc.
- [ ] **Step 4:** Thêm route `case 'permissions'` trong `cli/index.mjs` (chặn `-g`, kiểm sub, exit 2 khi sai) và `--dry-run` trong `cli/lib/args.mjs`; thêm dòng help.
- [ ] **Step 5:** Thêm `test/permissions.test.mjs` vào script `test` của `package.json`.
- [ ] **Step 6:** Chạy `node test/permissions.test.mjs` — xanh. Rồi `node cli/index.mjs --help` để kiểm dòng help.
- [ ] **Step 7:** Commit task.

### Task 5: `aip mode` gọi sync, giữ file sửa tay

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25 phút
**Phủ AC:** AC1.8, AC5.3, AC5.4, AC4.2
**Files:**
- Modify: `cli/lib/mode.mjs`
- Modify: `cli/lib/init.mjs`
- Test: `test/mode.test.mjs`
- Test: `test/init.test.mjs`

**Interfaces:**
- Consumes: `syncSettings` (Task 3), `isAipGenerated` (Task 2)
- Produces: không có API mới (thay đổi hành vi `runModeUnsafe`)

- [ ] **Step 1:** Thêm test: `aip mode confined` trên file sửa tay giữ nguyên byte và in "đã sửa tay nên giữ nguyên" (AC4.3 cũ vẫn xanh); chuỗi `guarded → confined → open → guarded` với policy v2 không rơi `custom-with-aip-rules`; `aip mode` không ghi khi file custom; `aip mode guarded` trên `EMPTY_PERMISSIONS` sinh lại bản v2.
- [ ] **Step 2:** Chạy `node test/mode.test.mjs` — mong đợi **đỏ**.
- [ ] **Step 3:** Trong `runModeUnsafe`, trước `applyMode`: nếu `settingsText != null` và khác `EMPTY_PERMISSIONS`, gọi `syncSettings` để tính text nhận diện; **không ghi** kết quả sync khi file không phải bản aip sinh; giữ nguyên nhánh ghi của `applyMode`.
- [ ] **Step 4:** Sửa cảnh báo trong `cli/lib/init.mjs` để nêu `aip permissions sync`; cập nhật pin tương ứng trong `test/init.test.mjs`.
- [ ] **Step 5:** Chạy `node test/mode.test.mjs` và `node test/init.test.mjs` — xanh.
- [ ] **Step 6:** Commit task.

### Task 6: `guard-bash` nhận `aip permissions sync`

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20 phút
**Phủ AC:** AC7.2, AC7.3
**Files:**
- Modify: `core/hooks/scripts/guard-bash.mjs`
- Test: `test/contract/94-permission-modes.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có API mới

- [ ] **Step 1:** Thêm test trong `test/contract/94-permission-modes.contract.mjs`: `aip permissions sync` → ask ở `guarded`, deny ở `confined`/`open` (bypass); `aip permissions status` → không quyết định; `ai-engineering-platform permissions sync` và `node cli/index.mjs permissions sync` cũng bị bắt; `aip permissions` không sub → cho qua.
- [ ] **Step 2:** Chạy `node test/validate.mjs --only 94-permission-modes` — mong đợi **đỏ**.
- [ ] **Step 3:** Sửa `core/hooks/scripts/guard-bash.mjs`: mở rộng nhận diện cạnh `isModeChange` để `aip|ai-engineering-platform|cli/index.mjs` + token `permissions` + token `sync` tính là thay đổi cấu hình quyền, dùng đúng nhánh `CONFIG_TEXT`/`CONFIG_DENY_TEXT` và mức theo mode hiện có; giữ `status`, `--help`, không sub là cho qua.
- [ ] **Step 4:** Chạy `node test/validate.mjs --only 94-permission-modes --only 90-hooks --only 99-permission-modes-standard --only 99-path-permissions` — xanh.
- [ ] **Step 5:** Commit task.

### Task 7: Tài liệu, spec và version

**Kind:** DOCS
**TDD:** không — cập nhật tài liệu, không có hành vi runtime mới ngoài phần đã kiểm ở Task 1–6
**Ước lượng:** 30 phút
**Phủ AC:** AC7.1, AC8.1, AC8.2, AC8.3, AC8.4
**Files:**
- Modify: `docs/aip-gate.md`
- Modify: `docs/aip-gate_VI.md`
- Modify: `README.md`
- Modify: `README_VI.md`
- Modify: `docs/specs/hooks-gates/spec.md`
- Modify: `docs/specs/cli-wizard/spec.md`
- Modify: `core/.manifest.json`
- Modify: `plugins/_versions.lock.json` (sinh bởi `node cli/lib/versions.mjs --lock` ở Step 6)
- Test: `test/permissions.test.mjs` (AC7.1 và truy vết AC8.2–AC8.4 cho công cụ kiểm request)
- Test: `test/mode.test.mjs` (truy vết AC5.4)

**Interfaces:**
- Consumes: `syncSettings`, `runPermissions`, `aipRules` (Task 2–4)
- Produces: không có

- [ ] **Step 1:** Cập nhật `docs/aip-gate.md` + `docs/aip-gate_VI.md`: thêm mục `aip permissions sync|status`; nêu nhóm `allow` chỉ gồm lệnh đọc cụ thể; nêu 3 khoá native + `sandbox` là tuỳ chọn tắt mặc định; nêu rõ `defaultMode`/`denyInsteadOfPrompting`/`disableBypassPermissionsMode` không được aip đặt; sửa câu "trùng byte" của `aip mode` thành so theo tập hợp.
- [ ] **Step 2:** Cập nhật mục **Permission policy** của `README.md` và **Chính sách quyền** của `README_VI.md`: policy v2, nhóm `allow`, lệnh sync/status; giữ nguyên các từ mà pin test đang đòi (`core/permissions/policy.json`, `.claude/settings.json`, `Cursor`, `Codex`, `Antigravity`, `allowEnvFiles`).
- [ ] **Step 3:** Cập nhật `docs/specs/hooks-gates/spec.md`: thêm **R30** (policy v2 + 4 khoá native, nhóm `allow`) và **R31** (`aip permissions sync|status`, `aip mode` so theo tập hợp, `guard-bash` nhận `aip permissions sync`); sửa chữ R7/R8/R23/R24 nếu đang nói rule `deny`/`ask` là toàn bộ rule; cập nhật dòng `Cập nhật:`; không xoá R nào.
- [ ] **Step 4:** Cập nhật `docs/specs/cli-wizard/spec.md` R4: `aip mode` so theo tập hợp, thêm `aip permissions sync|status`.
- [ ] **Step 5:** Đối chiếu khẳng định với code (bắt buộc cho task DOCS): liệt kê mọi tên khoá, tên lệnh, số rule, giá trị mặc định vừa viết; grep/đọc file nguồn; ghi bảng `khẳng định → file:line → khớp|lệch`; dòng `lệch` thì sửa docs hoặc gắn `[Unverified]`.
- [ ] **Step 6:** Bump `core/.manifest.json` minor; chạy `npm run build`; chạy `node cli/lib/versions.mjs --lock`.
- [ ] **Step 7:** Chạy `node test/validate.mjs --build --only versions` — xanh; `node test/validate.mjs --only 23-agent-permissions --only permission-modes` — xanh.
- [ ] **Step 8:** Chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-16-permissions-standardization/` — 0 cảnh báo.
- [ ] **Step 9:** Commit task.

### Task 8: Siết policy theo quyết định G3 (allow 8 lệnh, sync không hạ rule, bỏ khoá native mặc định)

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 60 phút
**Phủ AC:** AC1.1, AC1.3, AC2.1, AC2.2, AC2.4, AC4.1, AC8.1
**Files:**
- Modify: `core/permissions/policy.json`
- Modify: `cli/lib/permissions.mjs`
- Modify: `docs/aip-gate.md`
- Modify: `docs/aip-gate_VI.md`
- Modify: `README.md`
- Modify: `README_VI.md`
- Modify: `docs/specs/hooks-gates/spec.md`
- Modify: `docs/specs/cli-wizard/spec.md`
- Modify: `core/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/contract/92-permissions.contract.mjs`
- Test: `test/permissions.test.mjs`
- Test: `test/mode.test.mjs`
- Test: `test/init.test.mjs`

**Interfaces:**
- Consumes: `syncSettings`, `buildClaudePermissions`, `checkPolicy`, `aipRules` (Task 1–3)
- Produces: không có API mới (đổi nội dung policy và hành vi `syncSettings`)

- [ ] **Step 1:** Test đỏ trước: nhóm `allow` đúng 8 lệnh (ls, cat, pwd, head, tail, grep, wc, git status); `syncSettings` giữ rule policy nằm ở mảng chặt hơn (thứ tự deny > ask > allow), chỉ gỡ khi mảng hiện tại lỏng hơn, không thêm vào mảng policy; policy mặc định không khai bốn khoá native, policy mẫu có khai vẫn được `checkPolicy`/`buildClaudePermissions`/`syncSettings` nhận.
- [ ] **Step 2:** Sửa `core/permissions/policy.json` và `cli/lib/permissions.mjs`; cập nhật các pin trong test để xanh.
- [ ] **Step 3:** Sửa tài liệu: docs/aip-gate*.md, README*.md, hooks-gates R30/R31, cli-wizard R4 theo AC mới; đối chiếu khẳng định với code.
- [ ] **Step 4:** Bump `core/.manifest.json` (patch), `npm run build`, `node cli/lib/versions.mjs --lock`.
- [ ] **Step 5:** Chạy `node test/permissions.test.mjs`, `node test/mode.test.mjs`, `node test/init.test.mjs`, `node test/validate.mjs --only 92-permissions --only 23-agent-permissions --only permission-modes --only living-spec`, `node test/validate.mjs --build --only versions`.
- [ ] **Step 6:** Commit task.

### Task 9: Nhận diện chặt, AC1.4 theo chữ, hook bắt dấu escape

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 45 phút
**Phủ AC:** AC1.4, AC5.5, AC7.4
**Files:**
- Modify: `cli/lib/permissions.mjs`
- Modify: `cli/lib/mode.mjs`
- Modify: `cli/lib/permissions-cli.mjs`
- Modify: `core/hooks/scripts/guard-bash.mjs`
- Modify: `docs/aip-gate.md`
- Modify: `docs/aip-gate_VI.md`
- Modify: `README.md`
- Modify: `README_VI.md`
- Modify: `docs/specs/hooks-gates/spec.md`
- Modify: `docs/specs/cli-wizard/spec.md`
- Modify: `core/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/permissions.test.mjs`
- Test: `test/mode.test.mjs`
- Test: `test/contract/94-permission-modes.contract.mjs`

**Interfaces:**
- Consumes: `isAipGenerated`, `syncSettings`, `assertNotLinked`, `isPermissionsSync`, `isModeChange` (Task 1–6)
- Produces: `isLegacyGenerated(text, allowEnvFiles)` trong `cli/lib/permissions.mjs`

- [ ] **Step 1:** Test đỏ trước: AC5.5 (file thiếu một rule ở ask giữ nguyên byte ở confined/open; file dạng v1 cũ vẫn được thay bằng bản rỗng); AC1.4 (`sync`, `sync --dry-run` và sync khi file đã khớp, với `.claude` hoặc `settings.json` là link: exit 1, stderr nêu symlink/junction); AC7.4 (`aip permissions s\\ync`, `aip p\\ermissions sync`, `aip mode op\\en` bị hỏi/chặn như dạng thường; `status` vẫn qua).
- [ ] **Step 2:** Sửa code: bỏ `recognitionText`/`recognizeText` đi qua `syncSettings`; thêm `isLegacyGenerated` so tập hợp với dạng v1; `applyMode` dùng `isAipGenerated || isLegacyGenerated`; `sync` gọi `assertNotLinked([file])` ngay sau khi đọc gate (trước nhánh dry-run); `guard-bash` bỏ `\\` trong token khi so `permissions`, `sync` và tên mode.
- [ ] **Step 3:** Sửa tài liệu cho khớp (docs/aip-gate*.md, README*.md, hooks-gates R8/R31, cli-wizard R4); đối chiếu với code.
- [ ] **Step 4:** Bump `core/.manifest.json` (patch, vì đổi `guard-bash`), `npm run build`, `node cli/lib/versions.mjs --lock`.
- [ ] **Step 5:** Chạy test hẹp (permissions, mode, init, 94-permission-modes, 90-hooks, 99-permission-modes-standard, versions).
- [ ] **Step 6:** Commit task.

## Kết quả tự soát

`check-request.mjs` báo 12 cảnh báo, đều là nhiễu đã biết khi lập plan (script ghi rõ ở dòng 426:skip W7 khi file test chưa tồn tại):

- **W9** (`test/permissions.test.mjs` chưa tồn tại): file được tạo ở Task 3.
- **W7** cho 11 AC: các AC này phủ bởi `test/permissions.test.mjs` (AC1.4/1.5/1.7, AC6.1–6.3, AC7.3), `test/contract/94-permission-modes.contract.mjs` (AC7.2), hoặc là AC xác nhận cuối không có file test (AC5.3/5.4, AC7.1, AC8.2–8.4). Khi Task 3–7 tạo/cập nhật file test, checker sẽ đọc thấy ID AC và W7 biến mất.

Không xoá `**Files:**` hay dòng test nào để tắt cảnh báo.
