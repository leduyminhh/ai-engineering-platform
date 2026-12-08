# Yêu cầu: hỏi cấu hình test và review của project khi workflow cần
- Ngày: 2026-12-08
- Trạng thái: in-progress — nhánh feature/project-quality-bar-setup
- Brief: [brief.md](brief.md) (approved)
- Thiết kế: [design.md](design.md)

## Yêu cầu gốc
Người dùng đã chạy nhiều lần `workflow-feature` và `workflow-bugfix` → spec → plan → `plan-execution` trên project đích, nhưng không bước nào hỏi project dùng lệnh test, lint, build nào, ngưỡng chất lượng bao nhiêu, và muốn review thế nào. Yêu cầu: khi workflow cần, dò cấu hình từ project, hỏi đúng một thẻ để xác nhận, ghi `project-knowledge/quality-bar.md`; các lần sau không hỏi lại; mục `## Review` trong file điều khiển cách review; workflow, `engineering-plan-writing` và `plan-execution` đọc file này thay vì tự đoán. Nguồn: brief, mục "Vấn đề và loại việc" và "Đã chốt sau builder check".

## Bối cảnh
- Hiện agent tự đoán lệnh ở baseline (Bước 1 của `workflow-feature` và `workflow-bugfix`). `engineering-plan-writing` tự suy lệnh test của từng task. Cách review cố định theo `**Kind:**`.
- `core/skills/plan-execution/scripts/review-package.mjs` đã đọc `project-knowledge/quality-bar.md` để báo chỗ nới kiểm (request `2026-11-10-agent-skills-gap-closure`). Không skill hay workflow nào tạo hoặc hỏi để điền file này, nên cơ chế báo nới không có dữ liệu.
- Hiện trạng đọc ngày 2026-12-08:
  - Template `core/skills/artifact-templates/references/quality-bar.template.md` có `## Lệnh kiểm` (Lệnh | Ngưỡng | Owner) và `## Ngoại lệ`.
  - `core/skills/artifact-templates/references/project-knowledge/tech-stack.yml` có khung `tooling.test`, `tooling.lint`, các giá trị còn dạng `<...>`.
  - Build hiện tại: `SKILL.md` của `workflow-feature` dài 14.873 ký tự và của `workflow-bugfix` 14.910 ký tự, trần 14.999 theo `workflows/R32` của spec `workflows`. Đo ngày 2026-12-08 bằng `node -e` trên `build/claude/plugins/workflows/skills/`. Thay đổi `WORKFLOW.md` phải ngắn, phần chi tiết chuyển sang reference.
- Người đọc chính: dev dùng aip trên project đích (đang chạy workflow, duyệt file, trả lời thẻ).

## Mục tiêu và tiêu chí thành công
- **Mục tiêu:** lần đầu một workflow hoặc `plan-execution` chạy trên project chưa có `project-knowledge/quality-bar.md`, agent dò lệnh từ file build/CI, hỏi một thẻ xác nhận, ghi file. Các lần sau không hỏi lại. Baseline, lệnh test trong task, full suite và review cuối lấy từ file.
- **Tiêu chí đo được:** các AC ở mục "Tiêu chí chấp nhận" (AC1.x đến AC8.x) đo bằng grep, pin test, lệnh build và lệnh routing. Hành vi trong hội thoại được kiểm bằng ba kịch bản trial (dưới đây), không nằm trong `npm test`.
- **Kịch bản trial (kiểm tay, không chạy trong `npm test`):**
  - S1: project không có file, `workflow-feature` cỡ đủ. Kết quả mong đợi: đúng một tin nhắn làm rõ có khối quality-bar, file được ghi sau khi trả lời.
  - S2: project đã có file. Kết quả mong đợi: không có câu hỏi quality-bar ở bất kỳ điểm nào.
  - S3: `workflow-bugfix` cỡ nhỏ. Kết quả mong đợi: không có thẻ, không ghi file, lệnh dò được ghi trong evidence.
  - Trạng thái trial có thể là `not_run` kèm lý do; không được báo đạt khi chưa chạy.

## Phạm vi và ngoài phạm vi
- **Trong phạm vi:** một reference dùng chung; mục `## Review` và cột `Phạm vi` trong template; các điểm đọc file (`workflow-feature` Bước 1, 2, 5; `workflow-bugfix` Bước 1, 5; `plan-execution`; `engineering-plan-writing`); mở rộng `qualityBarLoosening`; pin test; version và lock. Nội dung projected backend.
- **Ngoài phạm vi (non-goal):** hỏi ở `aip init` hay wizard; sinh `testCommands` của `.claude/aip-gate.json`; chỉnh model reviewer hay số vòng sửa; mục kiểm và review riêng trong `design.md` của từng request; nội dung frontend riêng; e2e; đổi schema dữ liệu.
- **Anti-goal:** hỏi lại ở mỗi request khi file đã có; tự đặt ngưỡng coverage khi project chưa cấu hình; cấu hình review hạ cổng duyệt của người (G1, G2, G3) hoặc bỏ review cuối toàn nhánh; làm routing skill tụt dưới `test/routing/rank1.lock.json`.

## Actors
- **Dev trên project đích:** trả lời thẻ, duyệt file quality-bar, chọn cấu hình review.
- **Session chính** của workflow hoặc `plan-execution`: dò, hỏi thẻ, ghi file, điều phối review.
- **Subagent** (implementer, reviewer, fixer): không hỏi người dùng, dùng giá trị đã có trong plan và brief.
- **Người duyệt G3:** người dùng; mục Review có thể ghi thêm người duyệt phụ (chỉ thêm, không thay).

## Functional requirements (mức feature)
- **FR1 — Hỏi một thẻ khi cần:** luồng đầy đủ mà chưa có file thì hỏi một thẻ gồm tối đa 3 câu, trong cùng lượt hỏi đã có của workflow (không thêm lượt riêng).
- **FR2 — Dò lệnh:** dò lệnh test, lint, build và ngưỡng từ `project-knowledge/tech-stack.yml`, file CI, file build của project; file quality-bar có sẵn thắng mọi nguồn khác.
- **FR3 — Ghi file và commit:** chỉ ghi dòng dò được hoặc người dùng đã trả lời; không ghi placeholder; commit riêng `docs(quality-bar)` làm commit đầu của nhánh request qua `git-workflow`; nhánh protected thì dừng trước commit.
- **FR4 — Đường nhanh miễn hỏi:** việc rõ và nhỏ của `workflow-feature`, bugfix cỡ nhỏ và mọi subagent không hiện thẻ và không ghi file; dùng lệnh dò được và ghi vào evidence.
- **FR5 — Mục Review điều khiển review:** cấu hình review từng task (theo cỡ, mọi task, chỉ cuối), auditor ở review cuối (bật, tắt), công cụ quét ở review cuối (tắt, hoặc tên công cụ), người duyệt G3. Mọi cấu hình nằm trong sàn: task đụng đường dẫn nhạy cảm hoặc task `BE` có `**TDD:** có` luôn review từng task; review cuối toàn nhánh luôn chạy.
- **FR6 — Điểm đọc file:** `engineering-plan-writing` chọn lệnh cho từng task theo `Phạm vi`, chỉ đọc, không hỏi; `plan-execution` đọc mục Review và Lệnh kiểm ở task loop, review cuối, full suite và kết thúc nhánh.
- **FR7 — Báo nới mục Review và phạm vi:** `qualityBarLoosening` báo khi mục Review hạ mức, khi giá trị không hợp lệ, khi người dùng bị bỏ khỏi G3, và khi thu hẹp phạm vi lệnh kiểm.

## Ràng buộc
- Không đổi CLI, hook, adapter, engine, `evals/`, `docs/specs/` (cập nhật spec sống ở bước gộp, theo `finish.md`).
- Không đổi `description` của bất kỳ skill hay workflow nào; `test/routing/rank1.lock.json` không đổi.
- Build `SKILL.md` của `workflow-feature` và `workflow-bugfix` ≤ 14.999 ký tự (`workflows/R32`).
- Reference mới dài hơn 100 dòng phải có `## Mục lục` khớp các H2 (`test/contract/81-references.contract.mjs`).
- Zero runtime dependency; `review-package.mjs` chỉ dùng Node built-in.
- Văn bản tiếng Việt có dấu; UTF-8 không BOM; LF.
- Ngưỡng coverage chỉ lấy từ cấu hình có sẵn của project; không có thì để trống, không đặt số mặc định.

## Điểm chạm data và contract
- **Ghi:** `project-knowledge/quality-bar.md` trong project đích (file git-tracked, do người duyệt).
- **Đọc:** `project-knowledge/tech-stack.yml`, file CI (`.github/workflows/*.yml`, `.gitlab-ci.yml`, `Jenkinsfile`), file build (`package.json`, `pom.xml`, `build.gradle`, `build.gradle.kts`, `pyproject.toml`, `Makefile`) của project đích.
- **Contract nội bộ:** định dạng bảng `## Lệnh kiểm` và `## Review` của `quality-bar.md` là contract giữa template, reference, `review-package.mjs` và các skill. Định nghĩa đầy đủ ở `design.md`, mục "Định dạng mục Review". Repo chưa có `docs/contracts/`.
- **Spec sống liên quan:** `docs/specs/workflows` (R7, R20), `docs/specs/artifact-templates` (R1). Khai báo ở mục `## Ảnh hưởng spec` của `design.md`.

## Tiêu chí chấp nhận
Mỗi AC có kiểm được bằng lệnh cụ thể. Lệnh grep dùng chuỗi đúng như `design.md` định nghĩa. Đường dẫn gốc là gốc repo.

- [ ] **AC1.1** — Given luồng đầy đủ của `workflow-feature` đã tới Bước 2 và project chưa có `project-knowledge/quality-bar.md` When session chính soạn tin nhắn làm rõ Then khối câu quality-bar nằm trong cùng tin nhắn gom đó, không có lượt hỏi riêng; kiểm: `grep -c "cùng tin nhắn gom" workflows/feature/WORKFLOW.md core/skills/plan-execution/references/quality-bar-setup.md` ra mỗi file ≥ 1; trial S1.
- [ ] **AC1.2** — Given `workflow-bugfix` xếp cỡ nhỏ ở Bước 5 When chạy đường nhanh Then không hỏi và không ghi `project-knowledge/quality-bar.md`; kiểm: `grep -c "không hỏi và không ghi" workflows/bugfix/references/small.md` ≥ 1; trial S3.
- [ ] **AC1.3** — Given file đã tồn tại When bất kỳ điểm tiêu thụ nào chạy Then không có câu hỏi quality-bar; kiểm: `grep -c "Đã có file thì không hỏi" core/skills/plan-execution/references/quality-bar-setup.md` ra `1`; trial S2.
- [ ] **AC1.4** — Given subagent (implementer, reviewer, fixer) chạy trong vòng task When cần cấu hình Then subagent không gọi công cụ hỏi và dùng giá trị trong plan; kiểm: `grep -c "Subagent không hỏi" core/skills/plan-execution/references/quality-bar-setup.md` ra `1`.
- [ ] **AC1.5** — Given `engineering-plan-writing` đang lập plan và thiếu file When đọc cấu hình Then chỉ đọc, không hỏi, không ghi file; kiểm: `grep -c "chỉ đọc" plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` ≥ 1 và `grep -c "quality-bar.md" plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` ≥ 1.
- [ ] **AC1.6** — Given thẻ quality-bar When soạn câu hỏi Then tối đa 3 câu, mỗi câu có lựa chọn khuyến nghị đứng đầu; kiểm: `grep -c "tối đa 3 câu" core/skills/plan-execution/references/quality-bar-setup.md` ra `1`.
- [ ] **AC2.1** — Given reference quality-bar-setup When liệt kê nguồn dò Then nêu đủ `package.json`, `pom.xml`, `build.gradle`, `Makefile`, `pyproject.toml`, `.github/workflows`; kiểm: `grep -c` từng tên trong `core/skills/plan-execution/references/quality-bar-setup.md` ≥ 1 cho mỗi tên (pin test 61).
- [ ] **AC2.2** — Given hai nguồn cùng khai một lệnh When dò Then `quality-bar.md` được ưu tiên trước `tech-stack.yml`, và reference ghi thứ tự đó; kiểm: dòng đầu chứa `quality-bar.md` có số dòng nhỏ hơn dòng đầu chứa `tech-stack.yml` trong cùng reference (pin test 61).
- [ ] **AC2.3** — Given giá trị dạng `<...>` trong `tech-stack.yml` When dò Then giá trị đó không được coi là lệnh; kiểm: `grep -c "<\.\.\.>" core/skills/plan-execution/references/quality-bar-setup.md` ≥ 1 và `grep -c "không coi là lệnh" core/skills/plan-execution/references/quality-bar-setup.md` ≥ 1.
- [ ] **AC2.4** — Given project không có ngưỡng coverage trong cấu hình When dò Then không ghi ngưỡng nào; kiểm: `grep -cE "[0-9]+ ?%" core/skills/plan-execution/references/quality-bar-setup.md` ra `0`; `grep -c "không tự đặt ngưỡng" core/skills/plan-execution/references/quality-bar-setup.md` ≥ 1.
- [ ] **AC3.1** — Given người dùng bỏ qua phần hỏi When ghi file Then file chỉ chứa dòng dò được và không có dòng placeholder; kiểm: `grep -c "không ghi dòng placeholder" core/skills/plan-execution/references/quality-bar-setup.md` ≥ 1.
- [ ] **AC3.2** — Given dòng cấu hình thiếu sau khi bỏ qua phần hỏi When plan được viết Then plan ghi `[giả định]` cạnh lệnh đó; kiểm: `grep -c "\[giả định\]" core/skills/plan-execution/references/quality-bar-setup.md` ≥ 1.
- [ ] **AC3.3** — Given file được ghi trên nhánh feature When commit Then file được commit trong một commit riêng `docs(quality-bar)`, là commit đầu của nhánh request, qua `git-workflow`; kiểm: `grep -c "docs(quality-bar)" core/skills/plan-execution/references/quality-bar-setup.md` ≥ 1, `grep -c "commit đầu" core/skills/plan-execution/references/quality-bar-setup.md` ≥ 1 và `grep -c "git-workflow" core/skills/plan-execution/references/quality-bar-setup.md` ≥ 1.
- [ ] **AC3.4** — Given nhánh protected When tới bước commit Then session dừng trước commit và báo người dùng; kiểm: `grep -c "nhánh protected" core/skills/plan-execution/references/quality-bar-setup.md` ≥ 1.
- [ ] **AC4.1** — Given `quality-bar.template.md` When đọc header bảng Lệnh kiểm Then cột `Phạm vi` đứng cuối sau `Owner`; kiểm: `grep -c "^| Lệnh | Ngưỡng | Owner | Phạm vi |$" core/skills/artifact-templates/references/quality-bar.template.md` ra `1`.
- [ ] **AC4.2** — Given template When đếm khoá trong `## Review` Then có đủ bốn khoá; kiểm: `grep -c "^| Review từng task |\|^| Auditor ở review cuối |\|^| Công cụ quét ở review cuối |\|^| Người duyệt diff G3 |" core/skills/artifact-templates/references/quality-bar.template.md` ra `4`; `calc: 1 + 1 + 1 + 1 = 4` (mỗi khoá một dòng).
- [ ] **AC4.3** — Given template When đọc giá trị mặc định của mục Review Then mặc định là `theo cỡ`, `bật`, `tắt`, `người dùng` (trùng hành vi hiện tại); kiểm: `grep -c "| theo cỡ |\|| bật |\|| tắt |\|| người dùng |" core/skills/artifact-templates/references/quality-bar.template.md` ≥ 4.
- [ ] **AC5.1** — Given hai workflow When đọc Bước 1 Then cả hai nhắc `project-knowledge/quality-bar.md` và quy tắc dò; kiểm: `grep -c "quality-bar" workflows/feature/WORKFLOW.md workflows/bugfix/WORKFLOW.md` mỗi file ≥ 1.
- [ ] **AC5.2** — Given `plan-execution` When đọc SKILL.md Then trỏ tới `references/quality-bar-setup.md` và mục Review; kiểm: `grep -c "quality-bar-setup.md" core/skills/plan-execution/SKILL.md` ≥ 1.
- [ ] **AC5.3** — Given task loop When tới review cuối và full suite Then cả hai lấy lệnh từ `project-knowledge/quality-bar.md`; kiểm: `grep -c "quality-bar.md" core/skills/plan-execution/references/finish.md core/skills/plan-execution/references/task-loop.md` mỗi file ≥ 1.
- [ ] **AC5.4** — Given `engineering-plan-writing` When chọn lệnh cho task Then lọc theo `Phạm vi` (`be`, `fe`, `toàn project`); kiểm: `grep -c "Phạm vi" plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` ≥ 1.
- [ ] **AC6.1** — Given cấu hình `chỉ cuối` và task đụng đường dẫn nhạy cảm When chạy task loop Then task vẫn có review từng task; kiểm: `grep -c "luôn review từng task" core/skills/plan-execution/references/task-loop.md` ≥ 1 và `grep "luôn review từng task" core/skills/plan-execution/references/task-loop.md | grep -c "nhạy cảm"` ≥ 1.
- [ ] **AC6.2** — Given cấu hình `chỉ cuối` và task `BE` có `**TDD:** có` When chạy task loop Then task vẫn có review từng task; kiểm: `grep "luôn review từng task" core/skills/plan-execution/references/task-loop.md | grep -c "TDD"` ≥ 1.
- [ ] **AC6.3** — Given mọi cấu hình Review When kết thúc nhánh Then review cuối toàn nhánh vẫn chạy và tắt auditor không tính là bỏ review cuối; kiểm: `grep -c "review cuối toàn nhánh luôn chạy" core/skills/plan-execution/references/task-loop.md` ≥ 1 và `grep -c "không tính là bỏ review cuối" core/skills/plan-execution/references/quality-bar-setup.md` ≥ 1.
- [ ] **AC7.1** — Given bản cũ có `Review từng task | mọi task` và bản mới có `theo cỡ` When chạy `qualityBarLoosening` Then trả đúng một dòng `- project-knowledge/quality-bar.md: hạ mục Review Review từng task: mọi task → theo cỡ` (pin test 46).
- [ ] **AC7.2** — Given các đổi Review sau When chạy `qualityBarLoosening` Then: `Auditor ở review cuối` từ `bật` sang `tắt` được báo; `Công cụ quét ở review cuối` từ tên công cụ sang `tắt` được báo; `Người duyệt diff G3` bỏ `người dùng` được báo; giá trị ngoài tập hợp lệ được báo `cần xét`; đổi ngược chiều (`theo cỡ` → `mọi task`, `tắt` → `bật`) và thêm dòng mới không được báo; bản cũ không có mục Review, mặc định `theo cỡ` không báo, `chỉ cuối` được báo (pin test 46).
- [ ] **AC7.3** — Given lệnh kiểm có `Phạm vi` là `toàn project` ở bản cũ When bản mới đổi sang `be` Then được báo `đổi phạm vi, cần xét`; đổi từ `be` về `toàn project` không được báo (pin test 46).
- [ ] **AC7.4** — Given các ca hiện có của `test/content/46-quality-bar.pin.mjs` When chạy lại sau thay đổi Then mọi ca cũ vẫn đúng; kiểm: `node test/validate.mjs --only quality-bar` exit 0 (hoặc `node test/content/46-quality-bar.pin.mjs` qua harness, theo cách `test/validate.mjs` gọi).
- [ ] **AC8.1** — Given thay đổi hoàn tất When đọc manifest Then `core/.manifest.json` là `1.41.0`, `plugins/engineering/.manifest.json` là `2.19.0`, `workflows/.manifest.json` là `3.22.0`; kiểm: `grep '"version"' core/.manifest.json plugins/engineering/.manifest.json workflows/.manifest.json`.
- [ ] **AC8.2** — Given version đã bump When chạy `npm run build`, `node cli/lib/versions.mjs --lock`, `node test/validate.mjs --build --only versions` Then cả ba exit 0 và `plugins/_versions.lock.json` khớp build.
- [ ] **AC8.3** — Given build mới When đo `SKILL.md` của `workflow-feature` và `workflow-bugfix` Then độ dài ≤ 14.999 ký tự; kiểm: `node -e` đọc từng file trong `build/claude/plugins/workflows/skills/workflow-feature/SKILL.md` và `workflow-bugfix/SKILL.md` và `process.exit(s.length <= 14999 ? 0 : 1)`.
- [ ] **AC8.4** — Given thay đổi hoàn tất When chạy routing Then `node scripts/routing-score.mjs` exit 0, `git diff master --name-only -- test/routing/rank1.lock.json` rỗng, và `git diff master -U0 -- core plugins workflows | grep "^[-+]description:"` rỗng.
- [ ] **AC8.5** — Given nhánh đã commit When chạy `npm test` ở worktree và trên clone sạch Then ở worktree chỉ ca `P4e AC1.3` có thể đỏ (lỗi môi trường đã biết); trên clone sạch không có ca đỏ, thoát 0. Kiểm: ghi kết quả hai lần chạy vào ledger hoặc báo cáo.
- [ ] **AC8.6** — Given nhánh When chạy `git diff master --name-only` Then mọi đường dẫn thuộc danh sách trong `design.md` mục "Bản đồ file"; kiểm: `git diff master --name-only | grep -v -E "^(core/skills/plan-execution/|core/skills/artifact-templates/references/quality-bar\.template\.md|core/\.manifest\.json|plugins/engineering/skills/engineering-plan-writing/|plugins/engineering/\.manifest\.json|workflows/feature/|workflows/bugfix/|workflows/\.manifest\.json|plugins/_versions\.lock\.json|test/content/46-quality-bar\.pin\.mjs|test/content/61-quality-bar-setup\.pin\.mjs|docs/specs/workflows/spec\.md|docs/specs/artifact-templates/spec\.md|docs/requests/2026-12-08-project-quality-bar-setup/)"` rỗng.

## Rủi ro, giả định và câu hỏi mở
- [giả định] Dò lệnh từ file build/CI cho ra lệnh đúng; thẻ xác nhận là chốt cuối, nên sai ở đây sẽ được người dùng sửa trước khi ghi file.
- [giả định] Ngưỡng coverage được khai sẵn trong cấu hình (jacoco, nyc/jest, coverage.py); project không khai thì ngưỡng để trống.
- [giả định] Số `61` còn trống cho file pin mới `test/content/61-quality-bar-setup.pin.mjs`; kiểm khi lập plan.
- **Rủi ro (đã biết):** thẻ làm workflow dài hơn ở lần chạy đầu (từ brief). Giảm bằng tối đa 3 câu, một tin nhắn, có lựa chọn bỏ qua.
- **Rủi ro (đã biết):** trần 14.999 ký tự của `SKILL.md` workflow. Headroom hiện tại 126 (feature) và 89 (bugfix) ký tự. Thay đổi `WORKFLOW.md` phải ngắn; chi tiết vào reference. Vượt trần → contract `test/contract/50-workflows.contract.mjs` đỏ.
- **Rủi ro (đã biết):** cấu hình `chỉ cuối` có thể bỏ review từng task ở task rủi ro nếu sàn không được cài đúng. Pin test kiểm văn bản, không kiểm hành vi. Trial S4 (task đụng đường dẫn nhạy cảm dưới cấu hình `chỉ cuối`) kiểm tay.
- **Rủi ro (đã biết):** [Inference] theo mẫu quan sát được, agent có thể không làm đúng quy tắc mô tả trong reference dù văn bản đã có; grep chỉ chứng minh văn bản, không chứng minh hành vi của model. Trial S1–S4 là bằng chứng hành vi.
- **Đã chốt ở G1: hướng (b).** Bối cảnh: với workflow `feature`, "commit đầu của nhánh request" có thể là commit của task 1, khi đó file quality-bar nằm ngoài `**Files:**` của task 1 và task-size sẽ coi đó là đổi ngoài danh sách. Hai hướng: (a) giữ nguyên theo brief và plan khai file trong task đầu; (b) commit riêng `docs(quality-bar)` làm commit đầu của nhánh. Mặc định agent đề xuất: (b). Hướng (b) lệch chữ "cùng commit đầu" của brief, cần người duyệt chốt.
- **Câu hỏi mở:** người duyệt G3 phụ (mục Review) chỉ được ghi nhận và hiện ở thẻ G3; không chặn merge. [giả định] người dùng chấp nhận hành vi này.

## Quyết định liên quan (ADR)
Không có ADR. Quyết định là một reference, một template và các sửa đổi nhỏ ở điểm đọc; đảo lại không tốn nhiều và không ảnh hưởng nhiều nơi. Lựa chọn vị trí reference và định dạng mục Review được ghi trong `design.md`, mục "Quyết định của agent".
