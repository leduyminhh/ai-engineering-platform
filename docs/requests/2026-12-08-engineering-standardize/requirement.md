# Yêu cầu: chuẩn hoá plugin engineering để người dùng biết từng phần để làm gì
- Ngày: 2026-12-08
- Trạng thái: approved
- Đánh giá gốc: [research/assessment.md](research/assessment.md)
- Thiết kế: [design.md](design.md)

## Yêu cầu gốc
Plugin `plugins/engineering` (15 skill, 2 agent, manifest 2.19.0) PHẢI cho người đọc thấy skill nào thuộc việc gì, ở đâu trong vòng đời, và mở skill nào cũng thấy cùng một khung mục. Người dùng chọn làm bốn đề xuất P1 đến P4 của bản đánh giá trong một request, không đổi id skill. Nguồn: `research/assessment.md`, mục 2 (H1 đến H6) và mục 3 (P1 đến P4).

## Bối cảnh
- Manifest liệt kê 15 skill theo thứ tự thêm vào; `order` 1 đến 15 theo ngày thêm; `shared/principles.md` mục "Bản chất plugin" kể 7/15 skill và nói "recipe docs-only, KHÔNG sinh mã nguồn" trong khi `engineering-tdd` và `engineering-debugging` dẫn agent viết và sửa code (`assessment.md` H1).
- Validator chung `SKILL_HEADINGS` (`cli/lib/conventions.mjs`) chỉ bắt `## Quy trình` và `## Ranh giới an toàn`. Các mục khác lệch nhau giữa 15 skill (`assessment.md` H6).
- Điểm routing positive của 15 skill engineering là 50/63 (79%), toàn repo 180/231; 21 lần skill engineering giành hạng 1 của skill khác. Đo bằng `node scripts/routing-score.mjs` ngày 2026-12-08 (`assessment.md` mục 1).
- `core/skills/plan-execution/SKILL.md` (dòng 21 đến 22) lấy bảng "Kind và chuỗi agent" từ `engineering-plan-writing/references/plan-structure.md`. Gói npm chỉ ship `core` (`pack.config.json` `shipPlugins: []`), nên bảng này không đi cùng bản cài npm (`assessment.md` H3; [Inference] chưa kiểm trên bản cài npm thật).
- Người đọc chính: dev dùng aip chọn skill từ wizard, từ index sinh ra, hoặc từ slash command; và người bảo trì repo thêm skill mới.

## Mục tiêu và tiêu chí thành công
Mục tiêu: người dùng nhìn manifest, index hoặc `principles.md` là biết skill nào làm gì; mọi `SKILL.md` cùng khung; routing đo được tốt hơn; `plan-execution` chạy đúng khi chỉ cài core. Tiêu chí đo được: các AC bên dưới.
- **R1 — Bản đồ nhóm:** 15 skill thuộc đúng một trong 6 nhóm, thấy được ở `order`, `title`, manifest `description` và `shared/principles.md`; có bảng "Tiếp nhận project có sẵn: muốn gì thì dùng skill nào".
- **R2 — Khung H2 chung:** mọi `SKILL.md` của plugin engineering theo một thứ tự mục; một contract test riêng cho plugin này ép khung; khung được ghi vào `.claude/skills/aip-add-content/SKILL.md`.
- **R3 — Routing:** `description` của skill engineering được sửa để positive đạt ít nhất 56/63 và số lần giành hạng 1 của skill khác giảm, không làm tụt `test/routing/rank1.lock.json`.
- **R4 — Hợp đồng Kind ở core:** bảng "Kind và chuỗi agent" nằm ở `core/skills/plan-execution/references/kinds.md`; `plan-execution` không còn phụ thuộc cứng vào một skill của plugin tuỳ chọn.

## Phạm vi và ngoài phạm vi
- **Trong phạm vi:** nội dung `plugins/engineering/` (15 `SKILL.md`, `.manifest.json`, `shared/principles.md`, `plan-structure.md`), contract test mới cho khung H2, `.claude/skills/aip-add-content/SKILL.md`, `core/skills/plan-execution/` (reference mới và `SKILL.md`), các chỗ `core/` nhắc skill engineering (`brainstorming`, `using-aip`), `workflows/feature/references/task-breakdown.md`, `test/routing/engineering-*.json` (chỉ thêm câu nếu cần), version và lock.
- **Ngoài phạm vi (non-goal):**
  - P5: tách `engineering-quality-gate` (phần ngưỡng go-live) thành skill riêng.
  - P6: đổi tên, gộp, tách skill hoặc tách plugin; chuyển skill sang core.
  - Chạy eval trigger bằng model thật (`scripts/eval-run.mjs`, tốn tiền).
  - Đổi validator chung `SKILL_HEADINGS` hay ép khung H2 lên plugin khác.
  - Sửa `core/agents/AGENTS.template.md` (đổi file này đổi hash baseline, mọi project nhận nhắc `aip init`).
  - Đổi `model` của agent `engineering-spec-analyst` (đánh giá H7 chỉ nêu câu hỏi).
  - Ship `engineering` trong gói npm (`pack.config.json` `shipPlugins`).
- **Anti-goal:** đổi id hay đường dẫn skill; xoá hoặc sửa câu hiện có trong `test/routing/engineering-*.json` (mẫu số 63 cố định); làm mất nội dung khi gộp các mục "Quan hệ với …"; để skill khác tụt dưới khoá routing.

## Actors
- **Dev dùng aip:** chọn skill từ wizard hoặc index, đọc `SKILL.md`.
- **Người bảo trì repo:** thêm skill vào plugin engineering theo khung, chạy `npm test`.
- **Session chính / agent:** nạp skill theo `description`; đọc bảng Kind khi chạy `plan-execution` kể cả khi engineering chưa cài.

## Ràng buộc
- Không đổi id, tên thư mục, hay `name` frontmatter của skill nào.
- Không sửa `core/agents/AGENTS.template.md`; `plugins/core/hooks/baseline.json` không đổi.
- Không thêm validator cứng cho plugin khác; `SKILL_HEADINGS` giữ nguyên.
- Mỗi đơn vị có nội dung chiếu bị sửa phải bump version và lock lại (`plugins/engineering/.manifest.json`, `core/.manifest.json`, `workflows/.manifest.json` nếu `workflows/` đổi).
- Reference mới của core ≤ 100 dòng (`test/contract/81-references.contract.mjs`).
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF.

## Điểm chạm data và contract
- **Contract nội bộ:** bảng Kind là hợp đồng giữa `plan-writing` (ghi `**Kind:**`), `check-request.mjs` (W17, W18, W24) và `plan-execution` (chuỗi agent). Sau request, nguồn duy nhất là `core/skills/plan-execution/references/kinds.md`.
- **Frontmatter skill** (`order`, `title`) được `adapters/_shared/lib.mjs` in vào index sinh ra và wizard sắp theo `order`.
- Repo chưa có `docs/contracts/`.

## Tiêu chí chấp nhận

### R1 — Bản đồ nhóm
- [ ] **AC1.1** — Given 15 `plugins/engineering/skills/*/SKILL.md` When đọc khoá `order` trong frontmatter Then 15 giá trị là các số nguyên 1 đến 15, không trùng, và xếp đúng thứ tự nhóm 1 Đặc tả (4 skill), 2 Kế hoạch (2), 3 Khi code (2), 4 Chất lượng (2), 5 Project có sẵn (3), 6 Viết (2); `calc: 4 + 2 + 2 + 2 + 3 + 2 = 15`. Kiểm: contract test mới (AC2.1) hoặc `node cli/index.mjs list`.
- [ ] **AC1.2** — Given `title` của mỗi skill When đọc frontmatter Then `title` bắt đầu bằng nhãn nhóm `[Đặc tả] `, `[Kế hoạch] `, `[Khi code] `, `[Chất lượng] `, `[Project có sẵn] ` hoặc `[Viết] ` đúng nhóm của skill, phần sau nhãn giữ như cũ trừ chuỗi "(skill dùng chung)" ở tdd, debugging, writing-style bị bỏ. Kiểm: contract test mới.
- [ ] **AC1.3** — Given `plugins/engineering/shared/principles.md` When đọc mục "Bản chất plugin" Then có bảng 6 nhóm, mỗi trong 15 id skill xuất hiện đúng một lần trong bảng, và không còn câu "Mỗi skill là recipe docs-only, KHÔNG sinh mã nguồn cho project" áp cho mọi skill. Kiểm: contract test mới (đếm id) và `grep -c "docs-only, KHÔNG sinh mã nguồn" plugins/engineering/shared/principles.md` ra 0.
- [ ] **AC1.4** — Given cùng `principles.md` When đọc Then có bảng "Tiếp nhận project có sẵn: muốn gì thì dùng skill nào" gồm đúng ba dòng: README từng module + `project-knowledge/` → `engineering-codebase-onboarding`; `docs/specs/` → `engineering-spec-backfill`; xếp hạng rủi ro của repo → `engineering-repo-audit`. Kiểm: `grep` ba cặp trong file, hoặc contract test mới.
- [ ] **AC1.5** — Given `plugins/engineering/.manifest.json` When đọc `description` Then chuỗi nêu 6 nhóm theo thứ tự trên và chứa đủ 15 id skill. Kiểm: contract test mới.
- [ ] **AC1.6** — Given nhánh request When chạy `git diff master --name-status -- plugins/engineering/skills` Then không có dòng `R` (đổi tên) hay `D` (xoá) cho thư mục skill, và `name:` trong frontmatter của 15 skill không đổi. Kiểm: lệnh git đó cộng `node test/validate.mjs`.
- [ ] **AC1.7** — Given `plugins/engineering/.manifest.json` When so với master (2.19.0) Then `version` có số minor bằng minor của master cộng 1, patch về 0 (master hiện 2.19.0: `calc: 19 + 1 = 20`, tức 2.20.0; master đã bump thì tính lại từ số mới), `plugins/_versions.lock.json` khớp build, và `node test/validate.mjs --build --only versions` thoát 0. Kiểm: ba lệnh đó theo thứ tự `npm run build`, `node cli/lib/versions.mjs --lock`, `node test/validate.mjs --build --only versions`.

### R2 — Khung H2 chung
- [ ] **AC2.1** — Given `test/contract/` When thêm contract riêng cho plugin engineering (tên đề xuất `82-engineering-skill-frame.contract.mjs`) Then contract đọc 15 `SKILL.md`, bỏ heading trong khối code, và với mỗi skill kiểm thứ tự tương đối `## Ranh giới an toàn` → `## Quy trình…` → `## Quan hệ với các skill khác` → `## Verification (trước khi báo hoàn thành)`, kèm `## Bản đồ tài liệu` sau cùng khi skill có `references/` hoặc `scripts/`; `## Dấu hiệu đang tự biện minh` tuỳ chọn và nếu có thì nằm giữa `## Quy trình…` và `## Quan hệ với các skill khác`. Kiểm: `node test/validate.mjs --only engineering-skill-frame` thoát 0.
- [ ] **AC2.2** — Given contract AC2.1 When chạy trên bộ fixture trong chính file test Then mỗi lỗi sau bị báo đỏ: thiếu `## Quan hệ với các skill khác`, `## Verification`/`## Bản đồ tài liệu` (khi có `references/`), thứ tự đảo, và một H2 thứ hai bắt đầu bằng "Quan hệ với". Kiểm: các ca âm trong file contract (số ca ghi ở plan).
- [ ] **AC2.3** — Given 15 `SKILL.md` đã sửa When chạy contract AC2.1 Then 15/15 skill đạt; mỗi skill có đúng một H2 bắt đầu bằng "Quan hệ với"; các mục cũ "Quan hệ với plan.md", "Quan hệ với tasks.md", "Định tuyến sau audit", "Ghi chú — quan hệ với git-workflow" không còn là H2 riêng; `calc: 15 - 15 = 0` skill vi phạm. Kiểm: contract AC2.1.
- [ ] **AC2.4** — Given `cli/lib/conventions.mjs` When so với master Then `SKILL_HEADINGS` không đổi và không có file `plugins/backend`, `plugins/frontend`, `plugins/ops`, `plugins/data` bị sửa; `npm test` không có ca đỏ mới ở các plugin đó. Kiểm: `git diff master --name-only` và `npm test`.
- [ ] **AC2.5** — Given `.claude/skills/aip-add-content/SKILL.md` When đọc Then có mục ghi khung H2 của plugin engineering (thứ tự, mục tuỳ chọn, mục bắt buộc theo điều kiện, quy tắc "Quan hệ với" một lần) và trỏ tới contract AC2.1. Kiểm: `grep` tên contract và `## Quan hệ với các skill khác` trong file.
- [ ] **AC2.6** — Given diff mỗi `SKILL.md` When reviewer đối chiếu Then nội dung của mục bị gộp hay di chuyển có đủ trong mục chuẩn (không xoá câu nào ngoài tiêu đề); bảng đối chiếu `mục cũ → mục mới` mỗi skill nằm trong plan. Kiểm: diff review của người duyệt (gate G3); `git diff --stat` mỗi skill cho thấy số dòng xoá thấp hơn số dòng thêm cộng số dòng di chuyển [giả định: đo bằng `git diff --color-moved`].
- [ ] **AC2.7** — Given 15 `SKILL.md` đã sửa When chạy `node test/validate.mjs --build` Then không lỗi `thân SKILL.md dài … trần` (`SKILL_BODY_MAX_LINES`) và mọi `SKILL.md` vẫn nêu đường dẫn của reference trong `## Bản đồ tài liệu` (contract `81-references`). Kiểm: lệnh đó thoát 0.

### R3 — Routing
- [ ] **AC3.1** — Given `test/routing/engineering-*.json` (63 câu positive) When chạy `node scripts/routing-score.mjs` sau khi sửa `description` Then số positive đạt hạng 1 của 15 skill engineering từ 56 trở lên trên 63; `calc: 50 + 6 = 56`. Kiểm: dòng tổng của lệnh đó, ghi số thật vào báo cáo.
- [ ] **AC3.2** — Given toàn repo When chạy `npm test` (contract `56-routing-score`) Then không skill nào tụt dưới `test/routing/rank1.lock.json`, và các giá trị `threshold` trong file khoá không giảm so với master. Kiểm: `npm test` và `git diff master -- test/routing/rank1.lock.json` chỉ có dòng nâng hoặc không đổi.
- [ ] **AC3.3** — Given `test/routing/engineering-*.json` When so với master Then không có dòng xoá hay dòng sửa câu hiện có (mẫu số positive vẫn 63); chỉ cho phép dòng thêm câu mới nếu khoá yêu cầu ≥ 3 positive. Kiểm: `git diff master --numstat -- test/routing/` có cột xoá bằng 0 cho các file `engineering-*.json`.
- [ ] **AC3.4** — Given kết quả `node scripts/routing-score.mjs` When đếm dòng `miss positive X → hạng 1 engineering-*` với X là skill không thuộc engineering Then số dòng nhỏ hơn 21, tức nhiều nhất 20; `calc: 21 - 1 = 20`. Kiểm: lệnh đó, lọc theo mẫu dòng.
- [ ] **AC3.5** — Given `description` đã sửa của mỗi skill engineering When chạy `node test/validate.mjs` Then mọi ràng buộc frontmatter (độ dài `description`, cụm "Không dùng khi → <id>", id đích tồn tại) vẫn đạt. Kiểm: lệnh đó thoát 0.
- [ ] **AC3.6** — Given trước và sau sửa When so điểm negative Then tỉ lệ negative đạt của 15 skill engineering không thấp hơn số đo trước sửa (đo bằng cùng lệnh, ghi cả hai số). Kiểm: so output `routing-score.mjs` trước và sau.

### R4 — Hợp đồng Kind ở core
- [ ] **AC4.1** — Given `core/skills/plan-execution/references/kinds.md` When mở Then file tồn tại, không quá 100 dòng, có đủ 8 kind `BE`, `FE-UI`, `FE-INT`, `E2E`, `DB`, `CT`, `DOCS`, `TOOLING` với chuỗi agent giống từng ô của bảng cũ ở `plan-structure.md` (8 dòng, so nguyên văn), kèm câu về W17, W18, W24 của `check-request.mjs`; `calc: 8 - 8 = 0` dòng lệch. Kiểm: `wc -l`, và pin test chứa nguyên văn 8 dòng của bảng cũ (chép từ master vào file test, không đọc lại từ file nguồn) rồi so với `kinds.md`.
- [ ] **AC4.2** — Given `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` When đọc Then không còn bảng `| Kind | Chuỗi agent |`; mục `## Kind và chuỗi agent` vẫn có (để pin `test/content/61-quality-bar-setup.pin.mjs` dòng 90 giữ nguyên) và trỏ sang `kinds.md` của `plan-execution`, giữ câu "Task trộn hai phía → tách thành hai task". Các chỗ trong `engineering-plan-writing` dẫn tới bảng Kind (`SKILL.md` dòng 42 "ghi `kind` theo bảng ánh xạ cũng ở đó", dòng 78 mục Bản đồ tài liệu, `references/self-review.md`) trỏ sang `kinds.md` của `plan-execution`. Kiểm: `grep` các điều trên và `node test/validate.mjs --only quality-bar-setup`.
- [ ] **AC4.3** — Given `core/skills/plan-execution/SKILL.md` When đọc đoạn "Skill chỉ **điều phối**" Then kind và chuỗi agent trỏ `references/kinds.md` của chính skill, không còn trỏ `references/plan-structure.md` của `engineering-plan-writing` như nguồn. Kiểm: `grep` đoạn đó.
- [ ] **AC4.4** — Given các file `core/skills/plan-execution/**`, `core/skills/brainstorming/**`, `core/skills/using-aip/SKILL.md` và `workflows/feature/references/task-breakdown.md` When tìm tên skill `engineering-*` Then mỗi chỗ nhắc skill engineering ở nơi cách trả lời phụ thuộc skill đó có cụm "khi đã cài" hoặc tương đương ngay cạnh, và chỗ nhắc bảng Kind trong `task-breakdown.md` trỏ `kinds.md`. Kiểm: `grep -n "engineering-" ` trên các file đó, danh sách chỗ sửa nằm trong plan.
- [ ] **AC4.5** — Given `core/agents/AGENTS.template.md` When so với master Then không đổi, `AGENTS.md` gốc vẫn khớp byte với template, và `plugins/core/hooks/baseline.json` sau build có hash bằng bản master. Kiểm: `git diff master --name-only` không chứa `AGENTS.template.md`; `node test/validate.mjs --build`.
- [ ] **AC4.6** — Given `core/.manifest.json` và `workflows/.manifest.json` When so với master Then mỗi cái bump minor nếu có file nội dung chiếu của nó đổi (minor của master cộng 1, patch về 0; `core` ở master hiện 1.43.2: `calc: 43 + 1 = 44`, tức 1.44.0; master đã bump thì tính lại), và `node cli/lib/versions.mjs --lock` rồi `node test/validate.mjs --build --only versions` thoát 0. Kiểm: ba lệnh đó.
- [ ] **AC4.7** — Given toàn bộ thay đổi When chạy `npm test` trên clone sạch của nhánh Then 0 ca đỏ; ở worktree chỉ phép đỏ đúng một ca có sẵn `P4e AC1.3: Grep glob bí mật phụ thuộc full hiệu lực` (`test/contract/94-permission-modes.contract.mjs:108`). Kiểm: `npm test` ở hai nơi.
- [ ] **AC4.8** — Given `docs/decisions/` When đọc ADR mới `0007-*.md` Then ADR theo template MADR 4.0 của `adr.template.md` (Bối cảnh và vấn đề, Yếu tố quyết định, Các phương án, Kết quả quyết định, Ưu nhược từng phương án), `Trạng thái: Accepted` (người dùng chốt khi duyệt G1 ngày 2026-12-08), link hai chiều với `design.md`. Kiểm: đối chiếu thủ công với template và `check-request.mjs`.
