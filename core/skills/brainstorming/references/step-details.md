# Brainstorming — chi tiết các bước 9–11

Chi tiết của `SKILL.md` cho builder check, thẻ duyệt brief và bước sau duyệt: đọc khi tới bước 9, 10 hoặc 11. Nguyên văn các bước dưới đây là nguồn đầy đủ; `SKILL.md` chỉ giữ bản tóm tắt.

## Bước 9 — Builder check

9. **Builder check** đọc brief nháp, bằng một subagent mới theo [references/builder-check.md](references/builder-check.md):
   phân kết quả thành 3 nhóm (đã trả lời / nhỏ → **quyết định của agent** / của người dùng), chỉ nhóm cuối đi hỏi, gom
   vào **một tin nhắn**. Đó là **một vòng** hỏi duy nhất của bước kiểm, không chạy lại builder check sau khi nhận trả lời;
   người dùng đã bỏ qua phần hỏi thì không hỏi. Không có công cụ subagent thì tự đọc theo cùng prompt. Rồi **cập nhật
   brief** theo kết quả và chạy
   `node <thư mục skill artifact-templates>/scripts/check-request.mjs docs/requests/<yyyy-mm-dd>-<slug>/`, chỉ
   báo thư mục request lỗi cấu trúc chứ không kiểm nội dung brief, nên tự soát brief theo template (đủ mục, khối `## Định tuyến` đủ khoá, giá trị đúng tập đóng; `route.mjs` ở bước 10 báo giá trị sai) rồi sửa (ngoài repo code thì bỏ lệnh này, ghi "chưa chạy check-request").

## Bước 10 — Kiểm route và thẻ duyệt brief

10. **Kiểm route rồi trình một thẻ duyệt brief.** Chạy
    `node <thư mục skill brainstorming>/scripts/route.mjs <brief.md> <orchestrator>`. `<orchestrator>` là
    `workflows/orchestrator/WORKFLOW.md` trong repo aip, hoặc file `SKILL.md` của skill `workflow-orchestrator` trong bản
    cài; đọc orchestrator qua `route.mjs` là bước máy của skill,
    không tính là đi xem. Không tìm thấy orchestrator, hoặc `route.mjs` thoát 2
    (thiếu đối số hoặc không đọc được file): ghi "chưa kiểm route", báo đường dẫn lỗi cho người dùng và để
    `route-đã-duyệt` trống. Từ JSON `{ chosen, candidates, reason, confidence }` trình **một thẻ duyệt brief**: mở `brief.md` ở pane file rồi hỏi bằng lựa chọn bấm được (Duyệt brief và route đề xuất / Chọn route khác / Sửa brief / Dừng; theo `ask-user.md`; yêu cầu đầu của người dùng nói rõ bằng lời là làm luôn khi chốt xong, vd "rồi làm luôn", "chốt xong thì làm", "làm luôn nếu chốt được", và route là một workflow hoặc skill thì lựa chọn đầu là "Duyệt và chạy `<route>` ngay", và thẻ giữ đúng 4 lựa chọn: Duyệt và chạy `<route>` ngay / Duyệt brief, chưa chạy / Sửa brief hoặc đổi route / Dừng; câu chỉ nhờ nghĩ cùng, hoặc không chắc người dùng có ý đó, thì không đưa lựa chọn này) kèm nội dung gồm: tóm
    tắt brief (kèm các **quyết định của agent**; tính năng người dùng nêu mà brief chỉ làm một phần nêu riêng như câu hỏi của người dùng, không xếp dưới "quyết định của agent"), route đề xuất (`chosen`), hoặc hai ứng viên (`candidates`) để người
    dùng chọn, hoặc "chưa có quy trình phù hợp" kèm gợi ý làm trong phiên, và câu nói rõ người dùng **luôn ghi đè được
    route** (ghi đè sang skill ngoài hai bảng của orchestrator thì gọi thẳng skill đó, không qua orchestrator). Route chọn có risk `high` hoặc `critical` (đọc cột Risk của `## Registry`) thì thẻ này đòi một câu duyệt rõ
    ràng cho route đó, không coi im lặng là đồng ý; câu duyệt này thay xác nhận ở Bước 3 của orchestrator nên chỉ ghi
    `route-đã-duyệt` sau khi có nó.

## Bước 11 — Sau khi người dùng duyệt

11. **Sau khi người dùng duyệt:** ghi `route-đã-duyệt: <id | chưa-có-quy-trình>` và `Trạng thái: approved` vào brief
    (người dùng ghi đè thì ghi route họ chọn). Duyệt brief là **cổng duy nhất** của brainstorm và cũng là duyệt route;
    không mở thêm cổng nào khác. Rồi gợi ý bước kế: gọi `workflow-orchestrator` với brief, hoặc skill đã chọn; route `chưa-có-quy-trình` thì không
    gọi orchestrator (nó chỉ báo lại rồi dừng) mà gợi ý làm việc trong phiên theo brief; **không tự chạy**. Ngoại lệ duy nhất:
    người dùng chọn "Duyệt và chạy `<route>` ngay" thì gọi thẳng workflow hoặc skill đó trong phiên với đường dẫn brief (không qua
    orchestrator, vì thẻ này đã thay xác nhận Bước 3 của nó). Người dùng sửa brief thì cập nhật và trình lại thẻ, không chạy lại builder check.
    Request đã có design và `## Bảng part` (sau khi duyệt plan) có thể chuyển sang chế độ điều phối part: điều kiện và khối bàn giao ở
    [references/orchestrator-handoff.md](references/orchestrator-handoff.md). Bước này không thêm cổng duyệt nào.
