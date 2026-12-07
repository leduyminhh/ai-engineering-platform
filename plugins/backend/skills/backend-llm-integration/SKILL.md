---
name: backend-llm-integration
description: "Thêm hoặc rà backend gọi LLM (mô hình): ngân sách ngày, backoff khi giới hạn tốc độ, fail-soft có đánh dấu, usage token, che log và redact output. Dùng khi người dùng muốn \"tích hợp LLM vào backend\", \"fail-soft khi LLM lỗi\", \"mô hình trả JSON đúng khuôn, tool_use\", \"vòng agent và context\", \"chống prompt injection, tách dữ liệu khỏi chỉ dẫn\". Không dùng khi code slice không gọi LLM → backend-implement; review diff chung → backend-code-review."
order: 11
title: "Backend LLM Integration — Gọi LLM từ backend có ngân sách, fail-soft có đánh dấu (recipe on-demand)"
runsIn: execute
invoke: per-request
argument-hint: "[tính năng gọi LLM | đường dẫn module cần rà]"
---

# Backend LLM Integration — Gọi LLM từ backend an toàn (recipe on-demand)

Recipe hướng dẫn agent **thêm mới hoặc rà soát** một tính năng backend có lời gọi tới LLM (model do nhà cung cấp bên ngoài
phục vụ). Lời gọi LLM khác một lời gọi HTTP thường ở ba điểm: tốn tiền theo từng lời gọi, hay lỗi tạm thời, và trả về văn bản
tự do có thể chứa dữ liệu nhạy cảm. Skill gom mười mục kiểm cho các điểm đó; ba mục sau cùng (8–10) lo output có cấu trúc, ranh giới
input với guardrail, và việc đổi prompt hay model. Đây là **docs-only recipe**, không phải thư viện
hay công cụ codegen. Phần slice thường (aggregate, use-case, port, adapter) vẫn theo `backend-implement`; skill này chỉ thêm
lớp riêng của lời gọi LLM. Chi tiết từng mục và cách kiểm: [references/llm-call-checklist.md](references/llm-call-checklist.md).

## Tiền đề

- Biết **lời gọi LLM nằm ở đâu** trong kiến trúc đã chọn: nên là một driven port (cổng ra) với adapter riêng, để use-case
  không import SDK của nhà cung cấp (đọc `project-knowledge/architecture.md` nếu project có).
- Biết **nơi lưu ngân sách và usage** (bảng hoặc kho có sẵn). Chưa có thì nêu giả định và đề xuất, không tự dựng hạ tầng ngoài slice.
- Mọi khẳng định về hành vi của nhà cung cấp cụ thể (mã lỗi, header giới hạn tốc độ, cách tính token) chưa đọc tài liệu đúng
  phiên bản thì gắn nhãn `[Unverified]`, theo mục "Kiểm nguồn" của skill `principles` (bản cài plugin: `core:principles`).
- Khi backend là server MCP: đọc [references/mcp-llm.md](references/mcp-llm.md) trước khi chọn ai gọi LLM (server hay client qua sampling).
- Tính năng có vòng agent, nhiều bước hoặc context dài: đọc [references/agent-patterns.md](references/agent-patterns.md). Định nghĩa tool
  hoặc server MCP: đọc [references/tool-design.md](references/tool-design.md). Đổi prompt, model hoặc SDK: đọc
  [references/llm-evals.md](references/llm-evals.md).
- Nhà cung cấp là Anthropic và môi trường có skill `claude-api` (đi kèm Claude Code): gọi skill đó trước khi viết code SDK
  (model ID, thinking/effort, refusal fallback, caching). Không có skill đó thì đọc tài liệu chính thức của nhà cung cấp.

## Quy trình

### 0. Chốt phạm vi
- Liệt kê **mọi chỗ gọi LLM** trong phạm vi (mới hoặc đang rà). Với mỗi chỗ ghi: ai gọi (request người dùng hay job nền),
  ngân sách thời gian của job, kết quả dùng để làm gì (hiển thị, lưu, ra quyết định).
- Thiếu thông tin → hỏi hoặc nêu giả định (fail-loud), không bịa.

### 1. Ngân sách theo ngày
- **Đặt chỗ trước khi gọi:** trừ ước lượng vào ngân sách ngày (token hoặc số lời gọi) trong một thao tác nguyên tử, rồi mới gọi;
  gọi xong thì điều chỉnh theo số thực dùng. Không kiểm "còn ngân sách" rồi gọi sau (race giữa hai request).
- **Cạn ngân sách thì hạ cấp, không gọi:** trả kết quả thay thế (mục 3) hoặc từ chối có mã lỗi rõ. Không âm thầm vượt trần.
- Ranh giới ngày (múi giờ, giờ reset) ghi thành cấu hình; chưa kiểm cách nhà cung cấp reset thì gắn `[Unverified]`.

### 2. Backoff
- **Dựa retry có sẵn của SDK chính thức** (chỉnh số lần qua cấu hình) cho lỗi tạm thời (hết thời gian, 5xx, giới hạn tốc độ). Chỉ
  thêm tầng retry ngoài khi cần chặn theo hạn job hoặc SDK không retry; tầng ngoài dùng **backoff luỹ thừa có jitter**, số lần có trần.
  **Cấm retry hai tầng chồng nhau:** tầng ngoài retry thì tắt hoặc hạ retry của SDK, nếu không số lần gọi nhân lên và ngân sách cạn nhanh.
- **Chặn trên bằng ngân sách thời gian của job:** tổng thời gian chờ cộng thời gian gọi không vượt hạn của job; hết hạn thì
  dừng retry và rơi vào mục 3.
- **Lỗi 4xx (trừ giới hạn tốc độ) không retry:** request sai thì gọi lại vẫn sai, chỉ tốn thêm ngân sách. Lỗi do trần chi tiêu hoặc
  hạn mức tài khoản cũng không retry: chờ bao lâu cũng vẫn lỗi, nên hạ cấp ngay (mục 3). Theo docs Anthropic (gọi skill `claude-api` nếu có; không có thì đọc trang "Errors", "Rate limits" tại domain gốc `platform.claude.com`), SDK chính thức mặc định retry 429 vài lần trước khi trả lỗi, và 429 do trần chi tiêu không có retry-after; tầng ngoài không retry thêm. Muốn tránh cả lượt đó thì tắt retry của SDK và tự phân loại lỗi. Nhà cung cấp khác: [Unverified] cho tới khi đọc docs của họ.
- **Lỗi giữa stream xử lý riêng:** SDK chính thức của Anthropic không retry giữa stream [Unverified với nhà cung cấp khác]; code phải quyết định bỏ phần
  đã nhận hay gọi lại từ đầu, và không để phần nhận dở đi tiếp như kết quả hoàn chỉnh.
- Code async dùng client async của SDK, không gọi client đồng bộ trong vòng lặp sự kiện.

### 3. Fail-soft có đánh dấu
- Khi lời gọi lỗi hoặc hết ngân sách, trả **kết quả thay thế mang cờ `degraded`** và ghi **một dòng log có lý do** (mã lỗi,
  hết ngân sách, chưa cấu hình khoá). Không trả kết quả thay thế mà không dấu vết.
- Có **cờ cấu hình** biến lỗi của nhà cung cấp thành **thất bại cứng** (job thất bại thay vì trả kết quả thay thế), để môi trường
  cần độ chính xác bật lên. Kết quả `degraded` không được đi tiếp vào bước không chấp nhận nó (xuất bản, ghi vào dữ liệu gốc).
- **Hoàn tất job không chứng minh lời gọi thật đã chạy:** kiểm bằng cờ `degraded` và dòng log, không bằng trạng thái thành công.

### 4. Ghi usage
- Mỗi lời gọi ghi một bản ghi usage: **chỉ token** (vào, ra), nhà cung cấp, model, kết quả (thành công, lỗi, hạ cấp), thời điểm,
  và nhãn `feature` (tính năng gọi) để biết tính năng nào tốn token. Không ghi nội dung prompt hay output, không ghi số tiền quy đổi.
- Ghi cả lời gọi lỗi và lời gọi bị hạ cấp (token 0), để đối chiếu ngân sách với thực tế.

### 5. Redact output và hash input
- **Redact output trước khi log hay lưu:** văn bản model trả về có thể lặp lại dữ liệu nhạy cảm của input; chạy bộ che (email,
  số định danh, token, khoá) trước khi ghi log, lưu bản tạm hay đưa vào trace.
- **Hash input thay vì lưu nguyên prompt:** cần nhận diện lời gọi lặp hay tái hiện thì lưu băm của prompt (kèm phiên bản
  template), không lưu văn bản gốc trừ khi có yêu cầu lưu và chỗ lưu đã được phân quyền.

### 6. Prompt dự phòng
- Khi lời gọi lỗi mà tính năng vẫn cần văn bản, dùng **prompt dự phòng**: template cố định, ngắn, không phụ thuộc kết quả của
  lời gọi trước, hoặc một lời gọi tới model rẻ hơn. Kết quả từ nhánh này cũng mang cờ `degraded` (mục 3).
- Nhánh dự phòng có test riêng: ép lỗi lời gọi chính, xác nhận ra đúng kết quả và đúng cờ.

### 7. Khoá nhà cung cấp
- **Khoá nhà cung cấp không vào log, lỗi hay prompt.** Lấy khoá tại thời điểm dùng từ nơi lưu secret của project, không
  nhúng vào chuỗi cấu hình dùng chung, không đưa vào thông báo lỗi trả về, không đưa vào nội dung gửi model.
- Khi đọc trace hay log lỗi của SDK, kiểm xem header xác thực có bị ghi nguyên không (che trước khi ghi).

### 8. Output có cấu trúc và tool_use
- Có structured output hoặc strict tool của nhà cung cấp thì dùng. Vẫn kiểm **lý do dừng** (từ chối, bị cắt do giới hạn token) và
  luật nghiệp vụ: schema đúng chưa chắc nội dung đúng. Chi tiết API: gọi skill `claude-api` nếu có; không có thì đọc trang
  "Structured outputs" và "Strict tool use" ở docs nhà cung cấp, domain gốc `platform.claude.com`.
- **Validate tham số tool trước khi dispatch** bằng schema chặt; không nới schema cho vừa output của model.
- Lỗi validate là một nhánh có chủ đích: trả thông báo lỗi có cấu trúc cho model để gọi lại, rồi repair hoặc fallback (mục 6),
  **có trần số vòng**. Không retry vô hạn.
- Bên tiêu thụ parse phòng thủ (thiếu trường, sai kiểu, chuỗi thừa quanh JSON). Phát hiện format lệch dần sau nhiều lượt hội thoại:
  đo tỉ lệ parse lỗi theo thời gian, không chỉ kiểm lần đầu.

### 9. Ranh giới input và guardrail
- **Nội dung bên thứ ba là dữ liệu, không phải chỉ dẫn** (web, file, kết quả RAG, output của tool): đặt ở vị trí dành cho kết quả tool,
  mã hoá chuỗi không tin cậy (JSON-encode), và system prompt nói rõ đó là dữ liệu. Chi tiết: gọi skill `claude-api` nếu có; không có thì đọc trang "Mitigate jailbreaks" tại domain gốc `platform.claude.com`.
- **Lọc hoặc redact dữ liệu nhạy cảm trước khi gửi model.** Khác mục 5: mục 5 che output trước khi log, mục này che input trước khi rời ranh giới.
- **Guardrail nhiều lớp:** sàng lọc input; kiểm soát tất định trong code thay cho lời dặn trong prompt (quyền, hạn mức, điều kiện
  hành động); bộ lọc output tất định cho chính sách nội dung; người duyệt hành động rủi ro cao.
- **Output model là input không tin cậy khi tới sink:** encode theo ngữ cảnh (HTML, JS, SQL), truy vấn tham số hoá, validate trước khi
  tới hàm backend. Output nghe tự tin mà hệ thống sau coi là sự thật thì cần bước kiểm chứng hoặc trích nguồn.
- **System prompt không chứa bí mật hay cấu trúc quyền** (coi như prompt có thể bị lộ). Tool chỉ cấp quyền tối thiểu; kiểm quyền ở code
  phía sau, không hỏi model.
- Giới hạn kích thước input, timeout, quota theo người dùng.
- Các biện pháp này làm mạnh guardrail, không chặn tuyệt đối prompt injection; vì vậy cần nhiều lớp và test bằng input gài chỉ dẫn.

### 10. Prompt, model và thay đổi
- **Pin model theo môi trường** (cấu hình, không hard-code inline). Prompt có **một nguồn**, có version, đổi phải qua review.
- **Nâng model hoặc đổi prompt thì chạy eval** trên tập đại diện ([references/llm-evals.md](references/llm-evals.md)) và đánh giá tác
  động lên từng hệ thống tiêu thụ output. Rollout dần có cờ, quay lại được theo luồng.
- Model hoặc tham số bị deprecated: chạy test hồi quy trước, migrate theo lô; kiểm usage theo model để biết còn chỗ nào dùng bản cũ.
  Lịch từng giai đoạn: gọi skill `claude-api` nếu có; không có thì đọc trang "Model deprecations" tại domain gốc `platform.claude.com`.
- **Chi phí:** prompt caching áp cho phần input tĩnh lặp lại, không phải cache output. Dự báo = khối lượng × token vào/ra × giá × lợi ích cache. Chọn cơ chế (suy luận mở rộng, model nhỏ hơn, batch, streaming) theo yêu cầu độ trễ và khối lượng; chi
  tiết: gọi skill `claude-api` nếu có; không có thì đọc trang "Prompt caching" và "Batch" tại domain gốc `platform.claude.com`.
- **Cách viết prompt:** bắt đầu tối thiểu rồi thêm chỉ dẫn theo lỗi quan sát được; vài ví dụ đa dạng, tiêu biểu thay vì liệt kê luật cho từng ca biên.

### 11. Verify
Theo [references/llm-call-checklist.md](references/llm-call-checklist.md): mỗi mục có một cách kiểm chạy được. Báo kết quả
bằng thứ đếm được (mục nào đã kiểm, mục nào N/A kèm lý do, mục nào chưa kiểm). Với phần slice còn lại, dùng thêm
`robustness/robustness-checklist.md` của `backend-implement`. Tính năng có vòng agent hoặc tool thì kiểm thêm theo
[references/agent-patterns.md](references/agent-patterns.md) và [references/tool-design.md](references/tool-design.md).

## Ranh giới an toàn

- **Không gọi nhà cung cấp thật** trong test hay lúc rà khi chưa được duyệt: dùng fake port; lời gọi thật tốn tiền và có thể gửi
  dữ liệu ra ngoài. Không đặt khoá thật vào file, test hay lệnh.
- Không đưa nội dung prompt, output hay khoá vào báo cáo của skill này; chỉ nêu `file:line` và tên mục.
- Phạm vi là lớp gọi LLM; **không** dựng hạ tầng ngân sách hay bảng usage mới ngoài slice khi chưa được giao, **không** chạy
  migration (thuộc `data-db-migration`), **không** externalize config hay secret (thuộc `backend-migrate-vault-consul`).
- Rà soát mặc định chỉ đọc: ghi finding kèm `file:line`, không tự sửa trừ khi người dùng yêu cầu rõ; con người duyệt diff trước
  merge hoặc push (protected branch: mỗi commit).
- Báo cáo bằng thứ đếm được; nêu phần chưa kiểm và residual risk, không dùng "đảm bảo" hay "loại bỏ" khi chưa có bằng chứng chạy.
