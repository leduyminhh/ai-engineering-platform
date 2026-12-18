# Requirement: Cắt phần nặng của quy trình thực thi

## Yêu cầu gốc

Nội dung `plan-execution`, `workflow-feature`, `workflow-bugfix`, agent và skill `backend` liên quan, cùng `cli/lib/versions.mjs` PHẢI làm cho một feature hoặc bugfix nhỏ chạy ít subagent hơn, ít lần full suite hơn và ít lần bump version hơn, mà không bỏ lượt review độc lập cuối nhánh và không hạ sàn an toàn. Nguồn: `brief.md` đã duyệt cùng thư mục (route `workflow-feature`) và các lựa chọn của người dùng ở bước làm rõ (xem `design.md`, mục "Quyết định đã chốt"). Mọi số tiết kiệm trong brief là [Inference] từ hai mốc: request `2026-12-18-execute-in-cli` ở repo này và một run Java ở project khác (task 10.10 → 10.16).

## Bối cảnh

- Run Java: 7 task mất 3h41; review subagent khoảng 60 phút; full suite 3–5 phút chạy ít nhất 10 lần. Agent `backend-implementer` bước 6 và checklist `backend-implement` đòi build xanh bằng full suite, thắng câu "test hẹp, không full suite" của `prompts/implementer.md` [giả định: chưa xem transcript run đó].
- `execute-in-cli`: một thay đổi nhỏ gọi khoảng 15 subagent, một bugfix một câu gọi thêm 4, core bump 1.53.0 → 1.53.5 trong một ngày chưa phát hành, mỗi full suite khoảng 10 phút.
- Cần giữ: sweep bắt 3 lỗi thật (i1–i3) mà review trước bỏ sót, review cuối bắt Q6 và lỗ test ngữ cảnh.

## Mục tiêu và tiêu chí thành công

Mục tiêu: giảm số subagent, số lần full suite và số lần bump trên hai mốc trên.

Tiêu chí thành công của request (kiểm được trong repo): các AC bên dưới đạt, `npm test` không thêm ca đỏ so với `master`.

Tiêu chí hiệu quả (đo ở run kế tiếp sau merge, không chặn đóng request; xem `design.md`, mục "Theo dõi sau merge"): đường một lượt dùng ≤ 6 subagent cho feature, ≤ 2 cho bugfix cỡ nhỏ, 0 full suite ở từng task, 1 bump mỗi nhánh [giả định: ngưỡng chưa được người dùng xác nhận].

## Phạm vi và ngoài phạm vi

Trong phạm vi (đánh số R theo `design.md`):

1. R1 — chặn full suite ở từng task do skill hoặc agent domain kéo vào.
2. R2 — thay đổi một task chỉ còn một lượt review độc lập; feature cỡ thay đổi nhỏ do session chính ghi `requirement.md`; bugfix cỡ nhỏ gộp sweep vào reviewer Bước 8.
3. R3 — full suite một lần mỗi nhánh, bỏ lần chạy trùng.
4. R4 — `--lock` so version với lock của nhánh gốc: bump một lần mỗi nhánh.
5. R5 — chặn phình phạm vi trong vòng task.
6. R6 — gom câu hỏi chặn trước Task 1.
7. ADR-0010, test pin, test `planLock`, bump và lock.

Ngoài phạm vi: chạy song song trong cùng một part; hook pre-commit của project người dùng; ca timing AC3.4 của contract 99 (`hook-copy-alias-brace`, phiên riêng xử lý); giảm phần trước thực thi ngoài việc session chính tự ghi `requirement.md` cho thay đổi nhỏ; gộp script sổ sách (việc sau); sửa `plugins/frontend`; đổi cỡ task của ADR-0005; đổi `result-check.mjs`, `ledger.mjs`, `check-request.mjs`.

## Actor

- Session chính chạy `plan-execution`, `workflow-feature`, `workflow-bugfix`.
- Implementer (`backend-implementer`, `frontend-implementer`, `general-purpose`) và reviewer (task review, review cuối, sweep).
- Người dùng: duyệt G1, G2, G3 như cũ; chốt Status của ADR-0010.
- Người chạy `node cli/lib/versions.mjs --lock` ở repo aip.

## Functional requirements

- **R1** — Trong vòng task của `plan-execution`, task chỉ chạy compile và test hẹp; full suite và full build dồn về `finish.md` bước 4, kể cả khi skill hoặc agent domain đòi build xanh. Ngoài vòng task, skill và agent domain giữ hành vi cũ.
- **R2** — Feature cỡ "thay đổi nhỏ" hoặc plan có đúng một task, đo sau commit đạt điều kiện đường một lượt, chỉ có một lượt review độc lập `opus` gộp tiêu chí review cuối và sweep; không task review, không re-review của task; vượt điều kiện thì về đường đầy đủ.
- **R3** — Full suite chạy một lần mỗi nhánh ở `finish.md` bước 4; chạy lại hoặc chạy trên cây đã merge chỉ khi code đổi sau hash đã xanh.
- **R4** — `cli/lib/versions.mjs --lock` cho cập nhật hash khi version của plugin đã cao hơn version ở lock nhánh gốc, không đòi bump lần nữa.
- **R5** — Implementer không mở rộng phạm vi theo Definition of Done của skill domain; phần ngoài brief ghi vào `remaining_risks`.
- **R6** — Quyết định plan còn để ngỏ được gom vào thẻ Cách thực thi trước Task 1; `blocked` của implementer sau đó do session chính trả lời bằng `Ruling:`, trừ sáu loại dừng của "Ranh giới an toàn".

## Ràng buộc

- Không bỏ hoặc gộp G1, G2, G3; không hạ sàn an toàn (đường dẫn nhạy cảm, TDD `có`, `DB`, `CT`, `E2E`); không bỏ lượt review độc lập cuối nhánh; không bỏ full suite trước merge.
- Không đưa tên project, mã nội bộ hay đường dẫn máy của người dùng vào file; gọi là "một run Java ở project khác".
- Tiếng Việt có dấu, UTF-8 không BOM, LF; ngôn ngữ đo được.
- Ràng buộc kỹ thuật chi tiết: `design.md`, mục "Ràng buộc".

## Tiêu chí chấp nhận

`<BASE>` trong AC dùng `git diff <BASE>..HEAD` là hash ở dòng `Task 1: start (base …)` của ledger lúc bắt đầu thực thi.

- [ ] **AC1.1** — Given `core/skills/plan-execution/references/prompts/implementer.md` sau sửa, When đọc bước 5 và phần liền kề, Then nêu rằng trong vòng task, "test hẹp, không full suite" thắng checklist và Definition of Done của skill domain, và nêu một khoản cụ thể bị chặn (build đầy đủ hoặc full suite).
- [ ] **AC1.2** — Given `plugins/backend/agents/backend-implementer.md` sau sửa, When đọc bước 6, Then trong vòng task (prompt giao việc theo `prompts/implementer.md`, có đường dẫn brief) chỉ đòi compile và test hẹp; ngoài vòng task vẫn đòi build và test như cũ.
- [ ] **AC1.3** — Given `plugins/backend/skills/backend-implement/references/checklist.md` sau sửa, When đọc mục "Build xanh", Then có ngoại lệ vòng task: full build và full suite dồn về `finish.md` bước 4 của `plan-execution`; điều kiện build xanh ngoài vòng task giữ nguyên.
- [ ] **AC1.4** — Given `plugins/backend/skills/backend-migrate-architecture/SKILL.md` và `plugins/backend/skills/backend-refactor/SKILL.md` sau sửa, When đọc phần baseline và phần chạy test, Then mỗi file nêu: khi được gọi từ vòng task của `plan-execution`, mỗi lô hoặc bước chỉ compile cộng test hẹp cộng test kiến trúc; baseline và full suite thuộc bước đầu và bước cuối của nhánh.
- [ ] **AC1.5** — Given `git diff --stat <BASE>..HEAD -- plugins/frontend`, When chạy ở cuối nhánh, Then không có dòng nào, và `plugins/frontend` không có skill đòi full suite ở mỗi task theo `grep -rniE "full suite|full test" plugins/frontend/skills plugins/frontend/agents` đối chiếu với kết luận trong `design.md` (cổng full suite một lần cuối nhánh, vd G5 cuối migrate, không tính).
- [ ] **AC2.1** — Given `core/skills/plan-execution/references/task-size.md` sau sửa, When đọc mục "Đường một lượt", Then có điều kiện: feature cỡ "thay đổi nhỏ" hoặc plan có đúng một task; sau commit `git diff --numstat <BASE>..HEAD` tổng thêm cộng xoá của file production không quá 80, không file ngoài `**Files:**` (hoặc ngoài `requirement.md` khi không có plan), không đường dẫn nhạy cảm theo điều kiện (4), không file nhị phân; kèm hai ví dụ số `calc: 50 + 30 = 80` (giữ đường một lượt) và `calc: 50 + 31 = 81` (về đường đầy đủ).
- [ ] **AC2.2** — Given task đạt điều kiện AC2.1, When session chạy vòng task, Then không giao task review và không giao re-review cho task đó; `task-loop.md` (hoặc file chứa mục review) ghi dòng ledger `Task <n>: complete (commits <a>..<b>, review gộp)` (`ledger.mjs` không đổi: dòng `complete` không có định dạng cố định trong `EVENT_FORMATS`) và chỉ chạy một lượt review độc lập sau commit cuối.
- [ ] **AC2.3** — Given `core/skills/plan-execution/references/prompts/final-review.md` (hoặc prompt gộp do builder chọn) sau sửa, When đọc phần lượt gộp, Then lượt gộp là một subagent `opus`, context sạch (không nhận kết luận review khác), nêu đủ tiêu chí của review cuối (`spec_verdict`, đối chiếu AC, Review Focus, kiểm `tdd.red`/`tdd.green` qua mục Commits) và của sweep (bug tái hiện được, `file:line`, cách tái hiện), và kết quả được kiểm bằng `result-check.mjs --role final-review`.
- [ ] **AC2.4** — Given plan một task có TDD hiệu lực `có`, When session chạy đường một lượt, Then lượt gộp đọc đúng dải diff `<BASE>..HEAD` mà task review sẽ đọc, nên task vẫn có một lượt review độc lập riêng trong sàn TDD `có`; lập luận này nằm trong `design.md` và ADR-0010.
- [ ] **AC2.5** — Given `core/skills/plan-execution/references/self-review.md` sau sửa, When đọc "Năm bước" và biến thể đường một lượt, Then sau lượt gộp bước 1 (quét độc lập) bị bỏ, bước 2–4 giữ, bước 5 (grader) chỉ chạy khi ledger có dòng `Sự cố:` hoặc `Ruling:` (không tính Ruling khởi động: `cách chạy`, `kiểm thử`), hoặc lượt gộp hoặc bước 2 ra bug tái hiện được; `engineering-quality-auditor` bỏ khi diff không có file code production (chỉ Markdown, docs và file test).
- [ ] **AC2.6** — Given `workflows/feature/WORKFLOW.md` Bước 3 và `workflows/feature/references/documents.md` sau sửa, When đọc, Then feature cỡ "thay đổi nhỏ" do session chính tự ghi `requirement.md` thay `engineering-spec-analyst` và builder check giữ nguyên; cỡ dự án giữ `engineering-spec-analyst`.
- [ ] **AC2.7** — Given `workflows/bugfix/references/small.md` và mục "Biến thể bugfix" của `self-review.md` sau sửa, When đọc, Then ngưỡng bugfix cỡ nhỏ giữ nguyên (một file production, không quá 20 dòng), reviewer Bước 8 nhận thêm tiêu chí sweep với context sạch, và tự rà soát của bugfix cỡ nhỏ bỏ bước 1.
- [ ] **AC2.8** — Given điều kiện đường một lượt bị vượt sau commit (tổng 81 dòng, file ngoài danh sách, đường dẫn nhạy cảm hoặc file nhị phân), When session đối chiếu, Then quay về đường đầy đủ (task review, review cuối, sweep riêng) và không làm lại phần đã xong; câu này nằm ở `task-size.md`.
- [ ] **AC2.9** — Given `docs/decisions/0010-<slug>.md`, When đọc, Then đúng mẫu MADR 4.0 như ADR 0005–0009 (Bối cảnh và vấn đề, Yếu tố quyết định, Các phương án, Quyết định, Hệ quả), `Trạng thái: Proposed`, nêu hướng A được chọn và B, C bị loại kèm đánh đổi, nêu quan hệ với ADR-0005 (không đổi luật cỡ task, chỉ thêm đường một lượt), và nêu lập luận AC2.4.
- [ ] **AC3.1** — Given `core/skills/plan-execution/references/finish.md` bước 4 sau sửa, When full suite xanh, Then session chính ghi một dòng ledger `Suite: green <hash> — <lệnh> exit 0`; `workflows/bugfix` (không có ledger) ghi cùng nội dung vào Evidence Bước 7.
- [ ] **AC3.2** — Given `self-review.md` mục "Thứ tự sau bước sửa" sau sửa, When đọc, Then full suite chỉ chạy lại khi các commit sau hash `Suite: green` đụng file ngoài thư mục `docs/requests/<request đang làm>/`; mọi commit sau đó chỉ đụng thư mục đó thì không chạy lại.
- [ ] **AC3.3** — Given `finish.md` mục "Merge local theo khoá" sau sửa, When `git merge-base --is-ancestor <nhánh gốc> <nhánh feature>` thoát 0 và mọi commit sau hash dòng `Suite: green` mới nhất chỉ đụng `docs/requests/<request đang làm>/`, Then bỏ chạy suite trên cây đã merge; thiếu dòng `Suite: green` hoặc điều kiện không đạt thì chạy như cũ; các dòng tóm tắt cùng nghĩa ở `finish.md` và `workflows/bugfix/references/commit.md` (nếu có merge) khớp.
- [ ] **AC4.1** — Given `planLock(current, previous, base)` với `base` có plugin `X` version `1.0.0`, `previous.X` version `1.1.0` hash `h0`, `current.X` version `1.1.0` hash `h1`, When chạy, Then `next.X` là `current.X` và `refused` rỗng (đã bump so với nhánh gốc, hash đổi thêm vẫn cho).
- [ ] **AC4.2** — Given cùng cấu hình AC4.1 nhưng `base.X` version `1.1.0`, When chạy, Then `refused` có `X` và `next.X` giữ `previous.X` (version không cao hơn nhánh gốc).
- [ ] **AC4.3** — Given `current` có plugin `Y` không có trong `base`, When chạy, Then `Y` được cho (plugin mới).
- [ ] **AC4.4** — Given không truyền `base`, When hash đổi và version bằng `previous`, Then `refused` có plugin đó (luật cũ giữ nguyên).
- [ ] **AC4.5** — Given `main` của `cli/lib/versions.mjs`, When đọc lock nhánh gốc, Then dùng `git show <ref>:plugins/_versions.lock.json` với `<ref>` mặc định `master`, ghi đè bằng `--base <ref>`; `git show` lỗi (shallow clone, ref thiếu) thì base là không có và áp luật cũ; `diffLock` (gate lock khớp build của `npm test`) không đổi.
- [ ] **AC4.6** — Given `CLAUDE.md` sau sửa, When đọc dòng "Version gate", Then nêu `--lock` so với lock của nhánh gốc (mặc định `master`, `--base <ref>`), một lần bump mỗi nhánh.
- [ ] **AC5.1** — Given `prompts/implementer.md` sau sửa, When đọc, Then mục Definition of Done của skill domain nằm ngoài brief (viết lại rule kiến trúc, baseline, xoá code chết, thêm loại test mới) được ghi vào `remaining_risks`, không làm; vòng sửa chỉ sửa finding đã giao, không mở rộng.
- [ ] **AC6.1** — Given `core/skills/plan-execution/references/task-loop.md` mục "Rà plan trước khi chạy" sau sửa, When đọc, Then có soát quyết định plan còn để ngỏ (lựa chọn giữa hai cách, giá trị chưa chốt) mà implementer sẽ phải hỏi, gom vào thẻ Cách thực thi trước Task 1, không thêm điểm dừng và tôn trọng trần 4 câu của `ask-user.md`.
- [ ] **AC6.2** — Given `blocked` của implementer sau thẻ Cách thực thi, When session chính nhận, Then trả lời bằng `Ruling:` trừ sáu loại dừng ở "Ranh giới an toàn" của `plan-execution/SKILL.md`; danh sách sáu loại đó không đổi (`git diff <BASE>..HEAD -- core/skills/plan-execution/SKILL.md` không chạm mục đó).
- [ ] **AC7.1** — Given test pin mới `test/content/<nn>-execution-weight-cut.pin.mjs` (số kế tiếp còn trống), When chạy `node test/validate.mjs --only execution-weight-cut`, Then exit 0, mỗi ca nêu ID AC trong tên, phủ AC1.1–AC1.4, AC2.1–AC2.9, AC3.1–AC3.3, AC4.6, AC5.1, AC6.1, AC6.2; test hành vi `planLock` phủ AC4.1–AC4.4 (và AC4.5 nếu `main` kiểm được qua thư mục tạm).
- [ ] **AC7.2** — Given pin hiện có bị đổi nghĩa (ví dụ pin của `finish.md`, `self-review.md`, `task-loop`, `backend-implement`), When chạy `npm test`, Then xanh; pin nào sửa thì chỉ sửa đúng khẳng định đổi nghĩa và commit body nêu tên pin.
- [ ] **AC7.3** — Given nội dung `core`, `backend`, `workflows` đổi, When chạy `npm run build`, `node cli/lib/versions.mjs --lock`, `node test/validate.mjs --build --only versions`, Then exit 0; ba manifest mỗi cái tăng đúng một mức minor so với `master` lúc làm (một lần bump cho cả nhánh); `description` skill không đổi và `test/routing/rank1.lock.json` không đổi; mỗi `task-loop*.md` ≤ 24.000 ký tự và `node scripts/skill-size.mjs` không vượt trần.
- [ ] **AC7.4** — Given nhánh đã xong, When chạy `npm test` và `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-18-execution-weight-cut/`, Then `npm test` không có ca đỏ mới so với `master` (ca đỏ biết trước được nêu tên) và `check-request.mjs` không in cảnh báo ngoài W7 của AC chỉ kiểm bằng lệnh (AC1.5, AC7.1–AC7.5).
- [ ] **AC7.5** — Given mọi file request này thêm hoặc sửa, When tìm đường dẫn tuyệt đối ổ đĩa bằng `git diff <BASE>..HEAD | grep -E "^\+.*[A-Za-z]:[\\/]"`, Then không có dòng nào.

## Điểm chạm data và contract

Không có API, schema hay `docs/contracts/`. Chạm: contract đầu ra `core/principles/workflow-output-contract.md` (chỉ đọc; lượt gộp dùng vai `final-review` có sẵn), spec sống `docs/specs/workflows/spec.md`, `docs/specs/projection/spec.md`, `docs/specs/evolution/spec.md` (cập nhật ở bước gộp theo `design.md`, mục "Ảnh hưởng spec").

## Rủi ro, giả định và câu hỏi mở

- Lượt gộp thay task review cho thay đổi nhỏ: lỗi mà task review từng bắt có thể rơi sang lượt gộp; giảm bằng ngưỡng 80 dòng, đối chiếu sau commit và tiêu chí review cuối nằm trong lượt gộp.
- [Unverified] Ngưỡng 80 dòng dùng lại ngưỡng của cỡ Nhỏ theo diff (mẫu 12 task của một run).
- [giả định] Full suite ở run Java bị kéo bởi `backend-implement` và `backend-migrate-architecture`; chưa xem transcript.
- [giả định] Mục tiêu số ở "Tiêu chí hiệu quả" chưa được xác nhận.
- Xem thêm `design.md`, mục "Rủi ro và câu hỏi mở".

## Quyết định liên quan (ADR)

- [ADR-0010](../../decisions/0010-single-review-pass-for-single-task-changes.md) (Proposed): đường một lượt review cho thay đổi một task.
- [ADR-0005](../../decisions/0005-small-task-skips-per-task-review.md): không đổi; ADR-0010 chỉ thêm đường một lượt.
