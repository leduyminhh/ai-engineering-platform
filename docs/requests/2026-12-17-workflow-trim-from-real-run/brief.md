# Brief: Cắt phần dư của workflow feature dựa trên một run thật
- Ngày: 2026-12-17
- Trạng thái: approved

## Vấn đề và loại việc
Một feature chạy workflow `workflow-feature` ở project khác của người dùng liệt kê plan 12 task rồi chạy rất lâu: khoảng 113 phút cả phiên điều phối, gồm khoảng 36 phút trước thực thi (làm rõ, spec, plan, 4 thẻ hỏi) và khoảng 77 phút thực thi (part cuối còn dở lúc đo). Người dùng thấy mỗi task nhỏ đều qua brief, báo cáo và review. Việc này là sửa nội dung và script của aip (`plan-execution`, `engineering-plan-writing`, ADR), không phải sửa project kia.

Số đo thực thi (từ ledger, artifact, git và transcript; token quy đổi theo trọng số cache là [Inference]):
- Phiên điều phối 59% token (235 lượt, khoảng 290k context mỗi lượt), review từng task 25%, implementer 16%.
- 10 trong 12 task qua review riêng; 4 task review không có finding trong phạm vi (diff 16–68 dòng), 3 task review bắt lỗi thật (diff 161–435 dòng).
- Artifact quy trình 238.189 ký tự, gấp khoảng 3,3 lần diff sản phẩm; brief chỉ khoảng 9–11k token nên không phải thủ phạm.
- Trước thực thi: 80 lượt điều phối, khoảng 19% token quy đổi, chưa phân rã theo bước.

## Vì sao bây giờ và thành công trông thế nào
Người dùng phàn nàn thời gian chờ nhiều lần (ADR-0005 cũng ra đời vì lý do này) và phiên Giảm token aip đã có 4 đề xuất nhưng chưa làm xong phần 1 và 4. Thành công là một feature cùng cỡ chạy ngắn hơn đo được, không mất lỗi thật mà review từng task hiện bắt được. Mốc đo: thời gian thực thi, số lượt phiên điều phối, token quy đổi trên một run mới; ngưỡng cụ thể do design chốt, brief chưa đặt số mục tiêu [giả định].

## Goal, non-goal, anti-goal
- **Goal:** (1) hoàn tất đề xuất 1 và 4 mà phiên Giảm token aip chưa làm: cỡ Nhỏ theo diff cho BE/FE-INT TDD `không` (≤ 3 file production, ≤ 80 dòng thêm, không đường dẫn nhạy cảm; nâng lên Lớn bằng đối chiếu sau commit) và giới hạn output reviewer (không finding trong phạm vi thì chỉ `spec_verdict`, ≤ 4.000 ký tự, bỏ `ac_walkthrough`/`commands_run`, không chạy lại `git diff` đã có trong package); (2) thêm nguyên tắc cỡ task tối thiểu cho `engineering-plan-writing` để plan có ít task hơn từ gốc, và đề xuất 2 (một review cho cụm task liên tiếp ≤ 150 dòng) ở "Gom task nhỏ"; mục tiêu chính là giảm thời gian chờ, token chỉ là chỉ số phụ; (3) đo lại trên một run mới và ghi bài học.
- **Non-goal:** việc phiên Giảm token aip đã làm (phiên mới sau G2, gộp script sổ sách); phần sau thực thi (review cuối, kết thúc nhánh, G3) vì chưa có số đo.
- **Anti-goal:** bỏ hoặc gộp G1, G2, G3; hạ sàn an toàn (đường dẫn nhạy cảm, TDD `có`); bỏ review cuối toàn nhánh; đưa tên project, mã nội bộ hay đường dẫn của công ty người dùng vào repo aip.

## Hiện trạng và tham khảo đã thấy
- ADR-0005 (cỡ Nhỏ theo Kind, đã cập nhật 2026-12-15 thêm `DOCS`) và request `2026-12-15-parallel-reads-small-tasks`: đã chốt giữ review đủ cho BE/DB/CT/FE-INT/E2E, không chọn `chỉ cuối` toàn repo. Đề xuất 1 đi ngược quyết định đó nên cần người dùng duyệt (đã duyệt miệng 2026-12-17 khi nói "làm luôn đề xuất 1 và 4"); ADR-0005 cần mục `## Cập nhật` mới.
- `core/skills/plan-execution/references/task-loop.md` mục "Cỡ task và review từng task", "Gom task nhỏ" (chưa được dùng trong run); `task-size.md`; `prompts/task-review.md`.
- ADR-0003 và `AGENTS.md`: xoay phiên ở ngưỡng mềm khoảng 40% và cứng khoảng 60% [Inference]; run vượt mà không bàn giao (đỉnh 463.813 token).
- Số liệu ẩn danh và bảng task ở file ghi chú chung của các phiên (ngoài repo): `real-run-review-cost-eval.md`.
- Năm đề xuất rút từ run này: (1) cỡ Nhỏ theo diff, ở `task-loop.md` mục "Cỡ task" và `task-size.md`; (2) mở rộng "Gom task nhỏ": task liên tiếp cùng part và tầng, tổng ≤ 150 dòng, một review ở task cuối cụm; (3) bàn giao phiên sau G2 khi context phiên vượt khoảng 150k token [Inference], ở `SKILL.md` thẻ Cách thực thi; (4) giới hạn output reviewer, ở `prompts/task-review.md`; (5) gộp script sổ sách (rev-parse + task-brief + ledger start; lưu review + result-check + ledger) để giảm 3–4 lượt mỗi task. Người dùng đã chọn làm 3 và 5 ("Phiên mới + cắt turn") và 1 và 4; đề xuất 2 chưa ai nhận.
- Phiên Giảm token aip (phiên anh em): đã nhận đề xuất 3, 5, và nhận thêm 1, 4 nhưng người dùng cho biết phiên đó chưa làm 1 và 4. Nhánh nền của phiên đó chưa biết [Unverified].
- Chưa xem: transcript các run cũ, phần sau thực thi của run này, số task tối ưu của một plan (chưa có dữ liệu).

## Hướng đã cân nhắc
- **A. Cắt theo diff và output reviewer (đề xuất 1 và 4).** Đánh đổi: tiết kiệm khoảng 15% token quy đổi [Inference] nhưng ngưỡng 80 dòng chỉ dựa trên 12 task [Unverified]; lỗi ở task cỡ Nhỏ chỉ bị bắt ở review cuối.
- **B. Giảm số task từ plan (nguyên tắc cỡ task tối thiểu).** Chia plan thành 12 task nhỏ khiến mỗi task kéo một vòng đầy đủ; gộp task liên tiếp cùng tầng dưới khoảng 70 dòng giảm cả lượt điều phối lẫn review. Đánh đổi: task lớn hơn thì mỗi review khó hơn và `Ước lượng` mất ý nghĩa nhỏ; chưa có dữ liệu cho cỡ tối ưu.
- **C. Chạy inline hoặc part subagent mặc định cho plan `không viết test`.** Bỏ hẳn review từng task. Đánh đổi: mất 3 lỗi thật mà review từng task bắt được trong run (sắp xếp sai, header không tới client, lỗi 4xx tải thành file); review cuối có thể bắt được nhưng chưa kiểm [Unverified].
- **Chọn:** A cộng B, đo lại sau; loại C vì mất tín hiệu lỗi thật và đi ngược sàn an toàn.

## Quyết định của agent
- Gộp các đề xuất vào một request theo lựa chọn của người dùng. Hướng A cộng B cùng đề xuất 2 do người dùng duyệt ở thẻ builder check; mục tiêu chính là thời gian chờ (người dùng chọn); đề xuất 3 và 5 vẫn ở phiên Giảm token aip.
- Chỉ dùng run này làm dữ liệu, mọi kết luận tổng quát ghi [Unverified] (người dùng chọn).
- Tiêu chí "dư": không bắt được lỗi thật và không phải cổng người dùng hay sàn an toàn (người dùng chọn).
- `loại-việc: feature`, `phạm-vi: không-code`, vì nội dung chính là tài liệu skill, ADR và test pin; script có thể đổi nhẹ.
- Tên slug và nơi lưu: `docs/requests/2026-12-17-workflow-trim-from-real-run/`.
- Builder check (9 câu), nhóm nhỏ hoặc đã trả lời: phạm vi đổi thành `code-be`, vì request sửa tài liệu skill, test pin và có thể parser script; route chạy `workflow-feature` đến hết thực thi, `engineering-spec-writing` chỉ là ứng viên phụ.
- Đo lại trên run mới là việc theo dõi sau khi request merge, không chặn việc đóng request. Request đóng bằng test pin và ADR cập nhật; đo bằng `scripts/ledger-metrics.mjs` và số lượt điều phối của run kế tiếp, so với mốc run này (12 task, 235 lượt điều phối, khoảng 77 phút thực thi), chuẩn hoá theo lượt mỗi task và review mỗi task; ngưỡng đạt đề xuất giảm ≥ 20% lượt mỗi task [giả định].
- Hình thức ADR-0005: lời "làm luôn đề xuất 1 và 4" của người dùng trong chat là duyệt, ghi mục `## Cập nhật 2026-12-17`, giữ trạng thái Accepted như lần cập nhật 2026-12-15; nới chỉ cho `BE` và `FE-INT` TDD hiệu lực `không`, còn `DB`, `CT`, `E2E` vẫn Lớn; ngưỡng 80 tính theo tổng dòng thêm cộng xoá của `git diff --numstat` các file production.
- Task Nhỏ theo diff phát hiện vượt ngưỡng ở đối chiếu sau commit thì nâng lên Lớn và giao task review thường ngay cho task đó, như quy tắc hiện có của `task-loop.md`.
- Hai phiên không sửa cùng file một lúc: phiên này chỉ bắt đầu thực thi sau khi phiên Giảm token aip báo nhánh nền hoặc đã merge; cả hai phải bump version và chạy lại `_versions.lock.json` theo thứ tự merge.

## Phần đoán
- [giả định] "FULL - IAM" là tên một phiên Claude đang chạy feature đó (người dùng đã xác nhận); không phải tên chế độ của aip.
- Cách đo thời gian chờ thật (đồng hồ từ `Task 1: start` đến `Part: complete` trong `events.jsonl`) còn mở; ngưỡng đạt giảm ≥ 20% lượt mỗi task là [giả định].
- [giả định] Phần trước thực thi (làm rõ, spec, plan) có thể có phần dư lớn hơn phần thực thi; chưa có số phân rã theo bước.
- [giả định] Người dùng chưa nói phiên Giảm token aip dừng hay chuyển phần 3 và 5 vào request này; brief coi 3 và 5 là đã giao cho phiên đó.
- [Unverified] Ngưỡng 80 dòng và 150 dòng gom cụm khái quát hoá ra các run khác.

## Định tuyến
loại-việc: feature
phạm-vi: code-be
đầu-ra-mong-đợi: design và plan sửa quy tắc cỡ task, giới hạn output reviewer và nguyên tắc cỡ task tối thiểu của plan, kèm ADR-0005 cập nhật và test pin; số đo lại là việc theo dõi sau
rủi-ro: đề xuất 1 đi ngược ADR-0005 và hạ phạm vi review từng task dựa trên mẫu 12 task, nên lỗi ở task BE nhỏ có thể chỉ bị bắt ở review cuối
ứng-viên-route: [workflow-feature, engineering-spec-writing]
route-đã-duyệt: workflow-feature
