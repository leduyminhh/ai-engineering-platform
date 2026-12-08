# Thiết kế: chốt ngữ nghĩa chuẩn hoá chuỗi đầu vào khi viết AC
- Ngày: 2026-11-12
- Trạng thái: in-progress — nhánh feature/ac-input-normalization (design và plan đã duyệt)
- Requirement: [requirement.md](requirement.md)
## Vấn đề và lý do
AC của trường chuỗi ở biên thường im lặng về cắt khoảng trắng, rỗng/thiếu khoá/`null`, đơn vị đếm độ dài và hoa/thường; người thi hành tự chọn rồi lệch ở review hoặc cần ruling. Mục "Rà ca biên" của `clarify-core.md` chỉ có 5 nhóm và chỉ kích hoạt khi việc chạm số, tiền, thời gian, bộ đếm, giới hạn, nên một trường chuỗi thuần không đi qua nó. Chi tiết bằng chứng và phạm vi: `brief.md`.
## Quyết định đã chốt
Từ brief đã duyệt (người dùng chọn): bốn ca con (cắt khoảng trắng, rỗng/thiếu khoá/null, đơn vị đếm độ dài, hoa/thường); chỉ phía viết AC (`clarify-core.md`, `engineering-spec-writing`, template `requirement`); không thêm cảnh báo `check-request.mjs`; không Unicode NFC/NFKC.
## Quyết định của agent
- Hướng A (xem "Hướng đã cân nhắc") do agent chọn theo khuyến nghị; người dùng chưa so A với B.
- Nhóm mới là **một nhóm thứ 6** gộp bốn ca con, không phải bốn nhóm lẻ; số nhóm cố định đổi từ 5 thành 6.
- Điều kiện kích hoạt thêm: trường chuỗi do bên ngoài nhập (API, form, import file, CLI) được tạo, sửa, so sánh, tìm hoặc dùng làm khoá duy nhất. Ca "khoá thiếu / `null`" áp cho mọi trường, ba ca còn lại chỉ cho chuỗi.
- Có một dòng mặc định tham khảo chung khi không có code làm cơ sở; luôn kèm `[giả định]`, không thay cho việc tìm trong code đã đọc trước.
- Mục checklist của spec là mục chặn, theo cách `robustness-checklist.md` ghi `N/A` kèm lý do.
- Dòng nhắc của `elicitation.md` đặt ở nhóm 4 (luồng chính và edge case), không phải nhóm 5.
- Eval: sửa grader cũ cho khớp "6 nhóm", không thêm eval mới (tốn tiền model).
- Bump `core`, `engineering`, và `backend`, `frontend` (hai plugin này chép template `requirement` vào `_TEMPLATE` của init); mục `CHANGELOG.md` `[Unreleased]` thêm một dòng.
## Hướng đã cân nhắc
- **A (chọn).** Thêm nhóm 6 vào "Rà ca biên" (nguồn duy nhất của phần câu hỏi), thêm dòng nhắc ở `elicitation.md`, mục chặn ở `checklist.md` và dòng hướng dẫn AC ở template `requirement`. Đánh đổi: bốn nơi cần đồng bộ, phải sửa câu "danh sách cố định" và các chỗ ghi "5 nhóm".
- **B (loại).** Chỉ sửa `clarify-core.md`: nhỏ nhất nhưng checklist không kiểm, AC vẫn qua được khi người viết không đi qua mục đó.
- **C (loại).** Thêm phía thi hành (`backend-implement` B4, `robustness-checklist.md`, `backend-code-review`, `frontend-data-integration`): rộng, cần đọc thêm bốn thân skill chưa xem; AC đã chốt thì phía sau chỉ cần làm theo.
- **D (loại).** Cảnh báo W mới trong `check-request.mjs`: khó biết trường nào là chuỗi, dễ cảnh báo nhầm.
## Thiết kế
Lời văn đã chốt (task chép đúng):

**1. `clarify-core.md`, mục "Rà ca biên".** Câu mở thành: "Khi việc chạm số, tiền, thời gian, bộ đếm hoặc giới hạn, hoặc chạm một trường chuỗi do bên ngoài nhập (API, form, import file, CLI) mà được tạo, sửa, so sánh, tìm hoặc dùng làm khoá duy nhất, rà đủ 6 nhóm ca sau (danh sách cố định; thêm nhóm chỉ khi có bằng chứng xuyên nhiều domain): làm tròn; biên dưới/trên (không âm, trần); đầu vào rỗng; mốc thời gian (bao gồm hay loại trừ); đếm đồng thời; chuẩn hoá chuỗi đầu vào (bốn ca con ở dưới)." Ba ý còn lại của đoạn (nhóm không áp dụng thì bỏ qua; đọc code trước khi hỏi; ba nhánh code đã trả lời / chưa trả lời / không có code) và đoạn "Dạng dẫn" giữ nguyên. Sau ba nhánh, trước "Dạng dẫn", thêm đoạn:

> Nhóm **chuẩn hoá chuỗi đầu vào** gộp bốn ca con, hỏi chung trong một câu của thẻ, không thêm câu thứ 5. Ca "khoá thiếu / `null`" áp cho mọi trường, ba ca còn lại chỉ cho chuỗi:
> - Cắt khoảng trắng: đầu/cuối cắt hay giữ nguyên; chuỗi toàn khoảng trắng đối xử như rỗng hay không; cắt trước hay sau validate.
> - Rỗng, thiếu khoá, `null`: ba trạng thái đối xử giống hay khác; cập nhật một phần thì thiếu khoá là giữ nguyên hay xoá.
> - Đơn vị đếm độ dài: UTF-16, code point hay byte; kèm một ví dụ biên (chuỗi có emoji).
> - Hoa/thường: so sánh và khoá duy nhất có phân biệt không; lưu bản gốc hay bản đã hạ chữ.
>
> Khi không có code làm cơ sở, mặc định tham khảo (luôn ghi **[giả định]**): cắt hai đầu rồi mới validate; chuỗi toàn khoảng trắng như rỗng; rỗng, thiếu và `null` ở tạo mới đều là "không có giá trị", ở cập nhật một phần thiếu khoá là giữ nguyên; đếm code point; so sánh không phân biệt hoa/thường, lưu bản gốc. Chuẩn hoá Unicode (NFC/NFKC) và grapheme nằm ngoài nhóm này.

**2. `elicitation.md`, nhóm 4** thêm một dòng: "Trường chuỗi do bên ngoài nhập: cắt khoảng trắng, rỗng/thiếu khoá/`null`, đơn vị đếm độ dài, hoa/thường — theo nhóm "chuẩn hoá chuỗi đầu vào" của mục "Rà ca biên" trong `references/clarify-core.md`; ca có mặc định dẫn code đi vào thẻ hỏi gom, không hỏi riêng."

**3. `checklist.md`, mục "Chất lượng nội dung"** thêm: "- [ ] **Chuẩn hoá chuỗi đầu vào:** AC cho trường chuỗi do bên ngoài nhập (tạo, sửa, so sánh, tìm, khoá duy nhất) chốt từng ca con áp dụng của nhóm "chuẩn hoá chuỗi đầu vào" (mục "Rà ca biên" của `clarify-core.md`): cắt khoảng trắng; rỗng/thiếu khoá/`null`; đơn vị đếm độ dài; hoa/thường. Ca không áp dụng ghi `N/A` kèm lý do; còn ca bỏ trống thì spec chưa xong."

**4. `requirement.template.md`**, sau dòng hướng dẫn `calc:`, thêm: "<AC cho trường chuỗi do bên ngoài nhập chốt cả ca chuẩn hoá áp dụng (cắt khoảng trắng; rỗng/thiếu khoá/null; đơn vị đếm độ dài; hoa/thường), ca không áp dụng ghi N/A kèm lý do, vd Given tên "  An " When tạo Then lưu "An" (cắt hai đầu, đếm theo code point)>".

**5. Spec sống R17**: "5 nhóm cố định (...)" thành "6 nhóm cố định (... ; chuẩn hoá chuỗi đầu vào gồm cắt khoảng trắng, rỗng/thiếu khoá/null, đơn vị đếm độ dài, hoa/thường)", điều kiện kích hoạt thêm trường chuỗi ở biên, Nguồn thêm `[2026-11-12-ac-input-normalization](../../requests/2026-11-12-ac-input-normalization/design.md) (đổi)`; bảng lịch sử thêm hàng `| 2026-12-08 | … | workflows/R17 | đổi |`. Grader eval: "5 nhóm" thành "các nhóm áp dụng của 6 nhóm" và nêu nhóm chuẩn hoá chuỗi không áp dụng cho case tiền. Pin test: thêm nhóm "chuẩn hoá chuỗi đầu vào" và bốn ca con vào vòng kiểm nhóm; thêm kiểm cho `elicitation.md`, `checklist.md` và template.
## Ảnh hưởng spec
- workflows: đổi R17
## Ngoài phạm vi và anti-goal
Ngoài phạm vi: phía thi hành và review; cảnh báo máy ở `check-request.mjs`; Unicode NFC/NFKC và grapheme; đổi `description` hoặc `rank1.lock.json`; hợp đồng nội bộ giữa component và routing (request khác). Anti-goal: thêm câu thứ 5 vào thẻ đầu; tên request hay đường dẫn máy của project nguồn lọt vào tài liệu; làm đỏ pin test hoặc eval hiện có.
## Ràng buộc
Pin test hiện có (`38-scope-discipline.pin.mjs`) giữ xanh: các câu "mặc định khuyến nghị … `file:line`", "code đã trả lời … không hỏi", "[giả định] kèm cơ sở", "nhóm không áp dụng … bỏ qua" phải còn nguyên văn trong mục. `workflows/feature/WORKFLOW.md` và `engineering-spec-writing/SKILL.md` chỉ trỏ mục "Rà ca biên" nên không sửa. Nội dung chiếu đổi thì bump version (core, engineering) rồi `versions.mjs --lock` sau `npm run build`.
## Kiểm thử
AC1.1–AC1.3, AC2.1–AC2.3: pin test mở rộng ở `test/content/38-scope-discipline.pin.mjs` (một lần chạy `node test/validate.mjs --build --only scope`; nếu `--only` không khớp tên module thì chạy cả `node test/validate.mjs --build`). AC3.1: đọc nhóm trong pin test cho "6 nhóm" ở `clarify-core.md`; R17 và grader kiểm bằng `grep` ở bước verify, không thêm pin. AC4.1: `npm test` và `node scripts/routing-score.mjs`. AC4.2: `grep` tên request và đường dẫn máy trên diff. Không chạy eval thật.
## Để builder quyết
Lời văn từng câu trong các khối trên có thể chỉnh cho gọn miễn giữ đủ ý và các câu pin test; vị trí chính xác của đoạn mới trong `clarify-core.md` (sau ba nhánh, trước "Dạng dẫn").
## Rủi ro và câu hỏi mở
- [giả định] Nguyên nhân gốc là AC im lặng, không phải người thi hành thiếu kiến thức; brief không tách được ruling nào do AC thiếu.
- [giả định] Bốn ca con là đủ cho cụm này; số 12/23 ledger gộp cả bốn nên không biết ca nào chiếm nhiều nhất.
- [giả định] Thêm điều kiện kích hoạt chuỗi không làm thẻ đầu dài thêm đáng kể vì bốn ca gom một câu.
- Mặc định tham khảo chung có thể bị chép máy móc; giảm bằng việc luôn kèm `[giả định]` và đặt sau ba nhánh code. Hiệu quả thật chỉ đo được ở request mới (số ruling và vòng review liên quan bằng `ledger-metrics.mjs`).
- Builder check của spec-writing chạy bằng tự đọc, không gọi subagent mới (việc nội dung nhỏ, một file lời văn đã chốt ở trên).
