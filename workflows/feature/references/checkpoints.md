# Checkpoint và rollback — workflow-feature

Chi tiết mục "Checkpoint" và "Xử lý lỗi & rollback" của `WORKFLOW.md`.

## Các cổng dừng

Một request chỉ dừng chờ người dùng ở ba cổng cố định: G1 duyệt tài liệu (Bước 3), G2 duyệt plan (Bước 4), G3 duyệt diff cả nhánh (Bước 7); thiếu khoá `mergeLocal` thì push + PR là lựa chọn 2 của chính câu hỏi G3, còn `mergeLocal: true` thì câu hỏi push/PR đứng riêng một lần sau merge local. Ngoài ba cổng và câu push chỉ còn Bước 2 (khi còn câu làm rõ, một tin nhắn gom), cổng ⏸ của `frontend-ui-inventory` ở đầu Bước 3 (khi người dùng đã đồng ý ở tin gom), câu Kiểm thử cho phía chưa có giá trị (trước Task 1 hoặc khi có task phát sinh), thẻ Cách thực thi trước Task 1 và câu hỏi cách chạy part trước mỗi nhóm Song song (Bước 5; khoá chỉ đặt lựa chọn đứng đầu) và 6 loại dừng của `plan-execution`.

## Giữa G2 và G3

Giữa G2 và G3 (Bước 5–6) chạy liên tục, không hỏi người dùng ngoài 6 loại dừng của `plan-execution`, câu Kiểm thử của phía chưa có giá trị và thẻ Cách thực thi cùng câu hỏi cách chạy part (khoá chỉ đặt lựa chọn đứng đầu), còn câu hỏi chỉ ở G1, G2, G3, câu hỏi push, câu Kiểm thử, thẻ Cách thực thi, câu hỏi cách chạy part, loại dừng hoặc lỗi chặn (định nghĩa ở mục "Báo cáo" của `task-loop.md` trong skill `plan-execution`). Người dùng vẫn thấy tiến độ tổng thể theo mục "Báo tiến độ" của `task-loop.md`: danh sách task của công cụ đăng đủ mọi task trước Task 1, mỗi task xong có một dòng tiến độ (task n/N, đã chạy, còn lại theo ước lượng) không chờ trả lời. Session chính commit theo task trên nhánh `feature/` qua `core:git-workflow` không dừng; merge, push,
tag chỉ sau lựa chọn của người dùng ở Bước 7 (`mergeLocal: true` đã là chọn merge local; không khoá nào bật push); ngoại lệ: `merge --no-ff` nhánh part vào `feature/<slug>` đã được người dùng đồng ý bằng câu trả lời Subagent hoặc Phiên riêng trước nhóm Song song (Bước 5) là merge local, không chờ Bước 7; agent không tự commit (ngoại lệ: subagent part theo `inline.md`).

## Điều kiện dừng

- **Điều kiện dừng:** acceptance criteria không đo được sau khi hỏi lại; finding `blocker` không sửa được trong
  phạm vi feature; việc thuộc loại dừng của `plan-execution`; người dùng không duyệt diff cả nhánh.

## Rollback

- **Rollback:** các task đã commit trên nhánh `feature/`; người dùng huỷ giữa chừng thì bỏ commit hoặc nhánh bằng thao
  tác git thủ công của họ (workflow không tự `reset --hard`, không xoá nhánh, không amend hay squash khi chưa được xác
  nhận; ngoại lệ: `cleanup: true` xoá nhánh đã merge theo `finish.md`). Chưa duyệt G3 (hoặc chưa chọn ở Bước 7) thì không có merge vào nhánh gốc hay push nào để hoàn tác; merge local (theo khoá `mergeLocal` hoặc lựa chọn tay) gặp conflict hoặc suite đỏ khi đã có `MERGE_HEAD` thì đã được `git merge --abort` nên nhánh gốc không đổi; `MERGE_HEAD` có sẵn trước checkout, git từ chối bắt đầu merge, checkout nhánh gốc thất bại hoặc nhánh feature đã là tổ tiên thì không có commit merge nào để hoàn tác (merge dở có sẵn được giữ nguyên); merge part vào `feature/<slug>` (nếu có) hoàn tác bằng thao tác git thủ công của người dùng.

## Mục tiêu và đầu vào

- **Mục tiêu:** biến một yêu cầu/user story thành một feature hoàn chỉnh, có test theo từng acceptance
  criterion, mỗi task đã qua review và commit, nhánh đã qua review cuối và cập nhật docs/spec liên quan, sẵn sàng
  để người dùng duyệt diff cả nhánh và chọn cách tích hợp.
- **Đầu vào bắt buộc:** mô tả yêu cầu/user story (câu lệnh tự nhiên hoặc file `docs/requests/…`).
- **Đầu vào tuỳ chọn:** contract API có sẵn (`docs/contracts/…`), thiết kế UI có sẵn (Figma/HTML/ảnh),
  ADR liên quan.

## Điều kiện tiên quyết

- Skill/agent đã cài: skill `engineering-spec-writing`, `engineering-plan-writing`; agent `engineering-spec-analyst`, `backend-implementer`, `frontend-implementer`,
  `frontend-data-integrator`, `frontend-test-writer`, `frontend-e2e-test-writer`,
  `backend-reviewer`, `frontend-reviewer`, `engineering-quality-auditor`, skill `core/git-workflow`, `core/plan-execution`,
  `frontend/frontend-manual-check` (khi phạm vi có FE có màn hình).
- Artifact phải có sẵn (đọc ở Bước 2): `project-knowledge/architecture.md` (backend và/hoặc frontend, tuỳ phạm vi);
  `design-system.md` nếu có phần frontend.
- Baseline: build/test hiện tại của project đang XANH trước khi bắt đầu implement — được đo và ghi số mốc ở Bước 1.

## Bảng checkpoint

| Sau bước | Người duyệt xem gì | Chỉ đi tiếp khi |
|---|---|---|
| 2 (làm rõ, không phải cổng) | Một tin nhắn gom mọi câu hỏi làm rõ, kèm tóm tắt hướng/cỡ việc/phạm vi/bảng e2e/quyết định tách task | Người dùng trả lời tin nhắn gom (hoặc không còn câu cần hỏi); bỏ qua phần hỏi thì các quyết định của agent được nêu nổi bật |
| 3 (G1) | Hướng đã chọn (kèm hướng bị loại) + cỡ việc + phạm vi BE/FE/fullstack + bảng ứng viên e2e (nếu có); `requirement.md` (+ `design.md` cỡ dự án) + kết quả builder check; contract OpenAPI (nếu có) hoặc ghi chú "không có API"; ADR (nếu có); câu Kiểm thử theo phía | Người dùng xác nhận hướng, cỡ việc (và bảng e2e, tính là duyệt E2), tài liệu, contract/ADR, hoặc đồng ý không cần |
| 4 (G2) | `plan.md` gốc (nếu có) và `parts/*/plan.md` + output `check-request.mjs` (+ `check-partition.mjs` khi có part) + bảng task kèm `**Ước lượng:**` từng task và tổng ước lượng tới G3 (cỡ dự án; cỡ "thay đổi nhỏ" bỏ qua bước này); câu Kiểm thử theo phía | Người dùng duyệt plan; `check-request.mjs` không còn cảnh báo ngoài W9 và W11 của `thêm`; `check-partition.mjs` không còn cảnh báo (hoặc nhóm bị báo chạy tuần tự) |
| 7 (G3) | Diff cả nhánh (code + test + docs) + `rulings` + finding `major` còn lại trong `remaining_risks` + kết quả full suite | Người dùng duyệt diff cả nhánh, chấp nhận các `Ruling:`/`major` còn lại; có `mergeLocal: true` thì đó là đồng ý merge local, không thì chọn một trong 3 lựa chọn |

## Definition of Done đầy đủ

- [ ] Baseline build/test đã đo, số mốc đã ghi — evidence: Bước 1
- [ ] Hướng, cỡ việc và phạm vi có xác nhận người dùng (hoặc quyết định của agent nêu rõ khi bỏ qua phần hỏi) — evidence: Bước 2
- [ ] Acceptance criteria đo được, builder check xong, người dùng duyệt tài liệu; contract OpenAPI hợp lệ hoặc ghi rõ
  không có API / không có contract vì cỡ thay đổi nhỏ — evidence: Bước 3
- [ ] `plan.md` gốc (nếu có) và `parts/*/plan.md` (nếu có part) qua `check-request.mjs` (chỉ còn W9 hoặc W11 của `thêm`) và `check-partition.mjs`, và được duyệt, hoặc ghi rõ bỏ qua vì cỡ "thay đổi nhỏ" — evidence: Bước 4
- [ ] Mọi task `complete` trong ledger (có part thì mọi part `merged <hash>` hoặc `bỏ`), mỗi task có commit và đã qua task review (task cỡ Nhỏ chỉ chịu review cuối, theo mục "Cỡ task và review từng task" của `plan-execution`); build xanh cho phần backend/frontend có
  đụng — evidence: Bước 5
- [ ] Mỗi acceptance criterion có ≥1 test (trừ `không viết test`: miễn, kèm `remaining_risks`) và toàn bộ test pass (e2e `not_run` vì thiếu môi trường BE/DB test là
  hợp lệ, ghi vào `remaining_risks`) — evidence: Bước 5
- [ ] Review cuối toàn nhánh: 0 `blocker` trong phạm vi; có contract: 0 drift contract↔code; có API: 0 `blocker` về
  authorization/input validation — evidence: Bước 6
- [ ] Docs và spec sống bị ảnh hưởng đã cập nhật hoặc ghi "không ảnh hưởng", `check-request.mjs` và full suite xanh;
  người dùng đã duyệt diff cả nhánh (G3) và chọn một trong 3 lựa chọn (hoặc `mergeLocal: true`) — evidence: Bước 7
- [ ] Phạm vi `frontend`/`fullstack` có màn hình: có `ui-check.md` (khi `not_run`: `Trạng thái: not_run — <lý do>` và `not_run` kèm `reason` trong `remaining_risks`), hoặc dòng bỏ qua kiểm giao diện kèm lý do — evidence: Bước 5
- [ ] Mọi gate có evidence `passed` (trừ e2e `not_run` có lý do trong `remaining_risks`)
- [ ] 0 finding `blocker` trong phạm vi (ngoài AC đã có `Ruling:` thì trình ở Bước 7)
