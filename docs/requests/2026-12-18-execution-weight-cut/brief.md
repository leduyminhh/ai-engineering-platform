# Brief: Cắt phần nặng của quy trình thực thi (plan-execution, workflow-feature, workflow-bugfix)
- Ngày: 2026-12-18
- Trạng thái: approved

## Vấn đề và loại việc
Người dùng brainstorm, viết spec và plan ở Desktop với model mạnh, rồi thực thi ở Claude CLI với model rẻ. Phần thực thi của aip vẫn chậm và tốn token so với giá trị nó mang lại. Việc này sửa nội dung skill, workflow và một script của chính aip (`core/skills/plan-execution`, `workflows/feature`, `workflows/bugfix`, `plugins/backend`, `cli/lib/versions.mjs`), không sửa project của người dùng.

Hai bằng chứng:
- **Run Java ở project khác (task 10.10→10.16, người dùng dán):** 7 task mất 3h41. Review subagent khoảng 60 phút (6 task × 5–13 phút). Task 10.15 khoảng 64 phút (implementer 2 vòng 26' + 38', review 9'), task 10.16 hơn 56 phút. Full suite 3–5 phút chạy ở mọi task và lặp lại (10.10 hai lần, 10.12 ba lần, 10.16 hai lần), tức ít nhất 10 lần, khoảng 30–50 phút [Inference: nhân số lần với 3–5 phút].
- **Request `2026-12-18-execute-in-cli` ở repo này:** chỉ sửa một đoạn `ask-user.md` và một pin test, nhưng gọi khoảng 15 subagent (spec-analyst, builder check, task review, re-review, review cuối opus, quality auditor, re-review sau review cuối, sweep, grader). Bugfix một câu tiếp theo (`2026-12-18-fix-cwd-single-quote`) gọi thêm review, sweep, review, grader. Core bump 1.53.0→1.53.5 trong một ngày mà chưa phát hành bản nào. Mỗi full suite khoảng 10 phút. Mặt tốt cần giữ: sweep bắt 3 lỗi thật mà review trước bỏ sót (i1–i3 trong `evol.jsonl` của bugfix), review cuối bắt Q6 và lỗ test ngữ cảnh.

## Vì sao bây giờ và thành công trông thế nào
Người dùng vừa có đường thực thi ở CLI với model rẻ (core 1.53.2–1.53.5); phần thực thi giờ là chỗ chờ lâu nhất. Ba đợt giảm trước (`token-diet`, `workflow-trim-from-real-run`, `parallel-reads-small-tasks`) cắt chữ nạp sẵn, cỡ task và output reviewer, nhưng chưa đụng full suite, version bump và số lượt review của thay đổi nhỏ.

Thành công đo bằng ba chỉ số so với hai mốc có sẵn (người dùng chọn):

| Chỉ số | Mốc execute-in-cli (feature + bugfix) | Mốc run Java 10.10→10.16 | Mục tiêu [giả định] |
|---|---|---|---|
| Số subagent | khoảng 15 + 4 | 7 implementer (+ vòng sửa) + 6 review | thay đổi nhỏ: ≤ 6 cho feature, ≤ 2 cho bugfix |
| Số lần full suite | chưa đếm, design đếm từ transcript | ≥ 10 | 0 ở từng task; một lần cho mỗi nhánh, cộng lần chạy lại khi có commit sửa code |
| Thời gian | chưa đo, design đo từ `events.jsonl`/transcript | 3h41 | giảm theo số lần full suite và lượt review bỏ được |
| Số lần bump version | 5 (1.53.0→1.53.5) | không áp dụng | 1 mỗi nhánh |

Đo lại ở run kế tiếp sau merge; việc đo không chặn merge.

## Goal, non-goal, anti-goal
- **Goal:** sáu thay đổi ở mục "Danh sách thay đổi ưu tiên" dưới đây, mỗi thay đổi có số tiết kiệm ước tính và cách đo.
- **Non-goal:** chạy song song trong cùng một part (lý do 5 của người dùng): quy tắc hiện có chỉ song song giữa các part, giữ nguyên. Hook pre-commit của project người dùng (spotless + compile mỗi commit): thuộc project, aip không sửa. Ca timing AC3.4 của contract 99 (`hook-copy-alias-brace`, ngưỡng 1 giây) làm merge local phải hoàn tác: đã có phiên riêng `n-nh-test-timing-hook-co` xử lý. Giảm phần trước thực thi (làm rõ, spec, plan) ngoài việc gộp spec-analyst với builder check.
- **Anti-goal:** bỏ hoặc gộp G1, G2, G3; hạ sàn an toàn (đường dẫn nhạy cảm, TDD `có`, `DB`, `CT`, `E2E`); bỏ hẳn lượt review độc lập cuối nhánh (sweep và review cuối đều từng bắt lỗi thật); bỏ full suite trước merge; đưa tên project, mã nội bộ hay đường dẫn máy của người dùng vào repo.

## Danh sách thay đổi ưu tiên
Xếp theo tiết kiệm ước tính, lớn trước. Mọi số tiết kiệm là [Inference] từ hai mốc trên.

1. **Chặn full suite ở từng task do skill domain kéo vào.** `task-loop.md` bước 5 và `prompts/implementer.md` bước 5 đã cấm, nhưng agent `backend-implementer` bước 6 bảo "build phải xanh", và skill `backend-implement` (`references/checklist.md`) đòi "Build xanh bằng `mvn -q -DskipTests=false test` / `mvn verify` / `./gradlew build`". `backend-migrate-architecture` đòi build cộng FULL test ở bước 1 và chạy FULL suite sau khi xong. Skill domain thắng prompt. Sửa: khi chạy trong vòng task của `plan-execution`, mục build của checklist và bước 6 của agent chỉ còn compile cộng test hẹp; full suite dồn về `finish.md` bước 4. Tín hiệu nhận chế độ này là prompt giao việc theo `prompts/implementer.md` (có đường dẫn brief); prompt đó thêm câu nói rõ bước 5 thắng checklist của skill domain. Gọi skill hoặc agent ngoài vòng task thì giữ hành vi cũ (build cộng full test). Rà cùng câu chữ ở `backend-refactor`; skill frontend không kéo full suite (grep `plugins/frontend` không khớp) nên không sửa. **Ước tính:** run Java bỏ ≥ 10 lần × 3–5 phút ≈ 30–50 phút trên 3h41.
2. **Thay đổi nhỏ chỉ còn một lượt review độc lập** (người dùng chọn). Điều kiện: cỡ "thay đổi nhỏ" không có plan hoặc plan một task, tổng dòng thêm cộng xoá của file production không quá 80, không đường dẫn nhạy cảm (cùng danh sách điều kiện (4) của `task-size.md`). Khi đạt: bỏ task review và re-review; review cuối và sweep gộp thành một lượt `opus`, context sạch (không nhận kết luận review trước, như sweep hiện nay), vẫn trả `spec_verdict` để đối chiếu AC; bỏ `engineering-quality-auditor` khi diff chỉ là docs; grader chỉ chạy khi ledger có dòng `Sự cố:` hoặc `Ruling:`, hoặc lượt review gộp ra bug tái hiện được. Feature cỡ "thay đổi nhỏ": session chính tự ghi `requirement.md` thay cho `engineering-spec-analyst`, builder check giữ nguyên. Bugfix cỡ nhỏ (`workflows/bugfix/references/small.md`): reviewer Bước 8 và sweep của tự rà soát gộp làm một; bugfix giữ ngưỡng riêng đã chặt hơn (một file production, ≤ 20 dòng), không dùng ngưỡng 80. Xếp cỡ hai lần như cơ chế "đối chiếu sau commit" hiện có: trước khi làm, ước từ `requirement.md` để quyết session chính tự ghi tài liệu; sau commit, đo bằng `git diff --numstat` để quyết đường review. Vượt ngưỡng, có file ngoài danh sách hoặc đường dẫn nhạy cảm sau commit thì quay về đường đầy đủ (task review, review cuối và sweep riêng), không làm lại phần đã xong. Lượt gộp dùng tiêu chí của cả `prompts/final-review.md` (`spec_verdict`, đối chiếu AC, Review Focus) và `prompts/sweep.md` (bug tái hiện được), để phần task review từng kiểm vẫn có người kiểm. **Ước tính:** execute-in-cli từ khoảng 15 xuống khoảng 5 subagent; bugfix từ 4 xuống 1–2.
3. **Full suite một lần mỗi nhánh, bỏ lần chạy trùng** (người dùng chọn). Hiện cuối nhánh chạy tối đa ba lần: `finish.md` bước 4, chạy lại sau commit sửa ở bước 4b (`self-review.md`, "Thứ tự sau bước sửa"), rồi chạy trên cây đã merge ở "Merge local theo khoá". Sửa: bước 4b chỉ chạy lại khi commit sửa đụng file ngoài docs và `evol.jsonl`; merge local bỏ suite khi nhánh gốc là tổ tiên của nhánh feature (`git merge-base --is-ancestor <gốc> <feature>` thoát 0) và từ hash đã chạy suite xanh tới HEAD chỉ có thay đổi ở docs và `evol.jsonl`, vì cây merge khi đó trùng phần code đã test. Hash đã chạy suite xanh ghi vào ledger bằng một dòng do session chính viết ở `finish.md` bước 4 (bugfix không có ledger: ghi vào Evidence của Bước 7); thiếu dòng đó thì chạy suite như cũ. **Ước tính:** repo này bỏ 1–2 lần × khoảng 10 phút mỗi nhánh.
4. **Version bump một lần mỗi nhánh** (người dùng chọn). `cli/lib/versions.mjs:58` từ chối khi hash build đổi mà version bằng version trong lock **đang có trên nhánh**, nên mỗi vòng sửa sau lần bump đầu lại phải bump. Sửa: `--lock` so version với lock của nhánh gốc (vd `git show <gốc>:plugins/_versions.lock.json`); version đã cao hơn bản ở nhánh gốc thì cho cập nhật hash, không đòi bump nữa. Nhánh gốc mặc định `master`, ghi đè bằng `--base <ref>`; không đọc được lock của nhánh gốc (shallow clone, ref thiếu, `git show` lỗi) thì quay về luật hiện tại, so với lock đang có trên nhánh. Phần I/O git nằm ở `main`, `planLock` vẫn là hàm thuần, nhận thêm lock nhánh gốc. Nhánh gốc tiến lên bằng hoặc cao hơn version của nhánh (hai nhánh cùng bump) thì lần `--lock` kế bị từ chối và phải bump tiếp, như luật hiện tại. Gate của `npm test` (lock khớp build) giữ nguyên. Cập nhật dòng "Version gate" trong `CLAUDE.md`, kèm một test của `planLock`. **Ước tính:** execute-in-cli từ 5 bump xuống 2 (một cho feature, một cho bugfix), mỗi lần bớt một vòng build, lock, commit.
5. **Chặn task phình phạm vi.** Nguồn phình ở task 10.15 chưa rõ: skill aip không có chữ "mutation" nào, nên có thể do plan ghi sẵn hoặc implementer tự thêm [giả định]. Sửa phần chắc chắn ở phía aip: `prompts/implementer.md` thêm câu "mục Definition of Done của skill domain nằm ngoài brief (viết lại rule kiến trúc, baseline, xoá code chết, thêm loại test mới) thì ghi vào `remaining_risks`, không làm"; vòng sửa không mở rộng ra ngoài finding đã giao. **Ước tính:** chưa tính được; 10.15 có vòng implementer thứ hai 38 phút.
6. **Gom câu hỏi chặn trước khi giao subagent.** Mục "Rà plan trước khi chạy" của `task-loop.md` thêm một lượt soát các quyết định plan còn để ngỏ, gom thành một thẻ trước Task 1; sau đó câu `blocked` của implementer do session chính trả lời bằng `Ruling:`, trừ 6 loại dừng ở mục "Ranh giới an toàn" của `plan-execution/SKILL.md` (không đổi danh sách này, không nới cổng autonomy). **Ước tính:** chưa có số; nhắm vào lý do 4 (subagent dừng giữa chừng chờ người dùng).

## Hiện trạng và tham khảo đã thấy
- Đã đọc: `core/skills/plan-execution/SKILL.md`, `references/task-loop.md`, `task-size.md`, `prompts/implementer.md`, `prompts/task-review.md` (dòng 15–16 đã cấm reviewer chạy lại suite), `self-review.md` (năm bước, biến thể bugfix), mục lục `finish.md`; `workflows/feature/WORKFLOW.md` Bước 1–7; `workflows/bugfix/references/small.md`; `plugins/backend/agents/backend-implementer.md`, `backend-reviewer.md` (dòng 31 đã cấm chạy lại suite), `backend-implement/references/checklist.md`, `backend-migrate-architecture/SKILL.md`; `cli/lib/versions.mjs`; `evol.jsonl` của hai request mẫu; `git log` từ `0b40e9a3` tới `72772604`.
- Đã làm ở request trước, không đề xuất lại: cỡ Nhỏ theo diff cho `BE`/`FE-INT` và gom cụm ≤ 150 dòng, dạng ngắn của task review (`workflow-trim-from-real-run`); handoff tự động, Sonnet mặc định, tách `task-loop.md` (`token-diet`); đọc song song, cỡ Nhỏ cho `DOCS` (`parallel-reads-small-tasks`). Đề xuất "gộp script sổ sách" (giảm 3–4 lượt mỗi task) của đánh giá run 2026-12-17 vẫn chưa ai làm; không đưa vào đây để request gọn, ghi là việc sau.
- Chưa xem: transcript của execute-in-cli để đếm chính xác số lần full suite và thời gian; transcript, plan và ledger của run Java (project khác, ngoài repo); ADR-0005 bản hiện tại (design sẽ đọc vì thay đổi 2 chạm phạm vi review).

## Hướng đã cân nhắc
- **A. Cắt lần chạy trùng, giữ một lượt review độc lập (chọn).** Thay đổi 1–6 như trên. Đánh đổi: thay đổi nhỏ mất task review riêng; lỗi chỉ task review mới bắt được sẽ rơi sang lượt gộp cuối. Mốc execute-in-cli cho thấy lỗi thật đến từ sweep và review cuối, không đến từ task review [Unverified: một request].
- **B. Bật inline mặc định cho thay đổi nhỏ.** Session chính tự làm, chỉ review cuối. Rẻ hơn A nhưng mất sweep context sạch, nguồn bắt được 3 lỗi thật. Loại.
- **C. Chỉ sửa full suite và version, giữ nguyên review.** An toàn nhất, nhưng bỏ phần lớn tiết kiệm subagent của execute-in-cli (khoảng 10 subagent). Loại theo lựa chọn của người dùng.

## Quyết định của agent
- Slug và nơi lưu: `docs/requests/2026-12-18-execution-weight-cut/`.
- Route `workflow-feature`, `phạm-vi: code-be`, vì request sửa tài liệu skill, workflow, agent và một script Node kèm test, như request `workflow-trim-from-real-run`.
- Thứ tự ưu tiên theo tiết kiệm ước tính; thay đổi 5 và 6 để cuối vì chưa có số. Design có thể chia part: (1)+(5) chạm `plugins/backend` và `prompts/implementer.md`; (2)+(3) chạm `self-review.md`, `finish.md`, `small.md`; (4) chạm `cli/lib/versions.mjs`.
- Thay đổi 2 chạm phạm vi review của ADR-0005: design ghi mục `## Cập nhật` mới hoặc ADR mới, người dùng duyệt ở G1.
- Thay đổi 4 sửa CLI và `CLAUDE.md`, không đổi nội dung chiếu nên tự nó không cần bump; các thay đổi còn lại bump `core`, `backend`, `workflows` một lần (áp luôn quy tắc mới nếu thay đổi 4 merge trước).
- Câu mở của thẻ hỏi (nguồn phình phạm vi ở 10.15) chưa được trả lời; thay đổi 5 chỉ làm phần chắc chắn ở phía aip.
- Builder check (10 câu) không có câu nào cho người dùng; các câu nhỏ đã ghi thẳng vào thay đổi 1–4 và 6: tín hiệu "trong vòng task" của thay đổi 1, xếp cỡ hai lần và tiêu chí lượt gộp của thay đổi 2, chỗ ghi hash suite xanh của thay đổi 3, nhánh gốc, đường lùi và hàm thuần của thay đổi 4, nguồn 6 loại dừng của thay đổi 6. Không sửa `plugins/frontend`, nên không bump `frontend` và giữ `phạm-vi: code-be`.
- AC của design là AC nội dung và hành vi kiểm được bằng pin và test (vd `planLock` với lock nhánh gốc, câu chặn full suite trong checklist). Bảng số đo ở "Vì sao bây giờ" là việc theo dõi sau merge, không thành AC chặn merge.
- Design đọc ADR-0005 bản hiện tại trước khi viết phần thay đổi 2.

## Phần đoán
- [giả định] Full suite ở run Java bị kéo bởi `backend-implement`/`backend-migrate-architecture`; chưa xem transcript run đó.
- [giả định] Phình phạm vi ở 10.15 do plan ghi sẵn hoặc implementer tự thêm; skill aip không có chữ "mutation".
- [giả định] Mục tiêu số ở bảng "thành công" (≤ 6 subagent, ≤ 2 cho bugfix, 0 full suite ở từng task); design chốt lại sau khi đếm mốc từ transcript.
- [Unverified] Ngưỡng 80 dòng của "thay đổi nhỏ" dùng lại ngưỡng của Nhỏ theo diff, vốn lấy từ 12 task của một run.

## Định tuyến
loại-việc: feature
phạm-vi: code-be
đầu-ra-mong-đợi: design và plan cho sáu thay đổi giảm số subagent, số lần full suite và số lần bump version của quy trình thực thi, kèm test và cách đo trên hai mốc
rủi-ro: gộp lượt review và bỏ full suite trùng có thể để lọt lỗi mà lượt bị bỏ từng bắt; đổi luật --lock ảnh hưởng mọi nhánh của repo
ứng-viên-route: [workflow-feature, engineering-spec-writing]
route-đã-duyệt: workflow-feature
