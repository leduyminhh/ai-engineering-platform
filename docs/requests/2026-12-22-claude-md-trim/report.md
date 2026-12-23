# Báo cáo: rút gọn CLAUDE.md (P3), P4 không làm

- Ngày: 2026-12-22
- Request: [requirement.md](requirement.md), [design.md](design.md), [plan.md](plan.md)
- Nhánh: `feature/baseline-trim` (chưa merge, chưa push)

## Kết quả đo trước/sau

Đo bằng `node scripts/floor-score.mjs --json`, ký tự = code point.

| Thành phần | Trước | Sau | Thay đổi |
|---|---|---|---|
| `claudeMd` | 5.739 | 4.854 | −885 |
| `baseline` | 11.436 | 11.436 | 0 |
| `claudeTemplates`, `skillListing`, `agentListing`, `bootstrap` | 3.173; 20.252; 4.578; 1.168 | không đổi | 0 |
| Tổng | 46.346 | 45.461 | −885 |

Khoá `test/floor/floor.lock.json` chạy `--lock` hai lần (lần hai sau khi sửa finding của review cuối làm đoạn ngắn thêm 3 ký tự): kết quả `claudeMd` 5.743 → 4.854, `total` 46.350 → 45.461; `git diff` so với trước nhánh chỉ có hai dòng đó. Khoá cũ lệch sẵn 4 ký tự so với số đo trước khi sửa (5.743 so với 5.739), phần lệch này cũng được hạ theo.

Ước tính ở design là 4.814 (đoạn mới 800 ký tự, đoạn cũ 1.725) và trần AC1.1 là 4.900. Review cuối đo lại: đoạn cũ là 1.722 code point và đoạn mới 837, nên số đo thực tế 4.854 thấp hơn trần 46 ký tự. Hiệu `claudeMd` −885 là số đo bằng `floor-score`, không phụ thuộc hai con số đoạn.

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

- **AC1.1** đạt: `claudeMd` 4.854 ≤ 4.900; `baseline` giữ 11.436.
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
| Wizard không offer skill draft mặc định, `aip --all` hiện cả draft | `cli/index.mjs:350`, `plugins/_published.json` (mô tả đầu file) | khớp |
| Draft chỉ cài qua `--plugin`/`--skill` hoặc `aip --all` (chữ của bản đầu, đã bỏ) | `cli/lib/args.mjs:22`, `cli/lib/install.mjs:509-510` | **lệch**: cài non-interactive không cờ mặc định chọn mọi plugin, gồm `data`; review cuối bắt được, đã sửa chữ trong `CLAUDE.md` |
| `plugins/<id>/agents/` chứa agent | cấu trúc thư mục plugin, đã dùng trong `CLAUDE.md` cũ | chưa mở lại từng thư mục [Unverified] |

## Review cuối toàn nhánh

Reviewer opus, chỉ đọc, một lượt: 0 blocker, 1 major, 4 minor; mọi mục đã sửa trong một commit và `npm test` chạy lại một lần (14.340 pass, 0 fail, thoát mã 0).

| Mức | Finding | Xử lý |
|---|---|---|
| major | `CLAUDE.md` ghi draft của `data` "install only through" cờ tường minh; thực tế cài không cờ mặc định chọn mọi plugin (`cli/lib/args.mjs:22`, `cli/lib/install.mjs:509-510`) | bỏ "only", giới hạn "không offer mặc định" vào wizard, nêu `aip --all` |
| minor | bảng đối chiếu của report ghi "khớp" cho dòng đó, chỉ chứng minh cờ tồn tại | sửa bảng, thêm dòng ghi `lệch` của bản đầu |
| minor | `docs/architecture.md` ghi "three Node scripts" của `plan-execution`, nay có năm script dùng `workspace.mjs` | bỏ con số |
| minor | `CLAUDE.md` ghi `_published.json` cho biết skill nào tồn tại; file đó không liệt kê bốn skill draft hay skill của plugin publish nguyên | sửa: `_published.json` chỉ quyết định published, skill là thư mục `skills/` |
| minor | report ghi đoạn mới ~843 ký tự, đoạn cũ 1.725 | đo lại: đoạn mới 837, đoạn cũ 1.722; hiệu `claudeMd` −885 không đổi bản chất. `requirement.md` và `design.md` giữ số 1.725 ban đầu (ước tính trước khi làm, không sửa lại) |

Ruling duy nhất của request: chạy inline (người dùng chọn), nên không có review từng task; review cuối đã đọc cả ba task và bắt được lỗi ở task 2, đúng với chi phí đã ghi.

Bài học: câu "chỉ" / "never" thêm vào khi viết lại đoạn cũ là khẳng định mới, phải đối chiếu với code như khẳng định khác; bảng đối chiếu ở Task 2 chỉ kiểm sự tồn tại của cờ.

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
