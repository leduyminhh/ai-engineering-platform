# Requirement: Mở Claude ở terminal mới sau G1/G2, cùng permission mode của phiên cha

**Kiểm thử:** TDD

## Yêu cầu gốc

Nguyên văn từ session chính (người dùng, 2026-12-21):

> Chỉnh sửa gate plan, spec sau khi duyệt. Cho phép chọn 2 option. Một là thực thi tại session hiện tại. 2 là mở terminal mới chạy claude.
>
> Phiên cha đang permission nào thì apply phiên terminal như thế. Ví dụ đang bypassPermission thì khi chạy claude phải thêm --dangerously-skip-permissions
>
> Hiện tại tôi chưa thấy option select

Phần chốt thêm trong session chính (thẻ hỏi 2026-12-21): G1 cỡ dự án cũng có lựa chọn mở Claude (tab mới chạy bước viết plan); map đủ permission mode và thêm hook kiểm; kiểm thử TDD; cỡ thay đổi nhỏ.

## Bối cảnh

Request [2026-12-18-execute-in-cli](../2026-12-18-execute-in-cli/requirement.md) đã thêm lựa chọn `Duyệt, mở Claude bên cạnh` vào hàng G1 (cỡ nhỏ) và G2 của bảng cổng trong `core/skills/plan-execution/references/ask-user.md`, kèm mục `## Mở Claude bên cạnh`.

Vì sao người dùng không thấy lựa chọn (đọc code 2026-12-21):

1. `workflow-feature` ghi cứng danh sách lựa chọn khác ở hai chỗ agent đọc ngay tại cổng: `workflows/feature/references/documents.md` (Ràng buộc, "lựa chọn Duyệt / Sửa / Dừng") và `workflows/feature/references/plan-step.md` (Ràng buộc, "lựa chọn Duyệt / Sửa / Dừng"). Hai câu này mâu thuẫn với hàng G1/G2 và không trỏ tới chúng, nên agent hiện thẻ 3 lựa chọn. [Inference] đây là đường chính dẫn tới triệu chứng, vì `workflow-feature` là route mặc định của feature.
2. G1 cỡ dự án (có `design.md`) không có lựa chọn mở Claude ở cả thẻ độc lập lẫn thẻ workflow.
3. Lệnh `claude` không mang permission mode của phiên cha: phiên cha chạy `bypassPermissions` thì tab mới vẫn hỏi quyền từng lệnh.

Hook `core/hooks/scripts/guard-mcp.mjs` đã nhận mọi tool `mcp__.*` kèm `permission_mode` của phiên và đã có tiền lệ chặn `start_session` thiếu `model`. Công cụ terminal của app Claude desktop là `mcp__terminal__run_in_terminal` với tham số `command`, `cwd`, `title` (schema nạp qua `ToolSearch` trong phiên này; [Unverified] app có thể đổi tên).

## Mục tiêu và tiêu chí thành công

Mục tiêu: duyệt spec hoặc plan xong, người dùng luôn thấy hai hướng: chạy bước kế ở phiên này, hoặc mở `claude` ở tab terminal mới với đúng permission mode của phiên này.

Tiêu chí thành công: AC1.1–AC4.3 đạt; `npm test` (chạy trong worktree) không thêm ca đỏ so với baseline.

## Phạm vi và ngoài phạm vi

Trong phạm vi:

1. Hàng G1 của `ask-user.md`: thêm `Duyệt, mở Claude bên cạnh` cho cỡ dự án (độc lập và workflow).
2. Mục `## Mở Claude bên cạnh`: cờ permission theo mode phiên cha; lệnh mẫu cho G1 cỡ dự án; mở rộng phạm vi áp dụng sang G1 cỡ dự án.
3. `workflow-feature`: `documents.md` và `plan-step.md` trỏ hàng G1/G2 của `ask-user.md` thay cho danh sách ghi cứng.
4. `guard-mcp.mjs`: từ chối `run_in_terminal` chạy `claude` khi cờ permission lệch `permission_mode` của phiên.
5. Pin 64, contract 91; spec sống `workflows/R40`; bump `core` và `workflows`, `--lock`.

Ngoài phạm vi:

- Lệnh `claude` gõ qua Bash/PowerShell (không qua công cụ terminal): hook không kiểm; đường dự phòng in lệnh cho người dùng tự chạy.
- Truyền `--model` hay `-p` (giữ quyết định của request 2026-12-18).
- Thẻ duyệt brief, G3, thẻ Cách thực thi.
- Ghi nhớ lựa chọn mở Claude vào `.claude/aip-gate.json`.

## Functional requirements (mức feature)

- **R1** — Mọi thẻ G1 và G2 (độc lập và workflow, mọi cỡ việc) có lựa chọn `Duyệt, mở Claude bên cạnh` đứng thứ hai, ngay sau lựa chọn chạy ở phiên này.
- **R2** — Lệnh mở Claude mang cờ permission tương ứng mode của phiên cha.
- **R3** — Hook từ chối lệnh `claude` qua công cụ terminal khi cờ permission lệch mode của phiên, lý do nêu cờ đúng.
- **R4** — `workflow-feature` không còn danh sách lựa chọn riêng ở G1/G2.

## Ràng buộc

- Nguồn duy nhất của thẻ: hàng G1/G2 của `ask-user.md`; mọi chỗ khác chỉ trỏ tới hàng.
- Công cụ hỏi nhận tối đa 4 lựa chọn mỗi câu.
- Lệnh là một dòng ASCII in được; cờ permission chỉ gồm `[A-Za-z-]` và khoảng trắng nên vẫn qua công cụ terminal.
- Hook không đọc cấu hình khi không phải lệnh `claude` qua công cụ terminal (đường nóng không tốn lời gọi git).
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF; code, identifier, comment theo quy tắc Comments của baseline.

## Quyết định của agent

- **Q1** — Bảng cờ theo `permission_mode` của phiên cha: `bypassPermissions` → `--dangerously-skip-permissions` (theo yêu cầu người dùng); `acceptEdits`, `plan`, `auto`, `dontAsk` → `--permission-mode <mode>`; `default` → không cờ. [Unverified] tên mode `auto`, `dontAsk` theo tài liệu Claude Code, chưa kiểm trên bản `claude` của người dùng.
- **Q2** — Agent biết mode của mình qua thông báo của harness trong ngữ cảnh (vd câu "bypass permissions mode is active"). Không chắc thì bỏ cờ; hook bắt chỗ lệch khi đi qua công cụ terminal. [Inference] dựa trên quan sát ngữ cảnh phiên này, không phải hợp đồng của harness.
- **Q3** — Hook so mode suy ra từ lệnh với `permission_mode`: `--dangerously-skip-permissions` và `--permission-mode bypassPermissions` cùng nghĩa là bypass; có cả hai cờ mà khác nghĩa thì từ chối. Không có `permission_mode` hoặc mode ngoài bảng Q1 thì hook không quyết định (không biết đúng sai).
- **Q4** — Hook nhận tool có tên kết thúc bằng `__run_in_terminal` ở mọi server, vì app có thể đặt tên server khác nhau giữa bản; lệnh được xét khi từ đầu tiên là `claude` (không phân biệt hoa thường, chấp nhận `claude.exe`). Có `tab_id` thay `cwd` vẫn xét.
- **Q5** — Theo tiền lệ `start_session`: mode `open` (phiên bypass + chủ repo bật) bỏ qua kiểm này; `mcpDeny` không đổi. Một lệnh nâng quyền (`--dangerously-skip-permissions` khi phiên cha không bypass) luôn bị từ chối ngoài `open`, vì phiên cha `open` bắt buộc đang bypass nên không có ca nâng quyền.
- **Q6** — Hook từ chối lần đầu thì agent gọi lại đúng một lần với cờ nêu trong lý do; lần hai vẫn bị từ chối hoặc bị hộp duyệt từ chối thì rơi về dự phòng. Thay luật "gọi tối đa 1 lần" của request 2026-12-18 thành "tối đa 2 lần, lần 2 chỉ khi hook từ chối vì cờ lệch".
- **Q7** — Thẻ độc lập G1 cỡ dự án đổi giống G1 cỡ nhỏ: `Duyệt và chạy \`engineering-plan-writing\` ở đây (Recommended)` / `Duyệt, mở Claude bên cạnh` / `Duyệt, chưa chạy` / `Sửa design`; bỏ `Dừng` (gõ Other để dừng) để giữ trần 4 lựa chọn. Thẻ workflow G1 cỡ dự án: `Duyệt` / `Duyệt, mở Claude bên cạnh` / `Sửa design` / `Dừng`.
- **Q8** — Lệnh mẫu G1 cỡ dự án, chạy độc lập: `claude <permission-flag> "Use engineering:engineering-plan-writing to write the plan for docs/requests/<yyyy-mm-dd>-<slug>/design.md"`; thẻ workflow: `claude <permission-flag> "Use <workflow-id> to continue docs/requests/<yyyy-mm-dd>-<slug>/design.md after spec approval"`. `<permission-flag>` là chỗ cờ theo Q1, bỏ cả chỗ (kể cả khoảng trắng) khi mode `default`.
- **Q9** — `documents.md` và `plan-step.md` thay "hỏi bằng lựa chọn Duyệt / Sửa / Dừng" bằng "hỏi bằng lựa chọn của hàng G1 (G2) trong bảng cổng, thẻ workflow điều phối". Không ghi ADR: đổi nhãn thẻ và một kiểm của hook, đảo ngược dễ.

## Ảnh hưởng spec

- workflows: sửa R40 (G1 cỡ dự án có lựa chọn mở Claude, thẻ độc lập không còn `Dừng`; lệnh mang cờ permission; hook kiểm cờ), cập nhật ở bước kết thúc nhánh.

## Rủi ro, giả định và câu hỏi mở

- [giả định] `claude --dangerously-skip-permissions "<prompt>"` và `claude --permission-mode <mode> "<prompt>"` mở phiên tương tác với prompt đầu; không kiểm được trong repo.
- [Unverified] Payload PreToolUse của tool MCP có `permission_mode` khi gọi từ app desktop; `guard-mcp` đã dựa vào trường này cho mode `open`, chưa đo riêng cho `run_in_terminal`.
- Residual risk: agent tự suy sai mode ở đường dự phòng (in lệnh) thì không có hook bắt; người dùng thấy lệnh trước khi chạy.
- Pin chỉ chứng minh chữ có mặt; agent có hiện thẻ đúng khi chạy thật chưa đo [Unverified].

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given hàng `G1 duyệt design` của `ask-user.md`, When đọc mệnh đề chạy độc lập cỡ dự án, Then có đúng 4 lựa chọn theo thứ tự `Duyệt và chạy \`engineering-plan-writing\` ở đây (Recommended)` / `Duyệt, mở Claude bên cạnh` / `Duyệt, chưa chạy` / `Sửa design`. calc: `1 + 1 + 1 + 1 = 4`
- [ ] **AC1.2** — Given cùng hàng, When đọc mệnh đề workflow điều phối cỡ dự án, Then có đúng 4 lựa chọn `Duyệt` / `Duyệt, mở Claude bên cạnh` / `Sửa design` / `Dừng`. calc: `1 + 1 + 1 + 1 = 4`
- [ ] **AC1.3** — Given hàng G1 (cỡ nhỏ, cả hai ngữ cảnh) và G2 (cả hai ngữ cảnh), When pin đọc, Then danh sách lựa chọn giữ nguyên như request 2026-12-18 (mỗi danh sách có `Duyệt, mở Claude bên cạnh` ở vị trí 2).
- [ ] **AC1.4** — Given `workflows/feature/references/documents.md` và `plan-step.md`, When đọc, Then không còn chuỗi `Duyệt / Sửa / Dừng`, và mỗi file nêu `hàng G1` (documents) hoặc `hàng G2` (plan-step) của `ask-user.md`.
- [ ] **AC2.1** — Given mục `## Mở Claude bên cạnh`, When đọc, Then có bảng cờ đủ 6 mode của Q1 (`default`, `bypassPermissions` → `--dangerously-skip-permissions`, `acceptEdits`, `plan`, `auto`, `dontAsk`), và mọi dòng lệnh mẫu có dạng `claude <permission-flag> "<ASCII>"`, không `--model`, không `-p`/`--print`. calc: `1 + 1 + 1 + 1 + 1 + 1 = 6`
- [ ] **AC2.2** — Given cùng mục, When đọc, Then có lệnh mẫu cho G1 cỡ dự án (độc lập trỏ `engineering:engineering-plan-writing`, workflow trỏ `after spec approval`) và luật gọi lại tối đa 2 lần theo Q6.
- [ ] **AC3.1** — Given `decide` của `guard-mcp` với `tool_name` `mcp__terminal__run_in_terminal`, When `permission_mode` và `command` theo bảng ca, Then kết quả đúng bảng: `bypassPermissions` + `claude --dangerously-skip-permissions "x"` → null; `bypassPermissions` + `claude --permission-mode bypassPermissions "x"` → null; `bypassPermissions` + `claude "x"` → deny nêu `--dangerously-skip-permissions`; `default` + `claude --dangerously-skip-permissions "x"` → deny; `default` + `claude "x"` → null; `acceptEdits` + `claude --permission-mode acceptEdits "x"` → null; `acceptEdits` + `claude --permission-mode=acceptEdits "x"` → null; `acceptEdits` + `claude "x"` → deny nêu `--permission-mode acceptEdits`; `plan` + `claude --permission-mode acceptEdits "x"` → deny; `bypassPermissions` + `claude --dangerously-skip-permissions --permission-mode plan "x"` → deny. calc: `10 ca`
- [ ] **AC3.2** — Given cùng hàm, When lệnh không bắt đầu bằng `claude` (vd `npm run dev`), `permission_mode` thiếu hoặc ngoài bảng Q1, hoặc tool khác (`mcp__terminal__list_terminal_tabs`), Then kết quả null. Tool `mcp__other__run_in_terminal` và lệnh `Claude.exe "x"` vẫn bị xét như AC3.1.
- [ ] **AC3.3** — Given phiên bypass ở mode `open` (theo `openEffective`), When `claude "x"` thiếu cờ, Then hook không quyết định (null); `mcpDeny` chứa server `terminal` vẫn chặn.
- [ ] **AC3.4** — Given CLI `guard-mcp.mjs` nhận stdin JSON có `permission_mode: "bypassPermissions"`, `tool_name: "mcp__terminal__run_in_terminal"`, `command: "claude \"x\""` ở thư mục không phải git, When chạy, Then in JSON `permissionDecision: "deny"` và lý do chứa `--dangerously-skip-permissions`.
- [ ] **AC4.1** — Given pin 64 và contract 91 sau sửa, When chạy, Then pin/contract khoá AC1.1–AC2.2 và AC3.1–AC3.4 (mỗi ca AC3.1 là một dòng bảng).
- [ ] **AC4.2** — Given `core/.manifest.json` và manifest của `workflows` được bump một lần trên nhánh, When chạy `node cli/lib/versions.mjs --lock` sau `npm run build`, Then lock khớp build.
- [ ] **AC4.3** — Given toàn bộ thay đổi, When chạy `npm test` trong worktree, Then không có ca đỏ mới so với baseline đo trong worktree trước khi sửa.
