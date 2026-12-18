# Thiết kế: Cấu hình aip-gate theo tầng (global, scope thư mục, project)
- Ngày: 2026-12-18
- Trạng thái: approved — người dùng duyệt G1 ngày 2026-12-18, gồm cả 5 quyết định của agent sau review bảo mật
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Hook của `core` chỉ đọc `<git-root>/.claude/aip-gate.json`. Người làm việc trong một workspace nhiều repo (thư mục cha không phải repo git) không khai quyền được ở thư mục cha, nên lệnh Bash chạy từ thư mục cha và file nằm ngoài repo git đều bị hỏi hoặc chặn. Cách duy nhất hiện nay để bớt hỏi là tắt plugin, tức bỏ luôn mọi lớp bảo vệ. Chi tiết hiện trạng đo trên máy thật ở mục Bối cảnh của `requirement.md`.

Điểm khó là mô hình tin cậy. Với file project, git cho một tín hiệu: file đã commit có thể đến từ clone chưa được xem xét, nên khoá nới quyền bị bỏ qua. Thư mục ngoài git không có tín hiệu tương tự. Nếu hook tin file `.claude/aip-gate.json` ở thư mục cha thì một file zip giải nén vào `Downloads`, một ổ mạng dùng chung hay một script cài đặt đều có thể bật `allowEnvFiles` hoặc `mode: open`.

## Quyết định đã chốt

Người dùng chọn ở bước làm rõ (2026-12-18):

1. **Hướng A.** Tầng global và tầng thư mục gốc cùng khai trong một file global, thư mục gốc khai bằng khoá `scopes` theo đường dẫn tuyệt đối. Hook không đọc bất kỳ file cấu hình nào ở thư mục cha. Chi tiết và phương án bị loại ở [ADR-0011](../../decisions/0011-layered-aip-gate-global-scopes.md).
2. **Tầng global nhận mọi khoá trừ `mode`.** `mode: confined|open` chỉ khai được trong một scope hoặc file project.
3. **Bash/PowerShell tra `allowEnvFiles` theo thư mục của file bí mật trong lệnh**, như `guard-files`; không giải được đường dẫn thì rơi về cwd.
4. **TDD** cho resolver tầng và các guard khi tới bước code.

Các hướng đã xét:

| Hướng | Mô tả | Đánh đổi | Kết luận |
|---|---|---|---|
| A | File global `~/.claude/aip-gate.json`, khoá `scopes: { "<thư mục tuyệt đối>": { … } }` | Không thêm bề mặt tin cậy nào (chỉ thư mục cấu hình Claude của chính người dùng). Cấu hình không nằm cạnh workspace; đổi chỗ workspace thì sửa đường dẫn. Hook không phải đi ngược cây thư mục. | Chọn |
| B | File `.claude/aip-gate.json` ở thư mục gốc, chỉ tin khi thư mục đó có trong `trustedRoots` của file global | Cấu hình nằm cạnh workspace, nhưng vẫn phải sửa file global; hai nơi khai một quyền; hook đọc thêm file mỗi cấp thư mục; người ghi được thư mục gốc đổi được nội dung sau khi người dùng đã tin. | Loại |
| C | Tin mọi file `.claude/aip-gate.json` ở thư mục cha không thuộc git | Gọn nhất cho người dùng, nhưng ai ghi được thư mục cha cũng nới được quyền. | Loại (anti-goal) |

## Thiết kế

### 1. Vị trí file global và định dạng

- Đường dẫn: `<home>/.claude/aip-gate.json`, với `<home>` = `os.userInfo().homedir`. Không đọc `HOME`, `USERPROFILE` hay `CLAUDE_CONFIG_DIR` (quyết định của agent sau review bảo mật, finding 1): một repo lạ có thể đặt biến môi trường qua khoá `env` của `.claude/settings.json` đã commit [Unverified: chưa đo khoá `env` của settings project có tới tiến trình hook không], và nếu gốc tin cậy đi theo biến thì repo đó tự trỏ file global vào chính nó. Spike 2026-12-18 trên Windows, Node của máy này: `USERPROFILE='C:\evil' HOME='C:\evil' node -e "const os=require('os');console.log(os.homedir(), os.userInfo().homedir)"` in `C:\evil C:\Users\<user>`, tức `os.homedir()` theo biến còn `os.userInfo().homedir` đọc hồ sơ tài khoản. [Unverified] Chưa đo trên POSIX (theo tài liệu Node, `os.userInfo()` đọc `/etc/passwd`). Hệ quả: người dùng đặt `CLAUDE_CONFIG_DIR` vẫn phải để file global ở `<home>/.claude/`. Không dùng `~/.ai-engineering/` (sổ project của CLI) vì file cấu hình quyền nên nằm cạnh cấu hình Claude Code, và mẫu `GUARD_CONFIG` của `guard-files` đã khớp đoạn `.claude/aip-gate.json`.
- Định dạng: cùng bảng khoá `GATE_KEYS`, thêm một khoá:

```json
{
  "mcpDeny": ["plugin:data:hex"],
  "scopes": {
    "E:/Work/DAPS": { "allowEnvFiles": true },
    "E:/Work/deploy/FIS/envNew": { "allowEnvFiles": true }
  }
}
```

- `scopes`: đối tượng, khoá là đường dẫn thư mục tuyệt đối, giá trị là một đối tượng cùng bảng khoá. Khoá scope tương đối, bắt đầu bằng `~`, UNC, có `$`/backtick, hay giá trị không phải đối tượng thì bị bỏ qua. Trên win32 khoá phải bắt đầu bằng ổ đĩa (`E:/`); `/Work/DAPS` (thiếu ổ, `path.isAbsolute` vẫn coi là tuyệt đối) và dạng MSYS `/e/Work` bị bỏ qua thay vì đoán. Hai khoá trùng nhau sau chuẩn hoá thì cả hai bị bỏ qua. `scopes` lồng trong một scope bị bỏ qua. `scopes` trong file project bị bỏ qua (khoá chỉ có nghĩa ở file global).
- `mode` ở cấp cao nhất của file global bị bỏ qua (quyết định 2).
- Không có khoá nào để tắt tầng global; muốn tắt thì xoá hoặc đổi tên file.

### 2. Thứ tự tầng và tìm scope

Với một thư mục `d` (cwd của lệnh, hoặc thư mục file đích), resolver dựng danh sách tầng theo thứ tự ưu tiên tăng dần:

1. Cấp cao nhất của file global.
2. Mọi scope mà `d` bằng hoặc nằm dưới khoá của nó, từ nông tới sâu (độ sâu tính theo số đoạn đường dẫn).
3. File project như hiện nay (`locateGate`: gốc worktree, rồi gốc repo chính), chỉ khi `d` thuộc repo git.

So khớp scope theo đoạn: chuẩn hoá `\` thành `/`, bỏ `/` cuối, `path.resolve`, so không phân biệt hoa thường trên win32 (cùng hàm `norm` của `classifyPath`). `E:/DAPS` không khớp `E:/DAPS2`. Không realpath (giới hạn có sẵn của hook, xem Rủi ro).

Không có bước đi ngược cây thư mục trên đĩa: tìm scope là so chuỗi trên các khoá của file global, nên mỗi lần gọi hook chỉ tốn một lần đọc file global (ENOENT khi không có).

Thư mục ngoài git vẫn không có file project (hooks-gates/R4 giữ nguyên). Muốn cấp quyền cho `envNew` thì khai `envNew` trong `scopes`.

### 3. Ngữ nghĩa gộp từng khoá

| Khoá | Cách gộp | Lý do |
|---|---|---|
| `mode`, `allowEnvFiles`, `stopGate`, `bootstrapInject`, `handoffInject`, `ledgerInject`, `resumeWarn`, `bashChainWarn`, `handoffAuto`, `modelHint`, `handoffPath`, `handoffMaxAgeHours`, `statusStaleMinutes`, `handoffAutoTokens`, `agentModelGuard` | Tầng gần nhất có khoá thắng | Khoá vô hướng; project ghi đè được cả theo hướng nới lẫn hướng siết |
| `autonomy` | Gộp từng trường, mỗi trường lấy tầng gần nhất | Người dùng có thể đặt `mergeLocal` ở global và `planRunner` riêng cho project |
| `fullRoots`, `fullReadRoots`, `fullPaths` | Hợp của mọi tầng | Đã là mô hình hợp (scoped-path-permissions, D1); thêm một mục không bao giờ làm mất quyền |
| `mcpDeny` | Hợp của mọi tầng | Khoá siết; một tầng không gỡ được lệnh cấm của tầng khác |
| `mcpAllow` | Giao của các tầng có khai khoá | Danh sách cho phép, tin cậy `any`: nếu lấy tầng gần nhất thì file project đã commit thay được allowlist hẹp của global bằng danh sách rộng hơn (review bảo mật, finding 2) |
| `fullKeep`, `testCommands`, `exemptAgents`, `agentModelTypes` | Nguyên mảng của tầng gần nhất | Thường khai theo project |
| `scopes` | Chỉ đọc ở file global | |

Khoá sai kiểu ở một tầng bị bỏ qua ở tầng đó (rơi về tầng dưới), không làm mất cả tầng. `aip permissions status` liệt kê nó.

### 4. Mô hình tin cậy

Tin cậy xét theo từng tầng, trước khi gộp:

| Tầng | Khoá `untracked` (nới quyền) | Khoá `any` |
|---|---|---|
| Global và scope | Tin, trừ `mode` ở cấp cao nhất | Tin |
| Project | Như hiện nay: chỉ khi git không theo dõi file; bị theo dõi hoặc không xác định thì khoá đó bị bỏ và rơi về tầng dưới (áp cho mọi khoá `untracked`, kể cả từng trường của `autonomy`) | Tin |

Lý do tin file global: nó nằm trong thư mục cấu hình Claude Code của tài khoản người dùng, xác định bằng hồ sơ tài khoản chứ không bằng biến môi trường. Ai ghi được `<home>/.claude/` qua hệ điều hành thì đã sửa được `<home>/.claude/settings.json` (thêm hook, thêm rule `allow`, tắt plugin), tức đã có quyền lớn hơn mọi khoá của `aip-gate.json`. File global không thêm quyền mới cho kẻ tấn công đó. Agent trong phiên ghi vào đó thì đi qua cổng file cấu hình (T3).

Lý do không xét git cho file global: thư mục `~/.claude` có thể nằm trong repo dotfiles của chính người dùng; bỏ khoá khi file bị theo dõi sẽ làm người dùng đó mất tính năng mà không thêm an toàn (cùng lý do như trên).

Bảng mối đe doạ:

| # | Tình huống | Kết quả theo thiết kế |
|---|---|---|
| T1 | Repo lạ clone vào máy, có `.claude/aip-gate.json` đã commit | Khoá nới quyền của file đó bị bỏ như hiện nay. Nếu repo nằm trong một scope, nó nhận quyền của scope (giới hạn có chủ đích: người dùng đã khai cả cây là tin cậy). |
| T2 | File `.claude/aip-gate.json` xuất hiện ở thư mục cha ngoài git (zip, ổ chung, script cài đặt) | Hook không đọc file ở thư mục cha; không có hiệu lực. Đây là lý do chọn A. |
| T3 | Agent sửa file global bằng Write/Edit/Bash | Hook hỏi ở `guarded`, chặn ở `confined`/`open` (AC3.7). Script do agent tự viết (`node x.mjs`) vẫn lọt, giới hạn sẵn có của project (docs/aip-gate.md, Limits); với file global thì ảnh hưởng là mọi project. |
| T4 | Junction hoặc symlink trong scope trỏ ra ngoài | Đường dẫn qua link được xem là nằm trong scope (không realpath). Giới hạn sẵn có của hook, ghi trong docs. |
| T5 | File global hỏng | Không khoá nào của file global và scope có hiệu lực (theo hướng hỏi nhiều hơn); `guard-mcp` hỏi như khi file project hỏng; CLI exit 1. |
| T6 | Đường dẫn tên ngắn 8.3 (`DAPS~1`) | Không khớp scope, rơi về hỏi (hướng an toàn). |
| T7 | `mode: open` ở cấp cao nhất file global | Bị bỏ qua; `mode` chỉ nhận từ scope hoặc project và vẫn cần phiên `bypassPermissions`. |
| T8 | Scope quá rộng (`E:/`, `C:/Users/x`) | Người dùng tự khai; docs khuyên khai hẹp nhất có thể. Không chặn bằng code. |
| T9 | Repo lạ đặt `HOME`/`USERPROFILE`/`CLAUDE_CONFIG_DIR` qua khoá `env` của settings đã commit để trỏ file global vào repo | Không có tác dụng: đường dẫn file global lấy từ `os.userInfo().homedir` (AC1.1). |
| T10 | Agent đưa đường dẫn UNC (`//host/share/.env`, `\\?\UNC\…`, `FileSystem::\\host\…`) vào lệnh Bash/PowerShell để hook tra gate | Hook nhận ra UNC bằng so chuỗi trước mọi lời gọi hệ thống file hay git, coi là không được miễn và hỏi; không mở kết nối SMB trước hộp xác nhận (AC3.10). |
| T11 | Lệnh liệt kê `.env` ở rất nhiều thư mục để hook chạy quá giờ (mỗi thư mục tới 2 lần `rev-parse` và 2 lần `ls-files`, mỗi lần tối đa 3 giây) | Quá 4 thư mục bí mật khác nhau trong một lệnh thì hỏi, không tra; kết quả tra cache theo gốc repo trong một lần gọi hook (AC3.10). |
| T12 | `aip permissions sync`/`aip init --full` bỏ rule `deny Read(.env)` vì scope bật `allowEnvFiles` | Không xảy ra: hai lệnh này chỉ xét `allowEnvFiles` của file project chưa bị theo dõi, vì `settings.json` thường được commit cho cả nhóm và rule native là lớp chặn còn lại khi hook lỗi (AC4.5). |
| T13 | Wildcard hoặc tìm đệ quy từ thư mục cha (`cat */.env`, `grep -r --include=*.env .`, Grep `glob: ".env*"`) | Quyết theo `allowEnvFiles` ở cwd hoặc thư mục tìm, như hiện nay. Giới hạn chấp nhận: `allowEnvFiles: false` của repo con nằm dưới scope chỉ áp cho đường dẫn tường minh (AC3.11). |

Điều kiện hiệu lực của `confined`/`open` (hooks-gates/R6) đổi điều kiện 3 từ "file cấu hình không bị git theo dõi" thành "tầng cung cấp `mode` là tầng đáng tin": scope luôn đáng tin, project theo quy tắc git như cũ. Hai điều kiện còn lại giữ nguyên.

### 5. Hook áp gate hiệu lực

API mới ở `gate-file.mjs` (cả bản sao):

- `globalGateFile(homedir = os.userInfo().homedir)` → đường dẫn file global (tham số chỉ là seam test).
- `resolveLayered(dir, { git, tracked, globalFile })` → `{ config, sources, ignored, roots, inRepo, project, globalInvalid }`:
  - `config`: cấu hình đã gộp, chỉ chứa giá trị đã qua kiểm tin cậy.
  - `sources`: với mỗi khoá, danh sách tầng góp giá trị (`global`, `scope <dir>`, `project <file>`), để CLI và `session-start` hiển thị; khoá vô hướng chỉ có một nguồn là tầng gần nhất.
  - `ignored`: danh sách `{ key, layer, reason }`.
  - `roots`: gốc git như hiện nay; ngoài git là thư mục của scope sâu nhất có `mode`, hoặc rỗng.
  - `project`: kết quả `locateGate` (giữ cho chỗ cần `source`, `mainInvalid`).
  - `modeSet`: có tầng nào khai `mode` hoặc có file project (giữ quy tắc K14 của `guard-files`: thư mục không có cấu hình mode thì kế thừa mode của cwd).

Kiểm tin cậy chạy trong resolver, nên kết quả trả cho hook không còn `file` để `effectiveAs`/`trustedValue` hỏi git lần nữa. Kiểm rẻ vẫn đi trước: phiên không bypass và lệnh không nhắc file bí mật thì hook không gọi resolver, như hiện nay. Trong resolver, `gateTracked` chỉ chạy khi file project có khoá `untracked` (tối đa một lần mỗi file, có cache).

`gate-config.mjs`: `resolveGate`, `readGate`, `gateForGuard`, `envFilesAllowed` chuyển sang `resolveLayered`, giữ chữ ký để các hook không phải đổi chỗ gọi. `gateForGuard` báo `invalid` thêm khi file global hỏng.

Từng hook:

- `guard-bash`: mode và rào `confined` theo cwd như hiện nay, chỉ đổi nguồn gate. Root của rào: trong repo git là gốc git như hiện nay (scope không thêm root); ngoài git là thư mục của scope sâu nhất khai `mode`. Kiểm file bí mật (R35) đổi từ `allowEnv(cwd)` thành, theo thứ tự:
  1. Lấy các token nhắc file bí mật từ `walked()` (cùng nguồn với `secretOutsideRoots`). Bash qua `normalizeMsysPath`, PowerShell thì không.
  2. Có token là UNC (`//`, `\\`, `\\?\`, `FileSystem::`), kiểm bằng so chuỗi trước mọi lời gọi hệ thống file hay git → hỏi.
  3. Có token tường minh chứa biến, `~`, hoặc thư mục đoạn lệnh chưa giải được (`unres`) → hỏi.
  4. Token có wildcard, hoặc lệnh tìm đệ quy không nêu file cụ thể → tra ở cwd (T13).
  5. Còn lại là đường dẫn tường minh: quá 4 thư mục khác nhau → hỏi; không thì `allowEnvFiles` phải đúng ở thư mục của **mọi** đường dẫn (cache theo gốc repo).
  6. Không có token nào giải ra đường dẫn → tra ở cwd như hiện nay.
  Áp cho cả nhánh `guarded` (dòng 1976) lẫn nhánh `confined` (dòng 1980).
- `guard-files`: giữ cách tra theo cwd và thư mục file đích, lấy mức chặt hơn; `modeAt` trả `null` khi `modeSet` sai. Đường dẫn file global đã khớp `GUARD_CONFIG` (đoạn `.claude/aip-gate.json`). Reason hỏi/chặn khi ghi file global nêu đường dẫn đầy đủ và cụm `file global` (review bảo mật, finding 9).
- `guard-bash`: nhận diện file cấu hình (`guardConfigHit`) đã khớp mọi token `aip-gate.json`; reason cho file global như trên; thêm test cho đường dẫn global.
- `guard-mcp`, `guard-agent`, `gate-stop`, `handoff-auto`, `session-start`: đổi nguồn gate qua `gate-config.mjs`, không đổi logic. `session-start` in nguồn của `mode` (`nguồn scope <dir>` hoặc đường dẫn file).
- `autonomy.mjs` (plan-execution): đọc `autonomy` qua `resolveLayered`; `--set` vẫn ghi file project.

### 6. CLI

- `aip permissions status`: in thêm khối `Gate hiệu lực tại <root>` trước phần policy hiện có. Mỗi khoá có mặt một dòng `<khoá> = <JSON> [<nguồn>]`, nguồn của khoá gộp hợp nối bằng ` + `. Sau đó dòng `Khoá bị bỏ qua:` khi có (`<khoá> [<tầng>: <lý do>]`). Không có file global thì in `Không có file global (<đường dẫn>)`. File global hỏng: stderr nêu file, exit 1. `<root>` như hiện nay (`modeRoot`: gốc git của cwd, ngoài git là cwd).
- `aip permissions sync`, `aip init --full`: giữ nguyên, chỉ xét `allowEnvFiles` của file project chưa bị theo dõi (T12). `aip permissions status` in thêm một dòng nhắc khi `allowEnvFiles` hiệu lực là `true` từ scope/global mà `settings.json` vẫn có rule `secrets`, để người dùng tự quyết.
- `aip mode status`: dòng mode hiệu lực nêu nguồn; `aip mode <tên>` và `aip autonomy` vẫn chỉ ghi file project.
- Không thêm lệnh ghi file global; người dùng sửa tay theo mẫu trong docs.

### 7. Ví dụ cho máy trong báo cáo

```json
{
  "scopes": {
    "E:/Work/DAPS": { "allowEnvFiles": true },
    "E:/Work/deploy/FIS/envNew": { "allowEnvFiles": true }
  }
}
```

| Thao tác | Trước | Sau |
|---|---|---|
| Bash `cat be-admin-management/.env`, cwd = DAPS | hỏi | cho qua (AC3.1) |
| Read `DAPS/be-admin-management/.env` | cho qua (file project) | cho qua |
| Read `envNew/.env` | chặn | cho qua (AC3.2) |
| Read `.env` ở thư mục khác không khai | chặn | chặn (AC3.2) |
| Bash `cat id_rsa` trong DAPS | hỏi | hỏi (AC3.4) |

## Ảnh hưởng spec

- hooks-gates: đổi R4, đổi R6, đổi R20, thêm R34, thêm R35
- cli-wizard: đổi R4

R34 (thêm): tầng global và `scopes`, thứ tự tầng, bảng gộp, mô hình tin cậy theo tầng. R35 (thêm): `guard-bash` tra `allowEnvFiles` theo thư mục của từng file bí mật giải được trong lệnh; UNC, token chưa giải được và quá 4 thư mục thì hỏi; wildcard và tìm đệ quy tra ở cwd. R4 (đổi): ngoài repo git không có file project, nhưng tầng global và scope vẫn áp. R6 (đổi): điều kiện 3 thành "tầng cung cấp `mode` đáng tin". R20 (đổi): bảng khoá thêm `scopes`, câu "Ngoài repo git, hook không có cấu hình" sửa theo R34. cli-wizard/R4 (đổi): `aip mode status` nêu nguồn mode; thêm khối gate hiệu lực của `aip permissions status`.

## Ngoài phạm vi và anti-goal

- Ngoài phạm vi: lệnh ghi file global (`aip mode -g`, `aip gate scope add|remove`); file cấu hình ở thư mục cha (hướng B, C); rule native trong `~/.claude/settings.json` (một rule `deny` `Read(.env)` ở đó vẫn chặn dù hook cho qua); realpath cho so khớp đường dẫn; tra `mode` theo thư mục đích cho Bash; adapter Cursor/Codex/Antigravity; cho file project đã commit giữ được giá trị siết của khoá `untracked` (vd `allowEnvFiles: false` khi scope bật).
- Anti-goal: hook đọc file cấu hình ở thư mục cha; tầng global bật `confined`/`open`; file project đã commit nới được quyền.

## Ràng buộc

- Zero dependency; `gate-file.mjs` chỉ import `node:`; bản sao ở `plan-execution/scripts` giống hệt byte.
- Không có file global: hành vi và số lời gọi git không đổi (AC1.5).
- Lỗi đọc hoặc gộp tầng không nới quyền; mọi `catch` mới rơi về hướng hỏi.
- Đổi `core/` thì bump `core/.manifest.json`, chạy `node cli/lib/versions.mjs --lock`; `npm test` xanh.
- Test không đọc home thật: thư mục hồ sơ truyền qua seam (`globalFile`/`homedir`) trỏ vào thư mục tạm; CLI nhận seam qua tham số của `runPermissions`/`runMode` hoặc một biến môi trường chỉ dành cho test mà hook không đọc [quyết định của builder, xem Để builder quyết].

## Kiểm thử

| AC | Tầng test |
|---|---|
| AC1.1–AC1.3, AC2.1–AC2.3 | Unit trên `resolveLayered` với thư mục tạm và `git` thật cho ca repo con (thêm vào `test/contract/98-gate-file.contract.mjs` hoặc file contract mới) |
| AC1.4, AC3.1–AC3.6 | Contract gọi `decide()` của `guard-bash` và `guard-files` với cấu hình tạm (test tham số) |
| AC3.7 | Contract `guard-files`/`guard-bash` cho đường dẫn file global |
| AC3.8, AC3.9 | Contract `gate-stop`, `guard-mcp`, `guard-agent`, `session-start` (một test tham số cho AC3.8) |
| AC3.10, AC3.11 | Contract `guard-bash` (test tham số), seam đếm lời gọi `existsSync`/`git` cho ca UNC |
| AC4.1–AC4.5 | Test CLI gọi `runPermissions`/`runMode` với seam thư mục hồ sơ tạm, so stdout |
| AC1.5 | `npm test` toàn bộ |
| AC5.1, AC5.2 | `check-request.mjs` + đọc tài liệu |

## Để builder quyết

- Tên file test mới và cách chia test giữa `98-gate-file` và file mới.
- Hình dạng nội bộ của `sources`/`ignored` miễn CLI in đúng AC4.1–AC4.3.
- Có giữ `locateGate` như hàm công khai hay chỉ dùng bên trong `resolveLayered` (CLI `cliGate` vẫn cần `source`/`mainInvalid`).
- Chi tiết lấy đường dẫn bí mật từ `walked()` cho R35, miễn AC3.3, AC3.10, AC3.11 đạt.
- Cách đưa seam thư mục hồ sơ vào CLI cho test (tham số hàm hay biến môi trường chỉ CLI đọc); hook không được đọc biến đó.

## Rủi ro và câu hỏi mở

- [Inference] Có `scopes` thì repo lạ clone vào dưới một scope nhận quyền của scope (T1). Khuyên khai scope hẹp; không chặn bằng code.
- Agent trong phiên bypass có thể sửa file global bằng script tự viết (T3); ảnh hưởng là mọi project thay vì một. Đây là giới hạn đã ghi của hook (hook không phải ranh giới chống agent bị chiếm quyền).
- Không realpath (T4): junction trong scope trỏ ra ngoài nhận quyền của scope.
- Người dùng đặt `CLAUDE_CONFIG_DIR` vẫn phải để file global ở `<home>/.claude/aip-gate.json` (đánh đổi của T9); docs nói rõ.
- [Unverified] `os.userInfo().homedir` trên POSIX đọc `/etc/passwd` theo tài liệu Node; chưa đo. Chạy trong container không có mục passwd thì `os.userInfo()` có thể ném lỗi: resolver bắt lỗi và coi như không có file global (hướng hỏi nhiều hơn).
- Review bảo mật (2026-12-18, subagent opus) đã xử lý vào design: finding 1 (gốc tin cậy theo biến môi trường → `os.userInfo().homedir`, T9), 2 (`mcpAllow` → giao), 3 (token không giải được → hỏi; wildcard/tìm đệ quy → giới hạn T13), 4 (UNC → so chuỗi trước, T10), 5 (quá giờ → trần 4 thư mục, T11), 6 (sync/init không bỏ rule `.env` theo scope, T12), 8 (chuẩn hoá khoá scope), 9 (reason nêu file global). Finding 7 (8.3 `CLAUDE~1`, junction tới `.claude` lọt cổng file cấu hình) giữ là giới hạn sẵn có của hook, ghi trong docs với lưu ý ảnh hưởng rộng hơn ở file global.
- Rule native `deny` trong `~/.claude/settings.json` hay `settings.json` của project vẫn chặn `Read(.env)` dù hook cho qua; `aip permissions status` hiện chỉ xét `settings.json` của project.
- File project đã commit không siết được khoá `untracked` khi scope nới (AC2.2): một repo muốn tự bảo vệ `.env` của nó không làm được bằng file đã commit. Hành vi này đã có trước request (mặc định `false` mới là lớp bảo vệ); ghi lại như follow-up nếu cần.
