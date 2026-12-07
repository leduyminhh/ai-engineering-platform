# Pattern agent và quản lý context

Tham chiếu cho `backend-llm-integration`, dùng khi tính năng có vòng agent, nhiều bước LLM hoặc context dài. Nội dung nêu cơ chế và
cách kiểm, không nêu model, giá hay tên tham số API. Khẳng định về hành vi của một nhà cung cấp cụ thể chưa đọc tài liệu đúng phiên bản
thì gắn `[Unverified]`.

## 1. Workflow trước, agent sau

- Workflow chạy LLM và tool theo đường code định trước; agent tự chọn quy trình và tool. Hai loại đổi khác nhau: agent đổi độ trễ và chi phí
  lấy khả năng xử lý việc mở, không đoán trước số bước.
- Bắt đầu từ một lời gọi (kèm retrieval và vài ví dụ nếu cần). Chỉ thêm bước hay vòng agent khi đo được lợi ích so với bản đơn giản hơn.
- Chỉ để agent quyết định ở điểm thật sự cần quyết định; các bước còn lại để code tất định.
- Dùng API của nhà cung cấp trực tiếp trước. Dùng framework che prompt và response thì phải đọc hiểu code bên dưới.

## 2. Năm pattern workflow

| Pattern | Dùng khi |
|---|---|
| Chaining | Việc tách được thành bước tuần tự; đặt cổng kiểm bằng code giữa các bước để bắt lỗi sớm |
| Routing | Đầu vào thuộc nhiều loại khác nhau; phân loại rồi chuyển sang prompt hoặc model chuyên cho loại đó |
| Parallelization | Các phần độc lập chạy song song (chia phần), hoặc chạy nhiều lần để lấy đồng thuận (bỏ phiếu) |
| Orchestrator-workers | Không biết trước cần những việc con nào; lời gọi điều phối chọn việc con lúc chạy rồi tổng hợp |
| Evaluator-optimizer | Một lời gọi sinh, một lời gọi chấm; chỉ dùng khi tiêu chí chấm rõ và vòng lặp cải thiện được kết quả |

## 3. Tách lời gọi theo giai đoạn

- Khi các giai đoạn cần tiêu chí hay chỉ dẫn khác nhau (trích xuất, phân tích, viết), tách thành lời gọi riêng thay vì một prompt dài gánh tất cả.
- Cần lặp qua lại giữa các giai đoạn (sửa theo kết quả chấm, quay về bước trước) thì mô hình hoá thành graph có trạng thái tường minh, không viết
  vòng lặp lồng nhau trong một hàm.

## 4. Điều kiện dừng và trần vòng

- Mọi vòng agent có **trần số vòng** và **điều kiện dừng tường minh** (đạt mục tiêu, hết ngân sách, hết thời gian). Model có thể gọi lại tool
  nhiều lần khi tool trả lỗi, nên không có trần thì vòng chạy tới khi cạn ngân sách.
- Lỗi cộng dồn qua các bước: nếu lỗi của các bước độc lập nhau thì xác suất cả chuỗi đúng là tích xác suất đúng của từng bước, nên giảm dần theo số bước. Kiểm bằng sandbox, guardrail và cổng kiểm giữa bước, không chỉ ở bước cuối.
- Cách kiểm: ép tool luôn trả lỗi trong test và xác nhận vòng dừng đúng ở trần, kèm kết quả `degraded` theo mục 3 của `llm-call-checklist.md`.

## 5. Multi-agent

- Tốn token gấp nhiều lần so với một agent. Chỉ dùng cho việc giá trị cao, rộng, song song được và vượt một context. Không hợp việc phụ thuộc
  chặt hoặc cần chia sẻ toàn bộ context (đa số việc viết code).
- Giao việc cho subagent bằng bốn thứ: **mục tiêu**, **định dạng output**, **tool và nguồn được dùng**, **ranh giới việc**. Giao mơ hồ thì
  các subagent làm trùng việc.
- Agent chính giữ ngân sách tool và số subagent; quy tắc co giãn nỗ lực (việc đơn giản ít agent, ít lời gọi) ghi vào prompt của agent chính.
- Validate output subagent theo một schema chung trước khi tổng hợp. Hợp đồng bàn giao ghi rõ trường nào bắt buộc, lỗi trả ra sao.
- Subagent ghi output lớn ra file hoặc kho ngoài rồi chỉ trả tham chiếu, để không nhét lại toàn bộ vào context của agent chính.

## 6. Quản lý context

- Mục tiêu là tập token nhỏ nhất mà tín hiệu cao nhất ở mỗi bước. Context càng dài thì khả năng nhớ chính xác càng giảm.
- Công cụ, mỗi cái hợp một loại việc:
  - **Tool-result clearing:** bỏ kết quả tool cũ đã dùng xong; hợp việc nhiều lượt gọi tool.
  - **Compaction:** tóm tắt khi gần đầy rồi chạy tiếp; hợp hội thoại dài.
  - **Ghi chú ngoài context:** to-do, file ghi chú có cấu trúc; hợp việc lặp có mốc.
  - **Cô lập context subagent:** subagent làm với context sạch rồi trả tóm tắt ngắn; hợp nghiên cứu song song.
  - **Truy xuất đúng lúc:** giữ tham chiếu (đường dẫn, id, truy vấn), nạp nội dung khi cần; có thể lai với nạp trước một phần.
- Chọn theo việc, không bật tất cả cùng lúc.
- Cảnh báo: xoá nội dung giữa chừng làm mất cache của tiền tố prompt, nên cân giữa tiết kiệm token và mất cache.
- System prompt bắt đầu tối thiểu, thêm chỉ dẫn theo lỗi quan sát được; ưu tiên vài ví dụ đa dạng thay vì liệt kê luật cho từng ca biên.

## 7. Vòng đời session

- Session có hạn dùng: đặt thời hạn hết hạn, và quy tắc reset khi quá lâu hoặc khi context vượt ngưỡng.
- Không mang context của việc cũ sang việc mới: việc mới mở session mới, chỉ truyền thứ cần thiết (tóm tắt, tham chiếu).
- Cách kiểm: hai việc liên tiếp của cùng người dùng không thấy nội dung của nhau trong request đã dựng.

## 8. Checkpoint và resume

- Việc dài lưu trạng thái ở các mốc (kế hoạch, kết quả từng bước đã xong) ra kho ngoài context.
- Lỗi giữa chừng thì tiếp tục từ checkpoint gần nhất, không chạy lại từ đầu: chạy lại tốn ngân sách và có thể lặp tác dụng phụ.
- Cách kiểm: ngắt giả lập ở bước giữa, chạy lại và xác nhận các bước đã xong không bị gọi lần hai.

## 9. Dùng Agent SDK

- Khi đã cần vòng agent (mục 1) và đã hiểu vòng bên dưới, để SDK lo vòng lặp agent thay vì tự viết lại [Unverified: SDK đảm nhận việc gọi tool, nối kết quả và dừng; chưa đọc tài liệu SDK]. Tuỳ biến từng phần chỉ khi có lý do ghi được (cần cổng
  duyệt riêng, ngân sách theo tính năng, hạn thời gian của job).
- Chi tiết API: gọi skill `claude-api` nếu có; không có thì đọc docs nhà cung cấp tại domain gốc `platform.claude.com`, trang "Handle tool calls" (vòng gọi tool) và "Context editing" (quản lý context).
