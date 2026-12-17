# Thiết kế: Cắt phần dư của workflow feature dựa trên một run thật

- Ngày: 2026-12-17
- Trạng thái: in-progress — nhánh feature/workflow-trim-from-real-run
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Một feature chạy `workflow-feature` ở project khác có plan 12 task và chạy khoảng 113 phút cả phiên điều phối (khoảng 36 phút trước thực thi, khoảng 77 phút thực thi). Người dùng thấy mỗi task nhỏ đều qua brief, báo cáo và review. Số đo (ledger, artifact, git, transcript của run đó; token quy đổi theo trọng số cache là [Inference]): phiên điều phối 59% token với 235 lượt mỗi lượt khoảng 290k context; review từng task 25%; implementer 16%; 10 trong 12 task qua review riêng, trong đó 4 task không có finding trong phạm vi (diff 16–68 dòng) và 3 task bắt lỗi thật (diff 161–435 dòng).

Goal: chạy ngắn hơn đo được, không mất lỗi thật mà review từng task hiện bắt được. Goal phụ: plan có ít task hơn từ gốc. Non-goal: bàn giao phiên sau G2 và gộp script sổ sách (phiên Giảm token aip giữ); phần sau thực thi (review cuối, kết thúc nhánh, G3). Anti-goal và ràng buộc: xem các mục bên dưới.

Nguồn số liệu ẩn danh: `brief.md` cùng thư mục. Chỉ một run làm dữ liệu; mọi kết luận tổng quát là [Unverified].

## Quyết định đã chốt

Của người dùng (ở bước làm rõ và duyệt brief):

1. **Hướng A cộng B cùng đề xuất 2.** A: cắt theo diff và giới hạn đầu ra reviewer (đề xuất 1 và 4). B: nguyên tắc cỡ task tối thiểu cho plan. Đề xuất 2: mở rộng "Gom task nhỏ". Loại hướng C.
2. Kiểm thử: TDD (test pin nội dung theo kiểu `test/content/*.pin.mjs` của repo).
3. Không tách part; một plan gốc.
4. Lệnh kiểm của repo là `npm test`; không ghi `project-knowledge/quality-bar.md` (repo này không có thư mục `project-knowledge/`).
5. Cỡ việc: dự án. Phạm vi `code-be` (CLI Node, không FE, không đổi schema).
6. Đề xuất 1 đi ngược ADR-0005; người dùng duyệt ngày 2026-12-17 ("làm luôn đề xuất 1 và 4") và ADR-0005 cập nhật bằng mục `## Cập nhật 2026-12-17`, giữ `Accepted`.
7. Đề xuất 3 và 5 ngoài phạm vi (phiên Giảm token aip giữ).
8. Mục tiêu chính là thời gian chờ; mọi kết luận từ một run chỉ là dữ liệu, ghi [Unverified].
9. Tiêu chí "dư": không bắt được lỗi thật và không phải cổng người dùng hay sàn an toàn.
10. **Cụm gom (đề xuất 2) chỉ gồm task TDD hiệu lực `không` và không thuộc sàn** (không đường dẫn nhạy cảm). Task TDD `có` hoặc chạm đường dẫn nhạy cảm không vào cụm, vẫn review từng task như ADR-0005.
11. **Version:** `core`, `engineering`, `workflows` mỗi manifest tăng đúng một mức minor, rồi `node cli/lib/versions.mjs --lock`.
12. **"Tầng"** là lớp kiến trúc (domain, application, adapter; phía FE: hook, store, container); không xác định được thì coi là khác tầng, không gom.

### Các hướng đã cân nhắc

- **A. Cắt theo diff và đầu ra reviewer (đề xuất 1 và 4).** Chọn. Đánh đổi: tiết kiệm khoảng 15% token quy đổi [Inference] nhưng ngưỡng 80 dòng chỉ dựa trên 12 task [Unverified]; lỗi ở task cỡ Nhỏ chỉ bị bắt ở review cuối.
- **B. Giảm số task từ plan.** Chọn, cùng đề xuất 2. Đánh đổi: task lớn hơn thì mỗi review khó hơn và `Ước lượng` nhỏ mất ý nghĩa; chưa có dữ liệu cho cỡ tối ưu.
- **C. Chạy inline hoặc part subagent mặc định cho plan `không viết test`, bỏ hẳn review từng task.** Loại: mất 3 lỗi thật mà review từng task bắt được trong run (sắp xếp sai, header không tới client, lỗi 4xx tải thành file); review cuối có bắt được hay không chưa kiểm [Unverified]; đi ngược sàn an toàn.

### Quyết định của agent

Người dùng duyệt design là duyệt cả các quyết định này; nổi bật ở G1: 2 (khoá `mọi task`), 3 (hai nấc), 6 (dạng ngắn) vì có thể đổi nghĩa AC.

1. **Ngưỡng dòng 80 chỉ áp cho nhóm mới** (`BE`/`FE-INT` TDD hiệu lực `không`). `FE-UI`, `TOOLING`, `DOCS` giữ điều kiện cũ (không quá 5 file production, không trần dòng) để không đổi ADR-0005 ngoài phần được duyệt.
2. **Khoá `Review từng task`:** `mọi task` không có cỡ Nhỏ (kể cả theo diff) và không gom cụm, mỗi task review riêng. `chỉ cuối` giữ nghĩa cũ: không xét bốn điều kiện nên không áp trần 80 dòng (đối chiếu sau commit vẫn chỉ kiểm file ngoài `**Files:**` và đường dẫn nhạy cảm). Lý do: khoá do người dùng đặt ở `quality-bar.md`, request này không đổi nghĩa khoá.
3. **Cỡ Nhỏ theo diff xếp hai nấc.** Trước khi làm: theo `Kind`, TDD hiệu lực, số file production và đường dẫn nhạy cảm đọc từ `**Files:**`. Sau commit (bước đối chiếu): tổng dòng thêm cộng xoá của file production từ `git diff --numstat <BASE>..HEAD` không quá 80; vượt thì nâng Lớn và giao task review thường ngay. Dòng đổi chỉ kiểm ở nấc sau commit vì plan không có trường ước lượng dòng.
4. **"File production" là file không thuộc dòng `Test:` của `**Files:**`**; dòng đổi = tổng cột thêm cộng cột xoá của `git diff --numstat <BASE>..HEAD` các file production, BASE lấy từ `Task <n>: start` của ledger. File nhị phân (numstat in `-`) coi là vượt ngưỡng và nâng lên Lớn. [Unverified] numstat in `-` cho file nhị phân là hành vi git; builder kiểm một lần khi viết `task-size.md`.
5. **Không đổi dòng ledger.** Task Nhỏ theo diff dùng đúng dòng `Task <n>: complete (commits <a>..<b>, review cuối — cỡ nhỏ)` đã có; `ledger.mjs` không đổi.
6. **Dạng ngắn của task review** chỉ khi `spec_verdict: compliant` và không có finding trong phạm vi; "trong phạm vi" theo mục "Nhận review" của `task-loop.md`. Finding ngoài AC không kéo `spec_verdict` khỏi `compliant`; session chính vẫn xác nhận lại nhãn phạm vi theo quy tắc sẵn có; có finding trong phạm vi thì reviewer trả dạng đầy đủ. `findings` giữ finding ngoài AC theo định dạng thường (vẫn có `location`, `evidence`); `assumption_review[]` bắt buộc khi báo cáo implementer có giả định. Reviewer đã chạy một lệnh test hẹp thì ghi đúng một mục `validation` (không có evidence thì không tuyên bố kết quả). `ac_walkthrough` và `commands_run` không phải khoá nào trong contract, `result-check.mjs` hay prompt hiện có (xem "Kiểm `result-check.mjs`"); prompt chỉ cấm reviewer trả chúng ở dạng ngắn.
7. **Cụm gom** giữ cơ chế của "Gom task nhỏ" hiện có (một review, ledger từng task) nhưng giao từng task và đo sau mỗi commit (sửa sau review cuối: bỏ "cùng khuôn" và "giao một lần"); chỉ mở rộng điều kiện thành cụm theo quyết định đã chốt 10 và 12. Cụm đo dòng thực tế sau mỗi commit; vượt 150 thì đóng cụm tại task vừa commit và review ngay. Cụm toàn task Nhỏ không review cụm (chỉ review cuối); cụm có task Lớn (không thuộc sàn) có một lần task review ở task cuối cụm. Vì cụm không có task TDD `có`, không cần chốt cách báo `tdd.red`/`tdd.green` cho cụm.
8. **ADR:** cập nhật ADR-0005, không tạo ADR mới (quyết định đã có chỗ; theo yêu cầu của người dùng).
9. **BASE của các AC dùng `git diff <BASE>..HEAD`** (AC3.5, AC4.2, AC6.5) lấy từ dòng `Task 1: start (base …)` của ledger lúc bắt đầu thực thi, sau khi người dùng báo nhánh `claude/token-diet-dfaa95` đã merge vào `master`.
10. **AC6.4 kiểm ở cuối nhánh**, sau khi pin mới tồn tại; W9 báo giữa chừng khi lập plan là bình thường, không tính vào AC6.4.
11. **Mức bump minor** (quyết định đã chốt 11) theo tiền lệ request 2026-12-15; cả `workflows` vì `workflows/feature/references/task-loop.md` nhắc cỡ task và nằm trong nội dung chiếu của plugin đó.
12. **Số R của spec sống:** `workflows` đổi R21, thêm R41 và R42; số chốt lại ở bước gộp nếu phiên khác thêm trước.

## Thiết kế

### Kiểm `result-check.mjs` và contract (bắt buộc theo yêu cầu)

Kết quả: không phải đổi `core/skills/plan-execution/scripts/result-check.mjs`, `core/principles/workflow-output-contract.md`, `backend-reviewer.md` hay `frontend-reviewer.md`.

Luật `result-check.mjs --role task-review` (đọc từ `checkAgentResult`, dòng 318–358) và dạng ngắn:

| Luật | Đòi gì ở vai `task-review` | Dạng ngắn |
|---|---|---|
| `status-valid` | `status` ∈ `completed` / `failed` / `blocked` | có `status: completed` |
| `finding-location-evidence` | mỗi finding có `location` và `evidence` | chỉ finding ngoài AC, đủ hai trường |
| `completed-no-failed-validation` | `completed` thì không có `validation` mang `status: failed` | không có `validation` hoặc không failed |
| `spec-verdict-findings` | có khoá `spec_verdict` và `findings` (được `[]`) | có cả hai |
| `assumption-review-count` | số mục `assumption_review` bằng số giả định của báo cáo implementer (cần `--implementer-report`) | có, đủ số mục |
| `blocked-questions` | `blocked` cần `questions` | không áp (dạng ngắn chỉ cho `compliant`) |

`changes-in-files`, `tdd-required`, `assumptions-key` không áp cho vai reviewer. Contract (bảng "Khoá bỏ được") bắt buộc `status`, `summary` ở mọi vai; script không kiểm `summary` nhưng dạng ngắn giữ nó. Hai trường `ac_walkthrough` và `commands_run` không có trong `core/`, `plugins/`, `workflows/` hay `test/` (tìm bằng Grep trên toàn repo trừ `brief.md`); [Inference] là trường reviewer của run đó tự thêm, không luật nào đòi. Giới hạn 4.000 ký tự là chỉ dẫn trong prompt, không có luật máy kiểm (xem "Rủi ro").

### Spike giả định (đã chạy)

Giả định "dạng ngắn không làm `result-check.mjs` báo violation" được kiểm bằng hai báo cáo tạm ngoài repo (thư mục scratchpad của phiên):

- Mẫu ngắn có 2 mục `assumption_review` và báo cáo implementer có 2 giả định: `node core/skills/plan-execution/scripts/result-check.mjs <short.md> --role task-review --implementer-report <impl2.md>` → `{"ok":true,"violations":[],"not_run":[]}`, exit 0.
- Cùng mẫu với báo cáo implementer có `assumptions: []`: exit 1, `assumption-review-count` ("assumption_review có 2 mục, báo cáo implementer có 0 giả định"). Xác nhận luật vẫn bắt lệch số mục.

Pin AC3.4 chạy lại đúng hai tình huống này trên khối mẫu lấy từ `task-review.md`.

### Thay đổi theo file

Mọi dòng đổi theo mục này đọc lại vị trí sau khi nhánh `claude/token-diet-dfaa95` merge (xem "Thứ tự và ràng buộc").

| File | Thay đổi | AC |
|---|---|---|
| `core/skills/plan-execution/references/task-loop.md` (mục "Cỡ task và review từng task", "Gom task nhỏ") | Thêm dòng `- **Nhỏ theo diff**`; sửa dòng `- **Lớn**` thành `BE`/`FE-INT` ngoài Nhỏ theo diff, `DB`, `CT`, `E2E`, TDD `có`, đường dẫn nhạy cảm; khối "Đối chiếu sau commit" thêm một dòng trỏ bước đo dòng ở `task-size.md`; "Gom task nhỏ" đổi điều kiện cụm (cùng part, `Kind`, tầng, TDD `không`, không thuộc sàn, ≤ 150 dòng), bỏ câu về cụm có task Lớn thuộc sàn, nêu `mọi task` không gom. Giữ ngắn, chi tiết đặt ở `task-size.md` vì trần 24.000 ký tự mỗi file | AC1.1–AC1.6, AC2.1–AC2.5 |
| `core/skills/plan-execution/references/task-size.md` | Bảng điều kiện thêm hàng cho nhóm `BE`/`FE-INT` (3 file production, TDD `không`); mục "Đối chiếu diff sau commit" thêm bước `git diff --numstat <BASE>..HEAD`, định nghĩa file production, ngưỡng 80, nhị phân; thêm đoạn ngắn về cụm gom, cách đo cụm và nghĩa "tầng" | AC1.8, AC2.x |
| `core/skills/plan-execution/SKILL.md` | Hàng "Task nhỏ, bỏ review cho nhanh" của bảng "Dấu hiệu đang tự biện minh": thay "Task `BE`, `DB`, `CT`, `FE-INT`, `E2E` hoặc `**TDD:** có` luôn review" bằng danh sách mới (`DB`, `CT`, `E2E`, TDD `có` luôn review; `BE`/`FE-INT` chỉ Nhỏ khi đủ điều kiện theo diff); không chứa `DOCS`; số hàng bảng không đổi | AC1.7 |
| `workflows/feature/references/task-loop.md` | Câu "Task cỡ Nhỏ (…)" thêm nhóm theo diff; vẫn giữ nguyên văn đoạn mà pin `66-token-budget` kiểm (`FE-UI`/`TOOLING`/`DOCS`) | AC1.7 |
| `core/skills/plan-execution/references/prompts/task-review.md` | Bước 1 nêu tên `git diff` và `git show` là lệnh không chạy lại khi package đã có diff; thêm mục "Dạng ngắn" (điều kiện, khoá, trần 4.000 ký tự, không `ac_walkthrough`/`commands_run`) kèm một khối mẫu `agent_result` ngắn; giữ câu "Trả khối agent_result theo mục Agent result và Khoá bỏ được" | AC3.1–AC3.4 |
| `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` | Mục "Độ mịn task": thêm một gạch đầu cho nguyên tắc cỡ task tối thiểu; không thêm H2 nên mục lục không đổi | AC4.1 |
| `plugins/engineering/skills/engineering-plan-writing/SKILL.md` | Bước 4 (chia task) thêm một câu trỏ tới mục "Độ mịn task"; không đổi `description` | AC4.1 |
| `docs/decisions/0005-small-task-skips-per-task-review.md` | Thêm `## Cập nhật 2026-12-17` ở cuối, theo mẫu mục 2026-12-15 | AC5.1, AC5.2 |
| `test/content/<nn>-workflow-trim.pin.mjs` (mới) | Pin AC1–AC5 | AC6.1 |
| `test/content/48-enrich-core.pin.mjs`, `63-tdd-gate.pin.mjs`, `66-token-budget.pin.mjs` | Chỉ sửa khẳng định đổi nghĩa (nếu có) | AC6.2 |
| `core/.manifest.json`, `plugins/engineering/.manifest.json`, `workflows/.manifest.json`, `plugins/_versions.lock.json` | Bump rồi `node cli/lib/versions.mjs --lock` | AC6.3 |

Mẫu dòng định nghĩa mới (nội dung ý, builder chọn câu chữ): "**Nhỏ theo diff** khi đủ cả bốn: (1) `Kind` là `BE` hoặc `FE-INT`; (2) TDD hiệu lực `không`; (3) không quá 3 file production; (4) `**Files:**` không có đường dẫn nhạy cảm và task không đổi contract API hay schema. Nấc sau commit (đối chiếu): tổng dòng thêm cộng xoá của file production không quá 80, nếu không thì nâng Lớn."

Mẫu khối ngắn trong `task-review.md`:

```yaml
agent_result:
  status: completed
  summary: "Diff khớp brief và AC; không có finding trong phạm vi."
  spec_verdict: compliant
  findings: []
  assumption_review: []   # đủ mỗi giả định của báo cáo implementer một mục
```

Quy tắc plan (R4), ý để builder viết: task `BE`/`FE-INT` liền kề, cùng tầng, ước lượng tổng dưới khoảng 70 dòng đổi thì viết thành một task; trần 30 phút và 5 file production của mục đó vẫn áp. Số 70 thấp hơn ngưỡng 80 của Nhỏ theo diff, nên task gộp theo nguyên tắc này vẫn nằm trong cỡ Nhỏ khi TDD `không`.

### Thứ tự và ràng buộc

Nhánh tích hợp `claude/token-diet-dfaa95` của phiên khác đang tách `core/skills/plan-execution/references/task-loop.md` thành bốn file (mỗi file ≤ 24.000 ký tự), đổi con trỏ trong `SKILL.md` rồi bump core. Trạng thái đọc lúc viết design (nhánh chưa merge, part `06-release` đang làm) [Unverified: nhánh còn đổi]: `task-loop.md` còn giữ mục "Cỡ task và review từng task" và "Gom task nhỏ"; nhánh có thêm `test/task-loop-text.mjs` ghép bốn file lại để pin đọc; nhánh sửa `SKILL.md`, `workflows/feature/references/task-loop.md`, `engineering-plan-writing/SKILL.md` (cắt `description`) và các pin `48`, `63`, `66`.

- Các task sửa `task-loop.md`, `SKILL.md` của `plan-execution`, `workflows/feature/references/task-loop.md`, `engineering-plan-writing/SKILL.md` và các pin `48`, `63`, `66` chỉ bắt đầu sau khi nhánh đó merge vào `master`. Các file nhánh đó không đụng (`task-size.md`, `prompts/task-review.md`, ADR-0005) không bị ràng buộc cứng, nhưng pin dùng chung với file bị đụng nên plan xếp chúng cùng nhóm sau merge.
- Vị trí đoạn cần sửa phải đọc lại sau merge: số dòng, tên file chứa mục có thể đổi. Pin mới đọc task-loop qua helper `taskLoopText()` của `test/task-loop-text.mjs` nếu còn sau merge, không thì đọc đúng file chứa mục.
- Thêm chữ phải giữ file chứa mục cỡ task ≤ 24.000 ký tự và `SKILL.md` trong trần của khoá kích thước mà nhánh đó thêm (`test/skill-size.lock.json`) [Unverified: số trần đọc lúc merge]. Chi tiết dài đặt ở `task-size.md` (hiện khoảng 2.600 ký tự).
- Version và `plugins/_versions.lock.json` bump sau cùng, sau mọi commit đổi nội dung, mỗi manifest tăng đúng một mức minor tính từ số hiện có trên `master` sau merge (số hiện tại: `core` 1.50.3, `engineering` 2.21.4, `workflows` 3.25.0).

## Ảnh hưởng spec

- workflows: đổi R21, thêm R41, thêm R42

(workflows/R21: cỡ Nhỏ thêm nhóm `BE`/`FE-INT` TDD `không` theo diff, đối chiếu dòng đổi, mở rộng điều kiện gom cụm (chỉ task TDD `không`, không thuộc sàn; `mọi task` không gom). R41: dạng ngắn của task review, trần 4.000 ký tự, không chạy lại `git diff`/`git show`, vẫn đạt `result-check.mjs`. R42: nguyên tắc cỡ task tối thiểu của plan ở `engineering-plan-writing`. R30 không đổi: khoá bắt buộc của vai task-review giữ nguyên. Spec cập nhật ở bước gộp theo `finish.md`, không phải task của plan.)

## Ngoài phạm vi và anti-goal

- Ngoài phạm vi: đề xuất 3 (bàn giao phiên sau G2) và 5 (gộp script sổ sách), vì phiên Giảm token aip giữ; đổi `result-check.mjs`, `ledger.mjs`, `task-brief.mjs`, `review-package.mjs`, `check-request.mjs`, contract đầu ra, agent reviewer; thêm luật máy kiểm trần 4.000 ký tự hoặc script đo dòng đổi; đo lại trên run mới (xem "Theo dõi sau merge"); phần sau thực thi (review cuối, kết thúc nhánh, G3).
- Anti-goal: bỏ hoặc gộp G1, G2, G3; hạ sàn an toàn (đường dẫn nhạy cảm, TDD `có`); bỏ review cuối toàn nhánh; thêm trường vào plan hoặc cảnh báo mới vào `check-request.mjs` (ADR-0005); đưa tên project, mã nội bộ hay đường dẫn máy của người dùng vào repo.

## Ràng buộc

- Tiếng Việt có dấu, UTF-8 không BOM, LF; mỗi lệnh Bash một lần gọi, không `&&`; đọc skill `aip-add-content` trước khi sửa `core/`, `plugins/`, `workflows/`.
- Version gate của repo: đổi nội dung chiếu thì bump `.manifest.json` rồi `node cli/lib/versions.mjs --lock` sau `npm run build`; `description` skill không đổi để `test/routing/rank1.lock.json` không đổi.
- `81-references.contract.mjs`: `SKILL.md` và `task-loop.md` của `plan-execution` cùng trỏ `task-size.md`; reference dài hơn 100 dòng có `## Mục lục` khớp các H2.
- Ràng buộc thứ tự với nhánh Giảm token: xem "Thứ tự và ràng buộc".

## Kiểm thử

Kiểm thử: TDD. Pin viết đỏ trước trên nội dung hiện tại, rồi sửa nội dung cho xanh. Theo `AGENTS.md`: một hành vi một test ở tầng thấp nhất; pin chỉ token và câu ngắn để sửa văn phong không làm đỏ.

| AC | Tầng | Lệnh hoặc cách kiểm |
|---|---|---|
| AC1.1, AC1.2, AC1.7, AC1.8 | Pin nội dung | `node test/validate.mjs --only workflow-trim` (đọc `task-loop*.md`, `task-size.md`, `SKILL.md`, `workflows/feature/references/task-loop.md`) |
| AC1.3–AC1.5, AC2.1–AC2.5 | Pin nội dung | cùng pin: quy tắc nằm trong văn bản (ví dụ 45 + 35 và 46 + 35 là ví dụ trong `task-size.md`); không có code đo để test hành vi |
| AC1.6 | Pin nội dung | cùng pin, hai ca: `mọi task` (không có cỡ Nhỏ, không gom, mỗi task review riêng) và `chỉ cuối` (không xét bốn điều kiện, không áp trần 80 dòng) |
| AC3.1–AC3.3 | Pin nội dung | cùng pin trên `prompts/task-review.md` |
| AC3.4 | Test hành vi | cùng pin trích khối mẫu từ `task-review.md`, ghi file tạm, chạy `result-check.mjs` thật (hai tình huống của spike) |
| AC3.5, AC4.2 | Diff | `git diff --stat <BASE>..HEAD -- <đường dẫn>` ở review cuối; không viết test "không có cảnh báo mới" vì sẽ đỏ oan khi request khác thêm cảnh báo |
| AC4.1 | Pin nội dung | cùng pin trên `plan-structure.md` và `SKILL.md` của `engineering-plan-writing` |
| AC5.1, AC5.2 | Pin nội dung | cùng pin trên ADR-0005 |
| AC6.2 | Pin hiện có | `node test/validate.mjs --only enrich-core`, `--only tdd-gate`, `--only token-budget`, `--only references` |
| AC6.3 | Build, version, lock | `npm run build`; `node cli/lib/versions.mjs --lock`; `node test/validate.mjs --build --only versions` |
| AC6.4 | Toàn bộ, cuối nhánh sau khi pin mới tồn tại | `npm test`; `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-17-workflow-trim-from-real-run/` |
| AC6.5 | Diff | `git diff <BASE>..HEAD` lọc đường dẫn ổ đĩa |
| AC7.1 | Lịch sử git | `git log --oneline -- core/skills/plan-execution/references/task-loop.md` |

## Để builder quyết

- Câu chữ cụ thể của các dòng định nghĩa, hàng bảng và mẫu khối ngắn, miễn giữ token mà AC đòi và các pin hiện có (`48-enrich-core` kiểm dòng `- **Nhỏ**` có `FE-UI`/`TOOLING`/`DOCS`, dòng `- **Lớn**` có `BE`, `DB`, `CT`, `FE-INT`, `E2E` và không có `DOCS`; `66-token-budget` kiểm hàng SKILL "Task nhỏ" không chứa `DOCS` và câu ngoặc của `workflows/feature/references/task-loop.md`).
- Số `<nn>` của pin mới (66 là số cao nhất hiện có ở `master`; chọn số kế tiếp còn trống sau merge) và cách trích khối mẫu từ `task-review.md`.
- Cụm gom (đã sửa sau review cuối: giao từng task, mỗi task một báo cáo implementer, đo sau mỗi commit, một review ở cuối cụm): `result-check.mjs --implementer-report` nhận một file, nên báo cáo cho review cụm gộp giả định của mọi task trong cụm để số `assumption_review` khớp; chưa ghi riêng ở `task-size.md`.
- Có thêm ví dụ numstat vào `task-size.md` hay không (đề xuất có: hai ví dụ 80 và 81 dòng).

## Rủi ro và câu hỏi mở

- [Unverified] Ngưỡng 80 và 150 dòng chỉ lấy từ 12 task của một run; chưa biết có khái quát hoá. ADR-0005 mục mới ghi rõ điều này.
- Lỗi logic ở task `BE`/`FE-INT` cỡ Nhỏ chỉ lộ ở review cuối. Giảm bằng ngưỡng 3 file, 80 dòng, đối chiếu sau commit và dòng ledger `review cuối — cỡ nhỏ`; `prompts/final-review.md` đã bảo reviewer đọc kỹ diff task ghi `cỡ nhỏ` và không đổi ở request này. Task `BE` TDD `không` không có test mới, nên review cuối là chỗ duy nhất đọc logic đó [Inference].
- Dòng đổi do session chính cộng tay từ `numstat`, không có script; sai số học có thể xếp nhầm cỡ [Inference]. Ví dụ trong `task-size.md` giảm rủi ro này; script đo là việc tuỳ chọn sau.
- Trần 4.000 ký tự chỉ là chỉ dẫn prompt; reviewer có thể vượt mà `result-check.mjs` không báo. Nếu run sau cho thấy vượt, thêm luật độ dài là request riêng.
- Đề xuất 2 chỉ tác động lên task TDD `không` ngoài sàn mà vẫn cỡ Lớn (vd `BE` 4–5 file production, hoặc vượt 80 dòng): phạm vi hẹp hơn đề xuất gốc của brief, nên mức tiết kiệm của đề xuất 2 có thể nhỏ [Inference]; đo ở "Theo dõi sau merge".
- Nhánh `claude/token-diet-dfaa95` còn đổi: vị trí mục, số trần ký tự và helper pin có thể khác lúc merge; số version cũng đổi theo.
- Repo này không có `project-knowledge/`; context lấy từ `CLAUDE.md`, `docs/specs/`, ADR và code. Không có `docs/contracts/`.
- Sau khi lập plan, `check-request.mjs` báo W9 (file test chưa tồn tại) là bình thường; W11 không áp vì `workflows` đã có spec.

## Theo dõi sau merge

Việc đo hiệu quả không chặn đóng request. Mốc run này (12 task): khoảng 235 lượt phiên điều phối (≈ 19,6 lượt mỗi task), khoảng 77 phút thực thi, 10 trong 12 task qua review riêng.

| Chỉ số | Mốc | Cách đo | Ngưỡng đạt |
|---|---|---|---|
| Lượt điều phối mỗi task | ≈ 19,6 | số lượt phiên điều phối chia số task của run mới; nguồn transcript, công cụ đo chưa chốt [Unverified] | giảm ít nhất 20% (≈ 15,7 hoặc thấp hơn) [giả định] |
| Review mỗi task | 10 trên 12 task | `node scripts/ledger-metrics.mjs --project <dir> --label <nhãn> --anon` (số vòng review, ruling, minor; số nền ở `docs/requests/2026-11-11-skill-enrichment-from-usage/research/baseline.json`) | thấp hơn mốc; không có finding nặng ở review cuối đến từ task cỡ Nhỏ |
| Thời gian thực thi | khoảng 77 phút | từ `ts` dòng `Task 1: start` đến `Part: complete` trong `events.jsonl` cạnh `progress.md`; cách đo thời gian chờ thật còn mở | giảm so với mốc, chuẩn hoá theo số task |

Kết quả ghi vào `report.md` cùng thư mục request này hoặc request kế tiếp. Xem lại ngưỡng 80 và 150 khi số nền cho thấy task cỡ Nhỏ theo diff sinh finding nặng ở review cuối (cùng điều kiện xem lại của ADR-0005).

## Minor đã phân loại (2026-12-17)

- pin ghim ví dụ 155 ở task-size, F3/F5 đã sửa cùng vòng — task 1 — bỏ: đã xử lý trong vòng sửa 1 của Task 1, không còn nội dung mở
- cụm gom không đối chiếu file ngoài Files hay đường dẫn nhạy cảm sau commit của từng task Lớn trong cụm — task 2 — gộp follow-up F1 (cụm gom: đối chiếu sau commit): đổi hành vi, cần người dùng quyết
- task trong cụm mở bị nâng Lớn vì vượt 80 dòng: review riêng ngay hay ở lại cụm chưa được nói rõ — task 2 — gộp follow-up F1 (cụm gom: đối chiếu sau commit)
- cụm gom không đòi task trong cụm là cỡ Nhỏ nên Lớn không TDD (E2E) cũng vào cụm theo AC2.1; AC1.2 và AC2.1 cần người dùng xác nhận có loại E2E khỏi cụm không — task 2 — gộp follow-up F1 (cụm gom: đối chiếu sau commit)
- dạng ngắn của task review liệt kê khoá đóng, không nhắc `questions[]` và `declined_to_judge[]` khi không rỗng (chạm chữ AC3.1) — task 4 — gộp follow-up F2 (task review dạng ngắn: khoá kèm theo): cần người dùng quyết chữ AC3.1
- ca pin AC6.5 khớp `s:` + `//` của URL, ca AC6.4 phụ thuộc thư mục request còn tồn tại, ca AC6.1 chỉ đếm chuỗi tên trong source — task 1 — gộp follow-up F3 (pin workflow-trim: độ giòn)
