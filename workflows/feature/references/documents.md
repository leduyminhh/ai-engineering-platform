# Tài liệu — workflow-feature (Bước 3)

Chi tiết Bước 3. Gate, Ràng buộc và Khi fail đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Hành động

- **Hành động:** cỡ "thay đổi nhỏ": session chính tự ghi `requirement.md` theo template, không giao agent, builder check giữ nguyên. Cỡ dự án: `engineering-spec-analyst` ghi `requirement.md` (acceptance criteria đo được, phạm vi, bảng ứng
  viên e2e; AC nêu kết quả số kèm `calc:`) và `design.md` chỉ khi cỡ dự án (2–3 hướng, hướng bị loại); ảnh hưởng kiến trúc thì viết thêm ADR đề
  xuất; thiếu đầu vào thì trả `blocked` + `questions[]`, session chính thử trả lời từ đầu vào đã chốt trước khi hỏi
  người dùng. Người dùng đã chọn tách task ở Bước 2 → đọc `references/task-breakdown.md`, mục Bước 3. Có endpoint
  mới/đổi endpoint cũ: `backend-implementer` chốt/đồng bộ OpenAPI contract trong `docs/contracts/` khi cỡ dự án, khi
  repo đã có contract cho API đó, hoặc khi người dùng chọn có contract ở Bước 2. Cỡ "thay đổi nhỏ" ngoài các trường hợp
  đó mặc định không viết file contract: endpoint, status code và schema nằm trong AC của `requirement.md`. Sau cùng session
  chính chạy builder check (subagent mới đọc tài liệu như người sẽ làm; không có tool subagent thì tự đọc như
  builder): câu của người dùng gom một tin nhắn, câu nhỏ ghi "quyết định của agent"; người dùng đã bỏ qua phần hỏi
  thì không hỏi, nêu nổi bật các quyết định của agent ở checkpoint. Spike giả định (theo `engineering-spec-writing`): giả
  định về công cụ hoặc thư viện mà hướng đã chọn dựa vào và kiểm được bằng một lệnh (vd công cụ codegen có chạy với
  TypeScript/Node của project không: mục "Kiểm tương thích công cụ" của reference `contract-and-codegen` trong
  `frontend-data-integration`) thì kiểm trước checkpoint, chỉ đọc hoặc chạy thử trong thư mục tạm ngoài project: không cài vào
  project, không `npx --yes` hay chạy gói chưa được người dùng duyệt; ghi lệnh và kết quả vào tài liệu; không kiểm được thì giữ
  `[Unverified]` kèm lý do và nêu ở G1 như rủi ro chặn hướng, không chặn việc làm rõ hay viết tài liệu.

## Ràng buộc

- **Ràng buộc:** trình tài liệu để duyệt theo tài liệu `ask-user.md` của skill `plan-execution` (mục Tham chiếu của skill đó) (mở file ở pane rồi hỏi bằng lựa chọn của hàng G1, thẻ workflow điều phối, trong bảng cổng của `plan-execution/references/ask-user.md`; không hỏi suông); agent chỉ ghi trong `docs/`; không code implementation; không đổi kiểu kiến trúc đã chốt; cỡ
  "thay đổi nhỏ" chỉ có `requirement.md`, không có `design.md`; không bịa yêu cầu, phần suy đoán đánh dấu `[giả
  định]`.

## Đầu ra

- **Đầu ra:** `docs/requests/<ngày>-<slug>/requirement.md` (+ `design.md` nếu cỡ dự án; + `tasks.md` nếu người
  dùng chọn tách task); contract OpenAPI cập nhật (hoặc ghi rõ "không có API" / "không có contract: cỡ thay đổi nhỏ");
  ADR đề xuất nếu ảnh hưởng kiến trúc.

## Gate

- **Gate:** acceptance criteria đo được (AC nêu kết quả số có `calc:`; `check-request.mjs` không còn W22); builder check xong và câu của người dùng đã được trả lời; mọi giả định công cụ kiểm được bằng một lệnh đã có kết quả spike trong tài liệu (kiểm theo ranh giới chỉ đọc ở Hành động), hoặc được nêu ở G1 như rủi ro chặn hướng; contract OpenAPI
  hợp lệ hoặc ghi rõ "không có API" / "không có contract: cỡ thay đổi nhỏ"; có ảnh hưởng kiến trúc thì ADR đã viết; có `tasks.md` thì `check-tasks.mjs`
  báo 0 lỗi (không có Node → đạt `breakdown-checklist.md` kiểm thủ công) và Checkpoint 1 của
  `engineering-task-breakdown` đã duyệt; người dùng đã duyệt tài liệu cùng hướng, cỡ việc, phạm vi và bảng ứng viên e2e đã trình ở Bước 2 (G1, tính là duyệt E2).

## Khi fail

- **Khi fail:** acceptance criteria không đo được hoặc agent `blocked` mà session chính không tự trả lời được →
  hỏi người dùng (gom một tin nhắn); contract xung đột với hệ thống hiện có → dừng, hỏi lại người dùng cách xử lý
  breaking change; tài liệu cho thấy hướng hoặc cỡ việc đã chốt sai → quay lại Bước 2.

## Evidence

- **Evidence:** đường dẫn `requirement.md` (+ `design.md`) + trích đoạn acceptance criteria; kết quả builder check
  (số câu theo nhóm đã trả lời/nhỏ/của người dùng); lệnh spike + kết quả cho từng giả định công cụ (hoặc `not_run` kèm lý do); đường dẫn contract (hoặc dòng "không có API") + đường dẫn ADR nếu
  có; có `tasks.md` thì đường dẫn + output `check-tasks.mjs` (dòng tổng + exit code) hoặc kết quả checklist thủ công.

## Đầu vào

- **Đầu vào:** hướng, cỡ việc, phạm vi và các quyết định đã chốt ở Bước 2 (session chính chuyển cho agent; agent không
  hỏi người dùng)
