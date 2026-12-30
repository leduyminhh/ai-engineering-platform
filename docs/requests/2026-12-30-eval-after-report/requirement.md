# Requirement: Đo chất lượng sau lộ trình nâng cấp (P4)

## Yêu cầu gốc

Hệ thống PHẢI đo được chất lượng plugin sau lộ trình nâng cấp P0–P3 so với mốc trước, rồi ghi thành một báo cáo. Đây là request con P4 của `docs/requests/2026-12-25-aip-upgrade-roadmap/design.md` (AC2.2, AC2.3, AC2.5, AC5.1–AC5.4 của lộ trình).

## Bối cảnh

- Mốc eval nằm ở `evals/baseline/<plugin>.json` (`ranAt` 2026-12-01/02, model `claude-sonnet-5-5`, Claude Code 2.1.333, 3 lượt mỗi nhánh).
- Tập đo gồm 64 case, 39,87 USD theo `costUsd` của mốc (`docs/requests/2026-12-27-commit-stop-adr-eval-set/design.md`, mục `## Tập đo`).
- `compareBaseline` coi mọi case `measured` của mốc vắng trong report là thiếu, nên chạy tập con thì `compare` luôn thoát 2.
- Nền đo tĩnh là `master` `9734c0a7` (2026-12-25); bản sau là `c5024cef` cộng thay đổi của request này.
- P3d (4 skill data draft) đã được người dùng cho park ngày 2026-12-30 (nhánh `docs/data-publish-park`, `ed6d2a3e`, chưa merge), nên không đo skill data draft.

## Ràng buộc

- Tổng chi phí mọi lượt eval thật của lộ trình ≤ 50 USD, gồm chạy thử và chạy lại.
- Truyền `--model claude-sonnet-5-5`, không dùng alias `sonnet`. Model thật khác mốc, lỗi đăng nhập hoặc lỗi thanh toán thì dừng và hỏi người dùng.
- Không đọc hay in biến môi trường và file cấu hình chứa khoá; không tự đổi cấu hình đăng nhập hay provider.
- Không sửa `evals/baseline/` (không chạy `record`), nội dung skill trong `core/`, `plugins/`, `workflows/`, fixture routing có sẵn, và `docs/requests/2026-12-25-aip-upgrade-roadmap/`.
- Không thêm runtime dependency. Không merge, không push.

## Tiêu chí chấp nhận

### 1. `compare` trên tập con

- [ ] **AC1.1** — Given mốc có ba case `measured` a, b, c và danh sách case [a, b], When `compare` chạy với report chỉ có a, b đạt cổng, Then thoát 0, c không bị báo thiếu, và tổng pass chỉ cộng a, b.
- [ ] **AC1.2** — Given danh sách [a, b], When report thiếu b, Then thoát 2 và b có trong danh sách thiếu và danh sách chạy lại.
- [ ] **AC1.3** — Given danh sách có tên không có trong mốc hoặc case `not_run`, When `compare` chạy, Then thoát 3 và thông báo nêu tên đó.
- [ ] **AC1.4** — Given không truyền danh sách, When `compare` chạy, Then kết quả giống trước khi sửa (các ca cổng hiện có trong `test/eval-baseline.test.mjs` vẫn xanh).
- [ ] **AC1.5** — Given file danh sách không đọc được, không phải JSON, thiếu khoá của plugin, có khoá plugin là mảng rỗng hoặc phần tử không phải chuỗi, When `compare` chạy, Then thoát 3. Tên lặp trong danh sách được tính một lần.

### 2. Đo tĩnh

- [ ] **AC2.1** — Given `9734c0a7` và cây của nhánh, When chạy `routing-score`, `floor-score`, `skill-size` trên cả hai, Then `report.md` ghi số trước, số sau và lệnh đã chạy.

### 3. Eval thật

- [ ] **AC3.1** — Given tập đo 64 case và mốc, When đo lại và chạy `compare` cho 7 plugin với danh sách case, Then `report.md` ghi mã thoát và số pass trước/sau của từng plugin, riêng `backend-fix` và `frontend-fix`, và tỉ lệ đạt tuyệt đối của skill mới đo được.
- [ ] **AC3.2** — Given mọi lượt eval thật, When cộng `costUsd` của các report, Then tổng ≤ 50 USD và `report.md` liệt kê chi phí từng nhóm lượt.
- [ ] **AC3.3** — Given một lượt eval thật, When xem lệnh và report của lượt đó, Then lệnh có `--max-cost-usd` và `--model claude-sonnet-5-5`, và message của agent trong trace ghi model đó.

- [ ] **AC3.4** — Given `ops-ci-pipeline` chưa có case eval, When request kết thúc, Then `evals/ops/` có 3 case mang tag `skill-ops-ci-pipeline`, có grader `tool_used: Skill`, `node scripts/eval-baseline.mjs coverage` thoát 0 và `report.md` ghi tỉ lệ đạt tuyệt đối của ba case.

### 4. Báo cáo

- [ ] **AC4.1** — Given request kết thúc, When mở `report.md`, Then có chênh lệch eval trước/sau, tỉ lệ đạt tuyệt đối của skill mới, routing, floor, cỡ skill trước/sau, tổng chi phí, phần không đo được kèm lý do, và trạng thái đạt / không đạt / chưa kiểm được kèm bằng chứng cho AC2.2, AC2.3, AC2.5, AC5.1–AC5.4 của lộ trình.
- [ ] **AC4.2** — Given eval không chạy được, When kết thúc, Then `report.md` chỉ gồm đo tĩnh và ghi rõ AC5.1 của lộ trình chưa kiểm được (AC5.4).
