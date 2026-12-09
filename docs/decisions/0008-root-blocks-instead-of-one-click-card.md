# ADR-0008: Phiên gốc ghi Blocked khi start_session bị từ chối, không đưa thẻ một lần bấm

- Trạng thái: Proposed
- Ngày: 2026-12-09
- Người quyết định: chủ repo chốt Status; đề xuất thay mục Quyết định của [ADR-0006](0006-root-session-opens-part-sessions.md)

## Bối cảnh và vấn đề

ADR-0006 (Accepted) chọn phương án B: phiên gốc gọi `start_session` ngay trong lượt người dùng trả lời câu hỏi của nhóm, "bị app từ chối thì đưa đúng một thẻ một lần bấm". Mục Bối cảnh của ADR đó đã được sửa ngày 2026-12-09 theo điều đã quan sát ở một lần chạy thật (báo cáo `docs/requests/2026-12-08-aip-run-review/assessment.md`): `start_session` chỉ gọi được trong lượt người dùng gõ; câu trả lời `AskUserQuestion`, `SendMessage` của phiên part và sự kiện tự động khác bị từ chối. Mục Quyết định và phương án B vẫn giữ chữ cũ, nên hai mục mâu thuẫn nhau: lượt trả lời câu hỏi của nhóm chính là lượt bị từ chối, và lần chạy thật không cho thấy đường lui "thẻ một lần bấm" nào chạy được.

`task-loop.md` bước 3 và `orchestrator.md` mục "Mở phiên part" đã làm theo điều quan sát (ghi `Blocked:`, báo một lần), nên tài liệu quyết định đang lệch tài liệu thi hành. Request: [`2026-12-09-orchestrator-followup-fixes`](../requests/2026-12-09-orchestrator-followup-fixes/design.md); điểm mở gốc: mục "Minor đã phân loại" của [`2026-12-08-orchestrator-mode-followup`](../requests/2026-12-08-orchestrator-mode-followup/design.md).

## Yếu tố quyết định

- Quyết định phải khớp ràng buộc đã quan sát của app, không dựa vào hành vi chưa kiểm.
- Người dùng không bị buộc nhắn lặp hay đoán phải làm gì.
- Không nới quyền và không mở phiên ngoài ý người dùng.
- Giữ được review từng task trong part (loại trừ việc đẩy mọi part sang `subagent`).
- Không đổi lại phần ADR-0006 vẫn đúng: chỉ mở phiên khi người dùng chọn Phiên riêng, hỏi cách chạy trước mỗi nhóm Song song, thứ tự `đang làm` → worktree → khối bàn giao → `start_session`, archive phiên idle sau merge.

## Các phương án

1. **A. Giữ nguyên ADR-0006: bị từ chối thì đưa thẻ một lần bấm.**
   - Ưu: người dùng chỉ bấm một lần.
   - Nhược: [Inference] lượt dựng thẻ cũng không phải lượt người dùng gõ nên chưa chắc thẻ chạy được `start_session`; lần chạy thật không ghi nhận thẻ nào được bấm thành công; ADR tiếp tục mô tả điều chưa kiểm chứng. Đã loại theo quyết định của người dùng.
2. **B. Chờ lượt người dùng kế tiếp rồi tự mở, không báo gì.**
   - Ưu: không có bước thủ công.
   - Nhược: người dùng không biết phiên đang chờ họ nhắn; ledger không ghi lý do nên phiên gốc đọc lại thấy part `chưa làm` mà không rõ vì sao. Đã loại.
3. **C. Đổi mọi part sang `subagent` khi `start_session` bị từ chối.**
   - Ưu: không phụ thuộc quyền mở phiên.
   - Nhược: mất review từng task trong part, đổi cách chạy người dùng đã chọn mà không hỏi; đã bị loại ở ADR-0006. Đã loại.
4. **D. Ghi `Blocked:` vào ledger `root/` và báo người dùng một lần — chọn.**
   - Ưu: khớp điều quan sát; lý do (chờ lượt người dùng) nằm trong file nên phiên gốc đọc lại vẫn biết; không có bước nào dựa vào hành vi chưa kiểm.
   - Nhược: người dùng phải nhắn một dòng để phiên gốc mở tiếp.

## Kết quả quyết định

Chọn D. Thay mục Quyết định của ADR-0006 ở đúng một điểm:

- Phiên gốc gọi `start_session` cho mọi part `open_now` trong cùng lượt người dùng gõ (lượt chọn cách chạy ở thẻ sau G2).
- Bị app từ chối (lượt do `AskUserQuestion`, `SendMessage` hay sự kiện khởi động): ghi `Blocked:` với lý do chờ lượt người dùng vào ledger `root/`, báo người dùng một lần, không nhắn lặp, không hỏi lại cách chạy và không có thẻ một lần bấm. Part trong `park_until` đã được mở sẵn từ lượt người dùng gõ và kích hoạt bằng `SendMessage`.
- Chỉ đưa khối bàn giao để người dùng dán khi môi trường không có công cụ mở phiên.

Mọi điểm khác của ADR-0006 giữ nguyên.

### Hệ quả

- Tốt, vì ADR khớp `task-loop.md` bước 3 và `orchestrator.md` mục "Mở phiên part".
- Tốt, vì không còn mô tả đường lui mà app không cho làm.
- Xấu, vì người dùng nhắn thêm một dòng khi lượt đầu bị từ chối; chấp nhận được vì app không cho cách nào khác.
- Khi ADR-0008 được chốt Accepted: đổi Status của ADR-0006 thành `Superseded by ADR-0008`. Chưa đổi lúc này.

### Xác nhận

`test/content/orchestrator-session-docs.pin.mjs` kiểm ADR-0008 Proposed có `Blocked:` và các phương án đã loại, ADR-0006 trỏ tới ADR-0008 và còn Accepted. Hành vi của app vẫn dựa vào lần chạy thật duy nhất; trial thật AC1.1 và AC1.2 của follow-up trước chưa chạy.
