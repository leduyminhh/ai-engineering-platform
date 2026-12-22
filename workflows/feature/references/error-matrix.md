# Bảng tình huống lỗi theo bước — workflow-feature

Bổ sung cho bảng "Xử lý lỗi & rollback" trong `WORKFLOW.md`; trường **Khi fail** của từng bước vẫn là nguồn chính.

| Tình huống | Hành động |
|---|---|
| Thông tin còn mơ hồ hoặc người dùng chưa chọn hướng (sau Bước 2 ⏸) | Dừng, hỏi lại người dùng từng câu, không tự suy diễn; người dùng đã bỏ qua phần hỏi thì ghi "quyết định của agent" |
| Acceptance criteria không đo được hoặc agent `blocked` (sau Bước 3 ⏸) | Session chính thử trả lời từ đầu vào đã chốt; không được thì hỏi người dùng, gom một tin nhắn |
| Chưa rõ có API hay contract xung đột (sau Bước 3 ⏸) | Dừng, hỏi lại người dùng cách xử lý breaking change |
| `check-request.mjs` còn cảnh báo ngoài W9 (Bước 4 ⏸) | Sửa `plan.md`; lỗi ở tài liệu → quay lại Bước 3; không xoá `**Files:**`/test để tắt cảnh báo |
| e2e thiếu BE/DB test (Bước 5, task `E2E`) | Ghi `not_run` + lý do vào `remaining_risks`; không tự dựng hạ tầng |
| Task TDD `có` thiếu `tdd.red` hoặc `tdd.green` (Bước 5) | Coi là đầu ra hỏng: giao lại cho chính agent, tối đa 2 lần rồi hỏi người dùng |
| Hết 3 vòng sửa mà task còn finding mở (Bước 5) | Session chính phán từng finding, ghi `Ruling:` và chạy tiếp; thuộc loại dừng của `plan-execution` (không đảo ngược, bảo mật, tác động ngoài repo, schema DB, plan hỏng, đổi AC đã duyệt) thì hỏi người dùng |
| Mất BASE hoặc ledger sau khi compact (Bước 5) | Lấy `<b>` của dòng `Task <n-1>: complete` gần nhất trong ledger, đối chiếu `git log`; làm tiếp từ task chưa `complete` |
| Còn `blocker` sau một lần sửa và một re-review (Bước 6) | Quay lại Bước 5 thêm task sửa, tối đa 2 lần rồi hỏi người dùng; không mở làn sửa thứ hai |
| Full suite đỏ (Bước 7 ⏸) | Dừng, không đưa G3 hay 3 lựa chọn, không merge dù `mergeLocal: true`; sửa trong phạm vi plan rồi chạy lại, tối đa 2 lần, vẫn đỏ → báo `blocked` |
| Merge local (theo khoá `mergeLocal` hoặc lựa chọn tay): cây bẩn, nhánh feature đã là tổ tiên của nhánh gốc, git từ chối bắt đầu merge, conflict hoặc suite đỏ trên cây đã merge (Bước 7 ⏸) | Lỗi chặn: cây bẩn thì không checkout; `MERGE_HEAD` có sẵn trước checkout thì không checkout, không merge, không `--abort`; tổ tiên thì không merge, không commit rỗng, người dùng quyết `merged` và xoá plan; git từ chối bắt đầu thì không `--abort` (không có merge để abort); conflict hoặc đỏ khi có `MERGE_HEAD` thì `git merge --abort` (nhánh gốc giữ nguyên); dừng, báo người dùng, không dọn |
| Checkout nhánh gốc thất bại khi merge local (vd nhánh gốc đang được worktree khác giữ, Bước 7 ⏸) | Lỗi chặn: không `git merge`, không `--abort`, không dọn; báo tên nhánh gốc và nơi đang giữ nó (`git worktree list`); người dùng merge ở worktree đó hoặc chọn nhánh gốc khác |
| Người dùng không duyệt diff cả nhánh (Bước 7 ⏸) | Không merge, không push; giữ nguyên nhánh, quay lại Bước 5 với task sửa theo yêu cầu (tối đa 2 lần) |

## Bảng tình huống lỗi trong thân workflow (bản đầy đủ)

Các dòng của bảng "Xử lý lỗi & rollback" trước khi rút gọn `WORKFLOW.md`.

| Tình huống | Hành động |
|---|---|
| Baseline đỏ (Bước 1) | Dừng `blocked`, không tiếp tục trên baseline đỏ; đề xuất workflow-bugfix (bugfix: báo người dùng) |
| Build/test đỏ hoặc finding review trong một task (Bước 5) | Vòng sửa của task: tối đa 3 vòng, vòng 3 agent mới chạy opus, rồi `Ruling:`; không xoá/nới test |
| `agent_result` hỏng (Bước 5) | Giao lại cho chính agent đó, tối đa 2 lần rồi hỏi người dùng |
| Yêu cầu mơ hồ (Bước 2–3) | Dừng, gom mọi câu hỏi vào một tin nhắn rồi hỏi người dùng (cả Bước 2 lẫn builder check) |
| Việc rõ và nhỏ (Bước 2) | Không chạy workflow; làm thẳng và báo người dùng |
| `check-request.mjs` còn cảnh báo ngoài W9 và W11 của `thêm` (Bước 4) | Sửa `plan.md`; lỗi ở tài liệu → quay lại Bước 3, tối đa 2 lần rồi hỏi người dùng |
| Finding `blocker` trong phạm vi sau review cuối (Bước 6; ngoài AC đã có `Ruling:` thì trình ở Bước 7) | Một lần sửa + một re-review; vẫn còn → quay lại Bước 5, tối đa 2 lần rồi hỏi người dùng |
| Full suite đỏ (Bước 7) | Dừng, không đưa G3 hay 3 lựa chọn (và không merge dù `mergeLocal: true`); sửa trong phạm vi plan rồi chạy lại, tối đa 2 lần, vẫn đỏ → báo `blocked` |
| Merge local (theo khoá `mergeLocal` hoặc lựa chọn tay): cây bẩn, nhánh feature đã là tổ tiên của nhánh gốc, checkout nhánh gốc thất bại, git từ chối bắt đầu merge, conflict hoặc suite đỏ trên cây đã merge (Bước 7) | Lỗi chặn: cây bẩn thì không checkout; `MERGE_HEAD` có sẵn trước checkout thì không checkout, không merge, không `--abort`; checkout nhánh gốc thất bại (vd worktree khác giữ nhánh gốc) thì không `git merge`, không `--abort`, không dọn, báo tên nhánh gốc và nơi giữ nó (`git worktree list`), người dùng merge ở worktree đó hoặc chọn nhánh gốc khác; tổ tiên thì không merge, không commit rỗng, người dùng quyết `merged` và xoá plan; git từ chối bắt đầu thì không `--abort` (không có merge để abort); conflict hoặc đỏ khi có `MERGE_HEAD` thì `git merge --abort` (nhánh gốc giữ nguyên); dừng, báo người dùng, không dọn |
| Không có công cụ trình duyệt hoặc không dựng được môi trường khi kiểm giao diện thật (Bước 5) | Ghi `ui-check.md` với `Trạng thái: not_run — <lý do>` và `not_run` kèm `reason` vào `remaining_risks`, không dừng, không hỏi; tiếp Bước 6 |
| Phạm vi có đổi schema DB (Bước 2) | Chạy skill `data-db-migration` (chế độ change); migration chưa verify → dừng, rồi quay lại feature |
