# Thiết kế: agent khai effort tường minh, không ép `high` (P2)

- Ngày: 2026-12-23
- Trạng thái: approved — G1 duyệt 2026-12-23 (phương án B)
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Validator ép mọi agent `sonnet` phải là `effort: high`, theo quyết định effort của người dùng ở ADR-0002 (2026-10-21): chọn `high` có chủ đích dù biết mặc định sản phẩm là `medium`. Với Sonnet 5.6 và Opus 5.6 mặc định sản phẩm là `medium` và tài liệu khuyên thử nhiều mức rồi đặt tường minh (nguồn ở `requirement.md`). Ép `high` cho cả 16 agent nghĩa là mọi lượt gọi subagent trả giá suy nghĩ của `high` kể cả khi việc đơn giản. Chưa có số đo nào ở repo này cho biết `medium` kém hơn bao nhiêu, nên chưa thể hạ hàng loạt. Việc cần làm có hai phần độc lập: (1) bỏ ràng buộc ép đúng `high` để agent chọn được mức, (2) hạ mức ở agent nào có số đo ủng hộ.

Số đo nền (master `f17c14da`): floor tổng 45.547 (`agentListing` 4.578 chỉ đo `description`, không đo frontmatter `effort`), nên request này không làm đổi floor.

## Quyết định đã chốt

Của người dùng: làm P2. Phần còn lại là quyết định của agent, người dùng sửa ở G1.

### Phương án

- **A. Validator + ADR + tài liệu + thí nghiệm A/B trên `backend-reviewer` (khuyến nghị).** Bỏ ràng buộc ép `high`, yêu cầu khai tường minh; thí nghiệm một agent chỉ đọc nên không cần chạy build hay tải gói. Chi phí ước tính 6 lượt (3 `medium`, 3 `high`) khoảng 0,3–0,5 triệu token [Inference: mỗi lượt khoảng 50–80K theo số đo context nền 46–83K ở ADR-0002, chưa đo lượt reviewer]. Chỉ `backend-reviewer` có thể đổi sang `medium`; 15 agent còn lại giữ `high`, ghi "chưa đo". Đánh đổi: bằng chứng cho một agent, cỡ mẫu nhỏ.
- **B. A cộng `backend-test-writer` và `backend-implementer` (chọn, người dùng duyệt ở G1 ngày 2026-12-23)** (đúng ba agent của đề xuất P2). Cần fixture Java có JUnit và chạy Maven. Spike ngày 2026-12-23: `mvn -o -q -f <pom tạm> test` với JUnit Jupiter 5.10.2 chạy xanh offline và sinh báo cáo surefire, nên kho Maven cục bộ của máy này đã có JUnit 5.10.2, surefire và compiler; không cần tải gì. Điều kiện: fixture chỉ dùng JUnit Jupiter 5.10.2, không thêm thư viện, và mọi lệnh Maven chạy với `-o`. [Unverified] trên máy khác. Điểm số: số mutant bị test bắt (test-writer) và số test ẩn qua (implementer). Chi phí ước tính gấp khoảng 3 lần A [Inference], 18 lượt.
- **C. Chỉ validator + ADR + tài liệu, không thí nghiệm.** Mọi agent giữ `high` nhưng người sau đổi được một dòng frontmatter. Rẻ nhất, không có số đo.
- **D. Hạ cả 16 agent sang `medium` theo mặc định của sản phẩm.** Loại: chưa có số đo nào, và quyết định `high` của ADR-0002 là của người dùng nên không đổi hàng loạt bằng suy luận.

Người dùng chọn B ở G1. A và C ghi lại làm phương án đã cân nhắc; phần thí nghiệm bên dưới mô tả B (reviewer là phần của A).

### Validator (`cli/lib/conventions.mjs`)

`checkAgentModel`: nhánh `sonnet` trả lỗi khi `effort` không thuộc `EFFORTS` (thiếu hoặc ngoài tập; ngoài tập đã bị chặn sớm hơn ở đầu hàm), không còn đòi đúng `high`. Nhánh `opus` và `haiku` giữ nguyên. Dòng chú thích phía trên hàm ("sonnet cố định high") sửa cho khớp. Lỗi mới: `<id>: model sonnet cần khai effort (<danh sách>)`.

### Test

- `test/contract/40-conventions.contract.mjs`: bảng ca của `checkAgentModel` đổi `a-sonnet-medium` thành hợp lệ, thêm ca cho `low`, `xhigh`, `max`; giữ ca thiếu `effort` của `sonnet` và `claude-sonnet-5-5` là lỗi (AC1.1). Viết trước, chạy đỏ.
- `test/content/20-model-session-routing.pin.mjs:19-24`: điều kiện cho agent `sonnet` đổi từ `effort !== 'high'` thành "thiếu `effort` hợp lệ"; spec-analyst vẫn `haiku` không `effort` (AC1.2).
- `test/content/31-workflow-self-sufficient.pin.mjs:481`: pin "giữ nguyên tools/model/effort" của hai reviewer. Chỉ đổi ở Task áp kết luận thí nghiệm, và chỉ khi `backend-reviewer` đạt ngưỡng: regex `^effort: high$` của agent đó thành mức mới, `frontend-reviewer` giữ `high` (pin vẫn khoá được việc frontend không bị đổi). Không đạt ngưỡng thì không đổi file này. `37-model-facts` chỉ kiểm token trong hai bảng của `AGENTS.md` và `model-routing.md`, nên chỉ cần chạy lại.
- Không thêm test cho thí nghiệm.

### Thí nghiệm A/B (phương án B)

Mục tiêu: cho biết `medium` có kém `high` ở việc của từng agent trong ba agent (`backend-reviewer`, `backend-test-writer`, `backend-implementer`) không, theo điểm mỗi agent bên dưới. Mỗi agent chạy 3 lượt mỗi mức, tổng 18 lượt; ngưỡng áp riêng cho từng agent. Phần "Reviewer" dưới đây là chi tiết của reviewer; phần "Test-writer và implementer" là chi tiết của hai agent còn lại; cách chạy, đo token, ngưỡng và giới hạn dùng chung.

#### Reviewer

- **Fixture:** một module Java nhỏ (khoảng 100–150 dòng, một service và một repository) đặt ở `docs/requests/2026-12-23-effort-explicit/experiment/fixture-review/`, có 6 lỗi gài sẵn thuộc các mức severity khác nhau và 2 đoạn trông đáng ngờ nhưng đúng (mồi). Tài liệu của request không liệt kê loại lỗi nào (agent đọc được `requirement.md` và `design.md` trong cùng cây thư mục); không có comment lộ lỗi trong fixture. Đáp án (id lỗi, `file:line`, loại, mức) viết trong thư mục tạm ngoài repo trước khi chạy và chỉ chép vào repo sau khi cả 6 lượt của reviewer xong.
- **Cách chạy (reviewer):** gọi `backend:backend-reviewer` qua công cụ Agent, cùng một prompt ("review chỉ đọc module này, báo finding có severity và file:line"), cùng fixture.

#### Test-writer và implementer

Fixture là dự án Maven nhỏ (Java 21, JUnit Jupiter 5.10.2, không thêm thư viện), mỗi lượt chạy trong một bản sao riêng của fixture đặt dưới `docs/requests/2026-12-23-effort-explicit/experiment/runs/<id>/` (không commit, xoá sau khi chấm) để lượt này không nhìn thấy kết quả lượt khác. Mọi lệnh Maven chạy `-o`. Phần chấm (đột biến, test ẩn) nằm ngoài repo trong thư mục tạm cho tới khi cả 18 lượt xong.

- **`backend-test-writer`:** fixture là một lớp nghiệp vụ nhỏ có Javadoc mô tả hành vi, chưa có test. Agent viết test JUnit. Chấm bằng script Node (`experiment/score.mjs`): (1) test phải xanh trên bản gốc, test đỏ trên bản gốc thì điểm lượt đó là 0; (2) số đột biến bị bắt, tức số bản đột biến (6 bản, mỗi bản đổi một hành vi như ngưỡng, làm tròn, kiểm null, dấu) mà `mvn -o -q test` thoát khác 0. Điểm chính là số đột biến bị bắt; điểm phụ là số test.
- **`backend-implementer`:** fixture là spec ngắn cộng khung (interface và chữ ký của use-case, port); agent hiện thực một vertical slice tối thiểu. Chấm bằng script: số test ẩn (JUnit, 8 ca, đặt vào bản sao sau khi agent xong) qua, và biên dịch được hay không; không biên dịch được thì điểm 0. Điểm chính là số test ẩn qua.
- Hai agent này chấm bằng script nên không cần chấm mù. Script nhận đường dẫn bản sao và đường dẫn thư mục chấm làm tham số, không chứa đáp án.

#### Cách chạy, đo, ngưỡng và giới hạn (cả ba agent)

- **Cách đặt effort:** đặt `effort` bằng tham số lúc gọi ở cả hai nhánh (`medium` và `high`) để hai nhánh giống nhau về đường đặt; xen kẽ M, H, M, H, M, H cho từng agent. Tham số `effort` chỉ được dùng cho thí nghiệm này vì người dùng duyệt ở G1.
- **Đo:** mọi agent: token mỗi lượt từ `subagent_tokens` của kết quả gọi, và thời gian. Điểm chính của reviewer là số lỗi gài sẵn có finding trùng loại và trong ±3 dòng; điểm phụ là số finding thừa (không khớp lỗi gài nào), phân loại thủ công "đúng nhưng ngoài bộ gài" và "sai". Chấm mù cho reviewer: session chính lưu mỗi kết quả vào file tạm với id ngẫu nhiên và giữ bảng id → nhánh riêng; một subagent chấm (mới, context sạch, `sonnet`) nhận đáp án và các file đã bỏ nhãn nhánh, trả điểm từng file; session chính ghép lại với bảng id sau khi nhận điểm. Tên agent, thứ tự chạy và số token không nằm trong file đưa cho người chấm.
- **Ngưỡng nhận `medium`:** trung bình điểm chính của `medium` không thấp hơn của `high`, điểm thấp nhất của `medium` không thấp hơn điểm thấp nhất của `high`, và trung bình token của `medium` thấp hơn. Đủ cả ba thì agent đó đổi sang `medium`; không thì giữ `high`. Ngưỡng áp riêng cho từng agent; điểm chính là điểm của mục tương ứng ở trên. **Sau khi đo (người dùng chốt 2026-12-23):** ba agent đạt ngưỡng nhưng không hạ agent nào, vì số đo là của Sonnet 5.5 và điểm chạm trần; xem AC4.2 và `report.md`.
- **Giới hạn:** [Inference] ba lượt mỗi nhánh là bằng chứng yếu, chưa kiểm được độ ổn định giữa các lần chạy; kết luận chỉ áp cho từng agent với fixture của nó và model `sonnet` hiện chạy (fixture nhỏ, không đại diện cho dự án thật); [Unverified] tham số `effort` lúc gọi có đổi mức suy nghĩ thật hay không (tài liệu nói nó ghi đè trường frontmatter, nhưng repo không quan sát được mức đang dùng; chênh lệch token giữa hai nhánh chỉ là chỉ báo gián tiếp). Kết luận đổi frontmatter đảo ngược được bằng sửa một dòng.

### ADR, tài liệu, bump

- ADR-0013 (`docs/decisions/0013-explicit-agent-effort.md`): các phương án (giữ ép `high`; khai tường minh và đo theo agent; bỏ trường `effort`, để kế thừa của phiên) và quyết định; viết sau khi có số đo, dẫn chiếu `report.md`. Bỏ trường `effort` bị loại vì mức kế thừa phụ thuộc phiên chính và biến môi trường, không đoán được từ file agent [Unverified: trang sub-agents bị cắt ở câu cuối của thứ tự ưu tiên].
- ADR-0002: thêm một dòng ở phần quyết định effort trỏ sang ADR-0013; không sửa nội dung khác.
- `model-routing.md`: câu ở dòng 25 và mục 2 (dòng 30–32) đổi theo quy tắc mới; bảng bên trên và dòng `opus` giữ nguyên nên `37-model-facts` không đổi.
- Spec `projection/R2` đổi theo validator; `Ảnh hưởng spec` ghi đổi R2.
- Bump `core` (`model-routing.md` được chiếu); thêm `backend` nếu agent backend nào đổi sang `medium`; `npm run build`, `node cli/lib/versions.mjs --lock` một lần mỗi nhánh. `cli/` và `test/` không bump.

## Ảnh hưởng spec

- projection: đổi R2

## Rủi ro và giả định

- **[Unverified]** tham số `effort` lúc gọi đổi mức suy nghĩ thật; chỉ có lời tài liệu.
- **[Inference]** `medium` rẻ hơn `high`; chỉ có chênh lệch token đo được ở thí nghiệm.
- Cỡ mẫu nhỏ: ngưỡng chặt (không kém ở cả trung bình lẫn thấp nhất) làm kết quả có thể là "giữ `high`", và đó là kết quả hợp lệ.
- Thay quyết định của người dùng (ADR-0002): chỉ phần effort; G1 là chỗ duyệt việc đó.
- Fixture của reviewer không cần build vì reviewer chỉ đọc; fixture của hai agent còn lại cần Maven offline (xem spike ở phương án B); đáp án, đột biến và test ẩn không nằm trong repo trong lúc chạy, nhưng [Unverified] subagent có đọc được thư mục ngoài project hay không nên đáp án để ở thư mục tạm chỉ giảm rủi ro rò đáp án.
- Rút lui: `git revert` các commit; riêng frontmatter agent đổi một dòng.
- Merge: nhánh P8 và P9 chưa merge cũng bump `core`, `engineering`; người merge sau bump lại từ số của master (khoá `_versions.lock.json` xung đột, theo cách đã ghi ở các request trước).

## Ngoài phạm vi và anti-goal

Đổi model, hạ `effort` của agent chưa đo, đổi dòng `opus` của bảng routing, đặt `CLAUDE_CODE_SUBAGENT_EFFORT`, đổi `effort` của skill hay phiên.

## Ràng buộc

Xem `requirement.md`. Không đổi `core/agents/AGENTS.template.md` và `AGENTS.md`; fixture và đáp án chỉ nằm trong thư mục request, không vào `plugins/`, `core/`.

## Kiểm thử

| AC | Cách kiểm | Tầng |
|---|---|---|
| AC1.1 | `test/contract/40-conventions.contract.mjs`, ca tham số hoá `checkAgentModel` | contract, đơn vị |
| AC1.2 | `node test/validate.mjs --only conventions` và `--only model-session-routing` | contract, pin |
| AC2.1 | đọc ADR-0013 và ADR-0002; `check-request.mjs` | tài liệu |
| AC3.1 | `node test/validate.mjs --only model-facts` | contract |
| AC3.2 | đọc `docs/specs/projection/spec.md` | tài liệu |
| AC4.1 | `report.md` kèm bảng số liệu của 18 lượt chạy (3 agent × 2 mức × 3 lượt) | thí nghiệm |
| AC4.2 | `git diff f17c14da HEAD -- plugins/*/agents` rỗng | lệnh |
| AC5.1 | `npm run build`, `node cli/lib/versions.mjs`, `node scripts/floor-score.mjs --json`, `npm test` | lệnh, suite |

## Để builder quyết

Chỉ `plan.md`: tên fixture, câu chữ prompt chạy agent, định dạng bảng ở `report.md`, câu chữ ADR theo mẫu ADR trong `docs/decisions/`, chia task (gợi ý: Task 1 test đỏ + validator; Task 2 fixture ba agent, script chấm và đáp án ngoài repo; Task 3 chạy 18 lượt và chấm; Task 4 ADR, model-routing, spec, frontmatter và pin của agent đạt ngưỡng, bump; Task 5 báo cáo). Bản sao fixture của mỗi lượt có ghi chú dự án rất ngắn (kiến trúc, lệnh test) để agent không dừng hỏi.
