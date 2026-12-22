# Brief: Follow-up sau hai request cli-part-session và gate-open-claude-terminal
- Ngày: 2026-12-22
- Trạng thái: approved

## Vấn đề và loại việc
Hai request gần nhất đã chạy xong trên nhánh riêng nhưng còn để lại các finding nhỏ chưa xử lý và một minor pin hoãn. Gom chúng thành một request follow-up nhỏ: sửa 2 minor + 2 nit trong `core/hooks/scripts/guard-mcp.mjs`, tách assert `SKILL.md` ở `test/content/48-ask-execution-mode.pin.mjs`, và ghi giới hạn Q4 của mục 1 vào `docs/specs/workflows/spec.md` (R40) dạng residual risk. Đây là sửa lỗi nhỏ trong repo aip (hook Node, pin tài liệu, spec sống), không sửa project của người dùng.

Danh sách việc (nguồn: audit cuối `.aip/runs/2026-12-21-gate-open-claude-terminal/root/final-audit-1.md`; dòng `minor (deferred)` trong ledger `.aip/runs/2026-12-21-cli-part-session/root/progress.md`):

1. **[security, minor]** `guard-mcp.mjs:42-45` — chỉ xét token đầu là `claude`/`claude.exe`; các dạng bọc shell (`powershell -Command claude`, `start claude`, `cd .; claude`), đường dẫn đầy đủ hay `"claude"` không bị kiểm. Xử lý: ghi residual risk vào R40 (Ranh giới Q4 đã chốt: hook không phải sandbox), không phân tích shell trong request này.
2. **[correctness, minor]** `guard-mcp.mjs:68-72` — hai cờ trái nghĩa (`--dangerously-skip-permissions --permission-mode plan`) bị từ chối nhưng lý do chỉ nêu cờ bypass, thiếu cờ plan, nên agent dễ gọi lại vô ích. Sửa lý do nêu đủ cờ đã thấy (hoặc câu riêng khi hai cờ trái nghĩa), thêm assert vào contract 91.
3. **[correctness, minor]** `guard-mcp.mjs:110-124` — `terminalClaudeMismatch` chạy trước kiểm `mcpDeny`; lệnh vừa lệch cờ vừa bị `mcpDeny` trả lý do về cờ thay vì `mcpDeny`. Sửa: kiểm `mcpDeny` trước mismatch (hoặc bỏ mismatch khi server nằm trong `mcpDeny`), thêm ca contract.
4. **[correctness, nit]** `guard-mcp.mjs:43-51` — tokenizer tách theo khoảng trắng: `--permission-mode default` ở phiên `default` bị từ chối dù tương đương không cờ, và chữ trong prompt có thể bị đọc thành cờ. Sửa cả hai: coi `--permission-mode default` tương đương không cờ, và sau token `claude` dừng quét cờ ở token đầu tiên không bắt đầu bằng `-`; thêm assert vào contract 91 cho cả hai. Cờ đặt sau prompt không được quét (giới hạn ghi trong R40/contract nếu cần).
5. **[readability, nit]** `guard-mcp.mjs:2` — comment đầu file chưa nêu nhánh kiểm cờ `permission_mode` của lệnh `claude` qua terminal. Thêm một mệnh đề.
6. **[test, minor hoãn]** `test/content/48-ask-execution-mode.pin.mjs` dòng khoảng 157 — assert `Chạy theo part` gộp `SKILL.md` + `references/startup-details.md` làm một, nên `SKILL.md` không được khoá riêng. Tách thành hai assert.

## Vì sao bây giờ và thành công trông thế nào
Hai nhánh `feature/cli-part-session` và `feature/gate-open-claude-terminal` đã chạy xong, sạch, đang chờ merge vào `master`. Finding hiện nằm trong ledger/audit nên làm follow-up ngay sau khi hai nhánh merge để không trôi và để base có sẵn pin 48, contract 91, R40 đã đổi.

Thành công: cả 6 mục trên được xử lý trên một nhánh; pin 48 tách assert và khoá riêng `SKILL.md`; contract 91 có ca mới cho mục 2–4; R40 nêu residual risk của giới hạn Q4; `npm test` không thêm ca đỏ so với baseline đo trên nhánh trước khi sửa. Số đo kiểm được nằm ở pin/contract (và `npm test`). Phạm vi chạm cả `docs/specs/workflows/spec.md` và `test/content/48-ask-execution-mode.pin.mjs` ngoài `guard-mcp.mjs`.

## Goal, non-goal, anti-goal
- **Goal:** xử lý đủ 6 mục ở mục "Vấn đề và loại việc", mỗi mục có test/pin/assert tương ứng (trừ mục 1 là ghi tài liệu R40 và mục 5 là comment).
- **Non-goal:** phân tích toán tử shell, đường dẫn đầy đủ, trích token có chuỗi hay đổi Q4 (để request sau nếu cần); mở rộng hook cho lệnh `claude` gõ qua Bash/PowerShell; các residual/giả định chưa kiểm khác (tên mode `auto`/`dontAsk`, agent tự suy mode, payload `permission_mode` của `run_in_terminal`, trial giao thức song song ở CLI, IDE extension); gộp hai nhánh kia vào `master` trong cùng request này.
- **Anti-goal:** nới hoặc bỏ các kiểm `permission_mode`, `mcpDeny`, `start_session` hiện có; làm chậm đường nóng bằng cách đọc cấu hình khi lệnh không phải `claude` qua terminal; sửa hồ sơ request đã đóng (nit về nhãn lịch sử ở `docs/requests/2026-12-18-execute-in-cli/requirement.md` giữ nguyên).

## Hiện trạng và tham khảo đã thấy
- Đã đọc: `core/hooks/scripts/guard-mcp.mjs` (nhánh `gate-open-claude-terminal`, dòng 1–130); `.aip/runs/2026-12-21-gate-open-claude-terminal/root/final-audit-1.md`; `docs/requests/2026-12-21-gate-open-claude-terminal/requirement.md` (trong worktree); `docs/requests/2026-12-21-cli-part-session/design.md` và `plan.md` (trong worktree); `test/content/48-ask-execution-mode.pin.mjs` dòng 145–170; ledger của hai request.
- Đã đọc dòng R40 hiện tại trong `docs/specs/workflows/spec.md` (nhánh gate-open) để biết đoạn về `guard-mcp.mjs`.
- Chưa xem: `test/contract/91-guard-mcp.contract.mjs` (chưa mở), toàn văn R40 và bảng Lịch sử sửa kèm, phiên bản `guard-mcp.mjs` trên `master` sau merge (dự kiến trùng nhánh gate-open), baseline `npm test` sau merge.
- Hai nhánh đang ở worktree `.claude/worktrees/cli-part-session` (HEAD `0f1d91e8`, 12 commit trước master) và `.claude/worktrees/gate-open-claude-terminal` (HEAD `8a7de556`, 5 commit trước master); cả hai sạch.

## Hướng đã cân nhắc
- **A. Dọn finding nhỏ + tách pin 48 (chọn).** Sửa 2 minor + 2 nit trong `guard-mcp.mjs`, tách assert `SKILL.md` ở pin 48, ghi giới hạn Q4 vào R40 dạng residual risk. Đánh đổi: vẫn để lại lỗ hổng dạng bọc shell/đường dẫn đầy đủ, nhưng đúng ranh giới hook (không phải sandbox) và rủi ro thấp; sửa gọn, ít ca biên mới.
- **B. Siết `guard-mcp` triệt để.** Thêm phân tích toán tử shell, đường dẫn đầy đủ, trích token có chuỗi; đổi Q4 và mở rộng contract 91. Loại: parser shell nhiều ca biên, dễ false-positive, lớn hơn nhiều so với finding minor; Q4 đã chốt ranh giới này.
- **C. Chỉ ghi residual, không sửa hook.** Cập nhật R40/requirement cho cả 5 điểm, chỉ tách pin 48. Loại: để lại bug thật (lý do thiếu cờ, thứ tự `mcpDeny`) và tokenizer false-positive; người dùng chọn A.

## Quyết định của agent
- Slug và nơi lưu: `docs/requests/2026-12-22-followup-gate-cli-part/brief.md`.
- Thứ tự làm: merge `feature/cli-part-session` và `feature/gate-open-claude-terminal` vào `master` trước, rồi follow-up bắt đầu từ `master` (người dùng chọn ở thẻ hỏi); chưa merge tại thời điểm brainstorm; brief chỉ ghi phụ thuộc, không tự merge (nếu chưa merge thì chưa bắt tay làm follow-up).
- Route dự kiến `workflow-bugfix` (sửa lỗi nhỏ trong hook/tooling kèm pin, `phạm-vi: code-be` vì repo không có giá trị phạm-vi cho tooling; phạm vi thực tế gồm `guard-mcp.mjs`, spec sống `workflows/spec.md` và pin 48; cùng tiền lệ `2026-12-17-audit-followups`); chưa ghi `route-đã-duyệt` cho tới khi người dùng duyệt brief.
- Mục 1 chỉ ghi residual risk vào R40, không đổi logic bọc shell; mục 4 sửa cả hai hiện tượng: chuẩn hoá `--permission-mode default` tương đương không cờ, và sau token `claude` dừng quét cờ ở token đầu tiên không bắt đầu bằng `-`. Cờ đặt sau prompt không được quét; giới hạn này ghi ở R40/contract nếu cần.
- Mục 2–4 thêm assert/ca vào contract 91 cùng commit sửa; mục 5 thêm một mệnh đề comment đầu file; mục 6 tách một assert thành hai assert (một cho `SKILL.md`, một cho `startup-details.md`).
- Builder check (một subagent mới) nêu 3 câu, không câu nào phải hỏi người dùng: (1) đã merge hai nhánh chưa — đã trả lời trong hội thoại (chưa; follow-up chỉ chạy sau merge); (2) số mục sửa trong `guard-mcp.mjs` và phạm vi gồm R40 + pin 48 — đã sửa câu chữ trong brief; (3) mục 4 sửa cả hai hiện tượng và cách dừng quét — quyết định của agent ở trên.
- Không thêm số pin/contract mới; dùng pin 48 và contract 91 hiện có sau merge. Bump `core` một lần trên nhánh follow-up và `node cli/lib/versions.mjs --lock` sau `npm run build`; R40 sửa trong cùng request nên cập nhật bảng Lịch sử của `spec.md`.

## Cập nhật sau G3 (sự cố i1)
- Luật "dừng quét cờ ở token đầu tiên không bắt đầu bằng `-`" ở mục 4 và phần Quyết định đã được thay trong quá trình sửa: hook tách token hiểu dấu nháy, quét toàn bộ token sau `claude` (kể cả cờ sau prompt), và tách hai cách hiểu `\"` trong nháy kép rồi lấy hợp cờ phát hiện được (bypass = hoặc; mode = các mode đã thấy, bỏ `null` khi có mode). Prompt chứa `\"` đôi khi vẫn bị cách tách backslash-thường đọc nhầm thành cờ (deny oan), hoặc đọc nhầm `--permission-mode <mode trùng phiên cha>` thành cờ thật và cho qua (allow oan, hẹp) — cả hai ghi là residual risk. Nguồn sự thật hiện tại là `docs/specs/workflows/spec.md` (R40) và `test/contract/91-guard-mcp.contract.mjs`; phần mô tả cũ ở trên giữ lại làm lịch sử quyết định ban đầu.
- Nhánh đồng bộ với `master` (core 1.58.0) rồi bump core 1.58.1 cho bản sửa hook này.

## Phần đoán
- [giả định] Hai nhánh `feature/cli-part-session` và `feature/gate-open-claude-terminal` được merge vào `master` trước khi bắt đầu follow-up (người dùng chọn).
- [giả định] `--permission-mode default` tương đương không cờ là hành vi mong muốn; chưa kiểm trên bản `claude` thật của người dùng.
- [giả định] Giới hạn Q4 (dạng bọc shell/đường dẫn đầy đủ không bị kiểm) đủ để ghi residual risk trong R40, không cần sửa logic hook.
- [giả định] Baseline `npm test` sau merge còn 1 ca đỏ có sẵn `test/mode.test.mjs` P4e2 AC1.7 (theo ledger cli-part-session); design sẽ đo lại trước khi sửa.
- [giả định] Contract 91 và pin 48 giữ nguyên số sau merge; không ca nào khác đổi số.
- [giả định] Việc dừng quét cờ ở token đầu tiên không bắt đầu bằng `-` sau `claude` không làm hồi quy ca hiện có của contract 91 (cờ hợp lệ luôn đứng trước prompt); design kiểm lại contract trước khi sửa.

## Định tuyến
loại-việc: bug
phạm-vi: code-be
đầu-ra-mong-đợi: sửa xong 2 minor + 2 nit trong guard-mcp.mjs, tách assert SKILL.md ở pin 48, ghi residual risk Q4 vào R40, kèm contract 91 cập nhật và npm test không thêm ca đỏ
rủi-ro: sửa thứ tự kiểm mcpDeny và tokenizer có thể làm lệch hành vi cấm hiện có nếu ca contract cũ không phủ; ghi residual Q4 sai chỗ hoặc thiếu chữ so với R40
ứng-viên-route: [workflow-bugfix]
route-đã-duyệt: workflow-bugfix
