# Eval cho tính năng gọi LLM

Tham chiếu cho `backend-llm-integration`, dùng khi đổi prompt, đổi model hoặc nâng SDK (mục 10 của skill). File hướng dẫn dev dựng eval cho
ứng dụng của mình; không kèm số liệu hay ngưỡng cụ thể của nhà cung cấp. Khẳng định về hành vi của một nhà cung cấp cụ thể chưa đọc tài
liệu đúng phiên bản thì gắn `[Unverified]`.

## Mục lục

- 1. Tiêu chí thành công
- 2. Tập test
- 3. Chấm điểm
- 4. LLM-judge
- 5. Khi nào chạy lại
- 6. Cổng cho mục 10

## 1. Tiêu chí thành công

- Viết tiêu chí **đo được** trước khi viết prompt: chất lượng (đúng định dạng, đúng nội dung, đúng luật nghiệp vụ), độ trễ và chi phí
  (token vào, ra mỗi lời gọi). "Trả lời hay" không phải tiêu chí.
- Mỗi tiêu chí có cách đo và ngưỡng đạt. Chưa chốt được ngưỡng thì hỏi người giao việc, không tự đặt.
- Chỗ nào output của model là đầu vào của hệ thống khác, tiêu chí gồm cả điều hệ thống đó chấp nhận (schema, miền giá trị).

## 2. Tập test

- Tập test **phản ánh phân bố đầu vào thật** kèm ca biên (đầu vào rỗng, quá dài, sai ngôn ngữ, cố ý gài chỉ dẫn). Lấy từ dữ liệu thật
  đã che thông tin nhạy cảm; không dựng toàn ca dễ.
- Nhiều ca nhỏ tốt hơn ít ca lớn. Bắt đầu từ khoảng hai mươi ca thật rồi mở rộng khi gặp lỗi mới.
- **Giữ riêng một tập không dùng để chỉnh prompt.** Chỉnh prompt trên chính tập chấm sẽ cho điểm cao giả (overfit).
- Với agent đổi trạng thái bên ngoài, chấm trạng thái cuối (dữ liệu đã đổi đúng chưa), không chỉ chấm lời văn.

## 3. Chấm điểm

- **Chấm tự động trước:** khớp chính xác, kiểm schema, kiểm có/không chứa chuỗi bắt buộc, chạy luật nghiệp vụ. Nhanh, lặp lại được, rẻ.
- Chỉ dùng người chấm hoặc LLM-judge cho phần tự động không đo được (giọng văn, độ đầy đủ).
- Điểm ghi theo từng ca, không chỉ trung bình, để thấy ca nào tụt khi đổi prompt hay model.

## 4. LLM-judge

- Dùng một lời gọi LLM chấm output khác thì viết **rubric chi tiết**: từng mức điểm mô tả cụ thể, kèm ví dụ, yêu cầu trả kết quả có cấu
  trúc để parse bằng code.
- **Kiểm độ tin cậy với người:** cho người chấm một mẫu, so với điểm của judge; lệch nhiều thì sửa rubric trước khi tin điểm.
- Judge cũng sinh ra output khác nhau giữa các lần chạy; chạy nhiều lần hoặc dùng rubric hẹp để giảm dao động.

## 5. Khi nào chạy lại

- Đổi prompt hoặc template (kể cả đổi một câu), đổi model hoặc tham số model, nâng SDK hay đổi nhà cung cấp, đổi định nghĩa tool hoặc schema.
- Model bị deprecated hay retire: chạy lại trước khi chuyển, không chờ đến ngày hết hạn.
- Khi production gặp lỗi mới: thêm ca tái hiện vào tập test rồi mới sửa, như regression test.
- Chạy theo lô nhỏ trong CI khi tập đủ rẻ; tập đắt thì chạy trước rollout và ghi lại lần chạy.

## 6. Cổng cho mục 10

- Kết quả eval là **điều kiện trước rollout** của thay đổi prompt hoặc model: không có kết quả thì không đổi ở môi trường dùng thật.
- Ghi trong PR hoặc hồ sơ thay đổi: tập test đã dùng (phiên bản, số ca), số lần chạy mỗi ca, ngưỡng đạt và điểm đạt được, ca nào tụt so với bản cũ.
- Ngưỡng không đạt thì không rollout, hoặc rollout dần có cờ và quay lại được, theo mục 10 của skill.
- Eval không chạy được (thiếu khoá, thiếu ngân sách) thì ghi "chưa kiểm" kèm lý do, không báo đạt.
