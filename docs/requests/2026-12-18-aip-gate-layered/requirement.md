# Requirement: Cấu hình aip-gate theo tầng (global, scope thư mục, project)

## Yêu cầu gốc

Hệ thống PHẢI cho người dùng khai cấu hình quyền của hook aip một lần ở tầng trên rồi để project riêng ghi đè: tầng global, tầng thư mục gốc (áp cho mọi thư mục con, kể cả thư mục không thuộc repo git nào) và tầng project (`<git-root>/.claude/aip-gate.json` như hiện nay). Thư mục không được người dùng khai vẫn bị hỏi hoặc chặn như hiện nay. Người dùng không phải tắt plugin `core`.

## Bối cảnh

- Báo cáo từ một máy thật (Windows). Workspace `DAPS` là thư mục cha, không phải repo git, chứa nhiều repo con như `DAPS\be-admin-management`; mỗi repo con có `aip-gate.json` riêng. Thư mục `deploy\FIS\envNew` nằm ngoài DAPS và không thuộc repo git nào.
  - Read/Grep file `.env` trong repo con: được phép, vì `guard-files` tra gate theo thư mục file đích ([Verified: đọc mã `core/hooks/scripts/guard-files.mjs:192-197`]).
  - Bash/PowerShell với cwd = DAPS root: vẫn bị hỏi, vì `guard-bash` chỉ tra `allowEnvFiles` theo cwd ([Verified: đọc mã `core/hooks/scripts/guard-bash.mjs:1976,1980`]).
  - File trong `envNew`: bị chặn hoặc hỏi, vì `resolveGate` trả `null` khi thư mục không thuộc repo git ([Verified: đọc mã `core/hooks/scripts/gate-config.mjs:9-13`], hooks-gates/R4, R20).
  - Không có cách đặt `allowEnvFiles` ở thư mục cha ngoài git.
- Quy tắc tin cậy hiện có: khoá `untracked` (nới quyền) chỉ có hiệu lực khi git không theo dõi file, để repo lạ không tự nới quyền ([Verified: đọc mã `core/hooks/scripts/gate-file.mjs:8-42,124-129`]). Thư mục ngoài git không có tín hiệu tương tự: ai ghi được vào thư mục cha cũng ghi được file cấu hình.
- Người dùng chốt ở bước làm rõ (2026-12-18): hướng A (mọi tầng trên khai trong file global, khoá `scopes` theo đường dẫn tuyệt đối; hook không đọc file ở thư mục cha); tầng global nhận mọi khoá trừ `mode`; Bash/PowerShell tra `allowEnvFiles` theo thư mục file đích trong lệnh; TDD cho resolver và guard.

## Ràng buộc

- Zero dependency, chỉ Node built-in; không build step.
- Mọi nơi đọc gate đi qua `gate-file.mjs`; bản sao `core/skills/plan-execution/scripts/gate-file.mjs` giữ giống hệt byte (`test/contract/98-gate-file.contract.mjs`).
- Không có file global thì mọi hành vi hook và CLI giữ nguyên; các test hiện có không phải sửa kỳ vọng, chỉ được thêm seam đường dẫn file global.
- Lỗi khi đọc hoặc gộp tầng không bao giờ nới quyền: hook rơi về hành vi như khi không có tầng đó, theo hướng hỏi nhiều hơn.
- Không đổi H6 (rào root của `confined`), không đổi quy tắc tin cậy của file project (hooks-gates/R6, R20).
- Ngôn ngữ cho người đọc là tiếng Việt có dấu; identifier, tên khoá JSON, tên lệnh bằng tiếng Anh.
- Đổi nội dung được chiếu (`core/`) thì bump `core/.manifest.json` và chạy `node cli/lib/versions.mjs --lock`; `npm test` xanh.

## Phạm vi

- Trong phạm vi: resolver tầng trong `gate-file.mjs` (và bản sao); `gate-config.mjs`; các hook đọc gate (`guard-bash`, `guard-files`, `guard-mcp`, `guard-agent`, `gate-stop`, `session-start`, `handoff-auto`); `autonomy.mjs` chỉ đọc; CLI `aip permissions status|sync`, `aip mode status`, `aip init --full` (đọc `allowEnvFiles` hiệu lực); tài liệu `docs/aip-gate.md`, `docs/aip-gate_VI.md`; spec `hooks-gates`, `cli-wizard`; ADR-0011.
- Ngoài phạm vi: lệnh CLI ghi file global (`aip mode -g`, `aip gate scope add`); tầng file đặt ở thư mục cha (hướng B, C); rule native của Claude Code trong `~/.claude/settings.json`; realpath cho đường dẫn; adapter Cursor/Codex/Antigravity.
- Anti-goal: hook đọc bất kỳ `.claude/aip-gate.json` nào ở thư mục cha ngoài repo; một dòng ở tầng global bật `confined`/`open` cho mọi project; file project đã commit lấy lại được quyền nới.

## Actors

- Người dùng: tự sửa file global (`<home>/.claude/aip-gate.json`), chạy `aip permissions status`, `aip mode status`.
- Agent trong phiên Claude Code: bị hook ràng buộc; không được tự sửa file global (hook hỏi hoặc chặn như file cấu hình project).

## Điểm chạm data / contract

- File mới `<home>/.claude/aip-gate.json`, trong đó `<home>` là `os.userInfo().homedir` (thư mục hồ sơ của tài khoản hệ điều hành, không đọc từ biến môi trường), định dạng ở `design.md` mục Thiết kế.
- `GATE_KEYS` thêm khoá `scopes` (chỉ có nghĩa ở file global).
- Spec: `docs/specs/hooks-gates/spec.md` (R4, R6, R20, thêm R34, R35), `docs/specs/cli-wizard/spec.md` (R4).
- Quyết định: [ADR-0011](../../decisions/0011-layered-aip-gate-global-scopes.md).

## Tiêu chí chấp nhận

Quy ước cho mọi AC: `<G>` là file global (test truyền qua seam, không đọc home thật); `<D>` là thư mục tạm không thuộc repo git, đóng vai DAPS; `<D>/be` là repo git con (`git init`); `<X>` là thư mục tạm khác không thuộc repo git và không có trong `scopes`. Kết quả hook ghi theo `decide()`: `null` = cho qua, `ask`, `deny`.

### R1 — File global và khoá `scopes`

- [ ] **AC1.1** — Given seam thư mục hồ sơ `<home>` có `.claude/aip-gate.json` = `{"allowEnvFiles": true}` When resolver chạy cho `<X>` Then `allowEnvFiles` hiệu lực là `true`, nguồn `global`; Given thêm biến môi trường `HOME`, `USERPROFILE` và `CLAUDE_CONFIG_DIR` cùng trỏ tới `<E>` có `.claude/aip-gate.json` và `aip-gate.json` = `{"mode": "open", "allowEnvFiles": true, "scopes": {"<X>": {"mode": "open"}}}`, còn `<home>` không có file global When resolver chạy cho `<X>` Then không khoá nào có hiệu lực (file của `<E>` không được đọc) và đường dẫn file global mà resolver dùng vẫn nằm dưới `os.userInfo().homedir`.
- [ ] **AC1.2** — Given `<G>` = `{"mode": "open"}` và phiên `bypassPermissions` When hook xác định mode ở `<X>` Then mode hiệu lực là `guarded`; Given `<G>` = `{"scopes": {"<D>": {"mode": "confined"}}}` cùng phiên đó Then mode hiệu lực ở `<D>` là `confined`.
- [ ] **AC1.3** — Given `<G>` có các khoá scope sai: đường dẫn tương đối `"DAPS"`, bắt đầu bằng `~`, đường dẫn UNC `\\host\share`, giá trị không phải đối tượng, một scope lồng `scopes` bên trong, và trên win32 thêm `"/Work/DAPS"` (thiếu ổ đĩa), `"/e/Work/DAPS"` (dạng MSYS) cùng hai khoá `"E:/Work/D"` và `"e:\\work\\d\\"` trùng nhau sau chuẩn hoá When resolver chạy cho thư mục khớp chữ với các khoá đó Then không khoá nào trong các scope sai hoặc trùng có hiệu lực, và mỗi mục xuất hiện trong danh sách "bị bỏ qua" mà `aip permissions status` in ra (một test tham số, 5 ca chung và 3 ca chỉ win32).
- [ ] **AC1.4** — Given `<G>` hỏng (JSON sai hoặc không phải đối tượng) và `scopes` của nó lẽ ra bật `allowEnvFiles` cho `<D>` When Bash `cat be/.env` với cwd `<D>` (phiên thường) Then `ask`; When gọi tool MCP bất kỳ Then `guard-mcp` hỏi như khi file project hỏng; When `aip permissions status` hoặc `aip mode status` chạy Then stderr nêu đường dẫn `<G>`, exit 1; When `aip permissions sync` chạy Then exit 1 và không ghi file nào.
- [ ] **AC1.5** — Given `<G>` không tồn tại When chạy toàn bộ `npm test` Then xanh mà không sửa kỳ vọng của test hiện có; và ở các test đang đếm lời gọi git (`test/contract/98-gate-file.contract.mjs`, các test đếm seam `tracked`), số lời gọi không tăng.

### R2 — Gộp tầng

- [ ] **AC2.1** — Given bốn tầng theo thứ tự ưu tiên tăng dần: global, scope `<D>`, scope `<D>/be` (sâu hơn), file project `<D>/be/.claude/aip-gate.json` không bị theo dõi, mỗi tầng đặt cùng một bộ khoá với giá trị khác nhau When resolver chạy cho `<D>/be/src` Then một test tham số khớp bảng: khoá vô hướng (`allowEnvFiles`, `stopGate`, `mode`, `handoffPath`, `handoffMaxAgeHours`…) lấy tầng gần nhất có khoá; `autonomy` gộp từng trường, trường lấy tầng gần nhất; `fullRoots`, `fullReadRoots`, `fullPaths`, `mcpDeny` là hợp của mọi tầng; `mcpAllow` là giao của các tầng có khai khoá (tầng trên chỉ thu hẹp được); `fullKeep`, `testCommands`, `exemptAgents`, `agentModelTypes` lấy nguyên mảng của tầng gần nhất.
- [ ] **AC2.2** — Given scope `<D>` = `{"allowEnvFiles": true}` và file project của `<D>/be` có `{"allowEnvFiles": false}` When file project bị git theo dõi Then `allowEnvFiles` hiệu lực ở `<D>/be` là `true` (khoá của file bị theo dõi bị bỏ, rơi về tầng dưới); When file project không bị theo dõi Then `false`; When git không xác định được trạng thái Then `true`. Cùng quy tắc rơi về tầng dưới áp cho mọi khoá `untracked` khác, gồm từng trường của `autonomy` (một test tham số theo các khoá `untracked` của `GATE_KEYS`).
- [ ] **AC2.3** — Given scope `"<D>"` When resolver chạy cho `<D>`, `<D>/be/x`, `<D>2` (tên cùng tiền tố chữ) và, trên win32, `<D>` viết hoa khác và dùng `\` Then khớp, khớp, không khớp, khớp; Given hai scope `<D>` và `<D>/be` cùng đặt `allowEnvFiles` Then giá trị ở `<D>/be/x` là của `<D>/be`.

### R3 — Hook áp gate hiệu lực

- [ ] **AC3.1** — Given `<G>` = `{"scopes": {"<D>": {"allowEnvFiles": true}}}`, `<D>/be` không có file project, phiên thường When Bash `cat be/.env` với cwd `<D>`, PowerShell `Get-Content be\.env` với cwd `<D>`, Read `<D>/be/.env`, Grep có `glob: ".env*"` và `path: "<D>"` Then cả bốn trả `null`.
- [ ] **AC3.2** — Given `<G>` như AC3.1 When Bash `cat .env` với cwd `<X>`, Read `<X>/.env` Then cả hai trả `ask` cho Bash và `deny` cho Read như hiện nay; Given thêm `"<X>": {"allowEnvFiles": true}` vào `scopes` Then cả hai trả `null`.
- [ ] **AC3.3** — Given không có `<G>`, `<D>/be` có file project không bị theo dõi `{"allowEnvFiles": true}`, `<D>/other` là repo git không có file project When Bash với cwd `<D>`: `cat be/.env`, `cat other/.env`, `cat be/.env other/.env` Then `null`, `ask`, `ask`; Given `<G>` như AC3.1 và file project của `<D>/be` không bị theo dõi đặt `{"allowEnvFiles": false}` When `cat be/.env` với cwd `<D>` Then `ask`.
- [ ] **AC3.10** — Given `<G>` như AC3.1, phiên thường, cwd `<D>` When Bash `cat be/.env $X/.env`, `cat //host/share/.env`, PowerShell `Get-Content \\host\share\.env`, `Get-Content FileSystem::\\host\share\.env`, và một lệnh `cat` liệt kê `.env` trong 5 thư mục con khác nhau đều có repo git Then cả năm trả `ask`; với ba ca UNC, hook không gọi `existsSync`, `statSync` hay `git` trên đường dẫn UNC (kiểm bằng seam đếm lời gọi); Given cùng cấu hình When `cat be/.env` Then `null` (ca đối chứng). Số ca trả `ask`: một ca biến chưa giải, ba ca UNC, một ca vượt trần 4 thư mục, `calc: 1 + 3 + 1 = 5`.
- [ ] **AC3.11** — Given `<G>` như AC3.1 và cwd `<D>` When Bash `cat */.env` hoặc `grep -r KEY --include=*.env .`, và Grep `glob: ".env*"`, `path: "<D>"` Then quyết định theo `allowEnvFiles` ở cwd (hoặc thư mục tìm của Grep), tức `null`; tài liệu ghi rõ giới hạn: với wildcard và tìm đệ quy, `allowEnvFiles: false` của repo con nằm dưới scope không được áp.
- [ ] **AC3.4** — Given `<G>` như AC3.1 When Bash `cat be/id_rsa`, `cat be/credentials.json` với cwd `<D>`, và Read `<D>/be/id_rsa` Then `ask`, `ask`, `deny` như hiện nay (`allowEnvFiles` chỉ miễn file env).
- [ ] **AC3.5** — Given `<G>` = `{"scopes": {"<D>": {"mode": "confined"}}}` và phiên `bypassPermissions`, cwd `<D>` cho cả bốn thao tác When Bash `touch <D>/x`, Bash `touch <X>/x`, Write `<D>/y`, Write `<X>/y` Then `null`, `deny`, `null`, `deny`; Given cùng cấu hình nhưng phiên thường Then bốn thao tác đó không bị `deny` bởi rào `confined`; Given cùng cấu hình, phiên `bypassPermissions`, cwd `<D>/be` (repo git) When Bash `touch <D>/other/x` Then `deny` (root của rào là gốc git `<D>/be`, không phải thư mục scope).
- [ ] **AC3.6** — Given `<G>` = `{"allowEnvFiles": true}` (không có `mode`, không có `scopes`) và một project `confined` hiệu lực When Read một file dưới `<thư mục cấu hình Claude>/plugins/` và Write một file ngoài root với cwd là project đó Then kết quả giống hệt khi không có `<G>` (tầng global không làm thư mục khác thành "có cấu hình mode"; giữ quy tắc K14 ở `core/hooks/scripts/guard-files.mjs:116-118,163-177`).
- [ ] **AC3.7** — Given phiên ở `guarded`, `confined`, `open` lần lượt When Write/Edit vào `<G>` và Bash `echo {} > <G>` Then `guarded` trả `ask`, `confined` và `open` trả `deny`; reason của các quyết định đó nêu đường dẫn đầy đủ của `<G>` và cụm `file global`.
- [ ] **AC3.8** — Given `<G>` đặt lần lượt `{"scopes": {"<D>": {"stopGate": false}}}`, `{"mcpDeny": ["srv"]}`, `{"agentModelGuard": "off"}` When `gate-stop` chạy ở cwd `<D>/be` sau khi sửa code không chạy test, `guard-mcp` nhận tool `mcp__srv__x` ở `<X>`, `guard-agent` nhận lời gọi `Agent` thiếu `model` ở `<X>` Then lần lượt: không chặn, `deny`, không chặn (một test tham số).
- [ ] **AC3.9** — Given `<G>` = `{"scopes": {"<D>": {"mode": "confined"}}}` When `session-start` chạy với cwd `<D>` Then dòng nhắc bắt đầu bằng `aip: mode hiệu lực = confined (nguồn scope <D>)`; Given mode lấy từ file project Then nguồn là đường dẫn file như hiện nay; Given scope `<D>` và scope `<D>/be` cùng khai `mode` Then nguồn in là tầng gần nhất (`scope <D>/be`).

### R4 — CLI hiển thị gate hiệu lực

- [ ] **AC4.1** — Given `<G>` = `{"mcpDeny": ["a"], "scopes": {"<D>": {"allowEnvFiles": true, "fullRoots": ["<R1>"]}}}` và file project không bị theo dõi của `<D>/be` = `{"mode": "confined", "fullRoots": ["<R2>"], "mcpDeny": ["b"]}` When `aip permissions status` chạy với cwd `<D>/be` Then exit 0 và stdout có khối `Gate hiệu lực tại <D>/be` gồm đúng các dòng `allowEnvFiles = true [scope <D>]`, `mode = "confined" [project <file>]`, `fullRoots = ["<R1>","<R2>"] [scope <D> + project]`, `mcpDeny = ["a","b"] [global + project]`, theo sau là phần policy `settings.json` như hiện nay.
- [ ] **AC4.2** — Given cấu hình AC4.1 When `aip permissions status` chạy với cwd `<D>` (ngoài git) Then khối gate có `allowEnvFiles = true [scope <D>]`, không có dòng nguồn `project`; Given không có `<G>` Then khối gate in dòng `Không có file global (<đường dẫn>)` và phần còn lại của stdout giống hệt đầu ra hiện nay.
- [ ] **AC4.3** — Given `<G>` = `{"mode": "open", "scopes": {"<D>": {"stopGate": "x"}}}` và file project bị theo dõi có `allowEnvFiles: true` When `aip permissions status` chạy ở `<D>/be` Then stdout có dòng `Khoá bị bỏ qua:` nêu `mode [global: tầng global không nhận mode]`, `allowEnvFiles [project: đang được git theo dõi]`, `stopGate [scope <D>: sai kiểu, cần boolean]`.
- [ ] **AC4.4** — Given cấu hình AC3.5 When `aip mode status` chạy với cwd `<D>` Then dòng mode hiệu lực nêu `confined` và `nguồn scope <D>`.
- [ ] **AC4.5** — Given `<G>` = `{"scopes": {"<D>": {"allowEnvFiles": true}}}` và `<D>/be` không có `.claude/settings.json` cũng không có file project When `aip permissions sync` chạy ở `<D>/be` và `aip init --full` chạy ở `<D>/be2` Then cả hai `settings.json` sinh ra vẫn có 4 rule nhóm `secrets` (`sync`/`init` chỉ xét `allowEnvFiles` của file project chưa bị theo dõi, vì `settings.json` thường được commit cho cả nhóm); When `aip permissions status` chạy ở `<D>/be` Then có một dòng nhắc rằng `allowEnvFiles` hiệu lực là `true` từ `scope <D>` nhưng `settings.json` vẫn giữ rule `secrets`. `calc: 1 + 1 + 1 + 1 = 4`

### R5 — Tài liệu và spec

- [ ] **AC5.1** — Given `docs/aip-gate.md` và `docs/aip-gate_VI.md` sau sửa When đọc Then mỗi file có mục về file global và `scopes` gồm: vị trí file (và lý do không theo `HOME`, `USERPROFILE`, `CLAUDE_CONFIG_DIR`), mẫu JSON cho ví dụ DAPS và `envNew`, bảng gộp từng khoá khớp AC2.1, mô hình tin cậy và mục giới hạn khớp `design.md`; câu "There is no global copy and no inheritance from parent directories" không còn.
- [ ] **AC5.2** — Given bước gộp When cập nhật spec sống Then `docs/specs/hooks-gates/spec.md` đổi R4, R6, R20 và thêm R34, R35, `docs/specs/cli-wizard/spec.md` đổi R4, mỗi mục có hàng Lịch sử trỏ tới request này; `check-request.mjs docs/requests/2026-12-18-aip-gate-layered/ --base master` không báo W10–W14.
