# Tự rà soát cuối workflow (bước 4b của finish.md, skill `branch-finish`)

Tự rà soát là lượt kiểm sau khi nhánh đã xong, trước khi trình diff ở G3. Mục đích: bắt bug mà review từng task và review cuối
bỏ sót, sửa bug thật, và ghi lại lỗi của chính aip vào `evol.jsonl` để cải thiện skill, hook, workflow và template. Không chặn
merge: tự rà soát không chặn merge, và người dùng có thể bỏ qua hoàn toàn.

## Mục lục

- Khi nào chạy
- Năm bước
- Thứ tự sau bước sửa
- Thẻ G3
- Ghi sau xác nhận
- Sự cố tự động
- Lỗi subagent
- Biến thể bugfix

## Khi nào chạy

Chạy sau `finish.md` bước 1–4 (docs, spec sống, `check-request.mjs`, full suite xanh) và trước bước 5 (gom `Ruling:`).
Full suite đỏ thì không chạy tự rà soát; làm theo `finish.md` bước 4 trước.

Mốc so sánh là `git merge-base <nhánh gốc> HEAD`. Nhánh gốc lấy như `finish.md` bước 6. Request nhiều repo (`finish-multirepo.md` của skill `branch-finish`): mốc so sánh, diff cả nhánh và full suite lấy theo từng repo; lượt quét nhận diff của mọi repo. Khi đó lượt quét đọc cùng file package của review cuối, repo có commit sau package đó thì thêm diff của các commit ấy. Dòng `Suite: green` giữ hậu tố `(repo <đường dẫn>)` và so theo từng repo.

## Năm bước

Mỗi bước có giới hạn riêng, không mở rộng sang bước khác. Mẫu prompt của bước 1 và 5 nằm ở `references/prompts/`.

Rút gọn:

- Sau `lượt gộp` (đường một lượt của `task-size.md`) thì bỏ bước 1: lượt gộp đã mang tiêu chí sweep. Bước 2–4 giữ.
- Bước 5 (grader) chỉ chạy khi ledger có dòng `Sự cố:` hoặc `Ruling:` (không tính Ruling khởi động: `cách chạy`, `kiểm thử`), hoặc lượt gộp hay bước 2 ra bug tái hiện được. Không thì bỏ bước 5.
- `engineering-quality-auditor` bỏ khi diff không có file code production (chỉ Markdown, docs và file test).

### 1. Lượt quét độc lập

- Một subagent mới, context sạch, chỉ đọc, theo `references/prompts/sweep.md`.
- Đầu vào chỉ có diff cả nhánh (`git diff <merge-base>..HEAD`), AC của `design.md` và danh sách file đã đổi. Không đưa kết luận
  của review cuối, finding của review từng task hay báo cáo của implementer.
- Chạy đúng một lượt. Không gọi lại, không gửi vòng hai.
- Kết quả là danh sách bug nghi ngờ, mỗi bug có `file:line`, cách tái hiện và AC liên quan (hoặc `cách tái hiện: chưa có`).

### 2. Sửa bug thật

- Chỉ sửa bug tái hiện được. Với mỗi bug, session chính chạy một lệnh hoặc một test để tái hiện.
- Tái hiện được: viết trước một test hồi quy cho đúng bug đó làm oracle đỏ (session chính, hoặc `backend-test-writer` /
  `frontend-test-writer`), rồi giao `backend-fixer` (phần backend) hoặc `frontend-fixer` (phần frontend) sửa code trong file đã
  khoanh; fixer không đụng test. Session chính commit test và bản sửa qua Skill `core:git-workflow`.
- Không tái hiện được: không sửa. Ghi bug đó là `nghi ngờ` và đưa vào thẻ G3.

### 3. Review diff sửa

- Một reviewer theo kind của phần đã sửa (`backend-reviewer` hoặc `frontend-reviewer`), chỉ đọc diff của commit ở bước 2.
- Review tối đa một vòng. Finding còn lại đi vào thẻ G3; không quay lại vòng sửa.
- Bước 2 không có commit thì bỏ bước 3.

### 4. Eval tất định

- Chỉ chạy: test của project (full suite của component bị chạm, như `finish.md` bước 4), `check-request.mjs` trên thư mục request,
  và `eval-baseline compare --plugin <id>` (script của repo aip, chạy khi repo có `evals/`).
- Eval tất định không gọi model. `eval-baseline compare` chỉ đọc report và mốc có sẵn (`evals/baseline/<plugin>.json`, report
  `latest.json`, là report gốc khi không có `--from`): thoát 0 là đạt; thoát 3 (thiếu mốc hoặc report, hoặc sai cú pháp lệnh) là không áp dụng, không phải sự cố;
  thoát 2 là cần chạy lại, chỉ nêu vào thẻ G3, chưa phải sự cố.
- Eval có model chỉ chạy khi người dùng yêu cầu rõ trong chat (không có thẻ hỏi riêng cho việc này), và luôn kèm `--max-cost-usd`:
  `eval-run.mjs --plugin <id> --max-cost-usd <usd>` (script của repo aip). Mặc định không chạy. Khi người dùng yêu cầu chạy,
  chạy lại rồi `eval-baseline compare --plugin <id> --rerun <report của lượt chạy lại>.json` (`--rerun` cần đường dẫn report, thiếu thì
  lệnh thoát 3).
- Eval tụt (`eval-baseline compare --plugin <id> --rerun <report>` thoát 1, tức trượt sau chạy lại) thành sự cố `eval-tut` (xem "Sự cố tự động").

### 5. Chấm lỗi của aip

- Trước grader, chạy hai lệnh chỉ đọc. `node <thư mục skill plan-execution>/scripts/runtime-signals.mjs scan <requestDir> --out <file trong scratchpad của phiên>`
  ghi tín hiệu runtime ra file tạm (scratchpad là thư mục con dưới `<tmpdir>/claude/…`: ngoài repo, mode `confined` cho ghi); `--out` nằm trong repo thì lệnh thoát 2. Nhánh làm việc ngoài `feature/`, `fix/`, `worktree-…-p<nn>` (vd `refactor/…`, `claude/…`) thì thêm `--branch <tên>` cho từng nhánh của request (không truyền `master`/`develop`). `node <thư mục skill plan-execution>/scripts/ledger.mjs <requestDir> --incidents`
  in các dòng `Sự cố:` của root và part.
- Ghi vào thẻ G3 một dòng số liệu: số phiên ghép (`sessions`) và số tín hiệu (độ dài mảng `signals`); `sessions: 0` thì ghi `không tìm thấy transcript`.
  Dòng này không là câu hỏi, không chặn merge, `skipped` không đổi.
- `sessions: 0` thì grader nhận `Tín hiệu runtime` là `không có` và không ghi incident nào từ tín hiệu transcript; dòng `Sự cố:` trong ledger vẫn được chấm. `scan` thoát khác 0 thì thẻ G3 ghi `không quét được transcript (exit <mã>)`, grader nhận `Tín hiệu runtime` là `không quét được`, bước vẫn không chặn và `skipped` không đổi.
- Một subagent mới, context sạch, theo `references/prompts/aip-grader.md`. Đầu vào: diff cả nhánh, ledger, cảnh báo của
  `check-request`, kết quả bước 1–4, bảng phân loại `evol-taxonomy.json`, và hai đầu vào `Tín hiệu runtime` (file tạm) và `Sự cố trong ledger` (đầu ra `--incidents`).
- Xoá file tạm sau khi grader trả kết quả, kể cả khi lỗi.
- Chỉ chấm lỗi của aip (skill, hook, workflow, template). Lỗi nghiệp vụ của project không phải sự cố.
- Đầu ra là các dòng `incident` đúng `evol-schema.md`, hoặc không có dòng nào.
- Bước này không chặn: lỗi subagent hoặc người dùng bỏ qua thì xử lý theo "Lỗi subagent".

## Thứ tự sau bước sửa

- Bước 2 có commit: chạy bước 3 (nếu có). Chạy lại full suite của bước 4 chỉ khi các commit sau hash của dòng ledger `Suite: green` đụng file ngoài `docs/requests/<request đang làm>/`. Xanh thì ghi dòng `Suite: green <hash mới> — <lệnh> exit 0` (HEAD lúc chạy, mẫu của `finish.md` bước 4); các bước sau so với dòng mới nhất. Đỏ thì dừng và báo như `finish.md` bước 4.
- Mọi commit sau hash đó chỉ đụng `docs/requests/<request đang làm>/`, hoặc bước 2 không có commit: bước 4 dùng kết quả full suite của `finish.md` bước 4, không chạy lại.
- Thiếu dòng `Suite: green`: như cũ, bước 2 có commit thì chạy lại.

## Thẻ G3

Tự rà soát được trình trong thẻ G3 (`finish.md` bước 7, theo `ask-user.md`), không phải thẻ riêng. Thẻ có hai câu hỏi:

| Câu | Lựa chọn | Hệ quả |
|---|---|---|
| 1. Duyệt diff cả nhánh | Duyệt / Sửa thêm / Giữ nguyên | Như `finish.md` bước 7 |
| 2. Tự rà soát | Đồng ý mọi sự cố (mặc định) / Sửa hoặc bác (nêu số và hành động trong ô văn bản) / Bỏ qua tự rà soát | Xem bảng dưới |

Câu 2 hiển thị danh sách sự cố, mỗi sự cố một dòng: số thứ tự, loại, `severity`, cờ `safety`, `proposal`. Bug `nghi ngờ` và
finding còn lại của bước 3 cũng hiển thị ở đây, không thành sự cố.

| Lựa chọn câu 2 | Ghi vào evol.jsonl |
|---|---|
| Đồng ý mọi sự cố (mặc định, hoặc không trả lời câu 2) | Mọi sự cố `confirm: đồng ý` |
| Sửa hoặc bác (người dùng nêu số) | Số được nêu thành `confirm: sửa` hoặc `confirm: bác`; sự cố bị bác vẫn được ghi; sự cố không được nêu là `đồng ý` |
| Bỏ qua tự rà soát | Chỉ dòng `measure` với `skipped: true`; không có dòng `incident`; merge không bị chặn |

Câu trả lời tự viết theo `ask-user.md` (quy tắc 5) được áp dụng như một lựa chọn; câu trả lời mơ hồ thì hỏi lại đúng một lần.

## Ghi sau xác nhận

Chỉ ghi sau khi người dùng xác nhận. Quy trình chung:

1. `node <thư mục skill plan-execution>/scripts/evol.mjs measure <requestDir>` (một dòng cho mỗi part có ledger; `--base <ref>` chỉ dùng khi
   nguồn là diff và không có `master`/`main`/`develop`) cộng các dòng `incident` đã có `confirm`. Gom mọi dòng vào một file tạm đặt ngoài cây
   làm việc, không commit file tạm.
2. `node <thư mục skill plan-execution>/scripts/evol.mjs validate <file tạm>`; lỗi thì sửa file tạm và validate lại.
3. `node <thư mục skill plan-execution>/scripts/evol.mjs append <requestDir> <file tạm> --confirmed`, một lần duy nhất.
4. Commit `docs(evolution)` gồm `docs/requests/<request>/evol.jsonl`, qua Skill `core:git-workflow`.

Sau đó theo lựa chọn ở G3:

- Merge local (`mergeLocal: true` hoặc lựa chọn 1): ba commit theo thứ tự. (a) `docs(evolution)` ở trên, trên nhánh feature;
  (b) commit merge `--no-ff`; (c) commit docs đặt `Trạng thái: merged <hash>` và xoá `plan.md`, `parts/*/plan.md`.
- Push + PR hoặc giữ nguyên: hai commit. (a) `docs(evolution)`; (b) commit docs ghi `Trạng thái` như `finish.md` đã nêu.
- Bugfix: hai commit sau duyệt, merge (nếu chọn) theo skill `branch-finish`. Commit sửa như cũ, rồi commit `docs(evolution)`.

## Sự cố tự động

Hai origin có loại cố định; `evol.mjs validate` từ chối cặp khác.

- `origin: sweep` thành `review-bo-sot` khi bug đã tái hiện và đã sửa ở bước 2. `cause.kind` là `skill`, `cause.id` là skill
  lẽ ra phải bắt lỗi (vd `plan-execution` khi review từng task bỏ sót).
- `origin: eval` thành `eval-tut` khi `eval-baseline compare --plugin <id> --rerun <report>` thoát 1 ở bước 4. `cause` trỏ tới artifact có eval tụt.
- Bug `nghi ngờ` không tự thành sự cố; chỉ hiện ở thẻ G3.
- `origin: runtime` đến từ grader (tín hiệu runtime hoặc dòng `Sự cố:`), không có loại cố định; vẫn đi qua thẻ G3.

Sự cố tự động vẫn đi qua thẻ G3 và chịu cùng câu trả lời của người dùng.

## Lỗi subagent

Subagent lỗi, hết thời gian, hoặc trả không đúng định dạng:

- Bước 5 (chấm lỗi): dừng, đặt `skipped` thành `true` trong dòng `measure` ở file tạm (`evol.mjs` không có cờ `--skipped`).
  Evol.jsonl chỉ có dòng `measure` với `skipped: true`, không có `incident`.
- Bước 1 hoặc 3: bỏ phần đó, giữ kết quả các bước đã xong (sự cố `review-bo-sot` của bug đã sửa không mất), vẫn chạy bước 4 và 5.
- Mọi trường hợp nêu lỗi bằng một dòng trong thẻ G3. Lỗi subagent không chặn merge.

## Biến thể bugfix

`workflow-bugfix` chạy cùng năm bước ở đầu Bước 9, trước khi trình diff (`workflows/bugfix/references/commit.md`). Khác biệt:

- Bước 1: bản sửa chưa commit, nên diff lấy từ cây làm việc, gồm `git diff <merge-base>` và từng file chưa theo dõi của `git ls-files --others --exclude-standard`.
- Bước 2: bản sửa và test hồi quy để trong cây làm việc, không commit trước khi người dùng duyệt diff ở Bước 9.
- Bước 2 có sửa file thì bước 3 chỉ review phần sửa đó trong cây làm việc, rồi chạy lại full suite của component bị chạm (thay điều kiện theo commit của "Thứ tự sau bước sửa"); không sửa file nào thì bỏ bước 3.
- Luôn gọi `measure --workflow bugfix`. Thư mục `-fix-` không có ledger: `measure` trả `source: diff` với `workflow: bugfix`, `filesChanged` và `linesChanged` lấy từ
  `git diff --numstat <merge-base>`. Hook Stop không nhắc vì hook chỉ đọc ledger. Nếu tồn tại ledger `.aip/runs/<request>/` của thư mục đó thì `measure` trả `source: ledger` (số đo của feature cũ), nên không dùng thư mục như vậy.
- Thư mục ghi là `docs/requests/<yyyy-mm-dd>-fix-<slug>/`, chỉ chứa `evol.jsonl`. Chỉ dùng lại thư mục request có sẵn (ca chỉ có brief từ orchestrator) khi nó không có ledger `.aip/runs/<request>/` và chưa có `evol.jsonl` (`append` thoát 2 khi file đã có); mọi ca khác tạo thư mục `-fix-` mới.
- `check-request.mjs` chỉ chạy khi thư mục có `design.md` hoặc `requirement.md`; không có thì `checkWarnings: []`.
- Thư mục `<ngày>-fix-<slug>` ghép phiên theo cả slug đầy đủ lẫn slug bỏ tiền tố `fix-` (`fix/<slug>`, `feature/<slug>`); `scan` tự làm, không có cờ riêng.
- Bugfix `cỡ nhỏ` (theo `workflows/bugfix/references/small.md`) bỏ bước 1, vì reviewer Bước 8 đã nhận tiêu chí sweep.
- Sau duyệt có hai commit: commit sửa (như cũ) và commit `docs(evolution)`. Merge, push, dọn sau đó theo skill `branch-finish`.
