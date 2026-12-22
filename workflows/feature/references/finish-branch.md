# Kết thúc nhánh — workflow-feature (Bước 7)

Chi tiết Bước 7. Gate, Ràng buộc và Khi fail đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Đầu vào

- **Đầu vào:** nhánh đã qua review cuối + ledger + mục `## Ảnh hưởng spec` của `design.md`

## Hành động

- **Hành động:** theo `finish.md` (của `plan-execution`): cập nhật docs bị ảnh hưởng (README/API docs/ADR/`project-knowledge/`); cập nhật spec
  sống `docs/specs/<capability>/spec.md` theo `## Ảnh hưởng spec` (không ảnh hưởng thì ghi lý do); chạy
  `node <thư mục skill artifact-templates>/scripts/check-request.mjs docs/requests/<ngày>-<slug>/` (kèm `--base <nhánh
  gốc>` để W7 chỉ tính test thêm trong nhánh và W13 kiểm spec sống); bump version/lock theo quy ước dự án nếu cần; chạy full suite của mọi component bị chạm và
  component phụ thuộc, một lần; gom mọi dòng `Ruling:` vào `rulings` (Ruling review cuối gắn nhãn cần người dùng quyết thì nêu riêng trong thẻ G3, kèm lý do); trình diff cả nhánh (G3) để người dùng duyệt, cùng tên nhánh gốc đề xuất (nhiều ứng viên thì hỏi chọn ngay trong tin nhắn G3). Khoá `mergeLocal` bật thì bản trình G3 nêu nhánh gốc và ba commit sẽ tạo (`docs(evolution)`, merge, docs `merged`), duyệt rõ G3 là
  đồng ý merge local, push/PR hỏi riêng một lần sau merge local; thiếu khoá thì đưa
  đúng 3 lựa chọn ngay trong câu hỏi G3: merge local / push + PR / giữ nguyên (mặc định), chọn push + PR là đồng ý push, không hỏi lại. Merge local (theo khoá hoặc lựa chọn tay) dùng chung một cơ chế: cây sạch, `MERGE_HEAD` có sẵn trước checkout → lỗi chặn (không merge, không `--abort`), kiểm `git merge-base --is-ancestor` trước checkout (đã là tổ tiên của nhánh gốc → lỗi chặn, không merge, không commit rỗng), checkout nhánh gốc thất bại → lỗi chặn (không merge, không `--abort`, không dọn), `git merge --no-ff --no-commit`; git từ chối bắt đầu (không `MERGE_HEAD`) → lỗi chặn, không `--abort`; có `MERGE_HEAD`: full suite trên cây đã merge, xanh mới commit merge, đỏ hoặc conflict thì `git merge --abort`; rồi một commit docs đặt `merged` và xoá plan trên nhánh gốc, rồi dọn theo `cleanup`, xem `finish.md`. Ghi `Plan: complete` vào ledger sau khi việc của lựa
  chọn xong.

## Ràng buộc

- **Ràng buộc:** G3 hỏi theo tài liệu `ask-user.md` của skill `plan-execution` (mục Tham chiếu của skill đó; bản cài plugin: `core:plan-execution`) (mở diff cả nhánh ở pane diff rồi hỏi bằng lựa chọn); không sửa vùng managed block của `AGENTS.md`/`CLAUDE.md`; không merge, không push khi người dùng chưa
  chọn (không trả lời → giữ nguyên; `mergeLocal: true` đã là chọn merge local, không khoá nào bật push) và không push lên nhánh protected; không xoá nhánh, amend, squash hay force-push khi
  chưa được xác nhận (ngoại lệ: `cleanup: true` chỉ xoá nhánh đã là tổ tiên của nhánh gốc, theo `finish.md`); không đưa G3 hay 3 lựa chọn khi full suite còn đỏ; không xoá `**Files:**` hay test để tắt cảnh báo của
  `check-request.mjs`.

## Đầu ra

- **Đầu ra:** docs và spec sống cập nhật (hoặc ghi "không ảnh hưởng"), output `check-request.mjs`, kết quả full suite,
  `rulings`, lựa chọn của người dùng cùng việc đã làm theo lựa chọn đó.

## Gate

- **Gate:** docs/spec sống đã cập nhật hoặc ghi "không ảnh hưởng"; `check-request.mjs` không còn cảnh báo chưa xử lý;
  full suite xanh; người dùng đã duyệt diff cả nhánh (G3) và chọn một trong 3 lựa chọn (hoặc `mergeLocal: true` đã gồm lựa chọn merge local).

## Khi fail

- **Khi fail:** full suite đỏ → dừng, sửa trong phạm vi plan rồi chạy lại, tối đa 2 lần, vẫn đỏ → báo `blocked`; không xác định được docs
  nào bị ảnh hưởng → hỏi lại người dùng; người dùng yêu cầu sửa thêm sau khi xem diff → quay lại Bước 5, tối đa 2 lần
  rồi hỏi người dùng.

## Evidence

- **Evidence:** output `check-request.mjs` (số cảnh báo); lệnh full suite + exit code + số liệu; danh sách file docs và
  spec sống đã sửa, hoặc dòng "không ảnh hưởng"; dòng `Plan: complete` trong ledger; lựa chọn của người dùng + hash commit
  đầu/cuối (hoặc đường dẫn PR).
