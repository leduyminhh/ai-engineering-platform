# Cắt phần dư của workflow feature Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** `plan-execution`, `engineering-plan-writing` và ADR-0005 cho phép task `BE`/`FE-INT` nhỏ bỏ review từng task theo diff, gom cụm task liền kề, trả review dạng ngắn khi sạch và viết plan ít task hơn, mà không hạ sàn an toàn.
**Architecture:** nội dung skill là văn bản; mỗi quy tắc được pin bằng một file test nội dung mới `workflow-trim`, viết đỏ trước (Task 1) rồi sửa nội dung cho xanh (Task 2–6); pin hiện có chỉ sửa đúng khẳng định đổi nghĩa (Task 7); bump version và lock cuối cùng (Task 8).
**Tech Stack:** Markdown tiếng Việt, Node ESM thuần (`test/content/*.pin.mjs`, `node test/validate.mjs --only <substr>`), `scripts/result-check.mjs`.
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** requirement.md

Đường dẫn tính từ gốc repo `ai-engineering-platform`. Plan này **chỉ chạy sau khi nhánh `claude/token-diet-dfaa95` merge vào `master`** và người dùng báo đã merge (AC7.1): nhánh đó tách `task-loop.md` thành bốn file và đổi `SKILL.md`, nên mọi vị trí đoạn dưới đây phải đọc lại sau merge. `task-loop.md` trong plan là tên file hiện tại; sau merge là file chứa mục "Cỡ task và review từng task" hoặc "Gom task nhỏ" (pin đọc qua `taskLoopText()` của `test/task-loop-text.mjs` nếu helper còn). Số `67` của pin mới là [giả định]: chọn số kế tiếp còn trống sau merge.

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `test/content/67-workflow-trim.pin.mjs` | pin AC1–AC5 (token, câu ngắn, hai tình huống `result-check.mjs` thật) | Task 1 |
| `core/skills/plan-execution/references/task-loop.md` | mục "Cỡ task và review từng task" (dòng `Nhỏ theo diff`, dòng `Lớn`, đối chiếu sau commit, khoá `Review từng task`) và "Gom task nhỏ" (cụm ≤ 150 dòng) | Task 2 |
| `core/skills/plan-execution/references/task-size.md` | bảng điều kiện nhóm `BE`/`FE-INT`, bước `git diff --numstat`, file production, nhị phân, ví dụ 45 + 35 và 46 + 35, cách đo cụm | Task 2 |
| `core/skills/plan-execution/SKILL.md` | hàng "Task nhỏ, bỏ review cho nhanh" của bảng "Dấu hiệu đang tự biện minh" | Task 3 |
| `workflows/feature/references/task-loop.md` | câu "Task cỡ Nhỏ (…)" thêm nhóm theo diff | Task 3 |
| `core/skills/plan-execution/references/prompts/task-review.md` | dạng ngắn, trần 4.000 ký tự, cấm `git diff`/`git show` khi package có diff, khối mẫu | Task 4 |
| `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` | nguyên tắc cỡ task tối thiểu ở "Độ mịn task" | Task 5 |
| `plugins/engineering/skills/engineering-plan-writing/SKILL.md` | một câu ở bước chia task trỏ mục "Độ mịn task" | Task 5 |
| `docs/decisions/0005-small-task-skips-per-task-review.md` | mục `## Cập nhật 2026-12-17` | Task 6 |
| `test/content/48-enrich-core.pin.mjs`, `test/content/63-tdd-gate.pin.mjs`, `test/content/66-token-budget.pin.mjs` | chỉ sửa khẳng định đổi nghĩa, nếu có | Task 7 |
| `core/.manifest.json`, `plugins/engineering/.manifest.json`, `workflows/.manifest.json`, `plugins/_versions.lock.json` | bump một mức minor mỗi manifest rồi lock | Task 8 |

## Global Constraints

- Token nguyên văn mà pin kiểm (một nơi, đổi ở đây thì đổi cả pin): `Nhỏ theo diff`; `git diff --numstat`; ngưỡng `80` dòng và `3` file production cho nhóm `BE`/`FE-INT`; cụm gom `150` dòng; `Review từng task` với giá trị `mọi task` và `chỉ cuối`; dạng ngắn của task review: `dạng ngắn`, `4.000`, `ac_walkthrough`, `commands_run`, `git diff`, `git show`; nguyên tắc plan: `70`.
- Điều kiện Nhỏ theo diff: `Kind` `BE` hoặc `FE-INT`; TDD hiệu lực `không`; không quá 3 file production (không đếm dòng `Test:`); `**Files:**` không đường dẫn nhạy cảm, không đổi contract API hay schema; sau commit tổng dòng thêm cộng xoá của file production không quá 80 (`git diff --numstat <BASE>..HEAD`, BASE lấy từ dòng `Task <n>: start` của ledger), file ngoài `**Files:**`, đường dẫn nhạy cảm hoặc file nhị phân (`-`) thì nâng Lớn và review thường ngay.
- Cụm gom: task liên tiếp cùng part, cùng `Kind`, cùng tầng (lớp kiến trúc; không xác định được thì khác tầng), TDD hiệu lực `không`, không thuộc sàn, tổng dòng đo sau commit không quá 150, một review ở task cuối cụm, ledger một dòng `complete` mỗi task; khoá `mọi task` không gom.
- `DB`, `CT`, `E2E`, task TDD hiệu lực `có` và đường dẫn nhạy cảm vẫn cỡ Lớn; ADR-0005 giữ `Accepted`; không đổi `result-check.mjs`, contract đầu ra, `ledger.mjs`, `check-request.mjs`, `plan.template.md`, `self-review.md`; không thêm trường vào plan hay cảnh báo mới.
- Gọi skill `aip-add-content` trước khi sửa `core/`, `plugins/`, `workflows/`. `description` của skill không đổi (giữ `test/routing/rank1.lock.json`). Reference dài hơn 100 dòng có `## Mục lục` khớp các H2; file chứa mục cỡ task ≤ 24.000 ký tự và `SKILL.md` trong trần của `test/skill-size.lock.json` nếu có sau merge; chi tiết dài đặt ở `task-size.md`.
- Gọi ngưỡng 80/150/70 là [Unverified] ở mọi chỗ nêu; gọi nguồn là "một run thật ở project khác"; không đường dẫn ổ đĩa hay tên project trong file (AC6.5).
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF. Commit: nhánh `feature/workflow-trim-from-real-run`, header tiếng Anh `type(scope): summary`, body tiếng Việt, qua `core:git-workflow`, không `Co-Authored-By`; một lệnh Bash mỗi lần gọi (lệnh đọc độc lập gọi chung một lượt được), không `&&`. Lệnh kiểm của repo: `npm test`; kiểm hẹp: `node test/validate.mjs --only <substr>`.

## Review Focus

- Nhóm `BE`/`FE-INT` không bị xếp Nhỏ khi TDD `có`, `DB`, `CT`, `E2E` hay đường dẫn nhạy cảm (AC1.2, AC2.3): ca pin AC1.2 và AC2.3 ở Task 1; reviewer đọc dòng `- **Lớn**` ở Task 2.
- Khoá `mọi task` và `chỉ cuối` không đổi nghĩa (AC1.6): hai ca pin AC1.6 ở Task 1.
- Dạng ngắn vẫn qua `result-check.mjs` và vẫn bắt lệch số `assumption_review` (AC3.4): ca pin chạy `result-check.mjs` thật ở Task 1, khối mẫu ở Task 4.
- ADR-0005 giữ `Accepted`, hai mục cũ không đổi (AC5.1): ca pin AC5.1 ở Task 1; `git diff` ADR ở Task 6.
- Không đổi file ngoài phạm vi (AC3.5, AC4.2, AC6.5): `git diff --stat <BASE>..HEAD` các đường dẫn đó ở Task 8.

### Task 1: Pin `workflow-trim` đỏ trước
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC6.1, AC1.1, AC1.2, AC1.3, AC1.4, AC1.5, AC1.6, AC1.7, AC1.8, AC2.1, AC2.2, AC2.3, AC2.4, AC2.5, AC3.1, AC3.2, AC3.3, AC3.4, AC4.1, AC5.1, AC5.2
**Files:**
- Create: `test/content/67-workflow-trim.pin.mjs`
- Test: `test/content/67-workflow-trim.pin.mjs`

**Interfaces:**
- Consumes: bộ token ở Global Constraints; khối mẫu dạng ngắn trong `prompts/task-review.md` (Task 4); helper `taskLoopText()` của `test/task-loop-text.mjs` nếu còn sau merge
- Produces: `node test/validate.mjs --only workflow-trim`; mỗi ca có ID AC trong tên (`AC1.1 …`); hai ca `AC1.6` (`mọi task`, `chỉ cuối`)

- [ ] **Step 1:** Đọc `test/content/66-token-budget.pin.mjs` và `48-enrich-core.pin.mjs` làm mẫu cấu trúc pin (cách đọc file, `ok(...)`, tên ca); đọc `test/task-loop-text.mjs` nếu có.
- [ ] **Step 2:** Viết pin: mỗi AC một ca kiểm token hoặc câu ngắn ở đúng file (task-loop, task-size, SKILL, workflows task-loop, task-review, plan-structure, plan-writing SKILL, ADR-0005); AC5.1 kiểm `- Trạng thái: Accepted` còn nguyên, mục `## Cập nhật 2026-12-17` đứng sau `## Cập nhật 2026-12-15`; AC3.4 ghi báo cáo implementer và mẫu ngắn ra thư mục tạm, chạy `result-check.mjs --role task-review` hai tình huống (0 giả định, 2 giả định) và tình huống lệch số mục phải báo `assumption-review-count`. Chỉ pin token và câu ngắn để sửa văn phong không làm đỏ.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only workflow-trim`, mong đợi đỏ (exit khác 0, mọi ca AC1–AC5 đỏ vì nội dung chưa đổi); ghi lệnh và exit vào báo cáo (`red:`).
- [ ] **Step 4:** Commit test đỏ riêng (`test(workflow-trim): pin small-by-diff, clusters, short review, plan sizing`) qua `core:git-workflow`; hook pre-commit chặn commit đỏ thì ghi `Ruling:` và gộp commit với Task 2.

### Task 2: Cỡ Nhỏ theo diff và gom cụm ở `plan-execution`
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC1.5, AC1.6, AC1.8, AC2.1, AC2.2, AC2.3, AC2.4, AC2.5
**Files:**
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Modify: `core/skills/plan-execution/references/task-size.md`

**Interfaces:**
- Consumes: bộ token ở Global Constraints; vị trí mục sau merge nhánh Giảm token
- Produces: dòng `- **Nhỏ theo diff**` và `- **Lớn**` mới trong mục "Cỡ task và review từng task"; mục "Gom task nhỏ" với điều kiện cụm; mục "Đối chiếu diff sau commit" có bước `git diff --numstat`

- [ ] **Step 1:** Đọc lại hai file sau merge: ghi file và dòng chứa mục "Cỡ task và review từng task", "Gom task nhỏ", "Đối chiếu sau commit" vào báo cáo; đo số ký tự file chứa mục cỡ task để giữ ≤ 24.000.
- [ ] **Step 2:** `task-loop.md`: thêm dòng `- **Nhỏ theo diff**` (nấc trước khi làm đọc từ plan, dòng đổi chỉ kiểm sau commit), sửa dòng `- **Lớn**` (`BE`/`FE-INT` ngoài Nhỏ theo diff, `DB`, `CT`, `E2E`, TDD `có`, đường dẫn nhạy cảm; không `DOCS`), thêm vào khối "Đối chiếu sau commit" một dòng trỏ bước đo ở `task-size.md`, nêu `mọi task` không có Nhỏ và không gom, `chỉ cuối` không áp ngưỡng 80; đổi "Gom task nhỏ" theo điều kiện cụm trong Global Constraints. Giữ ngắn, chi tiết ở `task-size.md`.
- [ ] **Step 3:** `task-size.md`: thêm hàng bảng cho nhóm `BE`/`FE-INT` (3 file production), bước `git diff --numstat <BASE>..HEAD` (file production là file không thuộc dòng `Test:`, BASE từ `Task <n>: start`, nhị phân `-` coi là vượt), hai ví dụ 45 + 35 = 80 (giữ Nhỏ) và 46 + 35 = 81 (nâng Lớn), đoạn ngắn cách đo cụm và đóng cụm khi vượt 150. Nếu file dài hơn 100 dòng thì cập nhật `## Mục lục`.
- [ ] **Step 4:** Đối chiếu khẳng định với code: liệt kê từng khẳng định kiểm được (đường dẫn, ngưỡng, lệnh `git diff --numstat`, tên mục, số 3/80/150) và đối chiếu bằng grep với `task-loop.md`, `task-size.md`, `ledger.mjs` (dạng dòng `review cuối — cỡ nhỏ`) rồi ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo; sửa dòng `lệch`.
- [ ] **Step 5:** Chạy `node test/validate.mjs --only workflow-trim` (các ca AC1.1–AC1.6, AC1.8, AC2.x xanh; ca file khác còn đỏ), `node test/validate.mjs --only references`, `node test/validate.mjs --only skill-size` (nếu có), mong đợi ca của task xanh và hai lệnh sau exit 0.
- [ ] **Step 6:** Commit (`docs(plan-execution): add small-by-diff size and task clusters`) qua `core:git-workflow`.

### Task 3: `SKILL.md` và workflow feature nêu nhóm theo diff
**Kind:** DOCS
**Ước lượng:** 15'
**Phủ AC:** AC1.7
**Files:**
- Modify: `core/skills/plan-execution/SKILL.md`
- Modify: `workflows/feature/references/task-loop.md`

**Interfaces:**
- Consumes: dòng `Nhỏ theo diff` và `Lớn` của Task 2 (tên nhóm và hai ngưỡng 3 file, 80 dòng)
- Produces: hàng "Task nhỏ, bỏ review cho nhanh" cập nhật; câu "Task cỡ Nhỏ (…)" của workflow có nhóm theo diff

- [ ] **Step 1:** Đọc `SKILL.md` hàng "Task nhỏ, bỏ review cho nhanh" và câu "Task cỡ Nhỏ" của `workflows/feature/references/task-loop.md`; ghi vị trí sau merge.
- [ ] **Step 2:** `SKILL.md`: thay vế "`BE`, `DB`, `CT`, `FE-INT`, `E2E` hoặc `**TDD:** có` luôn review" bằng danh sách mới (`DB`, `CT`, `E2E`, TDD `có` luôn review; `BE`/`FE-INT` chỉ Nhỏ khi đủ điều kiện theo diff); hàng vẫn trỏ mục "Cỡ task và review từng task", không chứa `DOCS`, số hàng bảng không đổi. `workflows/feature/references/task-loop.md`: thêm nhóm theo diff vào câu ngoặc, giữ nguyên văn đoạn `FE-UI`/`TOOLING`/`DOCS` mà pin `66-token-budget` kiểm.
- [ ] **Step 3:** Đối chiếu khẳng định với code: đối chiếu từng khẳng định (tên mục, ngưỡng 3/80) với `task-loop.md` của Task 2 bằng grep; ghi bảng `khẳng định → file:line → khớp|lệch`; sửa dòng `lệch`.
- [ ] **Step 4:** Chạy `node test/validate.mjs --only workflow-trim` (ca AC1.7 xanh), `--only token-budget`, `--only enrich-core`, `--only references`, mong đợi ca của task xanh; pin hiện có đỏ vì khẳng định cũ thì để Task 7 xử lý và ghi tên pin vào báo cáo.
- [ ] **Step 5:** Commit (`docs(plan-execution): state small-by-diff group in skill and feature workflow`) qua `core:git-workflow`.

### Task 4: Dạng ngắn của task review
**Kind:** DOCS
**Ước lượng:** 20'
**Phủ AC:** AC3.1, AC3.2, AC3.3, AC3.4, AC3.5
**Files:**
- Modify: `core/skills/plan-execution/references/prompts/task-review.md`

**Interfaces:**
- Consumes: mục "Nhận review" của `task-loop.md` (nghĩa "trong phạm vi"); luật `assumption-review-count` của `result-check.mjs`
- Produces: mục "Dạng ngắn" và một khối mẫu `agent_result` (`status`, `summary`, `spec_verdict: compliant`, `findings: []`, `assumption_review`) mà ca AC3.4 của Task 1 trích ra chạy

- [ ] **Step 1:** Đọc `prompts/task-review.md` (bước 1 chạy git, câu "Trả khối agent_result theo mục Agent result và Khoá bỏ được").
- [ ] **Step 2:** Bước 1: nêu `git diff` và `git show` là lệnh không chạy lại khi package đã có diff, chỉ chạy test hẹp khi nghi một điểm cụ thể kèm tên test hoặc lệnh. Thêm mục "Dạng ngắn": điều kiện (`spec_verdict: compliant`, không finding trong phạm vi theo "Nhận review"), khoá được trả (`status`, `summary`, `spec_verdict`, `findings` rỗng hoặc chỉ finding ngoài AC đủ `location` và `evidence`, `assumption_review[]` khi implementer có giả định), trần 4.000 ký tự, không `ac_walkthrough` và `commands_run`, có finding trong phạm vi thì dạng đầy đủ không trần; khối mẫu YAML ngắn. Giữ câu "Trả khối agent_result theo mục Agent result và Khoá bỏ được".
- [ ] **Step 3:** Đối chiếu khẳng định với code: đối chiếu khối mẫu và danh sách khoá với `checkAgentResult` trong `result-check.mjs` (các luật `status-valid`, `spec-verdict-findings`, `assumption-review-count`) và contract `workflow-output-contract.md`; ghi bảng `khẳng định → file:line → khớp|lệch`.
- [ ] **Step 4:** Chạy `node test/validate.mjs --only workflow-trim` (ca AC3.1–AC3.4 xanh, gồm hai lần chạy `result-check.mjs` thật) và `git diff --stat` của bốn đường dẫn ở AC3.5, mong đợi ca xanh và bốn đường dẫn không có dòng.
- [ ] **Step 5:** Commit (`docs(plan-execution): add short form for clean task review`) qua `core:git-workflow`.

### Task 5: Nguyên tắc cỡ task tối thiểu ở plan-writing
**Kind:** DOCS
**Ước lượng:** 15'
**Phủ AC:** AC4.1, AC4.2
**Files:**
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md`
- Modify: `plugins/engineering/skills/engineering-plan-writing/SKILL.md`

**Interfaces:**
- Consumes: mục "Độ mịn task" hiện có (trần 30 phút, 5 file production); nghĩa "tầng" của Global Constraints
- Produces: một gạch đầu ở "Độ mịn task" nêu nguyên tắc gộp (ngưỡng `70`); một câu ở bước 4 của `SKILL.md` trỏ mục đó

- [ ] **Step 1:** Đọc mục "Độ mịn task" và bước 4 của `SKILL.md`.
- [ ] **Step 2:** `plan-structure.md`: thêm một gạch đầu: task `BE`/`FE-INT` liền kề, cùng tầng (lớp kiến trúc), ước lượng tổng dưới khoảng 70 dòng đổi thì viết thành một task; trần 30 phút và 5 file production vẫn áp; không thêm H2 (mục lục không đổi). `SKILL.md`: thêm một câu ở bước 4 trỏ "Độ mịn task"; không đổi `description`.
- [ ] **Step 3:** Đối chiếu khẳng định với code: đối chiếu trần 30 phút, 5 file và số 70 với đoạn "Độ mịn task" cũ và design; ghi bảng `khẳng định → file:line → khớp|lệch`.
- [ ] **Step 4:** Chạy `node test/validate.mjs --only workflow-trim` (ca AC4.1 xanh), `node test/validate.mjs --only references`, `node scripts/routing-score.mjs` (điểm routing rank-1 không đổi), và `git diff --stat` ba đường dẫn của AC4.2; mong đợi ca xanh, điểm routing không đổi, ba đường dẫn không có dòng.
- [ ] **Step 5:** Commit (`docs(plan-writing): add minimum task size principle`) qua `core:git-workflow`.

### Task 6: ADR-0005 cập nhật 2026-12-17
**Kind:** DOCS
**Ước lượng:** 15'
**Phủ AC:** AC5.1, AC5.2
**Files:**
- Modify: `docs/decisions/0005-small-task-skips-per-task-review.md`

**Interfaces:**
- Consumes: dòng `Nhỏ theo diff` và các ngưỡng của Task 2
- Produces: mục `## Cập nhật 2026-12-17` đứng sau `## Cập nhật 2026-12-15`

- [ ] **Step 1:** Đọc ADR-0005 (mục "Kết quả quyết định" và `## Cập nhật 2026-12-15` giữ nguyên).
- [ ] **Step 2:** Thêm `## Cập nhật 2026-12-17` ở cuối theo mẫu mục 2026-12-15: người dùng nới cỡ Nhỏ theo diff cho `BE` và `FE-INT` TDD hiệu lực `không` (không quá 3 file production, tổng dòng thêm cộng xoá không quá 80, không đường dẫn nhạy cảm), `DB`, `CT`, `E2E` và task TDD `có` vẫn Lớn; ngưỡng 80 và 150 chỉ dựa trên mẫu 12 task của "một run thật ở project khác" [Unverified]; hệ quả: lỗi ở task BE nhỏ chỉ bị bắt ở review cuối, giảm bằng đối chiếu sau commit; trạng thái giữ `Accepted`.
- [ ] **Step 3:** Đối chiếu khẳng định với code: đối chiếu các ngưỡng 3/80/150 với `task-loop.md` và `task-size.md` của Task 2; ghi bảng `khẳng định → file:line → khớp|lệch`.
- [ ] **Step 4:** Chạy `node test/validate.mjs --only workflow-trim` (ca AC5.1, AC5.2 xanh) và `git diff` file ADR, mong đợi ca xanh và diff chỉ thêm mục mới.
- [ ] **Step 5:** Commit (`docs(adr): record small-by-diff update to ADR-0005`) qua `core:git-workflow`.

### Task 7: Sửa khẳng định cũ của pin hiện có
**Kind:** TOOLING
**TDD:** không — pin hiện có chính là phép kiểm đỏ/xanh; chỉ sửa khẳng định đổi nghĩa do Task 2–3
**Ước lượng:** 10'
**Phủ AC:** AC6.2
**Files:**
- Modify: `test/content/48-enrich-core.pin.mjs`
- Modify: `test/content/63-tdd-gate.pin.mjs`
- Modify: `test/content/66-token-budget.pin.mjs`

**Interfaces:**
- Consumes: kết quả `--only enrich-core`, `--only tdd-gate`, `--only token-budget` sau Task 2–3
- Produces: ba pin xanh; commit body nêu tên pin đã sửa

- [ ] **Step 1:** Chạy `node test/validate.mjs --only enrich-core`, `--only tdd-gate`, `--only token-budget`, `--only references` (bốn lệnh riêng); pin nào đỏ vì khẳng định cũ đổi nghĩa (dòng `- **Lớn**` chứa `BE`, `FE-INT`; câu "luôn review") thì ghi khẳng định đó.
- [ ] **Step 2:** Sửa đúng khẳng định đã ghi, không nới thêm; không có pin nào đỏ thì không sửa file nào và ghi "không đổi" vào báo cáo.
- [ ] **Step 3:** Chạy lại bốn lệnh, mong đợi cả bốn exit 0.
- [ ] **Step 4:** Commit nếu có sửa (`test(pins): follow small-by-diff wording`), body nêu tên pin, qua `core:git-workflow`.

### Task 8: Bump version, lock và kiểm cuối
**Kind:** TOOLING
**TDD:** không — lệnh `versions.mjs --lock` và `npm test` là phép kiểm có sẵn của repo
**Ước lượng:** 20'
**Phủ AC:** AC6.3, AC6.4, AC6.5, AC7.1
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/engineering/.manifest.json`
- Modify: `workflows/.manifest.json`
- Modify: `plugins/_versions.lock.json`

**Interfaces:**
- Consumes: mọi commit đổi nội dung của Task 2–7; version hiện có trên `master` sau merge (lúc viết: `core` 1.50.3, `engineering` 2.21.4, `workflows` 3.25.0, sẽ đổi sau merge)
- Produces: ba manifest tăng đúng một mức minor, lock khớp build

- [ ] **Step 1:** Đọc version hiện tại của ba manifest trên nhánh sau merge; tăng mỗi cái một mức minor.
- [ ] **Step 2:** Chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock`, rồi `node test/validate.mjs --build --only versions`, mong đợi exit 0 cả ba (ba lệnh riêng).
- [ ] **Step 3:** Chạy `npm test` một lần, mong đợi không thêm ca đỏ so với `master` (nêu tên ca đỏ biết trước, nếu có); chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-17-workflow-trim-from-real-run/`, mong đợi không cảnh báo.
- [ ] **Step 4:** Chạy `git diff --stat <BASE>..HEAD` cho `result-check.mjs`, `workflow-output-contract.md`, `backend-reviewer.md`, `frontend-reviewer.md`, `plan.template.md`, `check-request.mjs`, `self-review.md` (AC3.5, AC4.2: không có dòng), `git diff <BASE>..HEAD` lọc đường dẫn ổ đĩa (AC6.5: không có dòng) và `git log --oneline -- core/skills/plan-execution/references/task-loop.md` (AC7.1: merge của nhánh Giảm token nằm trước commit đầu tiên của request).
- [ ] **Step 5:** Commit (`chore(release): bump core, engineering, workflows and lock`) qua `core:git-workflow`; đây là commit cuối trong các commit đổi `core/`, `plugins/`, `workflows/` của request.
