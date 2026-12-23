# Thiết kế: thu hẹp "Bản đồ code" của template và ghi ai làm khi ước lượng (P9)

- Ngày: 2026-12-23
- Trạng thái: in-progress — nhánh feature/template-code-map
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Mục `## Bản đồ code` xin "`<thư mục>` → <vai trò>" và "luồng chính". Phần thư mục và vai trò đọc được từ cây thư mục, nên theo bài test của trang best practices ("Could it find this by reading the code?") là dòng tốn chú ý mà không thêm tin. Phần "điều phải đọc nhiều file mới thấy" (luồng chính, ranh giới tầng, ràng buộc ngầm) đúng cả hai trang chính thức. Hai trang không thống nhất về bản đồ thư mục (xem `requirement.md`, mục Bối cảnh), nên đây là cân nhắc, không phải điều nguồn buộc.

`sizing.md` đặt size bằng ngày công nhưng không nói ngày công của ai; model xin ước lượng mà không nghe ai làm thì thường tính theo chính nó làm (nguồn: hai trang what's new, nguyên văn ở `requirement.md`).

Số đo nền (nhánh cắt từ master `db8679fd`): `claudeTemplates` 3.173, tổng floor 45.461 (`node scripts/floor-score.mjs --json`); `templates/init/CLAUDE.md` 34 dòng và 1.668 ký tự, `templates/init-minimal/CLAUDE.md` 31 dòng và 1.505 ký tự (đếm như contract `30-templates`: ký tự `\n`, code point), trần 35 dòng; `core` 1.60.2, `engineering` 2.25.1 (`.manifest.json`). `templates/init` ship vào mọi skill `*-init` (`cli/lib/plugins.mjs:213-215`), nên plugin nào có skill `*-init` đổi build; xác định chính xác bằng `node cli/lib/versions.mjs` sau `npm run build`.

## Quyết định đã chốt

Của người dùng: làm P9 ngay. Phần còn lại là quyết định của agent, người dùng sửa ở G1.

### Phương án cho mục Bản đồ code

- **A. Một bullet, chỉ điều phải đọc nhiều file mới thấy (khuyến nghị).** Bỏ bullet "thư mục → vai trò". Giữ tên mục (contract `30-templates:119-121` và spec `cli-wizard/R10` đọc tên). Giảm 32 ký tự mỗi template (hai bullet cũ 238 ký tự, bullet mới 206; `calc: 238 - 206 = 32`; đo bằng script đếm code point; bản duyệt ở G1 dài 182 ký tự nhưng thiếu vế "đọc được từ cây thư mục" của AC1.1, người dùng chọn thêm vế ở G3 nên còn 206). Đánh đổi: đảo một phần quyết định của request `2026-12-15-claude-md-template-slots`; project muốn bản đồ thư mục vẫn tự thêm.
- **B. Giữ nguyên.** Memory page còn liệt kê "project layout" là nội dung nên có; agent vào project lạ có sẵn bản đồ. Đánh đổi: mỗi phiên tốn chú ý cho điều đọc được từ cây thư mục; `/doctor` có thể đề xuất cắt chính các dòng này (đề xuất, nguồn Best practices).
- **C. Xoá cả mục.** Loại vì contract và R10 đòi mục này, và dòng "điều phải đọc nhiều file mới thấy" có giá trị cả hai nguồn.

Chọn A.

### Văn bản mới (cả hai template, giống nhau)

```
## Bản đồ code
- <điều phải đọc nhiều file mới thấy, vd luồng chính hoặc "mọi truy cập DB đi qua `src/repo`">; không ghi thư mục hay vai trò đọc được từ cây thư mục; có khối `structure` do skill `*-init` ghi thì không lặp
```

Mục thành tiêu đề và một bullet thay cho hai bullet; mỗi template giảm 1 dòng (còn 33 và 30). Không từ viết hoa nhấn mạnh: dùng "không" chữ thường. Bản nháp đầu ("luồng chính, ranh giới tầng, ràng buộc ngầm" và "đọc được từ cây thư mục") dài 247 ký tự, hơn bản cũ 9 ký tự, nên đã rút gọn xuống 182 ký tự, rồi ở G3 thêm lại vế "đọc được từ cây thư mục" (AC1.1): bullet cuối đo 206 ký tự bằng script đếm code point.

Floor đo được sau G3: `claudeTemplates` 3.173 → 3.109 (`calc: 3173 - 2 * 32 = 3109`), tổng 45.461 → 45.397 (`calc: 45461 - 64 = 45397`). `floor-score.mjs --lock` chỉ hạ nên khoá được sửa tay lên 3.109 và 45.397 (vẫn thấp hơn khoá của master). Ước tính "khoảng 2.900" của assessment không đạt với phạm vi P9 (chỉ mục Bản đồ code); cơ sở của ước tính đó không được ghi, nên không bàn thêm.

### `sizing.md`

Thêm sau câu "Size là **gợi ý**…" một đoạn (tiếng Việt, 3 câu):

- Size đo bằng ngày công của một người làm tay (dev), không phải thời gian agent chạy.
- Khi xin model ước lượng thời gian cho task, nêu rõ ai làm (vd "một dev, làm tay"); không nêu thì ước lượng thường giả định chính model làm việc (hai trang what's new của Opus 5.6 và Sonnet 5.6, đọc 2026-12-23). [Unverified] ghi chú tốc độ trong system prompt có xuất hiện trong Claude Code hay không (hai trang nói về API).
- Ước lượng phút cho task do agent làm nằm ở `**Ước lượng:**` của plan (`plan-execution`), không dùng bảng này.

### Bump và khoá floor

`node scripts/floor-score.mjs --lock` chỉ hạ `test/floor/floor.lock.json`; chạy một lần sau khi sửa template, sau khi đo bằng `--json`. Bump patch từng plugin mà `node cli/lib/versions.mjs` báo nội dung đổi, một lần cho nhánh, rồi `node cli/lib/versions.mjs --lock`.

### Pin và test

- `test/contract/30-templates.contract.mjs:119-121` đòi `## Bản đồ code` có mặt: giữ tên mục. Dòng 202 đo tổ hợp ≤ 13.500 ký tự: giảm nên vẫn đạt.
- `test/init.test.mjs:131`: bản minimal khớp byte file được ghi; đọc từ `templates/init-minimal/CLAUDE.md` nên không cần sửa test (kiểm bằng `npm test`).
- Contract dòng nhấn mạnh (`CAPS`): văn bản mới không có từ viết hoa nguyên dạng.
- Backend, frontend, data ship `templates/init` vào skill `*-init`: pin nào đọc bản build kiểm trong `npm test`.

## Quyết định của agent từ builder check (người dùng sửa ở G1)

Builder check chạy một lần (subagent sonnet, ba câu). Phân nhóm:

- **Đã sửa tài liệu:** văn bản bullet đầu dài hơn bản cũ nên floor sẽ tăng, đã rút còn 182 ký tự và thêm `calc` cho AC1.3 (câu 1); số dòng nền sửa thành 34 và 31 (đếm `\n`); bỏ vế "có thể bỏ thời gian chờ" khỏi `sizing.md` vì chưa có nguyên văn (câu 2).
- **Nhỏ, đã quyết:** việc sửa R10 là thêm nội dung mục `## Bản đồ code` và Nguồn (câu 3); giữ mệnh đề về khối `structure` vì nó tránh lặp với `backend-init` (hậu quả nếu cắt: lặp nội dung).
- **Của người dùng:** thu hẹp mục `## Bản đồ code` (phương án A) hay giữ nguyên (B), hỏi ở G1: đảo một phần quyết định của request `2026-12-15-claude-md-template-slots` và hai trang nguồn không thống nhất.

## Ảnh hưởng spec

- cli-wizard: đổi R10

Sửa R10 ở `docs/specs/cli-wizard/spec.md`: thêm vào câu liệt kê mục rằng `## Bản đồ code` chỉ có một bullet xin điều phải đọc nhiều file mới thấy, và thêm request này vào danh sách Nguồn của R10 theo mẫu (đổi). R10 hiện chỉ nêu tên mục nên không có câu nào mô tả sai; sửa là để spec phản ánh nội dung mục sau khi thu hẹp (cảnh báo W13 của `check-request.mjs` đòi spec đổi khi design khai "đổi").

## Rủi ro và giả định

- **[Inference]** agent điền `CLAUDE.md` đúng hơn khi có ít dòng thừa; chưa đo. Nguồn chỉ nói chú ý mỗi dòng bị chia sẻ ("every line … takes a little of Claude's attention").
- **[Inference]** khi mất dòng "thư mục → vai trò", agent ở project lớn mất thêm vài lượt đọc cây thư mục. Chưa có phép đo; Claude đọc cây thư mục rẻ hơn mỗi dòng nạp ở mọi phiên [Inference].
- **[Unverified]** câu "Describe your architecture and file layout" trong mục "What you can stop doing" (best practices) chỉ có ở bản tóm tắt.
- Hai trang chính thức không thống nhất (xem `requirement.md`); phương án A theo bài test của Best practices, B theo Memory page.
- Rút lui: `git revert` các commit sửa template, `sizing.md`, spec, rồi `npm run build` và `node cli/lib/versions.mjs --lock`. `node scripts/floor-score.mjs --lock` chỉ hạ, không nâng được, nên rút lui phải sửa tay `test/floor/floor.lock.json` (đưa `claudeTemplates` và tổng về 3.173 và 45.461) hoặc nhờ người dùng nâng trần; không rẻ như P7 và P8.
- Builder check chỉ ra bản nháp bullet đầu dài hơn bản cũ (247 so với 238 ký tự), làm floor tăng; đã rút gọn trước G1.

## Ngoài phạm vi và anti-goal

Đổi tên mục, thêm mục, đổi trần 35 dòng, cắt `CLAUDE.md` của repo aip, sửa `SKILL.md` của `engineering-task-breakdown`, ghim câu chữ mới bằng test.

## Ràng buộc

Xem `requirement.md`. Không đổi `core/agents/AGENTS.template.md`, `init.mjs`, contract; không thêm từ nhấn mạnh viết hoa.

## Kiểm thử

| AC | Cách kiểm | Tầng |
|---|---|---|
| AC1.1 | đọc hai file, `diff` hai đoạn `## Bản đồ code` | lệnh và đọc |
| AC1.2 | `node test/validate.mjs --only templates`; `node test/init.test.mjs` | contract, test hiện có |
| AC1.3 | `node scripts/floor-score.mjs --json` trước và sau; `--lock` | lệnh |
| AC2.1 | đọc `sizing.md` | đọc |
| AC3.1 | `npm run build`, `versions.mjs --lock`, `versions.mjs` | lệnh |
| AC3.2 | `npm test` | suite |
| AC4.1 | không chạy được: ghi "chưa đo hành vi model" | báo cáo |

## Để builder quyết

Chỉ `plan.md`: thứ tự file, câu chữ cuối của đoạn `sizing.md` (bám ba ý trên), chia task (gợi ý: một task hai template cùng `sizing.md`, một task bump, khoá floor và báo cáo).
