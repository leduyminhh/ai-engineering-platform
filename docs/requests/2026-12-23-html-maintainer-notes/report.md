# Báo cáo: floor tĩnh không đếm chú thích HTML khối (P10)

- Ngày: 2026-12-23
- Request: [requirement.md](requirement.md), [design.md](design.md), [plan.md](plan.md)
- Nhánh: `feature/html-maintainer-notes`; code, test và khoá ở Task 1 (commit `02865593`, `1f500865`, `5741ece1`)
- Phạm vi báo cáo này: đo lại và đối chiếu ở HEAD `5741ece1`. `npm test` chưa chạy ở thời điểm viết; chạy ở bước kết thúc nhánh.

## Kết quả đo floor

Đo bằng `node scripts/floor-score.mjs --json`, ký tự = code point.

| Thành phần | Trước (khoá tại `92c84143`) | Sau (HEAD, đo lại) | Thay đổi |
|---|---|---|---|
| `baseline` | 11.436 | 11.346 | −90 |
| `claudeMd` | 4.854 | 4.854 | 0 |
| `claudeTemplates` | 3.173 | 3.173 | 0 |
| `skillListing` | 20.338 | 20.338 | 0 |
| `agentListing` | 4.578 | 4.578 | 0 |
| `bootstrap` | 1.168 | 1.168 | 0 |
| Tổng | 45.547 | 45.457 | −90 |

- Cột "Trước" lấy từ `test/floor/floor.lock.json` ở `92c84143`, không chạy lại script ở commit đó.
- `calc: 11436 - 90 = 11346`; `calc: 45547 - 90 = 45457`.
- Giảm đúng 90 khớp với hai marker `AI-ENGINEERING:BEGIN/END AGENTS_BASELINE` (88 ký tự cộng hai ký tự xuống dòng). Số 88 lấy từ `requirement.md`, chưa đo lại riêng.
- Đề xuất gốc ghi "khoảng 90 ký tự"; số đo thật là 90 ký tự, khớp đề xuất.

## Bảng AC → bằng chứng

| AC | Nội dung rút gọn | Bằng chứng | Trạng thái |
|---|---|---|---|
| AC1.1 | `stripBlockComments` cho các ca a–f | `node test/validate.mjs --only floor`: 31 pass, 0 fail (chạy 2026-12-23), gồm ca tham số hoá trong `test/contract/59-floor.contract.mjs`. Lúc viết test trước, commit `02865593` đỏ (20 pass, 1 fail) theo ghi chú Task 1. | Đạt (theo contract) |
| AC1.2 | `baseline` và tổng giảm đúng 90; lock hạ; script thoát 0 | Bảng đo trên; `node scripts/floor-score.mjs` thoát 0 (2026-12-23); `floor.lock.json` đổi `baseline` 11436 → 11346 và `total` 45547 → 45457 | Đạt |
| AC1.3 | Ca đo `baseline` khớp `stripBlockComments` áp lên template; `--only floor` xanh | `node test/validate.mjs --only floor`: 31 pass, 0 fail | Đạt |
| AC2.1 | `npm run build` rồi `versions.mjs`; báo khớp, không bump | `npm run build`: build 4 provider và báo cáo wizard, không có lỗi trong đầu ra. `node cli/lib/versions.mjs`: "versions lock khớp build." | Đạt |
| AC2.2 | `npm test` thoát 0, không ca đỏ | Chưa chạy ở thời điểm viết báo cáo; chạy ở bước kết thúc nhánh | Chưa kiểm |
| AC3.1 | Ghi nhãn [Unverified] cho `@import`, chú thích giữa dòng, `SKILL.md`; ghi quan sát một lần | Mục "Điều chưa kiểm" bên dưới | Đạt (báo cáo) |

## Điều chưa kiểm

- **[Unverified]** Claude Code có bỏ chú thích HTML khối trong file nạp qua `@import` (ở đây là `AGENTS.md` qua `@AGENTS.md` trong `CLAUDE.md`) hay không. Trang Memory không nói chú thích trong file nạp qua `@import` có bị bỏ không.
- Bằng chứng yếu duy nhất: một quan sát ở phiên viết request, khối `AGENTS.md` trong ngữ cảnh không có hai dòng marker dù file có ở `AGENTS.md:6` và `:152`. Đây là một lần, trên một phiên và một phiên bản Claude Code chưa ghi. [Inference] Dựa trên mẫu quan sát một lần, không suy được quy tắc chung.
- **[Unverified]** Chú thích nằm giữa dòng (ví dụ `a <!-- x --> b`): hàm giữ nguyên. Đây là lựa chọn thận trọng; không có nguồn nào nói khác.
- **[Unverified]** Chú thích không đóng: hàm giữ nguyên, cùng lý do.
- **[Unverified]** `SKILL.md` và `.claude/rules/`: trang Memory không nói. Floor không đo nội dung `SKILL.md` (chỉ `description`), nên thay đổi này không tác động số đo ở đó. File trong `.claude/rules/` không được đo trong báo cáo này.
- Nội dung trang Memory lấy từ `requirement.md` (đọc ngày 2026-12-23); báo cáo này không mở lại trang.
- Sai số có chiều: nếu Claude Code không bỏ chú thích ở file `@import`, số báo cáo thấp hơn chữ nạp thật khoảng 90 ký tự. Khoá đặt theo số này chặt hơn thực tế; hệ quả được ghi trong `design.md` (test đỏ sớm hơn khi `baseline` tăng).
- Floor đo ký tự, không phải token. [Inference] Tiếng Việt thường tốn nhiều token hơn tiếng Anh cho cùng số ký tự.
- Floor tĩnh không gồm system prompt của Claude Code (đã ghi ở đầu `scripts/floor-score.mjs`).

## Phương án đã loại

- **B.** Chuyển nhãn "([Inference] team heuristics)" ở `AGENTS.md:133` (28 ký tự) vào chú thích HTML. Loại vì: đổi baseline gửi tới mọi project đã init (cần `aip sync` và bump `core`); nhãn là thông tin cho model về ngưỡng heuristic, không chỉ là ghi chú cho người; Codex và Cursor đọc `AGENTS.md` và chưa biết có bỏ chú thích không [Unverified]; tiết kiệm khoảng 0,25% baseline. Chi tiết ở `design.md`.
- **C.** Không làm: số floor tiếp tục đếm thứ model không nhận theo tài liệu. Loại vì chi phí sửa nhỏ và có test.

## Nhánh P9 (`feature/template-code-map`, đã merge vào master ở `643cd822`)

- P9 cũng đổi `test/floor/floor.lock.json` (`claudeTemplates` và tổng) và `docs/requests/2026-12-22-claude56-instructions/assessment.md`.
- `git merge-tree` giữa hai nhánh (đo bởi review cuối): `assessment.md` tự ghép được, `test/floor/floor.lock.json` xung đột. `--lock` đọc khoá bằng `JSON.parse`, nên không chạy được khi file còn dấu xung đột.
- Người merge sau lấy nguyên một phía của `floor.lock.json`, rồi chạy `node scripts/floor-score.mjs --json` và `node scripts/floor-score.mjs --lock`. Phía nào cũng hạ được vì số đo gộp không vượt khoá của phía nào: `calc: 11346 + 4854 + 3109 + 20338 + 4578 + 1168 = 45393`. Đã đo trên bản gộp ngày 2026-12-24: `total` đúng 45.393, khoá đã hạ theo; nhánh này không cần bump plugin nào.

## Rút lui

- `git revert` các commit của nhánh khôi phục luôn khoá, vì khoá mới nằm trong chính các commit đó (khoá tại `92c84143`: `baseline` 11.436, `total` 45.547).
- Chỉ sửa tay `test/floor/floor.lock.json` khi file xung đột với thay đổi commit sau đó. Kiểm lại bằng `node scripts/floor-score.mjs --json`.

## Kiểm tra đã chạy (2026-12-23)

| Lệnh | Kết quả |
|---|---|
| `npm run build` | Build 4 provider và báo cáo wizard, không có lỗi trong đầu ra |
| `node cli/lib/versions.mjs` | "versions lock khớp build." |
| `node scripts/floor-score.mjs --json` | Số trong bảng trên |
| `node scripts/floor-score.mjs` | Thoát 0 |
| `node test/validate.mjs --only floor` | 31 pass, 0 fail |
| `npm test` | Chưa chạy; chạy ở bước kết thúc nhánh |
