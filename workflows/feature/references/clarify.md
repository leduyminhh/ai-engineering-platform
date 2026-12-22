# Làm rõ và cỡ việc — workflow-feature (Bước 2)

Chi tiết Bước 2. Gate, Ràng buộc và Khi fail đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Hành động

- **Hành động:** có `brief.md` của request (`docs/requests/<ngày>-<slug>/brief.md`) thì đọc trước: bỏ qua phần brief đã chốt (mục tiêu, phạm vi, hướng đã cân nhắc, quyết định của agent); chỉ hỏi phần brief còn thiếu, vẫn gom vào một tin nhắn. Chạy quy trình làm rõ của skill: cổng "đủ thông tin" (đủ thì không hỏi), lối thoát cho người dùng
  bỏ qua phần hỏi, gom mọi câu còn lại vào một tin nhắn (mỗi câu kèm phương án khuyến nghị; không hỏi từng câu qua nhiều lượt; ca biên theo mục "Rà ca biên" của `clarify-core.md` đi vào tin nhắn gom đó) rồi tóm tắt lại những gì đã hiểu, đề xuất 2–3 hướng kèm 1 khuyến nghị và đánh đổi, xếp
  cỡ việc (việc rõ và nhỏ → không chạy workflow, làm thẳng; thay đổi nhỏ; dự án), tách các request độc lập.
  Xác định phạm vi ảnh hưởng thuộc `backend`, `frontend`, hay `fullstack`; có `brief.md` thì `phạm-vi` của brief ánh xạ `code-be` → backend, `code-fe` → frontend, `fullstack` → fullstack; `phạm-vi` `data` (kể cả khi `route-đã-duyệt` là workflow này) → xử lý như đổi schema ở dòng dưới. Phạm vi cần đổi schema DB
  (bảng/cột/index/migration) → chạy skill `data-db-migration` (chế độ `change`, plugin `data`): kế hoạch C2 ⏸ duyệt cùng G1, migration verify ở C4 trước khi task dùng schema; chưa verify thì dừng
  rồi quay lại feature. Với phạm vi có FE: đánh dấu AC nào là luồng UI đầu-cuối cần e2e, kèm lý do không
  chứng minh được ở tầng unit/integration (bảng luồng → AC → lý do). Phạm vi `frontend`/`fullstack` mà project đích chưa có `project-knowledge/ui-inventory.md`: Bước 2 chỉ đưa đề nghị chạy `frontend-ui-inventory` vào tin nhắn gom, kèm hệ quả khi từ chối (task `FE-UI`/`FE-INT` sẽ dừng ở implementer cho tới khi có inventory) và lưu ý cổng ⏸ của skill vẫn áp dụng (trình bảng tóm tắt, chờ đồng ý rồi mới ghi); đồng ý thì skill chạy ở đầu Bước 3, trên nhánh `feature/<slug>` (không ghi lên nhánh được bảo vệ), xong trước Bước 4. Trong chính tin nhắn gom, hỏi người dùng có tách task
  không (gợi ý có khi phạm vi `fullstack` hoặc ≥ 2 use case); khi người dùng chọn tách task → đọc
  `references/task-breakdown.md`, mục Bước 2 (`tasks.md` được ghi ở Bước 3). Chưa có câu trả lời cho tin nhắn gom →
  chưa sang Bước 3. Bước này không phải cổng duyệt: hướng, cỡ việc, phạm vi và bảng e2e được duyệt cùng tài liệu ở G1
  (Bước 3).

- **Câu Kiểm thử (gate, luồng đầy đủ):** không nằm trong tin nhắn gom; hỏi cùng thẻ G1 ở Bước 3, riêng backend và frontend theo phạm vi đã chốt (`ask-user.md` của `plan-execution`, mục "Câu Kiểm thử theo phía"), với `TDD (Recommended)`, `Không viết test` và `Other` (lý do riêng cho `Không viết test`; không nhập thì lý do ghi sẵn `người dùng chọn không viết test ở gate Kiểm thử (<ngày>)`). Câu vẫn hỏi khi `project-knowledge/quality-bar.md` đã có. Không hỏi ở việc rõ và nhỏ (làm thẳng); câu Kiểm thử không có ở `workflow-bugfix`. Cỡ "thay đổi nhỏ" không có `plan.md`: ghi câu trả lời thành dòng `Kiểm thử:`, hoặc `Kiểm thử BE:`, `Kiểm thử FE:` (giá trị `TDD` hoặc `không viết test`) trong `requirement.md`, session chính chép giá trị của phía task vào dòng `Kiểm thử:` của prompt giao việc. Cỡ dự án: các dòng đó ở `## Quyết định đã chốt` của `design.md`, plan chép sang header cùng tên; thẻ G2 nhắc lại giá trị đã ghi. Tin nhắn gom quá 4 câu thì thứ tự ưu tiên là Q1 > câu Review (`quality-bar-setup.md`).

## Ràng buộc

- **Ràng buộc:** tin nhắn gom hỏi theo tài liệu `ask-user.md` của skill `plan-execution` (mục Tham chiếu của skill đó; bản cài plugin: `core:plan-execution`) (lựa chọn bấm được cho từng câu, phương án khuyến nghị đứng đầu); một tin nhắn gom mọi câu hỏi, không hỏi từng câu; không bịa yêu cầu khi thiếu thông tin — hỏi hoặc đánh dấu `[giả định]`; chưa ghi
  tài liệu ở bước này (Bước 3 ghi); người dùng bỏ qua phần hỏi → agent tự chọn hướng, ghi "quyết định của agent",
  không hỏi thêm; chỉ phân rã task khi người dùng chọn trong tin nhắn gom.

## Đầu ra

- **Đầu ra:** tóm tắt trong chat (kèm tin nhắn gom hoặc ngay sau câu trả lời; duyệt ở G1): hướng đã chọn (kèm hướng bị loại), cỡ việc, phạm vi BE/FE/fullstack,
  bảng ứng viên e2e (nếu có), quyết định có tách task hay không; cỡ "thay đổi nhỏ" có API và repo chưa có contract cho
  API đó thì nêu mặc định không viết file contract, người dùng chọn có thì Bước 3 viết.

## Gate

- **Gate:** mọi câu làm rõ đã được trả lời trong một tin nhắn (hoặc không còn câu nào cần hỏi); phạm vi ∈ {backend, frontend, fullstack}; không đổi schema, hoặc
  migration đã viết và verify qua `data-db-migration`; có FE thì có bảng ứng viên e2e hoặc ghi "không có e2e"; cỡ
  "việc rõ và nhỏ" thì kết thúc workflow tại đây.

## Khi fail

- **Khi fail:** thông tin còn mơ hồ/không đo được sau khi hỏi → hỏi lại người dùng bằng một tin nhắn gom, không hỏi từng câu, không tự suy diễn tiếp; phạm vi
  có đổi schema và migration chưa verify → dừng; chạy `data-db-migration` rồi quay lại.

## Evidence

- **Evidence:** bản tóm tắt đã trình (hướng, cỡ việc, phạm vi, bảng e2e) + câu trả lời của người dùng cho tin nhắn gom (hoặc dòng "không còn câu cần hỏi"), hoặc dòng
  "bỏ qua phần hỏi — quyết định của agent"; đề nghị inventory đã đưa vào tin gom và câu trả lời (đồng ý | từ chối | không áp dụng).

## Đầu vào

- **Đầu vào:** mô tả yêu cầu/user story của người dùng + baseline Bước 1
