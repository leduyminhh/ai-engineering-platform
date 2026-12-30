# Root cause — workflow-bugfix (Bước 5 ⏸)

Chi tiết Bước 5. Hành động, Ràng buộc, Đầu ra, Gate, Khi fail và Evidence đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Hành động

- **Hành động:** phát biểu một giả thuyết "X là nguyên nhân vì Y" kèm cách kiểm (quan sát hoặc phép đo nào xác
  nhận/bác bỏ nó); xây dựng chuỗi nhân quả từ evidence tới hành vi lỗi quan sát được, truy ngược từ chỗ nổ lỗi
  từng cấp (giá trị này do ai gọi/truyền vào) tới nguồn; đối chiếu lý do đỏ của test Bước 3 với root cause đã
  nêu; trình bày cho người dùng để xác nhận trước khi fix. Pha 1–3 và cách truy ngược: skill `engineering-debugging` (khi skill đã cài); không làm pha 4 của skill ở bước này, việc sửa nằm ở Bước 6.
- **Biến thể cùng gốc:** khi nguyên nhân gốc đã có evidence, rút mẫu lỗi từ nguyên nhân đó, tìm trong repo (chỉ đọc) và
  phân loại từng chỗ kèm `file:line`. Trình cùng lượt xác nhận root cause để người dùng quyết: sửa trong lần này hay để
  follow-up. Chỗ để follow-up ghi kèm `file:line` ở `remaining_risks` của report cuối. Không thấy thì ghi phạm vi đã tìm.
  Cách tìm rộng dần: tài liệu `variant-search.md` của skill `engineering-debugging` (khi skill đã cài).
- **Biến thể chọn sửa:** thêm file của chỗ đó vào danh sách file được sửa; phía (BE/FE) của chỗ đó chưa có trong
  danh sách phía có lỗi của Bước 2 thì ghi bổ sung vào Đầu ra Bước 2, để Bước 3 và 6–8 giao agent theo danh sách đã bổ sung.
  Quay lại Bước 3 thêm test đỏ đúng lý do cho chỗ đó; chỉ tái hiện thủ công được thì ghi bước tái hiện, như Bước 3 đã cho
  phép. Test hoặc bước tái hiện này thuộc failing test của Bước 3, nên oracle Bước 6 gồm cả chỗ đó. Sau đó đi tiếp Bước 4
  rồi cổng Bước 5 chạy lại: nêu test đỏ (hoặc bước tái hiện) của biến thể để người dùng xác nhận; root cause và lựa chọn đã
  xác nhận không bàn lại, trừ khi lý do đỏ lệch root cause. Thẻ xác nhận lần đầu nêu kết quả kỳ vọng của từng chỗ và cỡ
  nếu chọn sửa các chỗ đó (theo `small.md`).

## Ràng buộc

- **Ràng buộc:** câu hỏi duyệt ở bước này hỏi theo tài liệu `ask-user.md` của skill `plan-execution` (mục Tham chiếu của skill đó; bản cài plugin: `core:plan-execution`): mở file hoặc diff cần duyệt ở pane rồi hỏi bằng lựa chọn bấm được (hướng khuyến nghị đứng đầu), không hỏi suông; không kết luận root cause khi evidence chưa đủ khớp; không suy diễn nguyên nhân không có
  evidence hỗ trợ; không dừng ở chỗ lỗi nổ khi nguồn nằm ở nơi khác; thay đổi thử khi kiểm giả thuyết phải hoàn tác trước
  khi trình người dùng. Bug nhỏ, nguyên nhân thấy ngay từ `git show`/`git diff`, hoặc test đã đỏ sẵn đều không phải lý do bỏ hay gộp bước này: được trình ngắn (một giả thuyết, chuỗi nhân quả, evidence) nhưng vẫn trình và hỏi. Không có công cụ hỏi có lựa chọn (`AskUserQuestion` không có, `ToolSearch` không nạp được, hoặc lời gọi không trả về câu trả lời của người dùng): in danh sách đánh số kèm lựa chọn khuyến nghị theo `ask-user.md` quy tắc 4, kết thúc lượt bằng `workflow_result` có `status: blocked` và câu hỏi ở `next_actions`; không sửa code; chỉ câu trả lời của người dùng ở lượt sau mở Bước 6 (thông báo hệ thống không tính).

## Đầu ra

- **Đầu ra:** giải thích root cause, có trích dẫn evidence; **danh sách file/module được sửa** suy từ chuỗi nhân
  quả, gồm nguồn (không chỉ chỗ nổ lỗi) — đầu vào cho Bước 6; người dùng xác nhận cùng root cause.

## Gate

- **Gate:** giải thích nhân quả khớp evidence, lý do đỏ của test Bước 3 khớp root cause, người dùng đồng ý; có
  danh sách file được sửa; `git status --porcelain` khớp mốc ghi ở đầu Bước 4 (không còn thay đổi thử).

## Khi fail

- **Khi fail:** người dùng không đồng ý root cause → quay lại Bước 4 thu thêm evidence hoặc xem lại giả
  thuyết; lý do đỏ của test Bước 3 lệch root cause (test đỏ vì triệu chứng hoặc lỗi khác) → quay lại Bước 3 sửa
  test; người dùng chọn sửa biến thể chưa có test đỏ hoặc bước tái hiện → quay lại Bước 3 thêm (mục Hành động, "Biến thể
  chọn sửa").

## Evidence

- **Evidence:** đoạn giải thích root cause + giả thuyết và cách kiểm + trích dẫn evidence tương ứng + chuỗi truy
  ngược tới nguồn + đối chiếu lý do đỏ của test Bước 3 + biến thể tìm được và quyết định của người dùng + danh sách file
  được sửa + xác nhận của người dùng.
