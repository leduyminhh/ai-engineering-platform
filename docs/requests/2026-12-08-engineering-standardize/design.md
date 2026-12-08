# Thiết kế: chuẩn hoá plugin engineering (nhóm, khung H2, routing, hợp đồng Kind)
- Ngày: 2026-12-08
- Trạng thái: in-progress
- Requirement: [requirement.md](requirement.md)
- ADR: [0007-core-owns-kind-contract.md](../../decisions/0007-core-owns-kind-contract.md) (Accepted)
## Vấn đề và lý do
Bản đánh giá [research/assessment.md](research/assessment.md) cho thấy plugin `engineering` gom 15 skill theo thứ tự thêm vào, không nhóm nào, tài liệu nền đã cũ, khung mục mỗi skill một kiểu, routing 50/63, và `core` phụ thuộc một reference của plugin này dù plugin tự gọi là tuỳ chọn. Thiết kế này gộp bốn đề xuất P1 đến P4 trong một request, không đổi id skill. P1, P2, P3 cùng sửa 15 `SKILL.md` nên làm tuần tự trong một nhánh, không chia part.

## Quyết định đã chốt
Nguồn: lựa chọn của người dùng ở session làm rõ ngày 2026-12-08.
1. **Bốn đề xuất P1 đến P4 trong một request**, cỡ dự án (`requirement.md` + `design.md`, plan viết sau). Phạm vi: nội dung skill, contract test, `core/skills/plan-execution`; không phải `code-be`/`code-fe`.
2. **P4:** chuyển bảng "Kind và chuỗi agent" từ `plan-structure.md` (mục `## Kind và chuỗi agent`) sang một reference của `core/skills/plan-execution`; `plan-writing` trỏ sang core; các chỗ core nhắc skill engineering khác thêm "khi đã cài" hoặc tương đương; **không** sửa `core/agents/AGENTS.template.md`. Loại: chép bảng ở hai nơi kèm test đồng bộ; ship engineering trong npm (`shipPlugins`).
3. **P3:** mục tiêu positive của 15 skill engineering ≥ 56/63 (hiện 50/63), `rank1.lock.json` toàn repo không tụt; không sửa hay xoá câu hiện có trong `test/routing/engineering-*.json` (mẫu số 63 cố định); số lần skill engineering giành hạng 1 của skill khác giảm từ 21.
4. **P2:** khung H2 chung, ép bằng contract test riêng cho plugin engineering (không đổi `SKILL_HEADINGS` của plugin khác); ghi khung vào `.claude/skills/aip-add-content/SKILL.md`. Loại: chỉ khuyến nghị; validator cứng cho mọi plugin.
5. **Lệnh kiểm** chỉ ghi trong plan (`npm test`, `node scripts/routing-score.mjs`); không tạo `project-knowledge/`.

## Quyết định của agent
Người dùng chưa duyệt các dòng này; chốt hoặc sửa ở G1.
1. **6 nhóm và thứ tự (P1):**

| # | Nhãn `title` | Skill (theo `order`) |
|---|---|---|
| 1 | `[Đặc tả] ` | spec-writing 1, api-research 2, adr 3, diagram 4 |
| 2 | `[Kế hoạch] ` | plan-writing 5, task-breakdown 6 |
| 3 | `[Khi code] ` | tdd 7, debugging 8 |
| 4 | `[Chất lượng] ` | quality-gate 9, convention-enforce 10 |
| 5 | `[Project có sẵn] ` | codebase-onboarding 11, spec-backfill 12, repo-audit 13 |
| 6 | `[Viết] ` | writing-style 14, release-notes 15 |

   `title` thêm tiền tố nhãn nhóm, giữ phần sau như cũ, bỏ chuỗi "(skill dùng chung)" ở tdd, debugging, writing-style (nhãn nhóm đã nói rõ hơn). Lý do chọn nhãn có dấu ngoặc vuông: hiện ra ở mọi chỗ in `title` (index sinh ra tại `adapters/_shared/lib.mjs:185`, wizard) mà không cần đổi id. Manifest `description` kể skill theo 6 nhóm.
2. **`shared/principles.md` mục "Bản chất plugin" viết lại:** bảng 6 nhóm đủ 15 id (mỗi id một lần); bỏ câu "Mỗi skill là recipe docs-only, KHÔNG sinh mã nguồn" áp cho mọi skill (sai với tdd, debugging); thêm bảng "Tiếp nhận project có sẵn: muốn gì thì dùng skill nào" ba dòng (README từng module + `project-knowledge/` → `engineering-codebase-onboarding`; `docs/specs/` → `engineering-spec-backfill`; xếp hạng rủi ro → `engineering-repo-audit`). Bảng này phục vụ cặp nghi trùng H4 mà không gộp skill.
3. **Khung H2 (P2)**, thứ tự tương đối bắt buộc:
   `## Ranh giới an toàn` → `## Quy trình…` → `## Dấu hiệu đang tự biện minh` (tuỳ chọn) → `## Quan hệ với các skill khác` → `## Verification (trước khi báo hoàn thành)` → `## Bản đồ tài liệu` (bắt buộc khi skill có `references/` hoặc `scripts/`).
   H2 khác được đứng giữa, nhưng không được có H2 thứ hai bắt đầu bằng "Quan hệ với". Các mục "Quan hệ với plan.md", "Quan hệ với tasks.md", "Định tuyến sau audit", "Ghi chú — quan hệ với git-workflow" gộp vào mục chuẩn, giữ nội dung. Heading trong khối code không tính (cùng cách `FENCE` của `cli/lib/conventions.mjs`). Khung chọn thứ tự an toàn trước, vì đa số skill hiện đặt như vậy (`assessment.md` H6).
4. **Contract test:** `test/contract/82-engineering-skill-frame.contract.mjs` [giả định: số 82 còn trống; kiểm khi lập plan], có ca âm bằng fixture trong file. Không mở rộng `cli/lib/conventions.mjs`.
5. **File core cho bảng Kind:** `core/skills/plan-execution/references/kinds.md` (≤ 100 dòng, giới hạn của contract `81-references`; file ngắn nên không cần `## Mục lục`). Chọn `plan-execution` vì core là bên thực thi (giữ hợp đồng chuỗi agent) và workflow Bước 1 đã gọi skill này. `plan-structure.md` **giữ** H2 `## Kind và chuỗi agent` (chỉ còn đoạn trỏ sang core và câu "Task trộn hai phía") vì `test/content/61-quality-bar-setup.pin.mjs:90` dùng H2 đó làm mốc cắt.
6. **Chỗ khác phải đổi theo P4:** `core/skills/plan-execution/SKILL.md` (dòng 21 đến 22), các chỗ trong `engineering-plan-writing` dẫn tới bảng Kind (`SKILL.md` dòng 42 và 78, `references/self-review.md`), `workflows/feature/references/task-breakdown.md` (dòng 28 nhắc bảng Kind của `engineering-plan-writing`), và các chỗ core nhắc engineering: `core/skills/brainstorming/`, `core/skills/using-aip/SKILL.md:39`. `core/hooks/scripts/session-start.mjs:29` đã nói "nếu có", không đụng (hook là code, ngoài phạm vi). Danh sách chính xác lập bằng `grep -rn "engineering-" core/ workflows/` ở bước lập plan.
7. **P3 chỉ sửa `description`** (trước "Không dùng khi") của skill trượt nhiều: debugging, quality-gate, repo-audit, spec-writing, codebase-onboarding, và giảm từ chung ở tdd, writing-style (giành hạng 1 của 6 skill khác). Quy trình mỗi vòng: sửa, chạy `node scripts/routing-score.mjs`, giữ nếu lock không tụt, hoàn lại nếu tụt. Chỉ đụng skill cần thiết; không sửa description để đẹp.
8. **Version:** bump minor `plugins/engineering/.manifest.json` (2.19.0 → 2.20.0 [giả định]), `core/.manifest.json` (số hiện tại ở master lúc làm, thêm 1 minor), `workflows/.manifest.json` vì `task-breakdown.md` đổi; rồi `npm run build` và `node cli/lib/versions.mjs --lock`.
9. **Spec sống:** theo mục "Ảnh hưởng spec" dưới đây; cập nhật ở bước gộp, không làm trong request này.
10. **ADR 0007** cho quyết định P4; người dùng chốt `Accepted` khi duyệt G1 (2026-12-08), cùng với 6 nhóm ở quyết định 1 và cách xử lý khi routing chưa đạt 56/63 (giữ ngưỡng, báo số thật ở G3 kèm `Ruling:`).
11. **`order` đổi thứ tự hiển thị:** nhận chi phí này vì `order` hiện chỉ phản ánh ngày thêm; không có test nào ghim thứ tự cũ [giả định: kiểm `grep` ở plan].
12. **Pin hiện có cắt theo H2 (builder check):** trước P2, plan `grep` mọi pin trong `test/content/` và `test/contract/` đọc `SKILL.md` hoặc reference của engineering. Pin nào dùng H2 bị đổi tên hay dời làm mốc cắt thì chỉ đổi mốc trong test, giữ nguyên câu được ghim; danh sách pin đổi mốc nằm trong plan. Anti-goal "không sửa test" chỉ áp cho câu routing ở `test/routing/engineering-*.json`.
13. **Trần dòng (builder check):** `SKILL.md` dài nhất là spec-writing 188 dòng, quality-gate 182; trần `SKILL_BODY_MAX_LINES` 500, mốc cảnh báo 300. Mục thêm ở P2 ngắn (liệt kê điều đã có), nên không cần cắt nội dung.
14. **Pin bảng Kind (builder check):** pin của AC4.1 chép nguyên văn 8 dòng bảng cũ từ master vào file test, rồi so với `kinds.md`; không so file nguồn với chính nó.

## Hướng đã cân nhắc
- **A. Bốn phần trong một request, giữ id skill (chọn).** Sửa văn bản, metadata, description, thêm một contract riêng và một reference core. Đánh đổi: diff 15 `SKILL.md` lớn nên cần review kỹ phần gộp mục; không tốn chi phí đổi tên; người đã cài cần `aip update` vì Claude Code cache plugin theo version.
- **B. Chuyển `spec-writing`, `plan-writing`, `tdd`, `debugging` sang core (loại).** Giải quyết phụ thuộc core → engineering tận gốc, nhưng đổi id (`core:...` thay `engineering:...`), gãy slash command đã quen, `test/routing/<id>.json`, `evals/engineering/*`, `requires` của workflow, và buộc sửa `AGENTS.template.md` kéo theo hash baseline (`assessment.md` mục 4). Lợi ích không hơn A cho chi phí cao hơn nhiều.
- **C. Tách engineering thành nhiều plugin (loại).** Người dùng phải gỡ và cài lại, đổi namespace slash command; lợi ích định hướng tương đương nhóm trong một plugin ([Inference] theo `assessment.md` mục 4).

Hướng bị loại riêng cho từng đề xuất xem "Quyết định đã chốt" (chép bảng hai nơi; ship engineering trong npm; chỉ khuyến nghị khung H2; validator cứng mọi plugin).

## Thiết kế
- **P1 (R1):** sửa 15 frontmatter (`order`, `title`), `.manifest.json` (`description`, `version`), `shared/principles.md`. Không sửa thân `SKILL.md` ở P1.
- **P2 (R2):** sắp xếp lại H2 và gộp mục "Quan hệ với …" trong 15 `SKILL.md`; thêm mục thiếu ở các skill: `## Verification` (debugging, tdd, writing-style), `## Bản đồ tài liệu` (api-research, debugging, tdd), `## Quan hệ với các skill khác` (13 skill, một số bằng cách đổi tên mục "Quan hệ với …" có sẵn). Mục thêm mới chỉ liệt kê điều đã có trong skill, không bịa quy tắc mới. Plan có bảng `mục cũ → mục mới` mỗi skill cho review.
- **P3 (R3):** vòng sửa `description` và đo, như quyết định của agent 7.
- **P4 (R4):** tạo `kinds.md`, đổi `SKILL.md` của `plan-execution`, thu gọn mục trong `plan-structure.md`, đổi `task-breakdown.md` của workflow, thêm "khi đã cài" ở chỗ core nhắc engineering.
- **Thứ tự làm:** P4 và P1 trước (độc lập, đổi nhỏ), P2 tiếp (diff lớn nhất), P3 cuối (đo sau khi thân và frontmatter ổn định, tránh đo hai lần).
- **Sơ đồ phụ thuộc sau P4:**
  `plan-writing` (ghi `**Kind:**`) → `core/plan-execution/references/kinds.md` ← `plan-execution` (chạy chuỗi agent); `check-request.mjs` W17/W18/W24 giữ nguyên.

## Ảnh hưởng spec
- skill-quality: thêm R10
- workflows: thêm R35

Ý nghĩa: `skill-quality/R10` — plugin engineering có khung H2 chung và contract riêng `82-engineering-skill-frame` (thuộc năng lực đo chất lượng skill, cùng `R6` về cấu trúc reference). Yêu cầu routing ≥ 56/63 là mục tiêu một lần của request này, được khoá bằng `rank1.lock.json` đã thuộc `skill-quality/R1`, nên không thêm R mới cho nó. `workflows/R35` (design lúc G1 ghi R34; master đã dùng R34 cho request minor triage nên đổi số khi gộp) — bảng Kind và chuỗi agent nằm ở `plan-execution/references/kinds.md`; chọn năng lực `workflows` vì các R12, R14, R23, R33 của chính `plan-execution` đã nằm ở spec này, và `artifact-templates` chỉ giữ khuôn tài liệu. Spec `baseline` không đổi vì `AGENTS.template.md` không đổi. Spec sống được cập nhật ở bước gộp theo `finish.md`.

## Ngoài phạm vi và anti-goal
- Ngoài phạm vi: P5 tách `quality-gate`; P6 đổi tên, gộp, tách plugin; eval model thật; validator chung hay khung cho plugin khác; sửa `AGENTS.template.md`; đổi `model` của `engineering-spec-analyst`; ship engineering qua npm.
- Anti-goal: đổi id skill; sửa hay xoá câu hiện có ở `test/routing/engineering-*.json`; tụt khoá routing; mất nội dung khi gộp mục.

## Ràng buộc
- Id skill, `name` frontmatter, thư mục skill không đổi.
- `core/agents/AGENTS.template.md` và `plugins/core/hooks/baseline.json` không đổi.
- `SKILL_HEADINGS` và `SKILL_BODY_MAX_LINES` giữ nguyên; thân `SKILL.md` không vượt trần dòng sau khi thêm mục.
- `kinds.md` ≤ 100 dòng.
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF.

## Kiểm thử
| AC | Tầng | Lệnh hoặc cách kiểm |
|---|---|---|
| AC1.1 đến AC1.5, AC2.1 đến AC2.3 | Contract mới | `node test/validate.mjs --only engineering-skill-frame` |
| AC1.6 | Git + validate | `git diff master --name-status -- plugins/engineering/skills`; `node test/validate.mjs` |
| AC1.7, AC4.6 | Build, version | `npm run build`; `node cli/lib/versions.mjs --lock`; `node test/validate.mjs --build --only versions` |
| AC2.4 | Phạm vi file | `git diff master --name-only`; `npm test` |
| AC2.5 | Grep | `grep` trong `.claude/skills/aip-add-content/SKILL.md` |
| AC2.6 | Review người | Bảng `mục cũ → mục mới` trong plan, diff ở G3 |
| AC2.7, AC3.5 | Validate | `node test/validate.mjs --build` |
| AC3.1, AC3.4, AC3.6 | Đo routing | `node scripts/routing-score.mjs` (ghi số trước và sau) |
| AC3.2, AC3.3 | Contract + git | `npm test`; `git diff master --numstat -- test/routing/` |
| AC4.1 đến AC4.4 | Pin nội dung | Pin mới cho `kinds.md` (so 8 dòng với bản cũ), `grep`; `node test/validate.mjs --only quality-bar-setup` |
| AC4.5 | Git + build | `git diff master --name-only`; `node test/validate.mjs --build` |
| AC4.7 | Full suite | `npm test` ở worktree và trên clone sạch |
| AC4.8 | Đối chiếu | ADR so với `adr.template.md`; `check-request.mjs` |

Baseline đo ngày 2026-12-08: `npm test` ở worktree 11842 pass, 1 fail `P4e AC1.3: Grep glob bí mật phụ thuộc full hiệu lực` (`test/contract/94-permission-modes.contract.mjs:108`) do `.claude/aip-gate.json` chưa track (mode `confined`) ở worktree; chạy trên clone sạch 558 pass, 0 fail. Fail này có sẵn, không thuộc request. Routing 50/63 positive của 15 skill engineering, toàn repo 180/231, 21 lần giành hạng 1 (`routing-score.mjs`).

## Để builder quyết
- Cách đặt câu mô tả nhóm trong bảng `principles.md` và manifest `description`, miễn đủ 6 nhóm và 15 id.
- Câu `description` cụ thể của từng skill, miễn đạt AC3.1 đến AC3.6.
- Cách mở rộng pin test cho `kinds.md` (vị trí file, số ca).
- Tên chính xác và số thứ tự của file contract mới nếu `82` đã bị dùng.

## Rủi ro và câu hỏi mở
- **Routing-score không phải model thật (đã biết):** là TF-IDF trên `description`, [Inference] điểm tăng không chứng minh trigger thật tốt hơn. Eval trigger thật tốn tiền, ngoài phạm vi; ghi vào báo cáo cuối.
- **Sửa description có thể làm tụt skill khác (đã biết):** `rank1.lock.json` bắt; giảm bằng đo sau mỗi skill và hoàn lại khi tụt. Nếu 56/63 không đạt mà không tụt skill khác, báo số thật, không hạ tiêu chí âm thầm.
- **`order` đổi thứ tự hiển thị (đã biết):** wizard và index sinh ra (`adapters/_shared/lib.mjs:185` in `title`) đổi thứ tự và có nhãn nhóm. Kiểm `grep` không test nào ghim thứ tự cũ (quyết định 11).
- **Người đã cài cần `aip update` (đã biết):** Claude Code cache plugin theo version; quên bump thì người đã cài không nhận bản mới (`CLAUDE.md`, mục Version gate).
- **Diff 15 `SKILL.md` lớn, dễ mất nội dung khi gộp mục (đã biết):** giảm bằng bảng `mục cũ → mục mới` ở plan, `git diff --color-moved`, review ở G3.
- **Mục thêm cho tdd, debugging, writing-style (đã biết):** nội dung thêm có thể thành quy tắc mới ngoài ý định; chỉ viết lại điều skill đã nói.
- **Phụ thuộc core vẫn còn ở vài chỗ (còn lại):** `AGENTS.template.md` (mục "Docs location and format") nhắc `engineering-spec-writing` và `engineering-plan-writing`, giữ nguyên theo quyết định đã chốt 2; người cài chỉ core vẫn thấy tên skill không có. [Inference] rủi ro thấp vì đó là dòng chỉ dẫn, không phải hợp đồng dữ liệu.
- **Chưa kiểm trên bản cài npm thật (đã biết từ `assessment.md` H3):** [Unverified] việc `plan-execution` thiếu bảng Kind khi chỉ cài core.
- **[giả định] Số 82 còn trống** cho contract mới; **[giả định] 2.20.0** là version engineering kế tiếp; **[giả định]** `core` và `workflows` bump minor theo số hiện ở master lúc làm. Kiểm khi lập plan.
- **[giả định] Nhãn nhóm và thứ tự 6 nhóm là quyết định của agent**, chưa được người dùng xác nhận (xem "Quyết định của agent").
- Câu hỏi mở: không có.

## Ruling khi thực thi

Chép từ ledger `.aip/runs/2026-12-08-engineering-standardize/root/progress.md` (git-ignore), lệnh chạy lại kèm theo.

- Cách chạy: subagent + review từng task, người dùng chọn.
- Task 4: pin `test/content/14-task-breakdown-integration.pin.mjs:48` đổi sang id đầy đủ `engineering-<id>` vì bảng nhóm ở `principles.md` ghi id đầy đủ; manifest engineering bỏ câu mở cũ để vừa 500 ký tự. Chạy lại: `node test/validate.mjs --only task-breakdown`.
- Task 4: `result-check.mjs` báo 15 `SKILL.md` ngoài **Files:** là báo nhầm (plan ghi glob, script không mở glob).
- Task 5: ca đỏ đã biết của `node test/validate.mjs --build` ở worktree là versions lock (tới Task 9) và `P4e AC1.3` (môi trường: `.claude/aip-gate.json` không track, mode `confined`).
- Task 5: tên mục cũ không còn trong `plugins/ core/ workflows/ test/`. Review cuối chỉ ra grep một dòng sót chuỗi bị ngắt dòng ở `workflows/feature/references/task-breakdown.md:22`; đã sửa ở 6309f648.
- Task 7: pin `32-superpowers-gap` đổi mốc cuối sang `## Quan hệ với các skill khác`; pin `58-llm-app-guidance` chỉ đếm phần thân trước `## Bản đồ tài liệu`. Chạy lại: `node test/validate.mjs --only superpowers-gap --only llm-app-guidance`.
- Task 8: description giữ ≤ 450 ký tự và câu đầu ≤ 200 theo contract 40 (`checkDescriptionStyle`), chặt hơn ≤ 500 của plan. Chạy lại: `node test/validate.mjs --only conventions`.
- Task 8: số đo trước là 16 lần skill engineering giành hạng 1 của skill khác (G1 ghi 21); ngưỡng AC3.4 giữ ≤ 20.
- Task 9: sửa nhãn ADR-0007 trong `design.md` thành Accepted dù file ngoài **Files:** của task (AC4.8).
- Spec sống ghi `workflows/R35` thay cho R34 vì master đã dùng R34 cho request minor triage.
- Vòng sửa sau review cuối do session chính làm (mọi task là `TOOLING`) và gồm gộp master vào nhánh (b94a4504): core lên 1.45.0 vì master đã dùng 1.44.0 và 1.44.1, engineering 2.20.0, workflows 3.23.0. Chạy lại: `node test/validate.mjs --only versions`.
- Sau G3, master có thêm request plugin data (3df75c0f) và đã dùng workflows 3.23.0; gộp master lần hai vào nhánh và nâng workflows lên 3.24.0. Chạy lại: `node test/validate.mjs --only versions`.

Số đo routing (`node scripts/routing-score.mjs`, cộng đếm theo 15 id engineering như contract 82): trước Task 8 positive engineering 50/63, negative 44/46, giành hạng 1 của skill khác 16, toàn repo 180/231 (77%) và 159/167 (95%); sau Task 8 và sau khi gộp master: 62/63, 44/46, 15, toàn repo 193/231 (83%) và 159/167 (95%). `rank1.lock.json` positive 76 → 83, negative giữ 95.

## Minor đã phân loại (2026-12-08)

- `core/skills/plan-execution/references/finish.md:59` nhắc `engineering-adr` ở khối G3 chưa kèm "khi đã cài" — task 3 — sửa ngay (đã sửa b94a4504)
- Báo cáo đầu Task 5 ghi "chưa commit" vì viết trước commit 53dd94cf — task 5 — bỏ: dữ liệu runtime trong `.aip/` (git-ignore)
- `frameProblems` kiểm vị trí mục Dấu hiệu bằng tên đầy đủ nên bỏ sót H2 riêng của debugging — task 7 — sửa ngay (đã sửa 6309f648)
- Description quality-gate bỏ trigger "security review", "quét Gitleaks" và tên Coverity, ZAP, Nessus để vừa 450 ký tự — task 8 — bỏ: hướng chủ ý (Ruling Task 8), routing không còn câu quality-gate trượt
- Hash trong `plugins/_versions.lock.json` tính trên nội dung nhánh trước khi gộp master — task 9 — sửa ngay (đã sửa b94a4504)
- Pin 62 chép tay 8 dòng bảng Kind; không test nào so tập Kind của `kinds.md` với `TASK_KINDS` của `check-request.mjs` — task review cuối — gộp follow-up F1 (kiểm chéo tập Kind giữa kinds.md và check-request.mjs)
- Pin 62 ghim cụm văn xuôi ("Skill chỉ **điều phối**", "khi đã cài", …) — task review cuối — bỏ: AC4.2–AC4.4 đòi đúng các câu đó
- Ngưỡng 56/20/44 của contract 82 có thể đỏ khi description plugin khác đổi — task review cuối — bỏ: hành vi chủ ý, là AC3.1/AC3.4/AC3.6
- Comment thừa ở `tableAfter` của contract 82, ADR-0007 trích số dòng `AGENTS.template.md:112` và `workflows/R34` — task review cuối — sửa ngay (đã sửa 4fd28089)
- Tên mục "Quan hệ với các skill khác" ở `workflows/feature/references/task-breakdown.md:22` vẫn ngắt dòng — task review cuối — bỏ: chỉ định dạng; đổi nội dung chiếu ra cần bump workflows thêm lần nữa
- `core/skills/plan-execution/references/kinds.md:7` nhắc `engineering-task-breakdown` không kèm "khi đã cài" — tự rà soát bước 1 — bỏ: câu chỉ nêu nguồn thứ tự lát dọc, không phải chỗ core trả lời bằng skill engineering mà workflows/R35 đòi "khi đã cài"
