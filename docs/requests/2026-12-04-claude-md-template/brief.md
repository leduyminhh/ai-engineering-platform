# Brief: Refactor template file chỉ dẫn mà `aip init` sinh cho project đích
- Ngày: 2026-12-04
- Trạng thái: approved

## Vấn đề và loại việc
`aip init` sinh ba thứ cho project đích: `AGENTS.md` chứa khối baseline (nguồn `core/agents/AGENTS.template.md`, 200
dòng, 13.167 byte, ghi qua managed block), `CLAUDE.md` có `@AGENTS.md` (nguồn `templates/init-minimal/CLAUDE.md` 20 dòng,
hoặc `templates/init/CLAUDE.md` 54 dòng khi `--full`), và `.claude/settings.json` khi `--full`. Việc này refactor các
template đó theo sáu khái niệm người dùng dán (luật cứng ở hook; bốn vị trí CLAUDE.md cộng dồn; `@import` không giảm
context; luật cụ thể kiểm được, cấm thì nêu cách thay; nhấn mạnh là ngân sách 2–3 luật; file sửa liên tục, dòng không
biện minh được thì xoá).

Loại việc: feature trên nội dung projected (template) kèm contract kiểm AC; không đổi hành vi CLI ngoài nội dung file
sinh ra. Điểm đặc biệt: khối baseline dùng chung cho bốn provider, nhưng hook chỉ có ở Claude Code chế độ plugin, nên
"luật cứng chỉ ở hook" không áp nguyên văn cho Codex, Cursor, Antigravity.

## Vì sao bây giờ và thành công trông thế nào
Template đang chạm trần 200 dòng (`test/contract/30-templates.contract.mjs:25-32`), nên mọi luật mới phải đổi lấy dòng
cũ. `templates/init/CLAUDE.md` có 12 từ viết hoa nhấn mạnh (`BẮT BUỘC`, `PHẢI`, `KHÔNG`, `HÃY`, `RÀNG BUỘC`...), lặp
lại luật cứng đã có ở `AGENTS.md` (push nhánh bảo vệ, file bí mật) và chưa nói gì về `CLAUDE.local.md`.

Thành công khi file sinh ra khớp sáu khái niệm và có contract đo được: số dòng/ký tự tối đa, số luật nhấn mạnh ≤ 3, luật
cứng đã có hook thì trỏ hook, có hướng dẫn file local, có mục bảo trì file.

## Goal, non-goal, anti-goal
- **Goal:** requirement/design/plan cho refactor ba template (`AGENTS.template.md`, `templates/init/CLAUDE.md`,
  `templates/init-minimal/CLAUDE.md`) kèm contract; dừng ở plan đã duyệt (G2).
- **Non-goal:** hiện thực refactor trong request này; đổi logic `init.mjs`/`managed-block.mjs`; thêm hook mới cho luật
  chưa có hook; đổi `core/permissions/policy.json`.
- **Anti-goal:** sửa `core/agents/AGENTS.template.md` hoặc `AGENTS.md` trong phiên này (request 2 đang giữ hai file đó);
  bỏ luật cứng khỏi khối baseline mà Codex/Cursor/Antigravity không có hook thay; thêm dòng `Co-authored-by`.

## Hiện trạng và tham khảo đã thấy
- `cli/lib/init.mjs:11-13,115-140`: nguồn template, `--full` chọn `templates/init`, file có sẵn không bị ghi đè, CLAUDE.md
  có sẵn chỉ được thêm `@AGENTS.md`.
- Hook (`README_VI.md:332-337`): H1 hỏi khi push nhánh bảo vệ/force (`deny` ở `confined` khi `fullKeep` có `push`), H2
  chặn `commit -m` non-ASCII, H3 chặn/hỏi file bí mật, H5 `writeScope`; `guard-bash.mjs:353` chặn dòng Co-Authored-By
  trong commit. Không thấy hook cho "một lệnh Bash mỗi lần gọi" hay migration/DDL/`reset --hard`.
- Tài liệu Claude Code (code.claude.com/docs/en/memory, đọc 2026-12-04, trang không ghi ngày/phiên bản): bốn vị trí
  managed/user/project/local (`./CLAUDE.local.md`, tự thêm vào `.gitignore`, docs không nói tự ignore); nạp nối nhau, không
  ghi đè; import nạp cùng file, "don't reduce its context cost", sâu tối đa 4; khuyến nghị dưới 200 dòng mỗi file;
  "To block an action regardless of what Claude decides, use a PreToolUse hook"; không có hướng dẫn về từ IMPORTANT/YOU
  MUST.
- Request 2 (`claude/jolly-shamir-6769c0`, `docs/requests/2026-12-04-aip-standardize/brief.md`) sẽ sửa
  `AGENTS.template.md`/`AGENTS.md` (bảng model, finding prompt-audit).

Quét chi tiết (subagent chỉ đọc) và bảng đối chiếu sáu khái niệm: `design.md`, mục "Vấn đề và lý do". ADR 0002–0004 có
nhắc baseline nhưng không quyết gì về template `CLAUDE.md`.

## Hướng đã cân nhắc
- **A. Gọn tại chỗ (người dùng chọn).** Giữ khối baseline chung + `CLAUDE.md` mỏng; bỏ lặp, luật cứng một dòng trỏ hook,
  thêm mục file local và bảo trì; ngân sách gộp ≤ 200 dòng.
- **B. Tách theo provider (loại).** Khớp khái niệm 1 nhất nhưng đổi adapter và `init.mjs`; project chưa cài plugin mất luật.
- **C. Chỉ `CLAUDE.md` template (loại).** Rẻ, không chồng lấn request 2, nhưng bỏ phần nặng nhất là khối baseline.

## Quyết định của agent
- Phạm vi ghi `code-be` theo tiền lệ request tooling của aip (contract là code Node).
- Duyệt brief gộp vào G1 (duyệt design), vì phiên gốc giao hai cổng G1 và G2; brief chỉ ghi lại phần làm rõ.
- Ba luật được nhấn mạnh và câu chữ khung `CLAUDE.md`: xem `design.md`.

## Phần đoán
- [giả định] Request 2 merge trước khi hiện thực request này; plan sẽ ghi thứ tự đó.

## Định tuyến
loại-việc: feature
phạm-vi: code-be
đầu-ra-mong-đợi: requirement, design và plan đã duyệt cho refactor template CLAUDE.md/khối baseline của aip init, kèm AC đo được và contract kiểm
rủi-ro: chồng lấn AGENTS.template.md với request 2; bỏ luật cứng làm Codex/Cursor mất ranh giới; contract hiện có ghim câu chữ template
ứng-viên-route: [workflow-feature]
route-đã-duyệt: workflow-feature
