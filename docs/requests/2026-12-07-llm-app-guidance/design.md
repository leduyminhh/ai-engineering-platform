# Thiết kế: aip dẫn đúng việc xây ứng dụng gọi LLM
- Ngày: 2026-12-07
- Trạng thái: approved
- Requirement: [requirement.md](requirement.md)
## Vấn đề và lý do
Bộ đề luyện thi CCDV-F chỉ là bản đồ chủ đề; nội dung lấy từ nguồn chính thức (ghi chú ở `.aip/runs/2026-12-07-llm-app-guidance/research.md`, brief mục "Hiện trạng"). Đối chiếu với aip: `backend-llm-integration` có 7 mục kiểm, toàn phần vận hành (ngân sách, backoff, fail-soft, usage, redact output, prompt dự phòng, khoá). Các lỗi thiết kế dev hay gặp không được nhắc: dispatch tool khi tham số sai schema, đưa nội dung bên thứ ba vào prompt như lệnh, retry hai tầng chồng retry của SDK, nhồi toàn bộ lịch sử vào mọi bước, nâng model không qua eval.

Hai kết quả đọc lại repo ngày 2026-12-07, khác brief:
- `backend-code-review/SKILL.md` dòng 73 đã có một dòng trỏ checklist `backend-llm-integration` (request `claude-api-integration`). Còn thiếu là trục có dấu hiệu cụ thể trong `references/review-dimensions.md`.
- Mục Backoff hiện tại ("backoff luỹ thừa có jitter, số lần có trần") dẫn tới retry hai tầng nếu code gọi qua SDK chính thức đã tự retry.
## Quyết định đã chốt
- **Hướng A: mở rộng skill có sẵn.** `backend-llm-integration` là trung tâm; thêm trục vào `backend-code-review`, vùng vào `engineering-quality-gate`, khối câu hỏi vào `engineering-spec-writing`, nhánh vào `engineering-debugging`. Không thêm skill, không thêm route orchestrator.
- **Trung lập nhà cung cấp.** Chỉ nêu cơ chế và cách kiểm. Không ghi model ID, giá, tên tham số hay beta header. Chi tiết API: trỏ skill `claude-api` khi có; không có thì trỏ docs nhà cung cấp theo TÊN trang (vd "Strict tool use", "Mitigate jailbreaks", "Prompt caching", "Model deprecations") kèm domain gốc.
- **OWASP dẫn theo tên rủi ro**, nguồn ghi là OWASP Top 10 for LLM Applications bản 2025; một dòng nêu bản 2026 đổi thứ tự và thêm "Hidden Context Exposure" (chưa đọc chi tiết).
- **Version:** backend 1.16.7 → 1.17.0, engineering 2.17.5 → 2.18.0; chạy `node cli/lib/versions.mjs --lock` sau build.
- **`description` của `backend-llm-integration`** ≤ 500 ký tự (`skill-quality/R5`), được mở rộng phần "Dùng khi"; thêm 2 prompt positive viết mù vào `test/routing/backend-llm-integration.json`. `node scripts/routing-score.mjs` không tụt dưới `test/routing/rank1.lock.json`; tụt thì bỏ đổi `description`, giữ thân skill.
- **Không thêm eval case, không chạy eval** (non-goal).

### Quyết định của agent
- **Không chia part** (đổi so với ghi chú "chia part theo plugin" của brief): một `plan.md`, task tuần tự. Lý do: khoảng 10 file markdown, nhỏ; hai plugin cùng ghi `plugins/_versions.lock.json` nên part song song sẽ đụng file chung. Brief ghi phân part chi tiết "để ở plan", nên đổi ở đây không mâu thuẫn quyết định người dùng; người duyệt design có thể đảo lại.
- **Đánh số mục mới của SKILL.md và checklist là 8, 9, 10; `Verify` thành 11.** Mục 1–7 của skill và checklist giữ khớp nhau, ba mục mới cũng khớp nhau. [giả định] Không file nào ngoài skill này trỏ tới "mục 8" (Verify) của nó; chưa kiểm từng hit của `grep "mục 8"` trong `plugins/`, nên builder chạy `grep -rn "llm-integration" plugins` và đọc các dòng trỏ số mục trước khi đổi số.
- **Một mở rộng nhỏ ngoài danh sách của người giao:** trong mục 10 thêm một dòng về cách viết prompt (bắt đầu tối thiểu rồi thêm theo lỗi quan sát được; vài ví dụ đa dạng thay vì liệt kê luật ca biên), lấy từ nguồn context engineering trong research. Lý do: nhóm 13 của đề không có file đích nào khác. Bỏ dòng này thì nhóm 13 chỉ còn trỏ `llm-evals.md` và mục đổi prompt.
- **Ưu tiên khi nguồn mâu thuẫn:** nguồn chính thức thắng đáp án đề. Đề dùng phương án "chỉnh temperature" (Q46, Q72) và "siết thêm quy tắc mâu thuẫn" (Q25); research cho thấy tham số sampling đã bị gỡ ở phiên bản API mới và nguồn khuyên prompt tối thiểu. Nội dung aip không nêu hai phương án đó.
- **`mcp-llm.md` bảy mục:** câu "cả bảy mục của `llm-call-checklist.md`" sửa thành "bảy mục đầu", vì checklist lên mười mục và bảng của file chỉ ánh xạ bảy.

### Hướng đã loại
- **B. Thêm skill `engineering-llm-app-design`.** Tách phần thiết kế (pattern, context, tool/MCP, eval, chi phí) khỏi phần code như cặp `backend-api-contract`/`backend-implement`; đúng tầng hơn. Loại vì thêm route, dòng orchestrator, mục `_published.json`, eval case kích hoạt, và routing đang sát ngưỡng (positive 76% so với khoá 76).
- **C. Một reference tổng trong `core`.** Ít file nhưng không trigger nào dẫn tới; review và quét bảo mật vẫn mù LLM. Loại.
- Đánh đổi của A (đã nhận): nội dung pattern agent nằm dưới plugin backend dù không riêng backend; `backend-llm-integration` phình, nên phần dài tách sang reference có `## Mục lục` (contract 81).
## Thiết kế
Mọi đường dẫn tính từ gốc repo. Dưới đây là phạm vi từng file, không phải văn bản chốt; builder viết bằng văn phong skill hiện có (câu ngắn, tiếng Việt có dấu, dòng "Cách kiểm" chạy được).

### A. `plugins/backend/skills/backend-llm-integration/SKILL.md`
- **Frontmatter `description`:** mở rộng "Dùng khi" cho output có cấu trúc/tool_use, prompt injection, pattern agent/context. Bản nháp (đo bằng `node`, 500 ký tự, đúng biên, builder rút nếu cần): "Thêm hoặc rà phần backend gọi LLM (mô hình ngôn ngữ): ngân sách theo ngày, retry dựa SDK, fail-soft có đánh dấu, ghi usage, redact output, output có cấu trúc/tool_use, chống prompt injection, pattern agent và context, đổi model/prompt qua eval. Dùng khi người dùng muốn "tích hợp LLM vào backend", "fail-soft khi LLM lỗi", "ngân sách cho lời gọi LLM", "validate tool_use", "chống prompt injection". Không dùng khi code slice không gọi LLM → backend-implement; review diff chung → backend-code-review." Bản nháp bỏ cụm `"redact output của LLM"` của bản cũ; nếu routing positive tụt, khôi phục cụm đó và rút phần liệt kê trước "Dùng khi".
- **Đoạn mở đầu:** "bảy mục" → "mười mục"; thêm một câu nêu ba mục mới.
- **Mục 2 Backoff:** dựa retry có sẵn của SDK chính thức (cấu hình số lần); chỉ thêm tầng ngoài khi cần chặn theo hạn job hoặc SDK không retry; **cấm retry hai tầng chồng nhau**; không retry lỗi do trần chi tiêu hoặc hạn mức tài khoản (retry vô ích); lỗi giữa stream SDK không tự retry nên xử lý riêng; code async dùng client async. Giữ các dòng hiện có về jitter, trần số lần, chặn theo hạn job, 4xx không retry, nhưng viết lại cho khớp (backoff luỹ thừa có jitter áp cho tầng ngoài).
- **Mục 4 Ghi usage:** thêm nhãn `feature` (tính năng gọi) vào bản ghi, để biết tính năng nào tốn token; vẫn chỉ token, không nội dung, không tiền.
- **Mục mới 8 "Output có cấu trúc và tool_use":** dùng structured output hoặc strict tool của nhà cung cấp khi có; vẫn kiểm lý do dừng (từ chối, bị cắt do giới hạn token) và luật nghiệp vụ; validate tham số tool trước khi dispatch với schema chặt (không nới schema theo model); lỗi validate là nhánh có retry kèm thông báo lỗi có cấu trúc trả cho model, rồi repair hoặc fallback, có trần vòng; parse phòng thủ ở bên tiêu thụ; phát hiện format lệch dần sau nhiều lượt.
- **Mục mới 9 "Ranh giới input và guardrail":** nội dung bên thứ ba (web, file, RAG, output tool) là dữ liệu, đặt ở vị trí dành cho kết quả tool, mã hoá chuỗi không tin cậy, system prompt nói rõ đó là dữ liệu; lọc hoặc redact dữ liệu nhạy cảm **trước khi gửi model** (khác mục 5, vốn redact output); guardrail nhiều lớp: sàng lọc input, kiểm soát tất định trong code thay cho lời dặn prompt, bộ lọc output tất định cho chính sách nội dung, người duyệt hành động rủi ro cao; output model là input không tin cậy khi tới sink (encode theo ngữ cảnh, truy vấn tham số hoá); system prompt không chứa bí mật hay cấu trúc quyền; tool chỉ cấp quyền tối thiểu; output nghe tự tin mà hệ thống sau coi là sự thật thì có bước kiểm chứng hoặc trích nguồn; giới hạn kích thước input, timeout, quota theo người dùng. Câu chốt: các biện pháp làm mạnh guardrail, không chặn tuyệt đối.
- **Mục mới 10 "Prompt, model và thay đổi":** pin model theo môi trường; prompt một nguồn, có version, đổi phải qua review, không hard-code prompt hay model inline; nâng model hoặc đổi prompt thì chạy eval trên tập đại diện ([references/llm-evals.md](references/llm-evals.md)), đánh giá tác động lên từng hệ thống tiêu thụ, rollout dần có cờ và quay lại được theo luồng; model hoặc tham số deprecated: test hồi quy trước, migrate theo lô; chi phí: cache phần tĩnh lặp lại của prompt (không cache output), dự báo = khối lượng × token vào/ra × giá × lợi ích cache, giá output khác giá input; chọn cơ chế (suy luận mở rộng, model nhỏ, batch, streaming) theo yêu cầu độ trễ và khối lượng, trỏ `claude-api` nếu có hoặc docs nhà cung cấp; một dòng về cách viết prompt (xem "Quyết định của agent").
- **Mục 11 Verify** (đổi số): trỏ checklist; thêm một câu trỏ `references/agent-patterns.md` và `references/tool-design.md` khi tính năng có vòng agent hoặc tool.
- **Tiền đề:** thêm một gạch đầu dòng trỏ ba reference mới (khi nào đọc cái nào). Dòng `claude-api` hiện có (dòng 27–28) giữ nguyên.

### B. `references/llm-call-checklist.md`
Sửa mục 2 và 4 theo A. Thêm `## 8.`, `## 9.`, `## 10.` mỗi mục 3–5 dòng `- [ ]`, mỗi dòng có "Cách kiểm:" chạy được, cùng định dạng file hiện có. Ví dụ cách kiểm: fake port trả tool_use sai schema và xác nhận tool không bị gọi (mục 8); đặt chuỗi giống lệnh vào kết quả tool giả và xác nhận không nằm ngoài vị trí kết quả tool trong request đã dựng (mục 9); tìm model ID hoặc prompt hard-code bằng `grep` (mục 10). File dự kiến ~65 dòng, dưới 100, nên chưa cần `## Mục lục`; vượt 100 thì thêm theo contract 81.

### C. `references/agent-patterns.md` (mới)
H2, theo thứ tự (kèm `## Mục lục` ở đầu nếu > 100 dòng):
1. **Workflow trước, agent sau:** workflow chạy theo đường code định trước, agent tự chọn quy trình; bắt đầu từ một lời gọi, chỉ thêm khi đo được lợi ích; agent chỉ ở điểm cần quyết định.
2. **Năm pattern workflow** và khi nào dùng: chaining có cổng kiểm giữa bước, routing, parallelization, orchestrator-workers, evaluator-optimizer (tiêu chí rõ thì dùng).
3. **Tách lời gọi theo giai đoạn** khi tiêu chí khác nhau; dùng graph khi cần lặp qua lại.
4. **Điều kiện dừng và trần vòng:** mọi vòng agent có trần số vòng và điều kiện dừng tường minh; lỗi cộng dồn qua các bước.
5. **Multi-agent:** tốn token nhiều lần so với một agent, chỉ dùng cho việc giá trị cao, rộng, song song được; không hợp việc phụ thuộc chặt. Giao việc subagent có mục tiêu, định dạng output, tool/nguồn, ranh giới; agent chính giữ ngân sách tool; validate output subagent theo schema chung; hợp đồng bàn giao.
6. **Quản lý context:** tập token nhỏ nhất, tín hiệu cao; tool-result clearing, compaction, ghi chú ngoài, cô lập context subagent, truy xuất đúng lúc; chọn theo việc; cảnh báo clearing làm mất cache tiền tố.
7. **Vòng đời session:** hết hạn, reset, không mang context cũ sang việc mới.
8. **Checkpoint và resume** cho việc dài, không chạy lại từ đầu.
9. **Dùng Agent SDK:** để SDK lo vòng lặp; tuỳ biến xét từng cái theo lý do, trỏ `claude-api` nếu có hoặc docs.

### D. `references/tool-design.md` (mới) và `mcp-llm.md`
H2: **Mô tả tool** (mục đích, khi dùng và không dùng, nghĩa tham số, ví dụ và ca biên); **Gộp tool và đặt tên** (gộp tool chồng chéo, namespace theo dịch vụ, tool theo workflow không theo endpoint); **Schema và tham số** (tên rõ, schema chặt); **Kết quả và lỗi trả về** (trường tín hiệu cao, phân trang và giới hạn mặc định hợp lý, lỗi nói cách sửa kèm ví dụ input đúng); **MCP** (resources, tools, prompts; STDIO cho tiến trình cục bộ; HTTP khi nhiều ứng dụng dùng chung, trỏ mục 3 "Bảo mật tối thiểu cho server HTTP" của `mcp-llm.md`); **Chọn Skill, MCP, tool tự viết hay mở rộng built-in** theo phạm vi dùng lại. `mcp-llm.md`: thêm một dòng ở đầu trỏ `tool-design.md`, và sửa "cả bảy mục" thành "bảy mục đầu".

### E. `references/llm-evals.md` (mới)
H2: **Tiêu chí thành công** (đo được: chất lượng, độ trễ, chi phí); **Tập test** (phản ánh phân bố thật kèm ca biên; giữ riêng một tập không dùng để chỉnh prompt); **Chấm điểm** (tự động trước); **LLM-judge** (rubric chi tiết, kiểm độ tin cậy với người); **Khi nào chạy lại** (đổi prompt, đổi model, nâng SDK); **Cổng cho mục 10** (kết quả eval là điều kiện trước rollout; ghi tập, số lần chạy, ngưỡng). Không chạy eval thật trong request này; reference chỉ hướng dẫn dev dựng eval cho ứng dụng của họ.

### F. `plugins/backend/skills/backend-code-review/references/review-dimensions.md`
Thêm `## Trục 7 — Lời gọi LLM` đặt trước `## Cỡ thay đổi`, và dòng `- Trục 7 — Lời gọi LLM` ở `## Mục lục` (đúng thứ tự H2, contract 81). Tám dấu hiệu, mỗi dòng bắt đầu bằng chữ đậm như các trục khác: prompt hoặc model hard-code inline; tham số tool chưa validate trước dispatch; output model vào sink chưa encode; nội dung ngoài trộn vào system prompt; retry chồng retry SDK; vòng agent không trần; thiếu test cho nhánh lỗi hoặc fallback; bí mật trong prompt. Kèm một câu trỏ `backend-llm-integration` (`references/llm-call-checklist.md`) viết thành đoạn văn thường ngay dưới tiêu đề trục, không bắt đầu bằng `- **`, để AC1.5 đếm đúng 8; tám dấu hiệu không có dòng con `- **`. `SKILL.md` của `backend-code-review`: đọc rồi, mục `### 1.` có liệt kê trục (dòng 75–84) và đã có dòng LLM (dòng 73). Quyết định: **sửa dòng 73** để nhắc thêm "trục Lời gọi LLM của `review-dimensions.md`", không thêm dòng. Nếu thêm sẽ cần cập nhật "trục cố định" ở dòng 71; không làm.

### G. `plugins/engineering/skills/engineering-quality-gate/`
`references/security-review-areas.md`: tiêu đề và đoạn mở đầu "5 vùng" → "6 vùng"; dòng ánh xạ ở `## Ánh xạ với vùng rủi ro` ("file này gom checklist thành 5 vùng") sửa số và thêm một dòng bảng: vùng của workflow không có mục LLM; ghi "không có vùng tương ứng ở workflow, nạp `6. Ứng dụng gọi LLM` khi code gọi model". Thêm `## 6. Ứng dụng gọi LLM`: một dòng nguồn (OWASP Top 10 for LLM Applications bản 2025; bản 2026 đổi thứ tự và thêm "Hidden Context Exposure", chưa đọc chi tiết) và 10 điểm kiểm, mỗi điểm gắn tên rủi ro, lấy từ mục OWASP của research.md (Prompt Injection, Sensitive Information Disclosure, Supply Chain, Data and Model Poisoning, Improper Output Handling, Excessive Agency, System Prompt Leakage, Vector and Embedding Weaknesses, Misinformation, Unbounded Consumption). Mỗi điểm 1–2 dòng, diễn đạt lại; điểm Prompt Injection nêu không có cách chặn tuyệt đối. File hiện 73 dòng, thêm khoảng 25 dòng sẽ vượt 100: **thêm `## Mục lục`** ngay trước H2 đầu tiên (`## Ánh xạ với vùng rủi ro`) liệt kê nguyên văn mọi H2 còn lại. Cũng sửa "5 vùng" ở `SKILL.md` dòng 167 và `references/security-rule-engine.md` dòng 42; builder đọc `SKILL.md` dòng 16 và 107 và chỉ sửa nếu có nêu số vùng.

### H. `plugins/engineering/skills/engineering-spec-writing/references/elicitation.md`
Thêm `## Khi tính năng gọi LLM` sau `## Nhóm 8 — Tiêu chí chấp nhận`, trước `## Sau khi làm rõ`; không đánh lại số nhóm. Sáu gạch đầu dòng dạng câu gợi ý (như các nhóm khác, không đọc ra): mục tiêu chất lượng, độ trễ, chi phí đo được; dữ liệu nào được rời ranh giới tới model; tính chất ưu tiên khi hai tính chất xung đột; LLM đặt ở đâu cạnh hệ thống tất định hiện có; cần workflow hay agent (trỏ `agent-patterns.md` của `backend-llm-integration`); tập eval nghiệm thu. Đoạn mở đầu của file nói "tám nhóm": thêm một cụm nêu khối bổ sung này, không đổi số tám.

### I. `plugins/engineering/skills/engineering-debugging/`
`references/llm-failures.md` (mới), H2: **Ghi trace đủ** (system, messages, tham số, output, lý do dừng; đã redact); **So lần đúng và sai**; **Phân loại trước khi sửa** (bịa thông tin, mất context, injection, lệch định dạng, từ chối, cắt do giới hạn token; mỗi loại một dòng: dấu hiệu và hướng kiểm); **Output khác nhau giữa các lần** là tính chất sinh, không phải bug; **Không sửa khi chưa phân loại** (đừng đổi model hay thêm prompt). `SKILL.md`: thêm đúng một gạch đầu dòng ở "Kỹ thuật theo loại lỗi", sau hai dòng hiện có: "Lỗi từ ứng dụng gọi LLM (output sai, lệch định dạng, từ chối, bị cắt): [references/llm-failures.md](references/llm-failures.md)." Không đổi `description`, không đổi bốn pha.

### J. `test/routing/backend-llm-integration.json`
Thêm 2 positive viết mù (không chép cụm trong `description`): một về output có cấu trúc hoặc tool_use (vd người dùng kể model trả JSON lệch schema làm bước xử lý sau chết), một về prompt injection hoặc input không tin cậy (vd người dùng kể nội dung trang web do khách dán vào bị đưa thẳng cho model). Chốt câu chữ khi viết; kiểm bằng `routing-score.mjs`. Hai prompt mô tả triệu chứng bằng lời thường, không dùng tên kỹ thuật như "tool_use" hay "prompt injection".

### K. `test/content/50-enrich-backend.pin.mjs`
Ca AC4.3 của file pin này so `description` của `backend-llm-integration` với chuỗi D6 nguyên văn, nên đổi `description` (A) làm ca đó đỏ. Chỉ sửa hằng `D6` thành đúng `description` mới đã chốt (giữ tên hằng, giữ mọi assert khác). Các cụm pin còn lại phải còn trong `SKILL.md` sau khi viết lại mục 2 và các mục khác: `ngân sách theo ngày`, `đặt chỗ`, `jitter`, `4xx`, `degraded`, `lý do`, `thất bại cứng`, `không chứng minh`, usage và token trên một dòng, `redact`, `hash`, `prompt dự phòng`, và `khoá` … `log` … `lỗi` … `prompt` trên một dòng; `SKILL.md` ≤ 300 dòng. Nếu routing buộc giữ `description` cũ thì không sửa file này.

### Bảng 15 nhóm → file
Cột "File đích" dùng mã A–K của mục Thiết kế ở trên (mỗi mã ứng với đường dẫn ghi ở tiêu đề mục) hoặc tên cơ chế aip có sẵn.
| Nhóm | Tên nhóm (theo đề) | File đích | Ghi chú |
|---|---|---|---|
| 1 | Ràng buộc định dạng và validate đầu ra/tool_use | A mục 8; B mục 8; F trục 7 | Có |
| 2 | Quản lý ngữ cảnh | C mục "Quản lý context" | Có |
| 3 | Kiến trúc agent và workflow | C; D (hợp đồng tool) | Có; subagent contract của chính aip đã có ở `core:plan-execution` và `agents-in-ci.md`, không đổi |
| 4 | Chẩn đoán, làm rõ trước khi hành động | I (`llm-failures.md`); H (khối câu hỏi) | Có |
| 5 | Thay đổi an toàn: nâng cấp model, migrate, eval | A mục 10; E (`llm-evals.md`) | Có |
| 6 | Chọn model và cơ chế API theo yêu cầu | A mục 10 (chọn cơ chế, trỏ `claude-api` hoặc docs); C | Có, chỉ nêu tiêu chí chọn, không nêu tên tham số |
| 7 | Chi phí token | A mục 4 (nhãn `feature`) và mục 10 (cache, dự báo); B | Có |
| 8 | SDK, tích hợp và nền tảng triển khai | A mục 2 (retry dựa SDK, client async); C mục "Dùng Agent SDK" | Có; nền tảng triển khai cụ thể (dịch vụ cloud) chỉ trỏ docs, không viết |
| 9 | Tool, Skill, MCP | D (`tool-design.md`); `mcp-llm.md` | Có |
| 10 | Guardrail, input không tin cậy, dữ liệu nhạy cảm | A mục 9; B mục 9; F trục 7; G vùng 6 | Có |
| 11 | Cơ chế cưỡng chế thay cho lời dặn | A mục 9 (kiểm soát tất định trong code); phần aip đã có: `core/hooks` (guard-bash, guard-files, gate-stop) | Có cho ứng dụng của dev; hook của aip đã có sẵn, không đổi |
| 12 | Cấu hình, secrets, prompt và cấu hình Claude Code | A mục 7 (khoá, đã có) và mục 9 (system prompt không chứa bí mật), mục 10 (prompt một nguồn); phần aip đã có: `aip init`, `.claude/aip-gate.json`, `docs/aip-gate.md` | Có; quyền project gói Team (Q91) nằm ngoài code, không làm |
| 13 | Prompt engineering | A mục 10 (dòng cách viết prompt); E | Có, mở rộng nhỏ của agent |
| 14 | Khái niệm nền của LLM | không làm | Là giải thích khái niệm, không phải việc agent làm; theo brief |
| 15 | Quy trình kỹ thuật phần mềm | F; G; H; phần aip đã có: `workflow-feature`, `core:git-workflow`, `backend-code-review` | Có; quy trình chung đã có sẵn ở aip, request này chỉ thêm chiều LLM |
## Ảnh hưởng spec
Không ảnh hưởng: không đổi yêu cầu R nào của `docs/specs/skill-quality/spec.md`. R5 (3 skill, `description` ≤ 500, dữ liệu routing ≥ 3 positive và ≥ 2 negative) vẫn đúng với 6 positive và 3 negative; R6 (contract 81-references) chỉ được đáp ứng bởi file mới, không đổi quy tắc; request không chạy `routing-score.mjs --lock` nên khoá R1 không đổi. Ghi nhận: R5 nêu khoá "positive 69 và negative 94", còn khoá thật là 76 và 95; sai lệch có từ trước, ngoài phạm vi request này. Các năng lực khác (`projection`, `workflows`, `hooks-gates`) không đổi hành vi: nội dung skill là dữ liệu được chiếu, không đổi cơ chế chiếu.
## Ngoài phạm vi và anti-goal
- Non-goal: công cụ hay tài liệu ôn thi CCDV-F; skill frontend; chạy eval thật (`claude plugin eval`, `eval-run.mjs`); đổi CLI, hook, adapter; eval case mới.
- Anti-goal: ghi model ID, giá, tên tham số hay beta header; khẳng định `claude-api` luôn có (Codex, Cursor, Antigravity không có); làm routing skill khác tụt; chép nguyên văn nội dung `claude-api`, docs nhà cung cấp hay OWASP.
- Không viết nội dung cho OWASP bản 2026 ngoài một dòng ghi nhận; không đọc thêm nguồn trong request này.
## Ràng buộc
- Danh sách file được phép đổi nằm ở AC6.1 của `requirement.md`.
- Tiếng Việt có dấu, UTF-8 không BOM, LF; comment và văn bản theo `AGENTS.md`.
- Contract 57 (`skill-quality/R4`): không dùng tên riêng của project nguồn trong nội dung dưới `plugins/`.
- Khẳng định về hành vi nhà cung cấp chưa đọc docs đúng phiên bản gắn `[Unverified]`, theo mục "Kiểm nguồn" của `core:principles`. Ngôn ngữ đo được: không dùng "đảm bảo", "loại bỏ" khi chưa có bằng chứng chạy.
## Kiểm thử
| AC | Tầng | Cách |
|---|---|---|
| AC1.1–AC1.8 | Kiểm cấu trúc nội dung | `grep`/`sed` trên file (lệnh ở `requirement.md`) |
| AC2.1–AC2.3 | Kiểm trung lập nhà cung cấp | `git diff master -U0 -- plugins` lọc dòng thêm bằng regex |
| AC3.1–AC3.3 | Routing tất định | `node scripts/routing-score.mjs` (exit 0), lock không đổi |
| AC4.1 | Bảng đối chiếu | `grep -c` trên `design.md`; đọc cột File đích |
| AC5.5 | Pin nội dung | `node test/validate.mjs --build --only enrich-backend` |
| AC5.1 | Contract | `node test/validate.mjs --build --only references` |
| AC5.2–AC5.4 | Phát hành | version trong manifest; `npm run build`, `versions.mjs --lock`, `npm test` |
| AC6.1–AC6.2 | Phạm vi | `git diff master --name-only`, `git diff master -U0 \| grep description` |

Không có test mới vì đây là thay đổi nội dung tài liệu; hai contract có sẵn (81-references, 56-routing-score) cùng `check-request.mjs` làm hàng rào. Chạy sau mỗi file: contract 81; chạy một lần cuối: `npm test`.
## Để builder quyết
- Câu chữ từng gạch đầu dòng và số dòng của mỗi reference; điều kiện: đủ mục ở phần "Thiết kế" và đúng các AC.
- Hai prompt positive mới của `test/routing/backend-llm-integration.json` và việc rút `description` cho ≤ 500; thứ tự thử: viết prompt, chạy `routing-score.mjs`, rồi chỉnh `description`.
- Có cần `## Mục lục` cho `llm-call-checklist.md`, `llm-evals.md`, `tool-design.md`, `llm-failures.md`: có khi file > 100 dòng (đo bằng contract 81).
- Cụm viết cho chỗ trỏ khi không có `claude-api`: tên trang docs và domain gốc nêu trong "Quyết định đã chốt"; builder chọn trang nào áp cho chỗ nào, không thêm đường dẫn sâu.
## Rủi ro và câu hỏi mở
- **Routing sát ngưỡng.** Positive hiện 174/227 = 76,6%, khoá 76; hai positive mới mà cả hai trượt thì tụt xuống 75,9% (AC3.3). Giảm thiểu: viết prompt mù đúng cụm "Dùng khi" mới; dự phòng: giữ `description` cũ, thân skill vẫn đổi.
- **Cũ nhanh.** Nội dung về cơ chế (structured output, caching, deprecation) có thể thay đổi; vì vậy chỉ nêu cơ chế và trỏ nguồn theo tên trang. [Inference] Dựa trên việc API từng gỡ tham số sampling; không có bằng chứng về tốc độ đổi của từng mục.
- **OWASP bản 2026 chưa đọc chi tiết.** Skill dẫn theo tên để không lệ thuộc thứ tự; nếu bản 2026 đổi nội dung điểm kiểm thì mục 6 cần rà lại. Mở: chưa ai đọc chi tiết bản 2026 (người duyệt chốt ở G1: giữ bản 2025 làm chuẩn, ghi chú bản 2026).
- **`backend-llm-integration` phình.** Thân SKILL.md thêm khoảng 40 dòng; phần dài ở reference. Chưa có eval chứng minh agent theo được các mục mới ([giả định] chưa kiểm).
- **Nội dung pattern agent dưới plugin backend** dù không riêng backend (đánh đổi của hướng A, đã nhận).
- **Test đỏ sẵn:** `P4e AC1.3` ở thư mục repo chính do `.claude/aip-gate.json` cục bộ; AC5.4 chấp nhận riêng ca này.
- **[giả định]** Bản nháp `description` chỉ là điểm khởi đầu; kết quả routing thật chỉ biết khi chạy `routing-score.mjs`.

## Quyết định lúc thực thi
- **`description` 450 ký tự, câu đầu 193.** Contract `40-conventions` đòi ≤ 450 và câu đầu ≤ 200, chặt hơn mốc ≤ 500 của AC3.1. Bản nháp ở mục A làm hai prompt cũ trượt (172/229); bản chốt giữ "thử lại có backoff khi giới hạn tốc độ", "usage token", bỏ "retry dựa SDK". Đo: `node scripts/routing-score.mjs` → positive 175/229 (76%), negative 159/167 (95%), khoá không đổi, không còn biên.
- **AC3.3.** Cả hai prompt positive mới trượt hạng 1 (JSON lệch khuôn → `aip-status`, nội dung web khách dán → `engineering-writing-style`), kể cả bản viết lại dùng chữ LLM/JSON/schema. Vế Then (exit 0, không tụt khoá) đạt nhờ một prompt cũ lên hạng 1; câu "ít nhất một prompt mới phải ở hạng 1" được đọc là suy ra từ baseline. Không viết prompt cho trúng để giữ nguyên tắc viết mù.
- **AC3.1.** Tín hiệu agent/context nằm ở phần liệt kê trước "Dùng khi" như bản nháp mục A; tool_use và prompt injection nằm trong cụm trích dẫn.
- **AC1.4.** Ngưỡng ≥ 7 H2 của `tool-design.md`, `llm-evals.md` gồm `## Mục lục`; hai file dưới 100 dòng nên 6 H2 đúng 6 chủ đề là đủ (pin 58 kiểm ≥ 6).
- **Retry của SDK.** Hành vi retry 429, không retry giữa stream và 429 trần chi tiêu không có retry-after ghi theo SDK và docs của Anthropic (trang "Errors", "Rate limits"); nhà cung cấp khác gắn `[Unverified]`.
- **Mục 9 của `agent-patterns.md`** trỏ trang "Handle tool calls" và "Context editing" vì chưa đọc trang Agent SDK; câu "để SDK lo vòng lặp" gắn `[Unverified]`.
- **Test đỏ sẵn thứ hai:** `hook-copy-alias-brace AC3.4` (ngưỡng 1 giây) đỏ theo tải máy ở vài lần chạy; nhánh không đổi `core/`.
