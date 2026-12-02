# Baseline và đối chiếu route — workflow-feature (Bước 1)

Chi tiết Bước 1. Gate, Ràng buộc và Khi fail đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Hành động

- **Hành động:** trước mọi việc khác, gọi skill `plan-execution` (bản cài plugin: `core:plan-execution`) bằng công cụ gọi skill, với mọi cỡ việc kể cả "thay đổi nhỏ": các cổng từ Bước 2 hỏi theo `ask-user.md` và Bước 5 chạy theo `task-loop.md` của skill đó, nên không làm theo trí nhớ; nạp ở đây chưa bắt đầu vòng task. Có `brief.md` của request (do orchestrator truyền đường dẫn, hoặc `docs/requests/<ngày>-<slug>/brief.md`) thì, trước baseline, đối chiếu `loại-việc` và `phạm-vi` của brief với hàng `workflow-feature` trong Registry của `workflows/orchestrator/WORKFLOW.md` (bản cài: `SKILL.md` của skill `workflow-orchestrator`; không có orchestrator thì bỏ qua phần đối chiếu Registry, chỉ dùng việc thật) (đọc từ bảng, không chép giá trị). Sau đó chạy build và test của vùng sẽ đụng theo lệnh của project; ghi số mốc (lệnh, exit code, số test
  pass/fail) làm baseline cho các bước sau. Sau baseline, đọc vùng code: nếu việc thật chỉ là sửa lỗi hành vi đã có thì không khớp `workflow-feature`.

## Ràng buộc

- **Ràng buộc:** brief `Trạng thái: approved` có `route-đã-duyệt` trùng workflow này (người dùng đã duyệt hoặc ghi đè route) thì không trả `misrouted` chỉ vì `loại-việc` hay `phạm-vi` của brief, chỉ khi việc thật mâu thuẫn rõ với route (vd việc thật là sửa lỗi hành vi có sẵn); chỉ chạy build/test cục bộ; không chạy lệnh tác động môi trường; không sửa code để làm xanh.

## Gate

- **Gate:** build/test xanh (exit code 0) và số mốc đã ghi; session chính không có công cụ chạy lệnh thì xem Khi fail (không chặn Bước 2–4, vẫn đòi đã đo trước Bước 5).

## Khi fail

- **Khi fail:** session chính không có công cụ chạy lệnh (shell) → không dừng: ghi baseline `status: not_run`, `reason: no_shell` (điều người dùng tự báo như "đã chạy npm test, exit 0" ghi kèm `[giả định]`), làm tiếp Bước 2–4 (chỉ làm rõ và ghi tài liệu, không sửa code); đo baseline qua subagent có shell hoặc người dùng chạy lệnh trước Bước 5; tới Bước 5 vẫn chưa đo được → dừng `blocked`. Brief lệch route (`loại-việc` hoặc `phạm-vi` không khớp hàng này, trừ khi `route-đã-duyệt` trùng workflow này, xem Ràng buộc) → dừng, trả `workflow_result` với `status: misrouted`, `summary` nêu lý do, `next_actions` nêu route gợi ý; không chạy baseline, không làm tiếp. Baseline đỏ → dừng `blocked`, đề xuất `workflow-bugfix`; không implement trên baseline đỏ. Chỉ khi baseline xanh mà đọc vùng code thấy việc thật chỉ là sửa lỗi hành vi đã có (trừ khi `route-đã-duyệt` trùng workflow này, xem Ràng buộc) → `misrouted` như trên.

## Evidence

- **Evidence:** lệnh build/test + exit code + số liệu pass/fail. Với brief: dòng so khớp `loại-việc` và `phạm-vi`, kết luận (khớp, hoặc `misrouted` kèm lý do); khi dừng trước baseline, baseline ghi `status: not_run`, `reason: misrouted`.

## Đầu vào

- **Đầu vào:** yêu cầu tính năng của người dùng

## Đầu ra

- **Đầu ra:** baseline build/test (lệnh + exit code + số liệu).
