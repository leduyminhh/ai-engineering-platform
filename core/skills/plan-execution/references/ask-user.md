# Hỏi người dùng — luôn có lựa chọn hoặc file để duyệt

Áp cho mọi lần dừng chờ người dùng và cho lượt kết thúc không hỏi gì (quy tắc 6): thẻ hỏi và thẻ duyệt brief của `brainstorming`, G1 (duyệt design), G2 (duyệt plan),
G3 (duyệt diff cả nhánh), câu hỏi push/PR, thẻ Kiểm thử, thẻ cách thực thi, câu hỏi cách chạy part, 6 loại dừng của `task-loop-review.md`, xác nhận Bước 3 và
chọn ứng viên ở Bước 1 của orchestrator. Mục tiêu: người dùng nhìn thấy thứ cần duyệt và bấm được lựa chọn, không phải đoán
câu trả lời rồi gõ lại.

## Mục lục

- Quy tắc
- Mỗi cổng hỏi gì, liệt kê gì và mở gì
- Câu Kiểm thử theo phía
- Mở Claude bên cạnh

## Quy tắc

1. **Không kết thúc lượt bằng câu hỏi suông.** Mỗi lần dừng kèm ít nhất một trong hai: (a) lựa chọn bấm được; (b) file hoặc
   diff cần duyệt đã mở sẵn cho người dùng. Cần duyệt một tài liệu thì làm cả hai.
2. **Lựa chọn bấm được.** Dùng công cụ hỏi có lựa chọn của môi trường (Claude Code: `AskUserQuestion`; nếu là công cụ hoãn
   thì nạp bằng `ToolSearch` trước). Mỗi câu 2–4 lựa chọn, lựa chọn khuyến nghị đứng đầu và nhãn kết thúc "(Recommended)",
   mỗi lựa chọn có một dòng mô tả hệ quả. Gom tối đa 4 câu liên quan vào một lần gọi; hơn 4 câu thì chọn 4 câu quan trọng
   nhất, phần còn lại agent tự chọn và ghi **quyết định của agent** hoặc gom sang lượt sau. Người dùng luôn có "Other" để tự
   viết. Câu mở (tả tình huống bằng lời) viết trong tin nhắn chat ngay trước lời gọi, kèm gợi ý trả lời mẫu.
3. **File cần duyệt.** Trước khi hỏi, làm đủ hai việc. (a) Liệt kê trong tin nhắn chat mọi file liên quan tới thứ cần duyệt
   (cột "Liệt kê" ở bảng dưới), mỗi file một dòng: link bấm được và vai trò, để người dùng thấy cả tập file mà không phải
   mở từng pane; quá 20 file thì nhóm theo thư mục, ghi số file và số dòng mỗi nhóm. (b) Mở file chính hoặc diff ở pane của
   môi trường (Claude Code desktop: `mcp__ccd_view__show_pane` với `pane: diff` cho diff cả nhánh hoặc `pane: file` kèm
   `path` cho một file; nạp bằng `ToolSearch` nếu là công cụ hoãn). Pane không mở được (phiên không mở trong cửa sổ nào)
   hoặc không có công cụ hiển thị: bỏ (b), giữ (a) kèm một tóm tắt tối đa 5 dòng và lệnh xem (vd
   `git diff <nhánh gốc>...HEAD`); không dán cả file vào chat.
4. **Không có công cụ hỏi có lựa chọn** (chạy headless, Codex, Cowork): in danh sách đánh số, ghi rõ lựa chọn khuyến nghị và
   câu "trả lời bằng số hoặc nói khác", rồi dừng.
5. **Sau câu trả lời:** đọc kết quả của công cụ và chạy tiếp. Câu trả lời tự viết ("Other", hoặc lời thay cho số ở quy tắc 4)
   là câu trả lời hợp lệ ngang một lựa chọn: rõ nghĩa thì làm đúng theo nó, kể cả khi nó gộp, sửa hay khác mọi lựa chọn đã
   nêu. Chỉ câu trả lời mơ hồ mới hỏi lại, đúng một lần với lựa chọn hẹp hơn; vẫn không rõ thì áp lựa chọn an toàn nhất (giữ
   nguyên, không làm). Câu trả lời tự viết không nới ranh giới an toàn: push, merge (kể cả duyệt G3), xóa hay việc ngoài phạm vi chỉ làm khi người dùng
   viết rõ. Thông báo hệ thống tự động không phải câu trả lời của người dùng.
6. **Cuối lượt: luôn nêu bước tiếp theo.** Tin nhắn cuối của một việc, một cổng hoặc một lượt dừng khi việc còn dở mở đầu dòng
   cuối bằng `Tiếp theo: <một hành động>`; câu trả lời thuần (hỏi đáp, giải thích), dòng tiến độ sau mỗi task (`task-loop-ledger.md`, mục "Báo tiến độ") và đoạn chạy liền giữa G2 và G3
   không cần, và quy tắc 1 không áp cho lượt không chờ người dùng. Bước tiếp theo là quyết định của người dùng (một cổng hoặc một trong 6 loại dừng của `task-loop-review.md`)
   thì hỏi theo quy tắc 2 (không có công cụ hỏi: quy tắc 4), không chỉ viết dòng. Lượt kết thúc bằng công cụ chốt lượt có trường câu hỏi
   (app desktop: `wrap_up` với `ask` và `actions`) thì đặt câu hỏi và lựa chọn vào đó, không hỏi thêm lần nữa bằng công cụ ở quy tắc 2. [Unverified] Tên và tham số công cụ do app đặt, có thể đổi.
   Làm xong một cổng (vd người dùng duyệt G1 và design đã commit) không phải là hết việc: dòng `Tiếp theo:` nêu việc kế (viết plan), hoặc dùng hàng
   "Việc bị chặn bởi điều kiện ngoài" khi việc đó chưa làm được. Không tạo lượt chỉ để báo trạng thái: quy tắc này chỉ áp ở cuối việc.

## Mỗi cổng hỏi gì, liệt kê gì và mở gì

| Cổng | Liệt kê trong chat (mọi file liên quan) | Mở ở pane | Lựa chọn (khuyến nghị đứng đầu) |
|---|---|---|---|
| Lượt hỏi đầu của `brainstorming` | không có file | không | tối đa 4 câu, mỗi câu có đáp án khuyến nghị; thêm lựa chọn "Bỏ qua phần hỏi, bạn tự quyết" ở câu đầu |
| Thẻ duyệt brief | `brief.md`, file code/tài liệu brief nêu | `brief.md` (pane file) | Duyệt brief và route đề xuất / Chọn route khác (nêu các ứng viên) / Sửa brief / Dừng; yêu cầu đầu nói rõ làm luôn khi chốt xong (xem bước 10 của `brainstorming`) và route là workflow/skill: đúng 4 lựa chọn Duyệt và chạy `<route>` ngay / Duyệt brief, chưa chạy / Sửa brief hoặc đổi route / Dừng; route Risk `high`/`critical`: lựa chọn duyệt ghi rõ "chấp nhận rủi ro cao" |
| G1 duyệt design | `design.md`, `requirement.md` và `brief.md` nếu có, ADR/spec sống trong `## Ảnh hưởng spec`, file code design nêu sẽ chạm | `design.md` (pane file) | Chạy độc lập (không workflow nào điều phối request), cỡ dự án (có `design.md`): Duyệt và chạy `engineering-plan-writing` ở đây (Recommended) / Duyệt, mở Claude bên cạnh / Duyệt, chưa chạy / Sửa design; chạy độc lập, cỡ thay đổi nhỏ (chỉ có `requirement.md`): Duyệt và chạy `plan-execution` ở đây (Recommended) / Duyệt, mở Claude bên cạnh / Duyệt, chưa chạy / Sửa design; workflow điều phối, cỡ dự án: Duyệt / Duyệt, mở Claude bên cạnh / Sửa design / Dừng; workflow điều phối, cỡ thay đổi nhỏ: Duyệt / Duyệt, mở Claude bên cạnh / Sửa design / Dừng; Duyệt, chưa chạy kết thúc bằng dòng `Tiếp theo: <skill kế>`; Duyệt, mở Claude bên cạnh theo mục "Mở Claude bên cạnh"; muốn dừng ở thẻ không có Dừng thì người dùng gõ Other; sau "Duyệt" của workflow, tin nhắn kế mang dòng `Tiếp theo:` (viết plan hoặc thực thi), hoặc dùng hàng "Việc bị chặn bởi điều kiện ngoài" khi bước đó chưa làm được; kèm câu của hàng Gate Kiểm thử |
| Gate Kiểm thử | không có file | không | Câu riêng cho backend và frontend, cùng lượt với thẻ G1 và G2 (cả khi `workflow-feature` điều phối), và trước Task 1 cho phía còn thiếu: `TDD (Recommended)` / `Không viết test` ở G1; từ G2 `giữ như plan (Recommended)` / `TDD` / `Không viết test` khi chưa ghi. Chi tiết: mục "Câu Kiểm thử theo phía" |
| G2 duyệt plan | `plan.md`, `design.md`, mọi file trong `**Files:**` của các task (gom theo task) | `plan.md` (pane file) + kết quả `check-request` + bảng task kèm `**Ước lượng:**`, cột TDD (giá trị hiệu lực, kèm lý do với dòng `không`), các dòng `**Kiểm thử:**`, `**Kiểm thử BE:**`, `**Kiểm thử FE:**` của plan (hoặc "không có: theo kind") và tổng ước lượng tới G3 trong tin nhắn | Chạy độc lập (không workflow nào điều phối request): Duyệt và chạy `plan-execution` ở đây (Recommended) / Duyệt, mở Claude bên cạnh / Duyệt, chưa chạy / Sửa plan; Duyệt, chưa chạy kết thúc bằng dòng `Tiếp theo: plan-execution`; muốn dừng thì người dùng gõ Other. Workflow điều phối: Duyệt (chạy liền tới G3) / Duyệt, mở Claude bên cạnh / Sửa plan / Dừng; Duyệt, mở Claude bên cạnh (cả hai thẻ) theo mục "Mở Claude bên cạnh"; kèm câu của hàng Gate Kiểm thử |
| G3 duyệt diff | file đổi trong `git diff --stat <nhánh gốc>...HEAD` (nhóm theo thư mục) kèm docs/ledger | diff cả nhánh (pane diff) | Câu 1: `mergeLocal: true`: Duyệt (merge local và commit docs) / Sửa thêm / Giữ nguyên; thiếu khoá: merge local / push + PR / giữ nguyên. Câu 2 (tự rà soát, `self-review.md`): Đồng ý mọi sự cố (mặc định) / Sửa hoặc bác / Bỏ qua, không chặn merge. Merge local tạo ba commit (`docs(evolution)` trên nhánh feature, rồi commit merge và commit docs `merged <hash>` trên nhánh gốc); push + PR hoặc giữ nguyên tạo hai commit (`docs(evolution)`, commit docs `Trạng thái`). Request nhiều repo: diff, nhánh và danh sách commit theo `finish-multirepo.md` (skill `branch-finish`) (skill `branch-finish`) |
| Push/PR sau merge local | không | không | Push + mở PR / Không push |
| Checkpoint tách task | bảng use case (checkpoint 1) hoặc `tasks.md` (checkpoint 2), cùng tài liệu nguồn | bảng use case hoặc `tasks.md` (pane file) | Duyệt (Recommended) / Sửa / Dừng |
| Cách thực thi | `plan.md` (không cần liệt kê file) | không | Subagent + review từng task / Inline; request có `## Bảng part` thêm Chạy theo part (đứng sau hai lựa chọn gốc, không lưu gợi ý); request có `## Bảng part` với ít nhất hai part và đủ điều kiện vào của `orchestrator.md` thêm Điều phối part (`orchestrator`, chế độ điều phối part); lựa chọn mở phiên riêng (Phiên riêng ở thẻ Cách chạy part, Điều phối part với `session`) nêu thêm danh sách thư mục cần trust (worktree hoặc thư mục làm việc của từng part), người dùng chấp nhận trước khi phiên gốc gọi `start_session`; `planRunner` quyết thứ tự hai lựa chọn còn lại, lựa chọn đứng đầu kèm "(Recommended)"; hỏi mỗi lần thực thi, trừ khi không có tool subagent, người dùng đã nói rõ hoặc ledger đã có `Ruling: cách chạy` |
| Cách chạy part | Bảng part, nhánh `worktree-<slug>-p<nn>` và đường dẫn worktree của nhóm | không | Hai biến thể. Có công cụ mở phiên (desktop): Subagent + review từng task, song song / Phiên riêng / Tuần tự trong session gốc; Phiên riêng thì thẻ nêu thư mục cần trust rồi phiên gốc tự mở phiên part, app từ chối thì ghi `Blocked:` và báo một lần (không thẻ). CLI: phiên gốc không có `mcp__ccd_session__start_session` (kể cả công cụ hoãn lấy qua `ToolSearch`); `ToolSearch` không dùng được hoặc mơ hồ thì coi là CLI; thẻ có hai lựa chọn: Subagent + review từng task, song song / Tuần tự trong session gốc, bỏ Phiên riêng; ở CLI `partRunner`, cột `Chạy` và `Ruling: cách chạy session` cũ đọc như `subagent`, không chạy `--set partRunner`. `partRunner` quyết thứ tự, lựa chọn đứng đầu kèm "(Recommended)" |
| Loại dừng 1–6, vướng của part | file hoặc log liên quan | file hoặc log đó | các hướng xử lý, hướng khuyến nghị đứng đầu, kèm hệ quả |
| Việc bị chặn bởi điều kiện ngoài (vd chờ nhánh khác merge, chờ người hoặc dịch vụ khác) | điều kiện chặn: file hoặc nhánh liên quan | không | Chờ (nêu điều kiện chặn và cách biết khi nào hết chặn) / Làm tiếp phần không phụ thuộc điều kiện đó / Dừng |
| Orchestrator: hai ứng viên, xác nhận Bước 3 | `brief.md` nếu có | `brief.md` nếu có | từng ứng viên / Chạy workflow đã chọn / Đổi route / Dừng |

Câu hỏi nêu AC, câu chữ spec hay thay đổi nghĩa một AC đã duyệt: lựa chọn là các cách hiểu, mỗi cách kèm hệ quả.

## Câu Kiểm thử theo phía

Người dùng chọn riêng cho backend (áp cho kind `BE`, `DB`, `CT`) và frontend (`FE-UI`, `FE-INT`, `E2E`). Chỉ hỏi phía mà việc đụng tới, hỏi cả khi `workflow-feature` điều phối. Từ G2 xét kind của task trong `plan.md` và mọi `parts/*/plan.md`: backend khi có task `BE`, frontend khi có `FE-UI`, `FE-INT` hoặc `E2E`; không có cả hai mà có `TOOLING` thì một câu chung; plan chỉ có `DOCS`, `DB`, `CT` không hỏi.

| Lúc | Hỏi phía nào | Lựa chọn (đứng đầu là khuyến nghị) | Ghi vào |
|---|---|---|---|
| G1 | Theo phạm vi đã chốt; không thuộc backend hay frontend thì một câu chung | `TDD (Recommended)` / `Không viết test` | `design.md`, cỡ nhỏ `requirement.md`: dòng `Kiểm thử BE:`, `Kiểm thử FE:` (chung: `Kiểm thử:`) |
| G2 | Theo kind của task trong plan | giá trị đã ghi đứng đầu; chưa ghi thì `giữ như plan (Recommended)` / `TDD` / `Không viết test` | header `**Kiểm thử BE:**`, `**Kiểm thử FE:**` của `plan.md` và mọi plan part |
| Trước `Task 1: start` | Phía chưa có giá trị và ledger thiếu `Ruling: kiểm thử` | `giữ như plan (Recommended)` / `TDD` / `Không viết test` | như G2 |
| Task phát sinh | Phía của task mới khi phía đó chưa có giá trị và ledger thiếu `Ruling: kiểm thử` | như trước Task 1 | như G2 |

- Cùng lượt với thẻ duyệt: thẻ duyệt và tối đa 2 câu Kiểm thử trong một lần gọi công cụ hỏi, không dùng công cụ chốt lượt vì nó chỉ có một câu. Không có công cụ hỏi: quy tắc 4.
- Câu trả lời Kiểm thử chỉ được ghi khi thẻ được duyệt. G1 chưa có plan nên không có `giữ như plan`.
- `giữ như plan`: ghi `Ruling: kiểm thử <BE|FE> — giữ như plan — người dùng chọn — nếu sai: agent tự đặt TDD theo kind` bằng `ledger.mjs` ngay lúc đó (ledger chưa có thì ghi dòng `# Ledger — plan: …` trước). Câu chung ghi `Ruling: kiểm thử — giữ như plan — người dùng chọn — nếu sai: agent tự đặt TDD theo kind`; dòng không có phía, kể cả dòng cũ, tính cho cả hai phía.
- Header nhận `TDD` hoặc `không viết test — <lý do>` (mặc định `người dùng chọn không viết test ở gate Kiểm thử (<ngày>)`); header đã có dòng của khoá đó mà sai giá trị thì sửa chính dòng đó (chỉ dòng đầu mỗi khoá được đọc), rồi commit `docs(plan): …` qua `core:git-workflow`.
- `design.md` (cỡ nhỏ: `requirement.md`) đã có dòng mà header plan thiếu thì chép sang, không hỏi.
- G2 đổi giá trị đã ghi: sửa header; bật test thì thêm bước test và `- Test:`, tắt test thì bỏ chúng và task `E2E`; chạy lại `check-request.mjs`, trình lại G2.
- Không hỏi: việc rõ và nhỏ, `workflow-bugfix`, phiên part, subagent part, skill test gọi trực tiếp.

## Mở Claude bên cạnh

Áp cho lựa chọn `Duyệt, mở Claude bên cạnh` ở mọi hàng G1 và G2 (cỡ thay đổi nhỏ, cỡ dự án, chạy độc lập và workflow điều phối): phần thực thi chạy ở một phiên tương tác mới mở bằng lệnh `claude`, với model người dùng đã cấu hình cho `claude`, còn phiên này dừng.

**Cờ permission.** Lấy cờ theo `permission_mode` của phiên cha; `[Unverified]` tên các mode ngoài `default`, `bypassPermissions`, `acceptEdits`, `plan` theo tài liệu Claude Code, chưa kiểm trên bản `claude` của người dùng.

| `permission_mode` của phiên cha | Cờ truyền cho `claude` |
|---|---|
| `default` | (không cờ) |
| `bypassPermissions` | `--dangerously-skip-permissions` |
| `acceptEdits` | `--permission-mode acceptEdits` |
| `plan` | `--permission-mode plan` |
| `auto` | `--permission-mode auto` |
| `dontAsk` | `--permission-mode dontAsk` |

Agent biết mode của mình qua thông báo của harness trong ngữ cảnh ([Inference], không phải hợp đồng); không chắc thì bỏ cờ, hook `guard-mcp` chặn lệnh lệch khi đi qua công cụ terminal và nêu cờ đúng trong lý do.

**Trước khi mở.** Làm đúng phần việc của lựa chọn "Duyệt" cho tới trước lúc bắt đầu `plan-execution` (ghi trạng thái duyệt, commit tài liệu đã duyệt nếu luồng đang commit). Tạo hoặc chuyển nhánh thực thi do `plan-execution` ở phiên mới lo.

**Lệnh.** Chỉ chạy `claude <permission-flag>` rồi tới prompt trong nháy kép, không chữ nào xen giữa. `<permission-flag>` lấy từ bảng cờ ở trên; với `default` bỏ cả chỗ đó (kể cả khoảng trắng). Một dòng, chỉ ký tự ASCII in được, không `--model` (`claude` dùng model đã cấu hình), không `-p` (người dùng trả lời thẻ hỏi và G3 trong tab). Prompt viết tiếng Anh vì công cụ terminal từ chối ký tự ngoài ASCII ([Unverified] theo mô tả công cụ của app). Thẻ chạy độc lập:

```powershell
claude <permission-flag> "Use core:plan-execution to execute docs/requests/<yyyy-mm-dd>-<slug>/plan.md"
```

Thẻ của workflow điều phối gọi chính workflow đó, để phần riêng của nó sau cổng (vd kiểm giao diện, chọn reviewer) vẫn chạy:

```powershell
claude <permission-flag> "Use <workflow-id> to continue docs/requests/<yyyy-mm-dd>-<slug>/plan.md after plan approval"
```

G1 cỡ dự án chạy bước viết plan ở phiên mới; thẻ chạy độc lập:

```powershell
claude <permission-flag> "Use engineering:engineering-plan-writing to write the plan for docs/requests/<yyyy-mm-dd>-<slug>/design.md"
```

và thẻ workflow điều phối gọi lại chính workflow đó:

```powershell
claude <permission-flag> "Use <workflow-id> to continue docs/requests/<yyyy-mm-dd>-<slug>/design.md after spec approval"
```

`<workflow-id>` là id đã cài (vd `workflows:workflow-feature`). G1 cỡ thay đổi nhỏ thay `plan.md` bằng `requirement.md` (và `plan approval` bằng `spec approval`); request có `## Bảng part` trỏ thư mục `docs/requests/<yyyy-mm-dd>-<slug>/` để `plan-execution` tự chọn part. Đường dẫn tương đối theo gốc repo, dấu `/`, chỉ gồm `[A-Za-z0-9._/-]`: dấu nháy, `$` hay dấu backtick bị shell mở rộng trong chuỗi nháy kép. Chọn từ thẻ của workflow thì `workflow_result` của phiên này ghi `status: blocked`, `summary` nêu đã giao thực thi cho tab `aip <slug>` và `next_actions[0]` là việc ở tab đó.

**Mở tab.** Có công cụ terminal của app (Claude desktop: `run_in_terminal`, nạp bằng `ToolSearch` nếu là công cụ hoãn; [Unverified] tên và tham số do app đặt, có thể đổi): gọi với `command` là lệnh trên, `cwd` là đường dẫn tuyệt đối gốc repo của phiên này (thư mục làm việc hiện tại, kể cả khi là worktree), `title` là `aip <slug>` (slug bỏ tiền tố ngày). Sau lời gọi, phiên này không chạy `plan-execution`, không ghi ledger, không commit thêm; tin nhắn cuối có link tới tab và dòng `Tiếp theo: <việc người dùng làm ở tab đó>`.

**Bị hook từ chối.** `guard-mcp` chặn lệnh có cờ lệch `permission_mode`: gọi lại đúng một lần với cờ nêu trong lý do (tối đa 2 lần cho một lệnh). Nếu lần hai vẫn bị từ chối, hoặc bị hộp duyệt của app từ chối, thì rơi về **Dự phòng**, không gọi lần thứ ba. Lý do không nêu cờ lệch (vd server nằm trong `mcpDeny`) thì không gọi lại.

**Dự phòng.** Không có công cụ terminal, công cụ hoặc hộp duyệt của app từ chối lệnh, hoặc đường dẫn ngoài tập ký tự trên hay `cwd` có ký tự ngoài ASCII: không gọi (hay gọi lại) công cụ, in một lần khối lệnh (`powershell` trên Windows, `bash` nơi khác) gồm dòng chuyển tới `cwd` ở trên rồi lệnh trên. PowerShell: `Set-Location -LiteralPath '<cwd>'` (`-LiteralPath` vì `[ ]` là wildcard), mỗi dấu nháy đơn trong đường dẫn, kể cả nháy cong `‘` `’` `‚` `‛` (U+2018, U+2019, U+201A, U+201B), viết đôi (vd `''`); bash: `cd '<cwd>'`, mỗi `'` viết thành `'\''`; phiên này cũng không chạy `plan-execution`, và tin nhắn kết thúc bằng dòng `Tiếp theo: chạy lệnh trên trong một tab terminal mới`. [giả định] `claude` có trên PATH và plugin `core` đã cài cho `claude`; thiếu thì tab báo lỗi, người dùng chạy lại sau khi cài.
