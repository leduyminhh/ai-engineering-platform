# Thiết kế: Lộ trình nâng cấp, chuẩn hoá và làm giàu plugin aip
- Ngày: 2026-12-25
- Trạng thái: approved — G1 duyệt 2026-12-25
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

- Theo [brief.md](brief.md): khoảng 25 request gần nhất là hạ tầng; nội dung plugin ít được chăm; khoảng 58 follow-up còn mở.
- CI master đỏ từ khoảng 2026-11-16, nên bump sau đó thiếu bằng chứng ngoài máy local.
- Số đo nền (2026-12-25, master 9734c0a7):

| Chỉ số | Giá trị |
|---|---|
| Routing positive / negative | 199/239 (83%) / 165/172 (95%) |
| Floor tĩnh | 45.393 ký tự (skillListing 20.338, baseline 11.346, claudeMd 4.854, agentListing 4.578) |
| Skill lớn nhất nêu trong brief | quality-gate 18,8k; spec-writing 18,7k; spec-backfill 15,4k |

## Quyết định đã chốt

Người dùng chốt:

- **Cấu trúc: lộ trình + request con.** File này chỉ điều phối, không có bảng part, vì cơ chế part của repo gắn một request với một nhánh (dùng ở đây sẽ gây W19). Mỗi request con có thư mục, design, plan, nhánh `feature/<slug>` và G3 riêng, merge vào master độc lập. Quyết định này thay đầu ra "design tổng có Bảng part" ghi trong brief.
- **Hướng A, theo tầng, nền trước.** P0 → P1 → P2 → P3 → P4. Đánh đổi: qua 2 tầng nội dung và provider mới thấy skill mới; đổi lại mỗi bump sau P0 có CI và mốc đo.
- **Trần floor 48.000 ký tự.** Ưu tiên làm giàu bằng `references/` của skill có sẵn (không tính vào floor). Chỉ thêm skill mới khi nội dung không gắn được vào skill nào. Chạm trần thì dừng và hỏi.
- **11 request con**, thứ tự và route ở `## Lộ trình`; P2 tách thành P2a và P2b ngày 2026-12-28 nên nay là 12.
- **Mốc eval:** dùng mốc có sẵn ở `evals/baseline/` (7 plugin, 174 case, 3 lần chạy, `ranAt` 2026-12-01/02, tổng `costUsd` 99,79 USD, khoảng 0,57 USD mỗi case) làm mốc trước, không chạy lại. P4 đo lại một tập con ≤ 50 USD, khoảng 87 case (87 case × 57 cent = 4.959 cent ≤ 5.000 cent, `calc: 87 * 57 = 4959`), gồm cả lượt chạy lại. Đánh đổi đã chấp nhận: Δ gồm cả thay đổi từ 2026-12-02 tới khi lộ trình bắt đầu. Brief ghi "eval thật bị chặn" là thông tin cũ: mốc trên cho thấy eval thật đã chạy được.
- **Cỡ việc:** dự án. **Phạm vi:** backend (CLI và nội dung). Không đổi schema, không e2e, không tách task.
- **Routing:** positive ≥ 90%, negative không dưới 95% (G1 2026-12-25).
- **CI log:** đọc qua browser pane, người dùng đăng nhập GitHub.
- **Eval ≤ 50 USD** cho cả lộ trình.

Kiểm thử: TDD

Giá trị trên do người dùng chọn ở G1 2026-12-25, là mặc định cho task TOOLING của các request con; mỗi request con vẫn hỏi lại ở G1 của nó.

Hướng bị loại:

| Hướng | Nội dung | Lý do loại |
|---|---|---|
| B. Theo plugin, làm dọc | Mỗi request làm trọn một plugin | Dễ theo dõi, nhưng việc cắt ngang (CI, hook, provider, routing) bị lặp hoặc trôi |
| C. Làm giàu trước, nền song song | Thêm skill ngay | Thấy giá trị sớm nhất, nhưng bump trong lúc CI đỏ và eval sau thiếu mốc trước |

Quyết định của agent:

- Không đăng nhập được GitHub thì tái hiện CI bằng `npm test` trong WSL hoặc Docker Linux.
- Không đăng nhập được `claude` CLI lúc P4: P4 lùi về đo tĩnh. Lộ trình không bị chặn.
- Routing: P1 chịu AC2.2. P1 không đạt 90% thì ghi phần thiếu theo plugin trong design của P1, mỗi request P3 nhận và đóng phần của plugin mình. Không xoá hay sửa fixture có sẵn để lấy điểm; fixture mới được thêm cho skill mới hoặc cặp nhầm, mỗi fixture có cả câu positive và negative. Ngưỡng tính trên toàn bộ fixture tại thời điểm P4.
- Dư địa floor 2.607 ký tự chia cho: P1 600, P3a 250, P3b 250, P3c 900, P3d 450, P3e 0 (P3e phải giảm floor) `calc: 600 + 250 + 250 + 900 + 450 + 0 = 2450`, giữ 157 ký tự dự phòng. Request vượt phần của mình thì dừng và hỏi.
- P4: `compare` thoát 1 thì ghi finding và mở request `workflow-bugfix` riêng cho skill đó; lượt chạy lại khi thoát 2 tính vào 50 USD. Case bị sửa trong lộ trình thì báo riêng, không so với mốc.
- Data: P1 đề xuất mặc định forward-only (khớp `data-db-migration` đã publish và agent `data-migration-writer`), chốt ở G1 của P1.
- F1 CQRS, pilot data, ví dụ OLAP: thiếu câu trả lời của người dùng thì park kèm lý do, không chặn request. P4 chờ mọi request P3 ở trạng thái merged hoặc park.
- F14/F17 để ADR của P0c chốt. Hướng mặc định đề xuất: bỏ điểm dừng trước commit ở 5 skill khi đang trên feature branch, giữ điểm dừng ở protected branch theo `AGENTS.md`.
- P0c chỉ ghi ADR và mốc eval; áp kết luận ADR vào 5 skill làm ở P1.
- BA/SAP ngoài lộ trình, giữ handoff FIS.
- P2 chỉ sửa lỗi đã nêu và lọc nội dung riêng Claude; không bù hook, agent, workflow cho Codex và Cursor.
- Pilot cho data draft và ví dụ OLAP do người dùng cung cấp project; không có thì park kèm lý do, vẫn tính là đạt.
- Skill ops mới ưu tiên: CI pipeline, container/k8s, backup/restore, IaC.

## Thiết kế

Mỗi đoạn dưới đây là đầu vào cho design của request con. Request con xác nhận lại hiện trạng trước khi sửa. Mọi request con chạy `npm test` trước khi xong.

### P0a — CI xanh

- Phạm vi: `.github/workflows/ci.yml`, `test/`, và file nguồn mà test đỏ trỏ tới. Gồm test phụ thuộc thời gian chạy (vd ngưỡng 1 giây của AC3.4 request hook-copy-alias-brace) và test đọc file global của máy.
- Lệnh kiểm: `npm test`, `npm run pack:verify`, lượt chạy CI trên GitHub.
- Xong khi: AC1.1 đạt.
- [giả định] Nguyên nhân đỏ nằm trong repo, không phải hạn mức Actions hay cấu hình repo. Log CI chưa được đọc.

### P0b — hook/gate bảo mật

Phạm vi là `core/hooks/`, `cli/` liên quan (handoff, secret-scrub, evol, aip-evolve) và test tương ứng. Danh sách cần đóng hoặc bỏ có lý do:

1. Glob SECRET `.env*`, `CDPATH`, H6 với mảng phẩy PowerShell (nêu trong brief, gắn với `docs/requests/2026-12-18-aip-gate-layered`).
2. `cp`/`mv` ghi đè `settings*.json` hoặc `aip-gate.json` không hỏi (`docs/requests/2026-11-12-scoped-path-permissions/design.md:175-178`); cùng mục đó còn 3 follow-up về `guard-files`, `Copy-Item`/`Move-Item` và glob khớp `..`.
3. Hook handoff ghi đè bản cũ và không scrub bản nháp (`docs/requests/2026-12-17-token-diet/design.md:257-263`).
4. aip-evolve chưa lọc bí mật trong `evidence` (`docs/requests/2026-12-07-aip-evolution-loop/design.md`, mục Follow-up).
5. Runtime-signal F1 (mẫu và hiệu năng của `secret-scrub.mjs`) và F3 (vị trí file tạm ở mode `confined`) (`docs/requests/2026-12-08-runtime-signal-capture/design.md:250-252`).
6. W28 của aip-gate: đã đóng. W28 là cảnh báo request merged thiếu `evol.jsonl`; `docs/requests/2026-12-18-aip-gate-layered/evol.jsonl` đã có và `check-request.mjs` trả 0 cảnh báo (kiểm 2026-12-25). P0b không làm mục này.

- Route `workflow-security-review`. Nới quyền cần ADR.
- Lệnh kiểm: `npm test`. Xong khi: AC1.2 đạt.
- [giả định] Các lỗ này vẫn còn trong code; code hook chưa được đọc lại.

### P0c — ADR F14/F17 và mốc eval

- F14/F17: 5 skill (`backend-testing`, `backend-migrate-architecture`, `backend-migrate-vault-consul`, `frontend-testing`, `frontend-migrate-architecture`) dừng trước mỗi commit, trái `AGENTS.md` Safety (`docs/requests/2026-12-04-aip-standardize/research/audit-report.md`).
- Tập đo: chọn từ case có sẵn trong mốc 2026-12-02, ưu tiên plugin mà P1 và P3 đổi nhiều nhất, tổng chi phí ước tính theo `costUsd` của mốc ≤ 50 USD kể cả chạy lại. Không chạy eval, không ghi đè `evals/baseline/`.
- Lệnh kiểm: `node scripts/eval-baseline.mjs coverage` (không gọi model).
- Xong khi: AC1.3 và AC1.4 đạt.

### P1 — chuẩn hoá nội dung mọi plugin và routing

Lỗi cỡ S cần đóng:

- Backend: 5 skill và agent `backend-test-writer` đọc `stack-profile.md`, còn `backend-init` sinh `tech-stack`. Mount `dls-hcm` viết cứng ở `plugins/backend/skills/backend-migrate-vault-consul/scripts/seed-vault.sh:16` và references spring-boot. README vault-consul còn nhắc "workflow-kit".
- Frontend: `frontend-testing` trích "Presentational trong `ui`", template ghi `components/`.
- Engineering: `engineering-spec-writing/SKILL.md:31` và `engineering-adr` bảo hỏi từng câu, trái quy ước gom thẻ. README liệt kê 6/15 skill. `engineering-task-breakdown/SKILL.md:34` còn thẻ "Duyệt/Sửa/Dừng" cũ.
- Data: `data-oltp-implement` và principles đòi migration có `down`, còn agent `data-migration-writer` theo forward-only: chốt một luật. `plugins/data/shared/principles.md:32,59` nhắc ADR-0004 cho cơ chế schema, trong khi ADR-0004 của repo là chủ đề khác: sửa tham chiếu. `data-olap-ingest` thiếu `_cowork.json`.
- Chung: nội dung changelog chồng ở `git-workflow`, `git-release`, `engineering-release-notes`: gom về release-notes.

Việc khác:

- Thêm câu "Không dùng khi" và fixture cho các cặp nhầm: `backend-fix`/`frontend-fix`/`engineering-debugging`, `*-testing`/`engineering-tdd`, `*-performance`/`workflow-performance`, `aip-status` với câu kiểu "xem lại finding".
- Data draft: thêm routing fixture và mục Verification.
- Gọt `engineering-quality-gate`, `engineering-spec-writing`, `engineering-spec-backfill` (đưa bash vào script); giảm hoặc bỏ ngoại lệ cỡ nếu được.
- Áp kết luận ADR F14/F17.
- Lệnh kiểm: `npm run build`, `npm test`, `node scripts/routing-score.mjs`, `node scripts/floor-score.mjs`, `node scripts/skill-size.mjs`.
- Xong khi: AC2.1 đạt; AC2.2 đạt hoặc ghi phần còn thiếu cho các request P3.

### P2 — đồng bộ provider

Tách hai request (người dùng chốt 2026-12-28): P2a chỉ đụng `cli/`, `adapters/`, `test/` nên chạy song song với P1; P2b lọc nội dung skill nên chờ P1.

- **P2a:** cài file phẳng Antigravity (AC3.1), rule principles core cho Cursor (AC3.3), `isAnthropicModel` (AC3.4), đánh giá `PROVIDERS`.
- **P2b:** lọc nội dung riêng Claude theo provider (AC3.2).


- Antigravity: build ra file phẳng (vd `docs/workflow/aip-status.md`, `docs/workflow/data-olap-ingest.md`), còn vòng cài ở `cli/lib/install.mjs:748` bỏ qua mục không phải thư mục. Thêm test và sửa. [giả định] Lỗi là thật: đã đọc code và build, chưa chạy thử cài.
- Lọc nội dung riêng Claude (hook, tên model) theo provider; design của P2 liệt kê danh sách chuỗi.
- Cursor: cài riêng core thì có rule principles core.
- `isAnthropicModel` chỉ nhận tiền tố `claude-` (`cli/lib/transcript-usage.mjs:73`): mở rộng.
- Đánh giá đưa Antigravity vào `PROVIDERS` (`cli/lib/paths.mjs:16`). Skill native cho Antigravity là nghiên cứu, được phép park.
- Lệnh kiểm: `npm run build`, `npm test`. Xong khi: AC3.1–AC3.4 đạt.

### P3a — backend

- Python template P5–P8, migration, consumer, scheduler.
- References: authz, truy cập dữ liệu (transaction, locking, phân trang), messaging/outbox/AsyncAPI, resilience/cache.
- F1–F7 của `docs/requests/2026-12-09-backend-template-standardization/design.md`; F1 (CQRS `InvoiceView`, major) cần người dùng chọn hướng trong design của P3a.
- Multi-tenant và upload cũng thiếu; design của P3a chọn làm hay park.
- Lệnh kiểm: `npm test`, `floor-score`, `skill-size`. Xong khi: AC4.1 đạt cho P3a.

### P3b — frontend

- `frontend-init` cài boundary lint từ `eslint-boundaries.*.jsonc` đã có.
- Form/validation; auth, route guard, XSS/CSP; kiểm Figma bằng screenshot, axe và visual regression; server-state nâng cao.
- Storybook cũng thiếu; design của P3b chọn làm hay park.
- Lệnh kiểm: như P3a. Xong khi: AC4.1 đạt cho P3b.

### P3c — ops

- Nội dung mới theo thứ tự: CI/CD pipeline, container hardening và k8s/Helm, backup/restore, IaC/Terraform. Bảo trì (chứng chỉ, patch, capacity, chi phí) làm sau nếu còn dư địa floor.
- Plugin `ops` được publish cả plugin (`plugins/_published.json`), nên skill mới tự được publish và tính vào floor.
- Lệnh kiểm: như P3a. Xong khi: AC4.1 và AC4.3 đạt cho P3c.

### P3d — data

- Publish `data-oltp-implement` và `data-init` sau pilot; hai skill OLAP sau khi có ví dụ.
- Bổ sung `agent_result`, template và agent cho OLAP.
- Tham khảo `docs/requests/2026-12-08-data-plugin-upgrade/assessment.md`.
- Lệnh kiểm: như P3a. Xong khi: AC4.2 đạt.

### P3e — engineering, core, workflows

- Tách output contract khỏi principles (`workflow-output-contract.md` 21k).
- Gọt references của `plan-execution` (21–25k); xem lại `workflow-orchestrator` (13k).
- `workflow-performance` và `workflow-security-review` dùng branch-finish.
- `references` của `workflow-feature` trỏ về `plan-execution`.
- Học từ docs của một project đang chuyển sang aip (so sánh 2026-12-28, người dùng chọn đưa vào P3e). Ưu tiên `references/`, không tăng floor quá phần của P3e:
  1. Phản biện giả định trước khi code: bước "Rà plan trước khi chạy" của `plan-execution` đối chiếu giả định của plan với code thật (`file:dòng`, khớp hoặc lệch), xếp phát hiện thành tự áp / quay về design / hỏi người dùng.
  2. Kiểm chứng ở bước kết thúc nhánh: bảng AC → code → test, kết luận đạt hoặc đạt có điều kiện, mục bắt buộc cho phần không kiểm được (`finish.md`, `design.template.md`).
  3. Lệnh kiểm phải cho thấy đã chạy trên ít nhất một file; lệnh khớp 0 file không tính là xanh (`quality-bar-setup.md`).
  4. Template `bugfix` trong `artifact-templates`: hiện tượng, tái hiện, nguyên nhân gốc, phương án, xác nhận; rồi cách sửa, kiểm chứng, rủi ro.
  5. `git-release` sinh file preview trước khi tag: kiểm tra chặn, version đề xuất, kế hoạch, xác nhận; cân nhắc file cấu hình release (tiền tố tag, mặc định rc).
- Không học: trạng thái request commit trong repo (dễ lệch, aip đọc từ ledger), review không giới hạn vòng, luật nằm ngoài repo.
- Lệnh kiểm: như P3a. Xong khi: AC4.1 đạt cho P3e.

### P4 — đo sau và báo cáo

- Chạy lại tập đo của P0c, `compare` từng plugin; skill mới chỉ báo tỉ lệ đạt tuyệt đối. `backend-fix`/`frontend-fix` từng được gọi 0/3 lần: báo riêng.
- Báo cáo eval, routing, floor, cỡ skill trước/sau và tổng chi phí.
- Lệnh kiểm: `node scripts/eval-baseline.mjs compare --plugin <id>` (0 đạt, 2 cần chạy lại, 1 trượt), `routing-score`, `floor-score`, `skill-size`.
- Xong khi: AC2.2, AC2.3, AC2.5, AC5.1–AC5.3 đạt (hoặc AC5.4).

## Lộ trình

Slug có `<ngày>` là ngày mở request. Cỡ S/M/L là ước lượng [giả định].

| Mã | Request con | Tầng | Route | Phụ thuộc | Phạm vi file chính | Kết quả đo được | Cỡ | Trạng thái |
|---|---|---|---|---|---|---|---|---|
| P0a | không mở thư mục riêng (nhánh `fix/ci-green`) | P0 | `workflow-bugfix` | — | `.github/`, `test/` | 5 job CI xanh | S | merged `7d9f6575` (cùng P0b); CI runner chưa kiểm |
| P0b | `2026-12-25-hook-gate-hardening` | P0 | `workflow-security-review` | P0a | `core/hooks/`, `cli/lib/`, `test/` | mỗi lỗ có commit hoặc lý do bỏ | M | merged `7d9f6575` |
| P0c | `2026-12-27-commit-stop-adr-eval-set` | P0 | `engineering-adr` | P0b | `docs/decisions/`, design của P0c | 1 ADR, danh sách tập đo | S | merged `b3b99cad` |
| P1 | [`2026-12-28-content-standardize-routing`](../2026-12-28-content-standardize-routing/design.md) | P1 | `workflow-feature` | P0c | `core/`, `plugins/*/`, `workflows/`, `test/routing/` | AC2.1, AC2.2 | L | merged `e0d9f1da`; routing 90% / 95% (sát ngưỡng), floor 45.291 |
| P2a | [`2026-12-28-provider-install-fixes`](../2026-12-28-provider-install-fixes/design.md) | P2 | `workflow-feature` | P0c | `cli/`, `adapters/`, `test/` | AC3.1, AC3.3, AC3.4 | S | merged `4eea8a9d` (thêm AC3.5–AC3.8); Antigravity chưa vào `PROVIDERS` |
| P2b | [`2026-12-29-provider-content-filter`](../2026-12-29-provider-content-filter/design.md) | P2 | `workflow-feature` | P1, P2a | `adapters/`, `test/` | AC3.2 | S | merged `cdd0675b`; lọc danh sách hẹp, mở rộng là F2 của request |
| P3a | [`2026-12-30-backend-enrich`](../2026-12-30-backend-enrich/design.md) | P3 | `workflow-feature` | P2b, P3e | `plugins/backend/` | AC4.1, AC4.3 | L | merged `c9904f30`; AC5.3 ghi nhận pytest -m unit exit 5 trên khung rỗng |
| P3b | [`2026-12-30-frontend-enrich`](../2026-12-30-frontend-enrich/design.md) | P3 | `workflow-feature` | P2b, P3e | `plugins/frontend/` | AC4.1, AC4.3 | L | merged `45affc05`; Storybook park |
| P3c | [`2026-12-30-ops-enrich`](../2026-12-30-ops-enrich/design.md) | P3 | `workflow-feature` | P2b, P3e | `plugins/ops/` | AC4.1, AC4.3 | M | merged `2683c6f5`; `ops-ci-pipeline` thêm mới |
| P3d | [`2026-12-30-data-publish`](../2026-12-30-data-publish/design.md) | P3 | `workflow-feature` | P2b, P3e | `plugins/data/`, `plugins/_published.json` | AC4.2 | M | park; chưa có pilot và ví dụ OLAP, lý do từng skill ở design |
| P3e | [`2026-12-29-core-workflows-trim`](../2026-12-29-core-workflows-trim/design.md) | P3 | `workflow-feature` | P2b | `plugins/engineering/`, `core/`, `workflows/` | AC4.1, AC2.5 | M | merged `34f5c395`; floor 45.139, routing 90% / 95% |
| P4 | [`2026-12-30-eval-after-report`](../2026-12-30-eval-after-report/design.md) | P4 | `workflow-feature` | P3a–P3e | `evals/`, `docs/requests/` | AC5.1–AC5.3 | S | merged `bc183f14`; chỉ đo tĩnh (AC5.4), AC5.1 và AC5.3 chưa kiểm được; floor 45.270, routing 90% / 95% |

### Thứ tự và chạy song song

- P0a → P0b → P0c → (P1 ∥ P2a) → P2b → P3e → (P3a ∥ P3b ∥ P3c ∥ P3d) → P4 (người dùng chốt 2026-12-28).
- P1 và P3 cùng sửa skill, nên P3 chờ P1 merge. P2b lọc nội dung trong skill, nên chờ P1; P3 chờ P2b theo thứ tự tầng. P2a không đụng nội dung skill nên chạy song song với P1; nhánh nào merge sau thì cập nhật từ master rồi build và khoá lại.
- [Inference] P3e chạy trước P3a–P3d: P3e tách output contract khỏi principles, mà 23 file ở 5 plugin trỏ tới contract đó (đếm 2026-12-28).
- Mỗi request con chạy ở phiên `sonnet` riêng trong worktree riêng; phiên gốc duyệt và merge từng nhánh một. Phiên con không sửa file này: phiên gốc cập nhật cột Trạng thái.
- P3a–P3d sửa các thư mục `plugins/<id>/` rời nhau, chạy song song được.
- P3e có thể chạm chung với P3a–P3d ở: `core/` (principles, output contract mà skill plugin trỏ tới) và `workflows/` (nhất là performance với skill `*-performance`). Request nào đổi đường dẫn tham chiếu trong `core/` thì merge trước hoặc sau, không song song với request đang sửa file trỏ tới nó.
- File dùng chung của mọi nhánh P3: `.manifest.json` và versions lock, `test/routing/rank1.lock.json`, `test/floor/floor.lock.json`, `test/skill-size.lock.json`, `plugins/_published.json`, `docs/architecture.md`, `package.json`, `README.md`/`README_VI.md`. Nhánh merge sau cập nhật từ master rồi build và lock lại.
- Dư địa floor (2.607 ký tự ở nền, P1 có thể làm đổi) là tài nguyên chung của P3: mỗi request con đo floor sau khi cập nhật từ master.

## Ảnh hưởng spec

Không ảnh hưởng: design tổng chỉ điều phối; mỗi request con tự khai báo Ảnh hưởng spec

Gợi ý năng lực trong `docs/specs/` mà request con có thể chạm [Inference]:

| Request con | Năng lực |
|---|---|
| P0a | hooks-gates, skill-quality (tuỳ test đỏ) |
| P0b | hooks-gates, evolution |
| P0c | skill-quality, baseline |
| P1 | skill-quality, workflows, artifact-templates |
| P2a, P2b | projection, install-lifecycle, cli-wizard |
| P3a | backend-templates |
| P3b, P3c, P3d | chưa có năng lực tương ứng; request con quyết định tạo mới |
| P3e | workflows, baseline, artifact-templates |
| P4 | skill-quality |

## Ngoài phạm vi và anti-goal

Ngoài phạm vi:

- Viết lại kiến trúc CLI.
- Dọn hết khoảng 58 follow-up; chỉ lấy mục gắn với 4 trục. Phần còn lại (vd orchestrator F2–F5, part cross-repo F1–F4, branch-finish F1–F6, workflow-trim F1–F3) vẫn nằm ở design gốc.
- Skill BA/SAP riêng.
- Hook, agent, workflow cho Codex và Cursor.

Anti-goal:

- Thêm runtime dependency.
- Nâng trần floor, trần cỡ skill hoặc hạ ngưỡng routing mà không ghi lý do trong design.
- Làm đỏ contract đang xanh.
- Đổi hành vi hook theo hướng nới quyền khi chưa có ADR.
- In hoặc ghi giá trị bí mật trong log, handoff hay evol.

## Ràng buộc

- Mỗi nhánh đổi nội dung chiếu: bump `.manifest.json` một lần, `npm run build`, `node cli/lib/versions.mjs --lock`.
- Không runtime dependency, không build step mới.
- Commit theo task trên feature branch; không push hoặc merge khi người dùng chưa xác nhận.
- Commit không có `Co-Authored-By` hay dòng ghi công trợ lý (`AGENTS.md` Safety).
- Eval thật tổng không quá 50 USD.

## Kiểm thử

| AC | Cách kiểm |
|---|---|
| AC1.1 | Lượt chạy CI trên GitHub |
| AC1.2 | `npm test` và đối chiếu danh sách P0b với design của P0b |
| AC1.3, AC1.4 | Đọc ADR; đọc danh sách tập đo trong design của P0c; `git diff` không chạm `evals/baseline/` |
| AC2.1 | Đối chiếu danh sách P1 với diff; `npm test` |
| AC2.2 | `node scripts/routing-score.mjs` |
| AC2.3, AC2.4 | `node scripts/floor-score.mjs`, `npm test` (trần trong lock) |
| AC2.5 | `node scripts/skill-size.mjs` |
| AC3.1–AC3.4 | Test mới trong `test/`, chạy bằng `npm test` |
| AC4.1, AC4.2 | Đối chiếu phạm vi với file, design request con, `plugins/_published.json` |
| AC4.3 | `npm test` |
| AC5.1–AC5.4 | `node scripts/eval-baseline.mjs compare`, báo cáo của P4 |
| AC6.1, AC6.2 | Đối chiếu `## Lộ trình` với `docs/requests/` và `git log` |

## Để builder quyết

- Slug và ngày cụ thể của từng request con.
- Danh sách case của tập đo, trong khoảng ngân sách của P0c.
- Gắn nội dung mới vào reference của skill nào; tên skill mới khi buộc phải thêm.
- Thứ tự merge giữa các request P3 chạy song song.
- P4 làm bằng request riêng hay làm ngay trong phiên, miễn có thư mục và báo cáo.

## Rủi ro và câu hỏi mở

- [giả định] Các lỗ bảo mật hook vẫn còn trong code hiện tại; chưa đọc lại code hook.
- [giả định] Nguyên nhân CI đỏ nằm trong repo; log CI chưa đọc.
- [giả định] Lỗi cài file phẳng Antigravity là thật; chưa chạy thử.
- [giả định] Ngưỡng routing ≥ 90% đạt được mà không tăng floor quá 48.000.
- [giả định] Phần còn lại của 4 skill data và các skill ops mới vừa với khoảng 2.600 ký tự floor còn trống khi ưu tiên references.
- [giả định] `claude` CLI vẫn đăng nhập được lúc P4 (mốc 2026-12-02 cho thấy đã từng chạy).
- Rủi ro: Δ eval gồm cả thay đổi từ 2026-12-02 tới khi lộ trình bắt đầu, nên không quy hết cho lộ trình.
- Rủi ro: đổi hook gate và nội dung chiếu sang 4 provider có thể làm đỏ contract, lệch versions lock, tăng floor hoặc vượt ngân sách eval.
- Rủi ro: P0 chạy tuần tự, một request con bị chặn (đăng nhập, quyết định ADR) kéo lùi các tầng sau.
- Chưa xem: `evol.jsonl` của các project khác; toàn văn `references/` của từng skill.
