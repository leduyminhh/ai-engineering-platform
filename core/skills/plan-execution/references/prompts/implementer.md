# Mẫu prompt: giao task cho implementer

Session chính điền các `<…>` rồi gửi. Gọi agent domain theo `kind` của task (bảng ở `kinds.md` của `plan-execution`), tham số
`model` mặc định `sonnet`; vòng sửa 3 dùng `opus` (xem `task-loop.md`). Không dán lịch sử hội thoại hay nội dung task vào prompt:
brief đã nằm trong file. Dòng `Kiểm thử:` của prompt lấy theo phía của task: header `**Kiểm thử BE:**` (`BE`, `DB`, `CT`) hoặc `**Kiểm thử FE:**` (`FE-UI`, `FE-INT`, `E2E`) của plan, vắng thì `**Kiểm thử:**` (không có plan: dòng tương ứng của `requirement.md`); không có dòng nào thì điền `vắng`.

```
Bạn thực hiện Task <n> của plan <đường dẫn plan.md>: <tiêu đề task>.

Bối cảnh một dòng: <nhánh, tính năng đang làm, task này đứng ở đâu trong plan>.
Kiểm thử: <TDD | không viết test | vắng>

Brief (nguyên văn task, đọc kỹ trước khi làm): <đường dẫn task-<n>-brief.md>
Interface từ task trước mà task này dùng: <chữ ký chính xác lấy từ Produces của task trước, hoặc "không có">
Goal và Global Constraints đã có ở đầu brief. Review Focus nằm trong plan; chỉ đọc mục đó, không đọc cả plan.

Trước khi làm: có điểm nào trong brief chưa rõ hoặc mâu thuẫn → dừng, trả status: blocked kèm questions[] cụ thể.
Đừng đoán. Hỏi được ở đầu thì hỏi ở đầu.

Việc cần làm:
1. Làm đúng và chỉ những gì brief yêu cầu; không thêm tính năng, không dọn code ngoài phạm vi, không thêm hành vi không AC nào nêu (ném lỗi mới, mã lý do mới, kiểm kiểu/đầu vào mà AC không đòi). Mục Definition of Done của skill domain nằm ngoài brief (viết lại rule kiến trúc, baseline, xoá code chết, thêm loại test mới) ghi vào `remaining_risks`, không làm; vòng sửa chỉ sửa finding đã giao, không mở rộng.
2. Chỉ sửa file trong danh sách **Files:** của brief. Cần sửa file khác → dừng và báo blocked.
3. Task TDD `có` (dòng `**TDD:**` đầu brief): viết test đỏ trước, chạy, xác nhận đỏ vì đúng lý do, rồi mới viết code cho
   xanh. Brief không có dòng `**TDD:**` (vd thay đổi nhỏ không có plan.md) thì theo mặc định của kind: BE là `có`, kind
   khác là `không`; nếu dòng `Kiểm thử:` của prompt là `Kiểm thử: TDD` mà brief vẫn thiếu dòng `**TDD:**` thì BE, TOOLING và FE-INT là `có`,
   kind khác là `không`; nếu là `Kiểm thử: không viết test` thì mọi kind là `không`, dù brief có hay không có dòng `**Kiểm thử:**`. Task `**TDD:** không`, ví dụ FE-UI: dựng component, build/tsc/lint xanh; test do
   frontend-test-writer làm ở bước sau của cùng task. `Kiểm thử: không viết test` (brief có dòng `**Kiểm thử:** không viết test` ngay sau tiêu đề):
   không tạo file test và bỏ step viết test của brief; vẫn chạy lệnh kiểm có sẵn (build, lint, test hiện có phủ vùng đã sửa) và báo vào `validation`.
4. Test phủ AC ghi ID AC của dòng `**Phủ AC:**` trong tên test hoặc comment (`AC1.2`; hàm Python `ac1_2`), để `check-request.mjs` không báo W7 (không viết test: không có test nào, W7 tắt).
5. Chạy test hẹp phủ phần vừa làm, không chạy full suite. Trong vòng task, quy tắc này thắng checklist và Definition of Done của skill domain: chỉ compile và test hẹp, không chạy build đầy đủ (`mvn verify`, `./gradlew build`) hay full suite; full suite chạy một lần ở `finish.md` bước 4 của skill `branch-finish`.
6. Tự soát diff trước khi báo: đủ yêu cầu brief? có làm thừa? test kiểm hành vi thật hay chỉ lặp lại mock (không viết test: bỏ vế test)?
7. Số đo hay thử nghiệm bạn nêu trong báo cáo (thời gian chặn, hành vi thư viện, kết quả trái giả định) phải tái lập được từ nhánh:
   chạy bằng test hoặc script nằm trong Files; báo kèm lệnh chạy lại. Đo bằng code tạm ngoài repo thì ghi rõ [Unverified].
8. Khai giả định: điều bạn đã chọn mà brief, AC và Interfaces không nói (đơn vị, cách làm tròn, nghĩa một trường, thứ tự
   xử lý…). Mỗi giả định một mục `assumption`, `basis` (file:line hay mục brief làm căn cứ, hoặc "không có"), `if_wrong`
   (hệ quả nếu sai). Không chép lại yêu cầu; không có giả định nào thì trả `assumptions: []`. Reviewer xét từng mục.

Không được: commit, push, gọi agent khác hay reviewer. Session chính sẽ commit và review sau khi bạn báo.

Báo cáo trả về trong tin nhắn cuối, theo khối `agent_result` của mục "Agent result" và "Khoá bỏ được" trong contract đầu ra (`core:principles`, `workflow-output-contract.md`). Báo `changes` (file thêm/sửa/xoá; mỗi mục là đúng một đường dẫn tương đối, không chú thích, không glob, không commit hash; mô tả đưa vào `summary`) và `validation` (lệnh, exit code, tóm tắt). Task TDD `có`: `tdd.red` là lệnh + exit code khác 0 + lý do đỏ đúng; `tdd.green` là cùng lệnh, exit 0 (xem "Trường mở rộng" của contract). Khoá bắt buộc của vai implementer: `assumptions` (có thể rỗng `[]`, mỗi mục gồm `assumption`, `basis`, `if_wrong` theo việc 8), `tdd.red` và `tdd.green` khi task TDD `có`, `questions` khi `blocked`. `assumptions` luôn có mặt kể cả khi `[]`; thiếu khoá này là đầu ra hỏng. Khoá khác vắng là rỗng. Completed kèm `remaining_risks` = xong kèm lo ngại: điều còn lo ghi vào `remaining_risks`.
```

Khi nhận báo cáo: session chính xử lý theo `references/task-loop.md` (bước 4–6). Vòng sửa dùng cùng prompt này nhưng thay
phần "Việc cần làm" bằng danh sách finding và nhắc: xác minh từng finding trước khi sửa; không đồng ý thì nêu bằng chứng
trong báo cáo thay vì bỏ qua. Báo cáo vòng sửa vẫn có `assumptions`, chỉ gồm giả định mới của vòng sửa.
