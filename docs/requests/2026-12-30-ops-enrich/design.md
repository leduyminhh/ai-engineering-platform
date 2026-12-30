# Thiết kế: Làm giàu nội dung plugin ops — CI/CD, container/k8s/Helm, backup/restore, IaC/Terraform (P3c)

- Ngày: 2026-12-30
- Trạng thái: approved — G1 đã duyệt 2026-12-30 (hướng B + B1)
- Requirement: [2026-12-25-aip-upgrade-roadmap/design.md](../2026-12-25-aip-upgrade-roadmap/design.md) (mục `### P3c — ops`, `### Thứ tự và chạy song song`, AC4.1/AC4.3 của roadmap); [requirement.md](../2026-12-25-aip-upgrade-roadmap/requirement.md) (AC4.1, AC4.3). Request con này không có `requirement.md` riêng.

## Vấn đề và lý do

Plugin `ops` hiện có 3 skill (`ops-deploy-release`, `ops-incident-troubleshooting`, `ops-observability`), phủ deploy/release + digest + chiến lược triển khai, điều tra sự cố, observability; còn thiếu nội dung cho 4 chủ đề P3c: CI/CD pipeline, container hardening và k8s/Helm, backup/restore, IaC/Terraform. `README.md` / `README_VI.md` còn ghi gap G6 `ops-ci-pipeline` (GitHub Actions / GitLab CI / Jenkins) và chưa có skill/skill reference cho các chủ đề trên.

Số đo hiện trạng ngày 2026-12-30 tại `e597fccf` (nhánh `worktree-ops-enrich-p3c`, sau P3e):

| Chỉ số | Giá trị hiện tại | Ràng buộc P3c |
|---|---|---|
| Floor tĩnh (`node scripts/floor-score.mjs`) | 45.139 (`calc: 11346 + 4854 + 3109 + 20236 + 4426 + 1168 = 45139`) | Phần P3c 900 → trần tạm 46.039 (`calc: 45139 + 900 = 46039`); trần lộ trình 48.000 |
| Tổng `description` xuất bản (contract 72) | 18.391 | ≤ 18.500; dư đúng 109 (`calc: 18500 - 18391 = 109`) |
| Routing (`node scripts/routing-score.mjs`) | positive 226/251 = 90% (`calc: floor(226 * 100 / 251) = 90`), negative 175/184 = 95% (`calc: floor(175 * 100 / 184) = 95`) | positive ≥ 90%, negative ≥ 95% (đang sát ngưỡng) |
| `plugins/_published.json` | `ops` là phần tử cả plugin → mọi skill mới tự publish, tự vào floor và vào tập routing | — |
| Description 3 skill ops | deploy 345, incident 292, observability 364; tổng 1.001 (`calc: 345 + 292 + 364 = 1001`) | — |
| SKILL.md nguồn 3 skill ops | 8.513 / 8.142 / 7.215 ký tự | Trần `SKILL.md` đã build 12.000 (không ngoại lệ mới) |

Điểm quan trọng: dư địa floor 900 ký tự **không** phải ràng buộc chặt nhất — contract `test/contract/72-description-budget.contract.mjs` chỉ còn 109 ký tự cho mọi `description` mới/chỉnh sửa. Một skill mới với description ~240–350 ký tự sẽ làm contract 72 đỏ ngay ở `npm test` nếu không gọt `description` của 3 skill ops hiện có hoặc không nâng trần (cần người dùng quyết định, `README`/P1 đã loại việc tự nâng trần khi chưa có quyết định). P3d (publish 4 skill data draft) cũng sẽ chạm cùng trần này: 4 description data draft cộng lại 1.567 ký tự (`calc: 433 + 350 + 380 + 404 = 1567`).

Kiểm tra con trỏ output contract sau P3e (`core/principles/workflow-output-contract.md` tách sang `core/skills/plan-execution/references/output-contract.md`):

- `plugins/ops/agents/ops-incident-investigator.md:28` trỏ `core:principles` cho mục "Chế độ nhúng"; `:46` trỏ `core:principles` cho `agent_result`. Hai mục này **vẫn nằm** trong `core/principles/workflow-output-contract.md` (dòng 35–124) sau P3e, nên con trỏ còn đúng; không file `plugins/ops/**` nào trỏ `plan-execution/references/output-contract.md` hay đường dẫn `workflow-output-contract.md` cũ.

## Quyết định đã chốt

Người dùng chốt ở G1 ngày 2026-12-30 (hướng **B + B1** và các mặc định còn lại theo khuyến nghị):

- Tạo 1 skill mới `ops-ci-pipeline` (CI/CD pipeline + IaC/Terraform, 3 references) và 3 references dưới `ops-deploy-release` (`container-hardening.md`, `k8s-helm.md`, `backup-restore.md`).
- Gọt 3 description ops hiện có để tổng description xuất bản ≤ 18.500; **không** nâng trần contract 72.
- Hạng mục bảo trì (chứng chỉ, patch, capacity, chi phí): defer/park kèm lý do (mặc định của design).
- Kiểm thử: dùng contract/pin hiện có + fixture routing; không viết test mới, không thêm agent.
- Cập nhật file dùng chung theo quy ước nhánh P3; session chính cập nhật/gộp các file dùng chung sau merge (xem `## Quyết định cần chốt ở G1` mục 6).

Kiểm thử: không viết test mới — nội dung docs/fixture được kiểm bằng contract 10/40/56/59/70/71/72/81 và pin hiện có, thêm fixture routing cho skill mới.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given phạm vi P3c gồm 4 chủ đề: CI/CD pipeline, container hardening + k8s/Helm, backup/restore, IaC/Terraform, When P3c kết thúc, Then mỗi chủ đề có ít nhất một file nội dung trong `plugins/ops/skills/` (skill mới hoặc `references/*.md`) được `SKILL.md` của skill chứa nó nêu và liên kết; riêng hướng B có `plugins/ops/skills/ops-ci-pipeline/SKILL.md` cùng `references/pipeline-design.md`, `references/pipeline-security.md`, `references/iac-terraform.md`, và `plugins/ops/skills/ops-deploy-release/references/container-hardening.md`, `k8s-helm.md`, `backup-restore.md`.
- [ ] **AC1.2** — Given skill mới `ops-ci-pipeline` (hướng B), When chạy `npm run build` và `npm test`, Then skill có `SKILL.md` với frontmatter đủ `name`, `description`, `order`, `title`, `runsIn`, `invoke`; thân có `## Ranh giới an toàn`, `## Quy trình…`, `## Verification (trước khi báo hoàn thành)`, `## Bản đồ tài liệu`; mọi file trong `references/` được nêu trực tiếp trong SKILL.md; `description` qua `checkDescription` và `checkDescriptionStyle` (câu đầu ≤ 200, 3–5 trigger không trùng, có `Không dùng khi … → <id>` hợp lệ); description `plugins/ops/.manifest.json` nêu đủ 4 skill published và ≤ 500 ký tự; contract 10, 40, 70, 71, 81 xanh.
- [ ] **AC1.3** — Given fixture `test/routing/ops-ci-pipeline.json` có ≥ 3 positive và ≥ 2 negative (hướng B), When chạy `node scripts/routing-score.mjs`, Then positive ≥ 90% và negative ≥ 95% trên toàn tập fixture, mọi prompt positive của `ops-ci-pipeline` xếp hạng 1 đúng id, `test/routing/rank1.lock.json` giữ ngưỡng không thấp hơn 90/95 (không hạ ngưỡng); nếu G1 chọn hướng A không có skill mới thì AC này được miễn và ghi rõ trong design.
- [ ] **AC1.4** — Given nhánh P3c sau thay đổi, When chạy `node scripts/floor-score.mjs`, `node scripts/skill-size.mjs` và `npm test`, Then tổng floor ≤ 46.039 (`calc: 45139 + 900 = 46039`), tổng `description` xuất bản ≤ 18.500 ký tự (contract 72), không `SKILL.md` mới vượt 12.000 ký tự và không thêm ngoại lệ vào `test/skill-size.lock.json`, và `test/floor/floor.lock.json` khớp số đo thực (cập nhật tay nếu floor tăng trong phần 900 ký tự).
- [ ] **AC1.5** — Given nội dung ops sau thay đổi, When soát con trỏ output contract, Then `plugins/ops/agents/ops-incident-investigator.md` vẫn trỏ `core:principles` cho `agent_result` và "Chế độ nhúng" (đúng sau P3e), và không file nào trong `plugins/ops/**` trỏ `plan-execution/references/output-contract.md` cho phần contract của worker.
- [ ] **AC1.6** — Given các file ops được sửa/thêm, When `npm test`, Then các pin hiện có liên quan ops vẫn xanh (ít nhất pin 15 `test/content/15-workflow-pruning.pin.mjs`, pin 47 `47-rationalization-tables.pin.mjs`, pin 55 `55-golive-security-gate.pin.mjs`); `ops-deploy-release/SKILL.md` giữ bảng tự biện minh 4–6 dòng và ≤ 300 dòng; mọi reference mới nêu ranh giới read-only/đề xuất (không tự chạy deploy/apply/restore/helm upgrade khi chưa có xác nhận của người), không lộ secret và nêu residual risk; reference ≤ 100 dòng hoặc có `## Mục lục` đúng contract 81.
- [ ] **AC1.7** — Given P3c kết thúc, When kiểm diff và metadata, Then `plugins/ops/.manifest.json` đã bump version và mô tả đủ skill published ≤ 500 ký tự; `plugins/_versions.lock.json` khớp build; với hướng B: `plugins/_cowork.json` có `ops:ops-ci-pipeline`, `docs/architecture.md` Content inventory ghi `ops (4)` kèm tên skill mới, `README.md` và `README_VI.md` bảng plugin `ops` liệt kê skill mới và gỡ dòng gap G6 `ops-ci-pipeline`; không sửa file dùng chung nào ngoài danh sách ở `## Phạm vi file dự kiến`.
- [ ] **AC1.8** — Given hạng mục bảo trì (chứng chỉ, patch, capacity, chi phí), When P3c kết thúc, Then hoặc có file reference/pointer tương ứng được ghi trong design, hoặc design ghi rõ trạng thái park/defer kèm lý do (mặc định defer sau 4 chủ đề vì không còn dư địa description/routing).

## Thiết kế

### Phương án và đánh đổi

| Hướng | Nội dung | Ưu điểm | Đánh đổi / lý do |
|---|---|---|---|
| **B (khuyến nghị)** | 1 skill mới `ops-ci-pipeline` cho CI/CD pipeline + IaC/Terraform (3 references); `ops-deploy-release` thêm 3 references container-hardening, k8s-helm, backup-restore; gọt 3 description ops hiện có để tổng description ≤ 18.500 | Chia phạm vi rõ (pipeline/IaC tách khỏi runtime deploy), đóng gap G6, AC4.3 có skill mới thật (fixture + Verification), không thêm agent, floor +131 ước tính (≤ 46.039), description đạt 18.498 ≤ 18.500 theo mô phỏng trong bộ nhớ | Phải gọt 3 description ops và giữ routing ≥ 90%/95% (routing đang sát ngưỡng); cần chạy đo lại sau từng chỉnh; thêm việc đồng bộ manifest/cowork/docs |
| A | Không thêm skill; cả 4 chủ đề thành references trong `ops-deploy-release`; description chỉ chỉnh trong 109 ký tự dư | Không đụng trần description, floor tăng ≤ 109, ít rủi ro routing, không cần fixture mới | `ops-deploy-release` ôm quá rộng (CI pipeline + IaC vốn không phải runtime deploy), khó route câu hỏi "CI pipeline/Terraform" nếu description thiếu từ khóa, không đóng gap G6 bằng skill riêng, AC4.3 không kích hoạt |
| C | 2–4 skill mới (CI, container/k8s, backup/restore, IaC) theo danh sách ưu tiên trong roadmap | Khám phá/route tốt nhất theo từng chủ đề | Vượt trần description 18.500 (cần nâng trần contract 72, ngoài phạm vi nếu chưa người dùng duyệt) và vượt floor 900 nếu ≥ 3 skill (~1.000–1.900 ký tự); routing risk cao; loại |

### Hướng B khuyến nghị — nội dung theo chủ đề

1. **CI/CD pipeline + IaC/Terraform → skill mới `ops-ci-pipeline`** (`order: 4`, `runsIn: execute`, `invoke: per-request`).
   - Description mô phỏng (còn 241 ký tự; chốt chữ khi triển khai, phải đo lại contract 72/routing): `Thiết kế/soát CI/CD pipeline (GitHub Actions, GitLab CI, Jenkins) và IaC Terraform: gate, secret, plan/apply, state; chỉ đề xuất. Dùng khi người dùng muốn "CI pipeline", "Terraform", "IaC". Không dùng khi deploy service → ops-deploy-release.`
   - `references/pipeline-design.md`: các stage build → test → scan → package → deploy, gate chất lượng/bảo mật, môi trường + phê duyệt, artifact/immutable tag, cache, matrix, concurrency, idempotency, rollback của pipeline; map khái niệm chung cho GitHub Actions/GitLab CI/Jenkins, không gắn tên project.
   - `references/pipeline-security.md`: quyền tối thiểu (`permissions`), pin action/image theo commit SHA/digest, OIDC thay token dài hạn, secret store/ứng viên bí mật, cảnh báo mã không tin cậy từ PR (`pull_request_target`), protected branch/environment, chuỗi cung ứng (SBOM, provenance, signing), toàn vẹn artifact.
   - `references/iac-terraform.md`: quy trình plan trên PR → người duyệt → apply; remote state + locking + mã hoá; workspace/môi trường; pin phiên bản module/provider; phát hiện drift; secret trong state (`sensitive`, tránh plaintext); bảo vệ destroy (`prevent_destroy`); agent chỉ đề xuất lệnh, không tự chạy `terraform apply`/sửa state.
   - Quy trình SKILL.md: bước 0 nạp context + chốt scope + dò file CI/IaC (đọc làm ràng buộc, không sửa); bước 1 rà pipeline; bước 2 rà bảo mật pipeline; bước 3 rà IaC/Terraform plan/state; bước 4 đề xuất + checklist kiểm chứng + residual risk; khi cần triển khai thực tế route sang `ops-deploy-release` (không tự triển khai).
   - Ranh giới an toàn: read-only + đề xuất; KHÔNG sửa/commit/push file CI hoặc IaC, KHÔNG chạy apply/deploy, không đổi state, không in secret (chỉ nêu tên biến/khoá, mask giá trị); scope-bound; ngôn ngữ đo được + `[giả định]` + residual risk.
   - Không thêm agent riêng: agent tốn thêm floor (`agentListing`) và không cần cho recipe docs-only; `ops-incident-investigator` giữ nguyên.
2. **Container hardening + k8s/Helm + backup/restore → references của `ops-deploy-release`** (skill này đã đọc Dockerfile, compose, k8s manifest ở bước 0 và đã có checklist backup/điểm rollback).
   - `references/container-hardening.md`: multi-stage/minimal base, pin base theo digest, non-root user, read-only root filesystem, drop capabilities, `no-new-privileges`, seccomp/AppArmor, resource limit, không nhét secret vào image/layer/history, healthcheck, scan image + SBOM; ánh xạ k8s `securityContext`.
   - `references/k8s-helm.md`: probes (liveness/readiness/startup), requests/limits, HPA/PDB, chiến lược rolling và `maxUnavailable/maxSurge`, graceful shutdown/terminationGracePeriod, NetworkPolicy, ServiceAccount/RBAC tối thiểu, secret qua Secret/External Secrets (không plaintext trong values), ConfigMap; review Helm chart: values theo môi trường, template, hook, `helm diff`/`--atomic --wait`, rollback.
   - `references/backup-restore.md`: loại backup (full/incremental/log, WAL/PITR), RPO/RTO, 3-2-1, mã hoá, retention/immutability, **diễn tập restore có kiểm chứng** (không chỉ báo backup xong), công cụ DB phổ biến ở mức khái niệm (pg_dump/basebackup/WAL, mysqldump, ...), cấm tự restore production khi chưa xác nhận + chưa có điểm khôi phục, cảnh báo backup lỗi.
   - `ops-deploy-release/SKILL.md`: thêm nhánh/điều kiện đọc 3 reference mới (khi yêu cầu là rà soát container hardening, k8s/Helm hoặc backup/restore) và 3 dòng trong `## Bản đồ tài liệu` kèm điều kiện đọc; giữ nguyên các bước/pin hiện có, bảng tự biện minh 4–6 dòng, ≤ 300 dòng. `release-checklist.md` thêm mục backup verify restore (liên kết `backup-restore.md`) và mục rà container/k8s (liên kết 2 reference), giữ nguyên các dòng đang được pin 15.
   - Tách trách nhiệm với `ops-ci-pipeline`: pipeline/IaC thuộc skill mới; `ops-deploy-release` là runtime deploy/release + container/k8s/backup.
3. **Ngân sách description và routing**
   - Gọt description 3 skill ops và thêm description mới theo bảng (số là mô phỏng trong bộ nhớ, chưa ghi file; chốt chữ thật khi triển khai):

| Skill | Hiện tại | Đề xuất | Chênh |
|---|---|---|---|
| `ops-deploy-release` | 345 | 304 (thêm `container/k8s/Helm`, `backup/restore`, `health-check`; giữ 5 trigger + not-for `git-release`) | -41 |
| `ops-incident-troubleshooting` | 292 | 263 (giữ 4 trigger + not-for `workflow-bugfix`) | -29 |
| `ops-observability` | 364 | 300 (giữ 5 trigger gồm `correlation id nối log trace` + not-for `ops-incident-troubleshooting`) | -64 |
| `ops-ci-pipeline` (mới) | 0 | 241 (3 trigger `CI pipeline`, `Terraform`, `IaC`; not-for `ops-deploy-release`) | +241 |

Tổng description ops sau thay đổi: 1.108 (`calc: 304 + 263 + 300 + 241 = 1108`), tổng toàn bộ: 18.498 (`calc: 18391 + 1108 - 1001 = 18498`) ≤ 18.500, còn 2 ký tự. Floor tăng: description cũ giảm 134 (`calc: 1001 - (304 + 263 + 300) = 134`), dòng listing mới `- ops:ops-ci-pipeline: <description>` thêm 241 + 24 = 265 ký tự (`calc: 241 + 24 = 265`), floor ước tính 45.270 (`calc: 45139 + 265 - 134 = 45270`) ≤ 46.039.

   - Spike trong bộ nhớ ngày 2026-12-30 (chạy `measure` của `scripts/routing-score.mjs` với description sửa trong bộ nhớ, không ghi file): với fixture `ops-ci-pipeline` 5 positive/3 negative (CI GitHub Actions/GitLab, Terraform plan/IaC; negative deploy release, sự cố, git-release), kết quả positive 231/256 (90%, `calc: floor(231 * 100 / 256) = 90`) và negative 178/187 (95%, `calc: floor(178 * 100 / 187) = 95`), không có miss của 4 id ops. Con số này phụ thuộc chữ thật và fixture thật, phải đo lại sau khi viết.
   - `test/routing/ops-ci-pipeline.json`: ≥ 3 positive, ≥ 2 negative (mục tiêu 5 positive/3 negative như spike); có thể thêm 1–2 positive cho container/k8s và backup/restore vào `test/routing/ops-deploy-release.json` nếu chúng xếp hạng 1 (giữ negative hiện có). Không xoá/giảm prompt hiện có; `rank1.lock.json` chỉ cập nhật khi số đo tăng và không được thấp hơn 90/95.
   - Nếu chữ thật vượt 18.500: tiếp tục gọt trong 4 description ops trước; chỉ nâng trần contract 72 khi G1 đồng ý (phương án B2) — thay đổi này chạm `test/contract/72-description-budget.contract.mjs` (file dùng chung) và nên xử lý cùng P3d vì P3d còn cần thêm ~1.567 ký tự description.
4. **Hạng mục bảo trì (chứng chỉ, patch, capacity, chi phí)**: mặc định **defer/park trong P3c** (ghi lý do: sau hướng B chỉ còn 2 ký tự description nên không thêm được trigger định tuyến; floor còn nhưng thêm skill mới sẽ vượt description budget; có thể làm sau bằng reference dưới `ops-deploy-release` cho chứng chỉ/patch và `ops-observability` cho capacity/chi phí, không cần skill mới). Nếu G1 muốn làm ngay, dùng reference không thêm skill và gọt thêm description để có từ khóa.

### Phạm vi file dự kiến

| Loại | File | Ghi chú |
|---|---|---|
| Mới (sở hữu `ops`) | `plugins/ops/skills/ops-ci-pipeline/SKILL.md` | Skill mới, ≤ 12.000 ký tự build |
| Mới (sở hữu `ops`) | `plugins/ops/skills/ops-ci-pipeline/references/pipeline-design.md` | ≤ 100 dòng hoặc có `## Mục lục` |
| Mới (sở hữu `ops`) | `plugins/ops/skills/ops-ci-pipeline/references/pipeline-security.md` | như trên |
| Mới (sở hữu `ops`) | `plugins/ops/skills/ops-ci-pipeline/references/iac-terraform.md` | như trên |
| Mới (sở hữu `ops`) | `plugins/ops/skills/ops-deploy-release/references/container-hardening.md` | Tên file không trùng reference skill khác trong plugin |
| Mới (sở hữu `ops`) | `plugins/ops/skills/ops-deploy-release/references/k8s-helm.md` | như trên |
| Mới (sở hữu `ops`) | `plugins/ops/skills/ops-deploy-release/references/backup-restore.md` | như trên |
| Sửa (sở hữu `ops`) | `plugins/ops/skills/ops-deploy-release/SKILL.md` | Thêm nhánh 3 reference + Bản đồ tài liệu; giữ pin 15/47/55, bảng tự biện minh 4–6 dòng, ≤300 dòng; sửa description frontmatter |
| Sửa (sở hữu `ops`) | `plugins/ops/skills/ops-deploy-release/references/release-checklist.md` | Thêm mục backup verify restore + container/k8s, giữ nguyên dòng bị pin |
| Sửa (sở hữu `ops`) | `plugins/ops/skills/ops-incident-troubleshooting/SKILL.md` | Chỉ sửa description frontmatter (gọt ngân sách) |
| Sửa (sở hữu `ops`) | `plugins/ops/skills/ops-observability/SKILL.md` | Chỉ sửa description frontmatter (gọt ngân sách) |
| Sửa (sở hữu `ops`) | `plugins/ops/.manifest.json` | Bump version, bổ sung `ops-ci-pipeline` vào description (≤500), keyword nếu cần |
| Mới (test) | `test/routing/ops-ci-pipeline.json` | ≥3 positive, ≥2 negative; bắt buộc AC4.3 cho skill mới |
| Sửa (test, tuỳ chọn) | `test/routing/ops-deploy-release.json` | Thêm prompt cho container/k8s/backup nếu pass, không xoá prompt cũ |
| Sửa (dùng chung) | `test/floor/floor.lock.json` | Cập nhật `total`/`skillListing` lên số đo thật (≤46.039); script `--lock` chỉ hạ nên phải sửa tay và ghi lý do |
| Sửa (dùng chung) | `plugins/_versions.lock.json` | `node cli/lib/versions.mjs --lock` sau build |
| Sửa (dùng chung) | `plugins/_cowork.json` | Thêm `ops:ops-ci-pipeline` (hướng B) |
| Sửa (dùng chung) | `docs/architecture.md` | Content inventory `ops (4)` + tên skill |
| Sửa (dùng chung) | `README.md`, `README_VI.md` | Bảng plugin `ops` thêm skill; gỡ dòng gap G6 `ops-ci-pipeline` khỏi Roadmap |

Không sửa: `cli/`, `adapters/`, `core/`, `workflows/`, `plugins/<khác>/`, `docs/requests/2026-12-25-aip-upgrade-roadmap/design.md`, `test/contract/72-description-budget.contract.mjs` (trừ khi G1 chọn B2 nâng trần). File dùng chung của các nhánh P3: cập nhật từ master trước khi merge và đo/lock lại theo roadmap.

### Luồng kiểm chứng nội dung mới

1. Trước khi viết mỗi reference: đọc skill chứa nó + các pin liên quan (`test/content/15`, `47`, `55`) để không phá chuỗi đang pin.
2. Viết SKILL.md/reference theo cấu trúc ops hiện có: `## Ranh giới an toàn` (read-only/đề xuất, không secret, scope-bound), `## Quy trình`, `## Verification (trước khi báo hoàn thành)`, `## Bản đồ tài liệu` (liệt kê trực tiếp từng `references/<file>`), giữ ngôn ngữ đo được + residual risk.
3. Cập nhật description + manifest + fixture routing + metadata; chạy `npm run build`; chạy `node scripts/routing-score.mjs`, `node scripts/floor-score.mjs`, `node scripts/skill-size.mjs`, rồi `npm test`.
4. Nếu routing hoặc description budget vượt/không đạt, chỉnh chữ trong description/reference (không hạ ngưỡng, không xoá fixture); ghi kết quả thật vào báo cáo/G3.

### Đối chiếu con trỏ output contract (sau P3e)

- Đã soát 2026-12-30: `plugins/ops/agents/ops-incident-investigator.md:28` và `:46` trỏ `core:principles`; mục "Chế độ nhúng" và `agent_result` vẫn ở `core/principles/workflow-output-contract.md` sau P3e, nên giữ nguyên. Không có file ops nào trỏ đường dẫn cũ/mới của phần session chính (`plan-execution/references/output-contract.md`). Nội dung mới không được thêm con trỏ sai này.

## Ảnh hưởng spec

Không ảnh hưởng: nội dung mới nằm trong plugin ops (skill/reference), không tạo/đổi năng lực trong `docs/specs/`; các ràng buộc skill, description, floor, routing vẫn do spec `skill-quality` (R1, R6, R11, R12) và contract 10/40/70/71/72/81 kiểm sẵn. Nếu G1 chọn nâng trần contract 72 (B2) thì phải cập nhật `docs/specs/skill-quality/spec.md` R12 tương ứng.

## Ngoài phạm vi và anti-goal

- Không thêm agent mới, workflow mới, hook hay script chạy production; không tạo CI/IaC thật cho project.
- Không viết test mới ngoài fixture routing và việc dùng contract/pin hiện có (trừ khi G1 yêu cầu).
- Không làm hạng mục bảo trì mặc định (defer/park, xem AC1.8).
- Không nâng trần floor/trần description/trần cỡ skill hoặc hạ ngưỡng routing khi chưa có quyết định người dùng ghi lý do.
- Không sửa `core/`, `workflows/`, `cli/`, `adapters/`, `plugins/_published.json`, roadmap design hay manifest plugin khác.
- Không thay đổi hành vi hook/permission; không in/ghi secret; không dùng tên riêng project, host, đường dẫn nội bộ trong nội dung mới.

## Ràng buộc

- Theo [requirement.md](../2026-12-25-aip-upgrade-roadmap/requirement.md): không thêm runtime dependency; không build step mới; commit trên feature branch, không push/merge khi chưa xác nhận; không attribution trong commit.
- Floor toàn repo ≤ 46.039 cho phần P3c (`calc: 45139 + 900 = 46039`), trần lộ trình 48.000; tổng `description` xuất bản ≤ 18.500 (contract 72); routing positive ≥ 90%, negative ≥ 95%; `SKILL.md` build ≤ 12.000, không ngoại lệ mới trong `test/skill-size.lock.json`.
- File nguồn UTF-8 không BOM, LF; tiếng Việt có dấu; mỗi reference được `SKILL.md` nêu trực tiếp, tên file reference không trùng giữa các skill trong `plugins/ops/`; reference > 100 dòng phải có `## Mục lục` (contract 81).
- Mọi thay đổi `plugins/ops/` cần bump `plugins/ops/.manifest.json` một lần trên nhánh, `npm run build`, `node cli/lib/versions.mjs --lock`; chạy `npm test` trước khi xong.
- Con trỏ output contract: worker vẫn trỏ `core:principles`, không trỏ `plan-execution/references/output-contract.md`.

## Kiểm thử

| AC | Cách kiểm |
|---|---|
| AC1.1, AC1.2, AC1.5, AC1.6 | Đọc file mới/soát link; `npm run build`; `npm test` (contract 10, 40, 70, 71, 81 và pin 15/47/55); lệnh grep/kiểm con trỏ `core:principles` |
| AC1.3 | `node scripts/routing-score.mjs`; `npm test` (contract 56); đối chiếu `test/routing/ops-ci-pipeline.json` và `rank1.lock.json` |
| AC1.4 | `node scripts/floor-score.mjs --json`; `node scripts/skill-size.mjs`; `npm test` (contract 59, 71, 72); đọc `test/floor/floor.lock.json` |
| AC1.7 | `git diff --stat`; đối chiếu danh sách file sở hữu/dùng chung; `node cli/lib/versions.mjs --lock`; `npm test` (contract 60) |
| AC1.8 | Đọc design (trạng thái park/defer kèm lý do) hoặc kiểm file reference nếu làm |

Lệnh kiểm chính: `npm run build`, `npm test`, `node scripts/routing-score.mjs`, `node scripts/floor-score.mjs --json`, `node scripts/skill-size.mjs`, `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-30-ops-enrich/`.

## Quyết định cần chốt ở G1

Đã chốt 2026-12-30: mục 1 = **B**, mục 2 = **B1**, mục 3 = **defer/park**, mục 4 = **contract/pin + fixture routing (không viết test mới)**, mục 5 = **không thêm agent**, mục 6 = **có, session chính gộp file dùng chung sau merge**. Các phương án khác giữ lại làm bối cảnh/lịch sử.

1. **Hướng phân bổ nội dung**: **B (khuyến nghị)** — 1 skill mới `ops-ci-pipeline` (CI/CD + IaC/Terraform) + 3 references container/k8s/backup trong `ops-deploy-release`; hoặc **A** — không thêm skill, mọi thứ là reference trong `ops-deploy-release`; hoặc **C** — nhiều skill mới (cần nâng trần description, không khuyến nghị).
2. **Xử lý trần description 18.500** (chỉ còn dư 109): **B1 (khuyến nghị)** gọt 3 description ops để tổng ≤ 18.500 (mô phỏng 18.498, còn 2 ký tự); hoặc **B2** nâng trần `test/contract/72-description-budget.contract.mjs` (cần người dùng quyết định, sửa file dùng chung, liên quan P3d; đề xuất giá trị cụ thể khi cần).
3. **Bảo trì (chứng chỉ, patch, capacity, chi phí)**: **defer/park sau 4 chủ đề (khuyến nghị)** và ghi lý do; hoặc làm luôn dạng reference không thêm skill, kèm gọt thêm description để có từ khóa.
4. **Kiểm thử**: **dùng contract/pin hiện có + fixture routing, không viết test mới (khuyến nghị)**; hoặc thêm content pin cho nội dung mới nếu người dùng muốn.
5. **Thêm agent read-only cho CI/IaC**: **không thêm (khuyến nghị)** vì tốn floor (`agentListing`) và không cần cho recipe docs-only; hoặc thêm agent nếu muốn giao việc review pipeline/IaC cho subagent.
6. **Cập nhật file dùng chung**: **có, cập nhật `_cowork.json`, `docs/architecture.md`, `README.md`, `README_VI.md`, `test/floor/floor.lock.json`, `_versions.lock.json` (khuyến nghị)** theo quy ước nhánh P3; hoặc để phiên gốc gộp cùng nhánh khác — cần thống nhất để tránh conflict.

## Để builder quyết

- Tên heading/file trong skill mới, chữ cuối của description và fixture (miễn qua contract và routing).
- Có thêm `ops-ci-pipeline` vào `test/fixtures/not-for-ids.json` hay không (chỉ là snapshot id not-for cũ; không bắt buộc).
- Thứ tự/chữ của các mục thêm trong `release-checklist.md` sau khi giữ nguyên các dòng bị pin.
- Mức bump version `plugins/ops/.manifest.json` (minor cho skill mới hay patch theo tiền lệ bump một lần mỗi nhánh).
- Thời điểm làm bảo trì nếu G1 không park.

## Rủi ro và câu hỏi mở

- **Trần description 18.500 sát mức tối đa**: mô phỏng đạt 18.498/18.500 (còn 2 ký tự); mọi chỉnh chữ thêm sẽ làm contract 72 đỏ. Hướng xử lý: gọt tiếp trong 4 description ops; nếu không đủ, xin G1 cho B2 nâng trần (đồng thời giải quyết P3d cần ~1.567 ký tự).
- **Routing đang đúng ngưỡng 90%/95%**: gọt description có thể làm miss mới; spike in-memory đạt 231/256 và 178/187 nhưng chữ/fixture thật phải đo lại; không xoá/sửa prompt hiện có để giữ điểm; nếu tụt phải chỉnh chữ hoặc dùng nâng trần/không gọt, không hạ `rank1.lock.json`.
- **Floor lock chỉ hạ**: `floor-score.mjs --lock` từ chối nâng khoá; floor tăng ~131 phải sửa tay `test/floor/floor.lock.json` (file dùng chung, có thể conflict với P3a/P3b/P3d); luôn cập nhật từ master rồi đo lại và giữ ≤ 46.039.
- **`SKILL.md` đã build ≤ 12.000**: `ops-deploy-release` nguồn 8.513 + phần thêm + preamble build; nếu vượt phải rút xuống references; skill mới thiết kế gọn ngay từ đầu.
- **Contract 81**: reference > 100 dòng cần `## Mục lục` khớp mọi H2; mọi file reference phải được SKILL.md nêu trực tiếp; tên file reference không trùng giữa các skill trong `ops` (contract 10).
- **Pin nội dung**: pin 15 (chuỗi checklist, bước incident), 47 (bảng tự biện minh), 55 (digest/security gate) có thể đỏ nếu sửa dòng đang pin; phải giữ nguyên các chuỗi đó khi thêm nội dung.
- **Chất lượng hành vi thật**: nội dung docs-only chưa chứng minh agent gọi skill/đọc reference đúng cho đến khi P4 eval; residual risk này ghi ở báo cáo.
- **P3d cùng chạm trần description và file dùng chung**: 4 skill data draft cộng 1.567 ký tự; cần phối hợp thứ tự merge/quyết định nâng trần; P3c không tự sửa contract 72.
- [giả định] `ops` đã publish cả plugin trong `plugins/_published.json` nên skill mới tự xuất hiện trong catalog, floor và routing (đã đọc file).
- [giả định] Con trỏ `core:principles` của agent ops còn đúng sau P3e (đã đối chiếu file `core/principles/workflow-output-contract.md`).
- [giả định] Số mô phỏng routing/description trong bộ nhớ phản ánh đủ chữ thật; phải đo lại bằng `npm test`/script sau khi viết.
- [giả định] Không có pin ẩn nào trên description 3 skill ops ngoài các test đã soát; `npm test` sẽ xác nhận.
- [giả định] Việc sửa tay `test/floor/floor.lock.json` trong hạn mức 900 được phép theo quy ước cập nhật khoá của nhánh P3 (roadmap ghi file dùng chung cập nhật khi merge).
