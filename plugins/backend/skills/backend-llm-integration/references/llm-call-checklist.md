# Checklist lời gọi LLM từ backend

Tham chiếu cho `backend-llm-integration`. Mỗi mục có **dấu hiệu lỗi** và **cách kiểm** chạy được. Dòng không áp dụng ghi "N/A"
kèm lý do. Mọi khẳng định về một nhà cung cấp cụ thể chưa đọc docs đúng phiên bản thì gắn `[Unverified]`.

## 1. Ngân sách theo ngày

- [ ] Có bước đặt chỗ nguyên tử trước khi gọi (một câu lệnh cập nhật có điều kiện hoặc khoá), không phải đọc-rồi-ghi. Cách kiểm: tìm nơi trừ ngân sách; chạy hai request song song gần ngưỡng cạn và xác nhận tổng không vượt trần.
- [ ] Gọi xong thì điều chỉnh theo số token thực dùng; lời gọi lỗi hoàn lại phần đặt chỗ. Cách kiểm: ép lỗi lời gọi và đọc ngân sách trước và sau.
- [ ] Cạn ngân sách thì không gọi, trả kết quả `degraded` hoặc mã lỗi rõ. Cách kiểm: đặt ngân sách bằng 0 trong test và xác nhận fake port không bị gọi.

## 2. Backoff

- [ ] Retry dựa trên SDK chính thức; tầng retry ngoài (nếu có) chỉ để chặn theo hạn job hoặc khi SDK không retry, dùng backoff luỹ thừa có jitter, có trần số lần và trần mỗi lần chờ. Cách kiểm: đọc cấu hình client và tầng gọi; test với bộ sinh số ngẫu nhiên cố định và đồng hồ giả, không dùng `sleep` thật.
- [ ] Không có hai tầng retry chồng nhau (tầng ngoài retry thì retry của SDK đã tắt hoặc hạ). Cách kiểm: fake transport trả lỗi tạm thời liên tục và đếm số request thực tế bằng đúng số lần cấu hình.
- [ ] Tổng thời gian retry bị chặn bởi ngân sách thời gian của job (nhỏ hơn hạn job). Cách kiểm: đặt hạn job ngắn và xác nhận dừng retry đúng hạn rồi rơi vào nhánh `degraded`.
- [ ] Lỗi 4xx (trừ giới hạn tốc độ) và lỗi do trần chi tiêu hoặc hạn mức tài khoản không retry. Cách kiểm: fake port trả 400, rồi trả lỗi hạn mức, và đếm số lần gọi bằng 1 mỗi lần ở tầng ngoài; theo SDK và docs của Anthropic (trang "Errors", "Rate limits" tại `platform.claude.com`), SDK mặc định có thể đã retry 429 trước đó, muốn tránh thì tắt retry của SDK và phân loại lỗi (429 không có retry-after là dấu hiệu trần chi tiêu); nhà cung cấp khác [Unverified].
- [ ] Lỗi giữa stream có nhánh xử lý riêng, phần nhận dở không đi tiếp như kết quả hoàn chỉnh. Cách kiểm: fake stream ngắt giữa chừng và xác nhận kết quả mang cờ `degraded` hoặc được gọi lại từ đầu có kiểm soát.

## 3. Fail-soft có đánh dấu

- [ ] Kết quả thay thế luôn mang cờ `degraded` và đi kèm một dòng log có lý do. Cách kiểm: ép từng loại lỗi (hết thời gian, 5xx, hết ngân sách, chưa có khoá) và đọc cờ cùng dòng log.
- [ ] Có cờ cấu hình biến lỗi nhà cung cấp thành thất bại cứng; bật cờ thì job thất bại thay vì trả kết quả thay thế. Cách kiểm: test hai chế độ của cờ với cùng một lỗi.
- [ ] Kết quả `degraded` bị chặn ở bước không chấp nhận nó (xuất bản, ghi vào dữ liệu gốc). Cách kiểm: đi theo luồng từ kết quả `degraded` đến nơi dùng cuối và chỉ ra điều kiện chặn.
- [ ] Không dùng "job hoàn tất" làm bằng chứng lời gọi thật đã chạy trong test hay báo cáo. Cách kiểm: test khẳng định trên cờ hoặc dòng log, không chỉ trạng thái thành công.

## 4. Ghi usage

- [ ] Mỗi lời gọi (kể cả lỗi và hạ cấp) có đúng một bản ghi usage, chỉ chứa số token và siêu dữ liệu (gồm nhãn `feature`), không chứa nội dung prompt hay output. Cách kiểm: chạy ba kết quả (thành công, lỗi, hạ cấp) và đếm bản ghi; đọc các cột được ghi và xác nhận cột `feature` có giá trị.
- [ ] Lỗi khi ghi usage không làm hỏng luồng chính (hoặc ngược lại, có quyết định rõ). Cách kiểm: ép lỗi kho usage và xác nhận hành vi đúng như thiết kế.

## 5. Redact output và hash input

- [ ] Output model qua bộ che trước khi vào log, bản lưu tạm hay trace. Cách kiểm: cho fake port trả chuỗi chứa email và token mẫu, rồi tìm chuỗi đó trong log và dữ liệu lưu.
- [ ] Prompt không được lưu nguyên văn; chỉ lưu băm kèm phiên bản template (trừ chỗ lưu được duyệt và phân quyền). Cách kiểm: tìm mọi nơi ghi biến prompt ra log hoặc bảng.
- [ ] Băm ổn định giữa các lần chạy (cùng input cùng băm) nếu mục đích là nhận diện lời gọi lặp. Cách kiểm: băm hai lần cùng input trong test.

## 6. Prompt dự phòng

- [ ] Có nhánh dự phòng không phụ thuộc kết quả lời gọi chính; kết quả từ nhánh này mang cờ `degraded`. Cách kiểm: ép lỗi lời gọi chính và xác nhận kết quả cùng cờ.
- [ ] Nhánh dự phòng có test riêng và không vòng lặp (lỗi nhánh dự phòng không kích hoạt chính nó). Cách kiểm: ép lỗi cả hai và xác nhận kết thúc có giới hạn.

## 7. Khoá nhà cung cấp

- [ ] Khoá được lấy tại lúc dùng từ nơi lưu secret, không nằm trong biến cấu hình chung, log, thông báo lỗi hay prompt. Cách kiểm: tìm tham chiếu tới khoá; chạy một luồng lỗi xác thực rồi đọc log và body phản hồi.
- [ ] Trace hoặc log lỗi của SDK không ghi nguyên header xác thực. Cách kiểm: bật mức log chi tiết trong test và tìm giá trị khoá mẫu trong đầu ra.

## 8. Output có cấu trúc và tool_use

- [ ] Có dùng structured output hoặc strict tool khi nhà cung cấp hỗ trợ, và vẫn kiểm lý do dừng (từ chối, bị cắt do giới hạn token) cùng luật nghiệp vụ. Cách kiểm: fake port trả output bị cắt và output từ chối; xác nhận đi vào nhánh `degraded` chứ không bị parse như kết quả đủ.
- [ ] Tham số tool được validate bằng schema chặt trước khi dispatch. Cách kiểm: fake port trả tool_use sai schema và xác nhận tool không bị gọi.
- [ ] Lỗi validate trả thông báo lỗi có cấu trúc cho model, rồi repair hoặc fallback, có trần số vòng. Cách kiểm: fake port luôn trả tool_use sai và xác nhận số vòng dừng đúng trần.
- [ ] Bên tiêu thụ parse phòng thủ và có đo tỉ lệ parse lỗi. Cách kiểm: đưa JSON thiếu trường, sai kiểu, kèm chuỗi thừa vào bộ parse và xác nhận không ném lỗi chưa bắt; tìm chỗ ghi tỉ lệ lỗi.

## 9. Ranh giới input và guardrail

- [ ] Nội dung bên thứ ba (web, file, RAG, output tool) nằm ở vị trí kết quả tool và được mã hoá, không nằm trong system prompt. Cách kiểm: đặt chuỗi giống lệnh vào kết quả tool giả và xác nhận chuỗi đó không nằm ngoài vị trí kết quả tool trong request đã dựng.
- [ ] Dữ liệu nhạy cảm bị lọc hoặc redact trước khi gửi model. Cách kiểm: cho input chứa email và số định danh mẫu, rồi đọc request đã dựng và xác nhận không còn chuỗi đó.
- [ ] Kiểm soát quan trọng (quyền, hạn mức, điều kiện hành động) nằm trong code, không chỉ trong prompt; hành động rủi ro cao có người duyệt. Cách kiểm: tìm nơi kiểm quyền cho từng tool; gọi tool với tham số vượt quyền và xác nhận code từ chối.
- [ ] Output model được encode theo ngữ cảnh và dùng truy vấn tham số hoá tại sink; system prompt không chứa bí mật hay cấu trúc quyền. Cách kiểm: cho fake port trả chuỗi chứa thẻ HTML và dấu nháy SQL, đọc đầu ra tại sink; `grep` system prompt tìm khoá, chuỗi kết nối.
- [ ] Có giới hạn kích thước input, timeout và quota theo người dùng. Cách kiểm: gửi input vượt giới hạn và xác nhận bị từ chối trước khi gọi fake port.

## 10. Prompt, model và thay đổi

- [ ] Model và prompt không hard-code inline; model pin theo môi trường, prompt có một nguồn và có version. Cách kiểm: `grep` chuỗi model và đoạn prompt trong code ứng dụng, chỉ thấy ở cấu hình hoặc file prompt.
- [ ] Đổi prompt hoặc model có kết quả eval trên tập đại diện trước rollout (xem `llm-evals.md`). Cách kiểm: tìm trong PR hoặc hồ sơ thay đổi tập test, số lần chạy và ngưỡng; thiếu thì ghi "chưa kiểm".
- [ ] Có cờ rollout dần và đường quay lại bản cũ. Cách kiểm: tắt cờ trong test và xác nhận luồng dùng lại prompt hoặc model cũ.
- [ ] Phần tĩnh lặp lại của prompt được cache theo cơ chế của nhà cung cấp; model hoặc tham số deprecated có lịch migrate. Cách kiểm: đọc số token đọc từ cache trong usage của response hoặc dashboard nhà cung cấp; tìm model sắp hết hạn trong cấu hình và so với lịch deprecation: gọi skill `claude-api` nếu có; không có thì đọc trang "Model deprecations" tại domain gốc `platform.claude.com`.
