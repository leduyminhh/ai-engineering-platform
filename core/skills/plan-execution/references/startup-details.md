# Chuẩn bị trước Task 1 — chi tiết

Chi tiết bước 1 "Chuẩn bị" của `SKILL.md`: đọc khi chuẩn bị, trước `Task 1: start`. Phiên part và subagent part không hỏi các thẻ dưới đây (khối bàn giao và `references/inline.md` đã định sẵn).

Đọc `plan.md` một lần (bản đồ file, Global Constraints, Review Focus, `**Interfaces:**`).
Chạy `node <thư mục skill plan-execution>/scripts/ledger.mjs <plan.md> "# Ledger — plan: <đường dẫn plan.md>"` để tạo workspace `.aip/` và dòng đầu ledger;
ledger đã có thì đọc phần cuối và làm tiếp từ task chưa `complete`, không làm lại task đã xong. Bước này đồng thời
rà trước các cặp task chung file hoặc nối interface (xem `references/task-loop.md`, mục "Rà plan trước khi chạy") và
chạy `node <thư mục skill plan-execution>/scripts/autonomy.mjs` một lần để lấy `mergeLocal`, `cleanup`, `partRunner`, `planRunner`
(thiếu khoá hoặc sai giá trị = mặc định an toàn: hỏi merge local, hỏi dọn; `partRunner` và `planRunner` chỉ là gợi ý nên không làm bỏ qua câu hỏi cách chạy).
Đọc `project-knowledge/quality-bar.md` (lệnh kiểm, mục `## Review`); thiếu file thì dò và hỏi một thẻ theo [quality-bar-setup.md](quality-bar-setup.md) trước thẻ Cách thực thi, chỉ khi chạy độc lập ngoài workflow; phiên part và subagent part không hỏi thẻ.
Rồi hỏi thẻ Kiểm thử, trước thẻ Cách thực thi, chỉ khi chạy độc lập (không trong workflow, không phải phiên part hay subagent) và plan thiếu dòng `**Kiểm thử:**` ở header và grep cả ledger `root/` (hook chỉ chèn phần cuối) không có dòng khớp `^Ruling: kiểm thử`: một câu theo `references/ask-user.md` (hàng "Gate Kiểm thử") với `giữ như plan (Recommended)`, `TDD`, `Không viết test`. Chọn giữ như plan thì ghi `Ruling: kiểm thử — giữ như plan — người dùng chọn — nếu sai: agent tự đặt TDD theo kind` bằng `ledger.mjs`; chọn `TDD` hoặc `Không viết test` thì thêm header `**Kiểm thử:** TDD` hoặc `**Kiểm thử:** không viết test — <lý do>` (lý do mặc định `người dùng chọn không viết test ở gate Kiểm thử (<ngày>)`) vào `plan.md` và mọi plan part, rồi commit `docs(plan): …` qua `core:git-workflow`. Plan đã có header hoặc ledger đã có Ruling thì không hỏi.
Rồi hỏi thẻ Cách thực thi, trước `Task 1: start`, mỗi lần thực thi một plan (chia part hay không). Phiên part và subagent part không hỏi cách chạy, cũng không `--set` (khối bàn giao và `references/inline.md` đã định sẵn); session giữ cả request làm theo thứ tự:
(a) grep cả ledger `root/` tìm `^Ruling: cách chạy` (hoặc dòng cũ `^Ruling: thực thi inline`, tính là `inline`; hook chỉ chèn phần cuối): có thì dùng giá trị đó, không hỏi, vì cùng một lần thực thi;
(b) không có tool subagent, hoặc yêu cầu của người dùng đã nói rõ chạy inline hay không dùng subagent: `inline`, không hỏi;
(c) còn lại hỏi một câu theo `references/ask-user.md` (hàng "Cách thực thi"): "Subagent + review từng task" (`subagent`) hoặc "Inline" (`inline`), lựa chọn theo `planRunner` đứng đầu kèm "(Recommended)" (mặc định Subagent); khoá không bỏ câu hỏi.
Request có `## Bảng part`: thẻ thêm lựa chọn thứ ba "Chạy theo part" (`part`), đứng sau hai lựa chọn gốc (kể cả khi `planRunner` khác), mở thẻ Cách chạy part theo `task-loop-parts.md` bước 3; ghi `Ruling: cách chạy part`, không lưu gợi ý, không chạy `--set` cho `part`; request không có `## Bảng part` thì thẻ chỉ có hai lựa chọn đầu. Lựa chọn thứ tư `Điều phối part` (`orchestrator`) giữ điều kiện hiện có (chỉ khi request có `## Bảng part` với ít nhất hai part và đủ điều kiện vào của `orchestrator.md`); các lựa chọn mở phiên riêng (Phiên riêng ở thẻ Cách chạy part, Điều phối part với `session`) nêu danh sách thư mục cần trust như hàng Cách thực thi của `ask-user.md`.
Ở (b) và (c), ghi `Ruling: cách chạy <subagent|inline|part> — <người dùng chọn | không có tool subagent | người dùng nói rõ> — <chi phí nếu sai>` bằng `ledger.mjs` (`Ruling: cách chạy session` cũ đọc như `part`), rồi lưu giá trị làm gợi ý lần sau: `node <thư mục skill plan-execution>/scripts/autonomy.mjs --set planRunner=<giá trị>` (không dùng Write/Edit lên `.claude/aip-gate.json`, hook hỏi người dùng khi ghi file đó).
`subagent` chạy vòng task bên dưới, `inline` chạy theo `references/inline.md`, `part` (Chạy theo part) chạy theo `references/task-loop-parts.md`.

## Cỡ thay đổi nhỏ

Cỡ "thay đổi nhỏ" không có `plan.md`: brief là `requirement.md` và kind lấy theo phạm vi đã chốt khi làm rõ (backend → `BE`; frontend → `FE-UI`, thêm `FE-INT` khi nối API thật): một task duy nhất, task id `1`; phạm vi fullstack → hai task, `1` là `BE` rồi `2` là phía FE. Ledger vẫn ghi để làm tiếp được.
