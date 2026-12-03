# Brief: nâng điểm chất lượng workflow và plugin theo rubric chuẩn
- Ngày: 2026-12-01
- Trạng thái: merged — 4 hạng mục đã làm ở các request riêng: eval-baseline (`6360b272`), workflow-token-budget (`25ea85a2`), reference-toc (`c456b2dd`), fe-implementer-tools (`8db0c795`), backend-routing (`7da92898`); đã push origin `e6c69c60` (2026-12-03)

## Vấn đề và loại việc
Đợt chấm 2026-12-01 theo rubric 8 tiêu chí (dựng từ Anthropic Skill authoring best practices, agentskills.io specification, Claude Code plugin docs, Anthropic "Demystifying evals for AI agents", OWASP Top 10 for Agentic Applications 2026) cho cả bộ khoảng 6,9/10. Hai tiêu chí kéo điểm xuống: D4 eval (frontend 1,5; backend 3,0; ops 2,7) và D2 ngân sách context (workflows 4,0).

Đây là 4 việc độc lập, làm thành 4 request theo thứ tự, mỗi request một nhánh và một lần duyệt diff:

1. **Eval nền (đo trước).** Mỗi skill published có 3 case, chạy 3 trial, có arm không plugin. Phạm vi: 42 skill plugin published (backend 11, frontend 12, data 1, engineering 15, ops 3), 7 skill core (bỏ `principles`) và 5 workflow, khoảng 54 đích × 3 = khoảng 162 case; đã có 35 case nên cần thêm khoảng 127. Sửa 2 case đỏ của frontend (`code-review-readonly` đỏ ở grader `finding-label`; `fix-repro-first` có plugin đỏ, không plugin xanh); làm case ops và backend phân biệt được có/không plugin (Δ hiện 0 và 0,06).
2. **Rút gọn 5 workflow** xuống dưới 5.000 token mỗi bản: thân `WORKFLOW.md` giữ bước, gate, ràng buộc; chi tiết chuyển sang `references/`. Sửa pin đang ghim câu chữ; chạy lại eval workflows, chỉ nhận khi không tụt so với mốc của request 1.
3. **Reference:** thêm mục lục cho 28 file reference dài hơn 100 dòng; gỡ link reference lồng để mọi reference đi thẳng từ SKILL.md. Chỉ đổi cấu trúc, không đổi nội dung.
4. **Tools và routing:** allowlist `tools` cho `frontend-implementer` (hiện không khai `tools`, nhận mọi tool); viết lại description backend theo các prompt đang bị skill khác giành, chỉ nhận khi eval kích hoạt bằng model không tụt và routing-score không thấp hơn khoá.

## Vì sao bây giờ và thành công trông thế nào
- Eval hiện có là kết quả từ 2026-11-02 (Claude 2.1.308), 1 trial mỗi arm, phủ khoảng 35 case cho khoảng 60 skill; nhiều nội dung đã đổi sau mốc đó, nên không biết skill còn chạy đúng không. Phải có mốc đo trước khi rút gọn workflow (request 2), nếu không sẽ không phát hiện được rút gọn làm đổi hành vi.
- Thành công: chấm lại theo đúng rubric 8 tiêu chí thì điểm tăng, rõ nhất ở D4 và D2; không hành vi nào đang chạy đúng bị đổi (eval không tụt so với mốc); `npm test` xanh (trừ `P4e AC1.3` do cấu hình cục bộ).
- Người dùng duyệt từng request ở G1 (design), G2 (plan), G3 (diff cả nhánh).

## Goal, non-goal, anti-goal
- **Goal:** mốc eval 3 trial cho mọi skill published và workflow; 5 workflow dưới 5.000 token; reference có mục lục và chỉ một cấp; `frontend-implementer` có allowlist tools; routing backend tốt hơn theo cả eval và routing-score.
- **Non-goal:** icon plugin (chỉ dùng khi đưa lên plugin directory); chuyển hook sang fail-closed (`onFailure: "block"`); tách `guard-bash.mjs`; dọn các pin dùng `includes()` ngoài phạm vi bị đụng; điều tra CI đỏ; push lên origin.
- **Anti-goal:** đổi hành vi skill hay workflow khi rút gọn hoặc chèn mục lục; merge khi eval tụt so với mốc.
- **Chi phí:** người dùng chốt không đặt trần chi phí cho cả đợt (2026-12-01). Runner bắt buộc có `--max-cost-usd`, nên mỗi lần chạy vẫn truyền giá trị bằng khoảng 2 lần ước tính của lần đó, chỉ để chặn chạy lỗi lặp vô hạn; chi phí thật của từng lần ghi vào mốc.

## Hiện trạng và tham khảo đã thấy
- Đã đo (2026-12-01, trên `build/claude`): 7/7 plugin qua `claude plugin validate --strict` (CLI 2.1.325), chỉ cảnh báo thiếu icon; 5/5 workflow vượt mức khoảng 5.000 token (`workflow-feature` khoảng 12,6 nghìn token, 51.359 ký tự); 28 file reference trên 100 dòng không có mục lục; khoảng 42 file reference có link sang `.md` khác (heuristic).
- Routing rank-1 theo plugin: backend 59% (26/44), data 50% (2/4), frontend 69%, workflows 70%, core 74%, engineering 78%, ops 79%; tổng 160/227, khoá 70.
- Eval: runner `scripts/eval-run.mjs` (`--runs`, `--max-cost-usd`, `--case`), case ở `evals/<plugin>/<case>/`, kết quả ở `evals/<plugin>/results/` (bị gitignore). Case cần Bash mang tag `linux-only`, trên Windows runner tự bỏ qua.
- Chưa xem: lý do `frontend-implementer` không khai `tools` (lịch sử git không cho thấy); trạng thái CI hiện tại (máy không có `gh`).
- Tham khảo: các trang nguồn của rubric nêu ở mục đầu; script đo `score-metrics.mjs` chỉ nằm ở scratchpad của phiên.

## Hướng đã cân nhắc
Áp cho request 1 (eval), vì request 1 quyết định cách đo cho cả ba request sau.
- **H1 (chọn): mỗi skill 3 case trộn, 1 case kích hoạt và 2 case hành vi.** Case kích hoạt lấy prompt từ `test/routing/<skill>.json`; hai case hành vi chấm kết quả và ranh giới (không ghi khi chỉ được đọc, gate trước khi ghi, đúng file đầu ra). Grader tất định là chính (`tool_used`, regex, file tồn tại), LLM grader chỉ khi cần. Mỗi plugin là một part tuần tự có trần chi phí riêng. Mốc 3 trial lưu thành file tóm tắt có commit. Đánh đổi: viết lâu nhất, nhưng đo cả việc chọn đúng skill lẫn hành vi.
- H2 (loại): case chủ yếu đo kích hoạt, sinh hàng loạt từ prompt routing. Rẻ và nhanh, nhưng gần như không đo skill làm đúng không.
- H3 (loại): theo rủi ro, skill chỉ đọc 1–2 case kích hoạt. Rẻ hơn, nhưng không đạt "3 case cho mỗi skill" người dùng đã chọn.

## Quyết định của agent
- Ba request sau đi theo cùng khuôn: mỗi request chạy lại eval của plugin bị đụng và so với mốc của request 1; tụt thì không merge. Request 2 mỗi workflow một task; request 3 làm cơ học, chia theo plugin; request 4 đọc tool `frontend-implementer` thật sự dùng (kể cả MCP) trước khi khoá allowlist.
- Mỗi request có thư mục riêng `docs/requests/<ngày>-<slug>/` khi bắt đầu; brief này là brief chung cho cả bốn.
- Case `linux-only` (cần Bash) không chạy trên Windows; mốc ghi rõ các case đó là `not_run` cho tới khi có WSL2/Linux. Case mới tránh cần Bash khi đo được bằng cách khác; case `not_run` không tính vào cổng "không tụt", số lượng của chúng nêu trong báo cáo mốc.
- Route `workflow-feature` áp cho từng request, mỗi request có design riêng; sau khi duyệt brief chỉ bắt đầu request 1, request 2–4 mở sau khi request trước merge. `phạm-vi: code-be` theo cách các brief trước trong repo này xếp việc sửa nội dung và tooling của aip.
- Danh sách đích chính xác: 42 skill plugin published theo `plugins/_published.json` (backend 11 kể cả `backend-llm-integration`; dòng "10 skills published" của backend trong CLAUDE.md đã cũ), 7 skill core (bỏ `principles`), 5 workflow. Không tính các skill `*-principles` sinh lúc build. Hai skill `backend-init`, `frontend-init` có `disable-model-invocation: true` nên case kích hoạt của chúng gọi bằng lệnh `/`. Danh sách từng skill chốt ở design request 1.
- Mốc lưu ở `evals/baseline/<plugin>.json` (có commit): mỗi case ghi số trial pass theo từng arm, phiên bản Claude, ngày chạy, chi phí. Schema chốt ở design request 1.
- Cổng "không tụt" (mặc định, chốt ở G1 của từng request): ở mỗi case, số trial pass khi có plugin không giảm quá 1 trên 3 so với mốc, và tổng tỷ lệ pass có plugin của plugin không giảm. Case dao động thì chạy lại 3 trial một lần trước khi kết luận.
- Case có plugin đỏ mà không plugin xanh (vd `frontend/fix-repro-first`): đọc transcript trước, rồi sửa case nếu grader sai hoặc sửa skill nếu skill sai; không chấp nhận im lặng. Không đặt Δ tối thiểu cho từng case; case mà model đã làm đúng khi không có plugin được giữ như case hồi quy và đánh dấu rõ, không bóp case cho Δ đẹp.
- Đo token cho request 2: dùng bộ đếm token chính thức nếu dùng được, không thì số ký tự / 3 (thận trọng hơn cho tiếng Việt); chốt ở design request 2.
- Link reference lồng (request 3): thêm link trực tiếp từ SKILL.md tới file đích, giữ link chéo cũ dạng "xem thêm"; không chép nội dung giữa các file.

## Phần đoán
- [giả định] Chi phí khoảng $0,23 cho mỗi lượt chạy một arm (trung bình từ chi phí các lần chạy 2026-10-29..11-02). Một vòng đầy đủ khoảng 162 × 3 × 2 × $0,23 ≈ $225; cộng chạy lại sau khi sửa case thì khoảng $250–350.
- [giả định] Ước tính token bằng số ký tự / 3,5; tiếng Việt có thể tốn token hơn, nên đích 5.000 token cần đo lại bằng cách chính xác hơn khi làm request 2.
- [giả định] `frontend-implementer` có thể cần MCP (vd Figma), nên allowlist phải gồm các tool đó.
- [giả định] Skill `*-init` có `disable-model-invocation: true` nên case kích hoạt cho chúng chỉ đo được khi gọi bằng lệnh, không đo được tự chọn skill.

## Định tuyến
loại-việc: feature
phạm-vi: code-be
đầu-ra-mong-đợi: 4 request tuần tự, mỗi request một nhánh: mốc eval 3 trial cho mọi skill published và workflow, 5 workflow dưới 5.000 token, reference có mục lục một cấp, allowlist tools cho frontend-implementer, routing backend cải thiện
rủi-ro: chi phí eval vượt ước tính; rút gọn workflow làm đổi hành vi mà eval không bắt được; case mới đo sai nên mốc sai; viết lại description backend làm routing skill khác tụt
ứng-viên-route: [workflow-feature]
route-đã-duyệt: workflow-feature
