# Requirement: Mở Claude CLI bên cạnh để chạy plan sau G1/G2

**Kiểm thử:** TDD

## Yêu cầu gốc

Nguyên văn từ session chính (người dùng, 2026-12-18):

> Hiện tại tôi đã cấu hình claude cli trỏ qua gateway khác rồi. Việc aip cần làm là sau khi chốt xong G2 hoặc spec plan.
>
> Đưa ra 2 lựa chọn. Thực thi ở đây hay mở claude cli terminal mới ngay bên cạnh session

Phần chốt thêm trong session chính: vị trí đặt lựa chọn ở G2, và ở G1 khi cỡ "thay đổi nhỏ"; bỏ "Dừng" khỏi thẻ độc lập để đủ 4 lựa chọn; chế độ CLI là tương tác (`claude "<prompt>"`), không headless `-p`; không truyền `--model`; kiểm thử theo TDD.

## Bối cảnh

Người dùng đã cấu hình Claude CLI trỏ qua gateway khác, với model mặc định riêng của họ. Brainstorm, spec và plan chạy ở session này với model mạnh; bước thực thi (`plan-execution`: vòng task, G3) có thể chạy ở một phiên CLI mới để dùng model người dùng đã cấu hình.

Hiện trạng: hai thẻ duyệt G1 và G2 nằm ở một nguồn duy nhất là `core/skills/plan-execution/references/ask-user.md` (hàng `G1 duyệt design`, `G2 duyệt plan`). Thẻ độc lập của G2 có 4 lựa chọn `Duyệt và chạy \`plan-execution\` ngay (Recommended)` / `Duyệt, chưa chạy` / `Sửa plan` / `Dừng`. Pin test `test/content/64-approve-next-skill.pin.mjs` khoá đúng 4 lựa chọn này theo thứ tự. Công cụ hỏi có lựa chọn nhận tối đa 4 lựa chọn (xem ghi chú trong pin 64).

## Mục tiêu và tiêu chí thành công

Mục tiêu: sau khi người dùng duyệt G2 (hoặc G1 với cỡ thay đổi nhỏ), người dùng có thêm lựa chọn mở một phiên Claude CLI tương tác ngay cạnh session, để chạy `plan-execution` ở đó thay vì ở session này.

Tiêu chí thành công (kiểm được trong repo): AC1.1–AC4.4 đạt; `npm test` không có ca đỏ mới so với baseline ghi nhận trước thay đổi.

## Phạm vi và ngoài phạm vi

Trong phạm vi:

1. Thêm lựa chọn "Duyệt, mở Claude CLI bên cạnh" vào thẻ G2 độc lập, thẻ G1 cỡ thay đổi nhỏ và thẻ G2 của workflow điều phối.
2. Mục tài liệu mới trong `ask-user.md` mô tả lệnh, cwd, title và cách session xử lý sau khi mở tab.
3. Đường dự phòng khi không mở được tab tự động.
4. Test pin 64 cập nhật; thêm kiểm tra lệnh mẫu; bump version `core` và `--lock`.

Ngoài phạm vi:

- Chế độ headless `-p`.
- Chọn model (không `--model`; CLI dùng model mặc định đã cấu hình của người dùng).
- Viết launcher script (`.ps1` hoặc tương tự).
- Ghi nhớ lựa chọn vào `.claude/aip-gate.json`.
- Đổi thẻ duyệt brief của `brainstorming`.
- Thẻ G1 cỡ dự án (`engineering-plan-writing` kế tiếp): giữ nguyên.
- Thẻ G1 của workflow điều phối cỡ dự án: giữ nguyên `Duyệt / Sửa design / Dừng` (xem Q6).

## Actor

- Người dùng: chọn lựa chọn ở thẻ G1/G2; mở tab CLI và làm `plan-execution`, G3 ở tab đó.
- Session chính (agent điều phối ở session này): hiện thẻ, gọi công cụ terminal hoặc in lệnh dự phòng, kết thúc lượt bằng `Tiếp theo:`.
- Phiên Claude CLI mới: chạy `core:plan-execution` trên đường dẫn được truyền vào.

## Functional requirements (mức feature)

- **R1** — Thẻ hỏi G1/G2 có lựa chọn Claude CLI đúng nhãn và thứ tự theo cỡ việc và vị trí cổng.
- **R2** — Lựa chọn Claude CLI tạo một lệnh dòng đơn, mở tab terminal mới ở thư mục repo, đặt title, và session này không tự chạy plan.
- **R3** — Khi không mở được tab tự động, session in cùng lệnh và thư mục chạy một lần trong khối `powershell`, không thử lại.
- **R4** — Test và version gate: pin 64 khớp thẻ mới; có kiểm tra lệnh mẫu; core bump và lock khớp build; `npm test` không thêm ca đỏ.

## Ràng buộc

- Nguồn duy nhất của thẻ: `ask-user.md`. `SKILL.md` của `engineering-spec-writing` và `engineering-plan-writing` chỉ trỏ tới hàng G1/G2, không chép lại danh sách lựa chọn.
- Lệnh là một dòng ASCII in được (0x20–0x7E): công cụ terminal của app (`run_in_terminal` [Unverified]) có thể từ chối ký tự ngoài ASCII và giá trị tính toán; không dùng file `.ps1` vì chính sách thực thi PowerShell của Windows có thể chặn.
- Không `--model`, không ` -p ` (headless).
- Không có ranh giới an toàn mới: lệnh không chạy `git` push/merge, không xoá file; người dùng luôn là người gọi tab CLI.
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF; code/identifier giữ tiếng Anh.

## Quyết định đã chốt

- Đặt lựa chọn ở G2 và ở G1 khi cỡ "thay đổi nhỏ" (skill kế `plan-execution`). G1 cỡ "dự án" (skill kế `engineering-plan-writing`) không đổi.
- Thẻ độc lập G2 và G1 cỡ nhỏ: 4 lựa chọn, bỏ "Dừng" (người dùng gõ Other để dừng).
- Chế độ CLI tương tác `claude "<prompt>"`, không headless `-p`; người dùng thấy UI CLI, trả lời thẻ `plan-execution` và G3 ở tab đó.
- Không truyền `--model`; CLI dùng model mặc định đã cấu hình của người dùng.
- Kiểm thử theo TDD (`**Kiểm thử:** TDD` ở đầu file).

## Quyết định của agent

- **Q1** — Thẻ G2 của workflow điều phối (vd `workflow-feature`) cũng có lựa chọn CLI: `Duyệt (chạy liền tới G3)` / `Duyệt, mở Claude CLI bên cạnh` / `Sửa plan` / `Dừng`. Lý do: luồng chính chạy trong workflow, các bước 5–7 của workflow là `plan-execution`.
- **Q2** — Lệnh mẫu: `claude "Use core:plan-execution to execute <path>"`, `<path>` là đường dẫn tương đối tới repo, dấu `/`, tới `plan.md` (G2) hoặc `requirement.md` (G1 cỡ nhỏ). Lý do: prompt tiếng Anh ASCII; dòng slug đã giới hạn `a-z0-9-` nên đường dẫn ASCII.
- **Q3** — Khi gọi công cụ terminal: cwd = đường dẫn tuyệt đối thư mục gốc repo (thư mục làm việc của session chính), title = `aip <slug>`. Session này không chạy `plan-execution`, kết thúc lượt bằng link tới tab và dòng `Tiếp theo:`.
- **Q4** — Dự phòng: không có công cụ terminal, công cụ từ chối lệnh, người dùng từ chối, hoặc đường dẫn/cwd có ký tự ngoài ASCII. Khi đó in lệnh và thư mục chạy trong khối `powershell`, một lần, không thử lại. Mở rộng cwd không ASCII vào dự phòng là quyết định của agent.
- **Q5** — Tài liệu nằm trong một mục mới `## Mở Claude CLI bên cạnh` của `ask-user.md`; hàng G1 và G2 trỏ tới mục này.
- **Q6** — (đổi sau review cuối, người dùng chọn 2026-12-18) G1 của workflow điều phối cỡ thay đổi nhỏ có lựa chọn CLI: `Duyệt / Duyệt, mở Claude CLI bên cạnh / Sửa design / Dừng`; cỡ dự án giữ `Duyệt / Sửa design / Dừng`. Lý do: `workflow-feature` cỡ nhỏ bỏ Bước 4 nên không có G2; giữ Q6 cũ thì luồng mặc định cho feature nhỏ không có lựa chọn CLI.
- **Q13** — (minor review cuối và audit, người dùng chọn sửa ngay) `<path>` chỉ gồm `[A-Za-z0-9._/-]`, sai thì rơi về dự phòng; dòng `cd` của dự phòng đặt đường dẫn trong nháy đơn; mục mới dặn nạp công cụ terminal bằng `ToolSearch` khi là công cụ hoãn; chọn CLI từ thẻ của workflow thì prompt gọi workflow đó tiếp từ sau cổng và `workflow_result` của phiên này ghi `status: blocked`, `next_actions[0]` là việc ở tab CLI.
- **Q7** — Không ghi ADR: thay đổi là lựa chọn giao diện trong một thẻ hỏi, không đổi kiến trúc; đảo ngược dễ (xoá một dòng thẻ).
- **Q8** — Giữ định dạng ô hiện có của hàng G1/G2 (đoạn "Chạy độc lập …: …;" rồi "Workflow điều phối: …"); đoạn độc lập của G1 tách hai biến thể theo cỡ việc. Pin 64 viết lại để đọc từng đoạn theo định dạng này.
- **Q9** — `<path>`: request không chia part trỏ `docs/requests/<ngày>-<slug>/plan.md` (G2) hoặc `requirement.md` (G1 cỡ nhỏ); request có `## Bảng part` trỏ thư mục `docs/requests/<ngày>-<slug>/` để `plan-execution` tự chọn part. `<slug>` trong title là slug bỏ tiền tố ngày.
- **Q10** — Trước khi mở tab, session chính làm đúng phần việc của lựa chọn "Duyệt" hiện nay cho tới trước lúc bắt đầu `plan-execution` (ghi trạng thái duyệt, commit tài liệu đã duyệt nếu luồng hiện tại commit). Tạo hoặc chuyển nhánh thực thi do `plan-execution` ở phiên CLI lo. Sau khi gọi công cụ terminal, session chính không commit thêm.
- **Q11** — [Inference] `run_in_terminal` là công cụ của app, không đi qua công cụ Bash nên hook `guard-bash` của repo không áp. Hộp duyệt của app là quyết định của người dùng: từ chối ở đó tính là "người dùng từ chối" của AC3.2.
- **Q12** — Khối dự phòng ghi nhãn `powershell` trên Windows, `bash` trên nền tảng khác; dòng lệnh giữ nguyên vì một dòng `claude "…"` chạy được ở cả hai.

## Minor đã phân loại (2026-12-18)

Nguồn: review cuối (opus) và audit chất lượng/bảo mật; người dùng chọn sửa ngay.

- Pin 64 không gắn danh sách lựa chọn với ngữ cảnh (đảo nhãn cỡ nhỏ/cỡ dự án vẫn xanh) — task 1 — sửa ngay (đã sửa 6a687cd4)
- Pin 64 không cấm chép lệnh/tham số vào hàng G1/G2 — task 1 — sửa ngay (đã sửa 6a687cd4)
- Pin 64 không bắt `-p` cuối dòng — task 1 — sửa ngay (đã sửa 6a687cd4)
- Thông điệp pin dùng mã AC của request 2026-12-09 — task 1 — sửa ngay (đã sửa 6a687cd4)
- Mục mới không dặn nạp `run_in_terminal` bằng `ToolSearch` — task 1 — sửa ngay (đã sửa 1af1b17d)
- Chọn CLI ở thẻ của workflow chưa định nghĩa `workflow_result`, phiên CLI bỏ phần riêng của workflow — task 1 — sửa ngay (đã sửa 1af1b17d)
- `<path>` chỉ giới hạn ASCII in được, còn `"`, `$`, dấu backtick (CWE-78, mức thấp) — task 1 — sửa ngay (đã sửa 1af1b17d)
- Dòng `cd` của dự phòng không trích dẫn đường dẫn — task 1 — sửa ngay (đã sửa 1af1b17d)
- Version 1.53.x gồm bump minor và patch vòng sửa — task 1 — bỏ: đạt AC4.3, lock khớp build

## Ảnh hưởng spec

- workflows: sửa R40 (thẻ G1/G2 độc lập không còn `Dừng`, thêm lựa chọn Claude CLI), cập nhật ở bước kết thúc nhánh.

## Rủi ro, giả định và câu hỏi mở

- [giả định] Lệnh `claude` có trên PATH trong terminal của người dùng.
- [giả định] Phiên CLI mới tìm thấy `core:plan-execution` vì plugin đã được cài cho người dùng; nếu chưa cài, lệnh thất bại ở tab mới và không có ca kiểm trong request này.
- [Unverified] `run_in_terminal` là tên công cụ do app Claude desktop đặt; tham số và hành vi có thể đổi. Không kiểm được trong repo.
- [Unverified] Hành vi `claude "<prompt>"` mở phiên tương tác với prompt đầu tiên là theo quyết định người dùng; không kiểm được trong repo.
- Residual risk: người dùng chạy lệnh trong terminal không phải của app (không có công cụ) sẽ phải tự mở tab; đường dự phòng bù phần này.
- Câu hỏi mở cho lúc duyệt: Q1 (G2 workflow) và Q6 (G1 workflow không có CLI) là quyết định của agent; người duyệt có thể đổi.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given thẻ G2 độc lập (không workflow điều phối request), When đọc hàng `G2 duyệt plan` của `ask-user.md`, Then thẻ có đúng 4 lựa chọn theo thứ tự `Duyệt và chạy \`plan-execution\` ở đây (Recommended)` / `Duyệt, mở Claude CLI bên cạnh` / `Duyệt, chưa chạy` / `Sửa plan`, không có `Dừng` trong thẻ. calc: `1 + 1 + 1 + 1 = 4`
- [ ] **AC1.2** — Given thẻ G1 cỡ thay đổi nhỏ (chỉ `requirement.md`, skill kế `plan-execution`), When đọc hàng `G1 duyệt design`, Then thẻ có đúng 4 lựa chọn theo thứ tự `Duyệt và chạy \`plan-execution\` ở đây (Recommended)` / `Duyệt, mở Claude CLI bên cạnh` / `Duyệt, chưa chạy` / `Sửa design`. calc: `1 + 1 + 1 + 1 = 4`
- [ ] **AC1.3** — Given thẻ G1 cỡ dự án (có `design.md`, skill kế `engineering-plan-writing`), When đọc hàng `G1 duyệt design`, Then thẻ giữ nguyên 4 lựa chọn `Duyệt và chạy \`engineering-plan-writing\` ngay (Recommended)` / `Duyệt, chưa chạy` / `Sửa design` / `Dừng`, không có lựa chọn Claude CLI. calc: `1 + 1 + 1 + 1 = 4`
- [ ] **AC1.4** — Given thẻ G2 của workflow điều phối (vd `workflow-feature`), When đọc hàng `G2 duyệt plan`, Then thẻ có đúng 4 lựa chọn `Duyệt (chạy liền tới G3)` / `Duyệt, mở Claude CLI bên cạnh` / `Sửa plan` / `Dừng`. calc: `1 + 1 + 1 + 1 = 4`
- [ ] **AC1.5** — Given thẻ G1 của workflow điều phối, When đọc hàng `G1 duyệt design`, Then cỡ thay đổi nhỏ có đúng 4 lựa chọn `Duyệt` / `Duyệt, mở Claude CLI bên cạnh` / `Sửa design` / `Dừng`, và cỡ dự án có đúng 3 lựa chọn `Duyệt` / `Sửa design` / `Dừng`. calc: `1 + 1 + 1 + 1 = 4`
- [ ] **AC2.1** — Given người dùng chọn `Duyệt, mở Claude CLI bên cạnh` ở G2 độc lập hoặc G1 cỡ nhỏ, When session chuẩn bị lệnh, Then lệnh là đúng một dòng dạng `claude "Use core:plan-execution to execute <path>"` (thẻ của workflow điều phối: `claude "Use <workflow-id> to continue <path> after plan approval"`, theo Q13), `<path>` là đường dẫn tương đối tới repo với dấu `/`, trỏ tới `plan.md` (G2) hoặc `requirement.md` (G1 cỡ nhỏ), và chỉ gồm ký tự ASCII in được.
- [ ] **AC2.2** — Given cùng tình huống AC2.1, When session gọi công cụ terminal, Then cwd là đường dẫn tuyệt đối thư mục gốc repo, title là `aip <slug>`, command là lệnh ở AC2.1, và lệnh không chứa `--model` hay ` -p `.
- [ ] **AC2.3** — Given công cụ terminal đã nhận lệnh AC2.2, When session kết thúc lượt, Then session không chạy `plan-execution`, không ghi ledger, không commit thêm sau lời gọi công cụ; tin nhắn có link tới tab (hoặc tên tab `aip <slug>`) và dòng cuối `Tiếp theo: <việc người dùng làm ở tab CLI>`.
- [ ] **AC2.4** — Given `core/skills/plan-execution/references/ask-user.md` sau sửa, When đọc, Then có mục `## Mở Claude CLI bên cạnh` chứa lệnh mẫu và luật AC2.1–AC2.3; hàng G1 (cỡ nhỏ) và G2 trỏ tới mục này thay vì chép luật.
- [ ] **AC3.1** — Given session không có công cụ terminal (hoặc công cụ không nạp được), When người dùng chọn `Duyệt, mở Claude CLI bên cạnh`, Then session in đúng một khối lệnh (`powershell` trên Windows, `bash` nơi khác) chứa lệnh AC2.1 và thư mục chạy (cwd tuyệt đối), không chạy `plan-execution` ở session này, và kết thúc bằng dòng `Tiếp theo:` nêu việc chạy lệnh trong tab CLI mới.
- [ ] **AC3.2** — Given công cụ terminal từ chối lệnh, hoặc người dùng từ chối khi được hỏi, When session xử lý, Then rơi về AC3.1 và không thử lại; số lần gọi công cụ terminal cho lệnh đó tối đa là 1. calc: `1 + 0 = 1`
- [ ] **AC3.3** — Given `<path>` hoặc cwd chứa ký tự ngoài ASCII in được, When người dùng chọn lựa chọn CLI, Then session không gọi công cụ terminal và rơi về AC3.1.
- [ ] **AC4.1** — Given pin `test/content/64-approve-next-skill.pin.mjs` sau cập nhật, When chạy pin, Then pin khớp AC1.1, AC1.2 (4 ô, nhãn, thứ tự, không `Dừng` trong thẻ độc lập), AC1.3 (4 ô cũ), AC1.4 và AC1.5, mỗi danh sách gắn đúng ngữ cảnh (chạy độc lập hay workflow, cỡ nhỏ hay cỡ dự án); pin không còn khoá đúng chuỗi `Dừng` ở cuối thẻ độc lập G1/G2 cỡ nhỏ. calc: `1 + 1 + 1 + 1 = 4`
- [ ] **AC4.2** — Given dòng lệnh mẫu trong mục `## Mở Claude CLI bên cạnh` của `ask-user.md`, When pin kiểm, Then dòng chỉ gồm ký tự ASCII in được (0x20–0x7E), chứa `claude "`, và không chứa `--model` hay ` -p `.
- [ ] **AC4.3** — Given `core/.manifest.json` được bump version (bump minor so với bản đang ghi, 1.52.0) và `ask-user.md` đã sửa, When chạy `node cli/lib/versions.mjs --lock` sau `npm run build`, Then lock khớp build và `npm test` không báo lệch lock.
- [ ] **AC4.4** — Given toàn bộ thay đổi, When chạy `npm test`, Then không có ca đỏ mới so với kết quả ghi nhận trước thay đổi (các ca đỏ có sẵn, nếu có, ghi rõ trong báo cáo).
