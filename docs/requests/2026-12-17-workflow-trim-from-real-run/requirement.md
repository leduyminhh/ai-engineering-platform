# Requirement: Cắt phần dư của workflow feature dựa trên một run thật

## Yêu cầu gốc

Nội dung `plan-execution` (vòng task, prompt task review), `engineering-plan-writing` và ADR-0005 PHẢI cho một feature cùng cỡ với một run thật ở project khác chạy ngắn hơn đo được, mà không bỏ review đã bắt lỗi thật và không hạ sàn an toàn. Nguồn: `brief.md` đã duyệt cùng thư mục (route `workflow-feature`), cộng lời người dùng 2026-12-17 "làm luôn đề xuất 1 và 4". Các số trong yêu cầu này (3 file, 80 dòng, 150 dòng, 70 dòng, 4.000 ký tự) lấy từ brief; riêng 80 và 150 chỉ dựa trên một mẫu 12 task [Unverified].

## Bối cảnh

Một feature chạy `workflow-feature` ở project khác của người dùng có plan 12 task và tốn khoảng 113 phút cả phiên điều phối: khoảng 36 phút trước thực thi và khoảng 77 phút thực thi (part cuối còn dở lúc đo). Số đo lấy từ ledger, artifact, git và transcript của run đó; token quy đổi theo trọng số cache là [Inference].

- Phiên điều phối chiếm 59% token (235 lượt, khoảng 290k context mỗi lượt), review từng task 25%, implementer 16%.
- 10 trong 12 task qua review riêng. Bốn task review không có finding trong phạm vi có diff 16–68 dòng; ba task review bắt lỗi thật có diff 161–435 dòng.
- Artifact quy trình 238.189 ký tự, gấp khoảng 3,3 lần diff sản phẩm.

Hiện trạng luật: ADR-0005 xếp `BE`, `DB`, `CT`, `FE-INT`, `E2E` và mọi task TDD hiệu lực `có` vào cỡ Lớn, review từng task (`task-loop.md`, mục "Cỡ task và review từng task"). Mục "Gom task nhỏ" chỉ gom task "cùng khuôn" và chưa được dùng trong run đo. Prompt `prompts/task-review.md` chưa giới hạn độ dài đầu ra của reviewer. `engineering-plan-writing` chỉ có trần 30 phút và 5 file production cho một task, chưa có nguyên tắc gộp task nhỏ liền kề.

Đề xuất 1 đi ngược ADR-0005 (đã cập nhật 2026-12-15 thêm `DOCS`); người dùng đã duyệt miệng ngày 2026-12-17.

## Mục tiêu và tiêu chí thành công

Mục tiêu chính: giảm thời gian chờ của một feature qua `workflow-feature`; token là chỉ số phụ.

Tiêu chí thành công của request (kiểm được trong repo): các AC bên dưới đạt, `npm test` không thêm ca đỏ so với `master`.

Tiêu chí thành công của hiệu quả (đo sau merge, không chặn đóng request; xem `design.md`, mục "Theo dõi sau merge"): một run mới có cùng cỡ giảm ít nhất 20% lượt điều phối mỗi task so với mốc 235 lượt cho 12 task [giả định: ngưỡng 20% chưa được người dùng xác nhận].

## Phạm vi và ngoài phạm vi

Trong phạm vi:

1. Cỡ task Nhỏ theo diff cho task `BE` và `FE-INT` có TDD hiệu lực `không` (đề xuất 1).
2. Mở rộng "Gom task nhỏ" cho cụm task liên tiếp cùng part, cùng `Kind`, cùng tầng, TDD hiệu lực `không` và không thuộc sàn (không đường dẫn nhạy cảm), tổng dòng đổi ≤ 150 (đề xuất 2).
3. Giới hạn đầu ra của reviewer task review khi không có finding trong phạm vi (đề xuất 4).
4. Nguyên tắc cỡ task tối thiểu cho plan ở `engineering-plan-writing` (hướng B).
5. Mục `## Cập nhật 2026-12-17` trong ADR-0005.
6. Test pin, bump version và lock.

Ngoài phạm vi: bàn giao phiên sau G2 (đề xuất 3) và gộp script sổ sách (đề xuất 5), vì phiên Giảm token aip giữ; bỏ hay gộp G1/G2/G3; hạ sàn an toàn; bỏ review cuối toàn nhánh; đo lại trên run mới (việc theo dõi sau); đổi `result-check.mjs`, `ledger.mjs`, `task-brief.mjs`, `review-package.mjs`, `check-request.mjs`.

## Actor

- Session chính chạy `plan-execution` (xếp cỡ task, đối chiếu sau commit, gọi reviewer, đọc kết quả `result-check.mjs`).
- Reviewer chế độ `task-review` (`backend-reviewer`, `frontend-reviewer`, `general-purpose`).
- Người viết plan (`engineering-plan-writing`).
- Người dùng: duyệt G1, G2, G3 như cũ.

## Functional requirements

- **R1** — Task `BE` hoặc `FE-INT` có TDD hiệu lực `không`, đủ ít file và không chạm đường dẫn nhạy cảm là cỡ Nhỏ: bỏ task review, chỉ chịu review cuối. Xếp theo hai nấc: trước khi làm theo `Kind`, TDD, số file production và đường dẫn nhạy cảm; sau commit kiểm thêm dòng đổi, vượt ngưỡng thì nâng Lớn.
- **R2** — Các task liên tiếp cùng part, cùng `Kind`, cùng tầng, TDD hiệu lực `không`, không thuộc sàn, tổng dòng đổi không quá 150 được gom, một review ở task cuối cụm. Task TDD `có` hoặc chạm đường dẫn nhạy cảm không vào cụm, vẫn review từng task.
- **R3** — Task review không có finding trong phạm vi trả dạng ngắn, tối đa 4.000 ký tự, không chạy lại `git diff` hay `git show`; dạng ngắn vẫn đạt `result-check.mjs`.
- **R4** — Plan có ít task hơn từ gốc nhờ nguyên tắc gộp task `BE`/`FE-INT` liền kề, cùng tầng, nhỏ.
- **R5** — Quyết định người dùng 2026-12-17 được ghi vào ADR-0005 mà giữ `Accepted`.
- **R6** — Nội dung mới có test pin, version và lock khớp build.
- **R7** — Thứ tự làm việc tôn trọng nhánh `claude/token-diet-dfaa95` của phiên khác.

## Ràng buộc

- Không thêm trường vào plan và không thêm cảnh báo mới vào `check-request.mjs` (anti-goal ghi ở ADR-0005).
- Không đổi sàn an toàn: task đụng đường dẫn nhạy cảm hoặc có TDD hiệu lực `có` luôn review từng task (không vào cụm gom); review cuối toàn nhánh luôn chạy.
- Không đổi `result-check.mjs`, contract đầu ra, dòng ledger.
- Không đưa tên project, mã nội bộ hay đường dẫn máy của người dùng vào file; gọi là "một run thật ở project khác".
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF; ngôn ngữ đo được.

## Tiêu chí chấp nhận

`<BASE>` trong các AC dùng `git diff <BASE>..HEAD` là hash ở dòng `Task 1: start (base …)` của ledger lúc bắt đầu thực thi, sau khi người dùng báo nhánh `claude/token-diet-dfaa95` đã merge vào `master`.

- [ ] **AC1.1** — Given `core/skills/plan-execution/references/task-loop.md` (hoặc file chứa mục đó sau khi nhánh Giảm token merge) sau sửa, When đọc mục "Cỡ task và review từng task", Then có một dòng `- **Nhỏ theo diff**` nêu nấc xếp cỡ trước khi làm, đọc được từ plan: `Kind` là `BE` hoặc `FE-INT`; TDD hiệu lực `không` (kể cả header `**Kiểm thử:** không viết test`); không quá 3 file production (không đếm dòng `Test:`); `**Files:**` không có đường dẫn nhạy cảm và task không đổi contract API hay schema; dòng đổi không thuộc nấc này (chỉ kiểm sau commit, AC1.3–AC1.5); dòng `- **Nhỏ**` hiện có (`FE-UI`, `TOOLING`, `DOCS`, không quá 5 file) giữ nguyên điều kiện.
- [ ] **AC1.2** — Given task `DB`, `CT` hoặc `E2E`, hoặc task có TDD hiệu lực `có`, hoặc task `BE`/`FE-INT` có 4 file production, When xếp cỡ theo mục đó, Then là cỡ Lớn: dòng `- **Lớn**` vẫn liệt kê `BE`, `DB`, `CT`, `FE-INT`, `E2E` (hai kind đầu kèm điều kiện "ngoài Nhỏ theo diff"), TDD `có` và đường dẫn nhạy cảm, và không có `DOCS`.
- [ ] **AC1.3** — Given task đã xếp Nhỏ theo diff ở nấc trước khi làm, đã commit, và `git diff --numstat <BASE>..HEAD` cho các file production cộng 45 dòng thêm và 35 dòng xoá, When session đối chiếu sau commit, Then tổng là 80 (`calc: 45 + 35 = 80`), không vượt ngưỡng 80, task giữ cỡ Nhỏ và ledger ghi `Task <n>: complete (commits <a>..<b>, review cuối — cỡ nhỏ)`.
- [ ] **AC1.4** — Given cùng tình huống AC1.3 nhưng cộng 46 dòng thêm và 35 dòng xoá, When session đối chiếu sau commit (nấc sau commit), Then tổng là 81 (`calc: 46 + 35 = 81`), vượt ngưỡng 80, task nâng lên Lớn, session giao task review thường ngay cho task đó và không ghi dòng `review cuối — cỡ nhỏ` cho task này.
- [ ] **AC1.5** — Given task đã xếp Nhỏ theo diff ở nấc trước khi làm mà `git diff --numstat <BASE>..HEAD` có file ngoài `**Files:**`, hoặc file chạm đường dẫn nhạy cảm, hoặc file nhị phân (numstat in `-` thay cho số dòng), When đối chiếu sau commit, Then task nâng lên Lớn và giao task review thường ngay, như AC1.4.
- [ ] **AC1.6** — Given khoá `Review từng task` của `project-knowledge/quality-bar.md` là `mọi task` hoặc `chỉ cuối`, When xếp cỡ, Then `mọi task` không có cỡ Nhỏ (kể cả Nhỏ theo diff) và không gom cụm, mỗi task review riêng; `chỉ cuối` giữ nghĩa cũ: không xét điều kiện cỡ Nhỏ, không áp ngưỡng 80 dòng, đối chiếu sau commit chỉ kiểm file ngoài `**Files:**` và đường dẫn nhạy cảm.
- [ ] **AC1.7** — Given `core/skills/plan-execution/SKILL.md` và `workflows/feature/references/task-loop.md` sau sửa, When đọc chỗ nói cỡ Nhỏ và review từng task, Then cả hai nêu nhóm `BE`/`FE-INT` TDD hiệu lực `không` theo diff (3 file, 80 dòng) và không còn câu nói `BE`/`FE-INT` luôn review không điều kiện; hàng "Task nhỏ, bỏ review cho nhanh" của `SKILL.md` vẫn trỏ mục "Cỡ task và review từng task" và không chứa `DOCS`.
- [ ] **AC1.8** — Given `core/skills/plan-execution/references/task-size.md` sau sửa, When đọc bảng điều kiện và mục "Đối chiếu diff sau commit", Then bảng có hàng cho nhóm `BE`/`FE-INT` (3 file production) và mục đối chiếu có bước chạy `git diff --numstat <BASE>..HEAD`, nêu file production là file không thuộc dòng `Test:` của `**Files:**`, BASE lấy từ dòng `Task <n>: start` của ledger, và cách đọc file nhị phân.
- [ ] **AC2.1** — Given ba task `BE` liên tiếp cùng part, cùng tầng, TDD hiệu lực `không`, không chạm đường dẫn nhạy cảm, mỗi task có 4 file production (nên cỡ Lớn) và tổng dòng đổi dự kiến 30 + 50 + 40 (`calc: 30 + 50 + 40 = 120`) không quá 150, When session chạy vòng task, Then chạy một lần task review cho khoảng từ BASE của task đầu cụm tới head của task cuối cụm (không có task review ở hai task đầu), và ledger vẫn có một dòng `Task <n>: complete` cho từng task; mục "Gom task nhỏ" nêu điều kiện cụm gồm cùng part, cùng `Kind`, cùng tầng, TDD hiệu lực `không`, không thuộc sàn, tổng không quá 150 dòng.
- [ ] **AC2.2** — Given cụm có tổng dòng đo thực tế sau commit của task vừa xong là 60 + 50 + 45 (`calc: 60 + 50 + 45 = 155`), vượt 150, When session đo sau commit, Then cụm đóng tại task đó, session review ngay đơn vị đã có và không thêm task kế vào cụm.
- [ ] **AC2.3** — Given task có TDD hiệu lực `có` hoặc chạm đường dẫn nhạy cảm (điều kiện (4) của cỡ Nhỏ), When session xét gom, Then task không vào cụm và review từng task như ADR-0005, ở mọi giá trị khoá `Review từng task`; `task-loop.md` không còn câu nói cụm có task thuộc sàn được review như đơn vị Lớn.
- [ ] **AC2.4** — Given task kế tiếp thuộc part khác, hoặc `Kind` khác, hoặc tầng khác với cụm đang mở, hoặc không xác định được tầng, When session xét gom, Then task kế bắt đầu cụm mới và không vào cụm đang mở; "tầng" là lớp kiến trúc (domain, application, adapter; phía FE: hook, store, container).
- [ ] **AC2.5** — Given cụm gồm toàn task cỡ Nhỏ, When session chạy, Then không có task review cụm và mỗi task ghi `review cuối — cỡ nhỏ`.
- [ ] **AC3.1** — Given `core/skills/plan-execution/references/prompts/task-review.md` sau sửa, When đọc, Then nêu: khi `spec_verdict` là `compliant` và không có finding trong phạm vi (nghĩa của "trong phạm vi" theo mục "Nhận review" của `task-loop.md`), reviewer trả dạng ngắn gồm `status`, `summary`, `spec_verdict`, `findings` (`[]` hoặc chỉ finding ngoài AC theo định dạng thường) và `assumption_review[]` khi báo cáo implementer có giả định; tổng không quá 4.000 ký tự; không trả `ac_walkthrough` và `commands_run`.
- [ ] **AC3.2** — Given reviewer có ít nhất một finding trong phạm vi hoặc `spec_verdict` khác `compliant`, When trả kết quả, Then prompt đòi dạng đầy đủ như hiện hành (mọi finding có `location` và `evidence`) và không áp trần 4.000 ký tự; finding ngoài AC không kéo `spec_verdict` khỏi `compliant` và session chính vẫn xác nhận lại nhãn phạm vi theo mục "Nhận review".
- [ ] **AC3.3** — Given review package đã có diff, When reviewer làm task review, Then prompt cấm chạy lại `git diff` và `git show` (nêu tên cả hai lệnh) và chỉ cho chạy test hẹp khi nghi một điểm cụ thể kèm tên test hoặc lệnh.
- [ ] **AC3.4** — Given khối mẫu dạng ngắn nằm trong `task-review.md`, When chạy `node core/skills/plan-execution/scripts/result-check.mjs <mẫu> --role task-review --implementer-report <báo cáo implementer>`, Then exit 0 và `violations` rỗng khi báo cáo implementer có `assumptions: []` và mẫu không có `assumption_review`; exit 0 khi báo cáo có 2 giả định và mẫu có 2 mục `assumption_review`; luật `assumption-review-count` vẫn báo khi số mục lệch.
- [ ] **AC3.5** — Given `core/skills/plan-execution/scripts/result-check.mjs`, `core/principles/workflow-output-contract.md`, `plugins/backend/agents/backend-reviewer.md`, `plugins/frontend/agents/frontend-reviewer.md`, When chạy `git diff --stat <BASE>..HEAD` với bốn đường dẫn đó, Then không có dòng nào (request này không đổi chúng).
- [ ] **AC4.1** — Given `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` sau sửa, When đọc mục "Độ mịn task", Then có nguyên tắc: task `BE`/`FE-INT` liền kề, cùng tầng, ước lượng tổng dưới khoảng 70 dòng đổi thì viết thành một task, trần 30 phút và 5 file production vẫn áp; `SKILL.md` của skill đó nêu nguyên tắc ở bước chia task hoặc trỏ tới mục đó.
- [ ] **AC4.2** — Given `core/skills/artifact-templates/references/plan.template.md`, `core/skills/artifact-templates/scripts/check-request.mjs` và `references/self-review.md` của `engineering-plan-writing`, When chạy `git diff --stat <BASE>..HEAD` với ba đường dẫn đó, Then không có dòng nào: plan không có trường mới, danh sách cảnh báo W1–W31 giữ nguyên, tự soát vẫn 6 mục.
- [ ] **AC5.1** — Given `docs/decisions/0005-small-task-skips-per-task-review.md` sau sửa, When đọc, Then có mục `## Cập nhật 2026-12-17` đứng sau mục `## Cập nhật 2026-12-15`, dòng `- Trạng thái:` đầu file vẫn là `Accepted`, mục "Kết quả quyết định" và mục `## Cập nhật 2026-12-15` không đổi; mục mới ghi quyết định người dùng 2026-12-17 nới cỡ Nhỏ theo diff cho `BE` và `FE-INT` TDD hiệu lực `không` (không quá 3 file production, tổng dòng thêm cộng xoá không quá 80, không đường dẫn nhạy cảm) và nêu `DB`, `CT`, `E2E`, task TDD `có` vẫn cỡ Lớn.
- [ ] **AC5.2** — Given mục `## Cập nhật 2026-12-17`, When đọc, Then nêu ngưỡng 80 và 150 chỉ dựa trên mẫu 12 task của "một run thật ở project khác" kèm nhãn `[Unverified]`, và có hệ quả "lỗi ở task BE nhỏ chỉ bị bắt ở review cuối" kèm cách giảm (đối chiếu sau commit).
- [ ] **AC6.1** — Given test pin mới `test/content/<nn>-workflow-trim.pin.mjs` (`<nn>` là số kế tiếp còn trống sau khi nhánh Giảm token merge), When chạy `node test/validate.mjs --only workflow-trim`, Then exit 0 và mỗi ca nêu ID AC trong tên, phủ AC1.1–AC1.8 (AC1.6 có hai ca pin, một cho `mọi task` và một cho `chỉ cuối`), AC2.1–AC2.5, AC3.1–AC3.4, AC4.1, AC5.1, AC5.2.
- [ ] **AC6.2** — Given pin hiện có `48-enrich-core`, `63-tdd-gate`, `66-token-budget` và contract `81-references`, When chạy `node test/validate.mjs --only enrich-core`, `--only tdd-gate`, `--only token-budget`, `--only references`, Then cả bốn xanh; pin nào phải sửa vì khẳng định cũ đổi nghĩa thì chỉ sửa đúng khẳng định đó và commit body nêu tên pin.
- [ ] **AC6.3** — Given nội dung `core`, `engineering` và `workflows` đổi, When chạy `npm run build`, `node cli/lib/versions.mjs --lock`, `node test/validate.mjs --build --only versions`, Then exit 0; `core`, `engineering` và `workflows` mỗi manifest tăng đúng một mức minor so với `master` lúc làm; `description` của skill không đổi và `test/routing/rank1.lock.json` không đổi; commit bump version và lock là commit cuối trong các commit đổi `core/`, `plugins/`, `workflows/` của request.
- [ ] **AC6.4** — Given nhánh đã xong và pin mới đã tồn tại (kiểm ở cuối nhánh; cảnh báo W9 giữa chừng khi lập plan là bình thường và không tính vào AC này), When chạy `npm test` và `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-17-workflow-trim-from-real-run/`, Then `npm test` không có ca đỏ mới so với `master` (ca đỏ biết trước được nêu tên) và `check-request.mjs` không in cảnh báo.
- [ ] **AC6.5** — Given mọi file request này thêm hoặc sửa, When tìm đường dẫn tuyệt đối ổ đĩa bằng `git diff <BASE>..HEAD | grep -E "^\+.*[A-Za-z]:[\\/]"`, Then không có dòng nào; file dùng cụm "một run thật ở project khác" thay cho tên project.
- [ ] **AC7.1** — Given nhánh `claude/token-diet-dfaa95` của phiên khác tách `task-loop.md`, When xem `git log --oneline -- core/skills/plan-execution/references/task-loop.md`, Then merge của nhánh đó nằm trước commit đầu tiên của request này sửa file trong `core/skills/plan-execution/references/` hoặc `core/skills/plan-execution/SKILL.md`, và brief của task sửa các file đó ghi vị trí đoạn đã đọc lại sau merge.

## Điểm chạm data và contract

Không có API, schema hay `docs/contracts/`. Chạm: contract đầu ra `core/principles/workflow-output-contract.md` (chỉ đọc, không đổi; AC3.4, AC3.5), spec sống `docs/specs/workflows/spec.md` (cập nhật ở bước gộp theo `design.md`, mục "Ảnh hưởng spec").

## Rủi ro, giả định và câu hỏi mở

- [Unverified] Ngưỡng 80 và 150 dòng khái quát hoá ra các run khác: chỉ có một mẫu 12 task.
- Lỗi logic ở task `BE`/`FE-INT` cỡ Nhỏ chỉ bị bắt ở review cuối; giảm bằng ngưỡng 3 file, 80 dòng và đối chiếu sau commit (AC1.3–AC1.5). Cụm gom (R2) chỉ gồm task TDD `không` không thuộc sàn nên sàn an toàn không bị hạ.
- [giả định] Ngưỡng đạt giảm ít nhất 20% lượt điều phối mỗi task chưa được xác nhận; cách đo thời gian chờ thật còn mở.
- Xem thêm `design.md`, mục "Rủi ro và câu hỏi mở".

## Quyết định liên quan (ADR)

- [ADR-0005](../../decisions/0005-small-task-skips-per-task-review.md): cập nhật bằng mục `## Cập nhật 2026-12-17` (R5); không tạo ADR mới.
- [ADR-0003](../../decisions/0003-long-session-context.md): ngưỡng xoay phiên, thuộc phiên Giảm token aip, chỉ tham chiếu.
