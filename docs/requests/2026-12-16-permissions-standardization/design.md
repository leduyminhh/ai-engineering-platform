# Thiết kế: Chuẩn hoá cấu hình permission của aip

- Ngày: 2026-12-16
- Trạng thái: in-progress — nhánh claude/permissions-standardization-08eb3e (plan được người dùng duyệt trong chat 2026-12-17)
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Cấu hình quyền của aip đang chạy ở bốn tầng rời nhau và chưa bám cơ chế native của [CC]: `.claude/settings.json` chỉ có `deny`/`ask` gồm bốn nhóm bắt buộc action, `aip init --full` chỉ sinh khi file chưa tồn tại; `core/permissions/policy.json` không diễn đạt được `WebFetch(domain:…)` và nhóm `allow`; ba khoá native (`additionalDirectories`, `blockWritesOutsideWorkingDirectories`, `blockReadsOutsideWorkingDirectories`) chưa có; `aip mode` so byte nên không nhận ra bản aip sinh sau khi đổi hình dạng policy (số liệu và nguồn: [requirement.md](requirement.md) mục Bối cảnh, [brief.md](brief.md)).

Goal: policy đầy đủ (trừ `defaultMode`), `aip permissions sync|status`, `aip mode` so theo tập hợp, `RULE_PATTERNS` nhận `WebFetch(domain:…)`, tài liệu và spec cập nhật, `npm test` xanh. Non-goal/anti-goal: giữ nguyên trong [requirement.md](requirement.md).

## Quyết định đã chốt

Của người dùng (brief, `Trạng thái: approved`):

- Hướng A: bám API native, hook giữ nguyên; **không** thêm `defaultMode`; không gỡ H6 — khoá native `blockWritesOutsideWorkingDirectories` chỉ là lớp thứ hai, trial trên Windows native để request riêng.
- Không bật `sandbox` mặc định; chỉ đưa khoá vào policy như tuỳ chọn có tài liệu.
- Không thêm `denyInsteadOfPrompting` (chỉ có tác dụng ở user/managed scope, aip chỉ ghi project scope) và không thêm `disableBypassPermissionsMode` (sẽ vô hiệu hoá `confined`/`open`).
- Không đụng `aip autonomy`; không viết adapter Cursor/Codex/Antigravity; không port `confined`/`open` sang `defaultMode`.
- Giữ ba chế độ `guarded`/`confined`/`open`; không port Claude Approvals.
- Nhận diện rule của aip bằng **tập hợp**, không bằng marker (`settings.json` là JSON thuần, không comment; `managed-block.mjs` không áp được).
- Sync chỉ sở hữu các *rule* trong ba mảng `allow`/`deny`/`ask`; khoá vô hướng/boolean người dùng đặt thì `sync` không đụng tới, gặp khoá khác giá trị policy thì giữ nguyên và cảnh báo kèm giá trị hai bên.
- `aip mode` gọi sync trước khi đổi chế độ; `sync` bỏ qua việc chèn khi file đang ở trạng thái rỗng-dành-cho-confined.
- Ngân sách test: được sửa `test/contract/92-permissions.contract.mjs`, `94-permission-modes.contract.mjs`, `99-path-permissions.contract.mjs`, pin test nêu trong Goal; được viết lại R7/R8/R23/R24 của spec `hooks-gates` khi hình dạng policy đổi; không xoá R nào, chỉ thêm R mới.
- Nhóm `allow` chỉ gồm lệnh đọc cụ thể ở AC2.1; không có `Bash(*)` hay `"Bash"` trần.

### Quyết định của agent

1. **Schema policy v2.** `version` nâng 1 → 2 vì hình dạng đổi (thêm khoá cấp gốc và nhóm `allow` có action thứ ba). `checkPolicy` nhận đúng `version: 2`, từ chối version khác; migration path là dữ liệu thuần nên chỉ là sửa file policy (không có dữ liệu người dùng để migrate); không viết nhánh tương thích v1 vì repo chỉ có một `policy.json` và `checkPolicy` chặn version khác. `buildClaudePermissions` không thêm khoá khi policy không khai.
2. **Cấu trúc v2**: giữ `groups` (4 nhóm cũ + `allow`) và thêm bốn khoá cấp gốc `additionalDirectories`, `blockWritesOutsideWorkingDirectories`, `blockReadsOutsideWorkingDirectories`, `sandbox`. `REQUIRED_GROUPS` (`cli/lib/permissions.mjs:8`) đổi thành bảng `{ action, required }`: `secrets` deny (bắt buộc, `omitWhen`), `git_push`/`network`/`production_deploy` ask (bắt buộc), `allow` allow (bắt buộc, không được rỗng, mỗi rule phải nằm trong tập lệnh đọc cho phép ở AC2.1). Nhóm lạ vẫn bị từ chối. `groups.allow.rules` là nguồn duy nhất của mảng `allow`.
3. **`RULE_PATTERNS`**: thêm `/^WebFetch\(domain:[^()\x00-\x1f\x7f]+\)$/` (tên miền ít nhất một ký tự, không ngoặc, không ký tự điều khiển; cho `*` trong domain vì ví dụ docs dùng `*.example.com`); giữ các mẫu cũ (`Bash(... *)`, `Read(...)`, `WebFetch`, `mcp__…__*`); không nới `Bash` để tránh `Bash(*)`.
4. **Khoá native trong `buildClaudePermissions`**: kết quả `{ permissions: { deny, ask, allow, additionalDirectories?, blockWritesOutsideWorkingDirectories?, blockReadsOutsideWorkingDirectories?, sandbox? } }`; mảng rỗng vẫn giữ (ví dụ `deny: []` khi `allowEnvFiles: true`); khoá chỉ xuất hiện khi policy khai; `sandbox` xuất nguyên object policy. Không bao giờ xuất `defaultMode`. Thứ tự khoá trong object chọn `deny`, `ask`, `allow` để diff với bản cũ nhỏ nhất và pin cũ ít đổi (ba mảng độc lập nên thứ tự không ảnh hưởng ngữ nghĩa).
5. **Module dùng chung cho nhận diện rule của aip**: chuyển `aipRules()`, `leftoverIn()`, `EMPTY_PERMISSIONS`, `generated()` từ `cli/lib/mode.mjs:10,28-48` sang `cli/lib/permissions.mjs` (export), `mode.mjs` import lại — tránh `permissions.mjs` import ngược `mode.mjs`. `aipRules()` lấy hợp của mọi biến thể `allowEnvFiles` ở cả ba action `allow`/`deny`/`ask`; `leftoverIn()` lọc rule của aip trong cả ba mảng. `EMPTY_PERMISSIONS` giữ nguyên hình dạng `{"permissions":{"deny":[],"ask":[]}}` để không đổi file của project đang `confined`/`open`; `generated()` luôn dùng policy v2.
6. **`aip permissions sync` mặc định ghi, có `--dry-run`** (brief: "in diff, ghi"); không thêm cờ mới nào khác ngoài `--dry-run` trong `cli/lib/args.mjs` (cờ phải được parse tường minh vì `args.mjs:58` ném lỗi cho mọi cờ lạ).
7. **Thoát sync khi `confined`/`open` rỗng**: đọc `aip-gate.json` qua `cliGate(root)` như `runMode`; nếu file là đúng `EMPTY_PERMISSIONS` thì bỏ qua chèn rule, in gợi ý `aip mode guarded`; nếu file khác (kể cả tuỳ chỉnh) thì sync bình thường.
8. **`aip mode` gọi sync trước khi đổi chế độ**: trong `runModeUnsafe`, trước `applyMode`, gọi hàm thuần `syncSettings(settingsText, policy, { allowEnvFiles })` khi file tồn tại và không phải `EMPTY_PERMISSIONS`; kết quả `text` mới được dùng cho `applyMode`; nếu sync làm đổi file thì `aip mode` ghi file đó (trừ khi target là `confined`/`open` sẽ thay bằng `EMPTY_PERMISSIONS`). `status` không gọi sync ghi.
9. **`aip permissions status`**: in `version` policy, đếm rule từng mảng (hiện có / thiếu / thừa), liệt kê khoá lệch (file vs policy) và rule aip thiếu/thừa; chỉ đọc, không lỗi khi file vắng hoặc hỏng JSON (trừ lỗi đọc FS → exit 1).
10. **`aip permissions` trong `guard-bash`**: `aip permissions status` không có `settings*.json` trong lệnh nên đã được cho qua; `aip permissions sync` ghi `.claude/settings.json` nên **phải** bị bắt như `aip mode` — thêm nhánh nhận diện `aip permissions sync` vào `core/hooks/scripts/guard-bash.mjs` (mở rộng `MODE_NAMES`/`isModeChange` hoặc thêm hàm riêng): `ask` ở `guarded`, `deny` ở `confined`/`open` (AC7.3). `guard-bash` vẫn coi lệnh có pattern `settings*.json` là ghi cấu hình quyền như trước.
11. **Version bump**: `cli/` không phải nội dung plugin; `core/permissions/policy.json` nằm trong `core/` nên bump `core/.manifest.json` (minor) rồi `node cli/lib/versions.mjs --lock`. Không đổi `templates/init/` nên không bump `backend`/`frontend`/`data` trừ khi build kiểm cho thấy template chiếu từ `core`.
12. **Sở hữu rule lịch sử**: `aipRules(policy)` chỉ dùng policy hiện tại; rule không còn trong policy hiện tại (kể cả trùng cú pháp với rule aip v1) được coi là rule người dùng và giữ lại. Không thêm danh sách rule lịch sử.
13. **`aip permissions sync` khi chưa có `settings.json`**: nếu mode đang `confined`/`open`, tạo `EMPTY_PERMISSIONS`; nếu `guarded`, tạo `generated(allowEnvFiles)`.
14. **`aip mode` gọi sync**: chỉ gọi hàm thuần `syncSettings` để tính lại text nhận diện theo tập hợp; **không ghi** kết quả sync khi file là bản sửa tay (giữ nguyên test AC4.3: file custom ở `aip mode confined/open` giữ nguyên byte, in "đã sửa tay nên giữ nguyên"). Chỉ ghi khi nhánh aip muốn thay bằng `EMPTY_PERMISSIONS` hoặc sinh lại `generated()`.
15. **`package.json`**: thêm `test/permissions.test.mjs` vào script `npm test` (hiện liệt kê thủ công từng file).

## Hướng đã chọn và hướng bị loại

- **A. Bám API native, hook giữ nguyên (chọn).** Policy đầy đủ trừ `defaultMode`, `aip permissions sync|status`, các khoá native làm lớp thứ hai bên cạnh H6. Đánh đổi: bám khuyến nghị docs, allow-list hẹp, không đổi mặc định an toàn; vẫn còn hai tầng chặn đường dẫn song song (native + H6), chưa giảm được nhiều prompt như công thức `"Bash"` + hook.
- **B. Chỉ vá cú pháp + thêm allow-list nhỏ (loại).** Rủi ro thấp, làm nhanh; nhưng ba tầng vẫn chồng nhau, mục tiêu bớt phức tạp không đạt.
- **C. Bỏ tầng `settings.json`, hook gánh hết (loại).** Mất defense-in-depth: hook lỗi là mất cổng, trong khi docs nói rule `ask`/`deny` vẫn chạy bất kể hook trả gì; ngược khuyến nghị.

## Hiện trạng đã đọc (2026-12-16)

| Điểm | Vị trí | Ghi chú |
|---|---|---|
| Policy nguồn | `core/permissions/policy.json:1-22` | `version: 1`, 4 nhóm, 11 rule (deny 4, ask 7) |
| Action bắt buộc | `cli/lib/permissions.mjs:7-8` | `REQUIRED_GROUPS = { secrets: 'deny', git_push: 'ask', network: 'ask', production_deploy: 'ask' }` |
| Mẫu rule | `cli/lib/permissions.mjs:10-16` | `Read(...)`, `Bash(... *)`, `WebFetch`, `mcp__…__*`; không có `WebFetch(domain:…)` |
| Validator | `cli/lib/permissions.mjs:29-47` | `version !== 1` lỗi; nhóm lạ lỗi; `omitWhen` chỉ `allowEnvFiles` |
| Dựng khối | `cli/lib/permissions.mjs:49-57` | chỉ `deny`/`ask`; action khác ném `Error` |
| Điểm sinh settings | `cli/lib/init.mjs:119-121` | chỉ khi file chưa tồn tại; cảnh báo khi đã có ở `:136-138` |
| So byte | `cli/lib/mode.mjs:10,28-29,57-67,80-84` | `EMPTY_PERMISSIONS`, `generated()`, `applyMode`, `statusOf` |
| Nhận diện tập hợp | `cli/lib/mode.mjs:32-48` | `aipRules()` chỉ `deny`/`ask`; `leftoverIn()` chỉ lọc `deny`/`ask` |
| Ghi settings | `cli/lib/mode.mjs:125-135` | `assertNotLinked`, `writeText` |
| Route CLI | `cli/index.mjs:334-343` | `mode` lấy `args._[1]`, `MODE_ARGS` + `status` |
| Parse cờ | `cli/lib/args.mjs:20-62` | cờ lạ ném `Cờ không hợp lệ` (dòng 58) |
| Hook coi settings là cấu hình | `core/hooks/scripts/guard-bash.mjs:1008,1129,1139,1142` | `GUARD_CONFIG`, `CONFIG_TEXT`, `CONFIG_DENY_TEXT`, `OPEN_CHEAP` |
| Hook mode | `guard-bash.mjs:1079-1095` | `MODE_NAMES` chỉ 5 tên; `isModeChange` |
| Contract pin | `test/contract/92-permissions.contract.mjs:25,35-36,70-73` | `WebFetch(domain:x)` là `false`; `allow` là action lạ; `version: 2` là lỗi |
| Contract 94 AC1.9 | `test/contract/94-permission-modes.contract.mjs:284-290` | tiền tố Bash trong 3 nhóm ask khớp `ASK_COMMANDS`; rule non-Bash chỉ `WebFetch` |
| Init test | `test/init.test.mjs:289-296,307-318,379-397` | pin `deny`/`ask` theo `loadPolicy().groups` |
| Mode test | `test/mode.test.mjs:27-28,62-72` | `gen()`/`EMPTY`/`statusOf` pin byte |

## Thiết kế

Mọi đường dẫn tính từ gốc repo.

### 1. `core/permissions/policy.json` v2

```json
{
  "version": 2,
  "groups": {
    "secrets": { "action": "deny", "omitWhen": "allowEnvFiles", "rules": ["Read(.env)", "Read(.env.local)", "Read(.env.production)", "Read(.env.development)"] },
    "git_push": { "action": "ask", "rules": ["Bash(git push *)"] },
    "network": { "action": "ask", "rules": ["WebFetch", "Bash(curl *)", "Bash(wget *)"] },
    "production_deploy": { "action": "ask", "rules": ["Bash(kubectl apply *)", "Bash(terraform apply *)", "Bash(helm upgrade *)"] },
    "allow": {
      "action": "allow",
      "rules": ["Bash(ls *)", "Bash(cat *)", "Bash(echo *)", "Bash(pwd *)", "Bash(head *)", "Bash(tail *)", "Bash(grep *)", "Bash(find *)", "Bash(wc *)", "Bash(git status *)", "Bash(git diff *)"]
    }
  },
  "additionalDirectories": [],
  "blockWritesOutsideWorkingDirectories": true,
  "blockReadsOutsideWorkingDirectories": true,
  "sandbox": { "enabled": false, "autoAllowBashIfSandboxed": false, "filesystem": {}, "network": {} }
}
```

Ghi chú: `sandbox` chỉ là dữ liệu tuỳ chọn có tài liệu, `enabled: false` mặc định; các khoá con rỗng để người dùng tự điền theo docs [CC] (`/sandbox-setup`). Không có `defaultMode`, `denyInsteadOfPrompting`, `disableBypassPermissionsMode`.

`cli/lib/permissions.mjs`:

- `POLICY_VERSION = 2`; `checkPolicy` kiểm `version === 2`, đủ 5 nhóm (kể cả `allow`), mỗi nhóm đúng action theo bảng `{ secrets: 'deny', git_push: 'ask', network: 'ask', production_deploy: 'ask', allow: 'allow' }`, `omitWhen` chỉ `allowEnvFiles`, `rules` mảng không rỗng, mọi rule `isValidRule`; thêm kiểm khoá cấp gốc: `additionalDirectories` là mảng chuỗi tuyệt đối (nếu khai), `blockWritesOutsideWorkingDirectories`/`blockReadsOutsideWorkingDirectories` là boolean (nếu khai), `sandbox` là object với `enabled` boolean (nếu khai); khoá cấp gốc lạ → lỗi. Với `allow`: ngoài `isValidRule`, mỗi rule phải nằm trong tập lệnh đọc cụ thể (đúng các tiền tố `ls`, `cat`, `echo`, `pwd`, `head`, `tail`, `grep`, `find`, `wc`, `git status`, `git diff`), từ chối `"Bash"` trần, `Bash(*)`, và `Bash(<khác> *)`.
- `isValidRule`: thêm `/^WebFetch\(domain:[^()\x00-\x1f\x7f]+\)$/`; giữ các mẫu cũ.
- `buildClaudePermissions(policy, flags)`: khởi tạo `allow`, `deny`, `ask` `Set`; duyệt nhóm theo thứ tự object policy; `omitWhen` bỏ nhóm; trả `{ permissions: { deny, ask, allow, ...(additionalDirectories ? { additionalDirectories } : {}), ...(blockWrites ? {...} : {}), ...(sandbox ? { sandbox } : {}) } }` với mảng theo thứ tự nhóm và không trùng.
- Nhận diện: `aipRules(policy?)` trả `Set` hợp của mọi rule mọi biến thể `allowEnvFiles` ở cả 3 mảng; `leftoverIn(settingsText, policy?)` lọc cả 3 mảng; `EMPTY_PERMISSIONS` giữ tên và nội dung `{"permissions":{"deny":[],"ask":[]}}\n`; `generated(allowEnvFiles)` dựng policy v2.

### 2. `cli/lib/mode.mjs`

- Bỏ bản sao `aipRules`/`leftoverIn`/`generated`/`EMPTY_PERMISSIONS`; import từ `./permissions.mjs`.
- `applyMode`: so theo tập hợp, không so byte. Hàm thuần `isAipGenerated(settingsText, allowEnvFiles)` kiểm mỗi mảng `allow`/`deny`/`ask` của file (sau khi parse JSON, chấp nhận thiếu mảng = rỗng) có đúng tập rule aip của biến thể `allowEnvFiles` đang dùng, không có rule nào khác (rule người dùng) và không rơi sang mảng khác; khoá khác không ảnh hưởng. Khi `confined`/`open`: `settingsText` là `EMPTY_PERMISSIONS` → `already-full`; là bản aip sinh (theo tập hợp) → thay bằng `EMPTY_PERMISSIONS`; khác → `kept-custom` + `leftoverIn`. Khi `guarded`: `EMPTY_PERMISSIONS` → `generated(allowEnvFiles)`; khác → `kept` (không ghi).
- `statusOf`: nhãn `aip-ask` dùng `isAipGenerated`; `aip-full` cho `EMPTY_PERMISSIONS`; còn lại `custom-with-aip-rules`/`custom` như cũ; `SETTINGS_LABEL` giữ nguyên.
- Gọi sync trước khi đổi chế độ: trong `runModeUnsafe` (trước `applyMode`) nếu `settingsText != null` và khác `EMPTY_PERMISSIONS`, gọi `syncSettings(settingsText, policy, { allowEnvFiles })` (hàm thuần, trả `{ text, diff, warnings }`); kết quả `text` được dùng cho `applyMode`; nếu sync làm đổi file thì `aip mode` ghi file đó, trừ khi target là `confined`/`open` sẽ thay bằng `EMPTY_PERMISSIONS`. `status` không gọi sync ghi.

### 3. `cli/lib/permissions.mjs` — sync thuần

`syncSettings(text, policy, { allowEnvFiles })`:

1. Parse JSON (bỏ BOM như `loadPolicy`); không phải object → lỗi `E_SETTINGS_INVALID` (caller in stderr, exit 1).
2. `permissions` không phải object → tạo mới `{}`.
3. Với mỗi mảng `allow`/`deny`/`ask`: giữ rule hiện có **không** thuộc `aipRules(policy)` (rule người dùng, giữ thứ tự), rồi nối rule của aip theo thứ tự nhóm policy cho mảng đó; kết quả là tập không trùng (bỏ trùng giữ lần đầu). Luôn có mảng `allow`/`deny`/`ask`.
4. Khoá khác trong `permissions` giữ nguyên; so với `expected = buildClaudePermissions(policy, { allowEnvFiles }).permissions`:
   - khoá `additionalDirectories`, `blockWritesOutsideWorkingDirectories`, `blockReadsOutsideWorkingDirectories`, `sandbox`: nếu file thiếu → thêm giá trị policy; nếu có và bằng (deep-equal) → giữ; nếu khác → giữ giá trị file, thêm cảnh báo `{ key, user, policy }`.
   - khoá khác không thuộc policy (`defaultMode`...) → giữ nguyên, không cảnh báo lệch.
5. Trả `{ text, diff: { allow: {added, removed}, deny: {...}, ask: {...}, keys: {added, warned} }, warnings }`; nếu không đổi gì, `text` giữ nguyên byte.

Diff in ra: với mỗi mảng, `+ <rule>` / `- <rule>` / `= <rule chưa đổi>`; với khoá: `+ <key>: <json>` hoặc `⚠ <key>: file=<json> policy=<json>`.

### 4. `aip permissions sync|status` — `cli/index.mjs`

- `case 'permissions'`: sub `args._[1]` ∈ `sync|status`; `args._.length > 2` → exit 2; `args.scope === 'global'` → exit 2; cờ `--dry-run` parse trong `args.mjs` thành `a.dryRun`.
- Hàm mới `runPermissions(sub, { root, dryRun, out, err, run })`, theo khuôn `runMode` (`assertNotLinked` trước ghi, `readText` như `mode.mjs:120-122`, exit 1 lỗi); tách I/O khỏi hàm thuần để test như `mode.test.mjs`.
- Root = `modeRoot(process.cwd())` (toplevel git; ngoài repo là cwd) như `aip mode`.
- `sync`:
  1. `info = cliGate(root)`; `info.bad` → stderr, exit 1 (như `mode.mjs:178`); `allowEnvFiles = !info.ignored.includes('allowEnvFiles') && info.config?.allowEnvFiles === true`.
  2. `settingsFile = <root>/.claude/settings.json`; `text = readText`; nếu `text == null` → nếu mode đang `confined`/`open` thì `text = EMPTY_PERMISSIONS` (tạo file rỗng), ngược lại `text = generated(allowEnvFiles)` (nội dung đầy đủ, ghi mới).
  3. Nếu `text === EMPTY_PERMISSIONS` và `modeName(info.config?.mode)` ∈ {confined, open} → in bỏ qua, exit 0.
  4. `syncSettings`; lỗi parse → stderr, exit 1, không ghi.
  5. In diff (kể cả `--dry-run`), in cảnh báo khoá lệch; nếu không `--dry-run` và `text !== old` → `assertNotLinked([settingsFile])`, `writeText`.
  6. Không có thay đổi → in "không có thay đổi".
- `status`: in `policy.json v2`, các mảng hiện có theo policy (số rule aip có mặt / thiếu / thừa), khoá lệch, trạng thái file (không có / aip sinh / có rule aip + rule người dùng / chỉ rule người dùng). Chỉ đọc.

### 5. `cli/lib/init.mjs`

- Không đổi điểm sinh (`init.mjs:121` dùng `buildClaudePermissions` nên tự có schema v2); cảnh báo khi `settings.json` đã tồn tại thêm gợi ý `aip permissions sync` (dòng 137).

### 6. `cli/lib/args.mjs`

Thêm `else if (v === '--dry-run') a.dryRun = true;` (`--dry-run=true` vẫn là cờ lạ vì `args.mjs:58`).

### 7. Test

| File | Thay đổi |
|---|---|
| `test/contract/92-permissions.contract.mjs` | `GROUPS` thêm `allow: 'allow'`; `good()` `version: 2`, có khoá cấp gốc; `ruleCases` `['WebFetch(domain:x)', true]`; `policyCases` `version: 1` lạ, `allow` rỗng, `allow` chứa `Bash(*)` lạ; `buildClaudePermissions` kỳ vọng thêm `allow` và khoá native; `allowEnvFiles` giữ `deny: []` |
| `test/mode.test.mjs` | `gen()`/`EMPTY` giữ hàm; test mới AC5.1–AC5.3 (so tập hợp nhận ra bản v2, file v1 → custom-with-aip-rules, `aip mode` gọi sync) |
| `test/init.test.mjs` | AC1.2/AC1.4/AC4.4 đọc `permissions` theo 3 mảng + khoá; AC1.3 cảnh báo gợi ý sync |
| `test/permissions.test.mjs` (mới) | sync/status qua seam `runPermissions` (giống `mode.test.mjs`): AC1.1–AC1.7, AC6.1–AC6.3, symlink, hỏng JSON |
| `test/contract/94-permission-modes.contract.mjs` | AC1.9 hiện đọc các nhóm ask — giữ nguyên đạt vì `allow` là nhóm riêng; thêm test AC7.3 cho `aip permissions sync|status` |

### 8. Tài liệu

- `docs/aip-gate.md`, `docs/aip-gate_VI.md`: mục policy quyền hiện có nêu `aip permissions sync|status`, nhóm `allow`, khoá native, không `defaultMode`/`sandbox` mặc định/`denyInsteadOfPrompting`/`disableBypassPermissionsMode`; mục `aip mode` sửa câu "trùng byte" thành "so theo tập hợp".
- `README.md`, `README_VI.md`: mục **Permission policy**/**Chính sách quyền** (pin `23-agent-permissions.pin.mjs:36` cần giữ các từ `core/permissions/policy.json`, `.claude/settings.json`, `Cursor`, `Codex`, `Antigravity`, `allowEnvFiles`) thêm câu về v2, `allow`, sync, status; mục chế độ quyền giữ các từ pin `29`/`30` (không đổi câu định nghĩa, giữ `[Unverified]`, `Windows`, `sandbox`).
- `docs/specs/hooks-gates/spec.md`: thêm R mới (R30 policy v2 + khoá native; R31 `aip permissions sync|status` + `aip mode` so theo tập hợp), sửa chữ R7/R8/R23/R24 nếu nhắc `deny`/`ask` như toàn bộ rule; không xoá R nào; cập nhật `Cập nhật:`.
- `docs/specs/cli-wizard/spec.md` R4: bỏ câu "chỉ bị viết lại khi trùng byte", thay bằng so theo tập hợp + lệnh `aip permissions`; Lịch sử thêm hàng.
- ADR `docs/decisions/0009-<slug>.md` (`Status: Proposed`, ghi sau khi duyệt G1): hướng A, policy v2, nhận diện theo tập hợp.

### 9. Phiên bản

- `core/.manifest.json` tăng minor (`core/permissions/policy.json` nằm trong `core/`), bump xong `npm run build` rồi `node cli/lib/versions.mjs --lock`.
- Không đổi `templates/init/` → không bump `backend`/`frontend`/`data` trừ khi build kiểm cho thấy template chiếu từ `core`. Build luôn kiểm lock. Số cụ thể để builder chốt tại thời điểm build.

## Bảng part

Không chia part.

## Ảnh hưởng spec

- hooks-gates: thêm R30, R31; đổi R7, R8, R23, R24 (chữ nói rule `deny`/`ask` từ `settings.json` khi hình dạng policy v2 thêm `allow` và khoá native; H6 giữ nguyên)
- cli-wizard: đổi R4 (`aip mode` so theo tập hợp, thêm `aip permissions sync|status`)

## Ngoài phạm vi và anti-goal

- Không bật `sandbox` mặc định; không thêm `defaultMode`, `denyInsteadOfPrompting`, `disableBypassPermissionsMode`.
- Không gỡ H6; trial `blockWritesOutsideWorkingDirectories` trên Windows native là request riêng.
- Không đụng `aip autonomy`; `core/hooks/scripts/guard-bash.mjs` chỉ thêm nhánh nhận diện `aip permissions sync` (AC7.3), không đổi luật cũ.
- Không viết adapter quyền cho Cursor/Codex/Antigravity.
- Anti-goal: mất defense-in-depth; ghi đè rule/khoá người dùng; `Bash(*)`/`"Bash"` trần trong `allow`.

## Ràng buộc

- Zero dependency; Node built-in; UTF-8 không BOM, LF; trình ghi qua `assertNotLinked` + `writeText` (dùng chung với `mode.mjs`).
- Không đảo chiều import: `permissions.mjs` không import `mode.mjs`; `mode.mjs` import `permissions.mjs`.
- Không đổi tên lệnh hiện có, không đổi `MODE_DEFS`, không đổi `GATE_KEYS` 20 khoá.
- Global Constraints: chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-16-permissions-standardization/` sau khi ghi spec/plan; không xoá test bảo mật; không đổi H6; không sửa file ngoài phạm vi; mọi lệnh Bash riêng lẻ, không `&&`; đọc `aip-add-content` trước khi sửa `core/`; bump version rồi `versions.mjs --lock` khi nội dung chiếu đổi.

## Kiểm thử

| AC | Tầng | Lệnh hoặc cách kiểm |
|---|---|---|
| AC1.1–AC1.7, AC5.1–AC5.3, AC6.1–AC6.3 | Đơn vị với seam (`runPermissions`, `syncSettings`, `statusOf`, `applyMode`) + tiến trình thật cho CLI | `node test/permissions.test.mjs`, `node test/mode.test.mjs` |
| AC1.8, AC5.4 | Đơn vị | `node test/mode.test.mjs` |
| AC2.1–AC2.4, AC3.1–AC3.2 | Contract | `node test/validate.mjs --only 92-permissions` |
| AC4.1–AC4.2 | Unit init | `node test/init.test.mjs` (hoặc `npm test`) |
| AC7.1 | Pin/đọc | `check-request.mjs` + đọc `docs/specs/hooks-gates/spec.md`; pin mới nếu có |
| AC7.2–AC7.3 | Contract hook | `node test/validate.mjs --only 94-permission-modes --only 99-permission-modes-standard --only 99-path-permissions --only 90-hooks` |
| AC8.1 | Pin tài liệu | `node test/validate.mjs --only 23-agent-permissions --only permission-modes` |
| AC8.2 | Build, version, lock | `npm run build`; `node cli/lib/versions.mjs --lock`; `node test/validate.mjs --build --only versions` |
| AC8.3 | Toàn bộ | `npm test` (clone sạch) |
| AC8.4 | Tài liệu request | `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-16-permissions-standardization/` |

## Để builder quyết

- Vị trí hàm `syncSettings`/`runPermissions` (trong `cli/lib/permissions.mjs` hay file mới `cli/lib/permissions-cli.mjs`) và cách tiêm `root`/`run` để test như `mode.test.mjs`.
- Tên nhãn `statusOf` cho bản sinh v2 (giữ `'aip-ask'` hay đổi).
- Thứ tự khoá trong `permissions` của `settings.json` (đề xuất `deny`, `ask`, `allow` để diff nhỏ nhất) và thứ tự rule trong mỗi mảng.
- Cách in diff (ký hiệu `+`/`-`/`=`) miễn có tên mảng và rule.
- Có gộp test CLI `aip permissions` vào `test/permissions.test.mjs` hay thêm vào `test/mode.test.mjs`.

## Rủi ro và câu hỏi mở

- **[giả định]** `blockWritesOutsideWorkingDirectories` không từ chối oan trên Windows native; nếu có thì khoá đó phải thành tuỳ chọn phải bật tay (brief). H6 giữ nguyên nên giả định chỉ ảnh hưởng lớp native; chưa trial [Unverified].
- **[giả định]** [CC] chấp nhận thêm khoá lạ ở cấp `permissions` (`sandbox`, `blockWrites…`); nếu [CC] lỗi khi đọc `settings.json` có khoá lạ thì `sync` phải bỏ qua khoá đó và cảnh báo (brief). [Unverified]
- **Hai tầng chặn đường dẫn song song**: native + H6 có thể lệch nhau (H6 heuristic, native theo [CC]); giữ cả hai trong request này; bỏ H6 là quyết định sau trial.
- **Project cũ**: `settings.json` v1 sẽ bị báo `custom-with-aip-rules` cho tới khi `aip permissions sync` — ghi trong thông điệp của `aip mode status`/`init --full`.
- **Ngân sách test**: sửa 92/94/99 và pin tài liệu như brief; nếu `99-permission-modes-standard` cần thêm ca cho `aip permissions` thì ghi là test mới, không xoá ca cũ.
- **Chưa spike**: chưa chạy [CC] thật để xác nhận `settings.json` v2 không lỗi và `blockWritesOutsideWorkingDirectories` hoạt động; đề nghị trial ở request trial riêng trước khi bàn gỡ H6.
- **ADR**: [ADR-0009](../../decisions/0009-permissions-policy-v2-and-sync.md) `Proposed` đã ghi lúc kết thúc nhánh; người dùng chốt Status. Ghi chú gốc: nên ghi ADR-0009 `Status: Proposed` sau khi người dùng duyệt G1 (hướng A, policy v2, nhận diện theo tập hợp, không port `defaultMode`).

## Ruling khi thực thi (2026-12-17)

Chép từ ledger `.aip/runs/2026-12-16-permissions-standardization/root/progress.md` (git-ignore), kèm lệnh chạy lại.

- Ruling: cách chạy subagent — người dùng chọn — nếu sai: chuyển inline từ task chưa complete
- Ruling: không tạo project-knowledge/quality-bar.md — ngoài phạm vi request, dùng mặc định Review theo cỡ, lệnh kiểm npm test — nếu sai: thêm file ở request riêng
- Ruling: P4e AC1.3 (test/contract/94-permission-modes.contract.mjs) đỏ có sẵn — đã đỏ ở BASE 6eb92f42 trên clone sạch (không có aip-gate.json), không do request này — nếu sai: AC8.3 cần sửa ca đó — chạy lại: `node test/validate.mjs --only 94-permission-modes`
  chạy lại: node test/validate.mjs --only 94-permission-modes
- Ruling: isAipGenerated coi khoá ngoài ba mảng (gốc, defaultMode, khoá native khác policy) là dấu người dùng nên không phải bản aip sinh — design mục 2 chỉ nói khoá khác không ảnh hưởng, mơ hồ giữa permissions và gốc; chọn hướng giữ dữ liệu, khớp AC4.3 cũ và Review Focus defaultMode sống sót qua aip mode — nếu sai: file có defaultMode sẽ báo custom-with-aip-rules thay vì aip-ask
- Ruling: sync theo AC1.1 và design §3 — rule thuộc policy hiện tại nằm sai mảng bị gỡ (kể cả deny→ask), rule không còn trong policy giữ như rule người dùng; plan Step 1 'gỡ rule aip cũ' bị requirement thắng theo Priority — nếu sai: deny→ask hạ mức bảo vệ, rule aip v1 cũ không tự bị gỡ — chạy lại: `node test/permissions.test.mjs`
  chạy lại: node test/permissions.test.mjs
- Ruling: AC1.4 hiểu theo design §4 bước 5 — assertNotLinked chỉ gọi ngay trước khi ghi, nên file đã khớp hoặc --dry-run không báo link; AC1.2 hiểu là liệt kê từng rule kèm dòng tổng mỗi mảng — nếu sai: sync/dry-run trên .claude là junction vẫn exit 0 khi không có gì để ghi — chạy lại: `node test/permissions.test.mjs`
  chạy lại: node test/permissions.test.mjs
- Ruling: aip mode nhận diện bản aip sinh qua sync (không ghi) theo decision 14 và plan Step 3; guarded không nâng file v1 lên v2 (chạy aip permissions sync); file thiếu rule aip do người dùng xoá hoặc rule aip chuyển mảng vẫn coi là bản aip sinh vì không phân biệt được với file v1 — nếu sai: một vòng confined rồi guarded hoàn tác việc xoá rule aip hoặc nới deny thành allow (hướng siết chặt, không mất rule hay khoá người dùng) — chạy lại: `node test/mode.test.mjs`
  chạy lại: node test/mode.test.mjs
  cờ: thiếu phần
- Ruling: hook-copy-alias-brace AC3.4 (test/contract/99-path-permissions.contract.mjs, ngưỡng 1 s) đỏ theo tải máy — cũng đỏ ở BASE 6eb92f42 trên clone sạch (1255 ms và 2028 ms) nên không do request này — nếu sai: AC8.3 cần xem lại ca timing — chạy lại: `node test/validate.mjs --only 99-path-permissions`
  chạy lại: node test/validate.mjs --only 99-path-permissions
- Ruling: review 1 Task 7 F1 không đúng — câu README 'aip mode guarded chỉ sinh lại settings.json khi file trùng byte với dạng confined/open' đúng với code (mode.mjs:32 so stripBom(settingsText) === EMPTY_PERMISSIONS), phần so theo tập hợp là nhận diện bản aip sinh ở confined/open và đã nói ở docs/aip-gate — nếu sai: README còn một câu byte lệch với aip-gate — chạy lại: `grep -n 'stripBom(settingsText) === EMPTY_PERMISSIONS' cli/lib/mode.mjs`
  chạy lại: grep -n 'stripBom(settingsText) === EMPTY_PERMISSIONS' cli/lib/mode.mjs
- Ruling: review 1 Task 7 F2 — không đổi nội dung policy (11 rule allow là AC đã duyệt ở G1, đổi AC thuộc 6 trường hợp dừng hỏi); đã sửa docs bỏ khẳng định 'chỉ lệnh đọc, không lọt lệnh ghi' và ghi dạng ghi khớp tiền tố [Unverified]; đưa câu hỏi 'giữ find, echo, git diff trong allow?' lên G3 — nếu sai: allow tự duyệt find -delete/-exec, echo > file, git diff --output ở guarded — chạy lại: `node test/validate.mjs --only 92-permissions`
  chạy lại: node test/validate.mjs --only 92-permissions
- Ruling: review cuối — aip mode chỉ nhận diện bản aip sinh qua sync khi sync chỉ THÊM rule; file mà sync phải gỡ rule (người dùng siết push sang deny) là sửa tay và giữ nguyên byte; thay phần chi phí 'hướng siết chặt' của Ruling nhận diện qua sync — nếu sai: file chỉ thiếu rule aip vẫn bị confined thay bằng bản rỗng (mất phần người dùng xoá bớt) — chạy lại: `node test/mode.test.mjs`
  chạy lại: node test/mode.test.mjs
- Ruling: review cuối — để người dùng quyết ở G3, không đổi trong nhánh: (Q1) sync dời rule người dùng từ deny/ask sang mảng lỏng hơn của policy (design §3, AC1.1); (Q3) giữ find, echo, git diff trong allow (AC2.1); (Q4) bốn khoá native và sandbox nằm trong permissions chưa kiểm với Claude Code thật (AC2.2); (Q5) AC1.4 chỉ báo link khi sắp ghi; nhận diện file thiếu rule aip là bản aip sinh — nếu sai: hạ quyền người dùng đã siết, allow tự duyệt dạng ghi, khoá native bị bỏ qua hoặc làm vỡ khối deny/ask — chạy lại: `node test/permissions.test.mjs`
  chạy lại: node test/permissions.test.mjs

## Minor đã phân loại (2026-12-17)

Tất cả gộp follow-up; hai lỗi của review cuối và audit (nhận diện qua sync, ký tự điều khiển trong diff) đã sửa ở `9975e248`.

- thiếu ca test additionalDirectories tương đối và WebFetch() / WebFetch(domain:x\n) ở contract 92 (F1, F2) — task 1 — gộp follow-up
- checkPolicy chấp nhận omitWhen ở nhóm allow nên allowEnvFiles true có thể làm allow rỗng (F4, cli/lib/permissions.mjs) — task 1 — gộp follow-up
- tên ca 'allow chứa Bash trần' dùng WebFetch; chưa có assert ba mảng rời nhau (F3, F5 nit) — task 1 — gộp follow-up
- test aipRules đặt tên biến withEnv nhưng gọi allowEnvFiles false (F2, đã đổi tên trong vòng sửa 1; không phân biệt được hợp hai biến thể) — task 2 — gộp follow-up
- hai test cuối của permissions.test.mjs thêm cùng commit code, chưa đỏ riêng (F1); diff không biểu diễn đổi thứ tự/bỏ trùng — Task 4 xử lý theo text !== old (F2); thiếu ca trùng rule người dùng (F3 nit) — task 3 — gộp follow-up
- chưa có test settings.json là symlink (chỉ phủ .claude là junction); import hoist làm commit đỏ vỡ cả file (F5, F7) — task 4 — gộp follow-up
- bản rỗng lưu CRLF không được nhận là bản rỗng (so byte); biến let sync che hàm sync trong status(); changelog cần ghi aip --dry-run không lệnh nay exit 2 — task 4 — gộp follow-up
- file {} hoặc permissions sai kiểu bị aip mode confined thay bằng EMPTY (F2); thiếu test runMode cho rule người dùng không khoá, BOM, đảo thứ tự (F4); recognitionText nuốt lỗi loadPolicy và chạy cả ở guarded (F5); câu 'giữ nguyên (không phải bản do aip sinh…)' sai với file v1 ở guarded (F6); design §2 dòng 114 lệch decision 14, sửa ở Task 7 (Q1) — task 5 — gộp follow-up
- phần mới của AIP_MODE_TEXT (nhánh catch decideOpen) không có test và có thể là mã chết (F2); thiếu test ghép lệnh ;, bash -c, $(...) và negative aip permissions diff (F5); OPEN_CHEAP thêm permissions làm lệnh chứa chữ này đi qua parse ở open (F3 nit); câu CONFIG_DENY_TEXT chỉ nêu aip mode (F4 nit) — task 6 — gộp follow-up
- status chưa nhận diện file v1 còn aip mode confined thì có — docs đã mô tả, chưa đồng bộ code (F4); tag AC8.2–AC8.4 chỉ là truy vết, test AC7.1 chỉ kiểm R1–R31 liên tiếp (F6, F7); xung đột merge với aip-sync ở core/.manifest.json, lock, README, hai spec (F8); thiếu [Unverified] cho schema sandbox (F9); aip permissions status --dry-run được chấp nhận và bỏ qua (F10) — task 7 — gộp follow-up
- comment permissions.mjs:12 và thông báo checkPolicy :55 còn nói 'chỉ lệnh đọc cụ thể' (overclaim trong code, nên đổi cùng quyết định về find/echo/git diff); README nói '11 specific commands' còn aip-gate nói 'chỉ đọc hoặc in ra' — task 7 — gộp follow-up

## Thay đổi sau G3 (2026-12-17)

Người dùng chọn sửa thêm ở cổng G3 và chốt ba điểm; các phần trên của file này là bản trước G3. Chữ AC mới ở `requirement.md` (commit `17499e31`), code ở Task 8 (`49f0ab80`).

- Nhóm `allow` còn 8 lệnh (`ls`, `cat`, `pwd`, `head`, `tail`, `grep`, `wc`, `git status`); bỏ `echo`, `find`, `git diff` vì khớp theo tiền tố nên khớp cả dạng ghi. Các chỗ trên nói 11 rule (bảng hiện trạng, JSON mẫu mục Thiết kế) đọc theo số này.
- `sync` theo thứ tự chặt `deny` > `ask` > `allow`: rule của policy nằm ở mảng chặt hơn mảng policy khai là rule người dùng siết chặt, giữ nguyên và không thêm vào mảng policy; chỉ gỡ khi mảng hiện tại lỏng hơn mảng policy khai. Thay quy tắc "gỡ rule nằm sai mảng" ở mục 3.
- Policy mặc định không khai bốn khoá native (`additionalDirectories`, `blockWritesOutsideWorkingDirectories`, `blockReadsOutsideWorkingDirectories`, `sandbox`) vì chưa kiểm với Claude Code thật; `checkPolicy`, `buildClaudePermissions`, `syncSettings` vẫn nhận khi một policy khai chúng. Mục JSON mẫu và các câu về khoá native ở trên đọc là tuỳ chọn.

### Vòng 2 sau G3 (Task 9, commit `c64d5e54`)

Người dùng chọn thêm ba điểm; các Ruling và quyết định 14 ở trên về nhận diện qua `syncSettings`, về `assertNotLinked` chỉ ngay trước khi ghi và về AC1.4 là bản trước vòng này, nay bị thay:

- `aip mode` chỉ coi là bản aip sinh khi file đúng policy hiện tại hoặc đúng dạng v1 cũ (`isAipGenerated || isLegacyGenerated`); file thiếu rule là sửa tay, giữ nguyên. Bản v2 mất cả nhóm `allow` trùng dạng v1 nên vẫn được nhận.
- `aip permissions sync` báo symlink/junction ngay sau khi đọc file, kể cả `--dry-run` hoặc file đã khớp; `status` không kiểm.
- `guard-bash` bỏ dấu `\` khi so `mode`, tên mode, `permissions`, `sync`. Còn lọt: `\` rồi xuống dòng chen trong token, `a\ip` ở tên binary, script con (đã ghi trong docs).
