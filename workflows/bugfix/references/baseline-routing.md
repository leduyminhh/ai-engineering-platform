# Baseline và đối chiếu route — workflow-bugfix (Bước 1)

Chi tiết Bước 1. Hành động, Ràng buộc, Khi fail và Evidence đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Hành động

- **Hành động:** trước mọi việc khác, gọi skill `plan-execution` (bản cài plugin: `core:plan-execution`) bằng công cụ gọi skill để có `ask-user.md` cho các câu hỏi duyệt ở Bước 5 và Bước 9, không hỏi theo trí nhớ; nạp ở đây không chạy vòng task. Có `brief.md` của request (do orchestrator truyền đường dẫn, hoặc `docs/requests/<ngày>-<slug>/brief.md`) thì, trước baseline, đối chiếu `loại-việc` và `phạm-vi` của brief với hàng `workflow-bugfix` trong Registry của `workflows/orchestrator/WORKFLOW.md` (bản cài: `SKILL.md` của skill `workflow-orchestrator`; không có orchestrator thì bỏ qua phần đối chiếu Registry, chỉ dùng việc thật) (đọc từ bảng, không chép giá trị). Sau đó chạy build và test của vùng nghi ngờ theo lệnh của project; ghi số mốc (lệnh, exit code, số test
  pass/fail) làm baseline cho các bước sau. Sau baseline, đọc vùng nghi ngờ: nếu việc thật là thêm hành vi mới thay vì sửa lỗi thì không khớp `workflow-bugfix`.

## Ràng buộc

- **Ràng buộc:** brief `Trạng thái: approved` có `route-đã-duyệt` trùng workflow này (người dùng đã duyệt hoặc ghi đè route) thì không trả `misrouted` chỉ vì `loại-việc` hay `phạm-vi` của brief, chỉ khi việc thật mâu thuẫn rõ với route (vd việc thật là thêm hành vi mới thay vì sửa lỗi); chỉ chạy build/test cục bộ; không chạy lệnh tác động môi trường; không sửa code để làm xanh.

## Khi fail

- **Khi fail:** brief lệch route (`loại-việc` hoặc `phạm-vi` không khớp hàng này, trừ khi `route-đã-duyệt` trùng workflow này, xem Ràng buộc) → dừng, trả `workflow_result` với `status: misrouted`, `summary` nêu lý do, `next_actions` nêu route gợi ý; không chạy baseline, không làm tiếp. Build đỏ, hoặc test đỏ ngoài vùng bug → dừng `blocked`, báo người dùng; không sửa lẫn hai lỗi. Chỉ khi build xanh mà đọc vùng nghi ngờ thấy việc thật là thêm hành vi mới thay vì sửa lỗi (trừ khi `route-đã-duyệt` trùng workflow này, xem Ràng buộc) → `misrouted` như trên.

## Evidence

- **Evidence:** lệnh build/test + exit code + số liệu pass/fail. Với brief: dòng so khớp `loại-việc` và `phạm-vi`, kết luận (khớp, hoặc `misrouted` kèm lý do); khi dừng trước baseline, baseline ghi `status: not_run`, `reason: misrouted`.
