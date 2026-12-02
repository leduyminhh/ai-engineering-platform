# Kiểm giao diện thật — workflow-feature (Bước 5)

Một lượt sau khi mọi task `complete` và trước Bước 6; gate, ràng buộc và Khi fail của lượt này nằm trong `references/task-loop.md`.

## Kiểm giao diện thật

  **Kiểm giao diện thật** (một lần, sau khi mọi task `complete` và trước Bước 6): áp dụng khi phạm vi `frontend` hoặc `fullstack` và có ít nhất một AC kiểm được trên màn hình; phạm vi có FE mà không có AC như vậy thì ghi `bỏ qua kiểm giao diện: <lý do>` vào ledger và Evidence; phạm vi chỉ backend không cần dòng nào. Request chia part: lượt kiểm chạy sau khi mọi part `merged <hash>` hoặc `bỏ`, `<part>` là `root`.
  Session chính giao một subagent (`general-purpose`, `model: sonnet`) nạp skill `frontend-manual-check` ở chế độ nhúng (không chờ duyệt runbook thêm, vì AC đã duyệt ở G1) kèm danh sách AC, đường dẫn mockup hoặc thiết kế (nếu có), lệnh dựng môi trường local/test theo README hoặc `project-knowledge/`, và đường dẫn ghi.
  Subagent lập runbook từ các AC có UI, chạy walkthrough, chụp ảnh từng trạng thái loading, rỗng, lỗi, thành công, đối chiếu mockup, thử `Tab` sau mỗi lần tải lại hoặc đổi nội dung tại chỗ, rồi ghi `docs/requests/<ngày>-<slug>/ui-check.md` (runbook, kết quả, bảng `## Đối chiếu mockup`); ảnh lưu ở `.aip/runs/<request>/<part>/ui-check/` (ngoài git) tính từ gốc repo chính: session chính truyền đường dẫn tuyệt đối cho subagent, vì trong worktree `.aip/` không bị git bỏ qua (chỉ gốc repo chính có `.aip/.gitignore`).
  Không có công cụ trình duyệt hoặc không dựng được môi trường thì lượt vẫn ghi `ui-check.md` với dòng `Trạng thái: not_run — <lý do>` (các bước `chưa kiểm`) và ghi `not_run` kèm `reason` vào `remaining_risks`, không chặn Bước 6 và không hỏi người dùng. Không có tool subagent thì session chính tự chạy theo skill.
  Session chính commit `ui-check.md` trên `feature/<slug>` qua `git-workflow`; subagent không commit và không sửa code.
