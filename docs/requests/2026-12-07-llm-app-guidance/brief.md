# Brief: Nâng cấp aip dẫn đúng việc xây ứng dụng gọi LLM
- Ngày: 2026-12-07
- Trạng thái: approved

## Vấn đề và loại việc
Bộ đề luyện thi CCDV-F (104 câu, 15 nhóm mẫu) là bản đồ các chủ đề thiết kế ứng dụng gọi Claude: output có cấu trúc và
tool_use, guardrail, pattern agent, quản lý context, đổi model/prompt an toàn, chi phí, SDK, tool/MCP, debug. Đối chiếu với
aip: chỉ có `backend-llm-integration` hướng dẫn ứng dụng gọi LLM, và checklist 7 mục của nó chỉ lo phần vận hành (ngân sách,
backoff, fail-soft, usage, redact output, prompt dự phòng, khoá). `engineering-quality-gate` và `backend-code-review` không
nhắc prompt hay LLM (grep). Loại việc: feature trên nội dung projected (skill, reference), không đổi CLI.

Đề chỉ dùng làm bản đồ chủ đề; nội dung đưa vào aip lấy từ nguồn chính thức (mục Hiện trạng), không lấy từ đáp án đề.

15 nhóm của đề (tên do file đề đặt, chép lại để design không phải mở file ngoài repo): (1) ràng buộc định dạng và validate
đầu ra/tool_use; (2) quản lý ngữ cảnh; (3) kiến trúc agent và workflow; (4) chẩn đoán, làm rõ trước khi hành động; (5) thay
đổi an toàn: nâng cấp model, migrate, eval; (6) chọn model và cơ chế API theo yêu cầu; (7) chi phí token; (8) SDK, tích hợp và
nền tảng triển khai; (9) tool, Skill, MCP; (10) guardrail, input không tin cậy, dữ liệu nhạy cảm; (11) cơ chế cưỡng chế thay
cho lời dặn; (12) cấu hình, secrets, prompt và cấu hình Claude Code; (13) prompt engineering; (14) khái niệm nền của LLM;
(15) quy trình kỹ thuật phần mềm.

## Vì sao bây giờ và thành công trông thế nào
Dev dùng aip để làm tính năng có gọi Claude hiện được dẫn tới checklist vận hành nhưng không được nhắc các lỗi thiết kế hay
gặp: dispatch tool khi tham số sai schema, đưa nội dung bên thứ ba vào prompt như lệnh, retry hai tầng chồng retry của SDK,
nhồi toàn bộ lịch sử vào mọi bước, nâng model không qua eval. Thành công khi:
- Mỗi nhóm trong 15 nhóm của đề (trừ nhóm "khái niệm nền" và quyền project của gói Team) có ít nhất một skill hoặc reference
  của aip trỏ tới; bảng đối chiếu nhóm → file nằm trong design.
- `backend-code-review` có chiều review cho diff gọi LLM; `engineering-quality-gate` có mục review đối chiếu OWASP Top 10 cho
  LLM (LLM01–LLM10:2025).
- Mục Backoff của `backend-llm-integration` không còn dẫn tới retry hai tầng với SDK.
- `node scripts/routing-score.mjs` không tụt dưới `test/routing/rank1.lock.json`; `npm test` xanh; version bump đúng plugin bị
  sửa và `plugins/_versions.lock.json` khớp build.

## Goal, non-goal, anti-goal
- **Goal (9 mảng, P1–P3):**
  - P1: output có cấu trúc và tool_use (structured outputs / strict tool use khi có, vẫn kiểm stop_reason và luật nghiệp vụ,
    lỗi validate là nhánh retry/repair/fallback); input không tin cậy và guardrail nhiều lớp (nội dung bên thứ ba là dữ liệu,
    lọc dữ liệu nhạy cảm trước khi gửi model, bộ lọc output tất định, kiểm chứng output tự tin) cùng mục OWASP LLM trong review
    và quét bảo mật; pattern agent và context (workflow trước agent, routing, orchestrator-workers, evaluator-optimizer,
    tách lời gọi theo giai đoạn, checkpoint/resume, tool-result clearing, compaction, ghi chú ngoài, cô lập context subagent,
    vòng đời session).
  - P2: đổi prompt/model an toàn (pin model theo môi trường, prompt một nguồn có review, nâng model qua eval + feature flag,
    deprecation: regression test rồi migrate theo lô) kèm hướng dẫn dựng eval cho prompt của ứng dụng; chi phí (nhãn
    `feature` trong bản ghi usage, caching phần tĩnh, mô hình dự báo chi phí); retry dựa vào SDK.
  - P3: khối câu hỏi cho tính năng LLM trong elicitation của `engineering-spec-writing` (mục tiêu chất lượng/độ trễ/chi phí,
    ranh giới dữ liệu, tính chất ưu tiên); nhánh LLM trong `engineering-debugging` (trace đầy đủ đã redact, phân loại lỗi
    trước khi sửa); thiết kế tool và MCP (mô tả, gộp tool chồng chéo, lỗi có hướng sửa, STDIO cho local, HTTP khi dùng chung,
    Skill hay MCP).
- **Non-goal:** công cụ hay tài liệu ôn thi CCDV-F trong aip; skill frontend; chạy eval thật (`claude plugin eval`,
  `eval-run.mjs`) khi chưa được duyệt; đổi CLI, hook hay adapter.
- **Anti-goal:** ghi model ID, giá, tên tham số hay beta header cụ thể của API vào skill aip (cũ nhanh; trỏ skill `claude-api`
  hoặc docs chính thức); khẳng định `claude-api` luôn có (Codex, Cursor, Antigravity không có); làm routing skill khác tụt;
  chép nguyên văn nội dung `claude-api`, docs Anthropic hay OWASP.

## Hiện trạng và tham khảo đã thấy
- Đề: `C:\Users\ldmle\Downloads\Luyện thi CCDV-F.html` (ngoài repo), 104 câu + bảng 15 nhóm. File tự đánh dấu đáp án câu 25
  đáng nghi; 8 câu bị cắt chữ ở phương án.
- `plugins/backend/skills/backend-llm-integration/SKILL.md` (mục 0–8), `references/llm-call-checklist.md` (7 mục),
  `references/mcp-llm.md` (chỉ chuyện server MCP gọi LLM hay dùng sampling). Backend 1.16.7, engineering 2.17.5.
- `plugins/_published.json`: `backend/backend-llm-integration` và `backend/backend-code-review` published theo skill; plugin
  `engineering` published nguyên plugin. Mọi skill đích đều published, nội dung mới không rơi vào `build/claude/drafts/`.
- `docs/requests/2026-12-04-claude-api-integration/brief.md`: chuỗi dẫn `backend-implement`/`backend-code-review` →
  `backend-llm-integration` → `claude-api` và anti-goal không ghi dữ kiện API cụ thể.
- Grep `plugins/*/skills`, `core/skills`, `workflows`: không có "tool_use", "structured output", "guardrail", "few-shot",
  "compaction" cho ứng dụng người dùng; "prompt" không có trong `engineering-quality-gate`.
- Nguồn đã đọc (2026-12-07, qua subagent web-fetch):
  - anthropic.com/engineering: building-effective-agents, effective-context-engineering-for-ai-agents,
    writing-tools-for-agents, multi-agent-research-system.
  - platform.claude.com/docs/en: define-tools, strict-tool-use, handle-tool-calls, parallel-tool-use, structured-outputs,
    prompt-caching, batch-processing, reduce-hallucinations, mitigate-jailbreaks, context-editing, api/rate-limits,
    api/errors, model-deprecations, develop-tests.
  - genai.owasp.org/llm-top-10 (bản 2025): danh sách 10 mục; chi tiết LLM01–LLM05.
- Điểm research làm đổi nội dung so với đề:
  - Có structured outputs và strict tool use phía API; validate vẫn cần cho refusal, bị cắt do giới hạn token, luật nghiệp vụ.
  - SDK mặc định retry 2 lần, tôn trọng retry-after; lỗi giữa stream không được retry; 429 do trần chi tiêu retry vô ích.
  - temperature/top_p bị gỡ ở phiên bản API 2026-10-21: phương án "chỉnh temperature" trong đề (Q46, Q72) đã lỗi thời.
  - Chống injection gián tiếp: nội dung bên thứ ba chỉ nằm trong tool_result, chuỗi không tin cậy JSON-encode, system prompt
    nói rõ là dữ liệu; các biện pháp chỉ làm mạnh guardrail, không chặn tuyệt đối.
  - Deprecation báo trước ít nhất 60 ngày; model retired trả 404; alias retire cùng snapshot.
  - Bài context engineering khuyên bắt đầu prompt tối thiểu rồi thêm theo lỗi quan sát được, trái với đáp án câu 25.
- **Chưa xem:** chi tiết OWASP LLM06–LLM10 (mới có tên); trang compaction, handling-stop-reasons, tool-runner của docs;
  `backend-code-review/references/review-dimensions.md` toàn bộ; `engineering-debugging` thân skill;
  `engineering-spec-writing/references/elicitation.md` toàn bộ; `ops-observability` (câu Q17 phân mức lỗi có thể đã phủ).

## Hướng đã cân nhắc
- **A. Mở rộng skill có sẵn (chọn).** `backend-llm-integration` làm trung tâm: thêm mục checklist (output có cấu trúc,
  ranh giới input, retry dựa SDK, nhãn feature) và reference mới (pattern agent + context, thiết kế tool/MCP, eval và đổi
  model/prompt); thêm chiều LLM vào `backend-code-review`, mục OWASP LLM vào `engineering-quality-gate`, khối câu hỏi LLM vào
  elicitation của `engineering-spec-writing`, nhánh LLM vào `engineering-debugging`. Không thêm route mới, ít rủi ro routing;
  đánh đổi: nội dung pattern agent nằm dưới plugin backend dù không riêng backend, và `backend-llm-integration` phình (cần
  mục lục reference theo contract 81-references).
- **B. Thêm skill `engineering-llm-app-design` (loại).** Tách phần thiết kế (pattern, context, tool/MCP, eval, chi phí) khỏi
  phần code như cặp `backend-api-contract`/`backend-implement`. Đúng tầng hơn, nhưng thêm route, dòng orchestrator, mục
  `_published.json`, eval case kích hoạt, và rủi ro routing đang sát ngưỡng.
- **C. Một reference tổng trong `core` (loại).** Ít file nhưng không có trigger nào dẫn tới, review và quét bảo mật vẫn mù LLM.

## Quyết định của agent
- Chọn hướng A (người dùng giao "để agent chọn" vị trí nội dung).
- Slug `llm-app-guidance`.
- Chia part theo plugin: backend (`backend-llm-integration`, `backend-code-review`), engineering (`engineering-quality-gate`,
  `engineering-spec-writing`, `engineering-debugging`); phân part chi tiết để ở plan.
- Nội dung chỉ nêu cơ chế và cách kiểm, trỏ skill `claude-api` hoặc docs chính thức cho tên tham số và số liệu. Khi không
  có `claude-api` (Codex, Cursor, Antigravity): trỏ docs của nhà cung cấp theo tên trang (vd "Strict tool use",
  "Mitigate jailbreaks") kèm domain gốc, không ghi đường dẫn sâu.
- (builder check) Đọc chi tiết OWASP LLM06–LLM10 ở bước design, trước khi viết mục review; chưa đọc thì không viết nội dung
  cho mục đó.
- (builder check) Các file "Chưa xem" đọc ở bước design, trước khi chốt bảng nhóm → file và phân part; nhóm nào skill có sẵn
  đã phủ (vd Q17 ở `ops-observability`) thì chỉ ghi vào bảng, không thêm nội dung.
- (builder check) Được mở rộng phần "Dùng khi" trong `description` của skill bị sửa, với điều kiện `routing-score.mjs` không
  tụt dưới lock; tụt thì bỏ thay đổi description, giữ thân skill.
- (builder check) `phạm-vi: code-be` giữ như request `claude-api-integration`: nội dung chính thuộc plugin backend, và dòng
  `workflow-feature` của orchestrator chỉ nhận `code-be, code-fe, fullstack`; phần engineering đi cùng request.
- (builder check) Một request cho cả P1–P3 (người dùng chọn); plan được chia part và merge từng part.

## Phần đoán
- [giả định] Không làm tài liệu ôn thi trong aip (người dùng xác nhận playback không phản đối).
- [giả định] Hai nhóm bỏ qua: "khái niệm nền LLM" (giải thích, không phải việc agent làm) và quyền project gói Team (Q91,
  nằm ngoài code).
- [giả định] Không cần eval case mới cho kích hoạt skill vì không thêm skill; có thêm thì chỉ thêm, không chạy khi chưa duyệt.

## Định tuyến
loại-việc: feature
phạm-vi: code-be
đầu-ra-mong-đợi: backend-llm-integration có checklist và reference cho output có cấu trúc, ranh giới input, pattern agent/context, tool/MCP, eval và đổi model; review/quét bảo mật có mục LLM theo OWASP; elicitation và debugging có nhánh LLM; version + lock khớp, npm test xanh
rủi-ro: thêm thân skill backend và engineering làm routing tụt dưới ngưỡng rank1; reference ghi dữ kiện API sẽ cũ
ứng-viên-route: [workflow-feature]
route-đã-duyệt: workflow-feature
