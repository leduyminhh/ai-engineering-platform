# Requirement: Thống nhất ba cách thực thi plan ở desktop và `claude` CLI: Subagent + review, Inline, Chạy theo part

**Kiểm thử:** TDD

## Yêu cầu gốc

Nguyên văn từ người dùng (2026-12-21), qua ba lượt làm rõ trong phiên này:

> Có đang hiểu sai vấn đề ko. ý tôi là khi chạy claude cli. Chỉ cho phép execute plan bằng 2 dạng. inline, subagent + review. Tôi muốn tương tự claude code. Khi có nhiều part thì vẫn được phép chạy nhiều part cùng lúc

> 1. Hướng B. Thống nhất cho cả claude desktop và claude cli đều có thể thực thi plan theo 3 cách: Subagen + review, Inline, Chạy theo part. 2. Như hiện tại

> Vẫn có thể chạy mỗi part một phiên riêng nếu ko ảnh hưởng nhau chứ nhỉ

Phiên cha giao việc này (cùng ngày) với tên "cho phép Phiên riêng chạy ở CLI"; người dùng đã sửa: không thêm cách chạy mới cho CLI mà thống nhất ba cách thực thi ở cả hai môi trường, và vẫn giữ Phiên riêng ở nơi chạy được (desktop).

## Bối cảnh

Hiện trạng đọc từ code (2026-12-21):

1. Thẻ Cách thực thi (`startup-details.md`) có hai lựa chọn: "Subagent + review từng task" (`subagent`), "Inline" (`inline`); request có part ngoài nhóm Song song thì thêm "Phiên riêng mỗi part" (`session`).
2. Thẻ Cách chạy part (`task-loop-parts.md` bước 3, hỏi trước mỗi nhóm Song song) có ba lựa chọn: Subagent, Phiên riêng, Tuần tự trong session gốc. Mặc định `partRunner` là `session`.
3. `session` dựa vào `start_session` và `SendMessage` của app desktop; ở CLI không có, đường lui chỉ là in khối bàn giao cho người dùng tự dán.
4. `subagent` ở thẻ Cách chạy part giao cả part cho một subagent nền (mục "Subagent part" của `inline.md`). Subagent không gọi được agent khác, nên part chạy kiểu này không có review từng task.
5. Part chạy song song chỉ khi `check-partition.mjs` không báo P1 (cùng file), P2 (file dùng chung) hay P4 (interface không khớp); đây là điều kiện "không ảnh hưởng nhau" của người dùng và không đổi.

Hệ quả ở CLI: lựa chọn Phiên riêng không chạy được; lựa chọn Subagent chạy được và song song được nhưng mất review từng task.

## Mục tiêu và tiêu chí thành công

Mục tiêu: ở cả desktop và CLI, người dùng chọn một trong ba cách thực thi plan; request chia part chạy nhiều part cùng lúc, mỗi part có review từng task, và ở desktop vẫn chọn được mỗi part một phiên riêng khi các part không ảnh hưởng nhau.

Tiêu chí thành công: AC1.1–AC6.5 đạt; `npm test` không thêm ca đỏ so với baseline.

## Phạm vi và ngoài phạm vi

Trong phạm vi:

1. Thẻ Cách thực thi: ba lựa chọn thống nhất; bỏ "Phiên riêng mỗi part" khỏi thẻ này (gộp vào "Chạy theo part").
2. Thẻ Cách chạy part: `subagent` đổi nghĩa thành "Subagent + review từng task, song song" (session gốc lái vòng task của từng part); Phiên riêng giữ ở desktop; ở CLI bỏ Phiên riêng.
3. Nhận biết CLI (thiếu công cụ mở phiên) và ánh xạ `session` → `subagent` ở đó.
4. Sửa các chỗ phụ thuộc: cỡ task Nhỏ và sàn review ở `task-loop.md`/`task-size.md`, câu cấm kết thúc lượt chờ subagent nền, `SKILL.md`, `git-worktree`, `workflow-feature` nơi mô tả hai thẻ.
5. Cập nhật các pin đang khoá chữ của hai thẻ, pin mới, bump `core`, lock, spec sống `workflows/R14` và `workflows/R23`.

Ngoài phạm vi:

- Chế độ điều phối part (`orchestrator.md`, `dispatch.mjs consume`): giữ nguyên chữ và hành vi (câu trả lời 2 của người dùng). [Inference] ở CLI chế độ này vẫn còn đường lui in khối bàn giao khi chọn `session`; ghi ở rủi ro.
- `dispatch.mjs`, `autonomy.mjs`, hook, `check-partition.mjs`: không sửa (tập giá trị `partRunner`, `planRunner`, cột `Chạy` giữ nguyên).
- Chạy part bằng tiến trình `claude -p` hay phiên `claude --bg` (đã cân nhắc và loại, xem `design.md`).
- Đổi tên thư mục request (slug `cli-part-session` giữ theo phiên cha).

## Functional requirements (mức feature)

- **R1** — Thẻ Cách thực thi ở desktop và CLI có tối đa ba lựa chọn: "Subagent + review từng task", "Inline", "Chạy theo part"; "Chạy theo part" chỉ hiện khi request có `## Bảng part`.
- **R2** — Chọn "Chạy theo part" thì hỏi thẻ Cách chạy part trước mỗi nhóm Song song; nhóm bị `check-partition.mjs` báo P1/P2/P4 chạy tuần tự, không hỏi.
- **R3** — Ở thẻ Cách chạy part, "Subagent + review từng task, song song" chạy nhiều part cùng lúc, mỗi part có review từng task do session gốc lái; "Phiên riêng" chỉ có ở phiên gốc có công cụ mở phiên (desktop); "Tuần tự trong session gốc" như hiện nay.
- **R4** — Ở CLI không có lựa chọn Phiên riêng ở thẻ nào; cấu hình cũ có `session` không làm hỏng luồng.
- **R5** — Chế độ điều phối part giữ nguyên.

## Ràng buộc

- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF.
- Mỗi câu hỏi tối đa 4 lựa chọn (hai thẻ đều dưới trần).
- Nguồn thẻ duy nhất: các hàng "Cách thực thi" và "Cách chạy part" của `ask-user.md`; file khác chỉ trỏ.
- Không thêm giá trị mới cho `partRunner`, `planRunner` hay cột `Chạy`.

## Quyết định của agent

- **Q1** — Nhận biết CLI: `mcp__ccd_session__start_session` không có trong danh sách công cụ và `ToolSearch` với `select:mcp__ccd_session__start_session` không trả về. `ToolSearch` không dùng được hoặc mơ hồ thì coi là CLI (nhầm desktop thành CLI chỉ mất Phiên riêng; nhầm ngược lại rơi lại đúng lỗi cũ). [Inference] mọi tab `claude` CLI không có server `ccd_session`; chưa kiểm mọi bản.
- **Q2** — Trần song song là 3 part có việc nền cùng lúc; part thứ 4 trở đi chờ trong cùng nhóm. [giả định] chưa đo giới hạn của harness.
- **Q3** — Merge, file dùng chung, full suite làm tuần tự từng part trên `feature/<slug>`, foreground (bước 7 hiện có).
- **Q4** — "Chạy theo part" hiện khi có `## Bảng part`, kể cả khi không có nhóm Song song; khi đó thẻ Cách chạy part không có câu hỏi theo nhóm và mọi part chạy tuần tự. Nó thay "Phiên riêng mỗi part" của thẻ Cách thực thi.
- **Q5** — "Chạy theo part" không có giá trị `planRunner` riêng, nên không `--set` cho nó; `--set planRunner` chỉ cho `subagent`/`inline`. Ledger ghi `Ruling: cách chạy part`; `Ruling: cách chạy session` cũ đọc như `part`.
- **Q6** — Ở CLI không chạy `autonomy.mjs --set partRunner=…` sau thẻ Cách chạy part, để gợi ý `session` mà desktop dùng chung qua `.claude/aip-gate.json` không bị ghi đè. `partRunner` hoặc cột `Chạy` bằng `session` ở CLI đọc như `subagent`.
- **Q7** — Ở CLI nhóm Song song, session gốc được kết thúc lượt để chờ subagent nền (ngoại lệ của câu "không kết thúc lượt chỉ để chờ subagent nền"); ngoài nhóm Song song vẫn foreground khi bước sau cần kết quả.
- **Q8** — Cỡ task Nhỏ, sàn review và gom task nhỏ (`task-loop.md`, `task-size.md`) áp cho part `subagent` ở cả hai môi trường như vòng task thường, vì part có review từng task.
- **Q9** — Workspace `.aip/` của brief, review package và báo cáo reviewer tính theo `plan.md` của từng part nên các part song song không ghi đè nhau; session gốc đọc `spec_verdict` và finding đã xếp, không đọc diff vào hội thoại.
- **Q10** — Mục "Subagent part" của `inline.md` giữ nguyên chữ (chế độ điều phối part còn dùng kiểu giao cả part); plan-execution thường không dùng nó nữa.

## Ảnh hưởng spec

- workflows: đổi R14 (thẻ Cách chạy part: `subagent` có review, Phiên riêng chỉ ở desktop), đổi R23 (thẻ Cách thực thi có "Chạy theo part", bỏ "Phiên riêng mỗi part"); cập nhật ở bước kết thúc nhánh.

## Rủi ro, giả định và câu hỏi mở

- [Unverified] Thông báo khi subagent nền xong đánh thức lại session gốc đủ nhiều lần liên tiếp cho cả một request. Ở app desktop phiên gốc chỉ được đánh thức tự động một số lượt khi chờ phiên part (`task-loop-parts.md` bước 6); chưa đo với subagent nền. Đường lui: `Paused until` ở ledger `root/` rồi chờ người dùng nhắn.
- Ngữ cảnh session gốc lớn nhanh hơn vì mọi vòng task của các part đi qua nó; giảm bằng việc chỉ đọc verdict và ledger (Q9).
- [giả định] Trần 3 (Q2) và cách nhận biết CLI (Q1) chưa kiểm ở mọi môi trường, gồm IDE extension.
- [giả định] "Chạy theo part" là lựa chọn thứ ba của thẻ Cách thực thi và mở thẻ Cách chạy part (cách hiểu của agent về câu trả lời của người dùng); nếu người dùng muốn gộp hai thẻ thành một thì đổi ở G1.
- Residual: chế độ điều phối part ở CLI còn đường lui khối bàn giao khi chọn `session` (ngoài phạm vi theo Q-người dùng "như hiện tại").
- Pin chỉ chứng minh chữ có mặt trong tài liệu, không chứng minh agent hiện đúng thẻ khi chạy thật [Unverified].

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given `startup-details.md` mục "Cách thực thi" và hàng "Cách thực thi" của `ask-user.md`, When request có `## Bảng part`, Then thẻ có ba lựa chọn gốc "Subagent + review từng task" (`subagent`), "Inline" (`inline`), "Chạy theo part", và không còn "Phiên riêng mỗi part"; lựa chọn "Điều phối part" (`orchestrator`) giữ nguyên điều kiện hiện có và chỉ là lựa chọn thứ tư khi đủ điều kiện; request không có Bảng part thì thẻ chỉ có hai lựa chọn đầu. calc: `1 + 1 + 1 = 3`
- [ ] **AC1.2** — Given `planRunner` bất kỳ, When thẻ Cách thực thi hiện ba lựa chọn, Then thứ tự đứng đầu vẫn theo `planRunner` cho hai lựa chọn đầu, "Chạy theo part" đứng thứ ba, và câu hỏi không bị bỏ.
- [ ] **AC1.3** — Given người dùng chọn "Chạy theo part", When phiên gốc ghi ledger và lưu gợi ý, Then ledger `root/` có `Ruling: cách chạy part`, không chạy `autonomy.mjs --set` cho lựa chọn này (Q5), và `Ruling: cách chạy session` cũ được đọc như `part`.
- [ ] **AC2.1** — Given `task-loop-parts.md` bước 3, When đọc, Then thẻ Cách chạy part chỉ hỏi khi người dùng đã chọn "Chạy theo part", một lần trước mỗi nhóm Song song, và nhóm bị `check-partition.mjs` báo P1/P2/P4 chạy tuần tự không hỏi.
- [ ] **AC2.2** — Given hàng "Cách chạy part" của `ask-user.md`, When phiên gốc có công cụ mở phiên, Then thẻ có đúng ba lựa chọn "Subagent + review từng task, song song" (`subagent`), "Phiên riêng" (`session`), "Tuần tự trong session gốc" (`sequential`). calc: `1 + 1 + 1 = 3`
- [ ] **AC2.3** — Given cùng hàng, When phiên gốc không có công cụ mở phiên (CLI), Then thẻ có đúng hai lựa chọn "Subagent + review từng task, song song" và "Tuần tự trong session gốc", không có "Phiên riêng". calc: `1 + 1 = 2`
- [ ] **AC3.1** — Given `task-loop-parts.md` mục "Chế độ part", When đọc phần `subagent`, Then mỗi part song song có worktree `.claude/worktrees/<slug>-p<nn>` và nhánh `worktree-<slug>-p<nn>`, session gốc chạy vòng task của part đó (brief, implementer nền, review package, reviewer nền, sửa tối đa 3 vòng, commit trên nhánh part qua `core:git-workflow`, ledger part), không giao cả part cho một subagent.
- [ ] **AC3.2** — Given một nhóm Song song có hơn 3 part, When session gốc giao việc, Then tối đa 3 part có việc nền đang chạy cùng lúc và các part còn lại chờ trong cùng nhóm.
- [ ] **AC3.3** — Given nhiều part đang chạy, When session gốc được đánh thức, Then việc đầu tiên là đọc ledger từng part và `dispatch.mjs status` rồi chọn bước kế, không dựa vào trí nhớ hội thoại và không nhắn "đang chờ" cho người dùng.
- [ ] **AC3.4** — Given part ghi xong task cuối, When session gốc ghi `Part: complete <hash>`, Then merge `--no-ff`, bước file dùng chung, full suite và `Part <nn>: merged <hash>` theo bước 7 hiện có, mỗi lần một part.
- [ ] **AC3.5** — Given `task-loop.md`, `task-size.md` và bước 3 của `task-loop-parts.md`, When đọc, Then câu "part chạy Subagent không đổi, vì bỏ review từng task" không còn (cỡ Nhỏ, sàn, gom task nhỏ áp như vòng thường) và câu cấm kết thúc lượt chờ subagent nền có ngoại lệ cho nhóm Song song (Q7, Q8).
- [ ] **AC4.1** — Given `task-loop-parts.md` bước 3, When đọc, Then có định nghĩa CLI là phiên gốc không có `mcp__ccd_session__start_session` (kể cả công cụ hoãn lấy qua `ToolSearch`), mặc định "mơ hồ thì coi là CLI", và nêu ở CLI `partRunner`, cột `Chạy` hay ledger `session` đọc như `subagent`, không in khối bàn giao dán tay.
- [ ] **AC4.2** — Given người dùng trả lời thẻ Cách chạy part ở CLI, When phiên gốc lưu gợi ý, Then không chạy `autonomy.mjs --set partRunner=…` (Q6).
- [ ] **AC5.1** — Given `orchestrator.md`, `inline.md` mục "Subagent part", `dispatch.mjs`, `autonomy.mjs`, hook, `check-partition.mjs`, When so với bản trước request, Then không có dòng nào đổi (`git diff` rỗng cho các file đó) và `orchestrator-session*.pin.mjs`, `orchestrator-wiring.pin.mjs` xanh.
- [ ] **AC6.1** — Given pin mới của request này, When chạy `node test/validate.mjs --only <tên pin>`, Then pin khoá chữ của AC1.1–AC4.2 và đỏ trước khi sửa tài liệu.
- [ ] **AC6.2** — Given các pin cũ khoá chữ của hai thẻ (`48-ask-execution-mode.pin.mjs`: hàng Cách thực thi/Cách chạy part, "Phiên riêng mỗi part", câu trả lời Subagent hoặc Phiên riêng của `git-worktree` và `workflow-feature`), When request sửa chữ đó, Then mỗi pin bị đổi được thay bằng khẳng định tương đương cho chữ mới trong cùng commit, và không pin nào bị xoá mà không có pin khác khoá cùng hành vi.
- [ ] **AC6.3** — Given `core/.manifest.json` được bump một lần trên nhánh, When chạy `node cli/lib/versions.mjs --lock` sau `npm run build`, Then lock khớp build.
- [ ] **AC6.4** — Given toàn bộ thay đổi, When chạy `npm test` trên nhánh, Then không có ca đỏ mới so với baseline đo trước khi sửa.
- [ ] **AC6.5** — Given `docs/specs/workflows/spec.md`, When kết thúc nhánh, Then R14 và R23 phản ánh ba cách thực thi và hai thẻ, và bảng lịch sử có dòng `cli-part-session` hành động `đổi`.
