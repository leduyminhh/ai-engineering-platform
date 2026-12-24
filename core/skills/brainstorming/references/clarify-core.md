# Làm rõ — phần chung (nguồn duy nhất)

Phần làm rõ dùng chung cho mọi skill cần hiểu người dùng muốn gì trước khi viết tài liệu: `brainstorming` và
`engineering-spec-writing` cùng đọc file này, không chép thành hai bản. Chạy ở **session chính** (hội thoại trực tiếp với
người dùng), không chạy trong subagent. Chỉ hỏi phần còn thiếu sau khi đã nạp context; đừng hỏi lại thứ tìm được trong repo.

## Cổng "đủ thông tin" + lối thoát

Tự hỏi: mình đã biết gì về điều người dùng muốn và vì sao? Việc đã đủ rõ và nhỏ (một sửa đổi có kết quả quan sát được,
không có quyết định thiết kế) → **không chạy quy trình làm rõ**, làm thẳng. Ngược lại, tin nhắn đầu tiên gồm đúng hai
phần:

1. Một dòng nói rằng người dùng có thể **bỏ qua phần hỏi** bất cứ lúc nào.
2. Một câu mở gợi họ kể tình huống thật.

Riêng `brainstorming` đổi phần 2 khi yêu cầu đã rõ: một câu xác nhận thay cho câu mở và thẻ (bước 2 của skill đó).

**Checkpoint** là điểm duyệt của skill gọi (ví dụ `engineering-spec-writing`: lúc người dùng duyệt tài liệu;
`brainstorming`: thẻ duyệt brief).

Người dùng chọn **bỏ qua phần hỏi** nghĩa là bỏ hỏi và bỏ playback từng phần: **không hỏi thêm câu nào** trước checkpoint
(kể cả ở builder check). Agent **tự chọn hướng** (vẫn ghi 2–3 hướng + khuyến nghị + đánh đổi, không dừng chờ chọn), viết
tài liệu với mọi lựa chọn đánh dấu **quyết định của agent**, và nêu nổi bật các quyết định đó ở checkpoint (chỉ nêu riêng
lựa chọn công nghệ hoặc nền tảng quan trọng) để người dùng sửa khi duyệt. Không trình bày quyết định của agent như điều
người dùng đã đồng ý. Cũng áp dụng khi người dùng trả lời nhưng không chốt một lựa chọn: agent tự chọn theo khuyến nghị.

## Nguyên tắc hỏi

- **Câu mở trước, đoán để họ sửa:** neo vào tình huống cụ thể. Khi họ bí, được đưa menu 2–3 hướng cho họ chọn (xem mục
  "Đề xuất 2–3 hướng"). Khi có cơ sở, nêu điều mình đoán
  và hỏi "đúng không?"; điều chưa xác nhận ghi **[giả định]**.
- **Ưu tiên câu mở khoá kết quả:** hỏi trước những câu mà thiếu nó thì không viết được tiêu chí kiểm được.
- **Không bịa:** phần chưa có câu trả lời ghi **[giả định]** kèm cơ sở và đưa vào mục câu hỏi mở để con người chốt.
- Chuyện kỹ thuật hoặc nền tảng: hỏi người dùng muốn tự chọn hay giao agent; agent chọn thì ghi **quyết định của agent**.

## Rà ca biên

Khi việc chạm số, tiền, thời gian, bộ đếm hoặc giới hạn, hoặc chạm một trường chuỗi do bên ngoài nhập (API, form, import
file, CLI) mà được tạo, sửa, so sánh, tìm hoặc dùng làm khoá duy nhất, rà đủ 6 nhóm ca sau (danh sách cố định; thêm nhóm chỉ khi có bằng chứng xuyên nhiều domain):
làm tròn; biên dưới/trên (không âm, trần); đầu vào rỗng; mốc thời gian (bao gồm hay loại trừ); đếm đồng thời; chuẩn hoá chuỗi đầu vào (bốn ca con ở dưới).
Nhóm không áp dụng cho việc thì bỏ qua, chỉ đưa vào câu hỏi nhóm áp dụng. Với mỗi ca, tìm trong code đã đọc ở bước đọc
code trước khi hỏi; ca nằm ở file nhỏ trong repo mà chưa đọc thì đọc thêm file đó trước khi hỏi (đọc rộng hay ngoài repo thì
theo nhánh không có code làm cơ sở):

- **Code đã trả lời** ca đó: ghi thẳng vào tài liệu đang soạn (brief, hoặc requirement/design), không hỏi.
- **Code chưa trả lời** nhưng có chỗ làm cơ sở: nêu một mặc định khuyến nghị dẫn `file:line` của code đã đọc, đưa vào
  câu hỏi gửi người dùng (tin nhắn hỏi của `brainstorming`, hoặc câu hỏi kế tiếp của spec) dưới dạng đáp án khuyến nghị.
- **Không có code làm cơ sở:** vẫn đề xuất một mặc định, đánh dấu **[giả định]** kèm cơ sở.

Nhóm **chuẩn hoá chuỗi đầu vào** gộp bốn ca con, hỏi chung trong một câu của thẻ, không thêm câu thứ 5. Ca "khoá thiếu / `null`" áp cho mọi trường, ba ca còn lại chỉ cho chuỗi:

- Cắt khoảng trắng: đầu/cuối cắt hay giữ nguyên; chuỗi toàn khoảng trắng đối xử như rỗng hay không; cắt trước hay sau validate.
- Rỗng, thiếu khoá, `null`: ba trạng thái đối xử giống hay khác; cập nhật một phần thì thiếu khoá là giữ nguyên hay xoá.
- Đơn vị đếm độ dài: UTF-16, code point hay byte; kèm một ví dụ biên (chuỗi có emoji).
- Hoa/thường: so sánh và khoá duy nhất có phân biệt không; lưu bản gốc hay bản đã hạ chữ.

Khi không có code làm cơ sở, mặc định tham khảo (luôn ghi **[giả định]**): cắt hai đầu rồi mới validate; chuỗi toàn khoảng trắng như rỗng; rỗng, thiếu và `null` ở tạo mới đều là "không có giá trị", ở cập nhật một phần thiếu khoá là giữ nguyên; đếm code point; so sánh không phân biệt hoa/thường, lưu bản gốc. Chuẩn hoá Unicode (NFC/NFKC) và grapheme nằm ngoài nhóm này.

Dạng dẫn: "Giảm giá làm tròn xuống, theo `<file>:<dòng>` — đúng không?" (`<file>:<dòng>` là chỗ trống, điền từ code đã đọc).

## Playback — tóm tắt lại từng phần

Mỗi khi hiểu xong một phần, **tóm tắt lại** ngắn (khoảng 200–300 từ) bằng lời của mình, đánh dấu chỗ suy đoán là
**[giả định]**, kết bằng "sai hoặc thiếu gì?". Xen kẽ với câu hỏi, không dồn về cuối. Nếu thực ra là nhiều dự án độc lập
→ nói thẳng, thống nhất thứ tự rồi làm lần lượt.

## Đề xuất 2–3 hướng — đặt sau playback

Hai việc khác nhau, đừng lẫn:

- **Menu hướng để người dùng chọn:** đưa bất kỳ lúc nào họ bí khi đang hỏi, kể cả trước playback; chỉ là công cụ gỡ bí,
  không thay đề xuất bên dưới.
- **Đề xuất của agent (2–3 hướng + 1 khuyến nghị + đánh đổi):** bắt buộc, và chỉ đặt **sau playback**, khi mô tả đã được
  xác nhận. Người dùng bỏ qua phần hỏi thì không có playback; agent vẫn ghi đề xuất rồi tự chọn.

Tự nghĩ rộng riêng tư, bỏ hướng yếu; chỉ trình **2–3 hướng** thật sự khác nhau, mỗi hướng một dòng đánh đổi, nêu **một khuyến nghị** và lý do. Ghi cả hướng được chọn lẫn
các hướng bị loại (kèm đánh đổi và lý do) vào tài liệu đầu ra. Người dùng chốt hướng → ghi là quyết định đã chốt;
người dùng bỏ qua phần hỏi hoặc không chốt → agent tự chọn theo khuyến nghị, ghi **quyết định của agent**, không dừng
chờ chọn.

Đây là **lệch có chủ đích**: cách làm thường gặp là không đưa lựa chọn sớm (chỉ mô tả, để người dùng tự đi tới hướng). Ở
đây chủ repo yêu cầu có đề xuất; giữ thứ tự hỏi mô tả trước, đề xuất sau, và đừng bỏ bước đề xuất này.
