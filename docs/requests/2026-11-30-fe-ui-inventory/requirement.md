# Requirement: Kiến thức UI của project cho agent frontend (ui-inventory)

## Yêu cầu gốc
Hệ thống PHẢI cho agent frontend một nguồn duy nhất, đọc được, liệt kê "project này đang có gì" về UI: component dùng chung, token, pattern trạng thái, thứ bị cấm import trực tiếp. Nguồn phải sinh được cho cả project mới lẫn project đã có code, được các skill và agent frontend đọc trước khi sinh hay sửa UI, và đi kèm một lớp chặn tự động để agent không dựng lại component đã có hay đi ngoài token. Nguồn: yêu cầu người dùng; khảo sát ở session chính (hướng A, ba lớp).

## Bối cảnh
- Mỗi project frontend có component chung và style riêng, nhưng không skill nào liệt kê chúng. `design-system.md` và `component-map.md` chỉ do `frontend-init` tạo, mà `frontend-init` chỉ dành cho project mới (`invoke: once`, `disable-model-invocation: true`). `component-map.md` là cây màn hình dự kiến, không phải danh sách component chung thật.
- Repo chưa có template nào cho `design-system.md`/`component-map.md`: thư mục `core/skills/artifact-templates/references/project-knowledge/` chỉ có 6 file (architecture, code-convention, domain-context, project-overview, source-structure, tech-stack.yml). `engineering-codebase-onboarding` ghi project-knowledge cho project cũ nhưng không ghi design-system hay component.
- Chỉ `frontend-implement` (và các agent implementer, reviewer, test-writer) đọc `design-system.md`/`component-map.md`. `frontend-fix`, `frontend-refactor`, `frontend-data-integration` không nhắc design-system hay component chung. `frontend-code-review` có đọc `design-system.md` nhưng không có tiêu chí "dựng lại component đã có" hay "màu/spacing ngoài token".
- `workflow-feature` và `workflow-bugfix` không kiểm kiến thức UI của project trước khi làm.

## Mục tiêu và success criteria
- Mục tiêu: file `project-knowledge/ui-inventory.md` do skill mới `frontend-ui-inventory` quét ra, được 4 skill FE + 4 agent FE + plan + review + 2 workflow nối vào, kèm rule lint đề xuất.
- Success criteria (kiểm được):
  - Skill mới có mặt, được build và validate, có tên trong `plugins/_published.json` (AC1.1, AC7.1).
  - Template có đủ 6 mục là contract mà các skill khác đọc (AC1.2, AC1.3).
  - 4 skill + 4 agent FE đọc `ui-inventory.md`; 3 skill dừng khi thiếu, `frontend-fix` chỉ cảnh báo (AC2.1–AC2.4).
  - `check-request.mjs` có W24 cho task `FE-UI` thiếu `**UI dùng:**`, có test đơn vị (AC3.1, AC3.2).
  - `npm test` không thêm test đỏ ngoài 3 test đã biết ở baseline, điểm routing không thấp hơn lock (AC7.2, AC7.4).

## Phạm vi và ngoài phạm vi
- Trong phạm vi: skill mới `frontend-ui-inventory` + template trong skill; nối `frontend-implement`, `frontend-refactor`, `frontend-data-integration`, `frontend-fix`, `frontend-init`, `frontend-code-review` (+ `references/component-mapping.md`, `references/review-dimensions.md`); 4 agent `frontend-implementer`, `frontend-fixer`, `frontend-reviewer`, `frontend-data-integrator`; `engineering-plan-writing` (`plan-structure.md`, `self-review.md`); `check-request.mjs` (W24) cùng chỗ mô tả mã W; `workflows/feature` Bước 2 và `workflows/bugfix` Bước 2; `plugins/_published.json`; test; bump version và lock.
- Ngoài phạm vi (non-goal): script quét UI trong repo aip (quét bằng Grep/Glob của agent; script là follow-up); cài package; đổi vai trò của `design-system.md`/`component-map.md`; plugin backend; template ở `artifact-templates/references/project-knowledge/`; đổi kiến trúc Feature-Based/FSD/Micro-FE; sửa `frontend-test-writer` và `engineering-codebase-onboarding`.
- Anti-goal: project backend nhận file FE qua `aip init --full`; ghi vào config ESLint của project khi chưa có đồng ý rõ trong chính lượt đó; làm điểm routing hiện có tụt dưới lock; làm `frontend-init` thôi chạy-một-lần hoặc bật model-invocation.

## Actors
- Agent frontend (implementer, fixer, reviewer, data-integrator): đọc inventory khi sinh, sửa, review UI.
- Session chính: chạy skill quét, đưa đề nghị thiếu inventory ở workflow, trình bảng quét.
- Người dùng / người duyệt: duyệt bảng quét trước khi ghi, đồng ý hay từ chối ghi config ESLint, duyệt diff.

## Functional requirements
- **R1** — Skill `frontend-ui-inventory` (plugin frontend, gọi được nhiều lần, model-invocable) quét code thật của project đã có code và ghi `project-knowledge/ui-inventory.md` theo template đi kèm skill; có cổng ⏸ trình bảng trước khi ghi; quét lại giữ nguyên mục `## Ghi chú của team`; viết đoạn config ESLint đề xuất vào mục `## Rule lint đề xuất`, chỉ ghi vào config ESLint của project khi người dùng đồng ý rõ trong chính lượt đó; không cài package.
- **R2** — `frontend-implement`, `frontend-refactor`, `frontend-data-integration`, `frontend-fix` và 4 agent FE đọc `ui-inventory.md` ở bước nạp context; thiếu file thì `frontend-implement`, `frontend-refactor`, `frontend-data-integration` dừng và đề nghị chạy `frontend-ui-inventory`, còn `frontend-fix` chỉ ghi cảnh báo rồi làm tiếp; `component-mapping.md` đặt inventory là thứ tự ưu tiên số 1.
- **R3** — Task `FE-UI` của plan (và `FE-INT` khi đụng UI) ghi `**UI dùng:**`; task tạo component dùng chung mới có `project-knowledge/ui-inventory.md` trong `**Files:**`; `check-request.mjs` cảnh báo W24 khi task `FE-UI` thiếu `**UI dùng:**`.
- **R4** — `frontend-code-review` có tiêu chí "Tái dùng UI" dùng thang severity hiện có, thiếu inventory thì ghi không kiểm được tiêu chí này.
- **R5** — `workflow-feature` Bước 2 đưa đề nghị chạy `frontend-ui-inventory` vào tin nhắn gom khi phạm vi có FE mà project đích thiếu inventory; `workflow-bugfix` chỉ ghi một dòng cảnh báo.
- **R6** — `frontend-init` tạo `ui-inventory.md` (khung rỗng) qua `frontend-ui-inventory`.
- **R7** — Đăng ký, đo và phát hành: thêm vào `plugins/_published.json`, có dữ liệu routing, bump version bốn manifest, lock, suite không thêm test đỏ.

## Ràng buộc
- Node 20+, zero-dep; UTF-8 không BOM, LF; nội dung skill/agent/workflow tiếng Việt có dấu.
- Skill mới tuân `cli/lib/conventions.mjs` (frontmatter, `description` ≤ 500 ký tự kết bằng `Không dùng khi … → <id>.`, H2 `## Quy trình…` và `## Ranh giới an toàn…`).
- Mọi thay đổi nội dung chiếu phải bump version của plugin sở hữu (`plugins/frontend`, `plugins/engineering`, `workflows`, `core`) rồi `npm run build` và `node cli/lib/versions.mjs --lock`.
- Task của plan: kind `DOCS` cho skill, agent, workflow, reference; `TOOLING` cho W24 và test.

## Tiêu chí chấp nhận

### R1 — Skill quét và template
- [ ] **AC1.1** — Given repo sau khi sửa When đọc `plugins/frontend/skills/frontend-ui-inventory/SKILL.md` và chạy `node test/validate.mjs --build` Then frontmatter có `name: frontend-ui-inventory`, `invoke: per-request`, không có khoá `disable-model-invocation`, và validate đạt (quy ước `description`, H2, nội dung trung tính).
- [ ] **AC1.2** — Given `plugins/frontend/skills/frontend-ui-inventory/references/ui-inventory.template.md` When pin đọc các heading Then có đủ 6 mục `## Component dùng chung`, `## Token`, `## Pattern trạng thái`, `## Cấm`, `## Rule lint đề xuất`, `## Ghi chú của team`, và bảng của `## Component dùng chung` có đúng các cột `Component | Import | Dùng khi | Variant/props chính | Thay cho | Số chỗ dùng`.
- [ ] **AC1.3** — Given template ở AC1.2 When pin đọc phần đầu file Then có dòng header cho `Import gốc`, `Lib nền`, `Ngày quét`, `Commit quét`.
- [ ] **AC1.4** — Given repo sau khi sửa When kiểm `core/skills/artifact-templates/references/project-knowledge/` Then không có file `ui-inventory.md` hay `ui-inventory.template.md`, nên `aip init --full` không chép inventory vào project nào (kể cả project backend).
- [ ] **AC1.5** — Given `SKILL.md` của skill mới When đọc mục Quy trình và Ranh giới an toàn Then: có cổng ⏸ trình bảng quét trước khi ghi; file ghi duy nhất là `project-knowledge/ui-inventory.md` (cộng config ESLint khi người dùng đồng ý rõ trong lượt đó); không cài package, plugin ESLint chưa cài thì chỉ đề xuất; quét lại trình diff so với file cũ và giữ nguyên chữ của `## Ghi chú của team`; cột `Dùng khi` suy từ tên và props được gắn `[giả định]` cho tới khi người duyệt sửa. Kiểm ở review, không pin văn xuôi.
- [ ] **AC1.6** — Given nhánh đã xong When `git diff --name-only --diff-filter=A <merge-base>..HEAD` Then không có file `.mjs`, `.js` hay `.sh` mới ngoài `test/` (skill mới không có thư mục `scripts/`).
- [ ] **AC1.7** — Given `SKILL.md` của skill mới When đọc Quy trình Then có chế độ khung rỗng chỉ cho project mới: không có mã `.tsx`/`.ts` nào hoặc được gọi từ `frontend-init`, và chưa có `ui-inventory.md`; khi đó ghi template rỗng, không qua cổng ⏸ trình bảng, với `Ngày quét` là ngày hôm nay, `Commit quét` là `chưa có` khi không có git hoặc HEAD, và dòng giữ chỗ của `## Token`, `## Cấm`, `## Pattern trạng thái` ghi `chưa có`. Project có mã mà không tìm thấy thư mục UI dùng chung thì skill dừng, không ghi file, báo thư mục không tìm thấy và hỏi đường dẫn đúng. Frontmatter có `runsIn: execute`. Kiểm ở review. (Chốt ở G3: người dùng chọn cách hiểu B của câu hỏi review cuối.)
- [ ] **AC1.8** — Given `SKILL.md` của skill mới When đọc Ranh giới an toàn và bước ghi rule lint Then: skill chỉ ghi token thiết kế (màu, spacing, font) vào `ui-inventory.md`, gặp giá trị giống khoá, token hay chuỗi kết nối thì bỏ qua và chỉ nêu tên file:dòng trong báo cáo, mask giá trị, cho mọi file `.env*`; ghi vào config ESLint của project là một bước hỏi riêng nêu file config cụ thể, tách khỏi cổng ghi `ui-inventory.md`; `Commit quét` chỉ đọc bằng `git rev-parse --short HEAD`. Kiểm ở review.

### R2 — Nối skill và agent FE
- [ ] **AC2.1** — Given `SKILL.md` của `frontend-implement`, `frontend-refactor`, `frontend-data-integration`, `frontend-fix` When pin đọc từng file Then mỗi file nhắc `project-knowledge/ui-inventory.md` ở bước nạp context `### 0. Nạp context` (cả 4 skill đều có mục này).
- [ ] **AC2.2** — Given `SKILL.md` của `frontend-implement`, `frontend-refactor`, `frontend-data-integration` When thiếu `ui-inventory.md` Then skill dừng và đề nghị chạy `frontend-ui-inventory`; Given `frontend-fix` thiếu file đó Then skill ghi cảnh báo vào báo cáo và làm tiếp. Pin kiểm cả 4 file nhắc tên `frontend-ui-inventory`; hành vi dừng so với cảnh báo kiểm ở review.
- [ ] **AC2.3** — Given 4 file `plugins/frontend/agents/frontend-implementer.md`, `frontend-fixer.md`, `frontend-reviewer.md`, `frontend-data-integrator.md` When pin đọc từng file Then bước 1 của mục Quy trình trong mỗi file nhắc `ui-inventory.md`.
- [ ] **AC2.4** — Given `plugins/frontend/skills/frontend-implement/references/component-mapping.md` When đọc mục "Thứ tự ưu tiên" Then mục số 1 nêu `ui-inventory.md` trước component library và wrapper dò tay.
- [ ] **AC2.5** — Given `frontend-implement` When task tạo một component dùng chung mới Then Definition of Done của skill đòi cập nhật dòng tương ứng trong `project-knowledge/ui-inventory.md` trong cùng task. Kiểm ở review.
- [ ] **AC2.6** — Given `frontend-implement` Bước 4 và `plugins/frontend/agents/frontend-implementer.md` When đọc Then hai nơi cùng điều kiện: cập nhật inventory khi `**Files:**` của task có `project-knowledge/ui-inventory.md`, chỉ thêm hoặc sửa dòng của component mới và không động vào `## Ghi chú của team`; cột `Dùng khi` của dòng mới gắn `[giả định]`. Kiểm ở review.

### R3 — Plan và W24
- [ ] **AC3.1** — Given plan có task kind `FE-UI` When chạy `checkRequest` Then: task thiếu `**UI dùng:**` cho đúng 1 cảnh báo `W24`; task có `**UI dùng:**` nội dung không rỗng cho 0 `W24`; task `**UI dùng:**` để trống cho 1 `W24`; task kind `FE-INT`, `BE`, `DOCS` thiếu dòng này cho 0 `W24`; plan không có task cho 0 `W24`. Một test tham số hoá trong `test/contract/35-artifact-templates.contract.mjs`, theo mẫu W21 ở mục 8 của file.
- [ ] **AC3.2** — Given `parts/01-a/plan.md` có task `FE-UI` thiếu `**UI dùng:**` When chạy `checkRequest` với khoá `parts/01-a/plan.md` Then có đúng 1 `W24` mang `file` là `parts/01-a/plan.md`.
- [ ] **AC3.3** — Given `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` và `self-review.md` When pin đọc Then `plan-structure.md` nêu trường `**UI dùng:**` và quy tắc task tạo component dùng chung mới ghi `project-knowledge/ui-inventory.md` vào `**Files:**`; `self-review.md` kiểm hai điểm đó bằng một câu gộp vào mục 6 có sẵn (giữ đúng 6 mục, vì `test/content/31-workflow-self-sufficient.pin.mjs` và các chỗ ghi "6 mục" ghim con số này); `plan-structure.md` thêm W24 cạnh dòng mô tả W17/W21.
- [ ] **AC3.4** — Given mọi file hiện nhắc mã W23 trong danh sách mã cảnh báo (`check-request.mjs` dòng mô tả đầu file, `core/skills/artifact-templates/SKILL.md`, `references/docs-conventions.md`, `README.md`, `README_VI.md`, `CLAUDE.md`) When `grep W24` Then mỗi file có dải mã (vd "W1–W23") đổi dải thành W24 và mỗi file nhắc W23 lẻ có thêm một câu ngắn về W24; `finish.md` và test không thuộc nhóm này. Không đổi chuỗi "`frontend` (10 skills published" trong `CLAUDE.md` vì `test/content/12-frontend-performance.pin.mjs` ghim chuỗi đó.

### R4 — Review
- [ ] **AC4.1** — Given `plugins/frontend/skills/frontend-code-review/references/review-dimensions.md` When pin đọc Then có tiêu chí tên "Tái dùng UI" nhắc `ui-inventory.md`; đối chiếu ở review: dựng lại component đã có trong inventory → `major`; import trực tiếp thứ nằm trong `## Cấm` → `major`; literal màu/spacing ngoài token → `minor`; thiếu inventory → ghi vào phần "chưa soát" là không kiểm được tiêu chí, không dựng finding. Tên mức đúng thang `blocker | major | minor | nit` của file.
- [ ] **AC4.2** — Given `plugins/frontend/skills/frontend-code-review/SKILL.md` When pin đọc Then bước nạp context nhắc `project-knowledge/ui-inventory.md`.

### R5 — Workflow
- [ ] **AC5.1** — Given `workflows/feature/WORKFLOW.md` When đọc Bước 2 Then khi phạm vi `frontend` hoặc `fullstack` mà project đích chưa có `project-knowledge/ui-inventory.md`, đề nghị chạy `frontend-ui-inventory` nằm trong tin nhắn gom; người dùng đồng ý thì skill chạy sau câu trả lời tin gom, trên nhánh `feature/<slug>` (không ghi lên nhánh protected), và xong trước Bước 4; workflow vẫn 7 bước, `graph.json` không đổi, `checkGraph`/`checkGraphAgainstBody` đạt (trường **Thực hiện** của Bước 2 không đổi).
- [ ] **AC5.2** — Given `workflows/bugfix/WORKFLOW.md` When đọc Bước 2 Then phía FE mà thiếu inventory chỉ ghi một dòng cảnh báo vào Evidence, không dừng, `**Gate:**` và `graph.json` không đổi.
- [ ] **AC5.3** — Given `workflows/feature/WORKFLOW.md` When đọc Bước 2 và mục Checkpoint Then: đề nghị chạy `frontend-ui-inventory` trong tin nhắn gom nêu hệ quả của việc từ chối (task `FE-UI`/`FE-INT` sẽ dừng ở implementer cho tới khi có inventory); đề nghị nêu cổng ⏸ của skill vẫn áp dụng (trình bảng tóm tắt, chờ đồng ý rồi mới ghi); danh sách chỗ dừng của request ở mục Checkpoint có thêm cổng ⏸ của inventory khi người dùng đã đồng ý ở tin gom; `**Ràng buộc:**`, `**Gate:**`, trường **Thực hiện**, số bước và `graph.json` không đổi. Kiểm ở review và `node test/validate.mjs --build --only workflows`.

### R6 — frontend-init
- [ ] **AC6.1** — Given `plugins/frontend/skills/frontend-init/SKILL.md` When đọc Bước 4 Then bước tạo `project-knowledge/ui-inventory.md` (khung rỗng, project mới) qua skill `frontend-ui-inventory`; frontmatter vẫn `invoke: once` và `disable-model-invocation: true`.

### R7 — Đăng ký, đo, phát hành
- [ ] **AC7.1** — Given `plugins/_published.json` When pin đọc Then danh sách `published` chứa `frontend/frontend-ui-inventory`.
- [ ] **AC7.2** — Given `test/routing/frontend-ui-inventory.json` có ≥ 3 positive và ≥ 2 negative When chạy `node scripts/routing-score.mjs` và `node test/validate.mjs --only routing-score` Then `positive.threshold` và `negative.threshold` trong `test/routing/rank1.lock.json` không thấp hơn lúc đầu (70 và 94) và suite routing đạt.
- [ ] **AC7.3** — Given `plugins/frontend/.manifest.json`, `plugins/engineering/.manifest.json`, `workflows/.manifest.json`, `core/.manifest.json` đã bump When chạy `npm run build`, `node cli/lib/versions.mjs --lock`, rồi `node test/validate.mjs --only versions` Then đạt (lock khớp build).
- [ ] **AC7.4** — Given baseline 9728 pass, 3 fail When chạy `npm test` sau khi sửa (tổng số test tăng do test mới) Then số test fail không vượt 3 và đúng là ba test đã biết: `P4e AC1.3: Grep glob bí mật phụ thuộc full hiệu lực`, hai test thời gian `hook-copy-alias-brace AC3.4`.
- [ ] **AC7.6** — Given `test/install.test.mjs` và `test/content/12-frontend-performance.pin.mjs` đang ghim đúng 11 skill frontend published When thêm skill mới Then hai test được đổi sang 12 (chỉ đổi con số và danh sách id, không bỏ kiểm) và đạt.
- [ ] **AC7.5** — Given nhánh đã xong When `git diff --name-only <merge-base>..HEAD` Then danh sách không chứa `plugins/backend/`, `cli/`, `adapters/`, `core/skills/artifact-templates/references/project-knowledge/`, `plugins/frontend/templates/` hay file `design-system.md`/`component-map.md` nào.

## Điểm chạm data / contract
- Contract giữa các skill: tên file `project-knowledge/ui-inventory.md` và 6 heading của template (AC1.2); không có API, DB hay `docs/contracts/` liên quan.
- Đọc/ghi file ở project đích: `project-knowledge/ui-inventory.md` (ghi); `package.json`, `tailwind.config.*`, mã nguồn UI (đọc); config ESLint (ghi chỉ khi người dùng đồng ý).
- Spec sống: `workflows`, `artifact-templates` (xem `design.md`, mục Ảnh hưởng spec).

## Rủi ro, giả định, câu hỏi mở
- Rủi ro và giả định chi tiết ở `design.md` mục "Rủi ro và câu hỏi mở".
- [giả định] Thư mục UI dùng chung dò được bằng heuristic (`src/components`, `src/shared/ui`, `packages/ui*`, `src/ui`) khi `architecture.md`/`source-structure.md` không nêu; cơ sở là các vị trí blueprint kiến trúc liệt kê ở `component-mapping.md`. Sai thì cổng ⏸ cho người dùng sửa thư mục trước khi ghi.
- [Unverified] Skill mới thêm một ứng viên vào tập chấm routing, có thể kéo prompt của `frontend-implement`/`frontend-init` khỏi hạng 1; chưa đo.
- Câu hỏi mở: không có; đầu vào đã chốt đủ.

## Quyết định liên quan (ADR)
Không có ADR: thêm skill và file tài liệu mới trong plugin, không đổi kiến trúc. Quyết định ghi trong `design.md`.
