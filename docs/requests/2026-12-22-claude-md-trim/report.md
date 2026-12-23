# Báo cáo: rút gọn CLAUDE.md (P3), P4 không làm

- Ngày: 2026-12-22
- Request: [requirement.md](requirement.md), [design.md](design.md), [plan.md](plan.md)
- Nhánh: `feature/baseline-trim` (chưa merge, chưa push)

## Kết quả đo trước/sau

Đo bằng `node scripts/floor-score.mjs --json`, ký tự = code point.

| Thành phần | Trước | Sau | Thay đổi |
|---|---|---|---|
| `claudeMd` | 5.739 | 4.857 | −882 |
| `baseline` | 11.436 | 11.436 | 0 |
| `claudeTemplates`, `skillListing`, `agentListing`, `bootstrap` | 3.173; 20.252; 4.578; 1.168 | không đổi | 0 |
| Tổng | 46.346 | 45.464 | −882 |

Khoá `test/floor/floor.lock.json` chạy `--lock` một lần: `claudeMd` 5.743 → 4.857, `total` 46.350 → 45.464; `git diff` chỉ có hai dòng đó. Khoá cũ lệch sẵn 4 ký tự so với số đo trước khi sửa (5.743 so với 5.739), phần lệch này cũng được hạ theo.

Ước tính ở design là 4.814 (đoạn mới 800 ký tự) và trần AC1.1 là 4.900. Đo thực tế 4.857 nên đoạn mới dài khoảng 843 ký tự, thấp hơn trần 43 ký tự.

## Kiểm tra

| Lệnh | Kết quả |
|---|---|
| `npm test` trước khi sửa (task 1, đường cơ sở) | `validate`: 14.343 pass, 0 fail; không ca đỏ |
| `node test/validate.mjs --only db-change`, `--only frontend-performance` sau khi sửa pin | 23 pass và 88 pass, 0 fail |
| `node test/validate.mjs` sau khi cắt `CLAUDE.md` | 14.340 pass, 0 fail |
| `node test/validate.mjs --only versions`, `--only floor` sau khi hạ khoá | 46 pass và 20 pass, 0 fail |
| `npm test` cuối | thoát mã 0, `validate`: 14.340 pass, 0 fail |

14.340 so với 14.343 là ba assertion chữ `CLAUDE.md` đã bỏ ở Task 1; không có ca nào đỏ trước hay sau.

Một lần chạy `npm test` giữa chừng thoát mã 4 ngay ở bước `validate --build`, không in gì; chạy lại bước đó riêng rồi chạy lại toàn bộ thì xanh. Nguyên nhân chưa xác định [Unverified: nghi do phiên bị ngắt giữa lúc chạy]; lần chạy xanh là lần được tính.

## Việc đã làm so với AC

- **AC1.1** đạt: `claudeMd` 4.857 ≤ 4.900; `baseline` giữ 11.436.
- **AC1.2** đạt: `CLAUDE.md` không còn mẫu `N skills`; còn tên 5 plugin, `workflows/`, `plugins/<id>/agents/`, chính sách published/draft, "npm package ships core only" và câu "không có pipeline bắt buộc".
- **AC1.3** đạt: mục `Content inventory` ở `docs/architecture.md` liệt kê core 8, backend 11, frontend 12, engineering 15, ops 3, data 1 published và 4 draft, dựng từ `plugins/_published.json` và thư mục skill (script đếm ở scratchpad, không commit). Đoạn cũ ghi backend 10 và chỉ nêu draft theo mẫu `data-oltp-*`/`data-olap-*` nên không chép lại.
- **AC1.4** đạt: bỏ ba assertion chữ `CLAUDE.md` ở hai pin; assertion `_published.json` còn nguyên (`11-db-change.pin.mjs:10`, `12-frontend-performance.pin.mjs:79`).
- **AC1.5** đạt: diff khoá chỉ có `claudeMd` và `total` giảm.
- **AC1.6** đạt: đường cơ sở không có ca đỏ, và kết quả cuối cũng không.
- **AC2.1** đạt: `AGENTS.md`, `core/agents/AGENTS.template.md` không đổi; `assessment.md` có ghi chú P4 không áp dụng.

## Đối chiếu khẳng định với code (Task 2)

| Khẳng định | Nguồn | Kết quả |
|---|---|---|
| Số skill từng nhóm (core 8, backend 11, frontend 12, engineering 15, ops 3, data 1 + 4 draft) | script đếm trên `plugins/_published.json` và `core/skills/`, `plugins/<id>/skills/` | khớp |
| Gói npm chỉ có core | `pack.config.json` `shipPlugins` rỗng; `docs/architecture.md:29` | khớp |
| `workflows/` có bốn pipeline và orchestrator | thư mục `workflows/`: `bugfix`, `feature`, `orchestrator`, `performance`, `security-review` | khớp |
| Draft cài qua `--plugin`/`--skill` hoặc `aip --all` | `cli/lib/args.mjs:26-27`, `cli/index.mjs:350` | khớp |
| `plugins/<id>/agents/` chứa agent | cấu trúc thư mục plugin, đã dùng trong `CLAUDE.md` cũ | chưa mở lại từng thư mục [Unverified] |

## Quyết định P4: không làm

Người dùng chọn "P4: không làm" ở G1 (2026-12-22). Lý do (chi tiết ở `requirement.md`, mục Bối cảnh):

- Hai mục CI và Parallel đã là dòng trỏ; contract 30 ghim từ khoá an toàn ở đó.
- Bảng tầng model là nguồn sự thật theo ADR-0002; contract 37 đòi khớp từng hàng với `model-routing.md`; hàng "Root orchestration session" là nền của hạng mục 7 request `token-diet`.
- Phép đo "10 tình huống chọn tầng model" cần chạy model, mà sandbox eval chưa đăng nhập (xem request `skill-call-calibration`).

Ước tính −1.800 ký tự ở assessment không đạt được nếu giữ các ràng buộc ấy. Tác động của việc `CLAUDE.md` ngắn hơn lên chất lượng trả lời chưa đo [Inference: ít chữ ngữ cảnh hơn mỗi phiên có thể làm model bỏ sót chi tiết, hoặc không đổi].

## Việc còn lại

- Chưa merge, chưa push; chờ duyệt diff cả nhánh (G3).
- Không có nội dung chiếu ra đổi nên không bump `.manifest.json`; `versions` xanh.
- Đề xuất còn mở: P1 (tạm dừng đo), P2, P5–P10 của assessment.
