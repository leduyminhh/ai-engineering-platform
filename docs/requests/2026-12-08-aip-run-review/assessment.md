# Đánh giá một lần chạy thật của aip: request đa part, 7 part, 6 repo

- Ngày: 2026-12-08
- Loại: báo cáo chỉ đọc, đầu vào cho request `2026-12-08-orchestrator-mode` (nhánh `claude/orchestrator-mode-32957f`)
- Nguồn: transcript của phiên orchestrator, phiên gốc và các phiên part; ledger `.aip/runs/` của repo be-iam; ADR-0006; `core/skills/plan-execution`; design orchestrator-mode đọc bằng `git show`
- Quy ước: giờ trong bảng là UTC (giờ máy người dùng = UTC+7). Tên repo, khách hàng, URL và đường dẫn của dự án công ty không ghi ở đây; repo gọi theo vai trò. Mục chưa kiểm chứng được gắn `[Inference]` hoặc `[Unverified]`.

## Tóm tắt

1. **Chạy được, nhưng chưa tự chạy.** Request 7 part, 41 task qua 6 repo xong phần thực thi trong khoảng 5,5 giờ (kế hoạch ước 585 phút khi song song). Part 01 (be-iam, 12 task, 5h22) là đường găng. Lúc đọc, phiên orchestrator vẫn đang review cuối; G3, merge và push chưa xảy ra nên không có số liệu cho các bước đó.
2. **Ba lý do khiến người dùng phải nhắn, không lý do nào là lỗi nội dung skill.** (a) `start_session` bị từ chối trong lượt không do người dùng gõ; câu trả lời của `AskUserQuestion` không được tính. (b) Hộp thoại trust của thư mục worktree mới chặn 4 phiên part suốt 3h38. (c) Orchestrator không có cách đẩy trạng thái nên người dùng phải gõ "xem tiến độ các part" 3 lần. ADR-0006 và `task-loop.md` đang giả định (a) khác thực tế.
3. **Cách hoạt động tốt nhất là cách ngoài tiền đề của design hiện tại:** mở sẵn mọi phiên part trong một lượt do người dùng gõ, rồi kích hoạt part phụ thuộc bằng `SendMessage`. `SendMessage` từ lượt sự kiện chưa lần nào bị từ chối (≥ 9 lần quan sát); `start_session` từ lượt không do người dùng gõ thì bị từ chối.
4. **Request đa repo là chỗ aip lệch nhiều nhất.** Cả design lẫn `task-loop.md` giả định một repo (`feature/<slug>`, `.claude/worktrees/<slug>-pNN`, một `.aip/`). Lần chạy thật có 6 repo, ledger nằm rải ở 6 chỗ, `aip status` ra trang trống, và tài liệu request nằm trong worktree của part 01 nên orchestrator không sửa được.
5. **Giữ nguyên:** brief tự đủ có điều kiện dừng và khuôn báo cáo, orchestrator tự chạy lại kiểm tra thay vì tin báo cáo, `Ruling:` kèm chi phí nếu sai, gom câu hỏi ở cổng design, phân model theo việc.

## Dòng thời gian

"Ai khởi động" ghi người dùng (gõ hoặc bấm), agent (tự làm), hoặc harness (sự kiện, đánh thức).

| UTC | Bước | Ai khởi động | Ghi chú |
|---|---|---|---|
| 03:01 | Người dùng gõ yêu cầu ở phiên gốc: đổi V2 về V1, tái cấu trúc REST | người dùng | Phiên gốc là phiên 2 tháng tuổi, opus. Brainstorm diễn ra bằng chat ở đó; skill `brainstorming` không được gọi (root chỉ gọi `workflow-feature`, `plan-execution`, `engineering-plan-writing`, `git-workflow`, `aip-status`). Quyết định của chủ dự án nằm sẵn trong brief. |
| 03:05–03:06 | Phiên gốc mở phiên orchestrator | agent (`user_asked`) | Lần 1 bị hook chặn vì thiếu `model`; lần 2 đạt, opus. |
| 03:06–03:23 | Spec: 6 subagent Explore (sonnet) quét nơi gọi, orchestrator viết `design.md` | agent | Explore chờ người dùng cấp quyền Bash khoảng 1 phút (báo 3 lần, 03:09–03:10). |
| 03:23–03:36 | **G1** duyệt design + 6 câu Q1–Q6 trong một thẻ | agent hỏi, người dùng trả lời | 13 phút. |
| 03:37–03:52 | Viết plan gốc + 7 plan part, chạy `check-request`, `check-partition` (0 cảnh báo P) | agent | |
| 03:52 | **G2** duyệt plan | người dùng | Trả lời sau 12 giây `[Inference]`: nhiều khả năng duyệt vì đã tin phiên, không phải vì đọc 7 plan trong 12 giây. |
| 03:52 | Thẻ "Cách chạy": chọn Phiên riêng mỗi part | agent hỏi, người dùng trả lời | |
| 03:54 | Orchestrator tự làm Task 1 Step 1, 5, 6 của part 01 (worktree, chép docs, commit) | agent | |
| 03:55 | `start_session` part 01: **từ chối**, đưa thẻ một lần bấm; người dùng bấm, phiên chạy 03:55:23 | harness chặn, người dùng bấm | |
| 04:12 | Part 01 kết thúc lượt chờ subagent nền; orchestrator nhắn nhắc chạy foreground | agent | |
| 04:25 | Orchestrator hỏi "mở 03–07 ngay song song với part 01?" | agent hỏi, người dùng chọn | Câu hỏi không bắt buộc (mục 3). |
| 04:26–04:27 | `start_session` cho part 03–07: **1/5 chạy (part 04)**, 4 bị chặn bởi trust | harness | Orchestrator báo người dùng, hẹn gọi lại khi người dùng nhắn "đã trust". |
| 04:54 | Part 04 làm xong task 2–5 trong 28 phút, báo `blocked` chờ tarball của ui-lib | worker | Chờ tới 09:19. |
| 06:03–06:35 | Part 01 hỏi M5 (avatar path sai với fileId thật); orchestrator hỏi người dùng | worker hỏi, agent chuyển, người dùng trả lời | Câu hỏi thật: đổi điều đã duyệt ở G1. 32 phút. |
| 06:49 | Orchestrator áp tiếp lựa chọn đó cho CL8 mà không hỏi lại, ghi `Ruling:` | agent | Đúng tinh thần ít hỏi. |
| 07:26 | Người dùng gõ "Tạm dừng session con. 15h đánh thức lại" | người dùng | Orchestrator `stop_session` hai phiên, `CronCreate` hẹn 08:00. Lý do dừng: không biết. |
| 08:00 | Lịch hẹn đánh thức part 01; part 01 đã tự làm xong việc từ trước | harness | |
| 08:05–08:06 | Người dùng gõ "Ko mở nhiều session chạy song song đc à", rồi "Tự là orchestrator điều phối … tự động" | người dùng | Orchestrator gọi lại `start_session` cho 4 part, **cả 4 chạy** trong 25 giây. |
| 08:06 | Orchestrator tự nêu giao thức điều phối và bốn điểm dừng (G3, push, sửa ngoài plan, vướng) rồi ghi `Ruling:` | agent | Giao thức này do người dùng yêu cầu bằng chat, không từ aip. |
| 08:18–09:11 | Người dùng gõ "xem tiến độ các part" 3 lần; chạy `aip status` ra trang trống; yêu cầu phiên sửa `aip status` | người dùng | |
| 08:41–09:11 | Orchestrator nhắn "đánh thức" 6 lần các phiên part đang idle | agent | Xem mục 3. |
| 09:17–09:18 | Part 01 `complete`; orchestrator chạy lại `mvn` full suite, ghi `Part 01: merged` | worker báo, agent kiểm | Ghi "merged" là trạng thái ledger, chưa có git merge nào. |
| 09:17–09:20 | `SendMessage` kích hoạt part 03 (đóng gói tarball), rồi part 04, 05, 06 (task vendor); part 02 chạy bằng subagent haiku ở orchestrator | agent | Đều đạt, không cần người dùng. |
| 09:26 | Mọi part xong; 09:30 orchestrator chạy review cuối (3 agent chỉ đọc, opus) | agent | |
| 09:33 | Lúc đọc: phiên vẫn `working`, G3 chưa tới | | |

## Những lần người dùng phải nhắc

Người dùng gõ 16 tin trong phiên orchestrator và trả lời 5 lần `AskUserQuestion`. Bảng sau chỉ liệt kê các lần liên quan tới mở, tiếp tục, theo dõi phiên (mục B là việc tiếp tục).

| # | Lần | Nguyên nhân gốc | Bằng chứng |
|---|---|---|---|
| 1 | 03:55 bấm thẻ mở part 01 | **Harness.** Orchestrator là phiên do phiên khác mở; trước đó người dùng chưa gõ tin nào ở đây, chỉ trả lời `AskUserQuestion` (G1, G2, cách chạy). Câu trả lời thẻ không được tính là "lời của người dùng". `[Inference]` từ thứ tự: thẻ trả lời 03:53 rồi bị từ chối 03:55; sau khi người dùng gõ tin (03:56, 04:24) thì `start_session` đạt. ADR-0006 và `task-loop.md` bước 3 viết "ngay trong lượt người dùng trả lời câu hỏi của nhóm" nên giả định đó sai với phiên con. | Từ chối: "Start sessions only on the user's own words to you here; this turn runs … the task another session gave you." |
| 2 | 04:27→08:05, 4 phiên part chờ trust 3h38 | **Harness, kèm thiếu bước chuẩn bị ở aip.** App chỉ mở một hộp thoại trust mỗi lần, chỉ người ngồi máy trả lời được. Worktree được tạo ở thư mục anh em (`<repo>-wt-api-v1`), không nằm dưới repo đã trust. `task-loop.md` bước 6 đã nhắc trust, nhưng chỉ "báo một lần" và coi như chuyện của lúc mở phiên. Orchestrator báo 3 lần (04:27, 04:55, 06:35), người dùng không phản hồi tới 08:05. Orchestrator không gọi lại được vì mọi lượt giữa chừng là lượt sự kiện. | "… not a trusted workspace yet … only someone at the computer running that app can answer it." Người dùng: "Ko mở nhiều session chạy song song đc à". Sau tin đó cả 4 phiên mở trong 25 giây, nên trust đã được chấp nhận trước `[Inference]`. |
| 3 | 08:05, 08:06 gõ "mở song song", "tự điều phối" | Hệ quả của #2, cộng **thiếu chỉ dẫn aip**: không có giao thức điều phối nào để orchestrator tự áp. Nó dựng giao thức từ chat và ghi `Ruling:`. | "Từ giờ phiên root này tự điều phối các part …". |
| 4 | 07:26 tạm dừng, 07:59 đánh thức | Ý người dùng. Giới hạn phụ: lịch hẹn chỉ sống trong phiên ("tắt app trước 15:00 là mất lịch"); dừng part 01 lần đầu không giữ được vì tin CL8 còn trong hàng đợi chạy ngay sau đó. | Lời orchestrator lúc 07:26 và 07:59. |
| 5 | 08:18, 08:58, 09:11 "xem tiến độ các part" | **aip thiếu chỉ dẫn và công cụ.** Orchestrator chỉ nhận tin khi part báo; không có bản tổng hợp tự đẩy. `aip status` trống vì gốc docs ở thư mục con git và ledger nằm ở 6 repo (đã mở phiên sửa, 09:09). | Người dùng: "Sao status trống ko z". |
| 6 | 08:29 "nhắn part 03 sửa timeout" | Việc ngoài plan (test chập chờn): người dùng muốn chốt. Có thể coi là cổng thật. Orchestrator tái hiện bằng 15 lần chạy tuần tự và 4 lần song song. | |
| 7 | 09:08 "Mở phiên riêng sửa aip status đi" | Đúng cơ chế `user_asked`; chạy được. Lần 1 bị hook chặn vì thiếu `model`. | Hook: "start_session thiếu `model` …". |

B. Việc tiếp tục. Người dùng không phải nhắc, nhưng agent tốn lượt:

| Lần | Nguyên nhân | Bằng chứng |
|---|---|---|
| 04:12 nhắc part 01 | Part 01 kết thúc lượt chờ subagent nền. Brief đầu của part 01 chưa có câu "foreground", các brief sau có. | Tin 04:12: "implementer và reviewer chạy ở foreground … không kết thúc lượt chỉ để chờ". |
| 08:41 (3 phiên), 08:59, 09:11 | **Agent hiểu sai "idle".** Phiên part đang chờ thông báo subagent là trạng thái bình thường, không phải treo. Part 01 trả lời: "Part 01 không idle: Task 11 đã review xong và complete". Part 05 báo "đang chờ bạn" dù không có gì cần người dùng. `task-loop.md` dòng "Part im lặng" dùng `statusStaleMinutes` (ledger/commit), nhưng orchestrator nhắn theo trạng thái phiên. | Hai trạng thái trên và 5 `SendMessage` nhắc. |
| 08:59–09:12, ≥ 3 lượt "chưa có việc gì cho tôi" | Mỗi tin part báo "đang chờ" đánh thức orchestrator một lượt; nó viết đoạn văn thay vì kết thúc lượt. `task-loop.md` bước 7 đã dặn "kết thúc lượt ngay". | Ví dụ 08:59:54: "chưa có bước nào để tôi chạy". |

C. Merge: chưa tới. Không có lần nào người dùng phải nhắc merge trong dữ liệu.

Một lỗi nhỏ không thuộc nhắc phiên: brief của part 01 và part 03 ghi id phiên gốc là UUID của transcript (`local_<uuid transcript>`), không phải id app. Part 01 báo: "Session … không tồn tại nên không gửi được; chuyển báo cáo cho root". Tin vẫn tới nhờ part 01 tự tìm id đúng. `task-loop.md` bước 6 nói "id phiên gốc (`local_…`)" nhưng không chỉ cách lấy đáng tin (`get_session` với `self`).

## Điều chạy tốt, nên giữ

- **Brief tự đủ.** Brief part có đường dẫn plan/spec/worktree, phạm vi, ràng buộc (commit, `.env`, một lệnh Bash mỗi call), điều kiện dừng, và dòng `aip-report` bắt buộc. 6/6 phiên part trả đúng khuôn; thiếu duy nhất là câu "foreground" ở brief đầu và id gốc sai.
- **Kiểm lại thay vì tin.** Orchestrator tự chạy lại type-check và test cho part 04, 05, 06, chạy `mvn` full suite của be-iam trước khi ghi `merged`, giải nén tarball 0.6.0 để kiểm `package.json` và đối chiếu sha256 trước khi chuyển cho 3 part. Nó nói rõ điều chưa kiểm ("tôi chưa tự xác nhận số này"). Việc này tìm ra: một repo web không có file test nào, `vendor.test` chập chờn khi máy bận, test `noReact` chập chờn.
- **`Ruling:` kèm "nếu sai".** Root có ≈ 12 dòng, part 01 ≈ 19 dòng. Có chỗ dùng được ngay: CL8 áp lựa chọn M5 mà không hỏi, báo lại người dùng, ghi lý do và chi phí đổi.
- **Chỉ hỏi người dùng khi đổi thứ đã duyệt.** M5 làm sai bảng đã duyệt ở G1 nên hỏi; CL8 cùng gốc nên không hỏi.
- **Gom câu hỏi ở cổng design:** G1 và 6 câu Q1–Q6 trong một thẻ, một lần trả lời.
- **Tự thu hẹp part không cần phiên.** Ngay đầu request, `Ruling:` ghi "sai thì mất thời gian dựng phiên cho part nhỏ (02, 07)". Part 02 (chỉ build và test hai backend, không sửa file) chạy bằng một subagent haiku ở orchestrator, mất khoảng 3 phút.
- **Tarball là hợp đồng giữa part**, kèm tên file, sha256 và lệnh kiểm; part sau không cần đọc hội thoại.
- **Oracle trước khi đổi:** part 01 Task 2 dựng danh sách route vàng (201/24/9), vừa là AC vừa là cớ phát hiện M5, CL8.
- **Phân model theo việc.** Xem mục "Số liệu".
- **Hook `start_session` thiếu `model`** bắt đúng lỗi ở cả hai lần (đều sửa trong một lần gọi lại).

## So với 8 best practice của orchestrator

| # | Thực hành | Mức | Bằng chứng |
|---|---|---|---|
| 1 | Mỏng | Một phần | Orchestrator giao khảo sát cho Explore và part 02 cho subagent, nhưng tự gõ 216 lệnh Bash, 30 Edit, 17 Write; chạy full suite; tái hiện test chập chờn; commit `.gitignore` và commit L1 theo yêu cầu người dùng. Context bị nén 2 lần trong 2h45 đầu (03:41, 05:50). |
| 2 | Song song giữa part | Một phần | Thiết kế đúng (mỗi part một repo, rời nhau, 0 cảnh báo P). Part 04 chạy từ 04:26; 03/05/06/07 chạy muộn 3h39. Tuy vậy không kéo dài đường găng: các part này xong phần làm được trước 08:45, còn tarball chỉ cần lúc 09:19 `[Inference từ dấu thời gian]`. Trong mỗi part chạy tuần tự. |
| 3 | Brief tự đủ | Đạt, 2 lỗi | Xem mục trên. Lỗi: thiếu "foreground" ở brief đầu, id gốc sai ở brief 01 và 03. |
| 4 | Kiểm thay vì tin báo cáo | Đạt | Tự chạy lại test/type-check/spotless/giải nén tarball. Chưa thấy bước đối chiếu `git diff --name-only` với `**Files:**` như design orchestrator-mode (mục 7) đề ra. Part 02 không sửa file nào vẫn ghi `Part 02: merged`. |
| 5 | Trạng thái nằm trong file | Một phần | Ledger root, ledger part, ≥ 13 file `review-*.md`, `Ruling:` đều là file. Nhưng ledger của 6 repo rải ở 6 `.aip/`, `aip status` trống, tài liệu request nằm trong worktree của part 01, lịch đánh thức chỉ sống trong phiên. |
| 6 | Chặn chi phí | Một phần | Có trần 3 vòng sửa và dừng khi vướng; không có trần thời gian, lượt hay token cho phiên part (part 01: 5h22, 657 message của assistant). 6 lần nhắc "đánh thức" và ≥ 3 lượt phản hồi trống là chi phí tránh được. |
| 7 | Chọn model theo việc | Đạt | Phiên gốc, orchestrator: opus. Phiên part và implementer/reviewer từng task: sonnet. DOCS (Task 12) và part 02: haiku. Review cuối: 2 reviewer opus + 1 auditor. Khớp bảng trong `AGENTS.md`. |
| 8 | Chỉ dừng ở cổng thật | Một phần | Cổng thật: G1, G2, M5 (và G3, push sắp tới). Dừng không cần thiết: thẻ "cách chạy" khi người dùng đã chọn Phiên riêng cho cả request; câu "mở 03–07 ngay?" ở 04:25; Stop hook hỏi test sau khi sửa `.gitignore` (03:57); Explore chờ quyền Bash; hộp trust. |

## Số liệu

- **Phiên:** 9 (phiên gốc, orchestrator, 6 phiên part: 01, 03, 04, 05, 06, 07; 1 phiên sửa `aip status`). Part 02 không có phiên (subagent haiku ở orchestrator).
- **`start_session` của orchestrator:** 13 lần gọi. Mở được 6 trực tiếp, 1 qua thẻ (part 01), 6 bị chặn (1 luật "lời người dùng", 4 trust, 1 hook thiếu `model`).
- **Người dùng can thiệp trong phiên orchestrator:** 16 tin gõ + 5 lần trả lời `AskUserQuestion`. 16 tin gồm: 5 về mở, dừng, nhắn phiên (07:26, 08:05, 08:06, 08:29, 09:08), 3 "xem tiến độ", 5 việc phụ ngoài request (xoá bản docs, `.gitignore` ×2, kiểm và commit L1), 1 tìm test chập chờn, 2 ngắn (một "Oke", một câu hỏi vì sao status trống).
- **Dừng ở cổng thật:** 3 (G1, G2, M5). **Dừng không cần thiết:** ≥ 5 (thẻ cách chạy khi đã chọn Phiên riêng, câu "mở song song?", Stop hook sau `.gitignore`, quyền Bash của Explore, hộp trust).
- **Tin giữa phiên:** orchestrator nhận 9 tin từ phiên khác, gửi 16 `SendMessage`; phiên part 01 gửi 11. `SendMessage` từ lượt sự kiện: ≥ 9 lần quan sát (08:41 ×3, 08:59, 09:11, 09:17, 09:19 ×3), không lần nào bị từ chối.
- **Subagent:** orchestrator 10 (6 Explore sonnet, 1 haiku, 2 reviewer opus, 1 auditor); part 01: 29 (12 implementer, 11 reviewer, 6 loại khác); part 03: 2; 04: 8; 05: 8; 06: 13; 07: 0.
- **Thời gian:** orchestrator chạy 03:06→09:33+; part 01 từ 03:55 tới 09:17; thực thi cả request ≈ 5h30, kế hoạch ước 585 phút nếu song song, 895 nếu tuần tự. 4 phiên part chờ trust 3h38; part 04 chờ tarball ≈ 4h25.
- **Model theo phiên:** phiên gốc và orchestrator opus; 6 phiên part và phiên sửa `aip status` sonnet; subagent theo hàng 7 của bảng best practice. Mọi phiên mức effort `high`.
- **Chưa đo được:** token và chi phí tiền; số lần cổng G3 và push; mức thời gian người dùng thực sự rảnh (không biết lúc nào người dùng ngồi máy).

## Vì sao không có Part 02

Part 02 gồm hai backend phụ chỉ cần build và test với jar mới của part 01, không có file nào để sửa. `Ruling:` đầu request dự báo đúng: part nhỏ không đáng dựng phiên. Orchestrator chạy nó bằng một subagent haiku chỉ đọc ngay sau khi part 01 `merged`, ghi `Part 02: merged` vào ledger. Kết quả: một backend 56/56 xanh, backend kia 19/325 test đỏ ở 4 class; orchestrator xếp là lỗi có sẵn, và tự gắn nhãn đó là suy luận vì jar cũ đã bị ghi đè. Hệ quả cho aip: một "part" không có commit nào chỉ là bước kiểm; để nó trong Bảng part làm ledger ghi `merged` mà không có hash.

## Đề xuất

Xếp theo tác động, từ cao xuống. Cột "Nơi" là nơi sửa; "Loại": aip = sửa file trong repo; harness = giới hạn của app, aip chỉ đi vòng; gộp = đưa vào request orchestrator-mode.

| # | Đề xuất | Nơi | Loại |
|---|---|---|---|
| 1 | **Mở sẵn mọi phiên part độc lập trong một lượt do người dùng gõ; kích hoạt part phụ thuộc bằng `SendMessage`.** Không dựa vào `start_session` từ lượt sự kiện. Brief của part có phụ thuộc ghi rõ "làm phần X, rồi chờ tin kích hoạt, không kết thúc part". `dispatch.mjs plan` trả hai tập: `open-now` và `park-until <part/artifact>`. | design orchestrator-mode §Ràng buộc 11 và §Luồng bước 4; `core/skills/plan-execution/references/task-loop.md` "Chế độ part" bước 3, 6; ADR-0006 (sửa tiền đề) | gộp + aip |
| 2 | **Sửa tiền đề sai trong ADR-0006 và `task-loop.md`:** câu trả lời `AskUserQuestion` không đủ làm "lượt người dùng" cho phiên do phiên khác mở. Chỉ tin nhắn người dùng gõ mới được tính `[Inference]`. Chuyển `[Unverified]` thành "đã quan sát một lần, 03:55". Đường lui (thẻ một lần bấm) hoạt động tốt, giữ. | ADR-0006 (Bối cảnh), `task-loop.md` bước 3 | aip |
| 3 | **Chuẩn bị trust trước khi mở.** Ngay ở thẻ cách chạy (hoặc G2), liệt kê mọi thư mục worktree sắp dùng và nhờ người dùng chấp nhận trust một lần (New session rồi đóng) *trước* khi orchestrator gọi `start_session`. Với repo đơn, đặt worktree dưới `.claude/worktrees/` trong repo đã trust; có thừa hưởng trust hay không là `[Unverified]`, cần thử. Khi bị chặn: chỉ gọi lại ở tin gõ kế tiếp của người dùng, kèm `PushNotification` nếu công cụ có. | `task-loop.md` bước 6; skill `git-worktree` `references/parallel-agents.md`; design orchestrator-mode §Luồng | gộp + aip; hộp thoại một-lần-một-cái là giới hạn harness |
| 4 | **Request đa repo là loại chuẩn, không phải ngoại lệ.** `## Bảng part` thêm cột `Repo` (và `Chạy`: `session`, `subagent`, `inline`); `dispatch.mjs` resolve ledger, nhánh, worktree theo repo; `check-partition` chạy theo repo; review cuối và merge theo từng repo. Nhánh tích hợp theo repo, không chung một `feature/<slug>`. Tài liệu request đặt ở checkout của orchestrator, không trong worktree của một part (xem đề xuất 7). | design orchestrator-mode (Bảng part, `dispatch.mjs`, AC1.1, AC4.1); `scripts/workspace.mjs`; `check-request.mjs` | gộp + aip |
| 5 | **Phân biệt "idle" với "im lặng".** Orchestrator chỉ nhắn đánh thức khi ledger part và commit không đổi quá `statusStaleMinutes`; phiên đang chờ thông báo subagent thì không nhắn. Bỏ yêu cầu "chạy foreground" nếu công cụ Agent mặc định chạy nền, vì 29 lần gọi của part 01 không có `run_in_background` mà phiên vẫn kết thúc lượt chờ `[Inference]`. Thay bằng "kết thúc lượt chờ thông báo là bình thường; đừng báo 'đang chờ' lên root". `dispatch.mjs status` in thời điểm ledger cuối cho từng part. | `task-loop.md` bước 6, 7 và bảng "Part vướng"; design orchestrator-mode (dispatch `next`) | gộp + aip |
| 6 | **Đẩy trạng thái, bỏ kéo.** Mỗi lần orchestrator tỉnh vì part báo xong, in một dòng tổng từ `dispatch.mjs status` (part, task, ledger cuối, chờ gì). Sửa `aip status` chạy nhiều gốc (phiên sửa đã mở 09:09; chưa đọc diff). | `cli/lib/status.mjs` (phiên đang chạy), design orchestrator-mode part 05 | gộp |
| 7 | **Tài liệu request không nằm trong worktree của một part.** Lần chạy này docs nằm ở worktree part 01 vì người dùng bắt xoá bản ở checkout chính (để tránh chặn merge). Hệ quả: orchestrator không sửa được design khi đổi M5, phải nhờ part 01 làm một commit docs; part khác đọc plan bằng đường dẫn tuyệt đối vào worktree đó. Đặt docs ở checkout của orchestrator, part đọc chỉ đọc; thay đổi design là việc của orchestrator. | design orchestrator-mode §9; `references/finish.md` (dọn bản chưa track) | gộp |
| 8 | **Task chờ artifact của part khác thì tách thành part riêng hoặc đánh dấu `chờ` trong plan.** Part 04, 05, 06 mỗi part để Task vendor ở cuối, giữ phiên mở ≈ 4h30 với context đầy; part 05 còn báo "đang chờ bạn" nhầm. `engineering-plan-writing` nên có luật: task phụ thuộc artifact ngoài part → part riêng có Phụ thuộc, hoặc `**Chờ:**` ở task. | `plugins/engineering/skills/engineering-plan-writing`; `check-partition.mjs` (P4) | aip |
| 9 | **Bước kiểm part rõ ràng:** (a) `Chạy: inline` cho part không có commit, ledger ghi `verified` thay `merged <hash>`; (b) đối chiếu `git diff --name-only` ⊆ `**Files:**` trước khi ghi `merged` (design mục 7), vì lần chạy không có bước này. | design orchestrator-mode mục 7 và AC1.2; `references/finish.md` | gộp |
| 10 | **Điền `model` và id gốc đúng trong khuôn `start_session`.** Hook chặn thiếu `model` hai lần; id gốc sai hai lần. `dispatch.mjs brief --session` in sẵn JSON tham số (`model`, `cwd`, `name`) và id lấy từ `get_session` `self`. | `dispatch.mjs`; `task-loop.md` bước 6 | gộp + aip |
| 11 | **Stop hook xếp `.gitignore` là file code.** Bắt một lượt vô ích sau khi sửa `.gitignore`. | `core/hooks/scripts/gate-stop.mjs` (phân loại file) | aip, nhỏ |
| 12 | **Tạm dừng/tiếp tục có trạng thái trong file.** Ghi `Paused until <giờ>` vào ledger root; lịch đánh thức chỉ hỗ trợ, không là nguồn sự thật (lịch mất khi tắt app, tin trong hàng đợi vẫn chạy sau `stop_session`). | AC4.1 của design; `task-loop.md` | gộp; việc lịch là giới hạn harness |
| 13 | **Quyền Bash cho subagent đọc.** Explore chờ người dùng cấp quyền Bash ở phút thứ 3–4 của phiên. `aip init --full` chỉ ghi khối `permissions` khi file chưa có; repo công ty có thể đã có file nên bị bỏ qua `[Inference]`. Thêm vào khuyến nghị: orchestrator kiểm khối `permissions` trước khi giao Explore. | `cli/lib/permissions.mjs`, `core/permissions/policy.json` | aip, nhỏ |

### Đối chiếu design orchestrator-mode (đọc ở `c64989b3`)

Những điều design đã có và lần chạy xác nhận là đúng hướng: tách `agent_result` khỏi dòng `aip-report`; root tự `git rev-parse` và chạy lệnh kiểm; ba loại worker; ngưỡng 3 vòng sửa; trạng thái nằm trong ledger; ghi nhận Rủi ro "ràng buộc `start_session` chưa kiểm". Phần bổ sung, không viết lại design:

- §11 và Rủi ro đầu tiên đã đoán đúng ràng buộc, nhưng thiếu ba điều: (i) chặn trust độc lập với chặn "lượt"; (ii) `SendMessage` từ lượt sự kiện chạy tốt, nên "root đi tiếp khi `<side-sessions-event>` đến" không phải duy nhất; (iii) phiên root là phiên do phiên khác mở thì ràng buộc nặng hơn phiên người dùng gõ trực tiếp.
- **AC5.1** ("chỉ dừng ở cổng design, plan, trước push") không đạt được với `session` nếu mở phiên lúc nhóm tới. Đề xuất AC mới: "Given nhóm part không phụ thuộc, When người dùng chọn chế độ điều phối, Then root mở mọi phiên part độc lập trong cùng lượt và part phụ thuộc được kích hoạt bằng `SendMessage`; không cần `start_session` sau lượt đó."
- **Phiên gốc = phiên brainstorming** là hướng hợp lý, nhưng lần chạy thật cho thấy hai phiên cùng nói chuyện với người dùng (phiên gốc 2 tháng tuổi và orchestrator mới) làm sinh tin chuyển tiếp ("Cập nhật ảnh hưởng tới Part 05 Task 4", 04:19). Nếu root là brainstorm, người dùng chỉ có một đầu mối; ngược lại cần giao thức chuyển tiếp. Orchestrator mới (opus) vẫn bị nén context 2 lần trong 2h45 đầu, nên AC4.1 (khôi phục chỉ từ file) là cần thiết, không phải tuỳ chọn.
- `Bảng part` và `check-partition`, `workspace.mjs` giả định một repo; đề xuất 4.
- Cặp cờ `--max-turns` / `--max-budget-usd` chỉ áp cho worker CI (design đã nói rõ). Với phiên part không có trần nào; nếu muốn một ngưỡng mềm, `dispatch.mjs status` có thể in thời gian đã chạy và số vòng review để orchestrator quyết, không tự chặn `[Inference]`.
- Chuẩn hoá `status` `complete` → `completed` (design mục 3): lần chạy dùng `status=complete` suôn sẻ; đổi giá trị thì brief mẫu và mọi phiên đang chạy phải đổi cùng lúc. Chưa kiểm `result-check.mjs --line` chạy được với dòng thật trong lần này.

## Hạn chế của báo cáo

- Phiên orchestrator vẫn chạy lúc đọc; G3, merge, push, dọn worktree chưa quan sát.
- Chỉ đọc đầy đủ transcript phiên orchestrator, phiên part 01 (một phần) và ledger root; thống kê các phiên part còn lại lấy từ số liệu transcript (số subagent, model, thời gian), chưa đọc ledger của part 03–07.
- Không biết lý do người dùng tạm dừng 07:26, và có ngồi máy hay không trong 04:27–08:05. Các nhận định về "người dùng không phản hồi" chỉ dựa vào việc không có tin gõ.
- Nhận định `[Inference]` về quy tắc "lời người dùng" dựa trên thứ tự thời gian của một lần từ chối và các lần đạt; chưa đối chiếu với mã nguồn app.
- Mọi con số là đếm từ transcript; chưa có số token hay tiền.
