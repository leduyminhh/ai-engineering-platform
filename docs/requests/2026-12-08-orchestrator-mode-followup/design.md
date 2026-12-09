# Thiết kế: follow-up chế độ điều phối part từ lần chạy thật

- Ngày: 2026-12-08
- Trạng thái: approved — G1 đã duyệt. Chưa viết plan, chưa sửa request `2026-12-08-orchestrator-mode`.
- Requirement: không có

## Vấn đề và lý do

Báo cáo `docs/requests/2026-12-08-aip-run-review/assessment.md` (commit `67f4ded6` trên `claude/aip-run-review-c7d2ac`) đo một lần chạy thật: request 7 part, 6 repo, phiên orchestrator điều phối. Phần thực thi xong sau khoảng 5,5 giờ, nhưng người dùng phải nhắn lại nhiều lần để mở phiên, bật trust, xem tiến độ và đánh thức phiên. Ba nguyên nhân chính:

1. `start_session` bị từ chối khi lượt không do người dùng gõ. Câu trả lời `AskUserQuestion` không được tính là lời người dùng. ADR-0006 và `task-loop.md` bước 3 giả định ngược lại.
2. Hộp thoại trust của worktree mới chặn 4 phiên part suốt 3 giờ 38 phút. Chỉ người ngồi máy trả lời được.
3. Không có bản tổng hợp trạng thái tự đẩy. `aip status` trống khi ledger nằm ở 6 repo. Có những lần phiên "đang chờ" bị báo nhầm là "im lặng".

Ngoài ra, mọi thiết kế hiện tại giả định một repo (một `feature/<slug>`, một `.aip/`, một `worktree-<slug>-pNN` cho mỗi part). Lần chạy thật cho thấy đa repo là trường hợp thường gặp.

Phân loại theo báo cáo: `aip` là việc sửa file trong repo này; `gộp` là đưa vào request `2026-12-08-orchestrator-mode`, mà request này đang chờ G3. Giới hạn của harness (trust, nguồn gốc của `start_session`, lịch đánh thức) không sửa được bằng aip; thiết kế chỉ đi vòng quanh chúng.

## Quyết định đã chốt

Người dùng đã duyệt G1 và trả lời bốn câu hỏi ở mục "Rủi ro và câu hỏi mở" theo đề xuất:

1. Giữ request `2026-12-08-orchestrator-mode` như đã duyệt; mở sẵn phiên part độc lập và đa repo (đề xuất 1 và 4) làm trong follow-up.
2. AC5.1 của request hiện tại ghi nhận là giới hạn đã biết với `session`; AC mới nằm ở follow-up (AC1.1).
3. Đề xuất 7 (đổi vị trí tài liệu request) làm ở follow-up, không sửa request hiện tại.
4. Follow-up lấy R37–R38 sau R36.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given request chia part có ít nhất một part độc lập, When người dùng chọn chế độ điều phối ở thẻ sau G2, Then phiên gốc mở mọi phiên part độc lập trong cùng lượt do người dùng gõ, và part phụ thuộc chỉ được kích hoạt bằng `SendMessage`, không gọi `start_session` từ lượt sự kiện.
- [ ] **AC1.2** — Given một worktree mới của part chưa được trust, When phiên gốc chuẩn bị mở phiên part, Then thẻ G2 hoặc thẻ cách chạy liệt kê mọi thư mục cần trust và người dùng chấp nhận trước khi gọi `start_session`.
- [ ] **AC2.1** — Given phiên gốc bị từ chối `start_session` vì lượt không do người dùng gõ, When điều đó xảy ra, Then phiên gốc ghi `Blocked:` (lý do: chờ lượt người dùng) vào ledger root và không nhắn lặp lại; ADR-0006 và `task-loop.md` bước 3 nêu đúng tiền đề đã quan sát.
- [ ] **AC3.1** — Given request có `## Bảng part` với cột `Repo`, When `dispatch.mjs plan` và `next` chạy, Then mỗi part được gắn repo, ledger và worktree tính theo repo, và `check-partition` chỉ so file trong cùng repo.
- [ ] **AC3.2** — Given request đa repo, When part merge, Then nhánh tích hợp và `merge --no-ff` theo từng repo; `Part <nn>: merged <hash>` ghi hash của repo đó.
- [ ] **AC4.1** — Given một phiên part đang chờ thông báo subagent nền, When phiên gốc được đánh thức, Then phiên gốc không nhắn "đang chờ" và không báo người dùng; chỉ báo khi ledger part và commit không đổi quá `statusStaleMinutes`.
- [ ] **AC4.2** — Given phiên gốc được đánh thức bởi một part báo xong, When tỉnh dậy, Then phiên in một dòng tổng từ `dispatch.mjs status` (part, task đang làm, ledger cuối, đang chờ gì) trước khi làm bước kế.
- [ ] **AC5.1** — Given tài liệu request, When part chạy, Then tài liệu nằm ở checkout của phiên gốc; part chỉ đọc, không sửa `design.md` hay `plan.md` gốc.
- [ ] **AC5.2** — Given part không có commit nào (chỉ kiểm chứng), When merge, Then ledger ghi `verified <hash của HEAD đã kiểm>`, không ghi `merged`.
- [ ] **AC6.1** — Given một part có task chờ artifact của part khác, When `engineering-plan-writing` sinh plan, Then task đó nằm ở part riêng có `Phụ thuộc`, hoặc có dòng `**Chờ:**`; `check-partition` báo P6 nếu thiếu.
- [ ] **AC6.2** — Given `dispatch.mjs brief --session`, When in ra, Then JSON có đủ `model`, `cwd`, `name`; id phiên gốc lấy từ `get_session` với `self`.
- [ ] **AC7.1** — Given `aip status` chạy ở thư mục có nhiều repo, When đọc ledger, Then trang hiển thị từng repo, không trống.
- [ ] **AC8.1** — Given sau lần sửa `.gitignore` chỉ có file cấu hình, When Stop hook chạy, Then hook không yêu cầu chạy test.
- [ ] **AC9.1** — Given `aip init --full` chạy ở repo đã có file `.claude/settings.json`, When phiên subagent đọc được ngay mà không hỏi quyền, Then phiên gốc kiểm khối `permissions` trước khi giao subagent đọc; thiếu thì báo người dùng một lần.

## Thiết kế

Gom 13 đề xuất của báo cáo theo nhóm. Số trong ngoặc là số đề xuất trong báo cáo.

**A. Mở phiên và kích hoạt (1, 2, 3, 10).** Mở sẵn mọi phiên part độc lập trong một lượt do người dùng gõ. Part phụ thuộc chờ tin kích hoạt bằng `SendMessage`; `dispatch.mjs plan` trả hai tập `open-now` và `park-until`. Sửa tiền đề trong ADR-0006 (Bối cảnh) và `task-loop.md` bước 3. Chuẩn bị trust ở thẻ cách chạy, trước khi gọi `start_session`. `dispatch.mjs brief --session` in sẵn tham số `start_session`.

**B. Đa repo (4, 7, 9).** Bảng part thêm cột `Repo` và `Chạy` (`session`, `subagent`, `inline`). `dispatch.mjs`, `workspace.mjs` và `check-partition` tính theo repo. Tài liệu request đặt ở checkout của phiên gốc, không nằm trong worktree của một part. Part có commit thì kiểm `git diff --name-only` ⊆ `**Files:**` trước khi ghi `merged`; part không có commit ghi `verified`.

**C. Trạng thái và đánh thức (5, 6, 12).** Phân biệt "idle" với "im lặng" theo `statusStaleMinutes`. `dispatch.mjs status` in trạng thái từng part. `aip status` đọc nhiều repo. Tạm dừng ghi `Paused until <giờ>` vào ledger root; lịch đánh thức chỉ là hỗ trợ.

**D. Phụ thuộc artifact (8).** `engineering-plan-writing` tách task chờ artifact khỏi part hoặc đánh dấu `**Chờ:**`; `check-partition` thêm P6.

**E. Việc nhỏ (11, 13).** Gate-stop phân loại `.gitignore` là file không cần test. Orchestrator kiểm khối `permissions` trước khi giao subagent đọc.

**Phần harness, không sửa được bằng aip.** Hộp thoại trust chỉ một cái mỗi lần và chỉ người ngồi máy trả lời được; quy tắc `start_session` chỉ cho lượt người dùng; lịch đánh thức sống trong phiên. Thiết kế đi vòng, không giải quyết gốc.

## Bảng part

| Part | Phụ thuộc | Song song | Trạng thái |
|---|---|---|---|
| 01-session-open | — | A | merged 6df958e3 |
| 02-gate-stop-gitignore | — | A | merged d18ca0bb |
| 03-multi-repo | 01-session-open | — | merged 4f8956a0 |
| 04-status-wake | 03-multi-repo | B | merged 04df5937 |
| 05-artifact-wait | 03-multi-repo | B | merged a3673497 |

Ghi chú: ánh xạ nhóm của mục Thiết kế sang part: A (mở phiên và kích hoạt, cộng đề xuất 13) là part 01; E phần gate-stop (đề xuất 11) là part 02; B là part 03; C là part 04; D là part 05. Part 03 chạy sau part 01 vì cùng sửa `dispatch.mjs` và `orchestrator.md`; part 04 và 05 chạy sau part 03 vì part 04 sửa tiếp hai file đó và part 05 sửa tiếp `check-partition.mjs`. Nhóm A (01 và 02) và nhóm B (04 và 05) ghi tập file rời nhau.

## Ảnh hưởng spec

- workflows: đổi R36 (chế độ điều phối part), thêm R37 (đa repo và trust), thêm R38 (trạng thái và đánh thức). Chốt số khi duyệt design.

## Ngoài phạm vi và anti-goal

- Không sửa cơ chế của harness (trust, quyền `start_session`, lịch đánh thức).
- Không đổi request `2026-12-08-orchestrator-mode` trong follow-up này. Những đề xuất đụng thiết kế của request đó (nhóm A, B) được nêu thành câu hỏi gửi người dùng kèm G3.
- Không push, không merge vào `master`.

## Ràng buộc

- Chạy đúng `plan-execution` và `brainstorming` đã duyệt; không tự đổi plan của request đang làm.
- Tiếng Việt có dấu; header commit tiếng Anh; không `Co-Authored-By`.

## Kiểm thử

- Pin theo từng nhóm: `test/content/orchestrator-*.pin.mjs` cho A và C; pin mới cho B (đa repo) với fixture hai repo tạm.
- Trial thật một lần trên repo tạm hai repo sau khi sửa; AC1.1 và AC1.2 chỉ kiểm được bằng nhật ký trial (`Kiểm tay`).

## Để builder quyết

- Cách dựng fixture đa repo trong pin (một `.git` tạm mỗi repo, hay một repo kèm worktree).
- Đường dẫn chính xác của `dispatch.mjs status` và định dạng dòng tổng.

## Rủi ro và câu hỏi mở

Câu hỏi đã gửi người dùng, gom chung với G3 của request `2026-12-08-orchestrator-mode`; cả bốn đã được trả lời (xem "Quyết định đã chốt"):

1. **Đề xuất 1 và 4 đụng thiết kế đang chờ G3.** Mở sẵn phiên part độc lập và đa repo đổi AC5.1 và Bảng part của request hiện tại. Chọn một: (a) giữ request hiện tại như đã duyệt và đưa cả hai vào follow-up; (b) sửa ngay request hiện tại trước G3 (cần duyệt lại).
2. **AC5.1 của request hiện tại không đạt với `session`** nếu phiên mở muộn hơn lượt người dùng. Chọn: (a) ghi nhận như giới hạn đã biết; (b) thay bằng AC mới trong follow-up (AC1.1 ở trên).
3. **Đề xuất 7 đổi vị trí tài liệu request** (từ worktree part sang checkout của phiên gốc). Hiện request đang chạy để docs ở worktree của một part; việc đổi cần làm ngay trong request hiện tại hay để follow-up?
4. **Thứ tự chốt số R** của `workflows/spec.md`: follow-up lấy R37–R38 sau R36 (chế độ điều phối). Xác nhận.

Rủi ro: follow-up phụ thuộc vào kết quả trial thật của request hiện tại; nếu trial lộ thêm lỗi, phạm vi có thể đổi.

## Minor còn mở

Không có.
