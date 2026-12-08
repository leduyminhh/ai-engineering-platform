# Đánh giá plugin `data` và đề xuất nâng cấp

- Ngày: 2026-12-08
- Phạm vi: `plugins/data/` và các chỗ repo tham chiếu tới nó (registry orchestrator, workflow feature, routing, evals, README)
- Trạng thái: chỉ đánh giá. Không sửa `plugins/`, `workflows/`, `core/`; không push, không merge.
- Nhãn: `[Inference]` là suy luận từ file đã đọc; `[Unverified]` là điều chưa kiểm chứng được tại phiên này.

## 1. Kết luận

- Plugin `data` mỏng và lệch tài liệu. Có 5 skill, chỉ 1 được publish (`data-db-migration`). 4 skill còn lại là draft và không có routing test, không có eval, không có dòng nào trong registry orchestrator.
- Hai skill init (`data-oltp-init`, `data-olap-init`) trùng khoảng 80% nội dung. Khuyến nghị: gộp thành một skill `data-init` có bước hỏi nhánh OLTP hay OLAP. Không gộp vào `backend-init`.
- Việc nâng cấp rẻ nhất và có lợi ngay là sửa tài liệu, thêm routing và dòng registry cho các skill draft (P1–P3). Chưa cần workflow mới.
- Chưa khuyến nghị tạo workflow `data-*` mới. Mọi việc hiện tại là một capability, nên theo `CLAUDE.md` thì thuộc về skill. Đường nối đáng làm nhất là sửa điểm dừng "đổi schema" trong `workflow-feature` (P8), và P8 cần trial trước khi áp.

## 2. Hiện trạng

### 2.1 Skill và agent

| Thành phần | Vai trò | order / runsIn / invoke | Publish | Routing test | Eval | Được workflow/orchestrator gọi |
|---|---|---|---|---|---|---|
| `data-db-migration` | adopt + change Flyway/Liquibase (Spring Boot 3, PostgreSQL) | 5 / execute / per-request | Có (`_published.json`) | 4 dương, 3 âm (`test/routing/data-db-migration.json`) | 3 case (`evals/data/`) | Có: `workflows/orchestrator/WORKFLOW.md:51`; `workflows/feature/references/clarify.md:10-11`, `error-matrix.md:37`, `graph.json:25` |
| `data-oltp-init` | scaffold tài liệu cho DB vận hành dùng chung | 1 / plan / once, `disable-model-invocation: true` | Draft | Không | Không | Không |
| `data-oltp-implement` | DDL, migration expand-contract, seed, test toàn vẹn | 2 / execute / per-request | Draft | Không | Không | Không |
| `data-olap-init` | scaffold tài liệu cho pipeline warehouse | 3 / plan / once | Draft | Không | Không | Không |
| `data-olap-implement` | transform, data-quality test, lineage | 4 / execute / per-request | Draft | Không | Không | Không |
| agent `data-migration-writer` | viết file migration mới, không kết nối DB (`write`, sonnet, effort high) | — | theo plugin | — | — | Chỉ skill `data-db-migration` giao (`SKILL.md:133-134`); không workflow nào |

Ghi chú:
- `evals/data/` có 3 case, cả 3 đều dành cho `data-db-migration`.
- Các plugin khác có routing và eval cho init. `backend-init` có `test/routing/backend-init.json`. `frontend-init` có 3 eval (`evals/frontend/init-*`). Các skill `data-*-init` không có gì tương đương.
- `CHANGELOG.md:175-177` ghi rằng cài theo plugin mode sẽ bỏ 4 skill draft (aip chỉ cảnh báo). Chỉ skills mode mới giữ được chúng.

### 2.2 Đồng bộ tài liệu

- `README.md:131` liệt kê 3 skill của `data` (`data-db-migration`, `data-oltp-init`, `data-olap-init`) và bỏ 2 skill implement. `README.md:124` nói chung chung "OLTP/OLAP skills still draft", không nêu tên.
- `plugins/data/.manifest.json:4` mô tả đúng trạng thái publish. Không có lỗi ở đây.
- `README.md:169` ghi agent `data-migration-writer` "used in skill data-db-migration". Đúng với thực tế.

### 2.3 Chỗ trùng

| Trùng | Bằng chứng | Mức |
|---|---|---|
| `data-oltp-init` và `data-olap-init` | Phần "Khung chung" giống nhau (`data-oltp-init/SKILL.md:23-33` ≈ `data-olap-init/SKILL.md:23-33`). Phần "Sau khi tạo" giống nhau (`:47-52` ≈ `:46-51`). Khác biệt chỉ khoảng 10 dòng mỗi skill (`:35-45` và `:35-44`). | Cao |
| `data-oltp-init` và `backend-init` | Cùng khung template. `backend-init/SKILL.md:47` cũng yêu cầu ERD `data-model.md`. | Thấp |
| `data-oltp-implement` và `backend-performance` | `backend-performance/SKILL.md:46-47` đã có N+1, `EXPLAIN ANALYZE`, slow query. | Trung bình (chồng lấn khi làm tuning) |
| `data-oltp-implement` và `data-db-migration` | Ranh giới đã ghi rõ: `data-db-migration/SKILL.md:26-27`, `shared/principles.md:12-14`. | Không cần sửa |

### 2.4 Chỗ thiếu so với nhu cầu

| Nhu cầu | Đang có | Khoảng trống |
|---|---|---|
| Thiết kế schema từ đầu | Bước 1 của `data-oltp-implement` (`SKILL.md:48-55`, `references/schema-and-migration.md:16-30`) | Không có routing dương. Ca "thiết kế schema OLTP từ đầu" nằm trong nhóm âm của `test/routing/data-db-migration.json:10`, nên không skill nào nhận. |
| Index và query tuning | Quy tắc index theo access pattern (`schema-and-migration.md:28`) | Không có reference tuning độc lập (EXPLAIN, đọc plan, chỉ số). |
| Data quality cho OLTP | `integrity-tests.md` (ràng buộc, phép thử âm) | Data quality (`data-quality-tests.md`) chỉ có cho OLAP. OLTP không có kiểm dữ liệu chạy định kỳ. |
| ETL/ELT, ingest | `data-olap-implement/SKILL.md` và `references/transform-build.md` (layer, idempotent, incremental) | Không có hướng dẫn ingest: CDC, watermark, backfill theo partition. `[Inference]` từ việc tìm kiếm nội dung trong `references/`. |
| Backup và restore | `pg_dump` chỉ xuất hiện như bước baseline của `data-db-migration` (`SKILL.md:84-86`) | Không có nội dung backup/restore, RPO/RTO. `[Unverified]` vì chỉ kiểm bằng tìm từ khoá, chưa đọc toàn bộ. |
| Agent domain | `data-migration-writer` | Không có reviewer cho DDL/contract, không có agent cho OLTP/OLAP implement hay data-quality. |
| Nối vào workflow | `workflow-feature` dừng khi đổi schema và gợi ý `data-db-migration` (`feature/WORKFLOW.md:55`, `clarify.md:11`) | Chuỗi "schema → backend-implement → backend-testing → backend-code-review" đang nối thủ công qua khuyến nghị (`data-db-migration/SKILL.md:147-150`). |

## 3. Hai skill init: có cần không?

Trả lời: giữ được chức năng, nhưng không cần hai skill riêng.

Bằng chứng:
1. Phần khung chung không thuộc riêng `data`. `cli/lib/plugins.mjs:213` ship `templates/init/` cho mọi skill `*-init`. Mỗi skill chỉ thêm phần hỏi và điền tài liệu.
2. Phần riêng mỗi skill nhỏ: `data-oltp-init` có hỏi engine, `schema-conventions.md`, `docs/contracts/` (`SKILL.md:35-45`). `data-olap-init` có hỏi nền tảng warehouse, nguồn → đích (`:35-44`).
3. Không có đường vào. Orchestrator có dòng cho `backend-init` và `frontend-init` (`workflows/orchestrator/WORKFLOW.md:58-59`) nhưng không có dòng nào cho data. `disable-model-invocation: true` (`SKILL.md:8` của cả hai) nghĩa là model không tự gọi, người dùng phải gõ `/data:data-oltp-init`. `[Inference]` Lý do chính khiến hai skill này gần như không được dùng là thiếu dòng registry.
4. Không có routing test và không có eval.
5. `data-oltp-implement` đọc `project-knowledge/schema-conventions.md` (`data-oltp-implement/SKILL.md:42-43`), tức là phụ thuộc vào file mà `data-oltp-init` tạo. Nếu bỏ init mà không có chỗ thay thế, implement sẽ thiếu file này.

| Phương án | Mô tả | Ưu | Nhược | Khuyến nghị |
|---|---|---|---|---|
| A. Gộp thành `data-init` | Một skill, bước hỏi "OLTP hay OLAP", nhánh chỉ khác phần hỏi và file riêng | Bớt một skill, giữ file, có một đường vào | Đổi tên slash (`/data:data-init`); cập nhật README, registry, `principles.md` | **Khuyến nghị** |
| B. Gộp vào `backend-init` | Thêm nhánh "DB OLTP" | Ít skill nhất | Sai ranh giới: `shared/principles.md:7-14` tách DB dùng chung khỏi app backend | Không |
| C. Giữ hai | Chỉ sửa README và registry | Ít thay đổi nhất | Trùng khoảng 80%, phải bảo trì hai bản | Chỉ khi hai nhánh sẽ tiến hoá khác nhau |
| D. Bỏ cả hai | Bỏ init, dựa vào `templates/init` | Gọn | Mất `schema-conventions.md` và placeholder `docs/contracts/`; implement phụ thuộc file này | Không |

Rủi ro của A: người đã cài `data-oltp-init` hoặc `data-olap-init` ở skills mode phải cài lại tên mới. Vì hai skill là draft, không ảnh hưởng wizard mặc định. `[Inference]` Tác động thực tế nhỏ vì chưa có workflow nào gọi tới chúng.

## 4. Đề xuất nâng cấp

Xếp theo hiệu quả / chi phí, từ rẻ đến đắt. Cột "Bump" theo quy tắc `CLAUDE.md`: mọi thay đổi nội dung chiếu phải tăng `.manifest.json` và chạy `node cli/lib/versions.mjs --lock`.

| # | Đề xuất | Loại | File cần đổi | Chi phí | Rủi ro | Bump |
|---|---|---|---|---|---|---|
| P1 | Sửa drift README: liệt kê đủ 5 skill, nêu tên skill draft | Tài liệu | `README.md:124,131`, `README_VI.md` nếu có mục tương ứng | Thấp | Thấp | Không đổi nội dung chiếu; kiểm bản tiếng Việt |
| P2 | Thêm dòng registry cho init và implement của data (bảng "chạy trực tiếp bằng skill") | Registry | `workflows/orchestrator/WORKFLOW.md` (bảng sau dòng 45) | Thấp | Thấp. Có thể ảnh hưởng test route (`route.mjs`) `[Unverified]` | `workflows/.manifest.json` nếu nội dung chiếu đổi |
| P3 | Routing test cho `data-oltp-implement`, `data-olap-implement`, và `data-init` sau P4 (dương và âm) | Test | `test/routing/data-*.json`, `test/routing/rank1.lock.json` | Thấp | `rank1.lock` không chứa id `data-*` (grep rỗng), nên chưa rõ có bắt buộc không `[Unverified]`. Chạy `node scripts/routing-score.mjs` trước khi khoá. | Không |
| P4 | Gộp `data-oltp-init` và `data-olap-init` thành `data-init` (phương án A) | Skill | Thêm `plugins/data/skills/data-init/`; xoá hai thư mục cũ; `plugins/data/.manifest.json`; `README.md:131`; registry (P2) | Trung bình | Đổi slash; người đã cài ở skills mode phải cài lại | Bump `data` |
| P5 | Eval cho hai skill implement (tối thiểu: trigger, và cổng "không áp prod") để ngang `data-db-migration` | Eval | `evals/data/<case>/` (không ship) | Trung bình. Chạy eval tốn tiền model, không nằm trong `npm test` | Không ảnh hưởng nội dung chiếu | Không |
| P6 | Thêm reference cho OLTP: tuning index/query (EXPLAIN, đọc plan) và backup/restore (`pg_dump` theo lịch, thử restore, RPO/RTO) | Nội dung | `plugins/data/skills/data-oltp-implement/references/*.md` (mới), `SKILL.md` | Trung bình | Dễ phình. Ranh giới `pg_dump` với `data-db-migration` phải giữ rõ | Bump `data` |
| P7 | Agent `data-schema-reviewer` (read-only): soát DDL, migration và drift với contract, theo `schema-conventions.md` | Agent | `plugins/data/agents/data-schema-reviewer.md` (mới), bảng agent trong `README.md` | Trung bình | Trùng một phần với `backend-reviewer` (drift contract). Chỉ làm khi có chỗ gọi (P8) | Bump `data` |
| P8 | Sửa điểm dừng "đổi schema" trong `workflow-feature`: thay bằng một pha gọi `data-db-migration` (chế độ change), giữ gate ⏸ | Workflow | `workflows/feature/WORKFLOW.md:55`, `references/clarify.md:10-11,40`, `error-matrix.md:37`, `graph.json:25`, `references/task-breakdown.md:32` | Cao (7 chỗ) | Cao. Đổi hành vi gate, cần trial trước | Bump `workflows` và `feature` |
| P9 | Workflow mới `data-pipeline` (contract → model → DQ → lineage) | Workflow | `workflows/data-pipeline/` + registry | Cao | Chưa đủ điều kiện: hiện chỉ có một skill, không phải pipeline nối ≥2 capability | Không khuyến nghị bây giờ |
| P10 | Skill mới cho ingest (CDC, watermark, backfill) và data-quality cho OLTP | Nội dung | Skill mới | Cao | Chỉ làm khi có project thật để kiểm chứng `[Inference]` | Không khuyến nghị bây giờ |

Về câu hỏi "bổ sung vào workflow hay thêm workflow mới": với thực tế hiện tại, bổ sung (P8) có lợi hơn tạo mới. Thay đổi schema luôn kéo theo `backend-implement`, `backend-testing`, `backend-code-review`, và `workflow-feature` đã có chuỗi đó. Tạo `data-pipeline` (P9) chỉ đáng khi có nhiều hơn một skill cùng chạy theo thứ tự.

## 5. Thứ tự đề xuất

1. P1 + P2 + P3: không đổi nội dung chiếu, rủi ro thấp, làm ngay được.
2. P4: gộp init, bump `data`.
3. P5, P6: mở rộng `data-oltp-implement` và eval sau khi P4 xong.
4. P8: sửa `workflow-feature`, chỉ sau trial trên một request thật.
5. P7, P9, P10: để sau, theo nhu cầu có project thật.

## 6. Kiểm chứng và giới hạn

Đã làm:
- Đọc toàn bộ file `plugins/data/` về manifest, principles, agent và 4 SKILL.md (`data-oltp-init`, `data-olap-init`, `data-oltp-implement`, `data-olap-implement`), cùng `data-db-migration/SKILL.md`.
- Đọc 5 reference của implement skill (30–40 dòng đầu mỗi file).
- Đọc `plugins/_published.json`, `test/routing/data-db-migration.json`, `evals/data/` (danh sách case), `workflows/orchestrator/WORKFLOW.md` (registry), `backend-init/SKILL.md`, `README.md` (mục Plugin Catalog và agents).
- Tìm bằng grep: tham chiếu `data-*` trong `workflows/`, `CHANGELOG.md`, `cli/lib/plugins.mjs`, `backend-performance`.

Chưa làm:
- Chưa đọc hết `data-db-migration/references/change/*` và `spring-boot/*`. Các nhận định về chúng chỉ dựa trên tên và tiêu đề.
- Chưa chạy `npm test`, `routing-score.mjs`, hay eval (eval tốn tiền model, theo `CLAUDE.md` là chạy thủ công).
- `[Unverified]` Không kiểm chứng được `README_VI.md` có mục `data` không.

## 7. Câu hỏi để chốt

Đề xuất nào làm thành request? Gợi ý là P1–P3 trước, rồi P4. Các đề xuất P5–P8 nên làm trong request riêng sau khi có kết quả trial.

## 8. Trạng thái thực thi

Người dùng yêu cầu thực hiện P1–P10 tuần tự; sau đó quyết định bỏ P2, P3, P5, P9. Bump `data` 1.9.0 và `workflows` 3.23.0 (commit `28643b04`).

| # | Trạng thái | Commit / lý do |
|---|---|---|
| P1 | Xong | `8ae9d3ea` |
| P2 | Bỏ | Thêm dòng registry làm vượt ngân sách 14999 ký tự của `workflow-orchestrator`; dòng đã hoàn tác trong `b1ccf29c` |
| P3 | Bỏ | Routing chỉ đo skill published; skill draft không đạt rank-1 |
| P4 | Xong | `b1ccf29c` (gộp thành `data-init`) |
| P5 | Bỏ | `evalTargets()` chỉ đo skill published |
| P6 | Xong | `cd69b742` |
| P7 | Xong | `c81a15c0` |
| P8 | Xong, chưa trial | `87b2e769` |
| P9 | Bỏ | Chưa đủ điều kiện (một skill, không phải pipeline ≥2 capability) và cần dòng registry bị chặn |
| P10 | Xong | `0d92ecfa` (skill ingest draft) và `cd69b742` (DQ OLTP) |

Kiểm chứng: `npm test` đỏ ở một assertion có sẵn (AC1.3 của `test/contract/94-permission-modes.contract.mjs`), đã xác nhận đỏ ở `28b3dbd3`.
