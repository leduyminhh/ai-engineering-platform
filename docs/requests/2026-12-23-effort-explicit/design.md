# Thiết kế: agent khai effort tường minh, không ép `high` (P2)

- Ngày: 2026-12-23
- Trạng thái: draft — chờ G1
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Validator ép mọi agent `sonnet` phải là `effort: high`, theo quyết định effort của người dùng ở ADR-0002 (2026-10-21), khi mặc định sản phẩm của Sonnet 5.5 còn là `high`. Với Sonnet 5.6 và Opus 5.6 mặc định sản phẩm là `medium` và tài liệu khuyên thử nhiều mức rồi đặt tường minh (nguồn ở `requirement.md`). Ép `high` cho cả 16 agent nghĩa là mọi lượt gọi subagent trả giá suy nghĩ của `high` kể cả khi việc đơn giản. Chưa có số đo nào ở repo này cho biết `medium` kém hơn bao nhiêu, nên chưa thể hạ hàng loạt. Việc cần làm có hai phần độc lập: (1) bỏ ràng buộc ép đúng `high` để agent chọn được mức, (2) hạ mức ở agent nào có số đo ủng hộ.

Số đo nền (master `f17c14da`): floor tổng 45.547 (`agentListing` 4.578 chỉ đo `description`, không đo frontmatter `effort`), nên request này không làm đổi floor.

## Quyết định đã chốt

Của người dùng: làm P2. Phần còn lại là quyết định của agent, người dùng sửa ở G1.

### Phương án

- **A. Validator + ADR + tài liệu + thí nghiệm A/B trên `backend-reviewer` (khuyến nghị).** Bỏ ràng buộc ép `high`, yêu cầu khai tường minh; thí nghiệm một agent chỉ đọc nên không cần chạy build hay tải gói. Chi phí ước tính 6 lượt (3 `medium`, 3 `high`) khoảng 0,3–0,5 triệu token [Inference: mỗi lượt khoảng 50–80K theo số đo context nền 46–83K ở ADR-0002, chưa đo lượt reviewer]. Chỉ `backend-reviewer` có thể đổi sang `medium`; 15 agent còn lại giữ `high`, ghi "chưa đo". Đánh đổi: bằng chứng cho một agent, cỡ mẫu nhỏ.
- **B. A cộng `backend-test-writer` và `backend-implementer`** (đúng ba agent của đề xuất P2). Cần fixture Java có JUnit và chạy Maven: [Unverified] JUnit có sẵn trong kho cục bộ không; nếu không, Maven phải tải gói từ mạng và việc tải cần người dùng cho phép. Điểm số: số mutant bị test bắt (test-writer) và số test ẩn qua (implementer). Chi phí ước tính gấp khoảng 3 lần A [Inference], 18 lượt.
- **C. Chỉ validator + ADR + tài liệu, không thí nghiệm.** Mọi agent giữ `high` nhưng người sau đổi được một dòng frontmatter. Rẻ nhất, không có số đo.
- **D. Hạ cả 16 agent sang `medium` theo mặc định của sản phẩm.** Loại: chưa có số đo nào, và quyết định `high` của ADR-0002 là của người dùng nên không đổi hàng loạt bằng suy luận.

Chọn A. Nếu người dùng muốn đủ ba agent như P2 viết thì chọn B; nếu không muốn tốn token thì C.

### Validator (`cli/lib/conventions.mjs`)

`checkAgentModel`: nhánh `sonnet` trả lỗi khi `effort` không thuộc `EFFORTS` (thiếu hoặc ngoài tập; ngoài tập đã bị chặn sớm hơn ở đầu hàm), không còn đòi đúng `high`. Nhánh `opus` và `haiku` giữ nguyên. Dòng chú thích phía trên hàm ("sonnet cố định high") sửa cho khớp. Lỗi mới: `<id>: model sonnet cần khai effort (<danh sách>)`.

### Test

- `test/contract/40-conventions.contract.mjs`: bảng ca của `checkAgentModel` đổi `a-sonnet-medium` thành hợp lệ, thêm ca cho `low`, `xhigh`, `max`; giữ ca thiếu `effort` của `sonnet` và `claude-sonnet-5-5` là lỗi (AC1.1). Viết trước, chạy đỏ.
- `test/content/20-model-session-routing.pin.mjs:19-24`: điều kiện cho agent `sonnet` đổi từ `effort !== 'high'` thành "thiếu `effort` hợp lệ"; spec-analyst vẫn `haiku` không `effort` (AC1.2).
- `test/content/31-workflow-self-sufficient.pin.mjs:481`: pin "giữ nguyên tools/model/effort" của hai reviewer. Chỉ đổi ở Task áp kết luận thí nghiệm, và chỉ khi `backend-reviewer` đạt ngưỡng: regex `^effort: high$` của agent đó thành mức mới, `frontend-reviewer` giữ `high` (pin vẫn khoá được việc frontend không bị đổi). Không đạt ngưỡng thì không đổi file này. `37-model-facts` chỉ kiểm token trong hai bảng của `AGENTS.md` và `model-routing.md`, nên chỉ cần chạy lại.
- Không thêm test cho thí nghiệm.

### Thí nghiệm A/B (phương án A)

Mục tiêu: cho biết `medium` có kém `high` ở việc review của `backend-reviewer` không, theo số lỗi gài sẵn tìm đúng.

- **Fixture:** một module Java nhỏ (khoảng 100–150 dòng, một service và một repository) đặt ở `docs/requests/2026-12-23-effort-explicit/experiment/fixture/`, có 6 lỗi gài sẵn thuộc các mức severity khác nhau và 2 đoạn trông đáng ngờ nhưng đúng (mồi). Tài liệu của request không liệt kê loại lỗi nào (agent đọc được `requirement.md` và `design.md` trong cùng cây thư mục); không có comment lộ lỗi trong fixture. Đáp án (id lỗi, `file:line`, loại, mức) viết trong thư mục tạm ngoài repo trước khi chạy và chỉ chép vào repo sau khi cả 6 lượt xong.
- **Cách chạy:** gọi `backend:backend-reviewer` qua công cụ Agent, cùng một prompt ("review chỉ đọc module này, báo finding có severity và file:line"), cùng fixture, đặt `effort` bằng tham số lúc gọi ở cả hai nhánh (`medium` và `high`) để hai nhánh giống nhau về đường đặt; xen kẽ M, H, M, H, M, H. Tham số `effort` chỉ được dùng cho thí nghiệm này vì người dùng duyệt ở G1.
- **Đo:** điểm chính là số lỗi gài sẵn có finding trùng loại và trong ±3 dòng; điểm phụ là số finding thừa (không khớp lỗi gài nào), phân loại thủ công "đúng nhưng ngoài bộ gài" và "sai", token mỗi lượt từ `subagent_tokens` của kết quả gọi, thời gian. Chấm mù: session chính lưu mỗi kết quả vào file tạm với id ngẫu nhiên và giữ bảng id → nhánh riêng; một subagent chấm (mới, context sạch, `sonnet`) nhận đáp án và các file đã bỏ nhãn nhánh, trả điểm từng file; session chính ghép lại với bảng id sau khi nhận điểm. Tên agent, thứ tự chạy và số token không nằm trong file đưa cho người chấm.
- **Ngưỡng nhận `medium`:** trung bình điểm chính của `medium` không thấp hơn của `high`, điểm thấp nhất của `medium` không thấp hơn điểm thấp nhất của `high`, và trung bình token của `medium` thấp hơn. Đủ cả ba thì `backend-reviewer` đổi sang `medium`; không thì giữ `high`.
- **Giới hạn:** [Inference] ba lượt mỗi nhánh là bằng chứng yếu, chưa kiểm được độ ổn định giữa các lần chạy; kết luận chỉ áp cho agent này, fixture này và model `sonnet` hiện chạy; [Unverified] tham số `effort` lúc gọi có đổi mức suy nghĩ thật hay không (tài liệu nói nó ghi đè trường frontmatter, nhưng repo không quan sát được mức đang dùng; chênh lệch token giữa hai nhánh chỉ là chỉ báo gián tiếp). Kết luận đổi frontmatter đảo ngược được bằng sửa một dòng.

### ADR, tài liệu, bump

- ADR-0013 (`docs/decisions/0013-explicit-agent-effort.md`): các phương án (giữ ép `high`; khai tường minh và đo theo agent; bỏ trường `effort`, để kế thừa của phiên) và quyết định; viết sau khi có số đo, dẫn chiếu `report.md`. Bỏ trường `effort` bị loại vì mức kế thừa phụ thuộc phiên chính và biến môi trường, không đoán được từ file agent [Unverified: trang sub-agents bị cắt ở câu cuối của thứ tự ưu tiên].
- ADR-0002: thêm một dòng ở phần quyết định effort trỏ sang ADR-0013; không sửa nội dung khác.
- `model-routing.md`: câu ở dòng 25 và mục 2 (dòng 30–32) đổi theo quy tắc mới; bảng bên trên và dòng `opus` giữ nguyên nên `37-model-facts` không đổi.
- Spec `projection/R2` đổi theo validator; `Ảnh hưởng spec` ghi đổi R2.
- Bump `core` (`model-routing.md` được chiếu); thêm `backend` nếu `backend-reviewer` đổi sang `medium`; `npm run build`, `node cli/lib/versions.mjs --lock` một lần mỗi nhánh. `cli/` và `test/` không bump.

## Ảnh hưởng spec

- projection: đổi R2

## Rủi ro và giả định

- **[Unverified]** tham số `effort` lúc gọi đổi mức suy nghĩ thật; chỉ có lời tài liệu.
- **[Inference]** `medium` rẻ hơn `high`; chỉ có chênh lệch token đo được ở thí nghiệm.
- Cỡ mẫu nhỏ: ngưỡng chặt (không kém ở cả trung bình lẫn thấp nhất) làm kết quả có thể là "giữ `high`", và đó là kết quả hợp lệ.
- Thay quyết định của người dùng (ADR-0002): chỉ phần effort; G1 là chỗ duyệt việc đó.
- Fixture không cần build vì reviewer chỉ đọc; đáp án không nằm trong repo trong lúc chạy, nhưng [Unverified] subagent có đọc được thư mục ngoài project hay không nên đáp án để ở thư mục tạm chỉ giảm rủi ro rò đáp án.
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
| AC4.1 | `report.md` kèm bảng số liệu của 6 lượt chạy | thí nghiệm |
| AC4.2 | `git diff` frontmatter agent khớp kết luận AC4.1 | lệnh |
| AC5.1 | `npm run build`, `node cli/lib/versions.mjs`, `node scripts/floor-score.mjs --json`, `npm test` | lệnh, suite |

## Để builder quyết

Chỉ `plan.md`: tên fixture, câu chữ prompt chạy agent, định dạng bảng ở `report.md`, câu chữ ADR theo mẫu ADR trong `docs/decisions/`, chia task (gợi ý: Task 1 test đỏ + validator; Task 2 fixture + chạy thí nghiệm + chấm; Task 3 ADR, model-routing, spec, frontmatter nếu đạt ngưỡng, bump; Task 4 báo cáo).
