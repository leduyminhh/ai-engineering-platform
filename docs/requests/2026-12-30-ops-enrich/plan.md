# Làm giàu nội dung plugin ops (P3c) Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Bổ sung nội dung P3c cho plugin `ops` theo hướng B + B1 đã duyệt: thêm skill `ops-ci-pipeline` (CI/CD pipeline + IaC/Terraform, 3 references), thêm 3 references vào `ops-deploy-release` (container hardening, k8s/Helm, backup/restore), gọt 3 description ops để tổng description ≤ 18.500, giữ floor/routing/cỡ skill trong trần; bảo trì defer/park.
**Architecture:** Chỉ thêm/sửa nội dung Markdown trong `plugins/ops/`, JSON fixture trong `test/routing/ops-*`, và `plugins/ops/.manifest.json` (sở hữu); không đổi CLI, adapter, core, workflows. Skill mới là recipe docs-only read-only + đề xuất; `ops-deploy-release` nhận thêm nhánh đọc reference cho container/k8s/backup. File dùng chung bàn giao session chính sau merge.
**Tech Stack:** Markdown, JSON, Node 20+ ESM (script `test/validate.mjs`, `scripts/routing-score.mjs`, `scripts/floor-score.mjs`, `scripts/skill-size.mjs`), zero runtime dependency.
**Spec:** design.md
**Kiểm thử:** không viết test — nội dung docs/fixture được kiểm bằng contract 10/40/56/59/70/71/72/81 và pin hiện có (15/47/55), thêm fixture routing cho skill mới; không tạo test runner mới.
**Requirement:** không có (AC nằm trong design.md)

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `plugins/ops/skills/ops-ci-pipeline/SKILL.md` (mới) | Skill CI/CD pipeline + IaC/Terraform: frontmatter, quy trình, ranh giới, Verification, Bản đồ tài liệu | Task 1 |
| `plugins/ops/skills/ops-ci-pipeline/references/pipeline-design.md` (mới) | Thiết kế/soát stage, gate, artifact, cache, môi trường pipeline | Task 1 |
| `plugins/ops/skills/ops-ci-pipeline/references/pipeline-security.md` (mới) | Bảo mật pipeline: quyền tối thiểu, pin action, OIDC, secret, untrusted PR, chuỗi cung ứng | Task 1 |
| `plugins/ops/skills/ops-ci-pipeline/references/iac-terraform.md` (mới) | IaC/Terraform: plan/apply, state, locking, drift, secret state, bảo vệ destroy | Task 1 |
| `plugins/ops/skills/ops-deploy-release/references/container-hardening.md` (mới) | Checklist hardening container/Dockerfile | Task 2 |
| `plugins/ops/skills/ops-deploy-release/references/k8s-helm.md` (mới) | Checklist k8s/Helm (probe, resource, PDB, secret, rollout, chart) | Task 2 |
| `plugins/ops/skills/ops-deploy-release/references/backup-restore.md` (mới) | Chiến lược backup/restore, RPO/RTO, diễn tập restore | Task 2 |
| `plugins/ops/skills/ops-deploy-release/SKILL.md` | Description mới; nhánh đọc 3 reference mới; Bản đồ tài liệu; giữ pin 15/47/55 | Task 2 |
| `plugins/ops/skills/ops-deploy-release/references/release-checklist.md` | Thêm mục backup verify restore + rà container/k8s; giữ nguyên dòng bị pin | Task 2 |
| `plugins/ops/skills/ops-incident-troubleshooting/SKILL.md` | Chỉ gọt description frontmatter (263 ký tự) | Task 3 |
| `plugins/ops/skills/ops-observability/SKILL.md` | Chỉ gọt description frontmatter (300 ký tự) | Task 3 |
| `test/routing/ops-ci-pipeline.json` (mới) | Fixture routing ≥3 positive/≥2 negative cho skill mới | Task 4 |
| `test/routing/ops-deploy-release.json` | (Tuỳ chọn) thêm positive container/k8s/backup nếu xếp hạng 1; không xoá prompt cũ | Task 4 |
| `plugins/ops/.manifest.json` | Bump version + description nêu đủ 4 skill (≤500) | Task 5 |
| `test/floor/floor.lock.json` | Dùng chung — session chính cập nhật sau merge (floor tăng trong 900) | Session chính |
| `plugins/_versions.lock.json` | Dùng chung — session chính lock lại sau merge/build | Session chính |
| `test/routing/rank1.lock.json` | Dùng chung — chỉ nâng nếu số đo tăng; giữ ngưỡng 90/95 | Session chính |
| `plugins/_cowork.json` | Dùng chung — thêm `ops:ops-ci-pipeline` | Session chính |
| `docs/architecture.md` | Dùng chung — Content inventory `ops (4)` + tên skill mới | Session chính |
| `README.md`, `README_VI.md` | Dùng chung — bảng plugin ops + gỡ gap G6 `ops-ci-pipeline` | Session chính |

## Global Constraints

- Chỉ sửa file sở hữu trong `plugins/ops/` và `test/routing/ops-*` (tạo/sửa fixture); **KHÔNG** sửa trên nhánh P3c các file dùng chung: `test/floor/floor.lock.json`, `plugins/_versions.lock.json`, `test/routing/rank1.lock.json`, `plugins/_cowork.json`, `docs/architecture.md`, `README.md`, `README_VI.md` — ghi giá trị bàn giao ở Task 5 cho session chính (xem `## File dùng chung bàn giao session chính sau merge`). Không sửa `cli/`, `adapters/`, `core/`, `workflows/`, `plugins/_published.json`, `plugins/ops/agents/*`, `docs/requests/2026-12-25-aip-upgrade-roadmap/design.md`.
- Ràng buộc số (đo tại `e597fccf`, 2026-12-30): floor hiện 45.139, phần P3c ≤ 900 → tổng ≤ 46.039 (`calc: 45139 + 900 = 46039`); tổng `description` xuất bản ≤ 18.500 (contract 72, hiện 18.391); routing positive ≥ 90%, negative ≥ 95% (hiện 226/251 = 90%, 175/184 = 95%); `SKILL.md` đã build ≤ 12.000, không thêm ngoại lệ vào `test/skill-size.lock.json`. **Không nâng trần description/floor/skill-size, không hạ ngưỡng routing.**
- Description chốt nguyên văn cho 4 skill ops (độ dài code point; tổng ops 1.108, tổng toàn bộ 18.498, dư 2 — phải đo lại bằng contract 72 sau khi ghi; nếu vượt phải gọt tiếp trong 4 description, không đổi trần):
  - `ops-deploy-release` (304): `Deploy/release an toàn: checklist tiền/hậu deploy, digest image SIT/UAT, health-check, rolling/blue-green/canary, container/k8s/Helm, backup/restore, rollback. Dùng khi người dùng muốn "deploy", "release checklist", "kiểm digest image", "canary", "rollback". Không dùng khi tạo version/tag → git-release.`
  - `ops-incident-troubleshooting` (263): `Điều tra sự cố production: khoanh vùng theo tầng, đọc log/metric/trace, kiểm chứng giả thuyết, viết RCA; chỉ đọc, đề xuất mitigation. Dùng khi người dùng muốn "điều tra sự cố", "prod lỗi", "server down", "RCA". Không dùng khi lỗi tái hiện local → workflow-bugfix.`
  - `ops-observability` (300): `Observability: metrics/logs/traces, golden signals + SLI/SLO, alerting bám SLO; chỉ đề xuất. Dùng khi người dùng muốn "observability, giám sát", "SLO/SLI, golden signals", "dashboard", "alert rule, runbook", "correlation id nối log trace". Không dùng khi đang có sự cố → ops-incident-troubleshooting.`
  - `ops-ci-pipeline` (241): `Thiết kế/soát CI/CD pipeline (GitHub Actions, GitLab CI, Jenkins) và IaC Terraform: gate, secret, plan/apply, state; chỉ đề xuất. Dùng khi người dùng muốn "CI pipeline", "Terraform", "IaC". Không dùng khi deploy service → ops-deploy-release.`
- Giữ đủ id "Không dùng khi" hiện có (pin `test/fixtures/not-for-ids.json`): `ops-deploy-release` → `git-release`; `ops-incident-troubleshooting` → `workflow-bugfix`; `ops-observability` → `ops-incident-troubleshooting`; skill mới → `ops-deploy-release`. Trigger phải là 3–5 mục quote, câu đầu ≤ 200 ký tự, tên skill mới bắt đầu `ops-`.
- Skill mới `ops-ci-pipeline`: frontmatter `name: ops-ci-pipeline`, `description` như trên (dạng chuỗi có ngoặc kép YAML), `order: 4`, `title` nêu CI/CD + IaC/Terraform, `runsIn: execute`, `invoke: per-request`; thân có H2 `## Ranh giới an toàn`, `## Quy trình — CI/CD pipeline và IaC/Terraform`, `## Dấu hiệu đang tự biện minh` (tuỳ chọn, nếu có thì 4–6 dòng bảng), `## Verification (trước khi báo hoàn thành)`, `## Bản đồ tài liệu`; nêu trực tiếp cả 3 `references/<file>` kèm điều kiện đọc.
- Mọi reference mới: đặt trong `references/` đúng skill, tên file không trùng giữa các skill trong `plugins/ops/` (contract 10); ≤ 100 dòng mỗi file, nếu > 100 dòng phải có `## Mục lục` liệt kê đúng mọi H2 (contract 81); mỗi file được `SKILL.md` nêu trực tiếp bằng `references/<file>`. Nội dung: read-only + đề xuất, không tự sửa/chạy lệnh thay đổi production (deploy/apply/restore/helm upgrade), không in/ghi secret (chỉ tên biến/khoá, mask giá trị), nêu ngôn ngữ đo được + residual risk, `[giả định]` khi thiếu dữ liệu, không dùng tên riêng project/host/đường dẫn nội bộ.
- `ops-deploy-release`: giữ H2 hiện có, giữ bảng tự biện minh 4–6 dòng (pin 47), `SKILL.md` ≤ 300 dòng; giữ nguyên các chuỗi đang pin ở `test/content/15-workflow-pruning.pin.mjs` (checklist: `so với tag trước`, `migration tương thích ngược chạy trước`, `Smoke e2e trước deploy`, `không trỏ staging/production`, `KHÔNG deploy`) và `test/content/55-golive-security-gate.pin.mjs` (digest-check, allowlist lệnh Docker); chỉ thêm nội dung mới, không xoá/sửa câu đang pin.
- Con trỏ output contract sau P3e: worker trỏ `core:principles` cho `agent_result`/`Chế độ nhúng`; không file nào trong `plugins/ops/**` trỏ `plan-execution/references/output-contract.md` hay `workflow-output-contract.md` cũ. `plugins/ops/agents/ops-incident-investigator.md` giữ nguyên.
- Bảo trì (chứng chỉ, patch, capacity, chi phí): defer/park trong P3c, ghi lý do trong báo cáo/G3 (không tạo file mới cho mục này trừ khi G1 đổi ý).
- Văn bản: tiếng Việt có dấu, UTF-8 không BOM, LF. Commit header tiếng Anh `type(scope): summary`, body tiếng Việt, qua `core:git-workflow`, không có `Co-Authored-By`; mỗi task một commit trên nhánh hiện tại, không push/merge.
- Lệnh kiểm hẹp dùng `node test/validate.mjs --only <substr>` (ví dụ `conventions`, `references`, `workflow-pruning`, `rationalization`, `golive`, `description-budget`, `routing-score`, `source`, `bytes`), `node scripts/routing-score.mjs`, `node scripts/floor-score.mjs --json`, `node scripts/skill-size.mjs`, `npm run build`; toàn bộ `npm test` chỉ chạy ở bước kết thúc nhánh sau khi session chính đã cập nhật file dùng chung (không đặt trong step task).

## Review Focus

- Ngân sách description 18.500 chỉ dư 2 ký tự: Task 3 chạy `node test/validate.mjs --only description-budget` và Task 5 đo lại; mọi chỉnh chữ thêm phải giữ tổng ≤ 18.500 (gọt trong 4 description ops, không nâng contract 72).
- Routing đang đúng ngưỡng 90/95 và bị ảnh hưởng bởi cả 4 description: Task 4 chạy `node scripts/routing-score.mjs` + contract `--only routing-score`; không xoá prompt cũ; nếu tụt, chỉnh chữ description/fixture trong ngân sách rồi đo lại.
- Pin nội dung `ops-deploy-release`/`release-checklist.md` (pin 15/47/55) dễ vỡ khi thêm mục: Task 2 chạy `--only workflow-pruning`, `--only rationalization`, `--only golive` và giữ nguyên các chuỗi đã ghim.
- Reference > 100 dòng thiếu `## Mục lục`, file không được SKILL.md nêu trực tiếp hoặc trùng tên trong plugin `ops`: Task 1/2 kiểm `--only references`, Task 5 chạy build/contract 10/81; tách file hoặc thêm mục lục đúng H2.
- Sửa nhầm file dùng chung trên nhánh hoặc `floor.lock.json` không khớp số đo: Task 5 chỉ sửa `plugins/ops/.manifest.json`, xuất bảng bàn giao file dùng chung; review cuối kiểm `git diff --name-only`.

### Task 1: Tạo skill `ops-ci-pipeline` và 3 references CI/CD, bảo mật pipeline, IaC/Terraform
**Kind:** DOCS
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.2, AC1.5, AC1.6
**Files:**
- Create: `plugins/ops/skills/ops-ci-pipeline/SKILL.md`
- Create: `plugins/ops/skills/ops-ci-pipeline/references/pipeline-design.md`
- Create: `plugins/ops/skills/ops-ci-pipeline/references/pipeline-security.md`
- Create: `plugins/ops/skills/ops-ci-pipeline/references/iac-terraform.md`

**Interfaces:**
- Consumes: không có
- Produces: `plugins/ops/skills/ops-ci-pipeline/SKILL.md`, `plugins/ops/skills/ops-ci-pipeline/references/pipeline-design.md`, `plugins/ops/skills/ops-ci-pipeline/references/pipeline-security.md`, `plugins/ops/skills/ops-ci-pipeline/references/iac-terraform.md`

- [ ] **Step 1:** Đọc `plugins/ops/skills/ops-deploy-release/SKILL.md`, `plugins/ops/shared/principles.md` và một reference ops hiện có để bám khung H2, giọng điệu, ranh giới read-only/đề xuất; ghi chú các chuỗi/định dạng contract 40 và 81 cần tuân (heading H2 bắt buộc, description style, link reference).
- [ ] **Step 2:** Tạo `plugins/ops/skills/ops-ci-pipeline/SKILL.md` với frontmatter đúng Global Constraints (`description` chép nguyên văn chuỗi 241 ký tự, `order: 4`, `runsIn: execute`, `invoke: per-request`, `title` mô tả CI/CD + IaC/Terraform). Thân gồm: `## Ranh giới an toàn` (read-only + đề xuất; không sửa/commit/push file CI/IaC; không chạy deploy/apply, không đổi state; không in secret, chỉ nêu tên biến/khoá, mask; scope-bound; ngôn ngữ đo được + `[giả định]` + residual risk); `## Quy trình — CI/CD pipeline và IaC/Terraform` bước 0 nạp context/chốt scope/dò file CI và IaC, bước 1 rà pipeline (stage, gate, artifact, cache, môi trường, phê duyệt), bước 2 rà bảo mật pipeline (quyền tối thiểu, pin action/image, OIDC, secret, untrusted PR, SBOM/provenance), bước 3 rà IaC/Terraform (plan review, remote state, locking, drift, module/version pin, secret trong state, bảo vệ destroy; chỉ đề xuất, chờ người duyệt), bước 4 kết nối sang `ops-deploy-release` khi cần triển khai thực tế + checklist kiểm chứng + residual risk; `## Dấu hiệu đang tự biện minh` (tuỳ chọn, nếu viết dùng 4–6 dòng bảng); `## Verification (trước khi báo hoàn thành)`; `## Bản đồ tài liệu` nêu trực tiếp cả 3 `references/<file>` kèm điều kiện đọc. Giữ bản build ≤ 12.000 ký tự.
- [ ] **Step 3:** Tạo 3 reference: `pipeline-design.md` (stage build/test/scan/package/deploy, gate chất lượng/bảo mật, môi trường + phê duyệt, artifact/immutable tag, cache, matrix, concurrency/idempotency, rollback pipeline; map khái niệm chung cho GitHub Actions/GitLab CI/Jenkins, không dùng tên riêng project), `pipeline-security.md` (quyền tối thiểu, pin action/image theo SHA/digest, OIDC thay token dài hạn, secret store, cảnh báo mã không tin cậy từ PR, protected branch/environment, SBOM/provenance/signing, toàn vẹn artifact), `iac-terraform.md` (plan trên PR → người duyệt → apply; remote state + locking + mã hoá; workspace/môi trường; pin phiên bản module/provider; drift; secret trong state; `prevent_destroy`; agent không tự apply/sửa state). Mỗi file ≤ 100 dòng (nếu dài hơn phải thêm `## Mục lục` liệt kê đúng mọi H2), tên file không trùng reference skill khác trong `plugins/ops/`.
- [ ] **Step 4:** Tự soát khẳng định DOCS: liệt kê từng khẳng định kiểm được trong phần vừa viết (tên lệnh/tool, đường dẫn reference, giới hạn dòng/ký tự, cấu trúc contract); đối chiếu bằng grep/đọc file nguồn (`plugins/ops/...`, `cli/lib/conventions.mjs`, `test/contract/81-references.contract.mjs`); ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task; sửa dòng lệch hoặc gắn `[Unverified]` nếu chưa kiểm được.
- [ ] **Step 5:** Kiểm hẹp: chạy `node test/validate.mjs --only conventions` và `node test/validate.mjs --only references`, mong đợi contract 40/81 xanh (không lỗi); chạy `npm run build` rồi `node scripts/skill-size.mjs`, mong đợi `ops-ci-pipeline` ≤ 12.000 và không xuất hiện file mới vượt trần.
- [ ] **Step 6:** Commit qua `core:git-workflow`: `docs(ops): add ops-ci-pipeline skill for CI/CD and IaC`.

### Task 2: Mở rộng `ops-deploy-release` với container hardening, k8s/Helm và backup/restore
**Kind:** DOCS
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.4, AC1.6
**Files:**
- Create: `plugins/ops/skills/ops-deploy-release/references/container-hardening.md`
- Create: `plugins/ops/skills/ops-deploy-release/references/k8s-helm.md`
- Create: `plugins/ops/skills/ops-deploy-release/references/backup-restore.md`
- Modify: `plugins/ops/skills/ops-deploy-release/SKILL.md`
- Modify: `plugins/ops/skills/ops-deploy-release/references/release-checklist.md`

**Interfaces:**
- Consumes: `plugins/ops/skills/ops-deploy-release/SKILL.md` hiện có
- Produces: `plugins/ops/skills/ops-deploy-release/references/container-hardening.md`, `plugins/ops/skills/ops-deploy-release/references/k8s-helm.md`, `plugins/ops/skills/ops-deploy-release/references/backup-restore.md`, `plugins/ops/skills/ops-deploy-release/SKILL.md`, `plugins/ops/skills/ops-deploy-release/references/release-checklist.md`

- [ ] **Step 1:** Đọc `plugins/ops/skills/ops-deploy-release/SKILL.md`, `references/release-checklist.md`, `references/deploy-safety.md` và 3 pin liên quan (`test/content/15-workflow-pruning.pin.mjs`, `test/content/47-rationalization-tables.pin.mjs`, `test/content/55-golive-security-gate.pin.mjs`); ghi lại các chuỗi bắt buộc giữ nguyên (đặc biệt các dòng checklist được pin và bảng tự biện minh 4–6 dòng).
- [ ] **Step 2:** Tạo `container-hardening.md` (multi-stage/minimal base, pin base theo digest, non-root, read-only rootfs, drop capabilities, `no-new-privileges`, seccomp/AppArmor, resource limit, không secret trong image/layer/history, healthcheck, scan image + SBOM; ánh xạ `securityContext` k8s), `k8s-helm.md` (probes liveness/readiness/startup, requests/limits, HPA/PDB, rolling `maxUnavailable/maxSurge`, graceful shutdown/terminationGracePeriod, NetworkPolicy, ServiceAccount/RBAC tối thiểu, secret qua Secret/External Secrets không plaintext trong values, ConfigMap; review Helm chart: values theo môi trường, template, hook, `helm diff`/`--atomic --wait`, rollback), `backup-restore.md` (loại backup full/incremental/log, WAL/PITR, RPO/RTO, 3-2-1, mã hoá, retention/immutability, diễn tập restore có kiểm chứng, khái niệm công cụ DB phổ biến, cấm tự restore production khi chưa xác nhận + chưa có điểm khôi phục, cảnh báo backup lỗi). Mỗi file ≤ 100 dòng hoặc có `## Mục lục` đúng mọi H2; nội dung read-only/đề xuất, không secret, đo được + residual risk, tên file không trùng trong plugin ops.
- [ ] **Step 3:** Sửa `ops-deploy-release/SKILL.md`: thay `description` bằng chuỗi 304 ký tự nguyên văn ở Global Constraints; thêm điều kiện đọc/nhánh cho yêu cầu rà soát container hardening, k8s/Helm, backup/restore và 3 dòng tương ứng trong `## Bản đồ tài liệu` (nêu trực tiếp `references/container-hardening.md`, `references/k8s-helm.md`, `references/backup-restore.md`); giữ nguyên H2, bảng tự biện minh 4–6 dòng, ≤ 300 dòng và mọi chuỗi đang pin.
- [ ] **Step 4:** Sửa `references/release-checklist.md`: thêm mục kiểm backup đã verify khôi phục được (liên kết `backup-restore.md`) và mục rà container/k8s (liên kết 2 reference mới); không xoá/sửa các dòng được pin ở Step 1.
- [ ] **Step 5:** Tự soát khẳng định DOCS: liệt kê khẳng định kiểm được (tên reference, chuỗi description, số dòng/tự biện minh, chuỗi pin còn nguyên), đối chiếu file nguồn/pin bằng grep, ghi bảng `khẳng định → file:line → khớp|lệch`; sửa dòng lệch hoặc gắn `[Unverified]`.
- [ ] **Step 6:** Kiểm hẹp: `node test/validate.mjs --only conventions`, `--only references`, `--only workflow-pruning`, `--only rationalization`, `--only golive`; mong đợi xanh (contract 40/81 và pin 15/47/55 không đỏ). Chưa chạy contract `description-budget` ở task này vì Task 3 chưa gọt xong 2 description còn lại.
- [ ] **Step 7:** Commit qua `core:git-workflow`: `docs(ops): add container, k8s/Helm and backup guidance to deploy-release`.

### Task 3: Gọt description `ops-incident-troubleshooting` và `ops-observability` theo ngân sách
**Kind:** DOCS
**Ước lượng:** 15'
**Phủ AC:** AC1.4, AC1.6
**Files:**
- Modify: `plugins/ops/skills/ops-incident-troubleshooting/SKILL.md`
- Modify: `plugins/ops/skills/ops-observability/SKILL.md`

**Interfaces:**
- Consumes: không có
- Produces: `plugins/ops/skills/ops-incident-troubleshooting/SKILL.md`, `plugins/ops/skills/ops-observability/SKILL.md`

- [ ] **Step 1:** Sửa `description` frontmatter của `ops-incident-troubleshooting` thành chuỗi 263 ký tự và của `ops-observability` thành chuỗi 300 ký tự nguyên văn ở Global Constraints; không sửa thân SKILL.md, H2 hay trigger/not-for hiện có.
- [ ] **Step 2:** Tự soát khẳng định DOCS: kiểm độ dài 2 chuỗi (code point), trigger count (4 và 5), not-for target còn `workflow-bugfix` và `ops-incident-troubleshooting`, thân file không đổi; đối chiếu `test/fixtures/not-for-ids.json`, `cli/lib/conventions.mjs`; ghi bảng `khẳng định → file:line → khớp|lệch`, sửa nếu lệch.
- [ ] **Step 3:** Kiểm hẹp: `node test/validate.mjs --only conventions` và `node test/validate.mjs --only description-budget`; mong đợi contract 40/72 xanh, tổng description đo được 18.498 ≤ 18.500; báo số thật trong report task. (Routing đo ở Task 4.)
- [ ] **Step 4:** Commit qua `core:git-workflow`: `docs(ops): trim incident and observability descriptions for budget`.

### Task 4: Thêm fixture routing cho `ops-ci-pipeline` và đo lại routing
**Kind:** TOOLING
**Ước lượng:** 20'
**Phủ AC:** AC1.3, AC1.4
**Files:**
- Create: `test/routing/ops-ci-pipeline.json`
- Modify: `test/routing/ops-deploy-release.json` (tuỳ chọn, chỉ thêm prompt nếu xếp hạng 1)

**Interfaces:**
- Consumes: `plugins/ops/skills/ops-ci-pipeline/SKILL.md`, `plugins/ops/skills/ops-deploy-release/SKILL.md`, `plugins/ops/skills/ops-incident-troubleshooting/SKILL.md`, `plugins/ops/skills/ops-observability/SKILL.md` (description chốt ở Global Constraints)
- Produces: `test/routing/ops-ci-pipeline.json`, `test/routing/ops-deploy-release.json`

- [ ] **Step 1:** Tạo `test/routing/ops-ci-pipeline.json` với 5 positive/3 negative như seed ở design (positive: soạn CI pipeline GitHub Actions có gate; review GitHub Actions cache/secret/quyền token/pin action theo SHA; pipeline GitLab CI nhiều stage cho service Java; rà Terraform plan/state/locking/drift/secret state; kiểm IaC Terraform module/biến/quyền apply production; negative: checklist deploy release prod/rollback, điều tra sự cố production 500, tạo release branch/bump/tag Gitflow). Giữ mỗi prompt cụ thể, không sao chép nguyên câu của skill khác.
- [ ] **Step 2:** Chạy `node scripts/routing-score.mjs`; kỳ vọng positive ≥ 90% (dự kiến 231/256 = 90%) và negative ≥ 95% (dự kiến 178/187 = 95%), cả 5 positive của `ops-ci-pipeline` xếp hạng 1, 4 id ops không có miss. Nếu tụt hoặc miss: chỉnh câu chữ description trong ngân sách tổng 18.500/trigger 3–5/not-for giữ nguyên hoặc chỉnh prompt trong fixture, đo lại; không xoá prompt cũ, không hạ ngưỡng.
- [ ] **Step 3:** Tuỳ chọn: thêm 1–2 positive cho container/k8s và backup/restore vào `test/routing/ops-deploy-release.json` nếu chúng xếp hạng 1 ở `ops-deploy-release`; chạy lại `node scripts/routing-score.mjs`, vẫn phải ≥ 90%/95%. Nếu không thêm, giữ file hiện có nguyên vẹn.
- [ ] **Step 4:** Chạy `node test/validate.mjs --only routing-score` (contract 56: mọi id published có fixture ≥3 positive/≥2 negative, điểm ≥ ngưỡng lock) và `node test/validate.mjs --only description-budget`; mong đợi xanh; ghi số đo thật vào báo cáo. Không sửa `test/routing/rank1.lock.json` ở nhánh; nếu điểm tăng, ghi giá trị bàn giao cho session chính.
- [ ] **Step 5:** Commit qua `core:git-workflow`: `test(routing): add ops-ci-pipeline routing fixture`.

### Task 5: Bump manifest sở hữu, build/đo và bàn giao file dùng chung
**Kind:** TOOLING
**Ước lượng:** 20'
**Phủ AC:** AC1.2, AC1.4, AC1.5, AC1.7, AC1.8
**Files:**
- Modify: `plugins/ops/.manifest.json`

**Interfaces:**
- Consumes: `plugins/ops/skills/ops-ci-pipeline/SKILL.md`, `plugins/ops/skills/ops-deploy-release/SKILL.md`, `plugins/ops/skills/ops-incident-troubleshooting/SKILL.md`, `plugins/ops/skills/ops-observability/SKILL.md`, `test/routing/ops-ci-pipeline.json`
- Produces: `plugins/ops/.manifest.json` và bảng bàn giao file dùng chung trong báo cáo task

- [ ] **Step 1:** Sửa `plugins/ops/.manifest.json`: bump `version` từ `2.3.5` lên `2.4.0` (nếu master đã tăng thì lấy minor kế tiếp lớn hơn master); cập nhật `description` nêu đủ 4 skill id (`ops-deploy-release`, `ops-incident-troubleshooting`, `ops-observability`, `ops-ci-pipeline`) và ≤ 500 ký tự; thêm keyword tuỳ chọn (`ci`, `pipeline`, `terraform`) nhưng giữ ≥ 2 keyword. Không đổi `plugins/_published.json` (ops đã publish cả plugin).
- [ ] **Step 2:** Chạy `npm run build`, rồi các kiểm hẹp: `node test/validate.mjs --only source`, `--only conventions`, `--only references`, `--only description-budget`, `--only routing-score`, `--only bytes`; mong đợi xanh (contract 10/40/81/72/56/70). Ghi số đo thật: `node scripts/floor-score.mjs --json` (kỳ vọng total ≈ 45.270 ≤ 46.039), `node scripts/routing-score.mjs` (≥ 90%/95%), `node scripts/skill-size.mjs` (skill mới ≤ 12.000, không file mới vượt trần).
- [ ] **Step 3:** Soát con trỏ output contract và giới hạn file: grep `output-contract` trong `plugins/ops/` (kỳ vọng chỉ `ops-incident-investigator.md` trỏ `core:principles` cho `agent_result`/`Chế độ nhúng`, không có `plan-execution/references/output-contract.md`); kiểm `git diff --name-only` chỉ gồm file sở hữu P3c, không có file dùng chung; ghi kết quả vào báo cáo.
- [ ] **Step 4:** Lập bảng bàn giao file dùng chung cho session chính (KHÔNG sửa trên nhánh): ghi giá trị đo ở Step 2 cho `test/floor/floor.lock.json` (cập nhật `skillListing`/`total` lên số đo mới, tay vì `--lock` chỉ hạ, ≤ 46.039), `plugins/_versions.lock.json` (chạy `node cli/lib/versions.mjs --lock` sau merge/build), `test/routing/rank1.lock.json` (chỉ nâng nếu điểm > ngưỡng hiện tại), `plugins/_cowork.json` (thêm `ops:ops-ci-pipeline`), `docs/architecture.md` (`ops (4)` + `ops-ci-pipeline`), `README.md`/`README_VI.md` (bảng ops + gỡ G6 `ops-ci-pipeline`). Đồng thời ghi quyết định bảo trì defer/park và lý do vào báo cáo/G3 (AC1.8).
- [ ] **Step 5:** Commit qua `core:git-workflow`: `chore(ops): bump plugin version for enriched content`.

## File dùng chung bàn giao session chính sau merge

Không sửa các file này trong worktree P3c; session chính cập nhật sau khi nhánh merge (theo quy ước roadmap: cập nhật từ master, build và lock lại; kiểm lại floor/description/routing).

| File | Việc session chính cần làm | Nguồn giá trị |
|---|---|---|
| `test/floor/floor.lock.json` | Nâng `components.skillListing` và `total` lên số đo mới (tay; script `--lock` chỉ hạ), không vượt 46.039 | `node scripts/floor-score.mjs --json` sau build ở Task 5 |
| `plugins/_versions.lock.json` | Chạy `node cli/lib/versions.mjs --lock` sau merge/build để khớp `plugins/ops` 2.4.0 | build + `versions.mjs --lock` |
| `test/routing/rank1.lock.json` | Chỉ cập nhật bằng `--lock` khi số đo tăng; không hạ dưới 90/95 | `node scripts/routing-score.mjs` |
| `plugins/_cowork.json` | Thêm `"ops:ops-ci-pipeline"` vào `skills` | AC1.7 |
| `docs/architecture.md` | Content inventory `ops (4)` với tên `ops-ci-pipeline` | AC1.7 |
| `README.md`, `README_VI.md` | Bảng plugin `ops` thêm `ops-ci-pipeline`; gỡ dòng gap G6 `ops-ci-pipeline` khỏi Roadmap | AC1.7 |

## Kiểm chứng khi kết thúc nhánh

Chạy sau khi session chính đã cập nhật các file dùng chung ở bảng trên (hoặc ghi rõ phần chờ nếu chưa merge):

```bash
node test/validate.mjs --build
node scripts/routing-score.mjs
node scripts/floor-score.mjs --json
node scripts/skill-size.mjs
node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-30-ops-enrich/ --strict
npm test
```

Mong đợi: `npm test` exit 0; routing positive ≥ 90%, negative ≥ 95%; floor total ≤ 46.039; `ops-ci-pipeline` ≤ 12.000 ký tự và không có ngoại lệ mới trong `test/skill-size.lock.json`; `check-request.mjs --strict` 0 cảnh báo; bảng bàn giao đã được thực hiện trên nhánh gộp.
