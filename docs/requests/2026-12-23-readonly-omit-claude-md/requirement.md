# Requirement: agent chỉ đọc không nạp `CLAUDE.md` (P6)

- Ngày: 2026-12-23
- Trạng thái: in-progress — G1 và G2 duyệt 2026-12-23; thực thi xong, chờ G3 (chưa merge)
- Nguồn: đề xuất P6 của [assessment.md](../2026-12-22-claude56-instructions/assessment.md)

## Yêu cầu gốc

Mỗi agent chỉ đọc (`mode: read-only`) của repo PHẢI được build ra với khoá frontmatter `omitClaudeMd: true` của Claude Code, để mỗi lần
chạy subagent không nạp lại `CLAUDE.md` (kèm khối baseline `@AGENTS.md`) vào ngữ cảnh. Agent ghi (`mode: write`) PHẢI không đổi.
Việc này PHẢI đi qua allowlist khoá nguồn của repo, không bypass `checkSourceKeys`.

## Bối cảnh

- Tài liệu sub-agents của Claude Code (đọc 2026-12-23, trang bị cắt ở 39.945 trên 113.893 ký tự, phần sau qua bản tóm tắt nên mục (b) và (c) là [Unverified]):
  (a) khoá `omitClaudeMd` cần Claude Code từ v2.1.271; bỏ CLAUDE.md của user, project và local khỏi ngữ cảnh ban đầu của subagent;
  (b) file chính sách do quản trị đặt vẫn nạp; quy tắc theo đường dẫn (`paths`) vẫn nạp khi agent làm việc trong thư mục đó;
  (c) bị bỏ qua khi agent chạy làm session chính bằng `--agent`.
  Máy này chạy Claude Code 2.1.356.
- Spike S1 (2026-12-23, `claude plugin validate --strict` trên bản copy của `build/claude/plugins/backend`): exit 0 cả khi có `omitClaudeMd: true` lẫn khi có
  khoá lạ `omitClaudeMdTypo: true`. Vậy validator CI không phân biệt được khoá đúng và khoá sai; nó không chặn khoá này nhưng cũng không chứng minh
  khoá có hiệu lực. Chỉ một lần chạy thật mới chứng minh được (AC2.1).
- Năm agent `mode: read-only`: `backend-reviewer`, `frontend-reviewer`, `data-schema-reviewer`, `engineering-quality-auditor`, `ops-incident-investigator`.
- Transcript cục bộ tháng 10–12/2026 (script `docs/requests/2026-12-22-claude56-instructions/research/`, đếm `subagent_type`): `backend-reviewer` 472 lần, `frontend-reviewer` 54,
  `engineering-quality-auditor` 84, hai agent còn lại 0; tổng 610. Tháng 12 một mình `backend-reviewer` 410 lần.
- Phần ngữ cảnh bỏ được trong repo này (đo trên nhánh cắt từ master `e2029d55`, sau khi P3 đã merge; `node scripts/floor-score.mjs --json`): `CLAUDE.md` 4.854 + baseline 11.436 = 16.290 ký tự (`calc: 4854 + 11436 = 16290`), khoảng 6.500 token [Inference, 2,5 ký tự mỗi token].
  Ở project đích, kích thước `CLAUDE.md` khác nhau; baseline là khối `aip init` ghi.
- Cả bốn reviewer/auditor đều đã tự đọc tài liệu project bằng lệnh Read khi cần (`project-knowledge/`, `code-convention.md`; hai skill
  `engineering-quality-gate` bước chốt scope và `ops-incident-troubleshooting` ghi rõ "Đọc `CLAUDE.md`"). Lệnh Read tường minh không bị `omitClaudeMd` chặn
  [Inference: khoá chỉ nói về ngữ cảnh ban đầu].

## Quyết định đã chốt

Của người dùng (chat, 2026-12-23): chọn "Làm đủ P6" dù chưa có phép đo chất lượng review (eval bị chặn đăng nhập ở P1).

Của agent (người dùng sửa ở G1):

- Khoá nguồn tường minh `omitClaudeMd` trong frontmatter từng agent (cùng kiểu `maxTurns`, `isolation`), không suy ra từ `mode`, để có chỗ tắt riêng cho từng agent.
- Áp cho cả năm agent chỉ đọc; không áp cho agent ghi.
- Chỉ Claude Code nhận khoá này; adapter Codex không ghi nó.

## Ràng buộc

- Source files UTF-8 không BOM, LF; chú thích mới tiếng Việt, theo mục Comments của `AGENTS.md`.
- Không đổi `AGENTS.md`, `core/agents/AGENTS.template.md`, `CLAUDE.md`.
- Đụng nội dung chiếu (frontmatter agent của năm plugin) nên bump `.manifest.json` mỗi plugin một lần, `npm run build`, `node cli/lib/versions.mjs --lock`.
- Không chạy `node scripts/floor-score.mjs --lock` (floor tĩnh không đổi, mô tả agent không đổi).
- Nhận định về hành vi model ghi [Inference] hoặc [Unverified]; không báo "chất lượng review không giảm" khi chưa có số đo.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given nguồn `plugins/<id>/agents/*.md` When thêm `omitClaudeMd: true` vào năm agent `mode: read-only` Then `checkSourceKeys('agent', meta)` không báo khoá lạ cho năm file đó; khoá sai kiểu (vd `omitClaudeMd: "yes"`) làm loader (`loadAgents`) ném lỗi nêu file và khoá, không bị bỏ im lặng; một khoá lạ khác vẫn bị báo (giữ ca `omitClaudeMdTypo` làm ca đối chiếu của test); mọi agent `mode: read-only` phải khai `omitClaudeMd` (`true`, hoặc `false` tường minh nếu cố ý tắt), thiếu là lỗi contract.
- [ ] **AC1.2** — Given `npm run build` When mở `build/claude/plugins/<id>/agents/<agent>.md` Then đúng năm file chỉ đọc có dòng `omitClaudeMd: true` trong frontmatter, mọi agent ghi (`backend-fixer`, `backend-implementer`, `backend-performance-analyst`, `backend-test-writer`, `frontend-*` ghi, `engineering-spec-analyst`…) không có dòng đó; bản Codex `.toml` của năm agent không có khoá này.
- [ ] **AC1.3** — Given bản build When chạy `claude plugin validate <build/claude/plugins/<id>> --strict` cho năm plugin Then exit 0 (chứng minh khoá không làm hỏng plugin; không chứng minh khoá có hiệu lực, xem Bối cảnh).
- [ ] **AC2.1** — Given người dùng đồng ý một lần chạy thăm dò S2 (một lời gọi model rẻ, chi phí nêu trước) When nạp agent từ **bản build của plugin** (`claude --plugin-dir build/claude/plugins/backend`, không phải `.claude/agents/`) và chạy hai lần, có và không có `omitClaudeMd: true`, hỏi nó một dữ kiện chỉ có trong ngữ cảnh nạp sẵn (tên CLI của repo và model subagent mặc định, nằm ở `CLAUDE.md` và baseline `AGENTS.md`; phép thử "trích dòng đầu của `CLAUDE.md`" đã chạy trước và vô dụng vì cả hai bản đều trả `NONE`, nên đổi sang dữ kiện) Then bản có khoá trả `NONE` và bản không có khoá trả đúng dữ kiện; kết quả cũng ghi khối `@AGENTS.md` (baseline) có còn trong ngữ cảnh agent không. S2 chạy **trước** khi bump version và merge (xem design, mục Thứ tự). S2 không chạy được thì G3 hỏi lại người dùng, `report.md` ghi "hiệu lực của khoá chưa kiểm trên Claude Code thật".
- [ ] **AC3.1** — Given từng agent trong năm agent When đối chiếu bảng phụ thuộc ở `design.md` Then với mỗi quy tắc agent cần (ngôn ngữ, severity, chỉ đọc, an toàn khi có `Bash`: không đọc file bí mật, không lệnh phá huỷ hay đổi schema; đường đọc `project-knowledge/`) bảng chỉ ra file:line trong thân agent, skill preload hoặc prompt của `plan-execution` đang giữ nó, và không quy tắc nào chỉ nằm ở `CLAUDE.md` hay `AGENTS.md` (nếu có, chép vào thân agent trước khi bỏ).
- [ ] **AC4.1** — Given nhánh hoàn tất When chạy `node test/validate.mjs` và `npm test` Then không có ca đỏ ngoài danh sách đường cơ sở; đường cơ sở là kết quả của cả hai lệnh chạy ở task đầu của plan, trước khi sửa, ghi vào ledger (tham khảo: `node test/validate.mjs` trên base cũ 14.343 pass, 0 fail; `npm test` chưa chạy trên base mới, có thể có ca đỏ sẵn theo tải máy [Unverified]).
- [ ] **AC4.2** — Given `node scripts/floor-score.mjs --json` (chỉ đọc, không `--lock`) When so với trước khi sửa Then mọi thành phần giữ nguyên (`agentListing` không tính frontmatter khoá này), và `node cli/lib/versions.mjs` báo không lệch sau khi bump và `--lock`.
