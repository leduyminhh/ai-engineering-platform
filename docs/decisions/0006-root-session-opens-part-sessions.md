# ADR-0006: Phiên gốc tự mở phiên part khi người dùng chọn Phiên riêng

- Trạng thái: Accepted (2026-12-08) — chủ repo chốt; đề xuất ngày 2026-11-10 ở nhánh `fix/plan-execution-root-routing`
- Ngày: 2026-11-10; sửa 2026-11-16 khi merge vào master: giữ cách hỏi trước mỗi nhóm Song song của request [`2026-11-11-ask-execution-mode`](../requests/2026-11-11-ask-execution-mode/design.md), chỉ thêm phần tự mở phiên; sửa mục Bối cảnh 2026-12-09 theo tiền đề đã quan sát (request [`2026-12-08-orchestrator-mode-followup`](../requests/2026-12-08-orchestrator-mode-followup/design.md)), Quyết định và Trạng thái giữ nguyên

Mục Quyết định (đường lui "thẻ một lần bấm") được [ADR-0008](0008-root-blocks-instead-of-one-click-card.md) đề xuất thay; ADR này giữ Accepted cho tới khi ADR-0008 được chốt.

Nguồn quyết định: chạy thử request chia part cho thấy người dùng phải nhắn "Tự mở 3 phiên đi" thì phiên gốc mới mở phiên part; người dùng chốt đảo quyết định cũ.

Liên kết:
- Đảo quyết định cũ: [`2026-10-30-request-parts-aip-workspace/design.md`](../requests/2026-10-30-request-parts-aip-workspace/design.md), mục "Chế độ part" ("aip không tự mở phiên hay agent") và mục Validator (cùng câu). Design đó giữ nguyên; ADR này trỏ ngược.
- Quy tắc hiện hành: `core/skills/plan-execution/references/task-loop.md`, mục "Chế độ part" bước 3, 6, 7 và 10.

## Bối cảnh

- Khi người dùng chọn Phiên riêng cho một nhóm Song song, phiên gốc chỉ in khối bàn giao rồi chờ người dùng dán vào phiên mới. Phiên gốc dừng ở mỗi bước chuyển (mở phiên, mở nhóm kế) và không đi tiếp cho tới khi người dùng nhắn.
- Công cụ `start_session` của app Claude Code cho phép phiên gốc tự mở phiên. Ràng buộc của app đã quan sát ở một lần chạy thật (báo cáo `docs/requests/2026-12-08-aip-run-review/assessment.md`, nhánh `claude/aip-run-review-c7d2ac`): chỉ gọi được trong lượt người dùng gõ; câu trả lời `AskUserQuestion`, `SendMessage` của phiên part và sự kiện tự động khác không tính là lượt đó và bị từ chối. Bản đầu của ADR này ghi ràng buộc là [Unverified] và cho rằng lượt trả lời câu hỏi của nhóm gọi được `start_session`; lần chạy thật cho thấy điều đó sai.

## Các lựa chọn đã cân nhắc

1. **A. Giữ nguyên: phiên gốc chỉ in khối bàn giao, người dùng dán.**
   - Ưu: không phụ thuộc công cụ của app; không có phiên nào mở ngoài ý người dùng.
   - Nhược: người dùng phải nhắn tay ở mỗi nhóm; phiên gốc đứng chờ.
2. **B. Phiên gốc tự mở phiên part trong lượt cho phép, từ chối thì đưa thẻ một lần bấm — chọn.**
   - Ưu: phiên part mở ngay trong lượt người dùng trả lời câu hỏi của nhóm; chỉ tốn thêm một lần bấm khi app từ chối.
   - Nhược: phụ thuộc hành vi của app [Unverified]; thêm phiên do agent mở.
3. **C. Chạy part bằng subagent nền cho mọi request.**
   - Ưu: không cần phiên riêng.
   - Nhược: không có review từng task trong part; đã có sẵn thành khoá `partRunner: subagent`, không thay thế được `session`.

## Quyết định

Chọn B, với phạm vi:
- Chỉ khi người dùng chọn Phiên riêng ở câu hỏi cách chạy part của nhóm. Câu hỏi vẫn hỏi trước mỗi nhóm Song song như master (khoá `partRunner` chỉ xếp thứ tự lựa chọn); ADR này không đổi nhịp hỏi.
- Gọi `start_session` ngay trong lượt người dùng trả lời câu hỏi của nhóm; bị app từ chối thì đưa đúng một thẻ một lần bấm, không hỏi lại cách chạy, không đứng im.
- Thứ tự: đặt `đang làm`, tạo worktree, dựng khối bàn giao rồi mới `start_session`, khối đó làm brief.
- Không nới permission mode: phiên mở ra không cao hơn phiên gốc; app không cho đặt thì để mặc định.
- Sau merge, phiên gốc archive phiên part idle nó đã mở rồi mới dọn worktree; không archive được thì để dọn cuối ở `finish.md`.

## Hệ quả

- Câu "aip không tự mở phiên hay agent" không còn đúng với lựa chọn Phiên riêng; pin test đổi theo.
- Phiên gốc đọc lại Bảng part và ledger mỗi lần được đánh thức rồi tự chọn bước kế.
- Nếu app đổi ràng buộc của `start_session`, đường lui (in khối bàn giao để dán) vẫn dùng được.
- Hành vi của app chưa kiểm chứng ngoài lần chạy thử [Unverified]; Status chuyển Accepted sau khi chủ repo duyệt.
