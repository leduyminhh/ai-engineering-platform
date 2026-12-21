# Cấu hình `.claude/aip-gate.json`

> English: xem [aip-gate.md](aip-gate.md).

File này chỉnh hành vi các hook của plugin `core` theo từng project: chế độ quyền, Stop gate, MCP, nội dung nạp đầu
phiên và mức tự chủ của `plan-execution`. Trang này gom mọi khoá vào một chỗ và đưa sẵn JSON mẫu cho từng chế độ. Chi
tiết từng quy tắc của hook (H1–H6, cách giải đường dẫn) nằm ở mục **Hooks** của [README_VI.md](../README_VI.md#hooks).

## File nằm ở đâu, được đọc thế nào

- Hook đọc ba tầng, từ ưu tiên thấp tới cao: file global `<home>/.claude/aip-gate.json`, các mục `scopes` của file đó
  chứa thư mục hiện tại (nông tới sâu), và file project bên dưới. Xem [File global và scopes](#file-global-và-scopes)
  về file global, cách gộp và mô hình tin cậy.
- Đường dẫn project: `<git-root>/.claude/aip-gate.json`. Ngoài repo git thì hook không đọc file project; file global và
  scope khớp vẫn có hiệu lực. Hook không bao giờ đọc file ở thư mục cha.
- Trong worktree: hook đọc file ở gốc worktree trước, thiếu thì lấy file của repo chính. File của worktree tồn tại mà
  hỏng (JSON lỗi, không phải đối tượng) thì coi như không có cấu hình, không rơi về repo chính.
- Mỗi khoá có một mức tin cậy:
  - **untracked**: khoá nới quyền. Trong file project chỉ có hiệu lực khi git **không** theo dõi file. File đã commit (đến
    từ clone mà bạn chưa xét) thì khoá rơi về mặc định. File global và các mục `scopes` được tin với các khoá này (trừ
    `mode` ở cấp cao nhất của file global).
  - **any**: khoá siết hoặc trung tính, file đã commit vẫn có hiệu lực.
- Nên thêm `.claude/aip-gate.json` vào `.gitignore`. `aip mode status` và `aip autonomy status` in trạng thái git của
  file và dòng `Khoá bị bỏ qua` khi có khoá không có hiệu lực.
- Không sửa file này bằng Write/Edit của agent: hook hỏi ở `guarded` và từ chối ở `confined`, `open`. Dùng `aip mode`,
  `aip autonomy`, hoặc tự sửa tay. File global được bảo vệ tương tự (đường dẫn kết thúc bằng `.claude/aip-gate.json`).

## File global và scopes

Dùng file global cho cấu hình áp cho nhiều project, ví dụ một thư mục chứa nhiều repo nhưng bản thân nó không phải repo.
Một scope cấp khoá riêng cho một thư mục tuyệt đối.

### File global nằm ở đâu

- Đường dẫn: `<home>/.claude/aip-gate.json`, trong đó `<home>` là `os.userInfo().homedir`, thư mục home của hồ sơ tài khoản.
- Không đọc `HOME`, `USERPROFILE` hay `CLAUDE_CONFIG_DIR`. Một repo có thể đặt các biến đó qua khoá `env` của
  `.claude/settings.json` đã commit, rồi trỏ file global vào một file trong chính repo đó. [Unverified: chưa đo khoá `env`
  của settings project có tới tiến trình hook không.] Trên Windows, khi `USERPROFILE` và `HOME` cùng trỏ tới `C:\evil`,
  `os.homedir()` trả `C:\evil` còn `os.userInfo().homedir` trả đường dẫn hồ sơ (spike 2026-12-18, đo lại khi viết tài liệu
  này). [Unverified trên POSIX: tài liệu Node nói `os.userInfo()` đọc mục passwd; chưa đo.]
- Hệ quả: đặt `CLAUDE_CONFIG_DIR` thì file global vẫn nằm ở `<home>/.claude/`.
- Thiếu file global thì không có tầng global. File global hỏng (không phải đối tượng JSON) làm `aip permissions` và
  `aip mode` dừng với mã 1; không khoá nào của file global hay scope có hiệu lực, còn `guard-mcp` hỏi như khi file project
  hỏng.

### Định dạng

File global nhận các khoá như file project, cộng thêm `scopes`:

```json
{
  "mcpDeny": ["plugin:data:hex"],
  "scopes": {
    "E:/Work/DAPS": { "allowEnvFiles": true },
    "E:/Work/deploy/FIS/envNew": { "allowEnvFiles": true }
  }
}
```

`mode` ở cấp cao nhất của file global bị bỏ qua (dòng trạng thái ghi `tầng global không nhận mode`). Trong một scope,
`mode` có tác dụng, nên một scope có thể đặt `confined` hoặc `open` cho thư mục của nó.

Quy tắc scope:

- Khoá scope là đường dẫn tuyệt đối. Trên Windows phải bắt đầu bằng ổ đĩa: `E:/Work/DAPS` hợp lệ, còn `/Work/DAPS` và dạng
  MSYS `/e/Work` bị bỏ qua chứ không đoán. Khoá bắt đầu bằng `~`, đường dẫn UNC, hoặc chứa `$` hay backtick cũng bị bỏ qua.
- Hai khoá trùng nhau sau khi chuẩn hoá (dấu gạch, hoa thường trên Windows, dấu `/` cuối) thì cả hai bị bỏ qua.
- Giá trị không phải đối tượng thì bị bỏ qua. `scopes` lồng trong một scope cũng bị bỏ qua.
- Mục bị bỏ qua được `aip permissions status` liệt kê ở dòng `Khoá bị bỏ qua`.
- Scope áp cho thư mục bằng hoặc nằm dưới khoá của nó, so theo từng đoạn đường dẫn: `E:/Work/DAPS` không khớp
  `E:/Work/DAPS2`. Đường dẫn không đi qua realpath (xem Giới hạn của file global).

### Thứ tự tầng và cách gộp

Với một thư mục `d`, các tầng áp theo thứ tự, ưu tiên thấp trước: cấp cao nhất của file global, các scope khớp từ nông tới
sâu, rồi file project (chỉ khi `d` nằm trong repo git). Khoá sai kiểu ở một tầng bị bỏ qua ở tầng đó, tầng dưới vẫn áp.

| Khoá | Cách gộp các tầng |
|---|---|
| `mode`, `allowEnvFiles`, `stopGate`, `bootstrapInject`, `handoffInject`, `ledgerInject`, `resumeWarn`, `bashChainWarn`, `handoffAuto`, `modelHint`, `handoffPath`, `handoffMaxAgeHours`, `statusStaleMinutes`, `handoffAutoTokens`, `agentModelGuard` | Tầng gần nhất có khoá thắng. File project có thể ghi đè scope theo cả hai chiều. |
| `autonomy` | Gộp từng trường: mỗi trường lấy tầng gần nhất có đặt trường đó. |
| `fullRoots`, `fullReadRoots`, `fullPaths`, `mcpDeny` | Hợp của mọi tầng: không tầng nào gỡ mục tầng khác đã thêm. |
| `mcpAllow` | Giao của các tầng có khai khoá: tầng trên chỉ thu hẹp được danh sách. Hai tầng khai danh sách không có phần chung thì không server nào được phép. |
| `fullKeep`, `testCommands`, `exemptAgents`, `agentModelTypes` | Nguyên mảng của tầng gần nhất có khoá. |
| `scopes` | Chỉ đọc ở file global. |

Dòng trạng thái cho biết mỗi giá trị đến từ đâu. Ví dụ, từ một fixture có file global như trên, scope `D` có
`allowEnvFiles: true` và `fullRoots: ["R1"]`, và file project ở `D/be` (git không theo dõi) có `mode: "confined"`,
`fullRoots: ["R2"]`, `mcpDeny: ["b"]`, chạy từ `D/be` với `aip permissions status`:

```text
Gate hiệu lực tại <D>/be
  mode = "confined" [project <D>/be/.claude/aip-gate.json]
  allowEnvFiles = true [scope <D>]
  fullRoots = ["<R1>","<R2>"] [scope <D> + project]
  mcpDeny = ["a","b"] [global + project]
```

Khi file project bị git theo dõi, dòng `Khoá bị bỏ qua: mode [project: đang được git theo dõi], fullRoots [project: đang được git theo dõi]`
xuất hiện và dòng `mode` biến khỏi khối.

### Mô hình tin cậy

| Tầng | Khoá `untracked` (nới quyền) | Khoá `any` |
|---|---|---|
| File global | Tin, trừ `mode` ở cấp cao nhất (bị bỏ qua) | Tin |
| Scope | Tin | Tin |
| File project | Chỉ tin khi git không theo dõi file. Bị theo dõi, hoặc git không xác định được, thì khoá đó rơi xuống tầng dưới. | Tin |

Vì sao tin file global: nó nằm trong thư mục cấu hình Claude của hồ sơ tài khoản. Ai ghi được vào đó thì đã sửa được
`<home>/.claude/settings.json` (thêm hook, thêm quy tắc `allow`), nên file global không thêm quyền mới cho người đó. Hook
không hỏi git về file này: `~/.claude` có thể là repo dotfiles riêng.

Vì sao tin scope: người sở hữu tài khoản tự khai trong file global. Repo clone vào dưới một scope nhận quyền của scope đó
(xem Giới hạn của file global).

Khi file project trong repo bị hỏng (JSON sai hoặc không phải đối tượng, ở worktree hay repo chính), hoặc git lỗi khi
tìm gốc repo dù có `.git` ở trên, hook còn bỏ các khoá `untracked` của file global và scope, nên file project hỏng không bao giờ để scope
nới quyền (ca file hỏng có test trong `test/contract/99-gate-layered-hooks.contract.mjs`; ca git lỗi đọc từ code). Khi
file hợp lệ nhưng `git ls-files` không cho biết file có bị theo dõi hay không, chỉ khoá `untracked` của file project bị
bỏ; khoá của global và scope vẫn giữ. `aip permissions` và `aip mode` gặp file project hỏng thì dừng với exit 1.

### allowEnvFiles theo từng file mà lệnh nhắc tới

`allowEnvFiles` được tra ở chính thư mục của file, không chỉ ở thư mục làm việc. Với mỗi file trông như file môi trường
mà lệnh Bash hoặc PowerShell nhắc tới, hook tra `allowEnvFiles` ở thư mục của file đó. Nên `cat DAPS/be-admin-management/.env`
chạy từ thư mục cha được cho qua khi `E:/Work/DAPS` là scope có `allowEnvFiles: true`.

Ở `guarded`, các trường hợp dưới đây đều hỏi. Ở `confined`, quy tắc rào root quyết thay (file bí mật ngoài root bị từ
chối). Ở `open`, bước kiểm file môi trường không chạy.

- Đường dẫn UNC, biến, `~` hoặc đường dẫn hook không giải được thì hỏi.
- Quá bốn thư mục khác nhau trong một lệnh thì hỏi (trần này giới hạn số lần gọi git).
- Ký tự đại diện được quyết theo `allowEnvFiles` ở thư mục đứng trước đoạn có ký tự đại diện đầu tiên (`cat */.env` ở
  thư mục làm việc, `cat ../*/.env` ở thư mục cha). Đoạn đại diện mà sau nó có thể ra `..` (`.*`, `*/..`) thì hỏi.
- Mọi đường dẫn khác trong cùng lệnh cũng được tính: `git -C ../x show HEAD:.env`, `tar -C ../x`, `find ../x -name .env`
  và `grep -r KEY ../x --include=.env` cần `allowEnvFiles` ở cả `../x`. Brace của Bash (`{../x,.}/.env`) được mở và
  từng nhánh được kiểm.
- Khoá (key) và `credentials*` vẫn bị chặn như trước.

### Giới hạn của file global

- Repo clone vào dưới một scope nhận `allowEnvFiles`, `fullRoots` và các khoá nới quyền khác của scope. Khai scope hẹp
  nhất có thể. Hook không chặn scope rộng như `E:/` bằng code.
- Script do agent viết (`node x.mjs`) vẫn sửa được file global, và khi đó mọi project bị ảnh hưởng. Hook không phải ranh
  giới chống agent bị chiếm quyền.
- Đường dẫn không đi qua realpath. Junction hay symlink trong scope trỏ ra ngoài vẫn được coi là nằm trong scope. Tên
  8.3 (`DAPS~1`) không khớp scope và rơi về hỏi.
- File project chưa được git theo dõi nhưng không do bạn ghi (tarball, script cài đặt) vẫn qua điều kiện thứ ba, như
  đã ghi ở mục Giới hạn bên dưới của tài liệu này.
- Ký tự đại diện hoặc tìm đệ quy (`cat */.env`, `grep -r --include=*.env .`) được quyết theo `allowEnvFiles` ở thư mục
  nó bắt đầu. Repo con nằm dưới scope có `allowEnvFiles: false` chỉ được kiểm với đường dẫn nêu
  tường minh.
- Junction hay tên 8.3 (`CLAUDE~1`) trỏ tới `.claude` qua được kiểm tra file cấu hình ở cả ba chế độ, như mục Giới hạn ở
  cuối tài liệu này đã ghi.
- `guard-bash` không cache kết quả tra `allowEnvFiles` theo gốc repo trong một lần gọi. Chi phí chỉ bị chặn bởi trần 4
  thư mục: lệnh nhắc file env trong hơn 4 thư mục thì hỏi.
- `aip status` không đọc file global hay scope; nó chỉ đọc file project.
- `aip mode status` in dòng `git:` nói khoá `mode` bị bỏ qua khi thư mục hiện tại nằm ngoài repo git, dù mode đến từ scope.
  Mode của scope vẫn có hiệu lực; dòng đó gây hiểu nhầm (đọc từ `cli/lib/mode.mjs`, chưa chạy).
- `aip permissions sync` và `aip init --full` chỉ xét `allowEnvFiles` của file project. Một `settings.json` còn quy tắc
  `Read(.env)` deny vẫn giữ quy tắc đó khi scope đặt `allowEnvFiles: true`; `aip permissions status` in một dòng nhắc việc này.

## Bảng khoá

| Khoá | Kiểu | Tin cậy | Mặc định | Tác dụng |
|---|---|---|---|---|
| `mode` | string | untracked | `guarded` | `"guarded"`, `"confined"` hoặc `"open"` (các mục dưới). Tên cũ vẫn chạy: `"ask"` là `guarded`, `"full"` là `confined`. Thiếu hoặc giá trị khác (`"bypass"`, sai hoa thường) là `guarded`. |
| `fullKeep` | array | untracked | `["push"]` | Ở `confined`, các cổng vẫn bị `deny` (không còn hỏi). Hiện chỉ có `"push"`. `[]` là mở hết; mảng có phần tử nhưng không nhận ra phần tử nào (gõ sai `"Push"`) thì giữ mặc định. Ở `open` không có tác dụng. |
| `fullRoots` | array | untracked | `[]` | Ở `confined`, thư mục tuyệt đối ngoài project được đủ ba quyền đọc, ghi, xoá. Ở `open` không có tác dụng. |
| `fullReadRoots` | array | untracked | `[]` | Ở `confined`, thư mục tuyệt đối chỉ được đọc. Ở `open` không có tác dụng. |
| `fullPaths` | array | untracked | `[]` | Ở `confined`, quyền theo thư mục: `[{"path": "<tuyệt đối>", "allow": ["read","write","delete"]}]`. Ở `open` không có tác dụng. |
| `allowEnvFiles` | boolean | untracked | `false` | `true` thì không chặn/hỏi file env (`.env*`, `*.env`, `.envrc`). File khoá và `credentials*` vẫn bị chặn. |
| `stopGate` | boolean | untracked | bật | `false` tắt Stop gate (chặn một lần khi sửa code mà chưa chạy test/lint/build). |
| `testCommands` | array | untracked | không có mẫu thêm | Regex bổ sung để Stop gate nhận ra lệnh test của project, vd `"^make test\\b"`. Regex sai bị bỏ. |
| `exemptAgents` | array | untracked | `["data-migration-writer"]` | Agent không bị Stop gate chặn ở `SubagentStop`. |
| `autonomy` | object | untracked | `{mergeLocal: false, cleanup: false, partRunner: "session", planRunner: "subagent"}` | Mức hỏi của luồng `plan-execution`. Không phải quyền công cụ, không hook nào thi hành. |
| `mcpAllow` | array | any | không lọc | Chỉ cho server MCP trong danh sách. Ở `confined` hoặc `open` hiệu lực thì bỏ qua. |
| `mcpDeny` | array | any | không lọc | Chặn server MCP trong danh sách. Thắng `mcpAllow`, giữ cả ở `confined` và `open`. |
| `bootstrapInject` | boolean | any | bật | `false` thì đầu phiên không nạp quy tắc gọi skill. |
| `handoffInject` | boolean | any | bật | `false` thì không nạp `handoff.md`. |
| `ledgerInject` | boolean | any | bật | `false` thì không nạp đuôi ledger `.aip/runs/*/*/progress.md`. |
| `resumeWarn` | boolean | any | bật | `false` thì không cảnh báo khi resume/fork phiên nguội. |
| `bashChainWarn` | boolean | any | bật | `false` thì tắt cảnh báo `&&` mà `guard-bash` thêm vào lệnh Bash (không bao giờ chặn). |
| `handoffPath` | string | any | tự tìm | File `.md` trong cwd của phiên dùng làm handoff. Trỏ ra ngoài hoặc không phải `.md` thì bị bỏ. |
| `handoffMaxAgeHours` | number | any | `24` | Tuổi tối đa của handoff và ledger được nạp. |
| `statusStaleMinutes` | number | any | `30` | Ngưỡng phút im lặng để `aip status` xếp part vào "im lặng quá lâu". |
| `handoffAuto` | boolean | any | bật | `false` thì hook `Stop` và `PostToolUse` không ghi bản nháp `handoff.md` khi context chạm `handoffAutoTokens`; chỉ nhắc `aip handoff`. |
| `handoffAutoTokens` | number | any | `250000` | Cỡ context (token) kích hoạt bản nháp. Số nguyên từ `50000` trở lên; giá trị khác coi như mặc định. |
| `agentModelGuard` | string | any | `"once"` | `"once"`: từ chối một lần mỗi phiên và mỗi `subagent_type` khi gọi `Agent`/`Task` thiếu `model`. `"deny"`: từ chối mọi lần. `"off"`: không guard. Giá trị khác coi như `"once"`. Không bao giờ hỏi. |
| `agentModelTypes` | array | any | `[]` | Các `subagent_type` guard áp thêm, ngoài trường hợp vắng và `general-purpose`, vd `["Explore"]`. Phần tử không phải chuỗi bị bỏ. |
| `modelHint` | boolean | any | bật | `false` thì đầu phiên không nhắc một dòng rằng phiên mở bằng Opus nên dùng Sonnet (chỉ hiện khi `source` là `startup`, payload có `model` chứa `opus` và `bootstrapInject` không phải `false`). Payload SessionStart có trường `model` hay không là [Unverified]; thiếu trường thì hook im lặng. |
| `scopes` | object | chỉ global | không có | Chỉ ở file global (`<home>/.claude/aip-gate.json`): khoá theo thư mục, xem [File global và scopes](#file-global-và-scopes). File project bỏ qua khoá này. |

Tên server MCP là `<server>` hoặc `plugin:<plugin>:<server>`, so khớp phân biệt hoa thường.

## Bản nháp handoff và guard model của Agent

**Bản nháp handoff.** Khi lượt assistant cuối trong transcript (đọc 512 KiB cuối) cho thấy context từ `handoffAutoTokens` trở lên, hook ghi `.aip/runs/<request>/handoff.md` một lần mỗi phiên. Bản nháp chỉ dựng từ ledger dở mới nhất và git: không bao giờ chứa chữ của transcript, tối đa 3.000 ký tự. Ledger dở là ledger chưa có `Plan: complete` hay `Part: complete` và được sửa trong vòng `handoffMaxAgeHours`. Hook không ghi khi không có ledger như vậy hoặc khi `.aip/` chưa tồn tại (hook không tạo nó); khi đó chỉ nhắc `aip handoff`. `handoff.md` trẻ hơn `handoffMaxAgeHours` không bao giờ bị ghi đè và hook im lặng trong trường hợp đó. Hook `Stop` kiểm ở cuối một lượt; hook `PostToolUse` kiểm tối đa mỗi 30 giây một lần cho mỗi phiên, vì một lượt tự chạy dài không bao giờ tới `Stop`. Cả hai không chặn và không buộc model dừng. Mặc định 250.000 lấy từ mô phỏng trên 13 phiên cục bộ trong `design.md` của request [Inference: mô hình chi phí với giá ghi cache giả định, không phải mức tiết kiệm đã đo]. Tắt bằng `{"handoffAuto": false}`; đổi cỡ bằng `{"handoffAutoTokens": 300000}`. `aip handoff [--request <slug>] [--print] [--force]` ghi cùng bản nháp theo yêu cầu.

**Guard model của Agent.** Subagent khởi chạy không có `model` sẽ kế thừa model của phiên, thường là model đắt nhất. Hook `PreToolUse` cho `Agent` và `Task` từ chối một lời gọi như vậy một lần mỗi phiên và mỗi `subagent_type` (thiếu `subagent_type` tính là `general-purpose`), kèm lý do dặn model gọi lại ngay với `model` và không hỏi người dùng. Lời gọi lặp lại không `model` sẽ qua: đó là đường thoát khi công cụ báo lỗi với `model`. Agent của plugin (vd `backend:backend-fixer`) không bị áp mặc định; thêm loại khác qua `agentModelTypes`. Mode `open` đang hiệu lực thì guard tắt. Đặt `{"agentModelGuard": "off"}` để gỡ.

## Cảnh báo `&&` trong Bash

`guard-bash` cảnh báo, không bao giờ chặn, khi lệnh Bash nối các bước bằng `&&` ở mức cao nhất (ví dụ `cd x && ls`).
Cảnh báo được đưa cho model qua `additionalContext` [Unverified: chưa kiểm trên phiên thật], nên không dừng lệnh và không
hỏi người dùng. Hook chỉ đếm `&&` nằm ngoài nháy, heredoc, `$( )`, `( )` và thân khối `if`/`for`/`while`/`case`/`{ }`
(kể cả khi nằm trên một dòng), và bỏ qua `[[ … ]]`; `a || b && c` vẫn được đếm. Heredoc đơn giản (`cat` hoặc `tee` với
delimiter có nháy, và cả lệnh không có `$(`, `${`, `$[`, `$'` hay nháy chưa đóng) thì bỏ qua thân; ngược lại quét dừng ở
dòng mở heredoc, nên lệnh sau nó không được kiểm (ví dụ `git commit -m "$(cat <<'EOF' … EOF)" && ls` không bị cảnh báo). Hook im lặng khi đã trả `ask` hoặc
`deny`, với lệnh dài hơn 20.000 ký tự, và khi có lỗi nội bộ. Chỉ áp cho tool `Bash`, không áp cho PowerShell. Tắt bằng:

```json
{"bashChainWarn": false}
```

## Ba chế độ

Đổi bằng `aip mode guarded|confined|open|status`. Lệnh luôn ghi tên mới; `guarded` bỏ khoá `mode` và giữ khoá khác.
`aip mode ask` và `aip mode full` vẫn chạy như bí danh. `aip mode status` in chế độ hiệu lực, câu nghĩa của nó (các câu
dưới đây) và, khi file còn dùng tên cũ, một dòng gợi ý chạy lại `aip mode <tên mới>`.

`confined` và `open` chỉ hiệu lực khi **đủ cả ba**:

1. `aip-gate.json` có `"mode": "confined"` hoặc `"mode": "open"` (`"full"` tính là `confined`).
2. Phiên chạy với `permission_mode` là `bypassPermissions` (khởi động `claude --permission-mode bypassPermissions` hoặc
   đặt trong settings người dùng; settings của project không bật được bypass).
3. Tầng đặt `mode` đáng tin: một mục `scopes` luôn đáng tin; file project thì git không được theo dõi (xem
   [Mô hình tin cậy](#mô-hình-tin-cậy)).

Thiếu một điều kiện thì chạy như `guarded`. Phiên không bypass trong project `confined` hoặc `open` thì `guard-bash` tự
hỏi với `git push`, `curl`, `wget`, `kubectl apply`, `terraform apply`, `helm upgrade`, vì quy tắc `ask` của
`settings.json` đã bị gỡ. Khi phiên bắt đầu trong project như vậy, hook in một dòng
`aip: mode hiệu lực = <mode> (nguồn <file>)` (hoặc `(nguồn scope <dir>)` khi một scope đặt mode) để bạn thấy cấu hình đang xin chế độ nào; hook không biết phiên có bypass hay
không.

Với công cụ file (Read, Grep, Edit, Write, MultiEdit, NotebookEdit), mode dùng để quyết là mức chặt hơn giữa mode theo
cấu hình của cwd và mode theo cấu hình ở thư mục chứa file đích (`guarded` > `confined` > `open`). Thư mục đích không có
cấu hình thì kế thừa mode của cwd; repo lồng có cấu hình riêng không phải `open` thì siết lại.

## Chế độ `guarded` (mặc định)

Việc rủi ro thì hỏi người dùng.

Mọi cổng chạy đầy đủ: hỏi khi push nhánh bảo vệ hay force push, chặn commit `-m` có dấu, chặn/hỏi file bí mật, giữ
`writeScope` của agent, áp `mcpAllow`/`mcpDeny`. Agent chạy `aip mode <tên>` là đang xin ghi lại `aip-gate.json`, còn
chạy `aip permissions sync` là đang xin ghi lại `settings.json`, nên cả hai trường hợp hook đều hỏi. `.claude/settings.json`
giữ khối `permissions` do `aip init --full` sinh (quy tắc `allow`, `deny`, `ask` cùng các khoá native, xem
[Chính sách quyền](#chính-sách-quyền-và-aip-permissions)). Không cần file `aip-gate.json`; chỉ tạo khi muốn chỉnh khoá khác.

Mẫu `guarded` có chỉnh Stop gate, MCP và nạp đầu phiên:

```json
{
  "testCommands": ["^make test\\b", "^pnpm vitest\\b"],
  "mcpDeny": ["plugin:playwright:playwright"],
  "handoffMaxAgeHours": 48
}
```

Quay về `guarded` từ hai chế độ kia: `aip mode guarded` (bỏ khoá `mode`, giữ khoá khác).

## Chế độ `confined`

Không bao giờ hỏi: việc trong rào thì cho qua, ngoài rào thì từ chối.

Một ngoại lệ, chỉ ở công cụ file: nếu file đích nằm trong repo lồng có `aip-gate.json` riêng ở `guarded`, mức chặt hơn
thắng và `guard-files` áp quy tắc `guarded` ở đó: hỏi trước khi ghi file cấu hình quyền, từ chối file bí mật. Rào root
theo cwd vẫn áp thêm.

Dành cho project bạn tin, để agent chạy không người canh mà không treo phiên ở một popup. Cần đủ ba điều kiện ở trên.
Rào là các root và các khoá `fullKeep`, `fullRoots`, `fullReadRoots`, `fullPaths`. Đây là chế độ `full` cũ với mọi
`ask` đổi thành `deny`.

Khi hiệu lực:

- Bỏ: chặn commit `-m` có dấu, chặn/hỏi file bí mật trong các root, `mcpAllow`.
- Giữ: `writeScope` của agent, `mcpDeny`, Stop gate, nạp đầu phiên.
- Nhốt root (heuristic, không phải sandbox): root gồm gốc project (và gốc repo chính khi ở worktree), `scratchpad_dir`
  của phiên, `<tmpdir>/claude`, `fullRoots`. Chính thư mục `<tmpdir>/claude` luôn bị chặn.
- Từ chối (`deny`), mỗi câu nêu cách mở (câu `Mở:`; ghi ngoài root thì kết thúc bằng `Cần mở rộng → …`, còn chính thư mục `<tmpdir>/claude` không có cách mở):
  - push nhánh bảo vệ, force push hoặc push vào nhánh chưa rõ khi `fullKeep` có `"push"` (bỏ nó khỏi `fullKeep`, tự đẩy
    code, hoặc dùng `open`);
  - ghi ngoài root (câu lý do liệt kê các root có quyền còn thiếu và trỏ tới `fullPaths` hoặc `fullRoots`);
  - đọc ngoài các thư mục được cấp quyền đọc (`fullReadRoots`, `fullPaths`): chỉ áp cho công cụ Read/Grep và nguồn của
    `cp`/`Copy-Item`, không áp cho các lệnh Bash đọc khác như `cat` (xem Giới hạn); đường dẫn không giải được (`$VAR`,
    `~`, glob lạ); lệnh nhắc file bí mật ngoài root; lệnh có hơn 1000 đoạn; lỗi nội bộ của hook;
  - ghi `.claude/aip-gate.json` hoặc `.claude/settings*.json`, và `aip mode <tên>` hoặc `aip permissions sync` do agent
    chạy (tự sửa file hoặc tự chạy lệnh).
- Không đổi: tool MCP khi `aip-gate.json` hỏng vẫn hỏi (hook không biết mode), và `start_session` thiếu `model` vẫn
  bị từ chối.

Bật: `aip mode confined`. Lệnh ghi `"mode": "confined"` (giữ khoá khác) và thay `.claude/settings.json` bằng
`{"permissions":{"deny":[],"ask":[]}}` chỉ khi file đó là bản do aip sinh; khác thì để nguyên và liệt kê quy tắc cần
tự gỡ. Kiểm lại bằng `aip mode status`.

Nhận diện "bản do aip sinh" so theo tập hợp, không so byte: khoá gốc duy nhất là `permissions`, mỗi mảng (`allow`,
`deny`, `ask`; thiếu mảng tính là rỗng) có đúng bộ quy tắc của policy hiện tại, thứ tự nào cũng được, và khoá native nào
có mặt thì bằng giá trị policy khai (policy mặc định không khai khoá nào, nên với nó, một khoá native trong file làm file
thành sửa tay). Có khoá gốc khác, có quy tắc của bạn (kể cả quy tắc policy bạn đã chuyển sang mảng chặt hơn), có
`defaultMode`, hoặc có khoá native khác giá trị thì file được coi là sửa tay và giữ nguyên byte. Ngoài policy hiện tại, chỉ đúng dạng do policy
version 1 sinh (4 quy tắc `secrets`, không có khi `allowEnvFiles` bật; 7 quy tắc `ask`; không có `allow`; không khoá nào
khác; so theo tập hợp) được nhận: `aip mode confined` hoặc `open` vẫn thay file đó. File chỉ thiếu một phần quy tắc của
policy (bạn xoá bớt, ví dụ `Bash(git push *)` ở `ask`) là sửa tay và giữ nguyên byte. Nhận diện không đi qua
`aip permissions sync`. `aip mode guarded` chỉ sinh lại policy từ
bản rỗng ở trên; lệnh này không nâng file version 1 lên version 2 (chạy `aip permissions sync`), và trước khi sync,
`aip mode status` vẫn in `đã sửa tay, còn quy tắc của aip` (trạng thái nội bộ `custom-with-aip-rules`) cho file version 1.

### Mẫu `confined` tối thiểu

Push nhánh bảo vệ và force push bị từ chối, chỉ làm việc trong project:

```json
{
  "mode": "confined"
}
```

### Mẫu `confined` chạy không người canh

Mở push, cho ghi thêm một thư mục output, đọc một thư mục dữ liệu, đọc `.env`, và bật mức tự chủ cao cho `plan-execution`
(duyệt G3 là merge local, tự dọn nhánh đã merge):

```json
{
  "mode": "confined",
  "fullKeep": [],
  "fullRoots": ["E:/work/shared-out"],
  "fullReadRoots": ["E:/datasets"],
  "fullPaths": [
    { "path": "E:/cache", "allow": ["read", "write"] },
    { "path": "E:/scratch", "allow": ["read", "write", "delete"] }
  ],
  "allowEnvFiles": true,
  "autonomy": {
    "mergeLocal": true,
    "cleanup": true,
    "partRunner": "subagent",
    "planRunner": "subagent"
  }
}
```

Lưu ý khi dùng `fullPaths`:

- `path` phải tuyệt đối; mục sai (`path` tương đối, `allow` không phải mảng) bị bỏ lặng lẽ.
- Ba quyền độc lập: `write` không kéo theo `read`, `delete` không kéo theo `write`. Mục cùng `path` chỉ cộng quyền.
- `Read`/`Grep` cần `read` (thiếu thì deny); `Write`/`Edit` cần `write` (thiếu thì deny); `rm`, nguồn của `mv` cần `delete`.
- File giống bí mật chỉ được miễn ở thư mục có đủ ba quyền.

`autonomy` có thể đặt bằng lệnh thay vì sửa tay: `aip autonomy high` ghi `mergeLocal`, `cleanup`, `partRunner`;
`aip autonomy safe` gỡ chúng. Lệnh này độc lập với `aip mode` và không cần bypass.

## Chế độ `open`

Không hỏi, không rào: chỉ còn chặn ghi file cấu hình quyền và theo `writeScope`, `mcpDeny`.

Cần đủ ba điều kiện như `confined`. Chỉ dùng khi bạn chấp nhận phiên bypass đọc/ghi mọi nơi, đọc file bí mật và push
nhánh bảo vệ mà không hỏi; chỗ hợp lý là VM, container hoặc WSL2.

Khi hiệu lực:

- Bỏ: mọi thứ `confined` bỏ, thêm cổng push, nhốt root, chặn `<tmpdir>/claude`, chặn file khoá và `credentials*`, chặn
  `start_session` thiếu `model`, và `mcpAllow`. `fullKeep`, `fullRoots`, `fullReadRoots`, `fullPaths` không có tác dụng
  (`aip mode status` nói rõ khi file có các khoá đó).
- Giữ: `mcpDeny`; `writeScope` của agent (chỉ chặn công cụ file Edit/Write/MultiEdit/NotebookEdit, không chặn Bash); Stop
  gate; nạp đầu phiên.
- Từ chối (không bao giờ hỏi): ghi `.claude/aip-gate.json` và `.claude/settings*.json` (công cụ file và Bash), ghi
  `hooks/scope-lock.json` của plugin chỉ với công cụ file, và `aip mode <tên>` hoặc `aip permissions sync` do agent chạy,
  vì `mcpDeny` và `writeScope` đọc từ chính các file này. Bash ghi `scope-lock.json` thì cho qua
  (`echo x > …/hooks/scope-lock.json`), nên `writeScope` có thể bị tắt cho phiên sau bằng một lệnh Bash đơn giản.
  `aip mode status`, `aip permissions status` và đọc các file đó vẫn qua.
- Không đổi: tool MCP khi `aip-gate.json` hỏng vẫn hỏi.

Bật: `aip mode open`; lệnh in cảnh báo, xử lý `settings.json` như `confined`, và quay lại bằng `aip mode guarded`.

### Mẫu `open` tối thiểu

```json
{
  "mode": "open"
}
```

## Chính sách quyền và `aip permissions`

`core/permissions/policy.json` (version 2) là khối quyền chuẩn. `aip init --full` ghi nó vào `.claude/settings.json` chỉ
khi file đó chưa tồn tại; file đã có thì giữ nguyên và `init` in cảnh báo nêu policy cùng lệnh `aip permissions sync`.
Policy có năm nhóm:

| Nhóm | Hành động | Quy tắc |
|---|---|---|
| `secrets` | `deny`, bỏ khi `allowEnvFiles` là `true` | `Read(.env)`, `Read(.env.local)`, `Read(.env.production)`, `Read(.env.development)` |
| `git_push` | `ask` | `Bash(git push *)` |
| `network` | `ask` | `WebFetch`, `Bash(curl *)`, `Bash(wget *)` |
| `production_deploy` | `ask` | `Bash(kubectl apply *)`, `Bash(terraform apply *)`, `Bash(helm upgrade *)` |
| `allow` | `allow` | `Bash(ls *)`, `Bash(cat *)`, `Bash(pwd *)`, `Bash(head *)`, `Bash(tail *)`, `Bash(grep *)`, `Bash(wc *)`, `Bash(git status *)` |

Nhóm `allow` gồm 8 lệnh cụ thể chỉ đọc. Bộ kiểm policy nguồn (`checkPolicy`, do contract test chạy, không phải `init`,
`sync` hay `mode`) từ chối mọi quy tắc trong nhóm này ngoài 8 quy tắc trên; nó không kiểm `settings.json` của người dùng.
`echo`, `find` và `git diff` bị bỏ có chủ ý: [Unverified] Claude Code khớp `Bash(<lệnh> *)` theo tiền tố, nên các dạng
ghi (`echo … > file`, `find -delete`, `git diff --output=<file>`) cũng lọt; việc này chưa được kiểm với Claude Code. Khi
`allowEnvFiles` tắt, khối sinh ra có 4 quy tắc `deny`, 7 `ask` và 8 `allow`.

Policy có thể khai thêm bốn khoá native, ghi bên trong `permissions` và đặt tên theo cấu hình quyền của chính Claude Code:
`additionalDirectories` (mảng đường dẫn tuyệt đối), `blockWritesOutsideWorkingDirectories` và
`blockReadsOutsideWorkingDirectories` (boolean) và `sandbox` (object có `enabled` kiểu boolean). `core/permissions/policy.json`
mặc định **không** khai khoá nào trong bốn khoá này, nên `aip init --full` không ghi khoá nào. [Unverified] Chưa thử trên
Claude Code thật việc nó có nhận các khoá này trong `permissions` mà không báo lỗi hay không, cũng như hành vi của
`blockWritesOutsideWorkingDirectories` trên Windows native; việc đó để request riêng. Mã (`checkPolicy`,
`buildClaudePermissions`, `syncSettings`, việc nhận diện bản aip sinh) vẫn xử lý cả bốn khoá khi một policy khác khai
chúng; khi đó khoá bạn tự đặt trong file được giữ, giá trị khác policy chỉ in cảnh báo. Khi policy không khai thì `sync`
không thêm cũng không cảnh báo về chúng. Hook không phụ thuộc vào bốn khoá này: kiểm đường dẫn của `guard-bash` và
`guard-files` giữ nguyên.

aip **không** đặt `defaultMode`, `denyInsteadOfPrompting` hay `disableBypassPermissionsMode`. Chế độ mặc định của phiên,
việc một hành động bị từ chối có hiện hộp hỏi hay không, và việc có cho bật bypass hay không là quyết định của bạn. Một
`defaultMode` do bạn thêm được `aip permissions sync` và `aip mode` giữ nguyên.

### `aip permissions sync|status`

Chỉ phạm vi project (`-g` bị từ chối, exit 2; thiếu hoặc sai lệnh con cũng exit 2).

- `aip permissions sync [--dry-run]` đưa `.claude/settings.json` về đúng policy mà không đụng phần của bạn. Lệnh thêm quy
  tắc policy còn thiếu, gỡ quy tắc của policy nằm ở mảng lỏng hơn mảng policy khai (ví dụ `Bash(git push *)` trong
  `allow`), giữ mọi quy tắc và khoá khác bạn đã viết, và khi policy khai khoá native thì chỉ thêm khoá khi file chưa có.
  Khoá native có sẵn mà khác giá trị policy thì giữ giá trị của bạn và in cảnh báo. Với từng mảng, lệnh in một dòng `<mảng>: +<thêm> -<gỡ> =<giữ>` rồi liệt kê quy tắc (`+`, `-`, `=`),
  sau đó mỗi khoá thêm và mỗi cảnh báo một dòng. `--dry-run` in như vậy nhưng không ghi gì; file đã khớp thì không bị ghi lại.
- Chưa có `settings.json` thì `sync` tạo mới (bản rỗng `{"permissions":{"deny":[],"ask":[]}}` khi `aip-gate.json` có
  mode `confined` hoặc `open`, bản đầy đủ ở các trường hợp khác). Nếu bản rỗng đã có sẵn ở `confined` hoặc `open`, `sync`
  để nguyên và gợi ý chạy `aip mode guarded` trước.
- `allowEnvFiles: true` (từ file mà git không theo dõi) khiến `sync` không mong có quy tắc `secrets`, nên nó cũng gỡ
  `Read(.env)` và ba quy tắc cùng nhóm khỏi `deny`.
- Các mảng xếp theo độ chặt `deny` > `ask` > `allow`. Quy tắc bạn viết đúng cú pháp của một quy tắc policy được coi là của
  policy, nhưng chỉ khi nằm ở mảng **lỏng hơn** mảng của policy thì mới bị sửa: `Bash(git push *)` trong `allow` bị gỡ khỏi
  đó và thêm vào `ask`. Quy tắc policy mà bạn đặt ở mảng **chặt hơn** mảng policy khai (`Bash(git push *)` hay
  `Bash(cat *)` trong `deny`) được hiểu là bạn đã siết nó: `sync` giữ nguyên chỗ đó, không gỡ và không thêm lại vào mảng
  của policy. Bản sao vẫn còn trong mảng của policy thì ở yên. Viết khác đi (ví dụ `Bash(ls -la *)`) để quy tắc nằm ngoài
  việc so khớp này. Quy tắc không còn trong policy được coi là của bạn và được giữ. Ngoại lệ duy nhất là quy tắc mà policy
  chỉ khai ở biến thể `allowEnvFiles` còn lại (các quy tắc `secrets` khi `allowEnvFiles` bật): nó bị gỡ dù nằm ở mảng nào.
- Lỗi, exit 1 và không ghi gì: `settings.json` không phải JSON hợp lệ hoặc không phải object, một trong `allow`/`deny`/
  `ask` không phải mảng, `aip-gate.json` hỏng, hoặc `.claude` hay file là symlink/junction (báo trước mọi việc khác, kể cả khi có `--dry-run` hoặc file đã khớp).
- `aip permissions status` chỉ đọc. Lệnh in nguồn policy, với từng mảng là số quy tắc policy đang có (`2/7`, kèm tên quy
  tắc còn thiếu, quy tắc policy mà `sync` sẽ gỡ khỏi mảng lỏng hơn và quy tắc bạn đã giữ ở mảng chặt hơn), và khi policy khai
  khoá native thì cả khoá file chưa có lẫn khoá khác giá trị. Lệnh exit 0 kể cả khi
  `settings.json` không có hoặc hỏng (exit 1 khi `aip-gate.json` hỏng), và không bao giờ ghi.
- Dùng sai (lệnh con lạ hoặc thiếu, đối số thừa, `-g`) thì exit 2; `--dry-run` chỉ hợp lệ với `aip permissions` và `aip sync`:
  `aip install --dry-run` và `aip --dry-run` đứng một mình cũng exit 2.
- Agent chạy `aip permissions sync` là đang xin ghi lại `settings.json`: `guard-bash` hỏi ở `guarded`, từ chối ở
  `confined` và `open`. `status`, `--help` và thiếu lệnh con thì qua. Như với `aip mode`, chỉ lệnh gọi trực tiếp (`aip`,
  `ai-engineering-platform`, `cli/index.mjs`) được nhận diện; script do agent tự viết vẫn lọt. Dấu `\` chen vào `mode`, tên mode, `permissions` hay `sync` (`s\ync`, `op\en`) được bỏ
  khi so các từ đó nên vẫn bị bắt; các kiểu escape khác của shell thì chưa được phủ (`\` rồi xuống dòng chen trong token và `\` trong tên binary, `a\ip`, vẫn lọt).

## Cổng commit của `core:git-workflow`

- Phạm vi: `guard-bash` từ chối `git commit`, `merge`, `revert` và `cherry-pick` (lệnh Bash hoặc PowerShell; có một từ `--abort`, `--quit` hoặc `--skip` sau lệnh con thì qua, `--continue` thì không) khi phiên hoặc subagent đang gọi chưa gọi skill `core:git-workflow`.
- Dấu: `mark-git-workflow.mjs` ghi dấu khi có lời gọi Skill hoặc lệnh `/git-workflow` mở rộng, vào `os.tmpdir()/aip-git-workflow/`, không nằm trong cây làm việc. Dấu tách theo phiên và theo subagent, nên subagent phải tự gọi skill.
- Compact và clear: khi `SessionStart` báo nguồn `compact` hoặc `clear`, `session-start.mjs` xoá mọi dấu của phiên, nên phải gọi lại `core:git-workflow`; `resume` và `fork` giữ dấu.
- Chế độ: với `open` (chỉ hiệu lực khi đủ ba điều kiện ở trên) cổng `core:git-workflow` này bị bỏ qua; `guarded` và `confined` đều áp dụng. Cổng cũng cho lệnh qua khi input của hook không có `session_id` hoặc khi lỗi nội bộ, kể cả khi không đọc được thư mục dấu. Đây là cổng tuân thủ quy trình, không phải ranh giới bảo mật: alias git, `$GIT commit` và `git pull` tạo merge commit không bị bắt.

## Giới hạn

Hook là cổng regex, không phải sandbox: symlink, `sed -i`, `find -delete`, chương trình tự ghi file không được phân loại
theo quyền. Windows native không có sandbox, nên "trong project" chỉ là cấu hình của hook. Muốn nhốt thật thì dùng WSL2,
VM hoặc container. Danh sách đầy đủ ở mục **Giới hạn / residual risk** của [README_VI.md](../README_VI.md#hooks).

Giới hạn riêng của `confined` và `open`:

- Việc nhận diện `aip mode` và ghi file cấu hình trong `guard-bash` là heuristic. Script do agent viết (`node x.mjs`)
  hoặc cách né bằng escape của shell vẫn lọt, nên agent trong phiên bypass vẫn có thể tự đổi mode. Hook không phải ranh
  giới chống agent bị chiếm quyền. Bộ nhận diện cũng không thấy các lệnh ghi file cấu hình sau, không lệnh nào là script do
  agent viết: `cp -r <nguồn>/.claude .`, `mv <nguồn>/.claude .claude`, `rsync … .claude/aip-gate.json`, `install … .claude/aip-gate.json`, `dd of=.claude/aip-gate.json`, `git restore --source=<rev> -- .claude/aip-gate.json`, `tar -C .claude …` và `ln -s … .claude/aip-gate.json`. Mở rộng `writeTargets` sẽ đổi hành vi của `guarded` nên làm ở request riêng. Tên rút gọn NTFS 8.3 (`.claude\AIP-GA~1.JSO`, `SETTIN~1.JSO`) lọt kiểm file cấu hình ở cả ba mode. Ở
  `open`, `hooks/hooks.json` và script guard trong cây plugin (`hooks/scripts/guard-*.mjs`) ghi được bằng công cụ file (chỉ
  `scope-lock.json` bị chặn).
- `writeScope` chỉ chặn công cụ file, không chặn Bash của subagent. Ở `open`, `guard-bash` không biết
  `hooks/scope-lock.json`, nên lệnh Bash ghi vào file này cho qua và có thể tắt `writeScope` ở phiên sau. Junction hoặc symlink tới thư mục `.claude` lọt vì
  đường dẫn không đi qua realpath.
- Ở `open`, lỗi nội bộ cho lệnh qua, kể cả `mcpDeny` của `guard-mcp` khi lỗi xảy ra sau bước kiểm mode.
- Hai finding của security review độc lập được cố ý bỏ lại: agent tự đặt `bypassPermissions` cho phiên của nó hoặc phiên
  con qua tool MCP của app [Unverified: chưa kiểm app có buộc duyệt không], và file `aip-gate.json` chưa theo dõi nhưng
  không do người dùng ghi (tarball không có git, `.gitignore` của repo lạ, script cài đặt) vẫn thoả điều kiện thứ ba.
- Claude Code còn có thể tự hỏi với một số lệnh xoá ở đường dẫn quan trọng dù hook không trả gì [Unverified: theo tài
  liệu Claude Code, chưa đo]; "không bao giờ hỏi" chỉ đúng với hook của aip.
