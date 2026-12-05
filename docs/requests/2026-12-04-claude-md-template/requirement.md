# Requirement: Template file chỉ dẫn của `aip init` theo sáu khái niệm CLAUDE.md

## Yêu cầu gốc
Các file chỉ dẫn mà `aip init` sinh cho project đích (khối baseline trong `AGENTS.md` từ
`core/agents/AGENTS.template.md`, và `CLAUDE.md` từ `templates/init-minimal/CLAUDE.md` hoặc `templates/init/CLAUDE.md`)
phải theo sáu khái niệm:

1. Luật cứng nằm ở hook PreToolUse vì hook chặn được thật; file chỉ dẫn chỉ giữ quy ước mềm.
2. Claude Code nạp cộng dồn bốn vị trí: managed policy, user (`~/.claude`), project (commit), local (không commit).
3. `@path` import chỉ để chia file; nội dung vẫn nạp lúc khởi động nên không giảm context.
4. Luật cụ thể, kiểm được; khi cấm thì nêu cách thay.
5. Nhấn mạnh là ngân sách: chỉ dùng cho tối đa 3 luật mà vi phạm gây hại nhất.
6. File phải sửa liên tục: Claude làm sai thì thêm luật; dòng không biện minh được thì xoá; file càng gọn càng được theo.

## Bối cảnh
- Hiện trạng đo ngày 2026-12-04: `AGENTS.template.md` 200 dòng, 13.105 ký tự (chạm trần 200 dòng của
  `test/contract/30-templates.contract.mjs:25-32`); `templates/init/CLAUDE.md` 54 dòng, 2.563 ký tự;
  `templates/init-minimal/CLAUDE.md` 20 dòng, 716 ký tự. `CLAUDE.md` import cả `AGENTS.md`, nên mỗi phiên nạp
  `calc: 200 + 54 = 254` dòng (`--full`) hoặc `calc: 200 + 20 = 220` dòng (mặc định).
- Tài liệu Claude Code (https://code.claude.com/docs/en/memory, đọc 2026-12-04, trang không ghi phiên bản): bốn vị trí
  managed/user/project/local, file local là `./CLAUDE.local.md` và người dùng tự thêm vào `.gitignore`; các file nối vào
  context, không ghi đè; import "don't reduce its context cost"; khuyến nghị dưới 200 dòng mỗi file; muốn chặn hành động
  bất kể Claude quyết gì thì dùng hook PreToolUse. Trang không có hướng dẫn về từ IMPORTANT/YOU MUST.
- Hook của aip chỉ có khi cài plugin `core` cho Claude Code; `aip init` không cài hook. Codex, Cursor, Antigravity đọc
  cùng khối baseline nhưng không có hook này.
- Bảng đối chiếu sáu khái niệm với hiện trạng nằm ở `design.md`, mục "Vấn đề và lý do".

## Ràng buộc
- Khối baseline vẫn dùng chung cho bốn provider; tên và thứ tự các mục `###` giữ nguyên (pin đọc theo tên mục).
- `AGENTS.md` ở gốc repo giữ byte-identical với `core/agents/AGENTS.template.md` (baseline/R1).
- Mục `### Model and session routing` không sửa trong request này (request 2 `2026-12-04-aip-standardize` giữ phần đó).
- Không đổi `cli/lib/init.mjs`, `cli/lib/managed-block.mjs`, `core/permissions/policy.json`, hook.
- Nội dung projected đổi thì bump `.manifest.json` của plugin sở hữu và chạy `node cli/lib/versions.mjs --lock`.

## Tiêu chí chấp nhận

"Dòng" là số ký tự `\n` sau khi đổi `\r\n` thành `\n` (như `countLines` hiện có ở `30-templates`). "Ký tự" là số code
point (`[...text].length`, không phải byte). "Tổ hợp" là `AGENTS.template.md` cộng một file `CLAUDE.md` template (hai tổ
hợp: `init` và `init-minimal`).

**R1 — Ngân sách độ dài (khái niệm 3, 6)**
- [ ] **AC1.1** — Given `core/agents/AGENTS.template.md` When đếm dòng Then ≤ 165; contract đỏ với nội dung giả 166 dòng
  và xanh với 165 dòng.
- [ ] **AC1.2** — Given `templates/init/CLAUDE.md` và `templates/init-minimal/CLAUDE.md` When đếm dòng Then mỗi file ≤ 35
  và mỗi tổ hợp ≤ 200 dòng `calc: 165 + 35 = 200`.
- [ ] **AC1.3** — Given hai tổ hợp When đếm ký tự Then `AGENTS.template.md` ≤ 11.000 và mỗi tổ hợp ≤ 12.500
  `calc: 11000 + 1500 = 12500`.

**R2 — Luật cứng trỏ hook, cấm thì nêu cách thay (khái niệm 1, 4)**
- [ ] **AC2.1** — Given mục `### Safety` của template When lấy bullet chứa `master` (push), bullet chứa `.env` (file bí
  mật), bullet chứa `Co-Authored-By` Then mỗi bullet dài ≤ 2 dòng, chứa chuỗi `` `core` plugin `` (hook chỉ có khi cài
  plugin `core` cho Claude Code) và đúng mã hook của nó trong chính bullet đó: `H1`, `H3`, `guard-bash` theo thứ tự trên.
- [ ] **AC2.2** — Given mục `### Safety` When lấy mọi bullet mà phần chữ đầu (sau khi bỏ `**` mở đầu nếu có) bắt đầu bằng
  `No `, `Don't`, `Do not` hoặc `Never` Then mỗi bullet chứa ` → ` theo sau là cách làm thay thế.
- [ ] **AC2.3** — Given hai file `CLAUDE.md` template When tìm `main/master`, `.env`, `Co-authored-by` (không phân biệt hoa
  thường) Then 0 kết quả: luật cứng không lặp lại ngoài khối baseline.

**R3 — Ngân sách nhấn mạnh (khái niệm 5)**
- [ ] **AC3.1** — Given mỗi tổ hợp When đếm dòng nhấn mạnh theo định nghĩa ở `design.md` (mục "Định nghĩa đo") Then ≤ 3
  dòng; contract đỏ với nội dung giả có 4 dòng nhấn mạnh.
- [ ] **AC3.2** — Given `AGENTS.template.md` When liệt kê dòng nhấn mạnh Then có đúng 3 dòng, mỗi dòng chứa đúng một
  trong ba khoá `reset --hard` (lệnh phá huỷ), `diff review` (duyệt diff trước khi tích hợp), `evidence` (Fail loud), và
  mỗi khoá có mặt ở một dòng.

**R4 — Luật cụ thể, kiểm được (khái niệm 4)**
- [ ] **AC4.1** — Given ba template When tìm các cụm trong danh sách mơ hồ của `design.md` (mục "Định nghĩa đo") Then 0 kết
  quả. Danh sách gồm cả cụm đang có ở template cần viết lại, nên contract này đỏ trước khi sửa.
- [ ] **AC4.2** — Given bảng "Dòng mơ hồ" trong `design.md` When review task hiện thực Then mỗi dòng trong bảng có kết quả
  viết lại, xoá, hoặc giữ kèm lý do, ghi trong báo cáo review của task.

**R5 — Bốn vị trí và file local (khái niệm 2, 3)**
- [ ] **AC5.1** — Given mỗi file `CLAUDE.md` template When đọc mục `## Đặt chỉ dẫn ở đâu` Then mục chứa đủ bốn chuỗi
  `managed policy`, `~/.claude/CLAUDE.md`, `CLAUDE.local.md`, `.gitignore` và một câu có `@import` nói import không giảm
  context.
- [ ] **AC5.2** — Given `AGENTS.template.md` When tìm `CLAUDE.local.md` Then 0 kết quả: chi tiết riêng của Claude Code chỉ
  nằm ở `CLAUDE.md`.

**R6 — Bảo trì file (khái niệm 6)**
- [ ] **AC6.1** — Given mỗi file `CLAUDE.md` template When đọc mục `## Bảo trì` Then mục có luật "Claude làm sai lặp lại →
  thêm một luật cụ thể", luật "dòng không chỉ ra được lỗi nó ngăn → xoá", luật điền hoặc xoá dòng placeholder `<…>`, và
  trần `35` dòng của chính file.

**R7 — Giữ hành vi và phát hành**
- [ ] **AC7.1** — Given nhánh hiện thực When chạy `npm test` Then exit 0, gồm drift guard `AGENTS.md` == template,
  `test/init.test.mjs` (CLAUDE.md sinh ra == `init-minimal`), `test/managed-block.test.mjs` và mọi pin trong bảng pin của
  `design.md`; pin nào phải đổi thì đã có dòng trong bảng đó trước khi đổi.
- [ ] **AC7.2** — Given `git diff <base> -- core/agents/AGENTS.template.md`, với `<base>` là commit `master` mà nhánh hiện
  thực cắt ra sau khi request 2 merge (ghi ở dòng `start` đầu tiên của ledger) When xem các dòng từ `### Model and session
  routing` tới trước `### Language` Then không có dòng đổi.
- [ ] **AC7.3** — Given build mới When chạy `node cli/lib/versions.mjs --lock` Then exit 0 và
  `test/contract/60-versions.contract.mjs` pass.
