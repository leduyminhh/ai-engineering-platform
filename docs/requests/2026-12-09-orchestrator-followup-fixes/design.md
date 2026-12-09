# Thiết kế: sửa các điểm mở sau follow-up chế độ điều phối part

- Ngày: 2026-12-09
- Trạng thái: approved — phiên gốc giao việc ngày 2026-12-09 theo hai quyết định của người dùng (ADR thay ADR-0006; P6 báo cả cặp khác `Repo`); chờ G3
- Requirement: không có

## Vấn đề và lý do

Review cuối và tự rà soát của request [`2026-12-08-orchestrator-mode-followup`](../2026-12-08-orchestrator-mode-followup/design.md) để lại sáu điểm mở (mục "Minor đã phân loại" và "Ruling trong lúc chạy"). Người dùng đã quyết hai điểm: ADR-0006 được thay bằng ADR mới, và P6 báo cả cặp part khác `Repo`. Request này làm các điểm đó, cỡ nhỏ, không chia part.

1. ADR-0006 mục Quyết định còn ghi "đưa đúng một thẻ một lần bấm" khi `start_session` bị từ chối, mâu thuẫn mục Bối cảnh đã sửa (câu trả lời `AskUserQuestion` không phải lượt người dùng gõ nên bị từ chối). Cách xử lý đúng đã nằm ở `task-loop.md` bước 3: ghi `Blocked:` vào ledger `root/`, báo một lần.
2. P6 bỏ cặp part khác `Repo`, trong khi kịch bản gốc (chờ artifact xuyên repo) chính là cặp đó.
3. `dispatch.mjs consume` đọc nhánh `worktree-<slug>-p<nn>` bất cứ khi nào nhánh tồn tại; nhánh sót (đã merge hoặc từ lần chạy trước) làm `consume` bỏ qua commit mới trên `HEAD`.
4. `orchestrator.md` bước 7 ghi hash `merged` là HEAD của `feature/<slug>` sau merge; đúng với part chạy song song, sai với part tuần tự (không có merge commit).
5. Request `2026-12-08-orchestrator-mode` đã merge nhưng dòng Trạng thái còn `approved` và plan còn nằm trong cây (W16).

Ngoài phạm vi: trial thật AC1.1 và AC1.2 của follow-up (cần harness và hai repo thật) vẫn chưa chạy.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given ADR-0006 đang `Accepted`, When đọc `docs/decisions/`, Then có ADR-0008 trạng thái `Proposed` theo MADR nêu: khi `start_session` bị từ chối, root ghi `Blocked:` (lý do: chờ lượt người dùng) vào ledger `root/` và báo người dùng một lần, không có thẻ một lần bấm; kèm ít nhất hai phương án đã loại; ADR-0006 chỉ thêm một dòng trỏ tới ADR-0008 và giữ nguyên trạng thái `Accepted`.
- [ ] **AC2.1** — Given hai part khác `Repo`, part B có task `Consumes` tên mà part A `Produces`, B không `Phụ thuộc` A và task không có `**Chờ:** A`, When chạy `check-partition.mjs`, Then báo đúng một P6; thêm `Phụ thuộc` hoặc `**Chờ:**` thì không báo.
- [ ] **AC2.2** — Given hai part cùng nhóm `Song song` và cùng `Repo`, When có Consumes↔Produces, Then chỉ P4 báo, không P6; cùng nhóm nhưng khác `Repo` (P4 im vì khác `Repo`) thì P6 báo.
- [ ] **AC3.1** — Given nhánh `worktree-<slug>-p<nn>` còn sót đã merge vào `HEAD` và worker part commit mới trên `HEAD`, When `dispatch.mjs consume`, Then `hash` là `HEAD` và `next` là `merge`.
- [ ] **AC3.2** — Given nhánh part không xuất phát từ `--base`, When `consume`, Then đọc `HEAD`.
- [ ] **AC3.3** — Given nhánh part hợp lệ (xuất phát từ `--base`, chưa merge vào `HEAD`), When `consume`, Then vẫn đọc nhánh đó như trước; nhánh bằng `--base` mà worktree của nó có file chưa commit vẫn đọc nhánh đó; nhánh bằng `--base` và không còn worktree thì đọc `HEAD`.
- [ ] **AC4.1** — Given `orchestrator.md` bước 7, When đọc, Then nói hash `merged` của part chạy song song là HEAD `feature/<slug>` sau merge và của part tuần tự (runner `sequential`, không có merge commit) là HEAD sau commit task cuối, khớp `task-loop.md` bước 8 và 9.
- [ ] **AC5.1** — Given request `2026-12-08-orchestrator-mode` đã merge, When chạy `check-request.mjs` trên thư mục đó, Then dòng Trạng thái là `merged 58d702ff`, `plan.md` và `parts/*/plan.md` không còn, và không có W15/W16.
- [ ] **AC6.1** — Given các thay đổi trên, When chạy `node test/validate.mjs --only 24-check-partition`, `--only orchestrator`, `--only 33-request-parts`, `--only references`, `--only versions`, Then 0 fail; `npm test` đầy đủ chạy một lần ở cuối trên clone sạch.

## Thiết kế

- **P6 (AC2).** Bỏ điều kiện `p.repo !== c.repo` ở vòng P6 của `check-partition.mjs`. Giữ nguyên các điều kiện còn lại: Phụ thuộc bắc cầu, `**Chờ:**`, interface của chính part, part `bỏ`. Cặp cùng nhóm `Song song` chỉ được miễn khi P4 thật sự báo cặp đó, tức cùng nhóm **và** cùng `Repo` (P4 tính theo `Repo`); cặp cùng nhóm khác `Repo` P4 im nên P6 phải báo, nếu không còn một khe hở. Chữ trong yêu cầu giao việc chỉ nói "cặp cùng nhóm"; chọn cách hẹp hơn vì lý do ghi ở đây, nêu ở G3.
- **`consume` (AC3).** Dùng nhánh part khi nhánh tồn tại và `--base` là tổ tiên của đầu nhánh, và: đầu nhánh khác `--base` thì đầu nhánh chưa là tổ tiên của `HEAD` (chưa merge); đầu nhánh bằng `--base` thì nhánh đang được một worktree giữ (để đọc file chưa commit). Còn lại dùng `HEAD`. Đầu nhánh bằng `--base` mà không còn worktree là nhánh sót hoặc part chưa làm gì: `HEAD` cho cùng kết quả khi `HEAD` bằng `--base`, và đúng khi worker đã commit thẳng lên `HEAD`.
- **`orchestrator.md` (AC4).** Sửa câu ở bước 7 theo `task-loop.md` bước 9; giữ nguyên các chữ pin hiện có.
- **ADR-0008 (AC1).** Thay Quyết định của ADR-0006: root vẫn mở mọi part `open_now` trong lượt người dùng gõ; bị từ chối thì ghi `Blocked:` và báo một lần. Phương án đã loại: giữ thẻ một lần bấm (thẻ do agent dựng cũng không phải lượt người dùng gõ, và app không có công cụ đưa thẻ bấm-để-chạy); chờ cho tới khi lượt tiếp theo tự mở (người dùng không biết phải nhắn); đẩy toàn bộ sang `subagent` (mất review từng task, đã bị loại ở ADR-0006).
- **Đóng request cũ (AC5).** Hash `58d702ff` là merge `integrate-final` vào `master`; cha thứ hai `3ef6f133` là commit docs cuối của request đó.

## Ảnh hưởng spec

- workflows: sửa R38 (P6 báo cả cặp khác `Repo`; bỏ chữ "cùng `Repo`"). Chốt khi duyệt design.

## Ngoài phạm vi và anti-goal

- Trial thật AC1.1 và AC1.2 của follow-up trước (cần harness và hai repo thật).
- Các minor còn lại của follow-up F2–F5 (tách `Phụ thuộc`, kiểm đầu vào của `dispatch`, `aip status` nhiều repo, `statusStaleMinutes`, va chạm tên `partBranch`).
- Không đổi Status của ADR-0006 thành `Superseded` khi ADR-0008 chưa `Accepted`; không push, không merge vào `master`.

## Ràng buộc

- Tiếng Việt có dấu; header commit tiếng Anh; không `Co-Authored-By`.
- Test đỏ commit riêng trước khi sửa code. Nội dung chiếu đổi thì bump `core/.manifest.json` (và `plugins/engineering` nếu `plan-structure.md` đổi), rồi build và `versions.mjs --lock`.

## Kiểm thử

- AC2: `test/content/24-check-partition.pin.mjs` (ca khác `Repo` đổi sang kỳ vọng P6; thêm ca cùng nhóm khác `Repo`) và `test/content/orchestrator-multirepo.pin.mjs`.
- AC3: `test/content/orchestrator-multirepo-dispatch.pin.mjs` (nhánh sót đã merge, nhánh không xuất phát từ `--base`, nhánh hợp lệ, nhánh bằng `--base` không còn worktree).
- AC4: một pin chữ trong `test/content/orchestrator-*.pin.mjs`.

## Để builder quyết

- Cách lấy "nhánh đang được một worktree giữ" (dùng lại logic `worktree list --porcelain` đã có trong `uncommittedFiles`).

## Rủi ro và câu hỏi mở

- Chọn cách hẹp cho miễn trừ cùng nhóm (xem Thiết kế) lệch chữ giao việc; người dùng xem ở G3, đảo lại bằng một dòng nếu muốn đúng chữ.
- ADR-0008 là `Proposed`; người dùng chốt `Accepted`, khi đó đổi Status ADR-0006 thành `Superseded by ADR-0008`.
