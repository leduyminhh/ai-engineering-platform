# Kết thúc nhánh — workflow-feature (Bước 7)

Chi tiết Bước 7. Gate, Ràng buộc và Khi fail đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Đầu vào

- **Đầu vào:** nhánh đã qua review cuối + ledger + mục `## Ảnh hưởng spec` của `design.md`

## Hành động

- **Hành động:** gọi skill `branch-finish`, chế độ kết thúc nhánh, và làm theo nó. Đầu ra bước này cần: spec sống `docs/specs/<capability>/spec.md` theo `## Ảnh hưởng spec`; `check-request.mjs`; full suite; `rulings` (Ruling cần người dùng quyết thì nêu riêng ở G3); người dùng duyệt diff cả nhánh và chọn merge local / push + PR / giữ nguyên (mặc định), không merge khi chưa chọn; dọn; `Plan: complete`.

## Ràng buộc

- **Ràng buộc:** G3 hỏi theo tài liệu `ask-user.md` của skill `plan-execution` (mục Tham chiếu của skill đó; bản cài plugin: `core:plan-execution`); ranh giới merge, push, xoá theo skill `branch-finish`; không sửa vùng managed block của `AGENTS.md`/`CLAUDE.md`; không xoá `**Files:**` hay test để tắt cảnh báo của `check-request.mjs`.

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
