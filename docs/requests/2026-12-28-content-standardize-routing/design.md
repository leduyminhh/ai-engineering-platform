# Thiết kế: Chuẩn hoá nội dung mọi plugin và routing (P1)
- Ngày: 2026-12-28
- Trạng thái: in-progress — nhánh feature/content-standardize-routing (người dùng duyệt G3 2026-12-28, chờ phiên gốc merge)
- Requirement: [requirement.md](requirement.md)
- Lộ trình: [design.md của lộ trình](../2026-12-25-aip-upgrade-roadmap/design.md), mục `### P1`
- Kiểm thử BE: TDD

## Vấn đề và lý do

- Lỗi nội dung cỡ S (mục A) và sự lệch giữa skill với template, contract, ADR đang nằm rải rác ở 6 plugin.
- Routing đo hôm nay: positive 199/239, negative 165/172. 40 positive trượt, 7 negative trượt. Danh sách trượt có cụm nhầm rõ (mục C).
- Floor và ngân sách `description` gần trần. Đo 2026-12-28:

| Chỉ số | Nền | Trần | Phần còn trống |
|---|---|---|---|
| Floor tĩnh (`scripts/floor-score.mjs`) | 45.393 | 48.000 (lộ trình), 45.993 (dư địa P1) | 600 cho P1 |
| Tổng `description` xuất bản (contract 72) | 18.493 | 18.500 | `calc: 18500 - 18493 = 7` |
| `engineering-quality-gate` (SKILL.md) | 17.130 | 12.000 | cần giảm `calc: 17130 - 12000 = 5130` |
| `engineering-spec-writing` (SKILL.md) | 16.254 | 12.000 | cần giảm `calc: 16254 - 12000 = 4254` |
| `engineering-spec-backfill` (SKILL.md) | 13.784 | 12.000 | cần giảm `calc: 13784 - 12000 = 1784` |
| `backend-migrate-vault-consul` (SKILL.md) | 19.674 | 19.674 | `calc: 19674 - 19674 = 0` (không được tăng) |
| `backend-migrate-architecture` (SKILL.md) | 15.560 | 15.570 | `calc: 15570 - 15560 = 10` |

Ghi chú: contract 72 đếm đầy đủ `description`, gồm phần "Không dùng khi". Scorer routing cắt phần đó khi chấm, nên câu "Không dùng khi" mới làm tăng ngân sách nhưng không đổi điểm routing.

## Quyết định đã chốt

Người dùng chốt (lộ trình, G1 2026-12-25 và đầu vào 2026-12-28):

- Cấu trúc lộ trình với request con. P1 là một request con: thư mục riêng, nhánh `feature/content-standardize-routing`, G3 riêng, merge độc lập.
- Hướng A theo tầng. P1 chạy song song P2a. P2b và P3 chờ P1 merge.
- Cắt nhánh từ master `600540e6` (đã có P0a–P0c).
- Routing: positive ≥ 90%, negative ≥ 95%.
- Trần floor 48.000 của lộ trình. P1 được tăng tối đa 600 (tổng ≤ 45.993).
- ADR-0014 phương án A (Accepted 2026-12-27): áp ở P1, không đổi `AGENTS.md`, không đổi hook.
- Không chạy eval thật, không chạm `evals/baseline/`.
- Cỡ dự án; không đổi schema; không e2e; không chia part.
- Phạm vi ghi "backend" trong đầu vào được hiểu là phạm vi nội dung, không CLI. [giả định] Nội dung P1 theo lộ trình trải core, workflows và các plugin backend, frontend, engineering, data, nên không chỉ có backend.

Người dùng chốt ở G1 (2026-12-28):

- Duyệt design.
- Schema data (mục E): phương án A, theo công cụ.
- Kiểm thử BE: TDD.

## Quyết định của agent

- Mục A4: đồng bộ tên thư mục về `components/` theo template `react-feature-based.template.md:330` (template là nguồn cho project). Không dùng "ui".
- Mục A2: mount mặc định của Vault đổi thành `secret` (mount mặc định của `vault -dev`), không giữ `dls-hcm` viết cứng.
- Mục A3: README vault-consul đổi "workflow-kit" thành `aip`. Không đụng `cli/lib/plugins.mjs:71` (ngoài phạm vi, xem rủi ro).
- Fixture cho skill chưa publish đặt ở `test/routing/draft/<id>.json`, không ở `test/routing/<id>.json` (contract 56 cấm file cấp một của id chưa publish). Scorer chỉ đọc file cấp một nên thư mục draft không vào tỉ lệ.
- Routing theo phương án A (mục C): spike 2026-12-28 cho thấy đạt ngưỡng mà không đụng trần contract 72.
- `plugins/ops` đổi `description` (mục C) nên được bump cùng các plugin khác. Không tạo ADR mới trong request này.
- AC của request dùng ID `AC2.x`, khớp với lộ trình để truy vết.
- Sau builder check (2026-12-28): không sửa `description` của 6 skill đang bị pin (`backend-testing`, `backend-code-review`, `backend-api-contract`, `backend-refactor` pin sha1 ở `test/content/backend-cross-cutting.pin.mjs`; `engineering-api-research`, `backend-llm-integration` pin nguyên văn), không thêm fixture cho `backend-llm-integration` (`test/content/58` khoá số câu).
- AC2.1 quét `core/`, `plugins/`, `workflows/`; "chuỗi cũ" là câu sai ngữ cảnh ở bảng A, không tính câu phủ định ("không hỏi từng câu") hay "phân từng câu". A3 chỉ tính README của vault-consul (`cli/lib/plugins.mjs:71` ngoài phạm vi).
- `check-backfill.mjs`: exit 0 khi cả bốn kiểm đạt, 1 khi có phát hiện, 2 khi lỗi đầu vào; đường dẫn `check-request.mjs`, thư mục tạm và danh sách năng lực truyền qua tham số; test không gọi bash. Đối chiếu với khối bash gốc làm một lần bằng tay rồi ghi vào ledger.

## Thiết kế

### A. Lỗi cỡ S

Cột "Đã kiểm" ghi phần agent đã đọc lại trong phiên này; phần còn lại là đầu vào của session chính và phải xác nhận lại trước khi sửa.

| Mục | Hiện trạng | Đã kiểm 2026-12-28 | Việc | Kết quả |
|---|---|---|---|---|
| A1 | `stack-profile.md` không có skill/template nào sinh ra; `backend-init` sinh `project-knowledge/tech-stack.yml` | Đã kiểm bằng grep: `plugins/backend/agents/backend-test-writer.md:49`, `plugins/backend/skills/backend-code-review/SKILL.md:55`, `backend-migrate-architecture/SKILL.md:22,58`, `backend-migrate-vault-consul/SKILL.md:19,43`, `backend-migrate-vault-consul/README.md:35`, `backend-migrate-vault-consul/references/spring-boot/README.md:3`, `backend-refactor/SKILL.md:57` (ghi cả hai tên), `backend-testing/SKILL.md:43`, `data-db-migration/SKILL.md:24`, `data-db-migration/references/adopt/inventory-checklist.md:16` (ngoài danh sách cũ) | Đổi thành `tech-stack.yml`. Giữ nguyên `CHANGELOG.md` và `docs/requests/` (lịch sử) | `c1afcda2` |
| A2 | Mount `dls-hcm` viết cứng | Đã kiểm: `scripts/seed-vault.sh:16`, `references/spring-boot/README.md:22,65`, `references/spring-boot/application.yml:48`, `references/spring-boot/env.example:22` | Mặc định `secret`; ví dụ `dls-hcm/my-app/prod` đổi thành `secret/my-app/prod` | `97b33a68` |
| A3 | "workflow-kit" trong README vault-consul | Đã kiểm: `README.md:27` | Đổi thành `aip`. `cli/lib/plugins.mjs:71` có chuỗi `workflow-kit` làm tên mặc định, thuộc `cli/` nên không sửa | `97b33a68`; `cli/lib/plugins.mjs:71` để nguyên (ngoài phạm vi) |
| A4 | `frontend-testing` trích "Presentational trong `ui`" | Đã kiểm: `SKILL.md:20–21`; template ghi `components/` ở `react-feature-based.template.md:330` | Đổi SKILL sang `components/` | `97b33a68` |
| A5 | Hỏi từng câu ở `engineering-spec-writing`, `engineering-adr`, `workflows/feature/references/error-matrix.md` | Đã kiểm: `engineering-spec-writing/SKILL.md:31` ("hỏi từng câu"), `engineering-adr/SKILL.md:31` ("hỏi TỪNG câu"), `error-matrix.md:7` ("hỏi lại người dùng từng câu"). Cùng lỗi ở `engineering-spec-writing/SKILL.md:189` (mô tả `elicitation.md`: "từng câu, câu mở") và `engineering-adr/SKILL.md:52` ("Hỏi **TỪNG câu** khi thiếu") | Đổi sang "gom một thẻ" theo `ask-user.md`. Sửa pin `test/content/31-workflow-self-sufficient.pin.mjs:81` | `bf5b6e36` (pin `71aae1c1`) |
| A6 | README và README_VI hàng `engineering` liệt kê 6/15 skill | Đã kiểm: `README.md:132`, `README_VI.md:127` | Liệt kê đủ 15 skill, cả hai file | `1060b8fb` |
| A7 | `engineering-task-breakdown/SKILL.md:34` có "(Duyệt / Sửa / Dừng)" | Đã kiểm: đúng dòng 34. `plan-execution/references/ask-user.md` không có hàng Checkpoint tách task (grep không thấy) | Thêm hàng vào bảng cổng của `ask-user.md`, SKILL trỏ tới hàng đó và không chép lựa chọn | `bf5b6e36`, `b8f835e0` |
| A8 | `data-oltp-implement` đòi `down`; `data-db-migration` và agent `data-migration-writer` theo forward-only | Đã kiểm: `data-oltp-implement/SKILL.md:29,63,80,86`. Các file `references/schema-and-migration.md` mục C, `integrity-tests.md` mục C và `data/shared/principles.md` chưa đọc lại từng dòng | Theo mục E (phương án A) | `79e43fd0`, `8d3821ac` |
| A9 | ADR-0004 bị dùng cho cơ chế schema | Đã kiểm: `plugins/data/shared/principles.md:32,59`, `plugins/backend/shared/principles.md:8`. ADR-0004 của repo là chủ đề workflow | Bỏ số, viết "ADR chốt ở init" (`data-init`, `backend-init` sinh ADR 0001, 0002) | `97b33a68` |
| A10 | `plugins/_cowork.json` thiếu `data:data-olap-ingest` | Đã kiểm: danh sách data có 4 mục, không có `data-olap-ingest` | Thêm dòng. [giả định] Kiểm trong `plugins/_published.json` và build cowork trước khi merge | `97b33a68` |
| A11 | Changelog chồng ở `git-workflow`, `git-release`, `engineering-release-notes` | Đã kiểm: `git-workflow/SKILL.md:105-118`, `git-release/SKILL.md:80-81,94-95`, `engineering-release-notes/SKILL.md` (đoạn mở đầu và mục quan hệ lặp cùng nội dung) | Gom cách viết nội dung về `engineering-release-notes`. `git-workflow` chỉ gom lịch sử và trỏ sang. `git-release` giữ fallback tối thiểu khi không cài release-notes | `1060b8fb` |

Ghi chú về ngân sách: các sửa A1–A4, A9 đều rút ngắn ký tự, nên không tăng trần. Sửa A5, A7 có thể thêm vài ký tự vào `description` nếu chạm vào phần mô tả; phải tính vào mục C.

### B. ADR-0014 (phương án A)

Số dòng đã đối chiếu bằng grep ngày 2026-12-28. Danh sách 15 chỗ trong 5 SKILL.md (theo bảng của ADR):

| Skill | Chỗ |
|---|---|
| `backend-testing` | dòng 30–31 (khối), T5 (dòng 122), dòng 127 |
| `backend-migrate-architecture` | dòng 36–37 (khối), bước lô (148), G6 (191) |
| `backend-migrate-vault-consul` | dòng 24–25 (khối), dòng 158 |
| `frontend-testing` | dòng 30–31 (khối), T6 (118), dòng 125, dòng 129 |
| `frontend-migrate-architecture` | dòng 41–42 (khối), bước lô (107), G6 (136) |

Thêm 2 chỗ ngoài bảng: `frontend-migrate-architecture/references/migration-workflow.md` (dòng 62, 79) và `backend-migrate-vault-consul/README.md` (dòng 33, 76). Tổng 17.

Câu thay (một câu, ngắn hơn câu cũ để không tăng cỡ `SKILL.md`): "Điểm dừng trước commit theo `core:git-workflow` bước 7: dừng ở nhánh protected hoặc khi chưa có plan đã duyệt."

Pin mới: kiểm trong `test/content/` rằng 5 skill không còn "DỪNG" trước commit và đều có chuỗi trỏ về `git-workflow`.

Ràng buộc cỡ: `backend-migrate-vault-consul` đã ở trần. Mọi sửa ở `SKILL.md` của skill này phải có mức ròng ≤ 0. Đích: tổng ký tự giảm, không thêm ví dụ.

### C. Routing: các phương án đạt ngưỡng trong ngân sách

Số đo nền (`node scripts/routing-score.mjs`, 2026-12-28):

- Positive trượt 40 (`calc: 239 - 199 = 40`): cụm nhầm và các câu còn lại.
- Negative trượt 7: `backend-implement`, `backend-migrate-vault-consul`, `engineering-convention-enforce`, `engineering-spec-backfill`, `frontend-e2e-testing`, `frontend-implement`, `frontend-migrate-architecture`.

| Cụm nhầm | Positive trượt | Ghi chú |
|---|---|---|
| `backend-fix` / `frontend-fix` / `engineering-debugging` / `workflow-performance` | 5 | `backend-fix` 3, `frontend-fix` 2 |
| `backend-testing` / `frontend-testing` / `engineering-tdd` | 3 | `frontend-testing` 3 |
| `backend-performance` / `frontend-performance` / `workflow-performance` | 4 | |
| `aip-status` / `*-code-review` ("xem lại finding") | 3 | `frontend-code-review` 2, `backend-code-review` 1 |
| Ngoài cụm | 25 | Rải rác |

Cụm nhầm: 15 trên 40 positive trượt. Phần còn lại: 25.

Ràng buộc đo được (AC2.2 và AC2.6):

- Mẫu số 239 positive và 172 negative. Thêm k positive và m negative thì ngưỡng là `ceil(0.9 × (239 + k))` và `ceil(0.95 × (172 + m))`.
- Tổng `description` ròng tăng ≤ 7 ký tự (contract 72) nếu giữ trần. Floor tăng ≤ 600 ký tự.
- Mọi chỉnh trigger hoặc "Không dùng khi" đều tính vào tổng đó.
- Không xoá, không sửa fixture có sẵn (contract 56 đã có kiểm `findWeakening`).

Phương án:

| Phương án | Nội dung | Đánh đổi | Kết luận |
|---|---|---|---|
| A. Sửa trigger và gọt câu chữ, giữ trần 18.500 | Thêm cách nói tự nhiên vào câu trigger; thêm "Không dùng khi" cho cặp nhầm; cắt phần giải thích dài ở `description` để tổng ròng tăng ≤ 7 ký tự | Không đổi thước đo, không đổi trần. Rủi ro: gọt làm lệch điểm ở skill khác; TF-IDF có thể overfit nếu chép câu fixture | Chọn |
| B. Nâng trần contract 72 | Nâng `MAX_DESCRIPTION_TOTAL`, sửa `test/contract/72-description-budget.contract.mjs` | Dễ đạt ngưỡng hơn nhưng tăng token nạp sẵn và sửa ngoài phạm vi | Loại: spike cho thấy không cần |
| C. Thêm trigger không gọt | Chỉ thêm câu | Spike: +750 ký tự, vượt cả contract 72 và floor | Loại |
| D. Đổi cách chấm (scorer, TF-IDF hoặc fixture) | Sửa thước đo | Trái anti-goal "hạ ngưỡng" và contract 56 | Loại |

Spike 2026-12-28 (chạy trong scratchpad ngoài repo, gọi `measure` của `scripts/routing-score.mjs` với `description` sửa trong bộ nhớ):

| Bộ sửa thử | Positive | Negative | Chênh ký tự description |
|---|---|---|---|
| Nền | 199/239 | 165/172 | 0 |
| Chỉ thêm trigger (28 skill) | 222/239 | 164/172 | +750 |
| Thêm trigger, gọt phần giải thích của 15 skill | 221/239 | 162/172 | -86 |
| Như trên, chỉnh lại 3 description | 219/239 | 164/172 | -61 |

Bộ cuối đạt cả hai ngưỡng (216 positive, 164 negative) và còn `calc: 7 + 61 = 68` ký tự cho câu "Không dùng khi" mới. Negative không có đệm, nên mỗi đợt sửa phải đo lại. Spike chưa gồm câu "Không dùng khi" mới và fixture mới; `npm test` chưa chạy với bộ sửa này.

Chạy lại không sửa 6 skill bị pin: positive 219/239, negative 164/172, chênh -23 ký tự (còn `calc: 7 + 23 = 30` ký tự cho "Không dùng khi"). Số của contract 82 với bộ này: positive 61 (sàn 56), negative 44 (sàn 44, không có đệm), giành hạng 1 của skill khác 4 lần (trần 20).

Nếu khi làm thật không đạt: `design.md` ghi số thiếu theo plugin cho P3 (AC2.2, nhánh "ghi phần thiếu").

Quy tắc viết trigger: câu tự nhiên, không chép nguyên câu của fixture. Thử bằng cách so 8 từ liên tiếp giữa trigger mới và fixture cùng id; có trùng thì viết lại.

Fixture mới: mỗi cặp nhầm có ít nhất một câu positive cho skill đúng và một câu negative cho skill nhầm. Cặp đã đủ fixture không thêm. Fixture của skill mới thuộc mục D (`data-*` draft) đặt ở `test/routing/draft/`.

### D. Gọt skill (ba mục cỡ > 12.000)

| Skill | Hiện tại | Đích | Việc |
|---|---|---|---|
| `engineering-quality-gate` | 17.130 | ≤ 12.000 | Chuyển khối go-live (lệnh, cờ, bảng nguồn) sang `references/go-live.md`; giữ ranh giới an toàn cốt lõi trong SKILL |
| `engineering-spec-writing` | 16.254 | ≤ 12.000 | Chuyển spike giả định, handoff FIS, phần Verification trùng checklist sang `references/` |
| `engineering-spec-backfill` | 13.784 | ≤ 12.000 | Đưa khối bash bước 5 vào `scripts/check-backfill.mjs` (mục F); SKILL cập nhật quy định công cụ |

Đã đo thêm (builder check, [Unverified] với session chính): khối go-live của quality-gate khoảng 4.343 ký tự, chưa đủ 5.130; spike, handoff FIS và Verification của spec-writing cộng khoảng 2.942, chưa đủ 4.254. Phần bù lấy từ "Ranh giới an toàn" (quality-gate), chi tiết bước 6–7 sang `spec-structure.md` (spec-writing) và "Bản đồ tài liệu" của cả hai.

Phải giữ trong `SKILL.md` vì có pin: đoạn spike giả định của spec-writing (`test/content/43:44-46`, `54-codegen-compat:95-99`, được cô đọng); câu "2–3 hướng … không bỏ phần này" (`31:113-114`); `## Verification` là H2 (contract 82); dòng "Tên nguồn hợp lệ: …" của quality-gate (`55:633`). `references/go-live.md` mới cần link markdown ở "Bản đồ tài liệu" và link bên trong bỏ tiền tố `references/` (`55:530,542`). Chỉ dời pin khi không còn cách khác, giữ nguyên nghĩa kiểm.

Ràng buộc theo contract khác:

- Contract 82 (khung 15 skill engineering): thân SKILL giữ khung H2 đúng thứ tự, `## Verification` vẫn là H2 riêng, `## Bản đồ tài liệu` là H2 cuối. Routing của 15 skill engineering phải giữ ngưỡng của contract 82 (positive ≥ 56/63, negative ≥ 44). [Unverified] chưa đo số hiện tại của contract này.
- Contract 81 (references): mỗi file `references/` mới phải được `SKILL.md` nêu đường dẫn. File dài hơn 100 dòng phải có `## Mục lục` khớp H2. [Unverified] điều kiện mở đầu bằng khối `<!-- artifact-template` có áp cho mọi reference hay chỉ file mẫu; đọc contract trước khi tạo.
- Test nội dung đang pin chuỗi trong ba file (ví dụ `test/content/31-workflow-self-sufficient.pin.mjs`) được sửa theo nội dung mới. Không nới nghĩa kiểm.

Kết quả đo chỉ là đích. Không đạt thì ghi số còn lại trong cột Kết quả và lý do.

### E. Data: chính sách schema theo công cụ (A, người dùng chốt G1)

- Công cụ có rollback (Liquibase `rollback`, Alembic `downgrade`): viết và thử up → rollback → up trên DB tạm.
- Công cụ chỉ tiến (Flyway Community): không viết `down`; SQL bù dạng văn bản và cách khôi phục (backup của người vận hành).
- Sửa `data-oltp-implement` (description, `SKILL.md`, `references/schema-and-migration.md` mục C, `references/integrity-tests.md` mục C) và `plugins/data/shared/principles.md` cho khớp. `data-db-migration` và agent `data-migration-writer` đã theo công cụ, không đổi.
- Lựa chọn bị loại: forward-only mọi công cụ (mặc định lộ trình) và `down` bắt buộc.

### F. Công cụ `check-backfill.mjs` (TDD)

Quy trình thực hiện:

1. Khối bash ở bước 5 của `engineering-spec-backfill/SKILL.md` gồm bốn kiểm: trích dẫn `file:line` (gọi `check-citations.mjs`), W14 qua một request tạm, dạng `Nguồn:` của từng R, và phạm vi file trong `git status`. Script gộp bốn kiểm đó, giữ điều kiện đạt và thông báo.
2. Viết test trong `test/content/` (số thứ tự tiếp theo, chọn khi làm) với bộ tài liệu mẫu nhỏ: một spec hợp lệ, một spec thiếu nguồn, một spec trùng ID.
3. Chạy test: đỏ vì chưa có script.
4. Viết `scripts/check-backfill.mjs` bằng Node ESM, không dependency, không build step.
5. Test xanh. Đối chiếu đầu ra với khối bash gốc trên cùng bộ mẫu trước khi xoá khối bash.
6. SKILL trỏ tới script và cập nhật quy định công cụ được dùng.

Tên tệp và đường dẫn test theo quy ước `test/content/` (pin theo nội dung). Không sửa `cli/`.

### G. Thứ tự và bump

1. Sửa `description` theo mục C, đo lại sau mỗi đợt sửa.
2. Sửa mục A (chỉ các sửa không cần chờ chốt), ADR-0014 (mục B), changelog (A11).
3. Test pin mới và sửa pin cũ (31 dòng 81, pin của ADR-0014, pin của `ask-user` hàng mới).
4. `check-backfill.mjs` theo TDD (mục F).
5. Gọt skill (mục D) và kiểm contract 81, 82.
6. Fixture routing (mục C), `test/routing/draft/` (mục C).
7. Bump `.manifest.json`: core, backend, frontend, data, engineering, ops, workflows (mỗi plugin một lần).
8. `npm run build`, `node cli/lib/versions.mjs --lock`, `npm test`, `node scripts/routing-score.mjs --lock` (chỉ nâng), `node scripts/floor-score.mjs`, `node scripts/skill-size.mjs --lock` (chỉ hạ).

Bump và lock chạm file dùng chung với P2a (`.manifest.json` của core, `test/routing/rank1.lock.json`). Khi merge, lấy master mới, build, lock lại (xem rủi ro).

### H. Đề xuất nội dung spec (cho bước gộp, không tự ghi vào `docs/specs/`)

- `skill-quality/R13` (đề xuất): fixture của skill chưa publish ở `test/routing/draft/<id>.json` không tính tỉ lệ, không vào `rank1.lock.json`; test kiểm ≥ 3 positive và ≥ 2 negative; khi publish thì chuyển lên `test/routing/<id>.json`.
- `workflows/R17` (đề xuất đổi): `workflow-feature` Bước 2–3, khi thông tin còn mơ hồ thì hỏi lại bằng một tin nhắn gom (`error-matrix.md` dòng 7 trước đây viết "hỏi từng câu").

## Số đo sau khi làm (2026-12-28)

| Thước đo | Trước | Sau | Ngưỡng |
|---|---|---|---|
| Routing positive | 199/239 (83%) | 226/251 (90%) | ≥ 90% (226/251) |
| Routing negative | 165/172 (95%) | 175/184 (95%) | ≥ 95% (175/184) |
| Floor tĩnh (`total`) | 45.393 | 45.291 | ≤ 45.993 |
| Tổng `description` (contract 72) | 18.493 | 18.391 | ≤ 18.500 |
| `engineering-quality-gate` (bản build) | 17.130 | 11.286 | ≤ 12.000 |
| `engineering-spec-writing` (bản build) | 16.254 | 10.979 | ≤ 12.000 |
| `engineering-spec-backfill` (bản build) | 13.784 | 10.887 | ≤ 12.000 |

Cả hai ngưỡng routing đạt đúng mức tối thiểu, không có đệm: fixture mới hoặc skill mới nào trượt cũng làm tỷ lệ xuống dưới.
Trên tập fixture cũ (239 và 172), bộ description đo 217 positive trước khi chỉnh thêm 4 trigger ở Task 10 và 216 ở commit `a870dc14`.
[Unverified] TF-IDF không đo được việc model chọn skill thật; eval ở P4 mới kiểm được.

Giới hạn của số positive (review cuối đo tại commit `a870dc14`, phiên viết không chạy lại):

- 23/45 trigger mới (từ 3 từ trở lên) có mọi từ nằm trong một fixture cùng id. Bỏ 23 trigger đó thì positive còn 211/251 (84%), trên fixture cũ là 203/239.
- Fixture cũ một mình đạt 216/239, nên ngưỡng AC2.2 không dựa vào fixture mới.
- Phép so "8 từ liên tiếp" gần như không bắt được gì vì 38/45 trigger mới ngắn hơn 8 từ.
- Đề xuất cho P3 hoặc P4: thêm tập câu giữ riêng do người khác viết và không xem khi sửa trigger; thay phép so 8 từ bằng tỉ lệ từ trùng.

Phần còn để lại cho request sau:

- `data-db-migration` còn ghi "migration bù" ở `SKILL.md` và `references/change/verify-cycle.md`, chưa nêu khôi phục dữ liệu (skill đã xuất bản, design giữ nguyên).
- `check-backfill.mjs` chưa có test cho link vòng và `--tmp` nằm trong `docs/`.
- `cli/lib/plugins.mjs:71` còn tên mặc định `workflow-kit`.

## Ảnh hưởng spec

- skill-quality: thêm R13
- workflows: đổi R17

`artifact-templates` không khai báo: P1 không đổi template, validator hay quy ước `docs/requests/`. Nội dung đề xuất cho bước gộp nằm ở mục "Đề xuất nội dung spec" trong Thiết kế.

## Ngoài phạm vi và anti-goal

Ngoài phạm vi:

- Mục P2 (provider), P3 (làm giàu skill, skill mới, `data-*` publish), P4 (eval).
- `cli/`, `adapters/`, `test/` ngoài `test/routing/`, `test/content/` và khoá nội dung. Gồm `test/contract/` (kể cả contract 72).
- `evals/baseline/`, eval thật, `docs/requests/2026-12-25-aip-upgrade-roadmap/`.
- Skill ops mới, ADR mới (không có quyết định lớn mới trong P1; ADR-0014 đã Accepted).
- Sửa `CHANGELOG.md` và thư mục lịch sử `docs/requests/`.

Anti-goal:

- Nâng trần floor, trần cỡ skill hoặc trần description mà không có quyết định người dùng và ghi lý do.
- Hạ ngưỡng routing hoặc đổi thước đo để đạt ngưỡng.
- Xoá hoặc sửa fixture có sẵn.
- Làm đỏ contract đang xanh.

## Ràng buộc

- Không runtime dependency, không build step mới.
- Floor: tổng ≤ 45.993 (dư địa P1). Vượt thì dừng và hỏi (AC2.4).
- Description: tổng ≤ 18.500, mỗi mô tả ≤ 1.024 (contract 72).
- Skill-size: không ngoại lệ nào tăng; ba mục D giảm ra khỏi lock.
- Nhánh đổi nội dung chiếu: bump một lần mỗi plugin, build, lock.
- Eval thật: không chạy trong P1 (chi phí 0).

## Kiểm thử

Kiểm thử BE: TDD

| AC | Cách kiểm | Tầng |
|---|---|---|
| AC2.1 | Đối chiếu bảng A với diff; `grep` chuỗi cũ | Nội dung (grep, pin) |
| AC2.2 | `node scripts/routing-score.mjs` | Đo tất định |
| AC2.3, AC2.4 | `node scripts/floor-score.mjs --json`; `npm test` (contract 59) | Đo tất định |
| AC2.5 | `node scripts/skill-size.mjs`; contract 71 | Đo tất định |
| AC2.6 | `npm test` (contract 72); `descriptionBudget` | Đo tất định |
| AC2.7 | Pin mới trong `test/content/` | Nội dung |
| AC2.8 | Test hình dạng `test/routing/draft/` | Nội dung |
| AC2.9 | Test mới trong `test/content/` trước (TDD), script sau | Công cụ (TDD) |
| AC2.10 | `npm run build`; `node cli/lib/versions.mjs --lock`; `npm test` | Tích hợp |

Contract và pin liên quan cần giữ xanh: 56 (routing), 57 (tên dự án), 59 (floor), 71 (skill-size), 72 (description), 81 (references), 82 (khung engineering), `test/content/31`, `64`, và pin ADR-0014 mới.

## Để builder quyết

- Số thứ tự file test trong `test/content/` và tên script `check-backfill.mjs` theo quy ước đang có.
- Cách gọt cụ thể của từng skill (mục D), miễn đạt đích hoặc ghi số còn lại.
- Thứ tự sửa các mục A không chờ chốt.

## Rủi ro và câu hỏi mở

Rủi ro:

- Ngân sách description gần trần: 18.493 trên 18.500. Mọi trigger mới phải đi kèm gọt tương đương; khi thiếu, contract 72 đỏ ngay ở `npm test`.
- Gọt phần giải thích trong `description` có thể làm model chọn skill khác đi ở chỗ TF-IDF không đo được; chỉ eval ở P4 kiểm được.
- Negative: nền 165/172, spike 164/172, ngưỡng 164, không có đệm. Fixture negative mới làm ngưỡng dịch theo mẫu số (mục C).
- `backend-migrate-vault-consul` đang ở trần (19.674): sửa không được tăng ròng.
- `backend-migrate-architecture` đệm 10 ký tự: sửa phải ngắn hơn câu cũ.
- Overfit TF-IDF khi trigger chép câu fixture. Có quy tắc kiểm 8 từ liên tiếp nhưng chưa có công cụ tự động.
- P2a chạy song song: cùng sửa `.manifest.json` core, `test/routing/rank1.lock.json`, `test/content/`. Cách xử lý: merge sau khi P2a merge hoặc rebase, build và lock lại một lần.
- ADR-0014 không có eval nào kiểm riêng việc dừng trước commit (ADR đã ghi). Pin mới chỉ kiểm chữ, không kiểm hành vi.
- Contract 82 (ngưỡng routing của 15 skill engineering) chưa đo; thay đổi description của `engineering-*` có thể làm đỏ. [Unverified]
- `cli/lib/plugins.mjs:71` còn `workflow-kit` làm tên mặc định. Ngoài phạm vi, không sửa. [giả định] Không ảnh hưởng nội dung đã chiếu.
- Chưa đọc lại từng dòng: các chỗ A8 ở `references/` và `data/shared/principles.md`; đọc khi sửa.
- Số đo routing và floor ở đây là số của agent này đo 2026-12-28; không tái dùng số của session chính nếu khác.

## Ruling khi làm

- Task 3 thêm `decision-facilitation.md` vào Files vì cùng câu sai, cần cho AC2.1.
- Task 10: sau khi thêm fixture, positive còn 223/251 nên chỉnh thêm 4 trigger (Core Web Vitals, file tsx, kiểm thử component, vitest). Trả 4 cụm này về chữ cũ thì còn 224/251 (89%), số do review cuối đo. Chạy lại số hiện tại: `node scripts/routing-score.mjs`.
- Task 10 gọt thêm ba cụm trong thân `frontend-code-review` để giữ trần skill-size, dù plan ghi chỉ sửa `description`.

## Minor đã phân loại (2026-12-28)

- Trigger "ADR" đứng một mình ở `frontend-init`, "xem tiến độ" bị bỏ ở `aip-status`, lỗi câu ở `codebase-onboarding`, comment mốc routing cũ — task 10 — sửa ngay (đã sửa e9a6b83f)
- Data principles ghi "trước khi áp dụng" còn skill ghi "trước khi coi là xong" — task 6 — sửa ngay (đã sửa e9a6b83f)
- `classification-heuristic.md` còn "có duyệt diff", trái ADR-0014 — task 5 — sửa ngay
- Comment của `seed-vault.sh` ghi env đọc từ `.env` dù script không nạp — task 2 — sửa ngay
- README và README_VI liệt kê 3/4 skill data draft — task 4 — sửa ngay
- Pin 31 vẫn xanh nếu file được kiểm bị đổi tên — task 3 — bỏ: chỉ đòi thêm độ phủ
- Hàng thẻ tách task trong `ask-user.md` chưa nói file cho pane ở CP1, câu hỏi mở và thẻ gộp sau G2 — task 3 — gộp follow-up F1 (thẻ tách task)
- `data-db-migration` còn "migration bù", chưa nêu khôi phục dữ liệu; `backend/shared/principles.md` còn "up/down reversible" — task 6 — gộp follow-up F2 (chính sách down cho skill đã xuất bản và backend)
- `check-backfill.mjs` bỏ sót rename từ `docs/specs` ra ngoài (khối grep cũ cũng vậy), đọc link `../` ra ngoài root, chưa có test link vòng và `--tmp` trong `docs/` — task 7 — gộp follow-up F3 (siết check-backfill)
- `seed-vault.sh` mặc định mount `secret` nhưng không in đích trước khi ghi — task 2 — gộp follow-up F4 (seed-vault xác nhận đích)
- `KEEP_STOP` ở `test/contract/30-templates.contract.mjs` đã thừa; `cli/lib/plugins.mjs` còn "workflow-kit" — task 5 — gộp follow-up F5 (dọn test và cli, ngoài phạm vi P1)
- `data-oltp-implement/SKILL.md` ghi "SQL bù" mà không nói vị trí; tên gọi report, plan, runbook chưa thống nhất giữa các skill data — task 6 — gộp follow-up F2 (chính sách down cho skill đã xuất bản và backend)

Ledger chỉ ghi số đếm cho minor của review từng task, nên danh sách trên gồm những mục đã ghi được nội dung.
