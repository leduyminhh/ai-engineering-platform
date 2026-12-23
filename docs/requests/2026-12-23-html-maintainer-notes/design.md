# Thiết kế: floor tĩnh không đếm chú thích HTML khối (P10)

- Ngày: 2026-12-23
- Trạng thái: in-progress — nhánh feature/html-maintainer-notes
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

`floor-score.mjs` đếm hai marker của khối quản lý trong `AGENTS.template.md` (90 ký tự gồm xuống dòng) dù Claude Code không đưa chú thích HTML khối vào ngữ cảnh (trang Memory, nguyên văn ở `requirement.md`). Floor là số mà `npm test` canh trần; đếm thừa làm số báo cáo và khoá cao hơn chữ model thực nhận.

Phạm vi nhỏ vì chỉ `baseline` có chú thích: `CLAUDE.md` và hai template không có (đo bằng script đếm `<!-- … -->`, kết quả nằm ở `requirement.md`). Floor `skillListing` và `agentListing` lấy từ `description`, không đọc file nên không liên quan. vài file `SKILL.md` có chú thích (đếm chuỗi `<!--`: 5 lần ở 4 file kể cả `.claude/skills`) nhưng floor không đo nội dung `SKILL.md`.

Số đo nền (master `f17c14da`, `node scripts/floor-score.mjs --json`): `baseline` 11.436, `claudeMd` 4.854, `claudeTemplates` 3.173, `skillListing` 20.338, `agentListing` 4.578, `bootstrap` 1.168, tổng 45.547; `test/floor/floor.lock.json` bằng các số này.

## Quyết định đã chốt

Của người dùng: làm P10. Phần còn lại là quyết định của agent, người dùng sửa ở G1.

### Phương án

- **A. Chỉ sửa cách đếm (khuyến nghị).** Thêm `stripBlockComments` và dùng cho ba thành phần đọc từ file. `baseline` giảm 90, lock hạ bằng `--lock`. Không đụng file chiếu ra (`scripts/` không vào build) nên không bump, không cần `aip sync`. Đánh đổi: dựa vào quan sát một lần và một câu của tài liệu về `CLAUDE.md`; nếu Claude Code không bỏ chú thích ở file `@import`, số báo cáo thấp hơn chữ nạp thật 90 ký tự (floor đã ghi là xấp xỉ: "không bằng số này" ở đầu `floor-score.mjs`).
- **B. A cộng chuyển ghi chú người bảo trì vào `<!-- -->`.** Ứng viên là nhãn "([Inference] team heuristics)" ở `AGENTS.md:133` (28 ký tự), phải sửa cả `core/agents/AGENTS.template.md` vì hai file giống từng byte. Loại: (1) đổi baseline gửi tới mọi project đã init, cần `aip sync` và bump `core`; (2) nhãn là thông tin cho model biết ngưỡng 40%/60% chỉ là heuristic, không chỉ là ghi chú cho người; (3) Codex, Cursor đọc `AGENTS.md` và chưa biết có bỏ chú thích hay không [Unverified]; (4) tiết kiệm khoảng 28 ký tự (`~0,25%` của baseline) không đáng rủi ro. Nếu muốn, làm ở request riêng.
- **C. Không làm gì.** Loại: số floor đang đếm thứ model không nhận theo tài liệu, chi phí sửa nhỏ và có test.

Chọn A.

### Hàm và chỗ dùng

`scripts/floor-score.mjs`:

- Hàm xuất `stripBlockComments(text)`: chuẩn hoá `\r\n` thành `\n`, duyệt từng dòng với trạng thái "đang trong fenced code" (mở bằng dòng có tối đa 3 khoảng trắng rồi ba ký tự ``` hoặc ~~~ trở lên, đóng bằng dòng cùng ký tự và độ dài tối thiểu bằng); ngoài fence, một dòng bắt đầu bằng khoảng trắng rồi `<!--` mở một chú thích: tìm `-->` ở dòng đó hoặc các dòng sau; nếu phần sau `-->` trên dòng đóng chỉ có khoảng trắng thì bỏ các dòng từ dòng mở đến dòng đóng; không tìm thấy `-->` hoặc còn chữ sau `-->` thì giữ nguyên.
- `readCp` dùng `stripBlockComments` cho ba thành phần (`baseline`, `claudeMd`, `claudeTemplates`); `cp(skillListing())`, `cp(agentListing())`, `cp(BOOTSTRAP)` giữ nguyên vì không đọc từ file.
- Dòng chú thích đầu file của script thêm một câu nói vì sao đếm theo cách này và nhãn [Unverified] cho `@import`.

Quy tắc "bỏ cả ký tự xuống dòng của dòng cuối" khớp quan sát: dòng trống trước `## AI Engineering Baseline` còn, marker và dòng của nó biến mất. Chú thích có chữ cùng dòng hay không đóng giữ nguyên là lựa chọn thận trọng (đếm thừa hơn đếm thiếu) vì không có nguồn nói khác.

### Test

Trong `test/contract/59-floor.contract.mjs`, viết trước: một danh sách ca (AC1.1 a–f) chạy qua `stripBlockComments` với một phép so, và một ca `measureFloor().components.baseline === [...stripBlockComments(template)].length` (dùng cùng hàm làm nguồn so, kiểm rằng `measureFloor` thật sự dùng nó). Không thêm test cho `claudeMd` hay template vì hiện không có chú thích và cùng đường mã. Không ghim con số 90.

### Khoá floor và spec

- `node scripts/floor-score.mjs --lock` hạ `baseline` và tổng; chạy một lần, sau khi `--json` cho đúng 11.346 và 45.457.
- Spec `skill-quality/R12` thêm một câu: ba thành phần đọc từ file được đếm sau khi bỏ chú thích HTML khối (quy tắc ở `stripBlockComments`) và [Unverified] với file `@import`; thêm request này vào Nguồn.
- Không bump plugin, không đổi `core/agents/AGENTS.template.md`.

## Ảnh hưởng spec

- skill-quality: đổi R12

## Rủi ro và giả định

- **[Unverified]** Claude Code bỏ chú thích khối ở file nạp bằng `@import`: dựa vào quan sát một lần ở phiên này (nội dung `AGENTS.md` trong ngữ cảnh thiếu hai dòng marker), tài liệu không xác nhận.
- **[Unverified]** quy tắc cho chú thích có chữ cùng dòng, chú thích không đóng, chú thích trong `SKILL.md` và `.claude/rules/`.
- Khoá hạ 90 ký tự ngay cả khi giả định sai: khoá chặt hơn thực tế chỉ làm test đỏ sớm hơn khi baseline tăng, không làm test lỏng đi; sai ở chỗ số báo cáo thấp hơn chữ nạp thật 90 ký tự.
- Rút lui: `git revert` các commit khôi phục luôn khoá (khoá mới nằm trong chính các commit đó); chỉ sửa tay `floor.lock.json` khi file xung đột với commit sau đó, rồi kiểm bằng `node scripts/floor-score.mjs --json`.
- Merge: nhánh P9 (`feature/template-code-map`, chưa merge) cũng đổi `floor.lock.json` (`claudeTemplates` và tổng) và `assessment.md`. `floor.lock.json` xung đột: người merge sau lấy nguyên một phía, rồi chạy `node scripts/floor-score.mjs --json` và `--lock` (hạ); `assessment.md` tự ghép được, đọc lại sau khi gộp.

## Ngoài phạm vi và anti-goal

Phương án B, đổi marker hay logic khối quản lý, đếm chú thích trong `SKILL.md`, đổi cách đo `skillListing`, nới khoá.

## Ràng buộc

Xem `requirement.md`. Không nâng khoá; không sửa tay `floor.lock.json`; không đổi `core/`, `plugins/`, `templates/`.

## Kiểm thử

| AC | Cách kiểm | Tầng |
|---|---|---|
| AC1.1 | contract `59-floor`, ca tham số hoá `stripBlockComments` | contract, đơn vị |
| AC1.2 | `node scripts/floor-score.mjs --json` trước và sau; `--lock`; chạy lại thoát 0 | lệnh |
| AC1.3 | `node test/validate.mjs --only floor` | contract |
| AC2.1 | `npm run build`, `node cli/lib/versions.mjs` | lệnh |
| AC2.2 | `npm test` | suite |
| AC3.1 | không chạy được: ghi nhãn trong `report.md` | báo cáo |

## Để builder quyết

Chỉ `plan.md`: tên biến và thứ tự dòng trong hàm, câu chữ của câu thêm vào R12 và vào chú thích đầu script (bám các ý ở trên), chia task (gợi ý: Task 1 test + hàm + spec + khoá; Task 2 báo cáo và ghi chú assessment).
