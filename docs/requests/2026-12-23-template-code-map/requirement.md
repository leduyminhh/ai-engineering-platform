# Requirement: thu hẹp "Bản đồ code" của template và ghi ai làm khi ước lượng (P9)

- Ngày: 2026-12-23
- Trạng thái: in-progress — nhánh feature/template-code-map
- Nguồn: đề xuất P9 của [assessment.md](../2026-12-22-claude56-instructions/assessment.md) (R3, R26)

## Yêu cầu gốc

Mục `## Bản đồ code` của hai template `CLAUDE.md` PHẢI chỉ xin điều agent không đọc được từ cây thư mục. `engineering-task-breakdown/references/sizing.md` PHẢI nói rõ size tính cho người làm nào khi xin ước lượng.

## Bối cảnh

- Hiện trạng mục `## Bản đồ code` ở cả `templates/init/CLAUDE.md` và `templates/init-minimal/CLAUDE.md` (dòng 14-16): bullet 1 xin "`<thư mục>` → <vai trò>; luồng chính: …"; bullet 2 xin "điều phải đọc nhiều file mới thấy". Hai template này nạp vào context mỗi phiên của project đích (`claudeTemplates` 3.173 ký tự trong floor).
- Mục này do request `2026-12-15-claude-md-template-slots` thêm, theo brief đã duyệt (hướng A, cùng một `[giả định]` rằng bản đồ code là điều agent khó tự suy nhất, chưa đo trên project thật). P9 đổi một phần quyết định đó.
- Nguồn về nội dung của `CLAUDE.md` (đọc ngày 2026-12-23 qua web-fetch; phần cuối hai trang chỉ là bản tóm tắt):
  - [Best practices](https://code.claude.com/docs/en/best-practices), nguyên văn: "Only write down what Claude can't find by reading the repo"; bài test "Could it find this by reading the code?". Trang nói Claude tự tìm "your file layout, your conventions, your test framework". Cùng trang: `/doctor` "suggests cuts for anything Claude can already work out from the code" (đề xuất, không tự cắt).
  - **[Unverified]** câu "Describe your architecture and file layout in CLAUDE.md" nằm trong mục "What you can stop doing": chỉ có trong bản tóm tắt, phần đó chưa đọc nguyên văn.
  - [Memory](https://code.claude.com/docs/en/memory) **mâu thuẫn một phần**: mục "Keep it to facts Claude should hold in every session" liệt kê "project layout" và "Project architecture" là nội dung nên có; mục auto memory nói Claude bỏ qua "architecture, file paths" vì suy ra được từ codebase. Cùng trang: "target under 200 lines per CLAUDE.md file", "Write instructions that are concrete enough to verify".
  - Kết luận: hai trang chính thức không thống nhất về việc có nên ghi bản đồ thư mục; dòng "điều phải đọc nhiều file mới thấy" phù hợp cả hai.
- Nguồn về ước lượng (Opus 5.6 và Sonnet 5.6, "what's new", đọc đủ): API thêm một ghi chú tốc độ của model vào system prompt, không có tham số tắt; ghi chú dùng để ước lượng thời gian thô và vẫn tính vào cửa sổ ngữ cảnh. Nguyên văn: "the estimate usually assumes that the model does the work"; "If you need a timeline, ask for one and say who will do the work." **[Unverified]** ghi chú này có xuất hiện trong Claude Code hay không (hai trang nói về API).
- Hiện trạng `sizing.md` (29 dòng): size S ≤ 0.5 ngày công, M ≤ 2, L > 2; không nói ngày công của ai; `SKILL.md:71` trỏ tới file này. `**Ước lượng:**` ở ledger của `plan-execution` (`task-loop-ledger.md:14-24`) là phút cho task do agent làm, một thứ khác.
- Số đo hai template (đếm như contract: ký tự `\n` và code point): `templates/init/CLAUDE.md` 34 dòng, 1.668 ký tự; `templates/init-minimal/CLAUDE.md` 31 dòng, 1.505 ký tự; hai bullet cũ của mục Bản đồ code dài 238 ký tự. `calc: 1668 + 1505 = 3173`, bằng `claudeTemplates` của floor.
- Ràng buộc kiểm: contract `test/contract/30-templates.contract.mjs:119-121` đòi mục `## Lệnh` (có "Một test"), `## Bản đồ code`, `## Không sửa` trong cả hai template và ≤ 35 dòng; cùng file đòi không có từ nhấn mạnh viết hoa; `test/init.test.mjs:131` đòi bản minimal khớp byte file được ghi; living spec `cli-wizard/R10` nêu các mục đó.

## Quyết định đã chốt

Của người dùng: làm P9 ngay. Phần còn lại, gồm cách thu hẹp mục `## Bản đồ code`, là quyết định của agent, người dùng sửa ở G1 (xem `design.md`).

## Yêu cầu

- Giữ tên mục `## Bản đồ code` (contract và spec R10 đọc tên này).
- Đổi nội dung mục: bỏ bullet "`<thư mục>` → <vai trò>"; còn một bullet xin điều phải đọc nhiều file mới thấy (luồng chính, ranh giới tầng, ràng buộc ngầm), kèm câu nói không ghi thư mục và vai trò đọc được từ cây thư mục.
- Giữ nguyên các mục khác và hai ràng buộc cũ của template (≤ 35 dòng, không từ nhấn mạnh viết hoa).
- `sizing.md` thêm đoạn nói size tính bằng ngày công của một người làm tay, không phải thời gian agent, và khi xin model ước lượng thì nêu ai làm.
- Living spec `cli-wizard/R10` ghi nội dung mới của mục `## Bản đồ code` và thêm request này vào Nguồn.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given hai template sau khi sửa When đọc mục `## Bản đồ code` Then mục còn đúng một bullet, bullet xin điều phải đọc nhiều file mới thấy và nói không ghi thư mục hay vai trò đọc được từ cây thư mục, không còn dấu `→ <vai trò>`; hai file có nội dung mục này giống nhau.
- [ ] **AC1.2** — Given hai template When `node test/validate.mjs --only templates` (hoặc `npm test`) Then contract `30-templates` xanh (≤ 35 dòng, đủ mục, không từ nhấn mạnh, tổ hợp ≤ 13.500 ký tự và ≤ 200 dòng) và `test/init.test.mjs` xanh.
- [ ] **AC1.3** — Given thay đổi chỉ ở hai template và `sizing.md` When `node scripts/floor-score.mjs --json` Then `claudeTemplates` giảm đúng 64 ký tự và tổng floor giảm cùng số (đo sau G3: `calc: 3173 - 64 = 3109` và `calc: 45461 - 64 = 45397`; bản duyệt ở G1 ghi 112 với bullet thiếu vế của AC1.1, người dùng đổi ở G3); `node scripts/floor-score.mjs --lock` chỉ hạ, nên `test/floor/floor.lock.json` được sửa tay lên số đo này. Ước tính ban đầu của assessment, khoảng 2.900, không đạt với phạm vi này.
- [ ] **AC2.1** — Given `sizing.md` When đọc Then có đoạn nói size tính bằng ngày công của một người làm tay (không phải thời gian agent) và khi xin model ước lượng phải nêu ai làm; đoạn nêu nguồn (hai trang what's new) và nhãn [Unverified] cho việc ghi chú tốc độ có xuất hiện trong Claude Code.
- [ ] **AC3.1** — Given bump patch các plugin có nội dung build đổi (xác định bằng `node cli/lib/versions.mjs` sau `npm run build`) When `node cli/lib/versions.mjs --lock` rồi `node cli/lib/versions.mjs` Then báo "versions lock khớp build".
- [ ] **AC3.2** — Given nhánh xong When `npm test` Then thoát 0, không ca đỏ.
- [ ] **AC4.1** — Chất lượng `CLAUDE.md` mà agent điền từ template mới (có ít ghi chú bản đồ hơn không) và việc model ước lượng đúng người làm khi đọc `sizing.md` không đo được: eval chạy model đang bị chặn đăng nhập (P1) và chưa có project thật đã init để so. `report.md` ghi "chưa đo hành vi model".

## Ngoài phạm vi

- Đổi tên mục `## Bản đồ code` hay `## Không sửa`; thêm hoặc bỏ mục khác của template.
- `CLAUDE.md` đã sinh ở các project đã `aip init` (init không ghi đè; người dùng tự cập nhật).
- Sửa `SKILL.md` của `engineering-task-breakdown` (trỏ `sizing.md` là đủ), `AGENTS.md` repo này (không phải template).
- Cắt nội dung `CLAUDE.md` của chính repo aip (`CLAUDE.md:44` dài 1.725 ký tự, R3): đã có request riêng `claude-md-trim`.

## Kiểm thử

Không viết test — thay đổi chỉ là văn bản trong template và `sizing.md`; kiểm bằng contract `30-templates`, `init.test.mjs`, `floor-score`, `versions.mjs`, `npm test` hiện có. Không ghim câu chữ mới (AGENTS.md, mục Testing).
