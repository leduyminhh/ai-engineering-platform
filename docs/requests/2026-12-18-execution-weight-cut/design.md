# Thiết kế: Cắt phần nặng của quy trình thực thi

- Ngày: 2026-12-18
- Trạng thái: merged 996f9e72
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Người dùng viết spec và plan ở Desktop với model mạnh rồi thực thi ở Claude CLI với model rẻ; phần thực thi của aip là chỗ chờ lâu nhất. Hai mốc (xem `brief.md` cùng thư mục): một run Java ở project khác (7 task, 3h41, review khoảng 60 phút, ít nhất 10 lần full suite 3–5 phút) và request `2026-12-18-execute-in-cli` (khoảng 15 + 4 subagent, 5 lần bump core trong một ngày, full suite khoảng 10 phút). Ba đợt trước (`token-diet`, `workflow-trim-from-real-run`, `parallel-reads-small-tasks`) cắt chữ nạp sẵn, cỡ task và output reviewer, chưa đụng full suite, version bump và số lượt review của thay đổi nhỏ. Mọi số tiết kiệm là [Inference] từ hai mốc.

Goal: sáu thay đổi R1–R6 của `requirement.md`. Non-goal, anti-goal: xem "Ngoài phạm vi và anti-goal".

## Quyết định đã chốt

Của người dùng (ở bước làm rõ và duyệt brief):

1. **Hướng A** của brief: cắt lần chạy trùng, giữ một lượt review độc lập. Hướng B và C bị loại.
2. Thay đổi nhỏ: gộp còn một lượt review độc lập.
3. Version: một lần bump mỗi nhánh (R4).
4. Full suite: một lần mỗi nhánh, bỏ lần chạy trùng (R3).
5. Mốc đo: hai mốc có sẵn (execute-in-cli, run Java 10.10 → 10.16), đo lại ở run kế tiếp, không chặn merge.
6. Kiểm thử: TDD (pin nội dung, test viết đỏ trước).
7. Một plan, không chia part. Quality bar mặc định; không ghi `project-knowledge/quality-bar.md` (repo này không có `project-knowledge/`).
8. Cỡ việc: dự án. Phạm vi `code-be` (CLI Node, tài liệu skill, workflow, agent backend; không FE, không đổi schema, không API, không e2e).
9. G1 (2026-12-18): người dùng duyệt requirement, design, ADR-0010 và chọn đường một lượt áp cả task TDD `có` với plan một task (quyết định của agent 2 thành quyết định đã chốt).

### Các hướng đã cân nhắc

- **A. Cắt lần chạy trùng, giữ một lượt review độc lập.** Chọn. Đánh đổi: thay đổi nhỏ mất task review riêng; lỗi chỉ task review mới bắt được rơi sang lượt gộp. Mốc execute-in-cli cho thấy lỗi thật đến từ sweep và review cuối, không từ task review [Unverified: một request].
- **B. Inline mặc định cho thay đổi nhỏ.** Loại: rẻ hơn A nhưng mất sweep context sạch, nguồn bắt 3 lỗi thật.
- **C. Chỉ sửa full suite và version, giữ nguyên review.** Loại: an toàn nhất nhưng bỏ khoảng 10 subagent của execute-in-cli.

### Quyết định của agent

Người dùng duyệt design là duyệt cả các quyết định này; nổi bật ở G1: 2 (lập luận sàn TDD `có` với plan một task), 6 (chỉ thư mục request đang làm), 9 (tín hiệu "trong vòng task").

1. **Số R theo thứ tự brief.** R1 chặn full suite domain; R2 đường một lượt; R3 full suite một lần; R4 version; R5 chặn phình phạm vi; R6 gom câu hỏi chặn. Các R này là R của request, không phải số `workflows/R<n>` của spec sống (xem "Ảnh hưởng spec").
2. **Sàn TDD `có` với plan một task (điểm cần người duyệt xem).** Đường một lượt áp cho plan một task kể cả TDD `có`: lượt gộp đọc đúng dải diff `<BASE>..HEAD` mà task review sẽ đọc, và là một subagent `opus` context sạch, nên task đó vẫn có một lượt review độc lập riêng; điều bị bỏ là lượt thứ hai đọc cùng dải. Sàn của ADR-0005 giữ về nội dung (review độc lập có `tdd.red`/`tdd.green`), không về số lượt. Nếu người duyệt coi sàn là "task review riêng nhãn task", đổi bằng cách loại TDD `có` khỏi điều kiện (một dòng ở `task-size.md`). ADR-0010 ghi lập luận này.
3. **Điều kiện đường một lượt** ("đường một lượt"): cỡ "thay đổi nhỏ" (không `plan.md`) hoặc plan có đúng một task; đo sau commit bằng `git diff --numstat <BASE>..HEAD`: tổng thêm cộng xoá của file production không quá 80, không file ngoài `**Files:**` hoặc `requirement.md`, không đường dẫn nhạy cảm (điều kiện (4) của `task-size.md`), không file nhị phân. File production là file không thuộc dòng `Test:` của `**Files:**`; không có plan thì file production là file không phải test và không phải `docs/`.
4. **Xếp cỡ hai lần.** Trước khi làm: ước từ `requirement.md` để quyết session chính tự ghi tài liệu (cỡ thay đổi nhỏ). Sau commit: đo `numstat` để quyết đường review. Vượt thì về đường đầy đủ, không làm lại phần đã xong.
5. **Lượt gộp** là một subagent `opus`, context sạch (không nhận kết luận review trước), dùng tiêu chí của `prompts/final-review.md` (`spec_verdict`, đối chiếu AC, Review Focus, kiểm `tdd.red`/`tdd.green` qua mục Commits) cộng `prompts/sweep.md` (bug tái hiện được, `file:line`, cách tái hiện); kết quả kiểm bằng `result-check.mjs --role final-review`. Không thêm vai vào `result-check.mjs` hay contract.
6. **Self-review sau lượt gộp:** bỏ bước 1; bước 2–4 giữ; bước 5 (grader) chỉ chạy khi ledger có dòng `Sự cố:` hoặc `Ruling:` (không tính Ruling khởi động: `cách chạy`, `kiểm thử`), hoặc lượt gộp hay bước 2 ra bug tái hiện được. `engineering-quality-auditor` bỏ khi diff không có file code production (chỉ Markdown, docs và file test).
7. **Feature cỡ thay đổi nhỏ:** session chính tự ghi `requirement.md` thay `engineering-spec-analyst`; builder check giữ. Sửa `workflows/feature/WORKFLOW.md` Bước 3 và `workflows/feature/references/documents.md`.
8. **Bugfix cỡ nhỏ** (`workflows/bugfix/references/small.md`): ngưỡng riêng giữ nguyên (một file production, không quá 20 dòng); reviewer Bước 8 nhận thêm tiêu chí sweep với context sạch; tự rà soát của bugfix cỡ nhỏ bỏ bước 1.
9. **Tín hiệu "trong vòng task" (R1)** là prompt giao việc theo `prompts/implementer.md` (có đường dẫn brief). Gọi skill hoặc agent ngoài vòng task giữ hành vi cũ (build cộng full test).
10. **Chỉ sửa phía `backend` cho R1.** `grep` `plugins/frontend` không thấy skill nào kéo full suite (đã kiểm khi viết brief; builder chạy lại ở AC1.5). Vì vậy không bump `frontend`.
11. **Dòng ledger của lượt gộp** là `Task <n>: complete (commits <a>..<b>, review gộp)`; `ledger.mjs` không đổi. Đã kiểm: `EVENT_FORMATS` của `ledger.mjs` không có mẫu cho dòng `complete`, và không script nào trong `cli/`, `core/`, `scripts/` đọc hậu tố `review clean` hay `cỡ nhỏ`.
12. **R3 chỉ tính "chỉ đụng thư mục request đang làm"**, không phải mọi `docs/` và `evol.jsonl`: pin test của repo đọc `docs/specs` và ADR, nên commit sửa các file đó có thể làm đổi kết quả suite. Brief nói "docs và `evol.jsonl`"; đây là thu hẹp có chủ ý (`evol.jsonl` nằm trong thư mục request nên vẫn nằm trong luật).
13. **R4 so semver, plugin mới cho qua, đọc lỗi thì base là không có.** `planLock` giữ thuần, nhận thêm đối số `base`; I/O `git show` ở `main`. Gate `diffLock` giữ nguyên. Nhánh gốc đã cao hơn hoặc bằng version của nhánh (hai nhánh cùng bump) thì `--lock` kế tiếp bị từ chối và phải bump tiếp (như luật cũ).
14. **Bump version:** `core`, `backend`, `workflows` mỗi cái một lần ở task cuối, rồi `node cli/lib/versions.mjs --lock` sau `npm run build`. Thay đổi R4 (CLI, `CLAUDE.md`) tự nó không đổi nội dung chiếu nên không cần bump.
15. **ADR mới thay vì cập nhật ADR-0005:** ADR-0005 xếp cỡ task trong plan nhiều task; đường một lượt đổi số lượt review của cả request, nên có ADR riêng `0010-single-review-pass-for-single-task-changes.md`, `Status: Proposed` tới khi người dùng chốt.
16. **R5, R6 làm phần chắc chắn ở phía aip.** Nguồn phình ở task 10.15 chưa rõ [giả định]; R5 chỉ thêm câu chặn ở `prompts/implementer.md`. R6 không đổi danh sách sáu loại dừng của "Ranh giới an toàn".
17. **Mức bump là minor** cho `core`, `backend`, `workflows` (đổi hành vi quy trình), như request `workflow-trim-from-real-run`.
18. **Lượt gộp là mục mới trong `prompts/final-review.md`**, trỏ tới tiêu chí của `prompts/sweep.md` thay vì chép lại; trần `skill-size` chỉ áp cho `SKILL.md` nên prompt không bị chặn. Pin kiểm cả hai nhóm token trong mục đó.
19. **Nhánh gốc:** R3 dùng nhánh gốc đã chọn ở `finish.md` bước 6 (quy tắc có sẵn); R4 mặc định ref `master` local, ghi đè bằng `--base <ref>`.
20. **Ngưỡng 80 dòng** dùng lại ngưỡng Nhỏ theo diff mà người dùng đã duyệt ở request `workflow-trim-from-real-run` (ADR-0005 mục Cập nhật 2026-12-17); request này không đặt ngưỡng mới.

## Thiết kế

### Thay đổi theo file

| File | Thay đổi | AC |
|---|---|---|
| `core/skills/plan-execution/references/prompts/implementer.md` | R1: câu "trong vòng task, bước 5 thắng checklist và Definition of Done của skill domain"; R5: mục Definition of Done nằm ngoài brief ghi `remaining_risks`, vòng sửa không mở rộng | AC1.1, AC5.1 |
| `plugins/backend/agents/backend-implementer.md` | Bước 6: trong vòng task compile + test hẹp; ngoài vòng task build + test như cũ | AC1.2 |
| `plugins/backend/skills/backend-implement/references/checklist.md` | Mục "Build xanh": ngoại lệ vòng task, full build/suite về `finish.md` bước 4 | AC1.3 |
| `plugins/backend/skills/backend-migrate-architecture/SKILL.md`, `plugins/backend/skills/backend-refactor/SKILL.md` | Gọi từ vòng task: mỗi lô/bước compile + test hẹp + test kiến trúc; baseline và full suite ở bước đầu/cuối nhánh. Giữ `SKILL.md` trong trần `test/skill-size.lock.json` | AC1.4 |
| `core/skills/plan-execution/references/task-size.md` | Mục mới "Đường một lượt": điều kiện, đo `numstat`, hai ví dụ 80/81, về đường đầy đủ khi vượt | AC2.1, AC2.8 |
| `core/skills/plan-execution/references/task-loop.md` (và `task-loop-review.md` nếu mục review nằm ở đó) | Dòng trỏ tới "Đường một lượt"; bỏ task review/re-review cho task đạt; dòng ledger; R6: mục "Rà plan trước khi chạy" thêm soát quyết định ngỏ, gom vào thẻ Cách thực thi, `blocked` sau đó trả bằng `Ruling:`. Mỗi file ≤ 24.000 ký tự | AC2.2, AC6.1, AC6.2 |
| `core/skills/plan-execution/references/prompts/final-review.md` (hoặc prompt gộp) | Mục "Lượt gộp": `opus`, context sạch, tiêu chí review cuối + sweep, `--role final-review` | AC2.3, AC2.4 |
| `core/skills/plan-execution/references/self-review.md` | Bỏ bước 1 khi đã gộp; bước 5 có điều kiện; "Thứ tự sau bước sửa" (R3); "Biến thể bugfix" bỏ bước 1 cho bugfix cỡ nhỏ; bỏ `engineering-quality-auditor` khi diff không có code production | AC2.5, AC2.7, AC3.2 |
| `core/skills/plan-execution/references/finish.md` | Bước 4: dòng ledger `Suite: green <hash> — <lệnh> exit 0`; "Merge local theo khoá" và các dòng tóm tắt cùng nghĩa: bỏ suite khi `git merge-base --is-ancestor <nhánh gốc> HEAD` thoát 0 và commit sau hash chỉ đụng thư mục request; chỉ giữ `## Mục lục` khớp H2 | AC3.1, AC3.3 |
| `workflows/feature/WORKFLOW.md` (Bước 3), `workflows/feature/references/documents.md` | Thay đổi nhỏ: session chính tự ghi `requirement.md`, builder check giữ | AC2.6 |
| `workflows/bugfix/references/small.md`, `workflows/bugfix/references/commit.md` (nếu có merge), Evidence Bước 7 | Bugfix cỡ nhỏ: Bước 8 thêm tiêu chí sweep; `Suite: green` ghi vào Evidence | AC2.7, AC3.1, AC3.3 |
| `cli/lib/versions.mjs` | `planLock(current, previous, base)`, `lockDecision` truyền `base`, `main` đọc `git show <ref>:plugins/_versions.lock.json` (mặc định `master`, `--base <ref>`) | AC4.1–AC4.5 |
| `CLAUDE.md` | Dòng "Version gate" | AC4.6 |
| `test/content/<nn>-execution-weight-cut.pin.mjs` (mới), test `planLock` (thêm vào `test/contract/60-versions.contract.mjs` hoặc file builder tìm) | Pin R1, R2, R3, R5, R6; hành vi R4 | AC7.1 |
| Pin hiện có bị đổi nghĩa | Chỉ sửa khẳng định đổi nghĩa | AC7.2 |
| `core/.manifest.json`, `plugins/backend/.manifest.json`, `workflows/.manifest.json`, `plugins/_versions.lock.json` | Bump một lần rồi `--lock` | AC7.3 |
| `docs/decisions/0010-single-review-pass-for-single-task-changes.md` | ADR mới, Proposed | AC2.9 |

### Sơ đồ đường review

```text
Thay đổi nhỏ / plan một task
  -> implementer (test hẹp, không full suite)
  -> commit -> git diff --numstat <BASE>..HEAD
       ├─ <= 80 dòng production, trong Files, không nhạy cảm, không nhị phân
       │     -> một lượt gộp (opus, context sạch): final-review + sweep
       │     -> self-review: bước 2-4, bước 5 có điều kiện
       └─ vượt -> task review -> review cuối -> sweep riêng (đường đầy đủ, không làm lại phần đã xong)
  -> finish bước 4: full suite một lần -> ledger "Suite: green <hash>"
```

### R4 — hành vi `planLock`

| Trường hợp | Kết quả |
|---|---|
| Có `base`, plugin có trong `base`, hash đổi so với `previous`, version > version trong `base` | Cho (`next` = `current`) |
| Có `base`, hash đổi so với `previous`, version <= version trong `base` | Từ chối (`refused`, `next` giữ `previous`) |
| Có `base`, plugin không có trong `base` | Cho |
| Không có `base` | Luật cũ: từ chối khi hash đổi mà version bằng `previous` |
| Hash không đổi so với `previous` | Cho (như hiện nay) |

## Ảnh hưởng spec

- workflows: thêm R43, thêm R44, thêm R45
- projection: đổi R6
- evolution: đổi R1

(workflows/R43: vòng task chặn full suite domain, chặn phình phạm vi, gom câu hỏi chặn trước Task 1 (R1, R5, R6 của request). workflows/R44: đường một lượt review cho thay đổi một task, lượt gộp, bỏ quality auditor khi chỉ docs, session chính tự ghi `requirement.md` thay đổi nhỏ, bugfix cỡ nhỏ (R2); R21 không đổi vì luật cỡ task của ADR-0005 giữ nguyên. workflows/R45: full suite một lần mỗi nhánh, dòng `Suite: green`, bỏ lần trùng ở self-review và merge local (R3). projection/R6: `--lock` so version với lock nhánh gốc (R4). evolution/R1: bước 1 của self-review bỏ sau lượt gộp, bước 5 có điều kiện. Số R chốt lại ở bước gộp theo `finish.md` nếu phiên khác thêm trước; năng lực mới cần `spec.md` ở bước gộp: không có, cả ba năng lực đã có spec. Spec cập nhật ở bước gộp, không phải task của plan.)

## Ngoài phạm vi và anti-goal

- Ngoài phạm vi: chạy song song trong cùng một part; hook pre-commit của project người dùng; ca timing AC3.4 của contract 99 (`hook-copy-alias-brace`, phiên `n-nh-test-timing-hook-co`); giảm phần trước thực thi ngoài việc session chính tự ghi `requirement.md` cho thay đổi nhỏ; gộp script sổ sách; sửa `plugins/frontend`; đổi `result-check.mjs`, `ledger.mjs`, `check-request.mjs`, contract đầu ra; đổi luật cỡ task của ADR-0005; đo lại trên run mới (xem "Theo dõi sau merge").
- Anti-goal: bỏ hoặc gộp G1, G2, G3; hạ sàn an toàn (đường dẫn nhạy cảm, TDD `có`, `DB`, `CT`, `E2E`); bỏ hẳn lượt review độc lập cuối nhánh; bỏ full suite trước merge; đưa tên project, mã nội bộ hay đường dẫn máy của người dùng vào repo.

## Ràng buộc

- Tiếng Việt có dấu, UTF-8 không BOM, LF; mỗi lệnh Bash một lần gọi, không `&&`; đọc skill `aip-add-content` trước khi sửa `core/`, `plugins/`, `workflows/`.
- Mỗi file `task-loop*.md` của `plan-execution` ≤ 24.000 ký tự; `SKILL.md` trong trần `test/skill-size.lock.json`; chi tiết dài đặt ở `task-size.md`, `finish.md`, `self-review.md`.
- `description` skill không đổi (giữ `test/routing/rank1.lock.json`).
- Version gate: bump `core`, `backend`, `workflows` một lần ở task cuối, `npm run build`, rồi `node cli/lib/versions.mjs --lock`.
- `81-references.contract.mjs`: reference dài hơn 100 dòng giữ `## Mục lục` khớp H2.
- Không đưa tên project hay đường dẫn máy của người dùng vào repo.

## Kiểm thử

Kiểm thử: TDD. Pin viết đỏ trước trên nội dung hiện tại, rồi sửa nội dung cho xanh. Theo `AGENTS.md`: một hành vi một test ở tầng thấp nhất; pin chỉ token và câu ngắn để sửa văn phong không làm đỏ.

| AC | Tầng | Lệnh hoặc cách kiểm |
|---|---|---|
| AC1.1–AC1.4 | Pin nội dung | `node test/validate.mjs --only execution-weight-cut` (đọc `implementer.md`, `backend-implementer.md`, `checklist.md`, hai `SKILL.md`) |
| AC1.5 | Diff, grep | `git diff --stat <BASE>..HEAD -- plugins/frontend`; `grep -rniE "full suite\|full test" plugins/frontend/skills plugins/frontend/agents` |
| AC2.1, AC2.2, AC2.8 | Pin nội dung | cùng pin trên `task-size.md`, `task-loop*.md` (ví dụ 80/81 là ví dụ trong văn bản, không có code đo) |
| AC2.3 | Pin nội dung | cùng pin trên prompt lượt gộp |
| AC2.5, AC2.7 | Pin nội dung | cùng pin trên `self-review.md`, `small.md` |
| AC2.6 | Pin nội dung | cùng pin trên `workflows/feature/WORKFLOW.md`, `documents.md` |
| AC2.4, AC2.9 | Pin nội dung | cùng pin trên ADR-0010 và `design.md` |
| AC3.1–AC3.3 | Pin nội dung | cùng pin trên `finish.md`, `self-review.md`, `commit.md` |
| AC4.1–AC4.4 | Test hành vi | `node test/validate.mjs --only versions` (ca thêm vào test hiện có của `planLock`: base đã cao hơn thì cho; version bằng base thì từ chối; plugin không có trong base thì cho; không base thì luật cũ) |
| AC4.5 | Test hành vi | `main` trên repo tạm hoặc `git show` giả lập; nếu không kiểm được ở tầng này thì ghi `not_run` kèm lý do |
| AC4.6, AC5.1, AC6.1, AC6.2 | Pin nội dung | cùng pin trên `CLAUDE.md`, `implementer.md`, `task-loop.md` |
| AC7.1 | Pin | `node test/validate.mjs --only execution-weight-cut` |
| AC7.2 | Pin hiện có | `node test/validate.mjs --only <module bị chạm>` rồi `npm test` |
| AC7.3 | Build, version, lock | `npm run build`; `node cli/lib/versions.mjs --lock`; `node test/validate.mjs --build --only versions`; `node scripts/skill-size.mjs`; `node scripts/routing-score.mjs` |
| AC7.4 | Toàn bộ, cuối nhánh | `npm test`; `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-18-execution-weight-cut/` |
| AC7.5 | Diff | `git diff <BASE>..HEAD` lọc đường dẫn ổ đĩa |

## Để builder quyết

- Câu chữ, số `<nn>` của pin (số kế tiếp còn trống; `67-workflow-trim` là số cao nhất lúc viết, nên `68`), tên file test `planLock`.
- Lượt gộp mô tả bằng mục mới trong `prompts/final-review.md` hay prompt riêng; chữ cụ thể của dòng ledger lượt gộp.
- Có thêm ví dụ numstat vào `task-size.md` hay không (đề xuất có: 80 và 81 như AC2.1).
- Cách đọc trần ký tự `task-loop*.md` khi thêm chữ cho R2 và R6 (đặt chi tiết ở `task-size.md` nếu gần trần).

## Rủi ro và câu hỏi mở

- Lượt gộp phải mang tiêu chí của hai prompt; prompt dài có thể làm reviewer bỏ sót một nửa tiêu chí [Inference: dựa trên quan sát chung về LLM, chưa kiểm]. Giảm bằng pin kiểm cả hai nhóm token (`spec_verdict`, bug tái hiện được) trong prompt gộp.
- Sàn TDD `có` với plan một task (quyết định của agent 2) cần người duyệt chốt ở G1.
- [Unverified] Ngưỡng 80 dòng của đường một lượt dùng lại ngưỡng Nhỏ theo diff, lấy từ 12 task của một run.
- [giả định] Full suite ở run Java bị kéo bởi `backend-implement` và `backend-migrate-architecture`; chưa xem transcript. Nếu sai, R1 vẫn đúng về nội dung nhưng tiết kiệm có thể nhỏ hơn.
- [giả định] Phình phạm vi ở task 10.15 do plan ghi sẵn hoặc implementer tự thêm; R5 chỉ làm phần chắc chắn.
- R3 chỉ tin dòng `Suite: green` do session chính ghi; ledger bị sửa tay có thể làm bỏ suite oan [Inference]; giảm bằng điều kiện `--is-ancestor` và thiếu dòng thì chạy như cũ.
- R4 đổi luật `--lock` của mọi nhánh: hai nhánh cùng bump lên cùng một version thì lần `--lock` kế bị từ chối (đúng như luật cũ). Đọc lock nhánh gốc lỗi thì quay về luật cũ nên không mở thêm cửa.
- Repo này không có `project-knowledge/`; context lấy từ `CLAUDE.md`, `docs/specs/`, ADR và code. Không có `docs/contracts/`.
- Sau khi lập plan, `check-request.mjs` báo W9 (file test chưa tồn tại) là bình thường; W11 không áp vì ba năng lực đã có spec.

## Theo dõi sau merge

Việc đo hiệu quả không chặn đóng request; mục tiêu số là [giả định] chưa được người dùng xác nhận. Đo lại ở run kế tiếp sau merge.

| Chỉ số | Mốc execute-in-cli (feature + bugfix) | Mốc run Java 10.10 → 10.16 | Mục tiêu [giả định] |
|---|---|---|---|
| Số subagent | khoảng 15 + 4 | 7 implementer (kèm vòng sửa) + 6 review | đường một lượt: ≤ 6 cho feature, ≤ 2 cho bugfix cỡ nhỏ |
| Số lần full suite | đếm từ transcript ở lúc đo | ít nhất 10 (mỗi lần 3–5 phút) | 0 ở từng task; một lần mỗi nhánh, cộng lần chạy lại khi có commit sửa code |
| Thời gian | khoảng 10 phút mỗi full suite; tổng đo từ `events.jsonl` hoặc transcript | 3h41, review khoảng 60 phút | giảm theo số full suite và lượt review bỏ được |
| Số lần bump version | 5 (1.53.0 → 1.53.5) | không áp dụng | 1 mỗi nhánh |

Cách đo: số subagent và số lần full suite đếm từ transcript; thời gian từ `events.jsonl` cạnh `progress.md` (từ `Task 1: start` tới `Part: complete`); số bump từ `git log` của `.manifest.json`. Kết quả ghi vào `report.md` cùng thư mục hoặc request kế tiếp. Xem lại ngưỡng 80 khi số đo cho thấy lượt gộp bỏ sót lỗi mà task review từng bắt (cùng điều kiện xem lại của ADR-0010).

## Ruling trong lúc chạy (2026-12-18)

Chép từ ledger (git-ignore) để giữ trong nhánh.

- Cách chạy: người dùng chọn subagent mỗi task ở thẻ Cách thực thi.
- Task 6 sửa thêm `workflows/bugfix/WORKFLOW.md`: AC3.1 đặt dòng `Suite: green` ở Evidence Bước 7 của file này, plan bỏ sót.
- Task 2 (pin) không có task review riêng; review cuối toàn nhánh là lần đọc pin đầu tiên và bắt được một ca xanh giả (AC1.4 sau commit rút gọn), đã sửa ở vòng sửa review cuối.
- AC1.5: `grep` ra `plugins/frontend/skills/frontend-migrate-architecture/SKILL.md:139`, là cổng G5 cuối migrate (full suite một lần cuối nhánh), không phải mỗi task; `plugins/frontend` không sửa theo design. Cổng G3 "tsc + test + build sau mỗi lô" của skill đó và bước build của `frontend-implementer` là follow-up.
- AC3.3: `finish.md` dùng `git merge-base --is-ancestor <nhánh gốc> <nhánh feature>`; chữ AC ghi `<nhánh gốc> HEAD`, mà lúc merge HEAD là nhánh gốc nên lệnh theo chữ AC luôn thoát 0. Người dùng duyệt đổi chữ AC3.3, AC2.5 (không tính Ruling khởi động), AC1.5 (full suite mỗi task) và AC7.4 (chấp nhận W7 của AC kiểm bằng lệnh) ở G3.
- Commit rút gọn `b9eb2e5d` sửa ba file ngoài `**Files:**` của Task 7 chỉ để giữ trần skill-size (trần chỉ được hạ).
- Đo trên chính nhánh này: `node cli/lib/versions.mjs --lock` chạy lần hai sau khi nội dung đổi mà không đòi bump thêm (chạy lại: `node cli/lib/versions.mjs --lock`).

## Minor đã phân loại (2026-12-18)

- `versions.mjs` lặng lẽ về luật cũ khi không đọc được lock nhánh gốc hoặc `--base` thiếu giá trị — task 1 — sửa ngay (đã sửa 6bac7111)
- `--base` bắt đầu bằng `-` thành option của `git show` (audit, CWE-88) — task 1 — sửa ngay (đã sửa 6bac7111)
- `docs/architecture.md`, `README.md`, `README_VI.md` còn mô tả luật lock cũ — task 1 — sửa ngay (đã sửa b3189e58)
- `semverGt` không xử lý pre-release — task 1 — bỏ (contract ép `X.Y.Z`, sai thì chặt hơn)
