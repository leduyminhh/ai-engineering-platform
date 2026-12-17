---
name: plan-execution
description: "Thực thi plan.md đã duyệt theo vòng task: brief, giao agent theo kind, review từng task, sửa tối đa 3 vòng, commit, ledger, review cuối toàn nhánh rồi kết thúc nhánh. Dùng khi người dùng muốn \"thực thi plan\", \"chạy plan.md\", \"làm tiếp plan\", \"review từng task\". Không dùng khi cần viết plan → engineering-plan-writing."
order: 5
title: "Plan Execution — vòng task, review từng task, review cuối, kết thúc nhánh (dùng chung)"
runsIn: execute
invoke: per-request
---

# Plan Execution (skill dùng chung)

Giao thức để **session chính** thực thi một `plan.md` đã duyệt: mỗi task đi một vòng
(brief → implement → review task → sửa → commit → ledger), cả plan kết thúc bằng một lần review toàn nhánh rồi
bước kết thúc nhánh. Session chính điều phối; mọi việc viết code, viết test và review do agent domain
làm (trừ inline, `references/inline.md`), kết quả trả theo contract đầu ra (`core:principles`). Điều kiện chạy: có `plan.md` đã duyệt trong `docs/requests/<ngày>-<slug>/`, nhánh `feature/<slug>`; cỡ "thay đổi nhỏ" không có `plan.md` thì brief là `requirement.md` (kind và task id: khi đó đọc `references/startup-details.md`).

Skill chỉ **điều phối**. `kind` của task và chuỗi agent tương ứng theo bảng ở [references/kinds.md](references/kinds.md); `engineering-plan-writing` (khi đã cài) ghi `**Kind:**` theo cùng bảng.

## Quy trình

1. **Chuẩn bị.** Đọc `plan.md` một lần (bản đồ file, Global Constraints, Review Focus, `**Interfaces:**`).
   Chạy `node <thư mục skill plan-execution>/scripts/ledger.mjs <plan.md> "# Ledger — plan: <đường dẫn plan.md>"` để tạo workspace `.aip/` và dòng đầu ledger;
   ledger đã có thì đọc phần cuối và làm tiếp từ task chưa `complete`. Rà các cặp task chung file hoặc nối interface (`references/task-loop.md`, "Rà plan trước khi chạy"),
   chạy `node <thư mục skill plan-execution>/scripts/autonomy.mjs` để lấy `mergeLocal`, `cleanup`, `partRunner`, `planRunner`.
   Đọc `project-knowledge/quality-bar.md`, rồi hỏi thẻ Kiểm thử và thẻ Cách thực thi (trước `Task 1: start`) theo `references/startup-details.md` khi chạy độc lập; phiên part và subagent part không hỏi. `subagent` chạy vòng task bên dưới, `inline` chạy theo `references/inline.md`, `session` chạy mỗi part tuần tự trong một phiên riêng (khi đó đọc `references/task-loop-parts.md`).
2. **Vòng task**, lần lượt từng task chưa `complete`, theo `references/task-loop.md`. Đọc file đó trước task đầu tiên
   (cả cỡ "thay đổi nhỏ"), rồi khi tới bước tương ứng, đọc `task-loop-review.md`, `task-loop-parts.md` hoặc `task-loop-ledger.md`;
   giao việc bằng đúng mẫu trong `references/prompts/`. Mỗi task: BASE → brief (`scripts/task-brief.mjs`) → agent domain
   theo `kind` → `agent_result` → session chính commit → `scripts/review-package.mjs` → task review (`spec_verdict` + finding) → sửa tối đa 3 vòng, mỗi vòng một re-review có phạm vi → `Task <n>: complete (…)` vào ledger. Task cỡ Nhỏ bỏ hai bước review: mục "Cỡ task và review từng task" của `references/task-loop.md`.
3. **Review cuối toàn nhánh** sau task cuối, theo `references/prompts/final-review.md`: reviewer chạy opus, nhận Review
   Focus + các dòng `Ruling:` (`ledger.mjs <plan.md> --rulings`: cờ và lệnh chạy lại, reviewer chạy lại lệnh chỉ đọc) + finding minor đã hoãn; `engineering-quality-auditor` chỉ chạy ở đây.
4. **Kết thúc nhánh** theo `references/finish.md` (đọc file trước): docs + spec sống + `check-request.mjs` + full suite, rồi trình G3 (diff cả nhánh); `mergeLocal: true` thì duyệt G3 là đồng ý merge local, không thì đưa đúng 3 lựa chọn; ghi `Plan: complete` vào ledger khi plan xong. Bước `4b` tự rà soát: `references/self-review.md` (không chặn merge).

Request chia part: thứ tự part, song song và merge theo mục "Chế độ part" của `references/task-loop-parts.md` khi chia part; `Plan: complete` chỉ ghi ở ledger `root/`.

**Điểm dừng và báo cáo.** Dừng chờ người dùng theo [references/ask-user.md](references/ask-user.md), hỏi bằng lựa chọn bấm được; chỉ ở G1 (duyệt design), G2 (duyệt plan), G3 (duyệt diff cả nhánh; thiếu khoá
`mergeLocal` thì push + PR là lựa chọn 2 của chính câu hỏi G3), câu hỏi push/PR riêng một lần sau merge local (chỉ khi
`mergeLocal: true`), thẻ Cách thực thi trước Task 1, câu hỏi cách chạy part trước mỗi nhóm Song song, và 6 loại dừng bên dưới;
giữa G2 và G3 chạy liền, không hỏi ngoài các điểm đó hoặc khi lỗi chặn (đọc `references/task-loop-review.md` khi cần). Tiến độ: đăng đủ task lên danh sách task trước Task 1, cập nhật sau mỗi task kèm một dòng tiến độ không chờ trả lời (mục "Báo tiến độ", đọc khi báo: `references/task-loop-ledger.md`).

## Chế độ điều phối part

Khi người dùng chọn chế độ điều phối ở thẻ sau khi duyệt plan (request chia part), phiên gốc (root, `sonnet`) điều phối theo [references/orchestrator.md](references/orchestrator.md) (`dispatch.mjs plan`, `dispatch.mjs brief`, `dispatch.mjs consume`, `dispatch.mjs next`); root không tự sửa code. Không thêm cổng duyệt (chỉ dừng ở design, plan, part vướng, G3); không push, không merge vào nhánh gốc khi chưa có xác nhận. Mỗi part merge vào `feature/<slug>` bằng `--no-ff`.

## Ai làm gì

| Việc | Người làm |
|---|---|
| Điều phối, ghi ledger, trả lời `questions[]` từ spec/plan, phán `Ruling:` | session chính |
| Commit sau mỗi task (Skill `core:git-workflow`) | session chính — agent không tự commit (ngoại lệ ở "Ranh giới an toàn") |
| Implement, viết test | agent domain theo `kind`; task `DOCS`: `general-purpose` |
| Sửa finding (vòng sửa, sau review cuối) | agent domain theo `kind`, kể cả bản sửa vài dòng; session chính không tự sửa code |
| Task review, re-review, review cuối | `backend-reviewer` / `frontend-reviewer` (chỉ đọc); DOCS/TOOLING dùng `general-purpose` |
| Quality/security gate | `engineering-quality-auditor`, chỉ ở review cuối |
| Chế độ inline (chọn ở thẻ Cách thực thi, nói rõ, hoặc không có tool subagent) | session chính làm mọi task theo `references/inline.md` |

Model khi gọi agent (tham số `model`): implementer mặc định `sonnet`; task review của task code (mọi kind trừ `DOCS`) dùng `sonnet`; re-review, task `DOCS` và task review của task `DOCS` dùng `haiku` (haiku sai một lần trong task đó → gọi lại bằng `sonnet`); vòng 3 của vòng sửa và reviewer của review cuối toàn nhánh dùng `opus`; lần sửa sau review cuối dùng `sonnet`. Plan không cần khai báo model riêng cho từng task.

## Ranh giới an toàn

- Chỉ làm việc trên nhánh `feature/<slug>` (phiên part: `worktree-<slug>-p<nn>`); nhánh protected (`main`/`master`/`dev`/`develop`) thì dừng và hỏi trước mỗi commit theo `git-workflow`.
- Agent không commit, không push, không gọi agent khác. Session chính (và phiên part) gọi công cụ Skill `core:git-workflow` trước commit đầu của phiên,
  gọi lại sau compact; nhắc tên skill không thay lời gọi. Rồi commit sau mỗi task theo skill đó
  (`git commit -F`, header tiếng Anh, body tiếng Việt, không `Co-Authored-By`); mỗi task có ≥ 1 commit; không amend hay squash khi chưa được xác nhận. Ngoại lệ duy nhất: subagent part (nhóm Song song chọn Subagent) đóng vai session của part, tự commit trên nhánh part (`references/inline.md`).
- Chạy liên tục giữa các task, nhưng **dừng hỏi người dùng** (không ghi `Ruling:` rồi chạy tiếp) trong 6 trường hợp:
  việc không đảo ngược được hoặc phá huỷ; bảo mật; tác động ngoài repo (merge, push, publish; ngoại lệ: `merge --no-ff` nhánh part vào `feature/<slug>` mà người dùng đã đồng ý ở
  bước 3 của "Chế độ part" là merge local, không dừng); finding chạm schema DB; plan hỏng đến mức mọi hướng đều là đoán;
  phải đổi một AC người dùng đã duyệt, hoặc kết quả chạy thật bác giả định mà hướng đã duyệt ở G1 dựa vào.
- Không merge, không push khi người dùng chưa chọn ở bước kết thúc nhánh (trừ merge part local đã được đồng ý; `mergeLocal: true` biến duyệt G3 thành chọn merge local; không khoá nào bật push); không xoá nhánh khi chưa được xác nhận rõ (trừ `cleanup: true`: chỉ nhánh đã là tổ tiên của nhánh gốc, `references/finish.md`).
- Không tuyên bố task hoặc plan xong khi chưa có evidence lệnh kiểm chứng; "xanh" do agent báo phải đối chiếu bằng diff và lần chạy test của chính session chính.
- Ledger, brief và review package nằm ở `<gốc repo chính>/.aip/runs/<request>/<part>/` (`<part>` là `root` cho plan gốc), không bao giờ commit (`.aip/.gitignore` chứa `*`); script tự tính đường dẫn từ plan.
- Thang severity và định dạng `agent_result`, `spec_verdict`, `tdd`, `rulings` theo contract đầu ra (`core:principles`).

## Dấu hiệu đang tự biện minh

| Suy nghĩ | Thực tế |
|---|---|
| "Task nhỏ, bỏ review cho nhanh" | Chỉ cỡ Nhỏ ("Cỡ task và review từng task" của `references/task-loop.md`) bỏ review từng task; `BE`/`FE-INT` không TDD, Nhỏ theo diff (≤ 3 file, ≤ 80 dòng); `DB`, `CT`, `E2E`, `**TDD:** có` luôn review. |
| "Agent báo xanh rồi" | Báo cáo agent là ý định; đối chiếu bằng diff và test do session chính chạy. |
| "Finding này ngoài AC, sửa luôn cho tiện" | Khi nhận finding, theo `references/task-loop-review.md`: đổi hành vi ngoài AC là thẻ G3, không tự sửa. |
| "Rủi ro này nhỏ, gộp vào task sau cho tiện" | Đổi hành vi ngoài AC đi thẻ G3 ở mọi mức severity; `Ruling:` không mở rộng `**Files:**` cho việc đó (khi nhận finding: `references/task-loop-review.md`). |
| "Đang chạy liền tới G3, khỏi báo gì" | Không hỏi, nhưng vẫn cập nhật danh sách task và gửi một dòng tiến độ sau mỗi task. |
| "Plan hơi lệch, tôi tự chỉnh rồi chạy tiếp" | Đổi AC đã duyệt hoặc mọi hướng đều là đoán thuộc 6 trường hợp phải dừng hỏi. |
| "Skip test này tạm thời để task qua" | Mục `## Dấu hiệu nới kiểm` của review package hiện dòng đó; không có lý do là `major`. |

## Tham chiếu

- [references/task-loop.md](references/task-loop.md): giao thức từng task, bảng bước → file; `references/task-loop-review.md` đọc khi xếp finding, sửa, hết vòng 3; `references/task-loop-parts.md` đọc khi chia part hoặc part vướng; `references/task-loop-ledger.md` đọc khi ghi ledger, báo tiến độ.
- [references/startup-details.md](references/startup-details.md): đọc khi chuẩn bị trước Task 1 (thẻ Kiểm thử, Cách thực thi).
- [references/task-size.md](references/task-size.md): bốn điều kiện cỡ Nhỏ; [references/quality-bar-setup.md](references/quality-bar-setup.md): dò lệnh kiểm, ghi `project-knowledge/quality-bar.md` (mục `## Review`).
- [references/prompts/implementer.md](references/prompts/implementer.md), [task-review.md](references/prompts/task-review.md),
  [re-review.md](references/prompts/re-review.md), [final-review.md](references/prompts/final-review.md): mẫu prompt giao việc.
- [references/inline.md](references/inline.md): chế độ inline (ledger cần `tests: <lệnh> exit 0`); [references/orchestrator.md](references/orchestrator.md): điều phối part.
- [references/finish.md](references/finish.md): kết thúc nhánh; [references/minor-triage.md](references/minor-triage.md): phân loại minor; [references/self-review.md](references/self-review.md): tự rà soát; [references/evol-schema.md](references/evol-schema.md): schema `evol.jsonl`.
- [references/model-routing.md](references/model-routing.md): model, effort, xoay phiên; [references/ask-user.md](references/ask-user.md): cách hỏi người dùng ở mọi cổng.
- `scripts/`: `task-brief.mjs`, `review-package.mjs`, `ledger.mjs` (`--rulings`, `--minors`, `--incidents`: chỉ đọc), `autonomy.mjs` `runtime-signals.mjs` (`scan`), `secret-scrub.mjs`, `dispatch.mjs`: Node thuần, không cần bash.
