# Brief: Lộ trình nâng cấp, chuẩn hoá và làm giàu plugin aip
- Ngày: 2026-12-25
- Trạng thái: approved

## Vấn đề và loại việc
Lộ trình gồm nhiều việc độc lập trên repo aip: CLI, hook, nội dung `core/`, `plugins/` (backend, frontend, engineering, ops, data), `workflows/` và adapter của 4 provider. Đầu ra của brief này là **một design tổng có `## Bảng part`**. Mỗi part sau đó thành một request riêng, có design, plan và nhánh riêng, và chạy lần lượt theo thứ tự tầng. Lộ trình phủ đủ 4 trục người dùng chọn: ổn định nền, làm giàu plugin (mọi plugin, kể cả plugin cũ, agent tự đánh giá), chuẩn hoá đa provider và đo chất lượng thật.

Điểm đặc biệt: nội dung chiếu sang 4 provider, nên mỗi part đổi nội dung phải bump `.manifest.json` một lần mỗi nhánh, build lại và khoá `versions` lock. Floor tĩnh, trần cỡ skill và ngưỡng routing đều có lock trong `npm test`.

## Vì sao bây giờ và thành công trông thế nào
Vì sao bây giờ: khoảng 25 request gần nhất đều là hạ tầng (gate, part, effort, permissions). Nội dung plugin ít được chăm từ đó, trong khi khoảng 58 follow-up còn mở trong `design.md` của các request và trong memory. CI master đỏ từ khoảng 2026-11-16, nên mọi bump sau đó chỉ có kết quả local làm bằng chứng.

Thành công khi đủ các điều kiện sau. Ngưỡng nào có ghi [giả định] thì chờ người dùng chốt ở thẻ duyệt.
- CI master xanh cả 4 job test (ubuntu/windows × Node 20/24) và `claude-plugin-validate`.
- Mọi lỗi cỡ S đã liệt kê ở mục Hiện trạng đều đóng, mỗi lỗi có commit hoặc lý do bỏ ghi trong design của part.
- Routing positive ≥ 90% [giả định] (nay 199/239 = 83%), negative không dưới 95% (nay 165/172), cập nhật `test/routing/rank1.lock.json`.
- Floor tĩnh chỉ tăng do skill mới và không vượt 48.000 ký tự (nay 45.393). P3 ưu tiên làm giàu bằng references của skill có sẵn, vì references không tính vào floor. Chỉ thêm skill mới khi không gắn được vào skill nào. Chạm 48.000 thì dừng và hỏi người dùng (người dùng chốt ở builder check). Không skill nào vượt trần 12.000 mà chưa có ngoại lệ trong lock. Ngoại lệ hiện có của quality-gate và spec-writing giảm hoặc bỏ được.
- 4 skill data draft đều được publish, hoặc park kèm lý do ghi trong design.
- Antigravity cài đủ mọi skill đã build, kể cả skill không có asset, và có test chứng minh.
- Eval thật đo trước và sau trên các skill đổi nhiều nhất, tổng chi phí model ≤ 50 USD, kèm báo cáo Δ.

Người duyệt: chủ repo duyệt design, plan và diff của từng part.

## Goal, non-goal, anti-goal
- **Goal:** chia lộ trình thành part theo tầng P0 → P4 (xem Hướng đã cân nhắc). Mỗi part có phạm vi file rời nhau, kết quả đo được và route riêng.
- **Non-goal:**
  - Viết lại kiến trúc CLI.
  - Dọn hết 58 follow-up. Chỉ lấy mục gắn với 4 trục, phần còn lại vẫn nằm ở design gốc.
  - Skill BA/SAP riêng, vẫn giữ handoff FIS (quyết định của agent).
  - Push hoặc merge khi người dùng chưa xác nhận.
- **Anti-goal:**
  - Thêm runtime dependency.
  - Nâng trần floor, trần cỡ skill hoặc hạ ngưỡng routing mà không có lý do ghi trong design.
  - Làm đỏ contract đang xanh.
  - Đổi hành vi hook theo hướng nới quyền khi chưa có ADR.
  - In hoặc ghi giá trị bí mật trong log, handoff hay evol.

## Hiện trạng và tham khảo đã thấy
Đã xem (chỉ đọc, 2026-12-25, master 9734c0a7 trùng origin, một worktree):
- **Số đo:** `scripts/routing-score.mjs` cho positive 83%, negative 95%. Lỗi tập trung ở các cặp `backend-fix`/`frontend-fix`/`engineering-debugging`, `*-testing`/`engineering-tdd`, `*-performance`/`workflow-performance`, và `aip-status` bị chọn cho câu kiểu "xem lại finding". `scripts/floor-score.mjs` cho tổng 45.393, trong đó skillListing 20.338 và baseline 11.346.
- **Kiểm kê:** core 9, backend 11, frontend 12, engineering 15, ops 3, data 5 (4 draft) skill. 13 ADR. Ảnh chụp ở `docs/architecture.md` mục Content inventory.
- **Lỗi nội dung cỡ S:**
  - Backend: 5 skill và agent `backend-test-writer` đọc `stack-profile.md`, trong khi `backend-init` sinh `tech-stack`. Mount `dls-hcm` cứng ở `plugins/backend/skills/backend-migrate-vault-consul/scripts/seed-vault.sh:16` và references spring-boot. README vault-consul còn nhắc "workflow-kit".
  - Frontend: `frontend-testing` trích "`ui`", trong khi template ghi `components/`.
  - Engineering: `engineering-spec-writing/SKILL.md:31` và `engineering-adr` hỏi từng câu, trái quy ước gom thẻ. README chỉ liệt kê 6/15 skill engineering. `engineering-task-breakdown/SKILL.md:34` còn thẻ "Duyệt/Sửa/Dừng" cũ.
  - Data: `data-oltp-implement` và principles đòi migration có `down`, còn agent `data-migration-writer` theo forward-only. Template nhắc ADR-0004 nhưng không có file. `olap-ingest` vắng `_cowork.json`.
  - Chung: changelog chồng ở 3 skill (git-workflow, git-release, engineering-release-notes).
- **Bảo mật hook/gate** (theo design gốc, chưa kiểm lại code):
  - Glob SECRET `.env*`, `CDPATH`, H6 với mảng phẩy PowerShell (`2026-12-21-aip-gate-layered`).
  - `cp`/`mv` ghi đè `settings*.json` không hỏi (`2026-11-12-scoped-path-permissions/design.md:175-178`).
  - Hook handoff ghi đè bản cũ và không scrub bản nháp (`2026-12-17-token-diet/design.md:257-263`).
  - aip-evolve chưa lọc bí mật trong `evidence` (`2026-12-07-aip-evolution-loop/design.md:152-155`).
  - Runtime-signal F1/F3.
- **Chính sách:** F14/F17 (`2026-12-05` aip-standardize): 5 skill (backend-testing, migrate-architecture, migrate-vault-consul, frontend-testing, frontend-migrate-architecture) dừng trước mỗi commit, trái `AGENTS.md` Safety.
- **Khoảng trống** (grep không thấy):
  - Backend: authz, messaging/outbox/AsyncAPI, mẫu truy cập DB (transaction, locking, phân trang), resilience/cache. Template Python thiếu P5–P8, migration, consumer, scheduler.
  - Frontend: form/validation, auth/route guard/XSS/CSP, axe và visual regression, server-state nâng cao. `frontend-init` không cài boundary lint dù đã có `eslint-boundaries.*.jsonc`.
  - Ops: CI/CD pipeline, IaC/Terraform, k8s/Helm, hardening container, backup/restore, bảo trì (chứng chỉ, patch, capacity, chi phí).
  - Data draft: thiếu routing fixture, mục Verification, `agent_result`, template và agent OLAP.
- **Quá cỡ hoặc nặng:**
  - Engineering: `engineering-quality-gate` 18,8k, `engineering-spec-writing` 18,7k, `engineering-spec-backfill` 15,4k (nhiều bash inline).
  - Core: `core/principles/workflow-output-contract.md` 21k, references của plan-execution 21–25k.
  - Workflows: performance và security-review không dùng branch-finish.
- **Provider:** Claude đầy đủ. Codex không có hook. Cursor không có agent, workflow, hook, và khi cài riêng core thì thiếu principles. Antigravity không có skill native, ngoài `PROVIDERS` mặc định. `cli/lib/install.mjs` (nhánh agents) có thể bỏ qua skill dạng file phẳng (chưa chạy thử). Nội dung riêng của Claude (hook, tên model) vẫn chiếu sang provider khác. `isAnthropicModel` chỉ nhận tiền tố `claude-`.
- **Eval:** eval thật bị chặn vì `claude` CLI chưa đăng nhập, khoảng 0,5 USD mỗi case (`2026-10-21-aip-trends-master-spec/design.md:95`). `backend-fix`/`frontend-fix` 0/3 lần được gọi (`2026-10-23-eval-coverage-and-upgrade/design.md:112`).
- **Tham khảo:**
  - `docs/requests/2026-12-08-data-plugin-upgrade/assessment.md`: đánh giá data trước đó, khuyến nghị gộp init và sửa tài liệu, routing trước.
  - `docs/requests/2026-12-24-template-structure-compare/report.md:128-129`: Python P5/P6.
  - `docs/requests/2026-12-09-backend-template-standardization/design.md`: F1–F7, trong đó F1 CQRS `InvoiceView` là major, chờ chọn hướng.
  - Ghi chú phiên `aip-upgrade-roadmap-findings.md` ở thư mục notes chung, ngoài repo.

Chưa xem:
- Log CI. Người dùng sẽ đăng nhập GitHub ở browser pane khi tới P0.
- `evol.jsonl` của các project.
- Toàn văn `references/` của từng skill (chỉ xét qua tên và cỡ).
- Code hook để xác nhận các lỗ bảo mật còn hay đã sửa.

## Hướng đã cân nhắc
- **A. Theo tầng, nền trước (đã chọn, người dùng chốt).** Các part chạy lần lượt:
  - **P0 – Nền**, chia 3 request vì route khác nhau:
    - **P0a CI:** đọc log CI qua browser pane rồi sửa cho xanh, sửa luôn test timing và test đọc file global (`workflow-bugfix`).
    - **P0b hook/gate:** đóng các lỗ bảo mật đã liệt kê và W28 (`workflow-security-review`).
    - **P0c:** chốt F14/F17 bằng ADR (`engineering-adr`) và ghi mốc eval trước (`eval-baseline record`).
  - **P1 – Chuẩn hoá nội dung mọi plugin:**
    - Sửa mọi lỗi S, thống nhất cách hỏi gom thẻ, README đủ skill, gom changelog về release-notes.
    - Data: chốt luật reversible/forward-only, thêm fixture và Verification cho draft.
    - Routing: thêm câu "Không dùng khi" và fixture cho các cặp nhầm.
    - Gọt quality-gate, spec-writing và spec-backfill (đưa bash vào script).
  - **P2 – Đồng bộ provider:** sửa và test việc cài skill file phẳng cho Antigravity. Lọc nội dung riêng Claude theo provider. Thêm rule principles core cho Cursor. Sửa `isAnthropicModel`. Đánh giá đưa Antigravity vào `PROVIDERS` (native plugin là nghiên cứu, có thể park).
  - **P3 – Làm giàu**, chia nhỏ theo plugin, mỗi plugin một request:
    - **P3a backend:** Python P5–P8 và migration, reference authz, truy cập dữ liệu, messaging, resilience. F1 CQRS cần người dùng chọn hướng. F2–F7.
    - **P3b frontend:** `frontend-init` cài boundary lint, form/validation, kiểm Figma bằng screenshot và axe, auth/route guard, server-state.
    - **P3c ops:** skill mới cho CI pipeline, container/k8s, backup/restore, IaC; bảo trì làm sau nếu còn ngân sách floor.
    - **P3d data:** publish `data-oltp-implement` và `data-init` sau pilot, OLAP sau khi có ví dụ.
    - **P3e engineering/core/workflows:** tách output contract khỏi principles, gọt references plan-execution, cho performance và security-review dùng branch-finish, `feature/references` trỏ về plan-execution.
  - **P4 – Đo thật:** chạy eval sau trên các skill đã đổi, so với mốc P0. Báo cáo Δ, routing và floor. Tổng eval ≤ 50 USD.
  - Đánh đổi: qua 2 part mới thấy skill mới. Đổi lại, mỗi bump sau P0 có CI và mốc đo đáng tin.
- **B. Theo plugin, làm dọc (bị loại).** Mỗi part làm trọn một plugin. Dễ theo dõi, nhưng việc cắt ngang (CI, hook, provider, routing) bị lặp ở nhiều part hoặc trôi.
- **C. Làm giàu trước, nền chạy song song (bị loại).** Người dùng thấy giá trị sớm nhất, nhưng phải bump trong lúc CI đỏ và eval sau thiếu mốc trước.

## Quyết định của agent
- Slug `aip-upgrade-roadmap`, thư mục `docs/requests/2026-12-25-aip-upgrade-roadmap/`.
- Ngưỡng routing positive ≥ 90%, chờ chốt ở thẻ duyệt. Trần floor 48.000 đã được người dùng chốt ở builder check.
- Ghi mốc eval trước ở cuối P0, eval sau ở P4. Ngân sách 50 USD chia khoảng 20 USD cho mốc trước và 30 USD cho đo sau và chạy lại [giả định].
- P3 tách thành 5 request con (a–e) theo plugin, vì đây là phần lớn nhất và file rời nhau.
- Danh sách skill ops mới theo đề xuất đánh giá. Ưu tiên CI pipeline, rồi container/k8s, rồi backup/restore, rồi IaC.
- BA/SAP nằm ngoài lộ trình, giữ handoff FIS.
- `phạm-vi: code-be` cho khối Định tuyến, vì repo là CLI Node cộng nội dung; tập đóng không có giá trị riêng cho repo công cụ.
- Mỗi part chọn route riêng khi mở request: P0a đi `workflow-bugfix`, P0b đi `workflow-security-review`, P0c đi `engineering-adr`, còn lại đi `workflow-feature`.
- Brainstorm dừng ở brief đã duyệt. Bước kế là viết design tổng có `## Bảng part`. Plan và code của từng part chỉ bắt đầu sau khi design tổng được duyệt, mỗi part qua cổng design, plan và diff riêng.
- Các part chạy tuần tự theo tầng. Ràng buộc "file rời nhau" chỉ áp cho các part chạy song song, chủ yếu là các request con của P3.
- F14/F17 chưa chốt hướng ở brief này. ADR của P0c sẽ chốt và người dùng duyệt. Hướng mặc định đề xuất: bỏ điểm dừng trước commit ở 5 skill khi đang trên feature branch, giữ điểm dừng trên protected branch theo `AGENTS.md`.
- Khi không đăng nhập được:
  - GitHub: P0a tái hiện bằng `npm test` trong WSL hoặc Docker Linux.
  - `claude` CLI: P0c ghi "chưa có mốc eval", P4 lùi về đo tĩnh (routing, floor, cỡ skill). Lộ trình không bị chặn.
- Eval: tập đo là các case có sẵn trong `evals/` của những skill mà Bảng part dự kiến đổi (biết được ngay lúc viết design tổng, trước khi ghi mốc). Đạt nghĩa là `eval-baseline compare` thoát 0, tức không tụt. Skill mới không có mốc, chỉ báo tỉ lệ đạt tuyệt đối.
- Pilot cho data draft và ví dụ OLAP do người dùng cung cấp project. Không có thì park kèm lý do, vẫn tính là đạt.
- P2 chỉ sửa các lỗi đã nêu và lọc nội dung riêng Claude. Không bù hook, agent hay workflow cho Codex và Cursor; việc đó là non-goal của lộ trình này.

## Phần đoán
- [giả định] Các lỗ bảo mật hook trong design gốc vẫn còn trong code hiện tại; chưa đọc lại code hook.
- [giả định] Nguyên nhân CI đỏ nằm trong repo (test phụ thuộc môi trường), không phải hạn mức Actions hay secret của repo.
- [giả định] Lỗi cài file phẳng Antigravity là thật; chưa chạy thử.
- [giả định] Ngưỡng routing ≥ 90% đạt được mà không tăng floor quá 48.000.
- [giả định] Phần còn lại của 4 skill data và các skill ops mới vừa với khoảng 2.600 ký tự floor còn trống khi ưu tiên references.
- [giả định] Người dùng sẽ đăng nhập `claude` CLI trên máy để chạy eval thật trước cuối P0.

## Định tuyến
loại-việc: feature
phạm-vi: code-be
đầu-ra-mong-đợi: design tổng có Bảng part P0–P4 (P0 chia a–c, P3 chia a–e), mỗi part có phạm vi file, kết quả đo được và route riêng, sẵn sàng mở request đầu tiên P0
rủi-ro: đổi hook gate và nội dung chiếu sang 4 provider có thể làm đỏ contract, lệch versions lock, tăng floor tĩnh hoặc vượt ngân sách eval 50 USD
ứng-viên-route: [workflow-feature, engineering-spec-writing]
route-đã-duyệt: workflow-feature
