# Đánh giá plugin `engineering` và đề xuất chuẩn hoá

- Ngày: 2026-12-08
- Phạm vi: chỉ đọc `plugins/engineering/` (manifest 2.19.0, 15 skill, 2 agent) và chỗ gọi tới trong `core/`, `workflows/`, các plugin khác. Phiên này không sửa nội dung.
- Số liệu lấy từ: `node scripts/routing-score.mjs` (chạy 2026-12-08), đếm dòng `SKILL.md` và `references/`, `grep` tên skill trên `core/ workflows/ plugins/ adapters/ cli/ templates/`.
- Nhãn: không ghi nhãn là đọc thẳng từ file; `[Inference]` là suy luận của người đánh giá.

## Tóm tắt

1. Plugin không có nhóm nào. Manifest liệt kê 15 skill theo thứ tự thêm vào, `order` 1–15 cũng theo ngày thêm, còn `shared/principles.md` chỉ kể 7/15 skill và tự mô tả plugin là "recipe docs-only, không sinh mã" trong khi `engineering-tdd`, `engineering-debugging` dẫn agent viết code và sửa lỗi. Đây là nguồn chính của cảm giác hỗn tạp.
2. Plugin trộn bốn loại việc khác hẳn nhau: tài liệu vòng đời (spec, ADR, plan), kỷ luật khi code (TDD, debug), soát chất lượng, viết cho người đọc. Không có chỗ nào nói skill nào thuộc loại nào.
3. Chữ "opt-in" không còn đúng: `core` phụ thuộc vào engineering ở 5 chỗ, trong đó `plan-execution` lấy bảng "Kind và chuỗi agent" từ reference của `engineering-plan-writing`. Gói npm chỉ ship `core` (`pack.config.json` `shipPlugins: []`).
4. Ba cặp nghi trùng đều đã có ranh giới viết ra; chỗ yếu là trigger chồng nhau, không phải phạm vi chồng nhau. Không cần gộp skill nào.
5. Khuyến nghị: làm trước một request rẻ chỉ đổi văn bản và metadata (bản đồ nhóm + khung H2 chung), sau đó một request routing. Đổi tên, gộp, chuyển plugin thì chi phí cao và lợi ích chưa có bằng chứng.

## 1. Hiện trạng từng skill và agent

Cột "Routing" ghi: số câu positive của skill bị trượt hạng 1 / tổng positive; sau dấu `;` là số lần skill này giành hạng 1 của skill khác. Toàn bộ positive của 15 skill: 50/63 đạt (79%), toàn repo 180/231 (77%).

| Skill | Làm gì | Giai đoạn | Ai gọi tới | SKILL.md / ref (dòng) / script | Routing |
|---|---|---|---|---|---|
| `engineering-spec-writing` | Hỏi làm rõ ở session chính rồi viết requirement/design | Làm rõ yêu cầu, tài liệu | `workflow-feature` Bước 2, `brainstorming`, `AGENTS.template.md`, agent spec-analyst, `frontend-e2e-testing`, `frontend-manual-check` | 189 / 4 (324) / 0 | 2/4; 2 |
| `engineering-adr` | Điều phối quyết định, ghi ADR MADR 4.0 | Tài liệu, thiết kế | orchestrator (skill trực tiếp), spec-analyst, `check-request.mjs`, `plan-execution/finish.md`, `brainstorming/coverage.md` | 101 / 2 (194) / 0 | 0/4; 0 |
| `engineering-diagram` | Chọn loại sơ đồ, sinh PlantUML | Tài liệu, thiết kế | spec-analyst, `engineering-adr`, `engineering-spec-writing` | 66 / 2 (127) / 0 | 0/4; 0 |
| `engineering-api-research` | Đọc docs API ngoài, ghi file facts có nguồn | Làm rõ yêu cầu | Chỉ người dùng (không file nào trỏ tới) | 89 / 1 (24) / 0 | 0/4; 0 |
| `engineering-plan-writing` | Viết `plan.md` cho agent: task theo kind, Interfaces | Lập plan | `workflow-feature` Bước 4 (`requires`), `plan-execution` (bảng Kind), `AGENTS.template.md` | 81 / 2 (172) / 0 | 0/4; 2 |
| `engineering-task-breakdown` | Tách task BE/FE giao người, `tasks.md`, `check-tasks.mjs` | Lập plan | `workflow-feature` references, `artifact-templates`, `backend-implement`, `frontend-implement`, `frontend-data-integration`, spec-analyst | 121 / 6 (397) / 1 | 1/4; 1 |
| `engineering-tdd` | Đỏ, xanh, refactor | Thực thi | `backend-implement`, `frontend-testing`, `check-request.mjs` (W21), `plan-structure.md` | 63 / 1 (15) / 0 | 1/4; 3 |
| `engineering-debugging` | Điều tra nguyên nhân gốc trước khi sửa | Thực thi, debug | `workflow-bugfix` (WORKFLOW + `evidence.md`, `root-cause.md`), orchestrator, `using-aip` | 66 / 5 (159) / 0 | 2/4; 4 |
| `engineering-quality-gate` | SonarQube/Black Duck, review bảo mật OWASP/ASVS/CWE, ngưỡng go-live | Review, chất lượng | agent quality-auditor (feature, bugfix, security-review, review cuối plan-execution), orchestrator, `git-release`, `backend/frontend-code-review`, `ops-deploy-release` | 183 / 13 (1333) / 1 | 3/6; 1 |
| `engineering-convention-enforce` | Đối chiếu code với `code-convention.md` | Review, chất lượng | quality-auditor, `frontend-ui-inventory`, `engineering-quality-gate`, `engineering-repo-audit` | 103 / 3 (177) / 0 | 0/4 (negative trượt 1/3); 2 |
| `engineering-repo-audit` | Soát toàn repo chỉ đọc, xếp hạng điểm nóng | Onboarding, audit | Chỉ người dùng (onboarding nhắc ở câu "Không dùng khi") | 77 / 3 (133) / 0 | 2/4; 0 |
| `engineering-codebase-onboarding` | Quét project cũ, viết README từng module + `project-knowledge/` | Onboarding, audit | orchestrator | 72 / 5 (583) / 2 | 1/5; 0 |
| `engineering-spec-backfill` | Dựng spec sống `docs/specs/` từ code đã có | Onboarding, tài liệu | orchestrator, `artifact-templates` (W23), `plan-execution/finish.md`, onboarding | 149 / 3 (203) / 1 | 1/4 (negative trượt 1/3); 2 |
| `engineering-writing-style` | Bỏ văn AI, viết tự nhiên | Viết văn | hook `session-start.mjs` (câu bootstrap) | 61 / 3 (144) / 1 | 0/4; 3 |
| `engineering-release-notes` | Changelog, release notes từ git | Viết văn, phát hành | `git-release`, `git-workflow`, `ops-deploy-release` (câu "Không dùng khi") | 104 / 3 (187) / 0 | 0/4; 1 |

| Agent | Làm gì | Skill gói | Ai gọi | Ghi chú |
|---|---|---|---|---|
| `engineering-spec-analyst` | Ghi requirement/design/ADR/tasks từ đầu vào đã chốt | spec-writing, adr, diagram, task-breakdown | `workflow-feature` Bước 3 | `model: haiku`, `writeScope: docs/**`, 63 dòng |
| `engineering-quality-auditor` | Chạy gate chất lượng, bảo mật, convention; chỉ đọc | quality-gate, convention-enforce | feature, bugfix, security-review, review cuối `plan-execution` | `model: sonnet`, `effort: high`, 55 dòng |

Mọi skill đã có eval trigger trong `evals/engineering/` (46 case, mỗi skill 2–4 case).

## 2. Chỗ hỗn tạp

### H1. Không có bản đồ nhóm, tài liệu nền đã cũ

- `.manifest.json` liệt kê 15 skill theo thứ tự thêm: quality-gate, spec-writing, spec-backfill, task-breakdown, plan-writing, diagram, adr… Người đọc không thấy skill nào đi cùng nhau.
- `order` 1–15 trùng thứ tự thêm (quality-gate 1, spec-writing 2, diagram 3, release-notes 4…, codebase-onboarding 15), không theo vòng đời.
- `shared/principles.md` mục "Bản chất plugin" kể 7 skill, thiếu 8 skill thêm sau (plan-writing, spec-backfill, repo-audit, codebase-onboarding, tdd, debugging, writing-style, api-research). Câu "Mỗi skill là recipe docs-only, KHÔNG sinh mã nguồn cho project" trái với `engineering-tdd` và `engineering-debugging`.
- `title` của tdd, debugging, writing-style tự ghi "(skill dùng chung)", các skill khác không ghi. Nhãn này cho thấy tác giả đã coi ba skill đó là loại khác, nhưng plugin không nói ra.

### H2. Bốn loại việc trong một plugin

| Loại | Skill | Đặc điểm |
|---|---|---|
| Tài liệu vòng đời | spec-writing, adr, diagram, api-research, plan-writing, task-breakdown, spec-backfill | Ghi file vào `docs/`, có checkpoint người duyệt |
| Kỷ luật khi code | tdd, debugging | Không có đầu ra riêng; điều chỉnh cách agent làm việc |
| Soát chất lượng | quality-gate, convention-enforce, repo-audit, codebase-onboarding | Chỉ đọc mặc định, trả finding hoặc báo cáo |
| Viết cho người đọc | writing-style, release-notes | Văn phong, đối tượng là người đọc cuối |

So sánh: `backend`, `frontend` chia theo một miền và đi theo vòng đời trong miền đó (init, implement, testing, review, refactor, fix, performance). `ops` có 3 skill cùng một miền. `core` giữ hạ tầng quy trình (git, plan-execution, brainstorming, artifact-templates). Engineering là plugin duy nhất gom theo kiểu "những thứ không thuộc miền nào", nên hỗn tạp là hệ quả của cách đặt ranh giới, không phải lỗi từng skill. [Inference]

### H3. `core` phụ thuộc engineering dù engineering tự gọi là opt-in

| Chỗ trong core | Phụ thuộc |
|---|---|
| `core/skills/plan-execution/SKILL.md:21-22` | Bảng "Kind và chuỗi agent" nằm ở `engineering-plan-writing/references/plan-structure.md`, plan-execution "không lặp lại ở đây" |
| `core/agents/AGENTS.template.md:112` | Ghi spec theo `engineering-spec-writing`, plan theo `engineering-plan-writing` |
| `core/skills/brainstorming/` | Route sang `engineering-spec-writing` |
| `core/skills/using-aip/SKILL.md:39` | Trỏ `engineering-debugging` |
| `core/hooks/scripts/session-start.mjs:29` | Câu bootstrap trỏ `engineering-writing-style` ("nếu có") |

Gói npm chỉ có `core`. [Inference] Người cài từ npm chạy `plan-execution` sẽ không đọc được bảng Kind, trừ khi đã cài engineering từ source. Chưa kiểm trên một bản cài npm thật.

### H4. Ba cặp nghi trùng

| Cặp | Ranh giới đã viết | Bằng chứng nhầm | Kết luận |
|---|---|---|---|
| repo-audit / codebase-onboarding / spec-backfill | Ba đầu ra khác nhau: báo cáo rủi ro, README + `project-knowledge/`, `docs/specs/`. Description từng skill có "Không dùng khi" trỏ nhau | Routing: onboarding → convention-enforce 1, repo-audit → debugging 1, → brainstorming 1; backfill giành hạng 1 của aip-status, quality-gate | Giữ ba skill. Thiếu một bảng "nhận repo có sẵn: muốn gì → skill nào" đặt ở một chỗ |
| tdd / debugging / workflow-bugfix | Orchestrator dòng 52: chỉ điều tra → debugging, có lỗi cần sửa → bugfix. Bugfix dùng lại reference của debugging | debugging → bugfix 2 lần, bugfix → debugging 1 lần; tdd giành hạng 1 của data-db-migration, frontend-fix, frontend-testing | Phạm vi rõ, trigger chồng ("root cause", "stacktrace"). Sửa ở description, không gộp |
| task-breakdown / plan-writing | Hai skill có mục "Quan hệ" nói rõ: `tasks.md` giao người, `plan.md` giao agent, plan trỏ ID của tasks, duyệt chung một checkpoint | task-breakdown → spec-writing 1; plan-writing giành hạng 1 của spec-writing, plan-execution | Ranh giới tốt nhất trong ba cặp. Giữ nguyên |

### H5. Độ dày lệch

- `engineering-quality-gate`: 183 dòng, 13 reference (1.333 dòng), 1 script; làm ba việc (gate tool Sonar/Black Duck, review bảo mật source-first, đếm ngưỡng go-live từ Gitleaks/Trivy/Coverity/ZAP/Nessus). Routing trượt 3/6, cao nhất plugin. Description 463 ký tự, quá mục tiêu 450.
- `engineering-spec-writing` 189 dòng, `engineering-spec-backfill` 149 dòng: dày nhưng một việc.
- Mỏng: `engineering-tdd` 63 dòng + 15 dòng reference, `engineering-writing-style` 61, `engineering-debugging` 66, `engineering-diagram` 66. Mỏng ở đây không phải lỗi: tdd và debugging là kỷ luật ngắn. [Inference]

### H6. Khung H2 không đồng đều

Validator (`cli/lib/conventions.mjs` `SKILL_HEADINGS`) chỉ bắt `## Quy trình` và `## Ranh giới an toàn`; cả 15 skill đạt. Các mục còn lại tuỳ skill:

| Mục | Có | Thiếu |
|---|---|---|
| `## Verification (trước khi báo hoàn thành)` | 12 | debugging, tdd, writing-style |
| `## Bản đồ tài liệu` | 12 | api-research, debugging, tdd (cả ba đều có `references/`) |
| `## Quan hệ với các skill khác` | adr, convention-enforce | 13 skill; vài skill có mục riêng tên khác: "Quan hệ với plan.md", "Quan hệ với tasks.md", "Định tuyến sau audit", "Ghi chú — quan hệ với git-workflow" |
| `## Dấu hiệu đang tự biện minh` | 6 (api-research, debugging, plan-writing, quality-gate, spec-writing, tdd) | 9 |

Thứ tự mục cũng khác: phần lớn đặt "Ranh giới an toàn" trước "Quy trình", còn tdd, debugging, api-research, writing-style đặt sau.

### H7. Agent

- `engineering-spec-analyst` dùng `model: haiku`. Bảng routing của baseline xếp "spec/plan" vào tầng logic (`sonnet`) và "docs" vào tầng máy móc (`haiku`). Agent này ghi spec từ đầu vào đã chốt nên nằm giữa hai dòng; cần chốt một lần cho rõ. [Inference]
- spec-analyst gói 4 skill (spec-writing, adr, diagram, task-breakdown); quality-auditor gói 2. Không thấy vấn đề.

## 3. Đề xuất, xếp theo hiệu quả / chi phí

| # | Đề xuất | Hiệu quả | Chi phí | Rủi ro chính |
|---|---|---|---|---|
| P1 | **Bản đồ nhóm, không đổi id.** Viết lại "Bản chất plugin" trong `shared/principles.md` thành bảng nhóm đủ 15 skill, bỏ câu "docs-only" sai; manifest `description` kể skill theo nhóm; đánh lại `order` theo nhóm; thêm tiền tố nhóm vào `title`; thêm bảng "nhận repo có sẵn → skill nào" | Cao: sửa thẳng cảm giác hỗn tạp | Thấp: 1 manifest + 15 frontmatter + 1 principles | Bump minor engineering, `versions.mjs --lock`. `order` đổi thứ tự wizard hiển thị [Inference] |
| P2 | **Khung H2 chung cho engineering.** Thứ tự: Ranh giới an toàn → Quy trình → Dấu hiệu tự biện minh (khi có) → Quan hệ với các skill khác → Verification → Bản đồ tài liệu. Bổ sung mục thiếu ở bảng H6; gom các mục "Quan hệ với …" về một tên. Ghi khung vào `aip-add-content` dạng khuyến nghị, không thêm validator cứng | Trung bình: đọc skill nào cũng thấy cùng chỗ | Thấp–trung bình: 15 SKILL.md, chỉ sắp xếp và thêm mục ngắn | Bump minor; nhầm nội dung khi di chuyển mục, cần diff review kỹ |
| P3 | **Routing.** Sửa description của debugging, quality-gate, repo-audit, spec-writing, onboarding; giảm từ chung ở tdd, writing-style (đang giành hạng 1 của 6 skill khác). Đo bằng `routing-score.mjs`, nâng `rank1.lock.json` | Trung bình: 13 positive trượt + 21 lần giành hạng 1 | Trung bình: mỗi lần sửa phải chạy lại cả bộ, sửa chỗ này dễ tụt chỗ khác | Điểm là so khớp từ trên description, không phải model thật [Inference]; eval trigger thật tốn tiền |
| P4 | **Cắt phụ thuộc core → engineering ở chỗ hợp đồng.** Chuyển bảng "Kind và chuỗi agent" vào reference của `plan-execution` (core là bên thực thi nên giữ hợp đồng), `plan-writing` trỏ sang core. Các chỗ còn lại thêm "khi đã cài" | Trung bình: người cài npm có bảng Kind; ranh giới core/engineering đúng với chữ opt-in | Trung bình: bump core + engineering, cập nhật test contract nếu có | Không đụng `AGENTS.template.md` để khỏi đổi hash baseline (mọi project sẽ nhận nhắc `aip init`) |
| P5 | **Tách quality-gate.** Tách phần ngưỡng go-live (script `go-live-gate.mjs`, reference Gitleaks/Trivy/Coverity/ZAP/Nessus/pentest) thành skill riêng | Chưa rõ: giảm dày và có thể giảm trượt 3/6 [Inference] | Cao: skill mới, routing, eval, agent quality-auditor, workflow-security-review, orchestrator | Chỉ làm khi P3 không kéo được routing quality-gate |
| P6 | Gộp, đổi tên skill hoặc tách plugin (vd `engineering-docs` / `engineering-quality`, hay chuyển spec/plan/tdd/debugging sang core) | Thấp so với P1: nhóm trong một plugin đã đủ để người dùng định hướng [Inference] | Cao | Không khuyến nghị lúc này, lý do ở mục 4 |

Nhóm đề xuất cho P1:

| Nhóm | Khi nào dùng | Skill |
|---|---|---|
| 1. Làm rõ và đặc tả | Trước khi code | spec-writing, api-research, adr, diagram |
| 2. Lập kế hoạch | Sau khi design được duyệt | plan-writing, task-breakdown |
| 3. Kỷ luật khi code | Trong lúc code và sửa | tdd, debugging |
| 4. Soát chất lượng | Trước merge, trước go-live | quality-gate, convention-enforce |
| 5. Tiếp nhận project có sẵn | Khi nhận một repo cũ | codebase-onboarding, spec-backfill, repo-audit |
| 6. Viết cho người đọc | Khi viết docs, phát hành | writing-style, release-notes |

## 4. Ảnh hưởng và rủi ro chung

- **Version:** đổi nội dung chiếu → bump `plugins/engineering/.manifest.json` (P4 bump cả `core/.manifest.json`), chạy `npm run build` rồi `node cli/lib/versions.mjs --lock`. Claude Code cache plugin theo version; quên bump thì người đã cài không nhận bản mới.
- **Đổi tên skill (P6)** gãy ít nhất: slash command `/engineering:engineering-<id>` người dùng đã quen, symlink/junction của bản cài dạng skills, `test/routing/<id>.json`, thư mục `evals/engineering/<case>`, `workflows/feature/WORKFLOW.md` (`requires`) và `graph.json`, `core/skills/plan-execution`, `AGENTS.template.md` (kéo theo hash baseline), `check-request.mjs`, `session-start.mjs`, orchestrator và mọi câu "Không dùng khi → <id>" ở plugin khác (validator bắt id lạ). P1–P4 không đổi id nên tránh được cả danh sách này.
- **Routing lock** chỉ được nâng; P1 đổi `title`/`order` không ảnh hưởng điểm nếu không đụng description [Inference], P3 đụng trực tiếp.
- **Tách plugin** buộc người đang cài gỡ và cài lại, đổi tên namespace slash command; lợi ích tương đương P1 với chi phí lớn hơn nhiều. [Inference]
- **Ghi chú tài liệu:** file này tên `assessment.md` nên `check-request.mjs` sẽ báo W27 (chỉ giữ brief/requirement/design/plan/report/tasks/evol.jsonl/parts/research). Khi chọn đề xuất làm request, nên chuyển nội dung thành `brief.md` hoặc đưa vào `research/`.

## 5. Câu hỏi cho người dùng

Chọn đề xuất nào làm thành request? Gợi ý: gộp P1 + P2 thành một request (chỉ văn bản và metadata), P3 là request thứ hai, P4 làm riêng vì đụng `core`. Request đi qua `core:brainstorming` hoặc `workflow-feature`.
