# Review cuối — workflow-feature (Bước 6)

Chi tiết Bước 6. Gate, Ràng buộc và Khi fail đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Đầu vào

- **Đầu vào:** toàn nhánh `MERGE_BASE..HEAD` (gom bằng `plan-execution` `scripts/review-package.mjs <MERGE_BASE> <HEAD> --plan <plan.md>`), Review Focus
  của `plan.md`, các dòng `Ruling:` (gom bằng `plan-execution` `scripts/ledger.mjs <plan.md> --rulings`, kèm cờ và lệnh chạy lại) và `minor (deferred)` trong ledger, contract (nếu có), `ui-check.md` của Bước 5 (nếu có)

## Hành động

- **Hành động:** theo mẫu `final-review.md` của `plan-execution`: reviewer tìm lỗi mà review từng task không
  thấy (tích hợp giữa các task, interface lệch tên/kiểu, hồi quy, phần plan hứa mà không ai làm, từng mục Review Focus
  có test phủ thật không) và xét từng `Ruling:` (đối chiếu lý do với code, chạy lại lệnh `chạy lại:` chỉ đọc); `engineering-quality-auditor` chạy quality/security gate (chỉ ở bước
  này, không chạy theo task); validate lại từng finding (đọc `file:line`, loại finding không tái lập được). Phạm vi có
  API (Bước 3 có contract): reviewer đối chiếu endpoint/DTO thực tế với contract (thiếu/thừa field, kiểu sai, endpoint
  lệch — drift contract↔code); đường một lượt (`task-size.md` của `plan-execution`) thì review cuối là lượt gộp (một subagent `opus`, thay hai reviewer); auditor kiểm authorization của endpoint mới/đổi (kiểm quyền theo vai trò/chủ sở hữu tài
  nguyên, không lộ dữ liệu người khác) và input validation (ràng buộc schema contract được thực thi ở server). Sau đó
  đúng một lần sửa cho toàn bộ finding `blocker`/`major` trong phạm vi (một dispatch, `model: opus`) và một re-review có phạm vi; không
  có làn sửa thứ hai. Có `ui-check.md`: reviewer frontend đọc từng FAIL và xếp severity theo thang của `frontend-code-review` (walkthrough chỉ gán PASS hoặc FAIL); FAIL `blocker`/`major` trong phạm vi vào đúng một lần sửa nêu trên; sau lượt sửa đó chạy lại các bước FAIL đó đúng một lần (tối đa một lần, cùng cách chạy như Bước 5) và ghi kết quả vào Evidence. FAIL còn lại sau lần chạy lại thì ghi vào `remaining_risks` để trình ở Bước 7 (G3); vòng quay lại Bước 5 vì finding khác không chạy lại lượt kiểm.

## Ràng buộc

- **Ràng buộc:** reviewer và auditor chỉ đọc, không tự sửa code; mọi finding phải có `file:line` + evidence quan sát
  được; không lặp lại vòng sửa — phần còn lại trình người dùng ở Bước 7.

## Đầu ra

- **Đầu ra:** danh sách finding theo severity (contract đầu ra, `core:principles`), `ruling_review[]`, kết quả re-review.

## Gate

- **Gate:** 0 finding `blocker` trong phạm vi; có contract thì 0 drift contract↔code; finding `major` đã sửa, hoặc ghi vào
  `remaining_risks`/`Ruling:` để người dùng quyết ở Bước 7; `blocker`/`major` ngoài AC đã có `Ruling:` cũng trình ở Bước 7 (G3).

## Khi fail

- **Khi fail:** còn finding `blocker` trong phạm vi sau một lần sửa và một re-review → quay lại Bước 5 thêm task sửa, tối đa 2 lần rồi
  hỏi người dùng; drift mà lỗi nằm ở contract → quay lại Bước 3; `Ruling:` hay finding chạm loại dừng của
  `plan-execution` (không đảo ngược, bảo mật, tác động ngoài repo, schema DB, đổi AC đã duyệt) → hỏi người dùng.

## Evidence

- **Evidence:** danh sách finding (severity/category/location/evidence/confidence) + số finding còn lại sau lượt sửa;
  `ruling_review[]`; có contract: bảng đối chiếu contract↔code; có `ui-check.md`: kết quả chạy lại các bước FAIL.

## Thực hiện

- **Thực hiện:** agent `backend-reviewer` ∥ agent `frontend-reviewer` (chỉ phía có đụng; reviewer chạy `model: opus`) ∥ agent
  `engineering-quality-auditor` (model mặc định). Diff toàn nhánh không chạm backend hay frontend thì `general-purpose`
  `model: opus` thay hai reviewer đó.
