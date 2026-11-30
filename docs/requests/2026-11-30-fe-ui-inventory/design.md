# Thiết kế: Kiến thức UI của project cho agent frontend (ui-inventory)
- Ngày: 2026-11-30
- Trạng thái: merged 89312696
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do
Agent frontend không có nguồn nào cho biết project đang có component chung nào, token nào, thứ gì bị cấm import trực tiếp. `design-system.md` và `component-map.md` chỉ do `frontend-init` tạo, mà skill đó chỉ chạy cho project mới. `component-map.md` là cây màn hình dự kiến, không phải danh sách component thật. Chỉ `frontend-implement` (và vài agent) đọc hai file đó; `frontend-fix`, `frontend-refactor`, `frontend-data-integration` không nhắc tới, `frontend-code-review` không có tiêu chí "dựng lại component đã có". Kết quả: agent dựng lại component đã có, dùng màu và spacing ngoài token, và project cũ không có file nào để đọc.

- Goal: một file `project-knowledge/ui-inventory.md` do máy quét ra, được các skill/agent/plan/review/workflow FE đọc, kèm rule lint đề xuất để chặn tự động.
- Non-goal: script quét UI trong repo aip; cài package; đổi `design-system.md`/`component-map.md`; plugin backend; đổi kiến trúc UI.
- Anti-goal: project backend nhận file FE qua `aip init --full`; ghi config ESLint khi chưa có đồng ý; làm routing tụt dưới lock; `frontend-init` thôi chạy-một-lần.

## Quyết định đã chốt
Hướng chọn và hướng bị loại (từ khảo sát ở session chính):
- **A (chọn): ba lớp.** Lớp 1 nguồn: skill mới quét code thật ghi `ui-inventory.md`. Lớp 2 nối: skill, agent, plan, review và workflow FE đọc file này. Lớp 3 chặn: rule ESLint đề xuất nằm trong inventory. Đánh đổi: nhiều file nội dung phải sửa đồng bộ (4 skill, 4 agent, 2 workflow, 2 reference, plan, W24).
- **B (loại): chỉ nối skill vào `design-system.md`/`component-map.md` có sẵn, không skill mới.** Rẻ, nhưng project cũ vẫn không có file để đọc và `component-map.md` không chứa component chung thật.
- **C (loại): chỉ lint.** Chặn chắc, nhưng khi viết mới agent không biết nên dùng component nào; lint chỉ báo sau khi đã viết sai.

Quyết định D1–D4 (người dùng đã chốt):
- **D1 — skill mới `frontend-ui-inventory`** (plugin frontend, published, gọi được nhiều lần, model-invocable): quét code thật của project đã có code và ghi `project-knowledge/ui-inventory.md`; `frontend-init` dùng nó để tạo khung rỗng cho project mới. Loại: thêm mode vào `frontend-init` (skill đó chạy-một-lần, tắt model-invocation); loại: mở rộng `engineering-codebase-onboarding` (trộn kiến thức FE vào skill chung).
- **D2 — file mới `ui-inventory.md` do máy sinh, có template.** `design-system.md` giữ phần người viết (token, nguyên tắc), `component-map.md` giữ cây màn hình. Loại: khối marker trong `design-system.md` (trộn nội dung người và máy trong một file).
- **D3 — thiếu `ui-inventory.md`:** `frontend-implement`, `frontend-refactor`, `frontend-data-integration` DỪNG và đề nghị chạy `frontend-ui-inventory`; `frontend-fix` và `workflow-bugfix` chỉ ghi cảnh báo rồi làm tiếp (fix tối thiểu ít khi tạo UI mới).
- **D4 — lớp chặn tự động:** skill viết đoạn config ESLint đề xuất vào mục `## Rule lint đề xuất` (vd `no-restricted-imports` chặn import trực tiếp component lib đã có wrapper, rule chặn literal hex và giá trị Tailwind tuỳ ý); chỉ ghi vào config ESLint của project khi người dùng đồng ý rõ trong chính lượt đó; không cài package, plugin ESLint chưa cài thì chỉ đề xuất. Repo aip không thêm script quét UI.

## Quyết định của agent
Các mục dưới do session chính đề xuất và chưa được người dùng duyệt riêng; nêu ở G1 để người duyệt cắt hoặc sửa.
- **G1a — template nằm trong skill, không ở `artifact-templates`.** `plugins/frontend/skills/frontend-ui-inventory/references/ui-inventory.template.md`. Lý do: `INIT_DOC_MAP` trong `cli/lib/templates.mjs` (dòng 18, mục `project-knowledge/`) chép cả thư mục `references/project-knowledge/` vào mọi project của `aip init --full`; đặt ở đó thì project backend nhận file FE (AC1.4).
- **G1b — mục của template là contract các skill khác đọc:** header (Import gốc, Lib nền, Ngày quét, Commit quét); `## Component dùng chung` (bảng `Component | Import | Dùng khi | Variant/props chính | Thay cho | Số chỗ dùng`); `## Token`; `## Pattern trạng thái` (loading/empty/error dùng component nào); `## Cấm` (import/khuôn không được dùng trực tiếp); `## Rule lint đề xuất`; `## Ghi chú của team` (người viết, giữ nguyên chữ khi quét lại). Cột `Dùng khi` là suy đoán từ tên và props nên gắn `[giả định]` cho tới khi người duyệt sửa.
- **G1c — quy trình skill.** Dò lib nền từ `package.json`; thư mục UI dùng chung lấy từ `project-knowledge/architecture.md`/`source-structure.md` nếu có, không thì heuristic (`src/components`, `src/shared/ui`, `packages/ui*`, `src/ui`); liệt kê component export; đếm số chỗ import; tìm chỗ import trực tiếp lib để biết component nào đã có wrapper; token từ `tailwind.config.*`, theme, CSS variables. Cổng ⏸ trình bảng trước khi ghi file. Chỉ đọc mã nguồn; chỉ ghi `ui-inventory.md` (và config ESLint khi được đồng ý). Quét lại: trình diff so với file cũ, giữ nguyên `## Ghi chú của team`. Skill không có script (dùng Grep/Glob); quét bằng script là follow-up.
- **G1d — `frontend-init` Bước 4** tạo `ui-inventory.md` qua skill `frontend-ui-inventory` (khung rỗng cho project mới), cạnh `design-system.md` và `component-map.md`.
- **G1e — Bước 0 của `frontend-implement`, `frontend-refactor`, `frontend-data-integration`, `frontend-fix`** và mục đọc của 4 agent (implementer, fixer, reviewer, data-integrator) thêm `ui-inventory.md`; `component-mapping.md` đặt inventory là thứ tự ưu tiên số 1 (trước component lib và wrapper dò tay); DoD của `frontend-implement`: task tạo component dùng chung mới cập nhật dòng inventory trong cùng task.
- **G1f — `engineering-plan-writing`:** task `FE-UI` (và `FE-INT` khi đụng UI) ghi `**UI dùng:**` (component trong inventory sẽ dùng; component dùng chung mới nếu có). Task tạo component dùng chung mới có `project-knowledge/ui-inventory.md` trong `**Files:**`. `check-request.mjs` thêm W24 khi task `FE-UI` thiếu `**UI dùng:**`, advisory như W17/W21. Trường rỗng coi như thiếu; script không kiểm nội dung. `FE-INT` không bị W24 vì không phải task nào cũng đụng UI.
- **G1g — `frontend-code-review`:** tiêu chí "Tái dùng UI" trong `review-dimensions.md`, đặt trong Trục 3 "Đơn giản hoá & tái dùng". Dựng lại component đã có trong inventory → `major`; import trực tiếp thứ nằm trong `## Cấm` → `major`; literal màu/spacing ngoài token → `minor`; thiếu inventory → ghi "chưa soát: không kiểm được tiêu chí Tái dùng UI", không bịa finding. Thang severity hiện có của file là `blocker | major | minor | nit`, tên mức được dùng nguyên.
- **G1h — workflow.** `workflow-feature` Bước 2: phạm vi `frontend`/`fullstack` mà project đích chưa có `ui-inventory.md` thì đề nghị chạy `frontend-ui-inventory` đi vào tin nhắn gom, trước Bước 4. `workflow-bugfix` Bước 2: phía FE thiếu inventory thì một dòng cảnh báo trong Evidence, không dừng. Chữ mới nằm ở Hành động/Evidence, không thêm vào trường **Thực hiện**, vì `checkGraphAgainstBody` (R5 của spec `workflows`) so tập skill/agent của trường đó với `run.skills`/`run.agents` của `graph.json` và request này không đổi `graph.json`.
- **G1i — version và phát hành.** Bump `plugins/frontend/.manifest.json` (đang 1.17.4), `plugins/engineering/.manifest.json` (2.17.2), `workflows/.manifest.json` (3.17.5), `core/.manifest.json` (1.37.4; W24), rồi `npm run build` và `node cli/lib/versions.mjs --lock`. Thêm `frontend/frontend-ui-inventory` vào `plugins/_published.json`. Thêm `test/routing/frontend-ui-inventory.json`; `node scripts/routing-score.mjs` không được thấp hơn lock (hiện 70 positive, 94 negative); checklist `aip-add-content` cũng đòi skill mới có dữ liệu routing.
- **G1j — plan:** một plan gốc, không chia part; kind `DOCS` cho skill, agent, workflow, reference; `TOOLING` cho W24 và test.
- Không sửa `plan.template.md` trong request này (`**UI dùng:**` mô tả ở `plan-structure.md`); không sửa `frontend-test-writer`.
- **G1k — từ builder check:** (1) `self-review.md` giữ đúng 6 mục, kiểm `**UI dùng:**` bằng một câu gộp vào mục 6, vì pin `31-workflow-self-sufficient` và các chỗ ghi "6 mục" ghim con số này; (2) hai test đang ghim 11 skill frontend published (`test/install.test.mjs`, `test/content/12-frontend-performance.pin.mjs`) đổi sang 12, chỉ đổi số và danh sách id (AC7.6); (3) skill mới `runsIn: execute` như 10/11 skill frontend, không lọt vào gói Cowork (`pack.mjs` chỉ gom `runsIn: plan`); (4) chế độ khung rỗng không qua cổng ⏸ khi không có thư mục UI dùng chung (AC1.7); (5) skill gọi từ `workflow-feature` chạy sau câu trả lời tin gom, trên nhánh `feature/<slug>`; (6) không thêm eval cho skill mới (checklist `aip-add-content` không bắt buộc).
- **Thứ tự task (cho plan):** thêm `_published.json` trước `test/routing/frontend-ui-inventory.json`, vì `routing-score` chỉ thấy id đã published; viết `description` rồi chạy `routing-score.mjs` ngay, trước các task nối. Task W24 chạy lại cả `test/contract/35-artifact-templates.contract.mjs` (có snapshot cảnh báo) và các pin `31`, `33`, `48` (có fixture `FE-UI`), vì W24 có thể chen vào số cảnh báo đang ghim.

## Quyết định khi thực thi (Ruling)
Chép từ ledger ở bước kết thúc nhánh, vì ledger nằm trong `.aip/` không vào nhánh:
- Cách chạy: Subagent + review từng task (người dùng chọn).
- Task 1 mở rộng `**Files:**` sang `plugins/frontend/.manifest.json`, chỉ sửa `description` để nêu `frontend-ui-inventory` (contract "manifest nêu đủ skill published" đỏ nếu thiếu); `version` bump ở Task 9.
- Task 3 thêm vào Phạm vi của `frontend-implementer` một vế cho phép ghi dòng component mới vào `ui-inventory.md` khi `**Files:**` của task có file đó (agent không có `writeScope`, nên chỉ là câu chữ). Xử lý một finding `minor` của Task 2.
- AC3.3 ghi W24 cạnh mô tả W17/W21 còn brief Task 6 ghi W17/W18: giữ nguyên chữ AC, `plan-structure.md` có W24 cạnh cả W17/W18 và W21. Mâu thuẫn do chép W21 vào AC từ builder check.
- Task 8: `workflow-feature` chỉ đưa đề nghị vào tin gom ở Bước 2, skill chạy ở đầu Bước 3 trên `feature/<slug>`, không sửa `Ràng buộc` Bước 2 (Global Constraints chỉ cho thêm chữ ở Hành động/Evidence).
- Task 8 vòng sửa mở rộng `**Files:**` sang `plugins/frontend/skills/frontend-ui-inventory/SKILL.md` (Tiền đề và bước 1) để project mới của `frontend-init`, chưa có `package.json` và chưa có mã, vào được chế độ khung rỗng.
- Review cuối, `major` ngoài AC giữ mức gốc, chưa sửa: người dùng từ chối đề nghị `frontend-ui-inventory` ở Bước 2 thì task FE-UI/FE-INT đầu tiên ở Bước 5 sẽ dừng mà không được báo trước.
- G3 lần 1: người dùng chọn "Sửa thêm" và cách hiểu B cho AC1.7 (khung rỗng chỉ cho project mới, project có mã mà không tìm thấy thư mục UI thì dừng và hỏi đường dẫn). Request thêm AC1.7 (viết lại), AC1.8, AC2.6, AC5.3 và hai task sửa (Task 10 nội dung, Task 11 bump version frontend 1.18.1, workflows 3.17.7). Dòng Ruling trước đó về AC1.7 (giữ cách hiểu A chờ quyết) đã được thay bằng lựa chọn này.
- Review cuối lần 2, `major` ngoài AC chưa sửa, cần người dùng chọn: cách hiểu B làm project có mã mà thật sự không có thư mục UI dùng chung (component để trong từng feature, Next.js `app/` không có `components`) không thể có inventory qua skill (skill chỉ dừng và hỏi đường dẫn), nên task FE của project đó bị chặn; hai hướng: cho người dùng trả lời "không có" rồi ghi khung rỗng qua cổng ⏸ (nới AC1.7), hoặc giữ nguyên và nêu rõ người dùng phải tự tạo file.
- Số đo sau khi sửa: `node test/validate.mjs --build` 9810 pass, 1 fail là `P4e AC1.3` của baseline (hai test thời gian `hook-copy-alias-brace AC3.4` đỏ ở vài lần chạy trước do nhiễu tải, lần cuối đạt); vì `npm test` là chuỗi `&&` nên 13 suite sau đó chạy riêng, đều exit 0 (`install` 353 pass, `wizard` 66, `args` 36, `transcript-stats` 10, `transcript-usage` 95, `eval-run` 26, `statusline` 38, `status` 95, `route` 68). Routing: positive 71%, negative 94%, lock 70/94. Chạy lại: `node test/validate.mjs --build`, rồi từng `node test/<tên>.test.mjs`.

## Tiêu chí chấp nhận
Nằm ở [requirement.md](requirement.md) (AC1.1–AC7.6); không lặp ở đây.

## Thiết kế

### Ba lớp
| Lớp | Thành phần | Ai ghi | Ai đọc |
|---|---|---|---|
| 1. Nguồn | `project-knowledge/ui-inventory.md` | skill `frontend-ui-inventory` (chỉ file này, cộng config ESLint khi được đồng ý) | mọi thành phần lớp 2 |
| 2. Nối | 4 skill FE, 4 agent FE, `component-mapping.md`, `engineering-plan-writing`, `frontend-code-review`, 2 workflow, `frontend-init` | người sửa nội dung repo aip | đọc inventory ở project đích |
| 3. Chặn | mục `## Rule lint đề xuất` + config ESLint | skill đề xuất; ghi vào config chỉ khi người dùng đồng ý | ESLint của project |

### Luồng ở project đích
1. Project mới: `frontend-init` Bước 4 gọi `frontend-ui-inventory`; skill không thấy thư mục UI dùng chung nên ghi khung rỗng từ template (header trống, bảng không có dòng).
2. Project cũ: `workflow-feature` Bước 2 (hoặc người dùng) đề nghị chạy skill; skill quét, trình bảng ở cổng ⏸, ghi file sau khi người dùng duyệt.
3. Khi làm việc: `frontend-implement`/`refactor`/`data-integration` đọc inventory ở Bước 0, thiếu thì dừng; `frontend-fix` thiếu thì cảnh báo. Task tạo component dùng chung mới cập nhật dòng inventory trong cùng task, nên file không cũ đi theo thời gian.
4. Review: `frontend-code-review` áp tiêu chí "Tái dùng UI" dựa vào inventory.
5. Chặn: người dùng đồng ý thì skill ghi rule lint vào config ESLint; từ đó `eslint` báo import trực tiếp và literal ngoài token. Không đồng ý thì rule vẫn nằm trong inventory để người dùng tự áp.

### Ràng buộc kỹ thuật
- Skill tuân `cli/lib/conventions.mjs` và checklist `aip-add-content`: frontmatter `name, description, order, title, runsIn: execute, invoke: per-request`, không `disable-model-invocation`; câu hành động đầu của `description` ≤ 200 ký tự, kèm 3–5 trigger trong ngoặc kép; `description` ≤ 500 ký tự, kết bằng `Không dùng khi … → <id>.` trỏ tới id có thật (`frontend-implement`, `engineering-codebase-onboarding`, `frontend-init` là ứng viên); `description` không lặp nguyên văn trigger có dấu ngoặc kép của skill khác (`triggerCollisions`).
- Skill mới đặt `order` sau `frontend-manual-check` (11) và không đổi `order` của skill khác.
- W24 theo mẫu W17/W21 trong vòng task ở `checkRequest`: đọc trường `**UI dùng:**` bằng cùng cách quét từ heading `### Task <n>` tới heading kế tiếp; áp cho `plan.md` và `parts/*/plan.md`; chỉ khi `kind === 'FE-UI'`.
- `**UI dùng:**` là trường tự do, không là một phần của `taskField` của `task-brief.mjs`; brief của implementer vẫn chứa nguyên đoạn task nên agent thấy trường này.
- Chỗ nhắc dải mã W cần rà bằng `grep W23`: `check-request.mjs` dòng 2, `artifact-templates/SKILL.md`, `docs-conventions.md`, `README.md`, `README_VI.md`, `CLAUDE.md`; `finish.md` nhắc W23 vì lý do khác (spec sống) nên không đổi.

## Ảnh hưởng spec
- workflows: đổi R7, thêm R31
- artifact-templates: thêm R18

Viết ở bước gộp (`finish.md`). Spec sống chưa có năng lực riêng cho plugin frontend nên dùng năng lực gần nhất; [giả định] người duyệt đồng ý, nếu muốn tách `frontend` thành năng lực mới thì đổi khai báo ở đây. `workflows/R7` (đổi): `workflow-feature` Bước 2 thêm đề nghị chạy `frontend-ui-inventory` khi phạm vi có FE mà thiếu inventory. `workflows/R31` (thêm): `frontend-ui-inventory` và hợp đồng đọc `project-knowledge/ui-inventory.md` (6 mục template, 4 skill dừng hay cảnh báo, 4 agent, tiêu chí "Tái dùng UI" của review, `workflow-bugfix` cảnh báo). `artifact-templates/R18` (thêm): W24, task `FE-UI` thiếu `**UI dùng:**`, advisory, áp cho plan gốc và plan part. `skill-quality` giữ nguyên: R1 áp cho skill mới, không có R mới.

## Ngoài phạm vi và anti-goal
- Không script quét UI, không cài package, không tự sửa config lint khi chưa có đồng ý.
- Không đổi `design-system.md`/`component-map.md`, plugin backend, `artifact-templates/references/project-knowledge/`, `frontend-test-writer`, `engineering-codebase-onboarding`.
- Không đổi kiến trúc Feature-Based/FSD/Micro-FE, `graph.json` của workflow nào, số bước của workflow nào.

## Ràng buộc
- Node 20+, zero-dep; UTF-8 không BOM, LF; comment tiếng Việt có dấu theo `AGENTS.md`.
- Bump version bốn manifest rồi lock (G1i); skill mới ở trạng thái published khi và chỉ khi có mục trong `_published.json`.
- Plan: kind `DOCS` và `TOOLING`; không chia part.

## Kiểm thử
Theo `AGENTS.md` mục Testing: chỉ pin contract vận hành (tên file `ui-inventory.md` mà các skill đọc, heading của template, mã W24, tên skill trong `_published.json`); không pin văn xuôi.

| AC | Tầng | Cách kiểm |
|---|---|---|
| AC1.1, AC1.2, AC1.3, AC1.4 | pin nội dung | `test/content/57-fe-ui-inventory.pin.mjs`: frontmatter của skill, heading và cột của template, header, file không có ở `project-knowledge/` của artifact-templates |
| AC2.1, AC2.3, AC4.2 | pin nội dung | cùng file pin, một test tham số hoá "file X nhắc `ui-inventory.md`" cho 4 skill + 4 agent + code-review SKILL |
| AC2.2, AC2.4 | pin nội dung | 4 skill nhắc `frontend-ui-inventory`; mục "Thứ tự ưu tiên" của `component-mapping.md` nhắc inventory ở mục 1 |
| AC3.1, AC3.2 | đơn vị (hàm export) | một test tham số hoá W24 trong `test/contract/35-artifact-templates.contract.mjs` theo mẫu W21 (mục 8), thêm ca `parts/01-a/plan.md` |
| AC3.3, AC4.1, AC5.1, AC5.2, AC6.1 | pin nội dung | cùng file pin: `**UI dùng:**` ở `plan-structure.md`, "Tái dùng UI" ở `review-dimensions.md`, `frontend-ui-inventory` ở hai `WORKFLOW.md` và `frontend-init` |
| AC5.1 (graph) | contract hiện có | `node test/validate.mjs --build` (`50-workflows.contract.mjs`: `checkGraph`, `checkGraphAgainstBody`) |
| AC7.1 | pin nội dung | `_published.json` chứa tên skill |
| AC7.2 | contract hiện có | `node scripts/routing-score.mjs` và `node test/validate.mjs --only routing-score` |
| AC7.3 | suite | `node test/validate.mjs --only versions` |
| AC7.6 | test hiện có | `node test/install.test.mjs`, `node test/validate.mjs --only frontend-performance` |
| AC1.5, AC1.6, AC1.7, AC2.2 (hành vi), AC2.5, AC3.4, AC4.1 (mức severity), AC7.4, AC7.5 | review / lệnh | đọc ở review; `git diff --name-only <merge-base>..HEAD`; `grep W24`; `npm test` một lần ở cuối |

Tầng test: mỗi hành vi một test ở tầng thấp nhất; W24 chỉ test ở tầng đơn vị của `checkRequest`, không lặp ở pin nội dung.

## Để builder quyết
- Nội dung cụ thể của từng mục template, văn bản các bảng ví dụ và dòng mẫu.
- Thứ tự và câu chữ trong Quy trình của skill, miễn đủ cổng ⏸ và các giới hạn ở AC1.5.
- Chỗ chính xác trong Bước 0 của từng skill để thêm `ui-inventory.md`.
- Câu chữ của đề nghị trong `workflow-feature` Bước 2 và dòng cảnh báo trong `workflow-bugfix`.
- Mẫu prompt và 5 prompt positive, 2 prompt negative (tối thiểu) của `test/routing/frontend-ui-inventory.json`.
- Có đặt dòng `**UI dùng:**` làm ví dụ trong `plan.template.md` hay không (G1j nói không trong request này).

## Baseline (Bước 1)
Đo ngày 2026-11-30 trên master `cbca6cbb`, trước khi sửa:
- `npm test` exit 1, 9728 pass / 3 fail.
- Ba test fail đã biết, không liên quan request này: `P4e AC1.3: Grep glob bí mật phụ thuộc full hiệu lực` (mode `confined` trong `.claude/aip-gate.json` của chủ repo), và hai test thời gian `hook-copy-alias-brace AC3.4` (1148 ms và 1258 ms, ngưỡng 1 s, nhiễu tải).
- Mốc so sau khi sửa: không thêm test đỏ ngoài ba test này.
- Routing: `test/routing/rank1.lock.json` đang `positive.threshold` 70, `negative.threshold` 94.

## Rủi ro và câu hỏi mở
- **Thêm ứng viên routing kéo prompt của skill cũ.** `frontend-ui-inventory` cạnh `frontend-implement`, `frontend-init`, `frontend-refactor` có từ vựng chồng (component, UI, design system). Giảm: `description` nhắm động từ "quét", "liệt kê", "inventory"; chạy `scripts/routing-score.mjs` ngay sau khi viết `description`, trước các task còn lại; điểm không được dưới lock (AC7.2). [Unverified] chưa đo.
- **Quét sai danh sách component** (heuristic thư mục sai, đếm số chỗ dùng lệch) làm agent tin file sai. Giảm: cổng ⏸ trình bảng trước khi ghi; cột `Dùng khi` gắn `[giả định]`; header ghi `Ngày quét` và `Commit quét` để người đọc biết độ cũ.
- **Inventory cũ đi theo thời gian.** Giảm một phần: task tạo component dùng chung mới cập nhật dòng inventory trong cùng task (AC2.5); `frontend-code-review` kiểm "Tái dùng UI" theo file hiện có và quét lại được bằng cùng skill. Không có cổng tự động phát hiện inventory cũ ở request này.
- **File lớn tốn context.** [Unverified] kích thước thật chưa đo; template chỉ liệt kê component dùng chung (không liệt kê mọi component), bảng một dòng mỗi component.
- **Cơ chế lint đề xuất chưa kiểm.** [Unverified] `no-restricted-imports` chặn được import qua alias và rule cấm literal hex/Tailwind tuỳ ý cần plugin ngoài; skill chỉ đề xuất, không cài, plugin chưa cài thì chỉ ghi đề xuất (D4). Kiểm bằng lệnh chạy thử trong project thật là follow-up.
- **Hai nhóm test đã đỏ ở baseline** có thể che một test đỏ mới trùng tên. Giảm: AC7.4 đòi đúng ba tên đã biết.
- [giả định] Năng lực spec `workflows` và `artifact-templates` là chỗ hợp lý cho R31 và R18 khi spec sống chưa có năng lực frontend; cơ sở là `workflows/R26`, `R27` đã chứa hành vi của skill FE. Sai thì tách năng lực `frontend` mới ở bước gộp.
- Câu hỏi mở: không có.
