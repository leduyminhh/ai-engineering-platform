# Lỗi từ ứng dụng gọi LLM

Tham chiếu cho `engineering-debugging` khi triệu chứng đến từ một lời gọi model: output sai, lệch định dạng, bị từ chối hoặc bị cắt.
Phần thiết kế lời gọi nằm ở skill `backend-llm-integration` (nếu đã cài plugin backend). Nhận định về hành vi model trong file này là [Inference]; hành vi riêng của
một nhà cung cấp chưa đọc tài liệu đúng phiên bản thì gắn `[Unverified]`.

## Ghi trace đủ

- Mỗi lời gọi lỗi cần có: system prompt, toàn bộ messages, tham số gọi, output nguyên văn, lý do dừng và usage. Thiếu một thứ là chưa đủ để phân loại.
- Trace nguyên văn chỉ bật có thời hạn cho lỗi đang điều tra, lưu ở chỗ có phân quyền, redact theo mục 5 của `backend-llm-integration`, xoá khi xong.
- Redact trước khi ghi hoặc dán đi đâu: khoá, dữ liệu cá nhân, nội dung khách hàng. Chưa có trace thì bật ghi trace rồi chờ lỗi lặp lại, không đoán.
- Với agent nhiều bước, ghi cả chuỗi lời gọi tool và kết quả trả về, vì lỗi thường lộ ở bước giữa chứ không ở câu trả lời cuối.

## So lần đúng và sai

- Lấy một lần chạy đúng và một lần sai của cùng loại đầu vào, đặt hai trace cạnh nhau và liệt kê mọi khác biệt: đầu vào, context đưa vào, thứ tự messages, tham số, phiên bản prompt.
- Không có lần đúng để so thì dựng ca tối thiểu: cắt bớt đầu vào, từng thứ một, đến khi lỗi biến mất; thứ vừa cắt là nghi phạm.
- Khác biệt tìm được là giả thuyết, chưa phải kết luận: kiểm lại bằng cách đổi đúng một thứ đó.

## Phân loại trước khi sửa

- **Bịa thông tin:** output nêu dữ kiện không có trong nguồn đưa vào. Kiểm nguồn có thực sự nằm trong context không; thiếu nguồn thì lỗi ở khâu lấy dữ liệu, không ở model.
- **Mất context:** model bỏ qua hoặc quên chỉ dẫn, dữ kiện nằm trong đoạn dài hoặc đã bị cắt, tóm tắt. Kiểm đoạn đó có còn trong messages gửi đi không và nằm ở đâu.
- **Injection:** hành vi đổi sau khi có nội dung bên thứ ba (trang web, file, kết quả tool). Tìm chỉ dẫn lạ trong input; kiểm input đó có bị đặt cùng cấp với chỉ dẫn của mình không.
- **Lệch định dạng:** output không parse hoặc không qua validate. Đọc output nguyên văn: sai cú pháp, thiếu trường hay hay sai miền giá trị.
- **Từ chối:** model từ chối hoặc trả lời né. Đọc lý do dừng và lời từ chối; so với nội dung đầu vào để biết chỉ dẫn nào đã kích hoạt.
- **Cắt do giới hạn token:** output dừng giữa câu hoặc giữa JSON. Kiểm lý do dừng và so số token ra với giới hạn đã đặt.

## Output khác nhau giữa các lần

- Cùng đầu vào cho output khác nhau là tính chất của việc sinh văn bản, không phải bug. Không kết luận "lỗi không ổn định" chỉ từ một cặp lần chạy.
- Chạy cùng đầu vào nhiều lần để đo tỷ lệ sai; so tỷ lệ trước và sau khi sửa bằng cùng tập đầu vào, theo `references/llm-evals.md` của `backend-llm-integration` (nếu đã cài plugin backend).
- Phần phải tất định (định dạng, luật nghiệp vụ) thì ép bằng validate trong code, không trông vào việc model lần nào cũng đúng.

## Không sửa khi chưa phân loại

- Không đổi model và không thêm câu vào prompt khi chưa biết lỗi thuộc loại nào: hai việc này che triệu chứng, và [Inference] hay làm lỗi khác lộ ra.
- Sau khi phân loại, sửa ở khâu gây ra lỗi: khâu lấy dữ liệu, cách đặt input không tin cậy, validate đầu ra, giới hạn token.
- Thêm ca tái hiện vào tập eval trước khi sửa, rồi chạy lại cả tập sau khi sửa để thấy không ca nào khác tụt.
