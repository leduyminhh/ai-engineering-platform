# Cấu hình `.claude/aip-gate.json`

> English: xem [aip-gate.md](aip-gate.md).

File này chỉnh hành vi các hook của plugin `core` theo từng project: chế độ quyền, Stop gate, MCP, nội dung nạp đầu phiên và mức tự chủ của `plan-execution`. Chi tiết từng quy tắc hook (H1–H6, cách giải đường dẫn) ở mục **Hooks** của [README_VI.md](../README_VI.md#hooks).

## Bắt đầu nhanh

| Chế độ | Ý nghĩa |
|---|---|
| `guarded` (mặc định) | Việc rủi ro thì hỏi người dùng. |
| `confined` | Không bao giờ hỏi: việc trong rào thì cho qua, ngoài rào thì từ chối. |
| `open` | Không hỏi, không rào: chỉ còn chặn ghi file cấu hình quyền và theo `writeScope`, `mcpDeny`. |

`confined` và `open` chỉ hiệu lực khi phiên chạy `bypassPermissions` và (ở project) file `aip-gate.json` không bị git theo dõi ([Ba chế độ](#ba-chế-độ)); thiếu thì chạy như `guarded`.

Ba tầng; khoá đơn thì tầng dưới thắng, khoá danh sách được gộp ([Thứ tự tầng và cách gộp](#thứ-tự-tầng-và-cách-gộp)):

```text
  global   ~/.claude/aip-gate.json         mcpDeny, allowEnvFiles… (không có mode)
     ↓
  scope    scopes["E:/Work/DAPS"]   mode, allowEnvFiles… cho cả cây thư mục
     ↓
  project  <repo>/.claude/aip-gate.json    ghi đè scope (khoá nới quyền: chỉ khi git không theo dõi)
```

Bốn mẫu lệnh (thay `E:/Work/DAPS` bằng thư mục của bạn):

```text
  1. Cả workspace nhiều repo, full quyền:   aip mode open --scope E:/Work/DAPS
  2. Một project confined, chặn push nhánh gốc:  aip mode confined          (chạy ở gốc repo)
  3. Cho đọc .env trong một thư mục:        aip permissions env on --scope E:/Work/DAPS/be-iam
  4. Xem gate hiệu lực:                     aip permissions status     aip mode scopes
```

Kiểm tra và quay về `guarded`:

```text
  aip mode status [--scope <dir>]    chế độ hiện tại và nguồn của nó
  aip mode guarded [--scope <dir>]   về hỏi như mặc định (scope: ghi guarded tường minh)
  aip mode unset --scope <dir>       gỡ hẳn scope khỏi file global
  --dry-run xem trước, không ghi; --yes/-y cần khi scope là thư mục home hoặc gốc ổ đĩa.
```

## File nằm ở đâu, được đọc thế nào

- Ba tầng đọc theo [File global và scopes](#file-global-và-scopes); file project là `<git-root>/.claude/aip-gate.json`. Ngoài repo git hook không đọc file project (global và scope khớp vẫn hiệu lực) và không bao giờ đọc file ở thư mục cha.
- Worktree: đọc file ở gốc worktree trước, thiếu thì lấy file repo chính. File worktree hỏng (JSON lỗi, không phải đối tượng) coi như không có cấu hình, không rơi về repo chính.
- Mỗi khoá có mức tin cậy **untracked** (nới quyền) hoặc **any** (siết hoặc trung tính): ở file project, khoá `untracked` chỉ hiệu lực khi git **không** theo dõi file (file đã commit đến từ clone bạn chưa xét, khoá rơi về mặc định), khoá `any` vẫn hiệu lực. Chi tiết: [Mô hình tin cậy](#mô-hình-tin-cậy).
- Nên `.gitignore` file này. `aip mode status` và `aip autonomy status` in trạng thái git và dòng `Khoá bị bỏ qua`.
- Agent không sửa file này bằng Write/Edit: hook hỏi ở `guarded`, từ chối ở `confined`, `open`. Dùng `aip mode`, `aip autonomy` hoặc sửa tay. File global được bảo vệ tương tự (đường dẫn kết thúc `.claude/aip-gate.json`); ghi nó bằng [lệnh](#cấu-hình-bằng-lệnh).

## File global và scopes

File global dùng cho cấu hình chung nhiều project (vd thư mục chứa nhiều repo mà bản thân không phải repo); một scope cấp khoá riêng cho một thư mục tuyệt đối.

### File global nằm ở đâu

- Đường dẫn `<home>/.claude/aip-gate.json`, `<home>` là `os.userInfo().homedir` (home của hồ sơ tài khoản).
- Không đọc `HOME`, `USERPROFILE` hay `CLAUDE_CONFIG_DIR` (đặt `CLAUDE_CONFIG_DIR` thì file global vẫn ở `<home>/.claude/`), vì repo có thể đặt chúng qua khoá `env` của `.claude/settings.json` đã commit rồi trỏ file global vào chính repo.
  [Unverified: chưa đo khoá `env` của settings project có tới tiến trình hook không.]
- Trên Windows, khi `USERPROFILE` và `HOME` cùng trỏ `C:\evil`, `os.homedir()` trả `C:\evil` còn `os.userInfo().homedir` trả đường dẫn hồ sơ (spike 2026-12-18, đo lại khi viết tài liệu này).
  [Unverified trên POSIX: tài liệu Node nói `os.userInfo()` đọc mục passwd; chưa đo.]
- Thiếu file global thì không có tầng global. File global hỏng (không phải đối tượng JSON) làm `aip permissions` và `aip mode` dừng với mã 1; không khoá nào của global hay scope hiệu lực, còn `guard-mcp` hỏi như khi file project hỏng.

### Định dạng

File global nhận các khoá như file project, cộng `scopes`:

```json
{
  "mcpDeny": ["plugin:data:hex"],
  "scopes": {
    "E:/Work/DAPS": { "allowEnvFiles": true },
    "E:/Work/deploy/FIS/envNew": { "allowEnvFiles": true }
  }
}
```

`mode` cấp cao nhất của file global bị bỏ qua (dòng trạng thái ghi `tầng global không nhận mode`); trong scope, `mode` có tác dụng, nên scope có thể đặt `confined` hoặc `open` cho thư mục của nó. Quy tắc scope:

- Khoá là đường dẫn tuyệt đối. Trên Windows phải bắt đầu bằng ổ đĩa: `E:/Work/DAPS` hợp lệ, còn `/Work/DAPS` và dạng MSYS `/e/Work` bị bỏ qua chứ không đoán. Khoá bắt đầu bằng `~`, đường dẫn UNC, hoặc chứa `$` hay backtick cũng bị bỏ qua.
- Hai khoá trùng nhau sau chuẩn hoá (dấu gạch, hoa thường trên Windows, dấu `/` cuối) thì cả hai bị bỏ qua. Giá trị không phải đối tượng và `scopes` lồng trong scope cũng bị bỏ qua. `aip permissions status` liệt kê các mục bị bỏ qua ở dòng `Khoá bị bỏ qua`.
- Scope áp cho thư mục bằng hoặc dưới khoá, so theo từng đoạn: `E:/Work/DAPS` không khớp `E:/Work/DAPS2`. Đường dẫn không qua realpath ([Giới hạn](#giới-hạn)).

### Thứ tự tầng và cách gộp

Với thư mục `d`, tầng áp theo thứ tự ưu tiên thấp trước: cấp cao nhất của global, các scope khớp (nông tới sâu), file project (chỉ khi `d` trong repo git). Khoá sai kiểu bị bỏ qua ở tầng đó, tầng dưới vẫn áp.

| Khoá | Cách gộp các tầng |
|---|---|
| `mode`, `allowEnvFiles`, `stopGate`, `bootstrapInject`, `handoffInject`, `ledgerInject`, `resumeWarn`, `bashChainWarn`, `handoffAuto`, `modelHint`, `handoffPath`, `handoffMaxAgeHours`, `statusStaleMinutes`, `handoffAutoTokens`, `agentModelGuard` | Tầng gần nhất có khoá thắng. File project ghi đè scope theo cả hai chiều. |
| `autonomy` | Gộp từng trường: mỗi trường lấy tầng gần nhất có đặt. |
| `fullRoots`, `fullReadRoots`, `fullPaths`, `mcpDeny` | Hợp của mọi tầng: không tầng nào gỡ mục tầng khác đã thêm. |
| `mcpAllow` | Giao của các tầng có khai khoá: tầng trên chỉ thu hẹp được. Hai tầng khai danh sách không có phần chung thì không server nào được phép. |
| `fullKeep`, `testCommands`, `exemptAgents`, `agentModelTypes` | Nguyên mảng của tầng gần nhất có khoá. |
| `scopes` | Chỉ đọc ở file global. |

`aip permissions status` in nguồn mỗi giá trị, vd `fullRoots = ["<R1>","<R2>"] [scope <D> + project]`, `mcpDeny = ["a","b"] [global + project]`, `mode = "confined" [project <D>/be/.claude/aip-gate.json]`. Khi git theo dõi file project, `mode` biến khỏi khối và dòng `Khoá bị bỏ qua: mode [project: đang được git theo dõi], fullRoots [project: đang được git theo dõi]` xuất hiện.

### Mô hình tin cậy

| Tầng | Khoá `untracked` (nới quyền) | Khoá `any` |
|---|---|---|
| File global | Tin, trừ `mode` cấp cao nhất (bị bỏ qua) | Tin |
| Scope | Tin | Tin |
| File project | Chỉ tin khi git không theo dõi file. Bị theo dõi, hoặc git không xác định được, thì khoá đó rơi xuống tầng dưới. | Tin |

Tin file global vì nó nằm trong thư mục cấu hình Claude của hồ sơ tài khoản: ai ghi được vào đó đã sửa được `<home>/.claude/settings.json` (thêm hook, quy tắc `allow`), nên file không thêm quyền mới. Hook không hỏi git về file này (`~/.claude` có thể là repo dotfiles riêng). Tin scope vì chủ tài khoản tự khai; repo clone vào dưới scope nhận quyền của scope ([Giới hạn](#giới-hạn)).

Khi file project hỏng (JSON sai hoặc không phải đối tượng, ở worktree hay repo chính), hoặc git lỗi khi tìm gốc repo dù có `.git` ở trên, hook còn bỏ khoá `untracked` của global và scope, nên file hỏng không bao giờ để scope nới quyền (ca file hỏng có test ở `test/contract/99-gate-layered-hooks.contract.mjs`; ca git lỗi đọc từ code). File hợp lệ mà `git ls-files` không cho biết có bị theo dõi hay không thì chỉ khoá `untracked` của file project bị bỏ, khoá của global và scope vẫn giữ. `aip permissions` và `aip mode` gặp file project hỏng thì exit 1.

### allowEnvFiles theo từng file

`allowEnvFiles` được tra ở thư mục của chính file env mà lệnh Bash hoặc PowerShell nhắc tới, không chỉ ở thư mục làm việc: `cat DAPS/be-admin-management/.env` chạy từ thư mục cha được qua khi `E:/Work/DAPS` là scope có `allowEnvFiles: true`. Ở `guarded`, kết quả theo bảng dưới; ở `confined`, rào root quyết thay (file bí mật ngoài root bị từ chối); ở `open`, bước kiểm này không chạy.

| Trường hợp | Kết quả |
|---|---|
| Đường dẫn UNC, biến, `~` hoặc hook không giải được | hỏi |
| Quá bốn thư mục khác nhau trong một lệnh (trần giới hạn số lần gọi git; `guard-bash` không cache kết quả tra theo gốc repo trong một lần gọi) | hỏi |
| Ký tự đại diện hoặc đệ quy (`cat */.env`, `cat ../*/.env`, `grep -r --include=*.env .`) | quyết theo `allowEnvFiles` ở thư mục đứng trước đoạn có ký tự đại diện đầu tiên (`cat */.env` ở thư mục làm việc, `cat ../*/.env` ở thư mục cha); đoạn đại diện mà sau nó có thể ra `..` (`.*`, `*/..`) thì hỏi; repo con dưới scope có `allowEnvFiles: false` chỉ được kiểm với đường dẫn nêu tường minh |
| Mọi đường dẫn khác trong cùng lệnh (`git -C ../x show HEAD:.env`, `tar -C ../x`, `find ../x -name .env`, `grep -r KEY ../x --include=.env`, brace Bash `{../x,.}/.env`) | cần `allowEnvFiles` ở cả `../x`; brace được mở và từng nhánh được kiểm |
| Khoá (key) và `credentials*` | vẫn bị chặn |

## Cấu hình bằng lệnh

Các lệnh sau ghi hoặc xem `scopes` của file global thay cho sửa tay. `--scope` là thư mục tuyệt đối, không còn là bí danh của `-g`; `aip mode` và `aip permissions` vẫn từ chối `-g` (exit 2).

- `aip mode <guarded|confined|open> --scope <dir>` ghi `scopes[<dir>].mode` (scope không nhận `ask`/`full`); `aip mode unset --scope <dir>` gỡ cả mục; `aip mode status --scope <dir>` in mục khớp chính xác, scope bao phủ và gate hiệu lực tại `<dir>`; `aip mode scopes` liệt kê scope hợp lệ (mục sai hoặc trùng ở dòng `Khoá bị bỏ qua`); `aip permissions env <on|off> --scope <dir>` ghi `scopes[<dir>].allowEnvFiles`; `aip permissions help` (cũng `aip mode help`, `aip help permissions`).
- `--dry-run` in thay đổi, không ghi. `--yes` chỉ cần khi `<dir>` là thư mục home hoặc gốc ổ đĩa (quyền phủ mọi project dưới đó); `unset` không cần.
- Chỉ ghi file global, qua file tạm rồi đổi tên. Đầu vào bị từ chối với exit 2 qua hai bộ kiểm. Bộ kiểm khoá scope dùng chung với hook (`scopeKeyError`): đường dẫn tương đối, `~`, UNC, chứa `$` hay backtick, và (trên Windows) thiếu ổ đĩa. Bộ kiểm riêng của CLI: trên Windows, tên 8.3 và đoạn kết thúc bằng dấu cách hoặc chấm; thư mục phải tồn tại khi đặt mode hoặc `env`, còn `unset` và `status` không đòi. File global hỏng, bị đổi giữa chừng, hoặc là symlink/junction thì exit 1, không ghi.
- Lệnh in file global, mục scope sau khi ghi, `Gate hiệu lực tại <dir>` và, khi nới quyền, cảnh báo (repo clone dưới scope nhận quyền, `confined`/`open` cần `bypassPermissions`, hook không phải ranh giới chống agent bị chiếm quyền, Windows native không sandbox: [Giới hạn](#giới-hạn)).
- Lệnh chỉ chạy khi bạn gõ: agent chạy `aip mode <tên>`, `unset`, `aip permissions sync` hay `aip permissions env on|off` thì `guard-bash` hỏi ở `guarded`, từ chối ở `confined`, `open`; `status`, `scopes`, `help` thì qua.
- `aip mode guarded` ở project ghi `"mode": "guarded"` tường minh (thay vì bỏ khoá) khi một scope bao phủ đặt mode khác, và chỉ khi git không theo dõi file project (trong repo git); không thì chỉ cảnh báo project vẫn nhận mode của scope.

## Bảng khoá

| Khoá | Kiểu | Tin cậy | Mặc định | Tác dụng |
|---|---|---|---|---|
| `mode` | string | untracked | `guarded` | `"guarded"`, `"confined"`, `"open"` ([Ba chế độ](#ba-chế-độ)). Tên cũ vẫn chạy: `"ask"` là `guarded`, `"full"` là `confined`. Thiếu hoặc giá trị khác (`"bypass"`, sai hoa thường) là `guarded`. |
| `fullKeep` | array | untracked | `["push"]` | Ở `confined`, các cổng vẫn `deny`. Hiện chỉ có `"push"`. `[]` mở hết; mảng có phần tử nhưng không nhận ra phần tử nào (vd `"Push"`) thì giữ mặc định. |
| `fullRoots` | array | untracked | `[]` | Ở `confined`, thư mục tuyệt đối ngoài project được đọc, ghi, xoá. |
| `fullReadRoots` | array | untracked | `[]` | Ở `confined`, thư mục tuyệt đối chỉ được đọc. |
| `fullPaths` | array | untracked | `[]` | Ở `confined`, quyền theo thư mục: `[{"path": "<tuyệt đối>", "allow": ["read","write","delete"]}]`. |
| `allowEnvFiles` | boolean | untracked | `false` | `true` thì không chặn/hỏi file env (`.env*`, `*.env`, `.envrc`). File khoá và `credentials*` vẫn bị chặn. |
| `stopGate` | boolean | untracked | bật | `false` tắt Stop gate (chặn một lần khi sửa code chưa chạy test/lint/build). |
| `testCommands` | array | untracked | không có mẫu thêm | Regex bổ sung để Stop gate nhận ra lệnh test, vd `"^make test\\b"`. Regex sai bị bỏ. |
| `exemptAgents` | array | untracked | `["data-migration-writer"]` | Agent không bị Stop gate chặn ở `SubagentStop`. |
| `autonomy` | object | untracked | `{mergeLocal: false, cleanup: false, partRunner: "session", planRunner: "subagent"}` | Mức hỏi của `plan-execution`; không phải quyền công cụ, không hook nào thi hành. |
| `mcpAllow` | array | any | không lọc | Chỉ cho server MCP trong danh sách. Bỏ qua khi `confined` hoặc `open` hiệu lực. |
| `mcpDeny` | array | any | không lọc | Chặn server MCP trong danh sách. Thắng `mcpAllow`, giữ cả ở `confined` và `open`. |
| `bootstrapInject`, `handoffInject`, `ledgerInject`, `resumeWarn`, `bashChainWarn` | boolean | any | bật | `false` tắt lần lượt: nạp quy tắc gọi skill đầu phiên; nạp `handoff.md`; nạp đuôi ledger `.aip/runs/*/*/progress.md`; cảnh báo khi resume/fork phiên nguội; cảnh báo `&&` của `guard-bash` (không bao giờ chặn). |
| `handoffPath` | string | any | tự tìm | File `.md` trong cwd của phiên dùng làm handoff. Trỏ ra ngoài hoặc không phải `.md` thì bị bỏ. |
| `handoffMaxAgeHours` | number | any | `24` | Tuổi tối đa của handoff và ledger được nạp. |
| `statusStaleMinutes` | number | any | `30` | Ngưỡng phút im lặng để `aip status` xếp part vào "im lặng quá lâu". |
| `handoffAuto` | boolean | any | bật | `false`: `Stop` và `PostToolUse` không ghi bản nháp `handoff.md` khi context chạm `handoffAutoTokens`, chỉ nhắc `aip handoff`. |
| `handoffAutoTokens` | number | any | `250000` | Cỡ context (token) kích hoạt bản nháp. Số nguyên từ `50000` trở lên; giá trị khác coi như mặc định. |
| `agentModelGuard` | string | any | `"once"` | `"once"`: từ chối một lần mỗi phiên và `subagent_type` khi `Agent`/`Task` thiếu `model`; `"deny"`: mọi lần; `"off"`: tắt; khác coi như `"once"`. Không bao giờ hỏi. |
| `agentModelTypes` | array | any | `[]` | `subagent_type` guard áp thêm, ngoài trường hợp vắng và `general-purpose`, vd `["Explore"]`. Phần tử không phải chuỗi bị bỏ. |
| `modelHint` | boolean | any | bật | `false` bỏ dòng nhắc đầu phiên rằng phiên mở bằng Opus nên dùng Sonnet (chỉ hiện khi `source` là `startup`, payload có `model` chứa `opus` và `bootstrapInject` khác `false`). Payload SessionStart có trường `model` hay không là [Unverified]; thiếu trường thì hook im lặng. |
| `scopes` | object | chỉ global | không có | Chỉ ở file global: khoá theo thư mục ([File global và scopes](#file-global-và-scopes)). File project bỏ qua khoá này. |

`fullKeep`, `fullRoots`, `fullReadRoots`, `fullPaths` chỉ có tác dụng ở `confined`, không ở `open`. Tên server MCP là `<server>` hoặc `plugin:<plugin>:<server>`, phân biệt hoa thường.

## Ba chế độ

Đổi bằng `aip mode guarded|confined|open|status` ([Cấu hình bằng lệnh](#cấu-hình-bằng-lệnh) cho `--scope`); lệnh luôn ghi tên mới, `ask` và `full` vẫn chạy như bí danh. Ở project, `guarded` bỏ khoá `mode` và giữ khoá khác (trừ ca ghim). `aip mode status` in chế độ hiệu lực, câu nghĩa và, khi file còn tên cũ, gợi ý chạy lại `aip mode <tên mới>`.

`confined` và `open` chỉ hiệu lực khi **đủ cả ba**:

1. `aip-gate.json` (hoặc một scope) có `"mode": "confined"` hoặc `"open"` (`"full"` tính là `confined`).
2. Phiên chạy `permission_mode` là `bypassPermissions` (`claude --permission-mode bypassPermissions` hoặc đặt trong settings người dùng; settings project không bật được bypass).
3. Tầng đặt `mode` đáng tin: mục `scopes` luôn đáng tin; file project thì git không được theo dõi ([Mô hình tin cậy](#mô-hình-tin-cậy)).

Thiếu một điều kiện thì chạy như `guarded`. Phiên không bypass trong project `confined` hoặc `open` thì `guard-bash` tự hỏi với `git push`, `curl`, `wget`, `kubectl apply`, `terraform apply`, `helm upgrade` (quy tắc `ask` của `settings.json` đã bị gỡ). Đầu phiên trong project như vậy hook in `aip: mode hiệu lực = <mode> (nguồn <file>)` (hoặc `(nguồn scope <dir>)`); hook không biết phiên có bypass hay không.

Với công cụ file (Read, Grep, Edit, Write, MultiEdit, NotebookEdit), mode quyết là mức chặt hơn giữa mode của cwd và của thư mục chứa file đích (`guarded` > `confined` > `open`); thư mục đích không có cấu hình thì kế thừa cwd; repo lồng có cấu hình riêng không phải `open` thì siết lại.

## Chế độ `guarded` (mặc định)

Việc rủi ro thì hỏi người dùng.

Mọi cổng chạy đầy đủ: hỏi khi push nhánh bảo vệ hay force push, hỏi khi `git commit` lúc HEAD đang ở `main`, `master`, `dev` hoặc `develop` (không hỏi khi đang merge dở, hay với một lệnh `git commit -F`/`-m` đứng một mình, không pipe hay `$(…)`, kể cả `git commit -F - <<'EOF'` có delimiter trong nháy, mà mọi file đã staged nằm trong `docs/requests/`), chặn commit `-m` có dấu, chặn/hỏi file bí mật, giữ `writeScope` của agent, áp `mcpAllow`/`mcpDeny`. Agent chạy lệnh ghi cấu hình quyền (`aip mode <tên>`, `unset`, `aip permissions sync`, `aip permissions env on|off`) thì hook hỏi. `.claude/settings.json` giữ khối `permissions` do `aip init --full` sinh ([Chính sách quyền](#chính-sách-quyền-và-aip-permissions)). Không cần file `aip-gate.json`, chỉ tạo khi chỉnh khoá khác. Quay về `guarded`: `aip mode guarded`. Mẫu có chỉnh Stop gate, MCP và nạp đầu phiên:

```json
{ "testCommands": ["^make test\\b", "^pnpm vitest\\b"], "mcpDeny": ["plugin:playwright:playwright"], "handoffMaxAgeHours": 48 }
```

## Chế độ `confined`

Không bao giờ hỏi: việc trong rào thì cho qua, ngoài rào thì từ chối.

Cho project bạn tin, để agent chạy không người canh mà không treo phiên ở popup; cần đủ [ba điều kiện](#ba-chế-độ). Rào gồm các root và khoá `fullKeep`, `fullRoots`, `fullReadRoots`, `fullPaths`; đây là chế độ `full` cũ với mọi `ask` thành `deny`. Ngoại lệ, chỉ ở công cụ file: repo lồng có `aip-gate.json` riêng ở `guarded` thì `guard-files` áp quy tắc `guarded` ở đó (hỏi trước khi ghi file cấu hình quyền, từ chối file bí mật) cùng rào root theo cwd.

Khi hiệu lực:

- Bỏ: chặn commit `-m` có dấu, chặn/hỏi file bí mật trong các root, `mcpAllow`.
- Giữ: `writeScope` của agent, `mcpDeny`, Stop gate, nạp đầu phiên.
- Nhốt root (heuristic, không phải sandbox): gốc project (và gốc repo chính khi ở worktree), `scratchpad_dir` của phiên, `<tmpdir>/claude`, `fullRoots`. Chính thư mục `<tmpdir>/claude` luôn bị chặn.
- Từ chối (`deny`), mỗi câu nêu cách mở (câu `Mở:`; ghi ngoài root kết thúc bằng `Cần mở rộng → …`; riêng `<tmpdir>/claude` không có cách mở):
  - push nhánh bảo vệ, force push hoặc push vào nhánh chưa rõ khi `fullKeep` có `"push"` (bỏ nó khỏi `fullKeep`, tự đẩy code, hoặc dùng `open`);
  - ghi ngoài root (lý do liệt kê root có quyền còn thiếu, trỏ tới `fullPaths` hoặc `fullRoots`);
  - đọc ngoài thư mục được cấp quyền đọc (`fullReadRoots`, `fullPaths`): chỉ áp cho Read/Grep và nguồn của `cp`/`Copy-Item`, không áp cho lệnh Bash đọc khác như `cat` ([Giới hạn](#giới-hạn)); đường dẫn không giải được (`$VAR`, `~`, glob lạ); lệnh nhắc file bí mật ngoài root; lệnh có hơn 1000 đoạn; lỗi nội bộ của hook;
  - ghi `.claude/aip-gate.json` hoặc `.claude/settings*.json`, và lệnh ghi cấu hình quyền do agent chạy (`aip mode <tên>`, `unset`, `aip permissions sync`, `aip permissions env on|off`).
- Không đổi: tool MCP khi `aip-gate.json` hỏng vẫn hỏi (hook không biết mode), và `start_session` thiếu `model` vẫn bị từ chối.

Bật: `aip mode confined`. Lệnh ghi `"mode": "confined"` (giữ khoá khác) và thay `.claude/settings.json` bằng `{"permissions":{"deny":[],"ask":[]}}` chỉ khi file đó là bản do aip sinh; khác thì để nguyên và liệt kê quy tắc cần tự gỡ. Kiểm lại bằng `aip mode status`.

"Bản do aip sinh" so theo tập hợp, không so byte: khoá gốc duy nhất là `permissions`; mỗi mảng (`allow`, `deny`, `ask`; thiếu tính là rỗng) có đúng bộ quy tắc của policy hiện tại, thứ tự nào cũng được; khoá native có mặt thì bằng giá trị policy khai (policy mặc định không khai khoá nào, nên với nó một khoá native làm file thành sửa tay). Khoá gốc khác, quy tắc của bạn (kể cả quy tắc policy bạn chuyển sang mảng chặt hơn), `defaultMode`, khoá native khác giá trị, hay thiếu một phần quy tắc policy (vd xoá `Bash(git push *)` ở `ask`) đều là sửa tay và giữ nguyên byte. Ngoài policy hiện tại chỉ nhận đúng dạng policy version 1 (4 quy tắc `secrets`, không có khi `allowEnvFiles` bật; 7 quy tắc `ask`; không `allow`; không khoá nào khác; so theo tập hợp): `aip mode confined`/`open` vẫn thay file đó. Nhận diện không đi qua `aip permissions sync`. `aip mode guarded` chỉ sinh lại policy từ bản rỗng ở trên, không nâng version 1 lên 2 (chạy `aip permissions sync`); trước khi sync, `aip mode status` vẫn in `đã sửa tay, còn quy tắc của aip` (`custom-with-aip-rules`) cho file version 1.

Mẫu tối thiểu (push nhánh bảo vệ và force push bị từ chối, chỉ làm việc trong project):

```json
{ "mode": "confined" }
```

Mẫu chạy không người canh (mở push, ghi thêm thư mục output, đọc thư mục dữ liệu, đọc `.env`, `autonomy` cao: duyệt G3 là merge local, tự dọn nhánh đã merge):

```json
{
  "mode": "confined",
  "fullKeep": [],
  "fullRoots": ["E:/work/shared-out"],
  "fullReadRoots": ["E:/datasets"],
  "fullPaths": [{ "path": "E:/cache", "allow": ["read", "write"] }, { "path": "E:/scratch", "allow": ["read", "write", "delete"] }],
  "allowEnvFiles": true,
  "autonomy": { "mergeLocal": true, "cleanup": true, "partRunner": "subagent", "planRunner": "subagent" }
}
```

`fullPaths`: `path` tuyệt đối, mục sai (`path` tương đối, `allow` không phải mảng) bị bỏ lặng lẽ. Ba quyền độc lập (`write` không kéo theo `read`, `delete` không kéo theo `write`), mục cùng `path` chỉ cộng quyền: `Read`/`Grep` cần `read`, `Write`/`Edit` cần `write`, `rm` và nguồn của `mv` cần `delete`, thiếu thì deny. File giống bí mật chỉ được miễn ở thư mục đủ ba quyền. `aip autonomy high` ghi `mergeLocal`, `cleanup`, `partRunner`, `aip autonomy safe` gỡ chúng; độc lập với `aip mode`, không cần bypass.

## Chế độ `open`

Không hỏi, không rào: chỉ còn chặn ghi file cấu hình quyền và theo `writeScope`, `mcpDeny`.

Cần đủ [ba điều kiện](#ba-chế-độ). Chỉ dùng khi bạn chấp nhận phiên bypass đọc/ghi mọi nơi, đọc file bí mật và push nhánh bảo vệ không hỏi; chỗ hợp lý là VM, container hoặc WSL2.

Khi hiệu lực:

- Bỏ: mọi thứ `confined` bỏ, thêm cổng push, nhốt root, chặn `<tmpdir>/claude`, chặn file khoá và `credentials*`, chặn `start_session` thiếu `model`, và `mcpAllow`. `fullKeep`, `fullRoots`, `fullReadRoots`, `fullPaths` không có tác dụng (`aip mode status` nói rõ khi file có chúng).
- Giữ: `mcpDeny`; `writeScope` của agent (chỉ chặn công cụ file Edit/Write/MultiEdit/NotebookEdit, không chặn Bash); Stop gate; nạp đầu phiên.
- Từ chối (không bao giờ hỏi): ghi `.claude/aip-gate.json` và `.claude/settings*.json` (công cụ file và Bash), ghi `hooks/scope-lock.json` của plugin chỉ với công cụ file, và lệnh ghi cấu hình quyền do agent chạy (`aip mode <tên>`, `unset`, `aip permissions sync`, `aip permissions env on|off`), vì `mcpDeny` và `writeScope` đọc từ chính các file này. Bash ghi `scope-lock.json` thì qua (`echo x > …/hooks/scope-lock.json`), nên `writeScope` có thể bị tắt cho phiên sau bằng một lệnh Bash đơn giản. `aip mode status`, `aip permissions status` và đọc các file đó vẫn qua.
- Không đổi: tool MCP khi `aip-gate.json` hỏng vẫn hỏi.

Bật: `aip mode open` (in cảnh báo, xử lý `settings.json` như `confined`); quay lại bằng `aip mode guarded`. Mẫu tối thiểu:

```json
{ "mode": "open" }
```

## Chính sách quyền và `aip permissions`

`core/permissions/policy.json` (version 2) là khối quyền chuẩn. `aip init --full` chỉ ghi nó vào `.claude/settings.json` khi file chưa có; file đã có thì giữ nguyên và `init` in cảnh báo nêu policy cùng lệnh `aip permissions sync`. Năm nhóm:

| Nhóm | Hành động | Quy tắc |
|---|---|---|
| `secrets` | `deny`, bỏ khi `allowEnvFiles` là `true` | `Read(.env)`, `Read(.env.local)`, `Read(.env.production)`, `Read(.env.development)` |
| `git_push` | `ask` | `Bash(git push *)` |
| `network` | `ask` | `WebFetch`, `Bash(curl *)`, `Bash(wget *)` |
| `production_deploy` | `ask` | `Bash(kubectl apply *)`, `Bash(terraform apply *)`, `Bash(helm upgrade *)` |
| `allow` | `allow` | `Bash(ls *)`, `Bash(cat *)`, `Bash(pwd *)`, `Bash(head *)`, `Bash(tail *)`, `Bash(grep *)`, `Bash(wc *)`, `Bash(git status *)` |

Nhóm `allow` gồm 8 lệnh chỉ đọc; bộ kiểm policy nguồn (`checkPolicy`, do contract test chạy, không phải `init`, `sync` hay `mode`) từ chối quy tắc khác trong nhóm này và không kiểm `settings.json` của người dùng. `echo`, `find` và `git diff` bị bỏ có chủ ý: [Unverified] Claude Code khớp `Bash(<lệnh> *)` theo tiền tố, nên các dạng ghi (`echo … > file`, `find -delete`, `git diff --output=<file>`) cũng lọt; chưa kiểm với Claude Code. Khi `allowEnvFiles` tắt, khối sinh ra có 4 quy tắc `deny`, 7 `ask` và 8 `allow`.

Policy có thể khai thêm bốn khoá native trong `permissions` (tên theo cấu hình quyền của Claude Code): `additionalDirectories` (mảng đường dẫn tuyệt đối), `blockWritesOutsideWorkingDirectories` và `blockReadsOutsideWorkingDirectories` (boolean), `sandbox` (object có `enabled` boolean). Policy mặc định **không** khai khoá nào trong bốn khoá này, nên `aip init --full` không ghi khoá nào.
[Unverified] Chưa thử trên Claude Code thật việc nó có nhận các khoá này trong `permissions` mà không báo lỗi hay không, cũng như hành vi của `blockWritesOutsideWorkingDirectories` trên Windows native; để request riêng.
Mã (`checkPolicy`, `buildClaudePermissions`, `syncSettings`, nhận diện bản aip sinh) vẫn xử lý bốn khoá khi policy khác khai: khoá bạn đặt được giữ, giá trị khác policy chỉ cảnh báo; policy không khai thì `sync` im lặng. Hook không phụ thuộc bốn khoá này.

aip **không** đặt `defaultMode`, `denyInsteadOfPrompting` hay `disableBypassPermissionsMode`: chế độ mặc định của phiên, việc từ chối có hiện hộp hỏi hay không và việc cho bật bypass là quyết định của bạn. `defaultMode` bạn thêm được `aip permissions sync` và `aip mode` giữ nguyên.

### `aip permissions sync|status`

Chỉ phạm vi project.

- `aip permissions sync [--dry-run]` đưa `.claude/settings.json` về đúng policy mà không đụng phần của bạn: thêm quy tắc policy còn thiếu, gỡ quy tắc policy nằm ở mảng lỏng hơn mảng policy khai (vd `Bash(git push *)` trong `allow`), giữ mọi quy tắc và khoá khác của bạn. Khoá native của policy chỉ được thêm khi file chưa có; khoá có sẵn khác giá trị policy thì giữ của bạn và in cảnh báo. Lệnh in diff từng mảng (`<mảng>: +<thêm> -<gỡ> =<giữ nguyên>`, rồi từng quy tắc mang tiền tố `+`, `-` hoặc `=`), khoá thêm và cảnh báo. `--dry-run` in như vậy mà không ghi; file đã khớp thì không bị ghi lại.
- Chưa có `settings.json` thì `sync` tạo mới: bản rỗng `{"permissions":{"deny":[],"ask":[]}}` khi `aip-gate.json` có mode `confined` hoặc `open`, bản đầy đủ ở ca khác. Bản rỗng đã có ở `confined` hoặc `open` thì để nguyên và gợi ý chạy `aip mode guarded` trước.
- `allowEnvFiles: true` (từ file git không theo dõi) khiến `sync` gỡ cả `Read(.env)` và ba quy tắc `secrets` còn lại khỏi `deny`.
- Mảng xếp theo độ chặt `deny` > `ask` > `allow`. Quy tắc bạn viết đúng cú pháp một quy tắc policy được coi là của policy, nhưng chỉ bị sửa khi nằm ở mảng **lỏng hơn**: `Bash(git push *)` trong `allow` bị gỡ và thêm vào `ask`. Ở mảng **chặt hơn** (`Bash(git push *)` hay `Bash(cat *)` trong `deny`) thì coi như bạn đã siết: `sync` giữ nguyên, không gỡ và không thêm lại vào mảng của policy; bản sao còn trong mảng của policy thì ở yên. Quy tắc viết khác đi (vd `Bash(ls -la *)`) nằm ngoài việc so khớp, và quy tắc không còn trong policy là của bạn và được giữ. Ngoại lệ duy nhất: quy tắc policy chỉ khai ở biến thể `allowEnvFiles` còn lại (các quy tắc `secrets` khi `allowEnvFiles` bật) bị gỡ dù ở mảng nào.
- Lỗi, exit 1 và không ghi gì: `settings.json` không phải JSON hợp lệ hoặc không phải object, một trong `allow`/`deny`/`ask` không phải mảng, `aip-gate.json` hỏng, hoặc `.claude` hay file là symlink/junction (báo trước mọi việc khác, kể cả khi có `--dry-run` hoặc file đã khớp).
- `aip permissions status` chỉ đọc: in nguồn policy; mỗi mảng có số quy tắc policy đang có (`2/7`) kèm quy tắc còn thiếu, quy tắc `sync` sẽ gỡ khỏi mảng lỏng hơn và quy tắc bạn giữ ở mảng chặt hơn; khi policy khai khoá native thì thêm khoá file chưa có hay khác giá trị. Exit 0 kể cả khi `settings.json` không có hoặc hỏng (exit 1 khi `aip-gate.json` hỏng).
- Dùng sai (lệnh con lạ hoặc thiếu, đối số thừa, `-g`) thì exit 2. `--dry-run` chỉ hợp lệ với `aip permissions`, `aip mode … --scope` và `aip sync`: `aip install --dry-run` và `aip --dry-run` đứng một mình cũng exit 2.
- Agent chạy lệnh ghi cấu hình quyền (`aip permissions sync`, `aip mode <tên>`, `unset`, `aip permissions env on|off`) là xin ghi lại `settings.json` hay `aip-gate.json`: `guard-bash` hỏi ở `guarded`, từ chối ở `confined` và `open`; `status`, `scopes`, `help`, `--help` và thiếu lệnh con thì qua. Chỉ lệnh gọi trực tiếp (`aip`, `ai-engineering-platform`, `cli/index.mjs`) được nhận diện, script agent tự viết vẫn lọt. Dấu `\` chen vào `mode`, tên mode, `permissions` hay `sync` (`s\ync`, `op\en`) được bỏ khi so nên vẫn bị bắt; escape khác của shell chưa phủ (`\` rồi xuống dòng chen trong token, `\` trong tên binary `a\ip`) vẫn lọt.

## Cổng commit của `core:git-workflow`

- Phạm vi: `guard-bash` từ chối `git commit`, `merge`, `revert` và `cherry-pick` (Bash hoặc PowerShell; một từ `--abort`, `--quit` hoặc `--skip` sau lệnh con thì qua, `--continue` thì không) khi phiên hoặc subagent đang gọi chưa gọi skill `core:git-workflow`.
- Dấu: `mark-git-workflow.mjs` ghi dấu khi có lời gọi Skill hoặc lệnh `/git-workflow` mở rộng, vào `os.tmpdir()/aip-git-workflow/` (ngoài cây làm việc), tách theo phiên và subagent nên subagent phải tự gọi skill.
- Compact và clear: khi `SessionStart` báo nguồn `compact` hoặc `clear`, `session-start.mjs` xoá mọi dấu của phiên, nên phải gọi lại `core:git-workflow`; `resume` và `fork` giữ dấu.
- Chế độ: với `open` (chỉ hiệu lực khi đủ ba điều kiện ở trên) cổng `core:git-workflow` bị bỏ qua; `guarded` và `confined` đều áp dụng. Cổng cho lệnh qua khi input hook không có `session_id` hoặc khi lỗi nội bộ, kể cả khi không đọc được thư mục dấu. Đây là cổng tuân thủ quy trình, không phải ranh giới bảo mật: alias git, `$GIT commit` và `git pull` tạo merge commit không bị bắt.

## Bản nháp handoff và guard model của Agent

**Bản nháp handoff.** Khi lượt assistant cuối trong transcript (đọc 512 KiB cuối) cho thấy context từ `handoffAutoTokens` trở lên, hook ghi `.aip/runs/<request>/handoff.md` một lần mỗi phiên, chỉ dựng từ ledger dở mới nhất của request khớp nhánh hiện tại và từ git (không bao giờ chứa chữ của transcript), tối đa 3.000 ký tự. `feature/<slug>` khớp thư mục request `<yyyy-mm-dd>-<slug>`; `fix/<slug>` và `bugfix/<slug>` khớp `<yyyy-mm-dd>-<slug>` hoặc `<yyyy-mm-dd>-fix-<slug>`; `worktree-<slug>-p<nn>` khớp `<yyyy-mm-dd>-<slug>`, và chỉ thư mục part `<nn>` hoặc `<nn>-*` của nó. Nhánh khác không khớp request nào. Ledger dở là ledger chưa có `Plan: complete` hay `Part: complete` và được sửa trong vòng `handoffMaxAgeHours`. Không có ledger dở nào khớp, hoặc `.aip/` chưa tồn tại (hook không tạo nó), thì hook không ghi và chỉ nhắc `aip handoff --request`; `handoff.md` trẻ hơn `handoffMaxAgeHours` không bao giờ bị ghi đè. `Stop` kiểm cuối lượt, `PostToolUse` tối đa mỗi 30 giây mỗi phiên (lượt tự chạy dài không tới `Stop`); cả hai không chặn. Mặc định 250.000 lấy từ mô phỏng trên 13 phiên cục bộ trong `design.md` của request [Inference: mô hình chi phí với giá ghi cache giả định, không phải mức tiết kiệm đã đo]. Tắt bằng `{"handoffAuto": false}`, đổi cỡ bằng `{"handoffAutoTokens": 300000}`; `aip handoff [--request <slug>] [--print] [--force]` dựng bản nháp theo yêu cầu và không xét nhánh: chạy không đối số thì lấy request dở ghi gần nhất, không giới hạn tuổi; `--request` nhận tên thư mục trong `.aip/runs/` (`<yyyy-mm-dd>-<slug>`).

**Guard model của Agent.** Subagent không có `model` kế thừa model của phiên, thường là đắt nhất. Hook `PreToolUse` cho `Agent` và `Task` từ chối lời gọi như vậy một lần mỗi phiên và mỗi `subagent_type` (thiếu thì tính `general-purpose`), kèm lý do dặn gọi lại ngay với `model`, không hỏi người dùng. Lời gọi lặp lại không `model` thì qua (đường thoát khi công cụ báo lỗi với `model`). Agent của plugin (vd `backend:backend-fixer`) không bị áp mặc định; thêm loại khác qua `agentModelTypes`. Mode `open` hiệu lực thì guard tắt; gỡ bằng `{"agentModelGuard": "off"}`.

## Cảnh báo `&&` trong Bash

`guard-bash` cảnh báo, không bao giờ chặn, khi lệnh Bash nối bước bằng `&&` ở mức cao nhất (vd `cd x && ls`). Cảnh báo đưa cho model qua `additionalContext` [Unverified: chưa kiểm trên phiên thật], không dừng lệnh, không hỏi người dùng. Hook chỉ đếm `&&` ngoài nháy, heredoc, `$( )`, `( )` và thân khối `if`/`for`/`while`/`case`/`{ }` (kể cả trên một dòng), bỏ qua `[[ … ]]`; `a || b && c` vẫn được đếm. Heredoc đơn giản (`cat` hoặc `tee` với delimiter có nháy, và lệnh không có `$(`, `${`, `$[`, `$'` hay nháy chưa đóng) thì bỏ qua thân; ngược lại quét dừng ở dòng mở heredoc, nên lệnh sau không được kiểm (vd `git commit -m "$(cat <<'EOF' … EOF)" && ls`). Hook im lặng khi đã trả `ask` hoặc `deny`, lệnh dài hơn 20.000 ký tự, hoặc lỗi nội bộ; chỉ áp cho tool `Bash`, không cho PowerShell. Tắt bằng:

```json
{"bashChainWarn": false}
```

## Giới hạn

Hook là cổng regex, không phải sandbox. Windows native không có sandbox, nên "trong project" chỉ là cấu hình của hook; muốn nhốt thật thì dùng WSL2, VM hoặc container. Danh sách đầy đủ ở mục **Giới hạn / residual risk** của [README_VI.md](../README_VI.md#hooks). Giới hạn riêng của file global, `confined` và `open`:

- **Ranh giới.** Symlink, `sed -i`, chương trình tự ghi file không được phân loại theo quyền. `find … -delete`/`-exec` (Bash và PowerShell) và `… | xargs <lệnh ghi>` (Bash) được xét như chính lệnh chúng chạy: gốc tìm hoặc đường dẫn liệt kê trước dấu ống cần cùng quyền như `rm`/`cp`/`mv`. Nguồn không liệt kê tên file (`cat list.txt | xargs rm`, `grep` thiếu `-l`, `sed`, `awk`, `cut`) bị deny; hãy viết rõ đường dẫn hoặc dùng `find … -delete`. Vẫn không thấy: `find -fprint`, `find -files0-from`, đường dẫn tương đối dưới `-execdir`, biến làm lệnh của `-exec`, nguồn nằm trong `( … )`, `fd -x`, `xargs` ở PowerShell, `parallel`.
- **Ranh giới.** Nhận diện `aip mode` và ghi file cấu hình trong `guard-bash` là heuristic: script do agent viết (`node x.mjs`) hoặc escape của shell vẫn lọt, nên agent trong phiên bypass vẫn có thể tự đổi mode. Script do agent viết cũng sửa được file global, và khi đó mọi project bị ảnh hưởng. Hook không phải ranh giới chống agent bị chiếm quyền.
- **Ranh giới.** Bộ nhận diện cũng không thấy các lệnh ghi file cấu hình sau, không lệnh nào là script do agent viết: `cp -r <nguồn>/.claude .`, `mv <nguồn>/.claude .claude`, `rsync … .claude/aip-gate.json`, `install … .claude/aip-gate.json`, `dd of=.claude/aip-gate.json`, `git restore --source=<rev> -- .claude/aip-gate.json`, `tar -C .claude …` và `ln -s … .claude/aip-gate.json`. Mở rộng `writeTargets` sẽ đổi hành vi của `guarded` nên làm ở request riêng.
- **Điều kiện thứ ba.** Hai finding của security review độc lập được cố ý bỏ lại: agent tự đặt `bypassPermissions` cho phiên của nó hoặc phiên con qua tool MCP của app
  [Unverified: chưa kiểm app có buộc duyệt không], và file `aip-gate.json` chưa được git theo dõi nhưng không do người dùng ghi (tarball không có git, `.gitignore` của repo lạ, script cài đặt) vẫn thoả điều kiện thứ ba.
- **Không realpath.** Junction hay symlink trong scope trỏ ra ngoài vẫn được coi là nằm trong scope. Tên 8.3 (`DAPS~1`) không khớp scope và rơi về hỏi.
- **Không realpath.** Junction hay symlink tới thư mục `.claude`, và tên 8.3 trỏ tới `.claude` (`CLAUDE~1`, `.claude\AIP-GA~1.JSO`, `SETTIN~1.JSO`), lọt kiểm tra file cấu hình ở cả ba chế độ.
- **Scope.** Repo clone vào dưới một scope nhận `allowEnvFiles`, `fullRoots` và các khoá nới quyền khác của scope. Khai scope hẹp nhất có thể; hook không chặn scope rộng như `E:/` bằng code (`aip … --scope` chỉ đòi `--yes`, hoặc `-y` có tác dụng như vậy, ở gốc ổ đĩa và thư mục home). Các ca `allowEnvFiles` theo từng file (UNC, quá bốn thư mục, ký tự đại diện, không cache) ở [bảng riêng](#allowenvfiles-theo-từng-file).
- **`writeScope` và `open`.** `writeScope` chỉ chặn công cụ file, không chặn Bash của subagent. Ở `open`, `guard-bash` không biết `hooks/scope-lock.json`, nên lệnh Bash ghi vào file này qua và có thể tắt `writeScope` ở phiên sau; `hooks/hooks.json` và script guard trong cây plugin (`hooks/scripts/guard-*.mjs`) ghi được bằng công cụ file (chỉ `scope-lock.json` bị chặn); lỗi nội bộ cho lệnh qua, kể cả `mcpDeny` của `guard-mcp` khi lỗi xảy ra sau bước kiểm mode.
- **Lệnh `aip`.** `aip status` không đọc file global hay scope, chỉ đọc file project. `aip mode status` in dòng `git:` nói khoá `mode` bị bỏ qua khi thư mục hiện tại nằm ngoài repo git, dù mode đến từ scope: mode của scope vẫn hiệu lực, dòng đó gây hiểu nhầm (đọc từ `cli/lib/mode.mjs`, chưa chạy).
- **Lệnh `aip`.** `aip permissions sync` và `aip init --full` chỉ xét `allowEnvFiles` của file project: `settings.json` còn quy tắc `Read(.env)` deny vẫn giữ nó khi scope đặt `allowEnvFiles: true`; `aip permissions status` in một dòng nhắc việc này.
- **Ngoài hook.** Claude Code còn có thể tự hỏi với một số lệnh xoá ở đường dẫn quan trọng dù hook không trả gì
  [Unverified: theo tài liệu Claude Code, chưa đo]; "không bao giờ hỏi" chỉ đúng với hook của aip.
