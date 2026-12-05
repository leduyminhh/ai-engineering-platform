# Thiết kế: Template file chỉ dẫn của `aip init` theo sáu khái niệm CLAUDE.md
- Ngày: 2026-12-04
- Trạng thái: in-progress — nhánh feature/claude-md-template
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Bảng đối chiếu (quét chỉ đọc ngày 2026-12-04; số dòng là của nhánh `claude/serene-goodall-2cdee3`, cắt từ `a9f4e146`):

| # | Khái niệm | aip đang làm | Mức khớp |
|---|---|---|---|
| 1 | Luật cứng ở hook | Hook chặn thật: push nhánh bảo vệ và force push (H1, `guard-bash.mjs:9,403-436,1885-1887`; `ask`, `deny` ở `confined` khi `fullKeep` có `push`), file bí mật (H3, `guard-files.mjs:9,197`, `guard-bash.mjs:11,1941-1946`), dòng Co-Authored-By trong commit (`guard-bash.mjs:352-353,384-401`, mọi mode). `AGENTS.template.md:114-131` vẫn viết lại các luật này thành bullet in đậm, `templates/init/CLAUDE.md:38-43` viết lần thứ ba. Chưa có hook: `reset --hard`, migration/DDL, xoá dữ liệu (ở `guarded`), một lệnh Bash mỗi lần gọi, lint trước commit, dừng duyệt diff trước khi tích hợp. Hook chỉ có khi cài plugin `core` (`cli/lib/plugins.mjs:16-19`); `aip init` không cài hook | Một phần |
| 2 | Bốn vị trí cộng dồn | Không file nào nhắc managed policy, `~/.claude/CLAUDE.md` (như vị trí nạp) hay `CLAUDE.local.md`; `init.mjs` không ghi `.gitignore` | Lệch |
| 3 | `@import` không giảm context | `CLAUDE.md:3` import cả 200 dòng; trần 200 dòng chỉ đo `AGENTS.template.md`, không đo tổ hợp | Lệch một phần |
| 4 | Luật cụ thể, cấm nêu cách thay | 14 dòng mơ hồ (bảng "Dòng mơ hồ" bên dưới); cấm file bí mật và Co-Authored-By không nêu cách thay; placeholder `<lệnh>` chưa điền nằm sẵn trong file | Một phần |
| 5 | Nhấn mạnh ≤ 3 luật | Template: 40 cụm in đậm, 13 never/Never, 5 Don't (bullet Safety in đậm); `templates/init/CLAUDE.md`: 12 từ viết hoa (`BẮT BUỘC`, `PHẢI`, `HÃY`…) ở dòng 21-29, 38, 53-54 | Lệch |
| 6 | Sửa liên tục, xoá dòng thừa | Không có mục bảo trì; chỉ có trần dòng ở test | Lệch |

Template chạm trần 200 dòng nên mọi luật mới phải đổi lấy dòng cũ; tổ hợp nạp mỗi phiên là 220 hoặc 254 dòng, vượt mức
"dưới 200 dòng" mà tài liệu Claude Code khuyến nghị.

## Quyết định đã chốt

Người dùng chốt ở thẻ hỏi ngày 2026-12-04:

- **Hướng A, gọn tại chỗ.** Giữ hai tầng: khối baseline chung cho bốn provider trong `AGENTS.md`, `CLAUDE.md` mỏng chỉ
  cho Claude Code. Sửa ba template, thêm contract đo.
- **Ngân sách gộp ≤ 200 dòng** cho mỗi tổ hợp (vì import nạp inline). Chia: `AGENTS.template.md` ≤ 165, mỗi `CLAUDE.md`
  template ≤ 35.
- **Luật cứng đã có hook: giữ một dòng, trỏ hook.** Codex, Cursor, Antigravity và project chưa cài plugin `core` vẫn cần
  dòng đó; dòng ghi rõ hook nào chặn ở Claude Code. Bản lặp ở `CLAUDE.md` bị xoá.
- **File local chỉ hướng dẫn trong template.** Không đổi `init.mjs`; mục `## Đặt chỉ dẫn ở đâu` nhắc người dùng tự thêm
  `CLAUDE.local.md` vào `.gitignore`.

Hướng bị loại:
- **B, tách theo provider:** luật cứng bằng lời chỉ chiếu cho Codex/Cursor/Antigravity, Claude chỉ dựa hook. Khớp khái
  niệm 1 nhất nhưng phải đổi adapter và `init.mjs`, và project chạy `aip init` mà chưa cài plugin sẽ mất luật ở Claude
  Code. Loại vì chi phí và lỗ hổng đó.
- **C, chỉ sửa `CLAUDE.md` template:** rẻ, không chồng lấn request 2, nhưng khối baseline 200 dòng (phần lớn context) vẫn
  lệch khái niệm 1, 3, 5. Loại vì bỏ phần nặng nhất.

## Thiết kế

### Định nghĩa đo

- **Dòng, ký tự, tổ hợp:** như mục Tiêu chí chấp nhận của `requirement.md`.
- **Dòng nhấn mạnh:** một dòng (bỏ phần trong backtick trước khi xét) có ít nhất một trong hai dấu hiệu, đếm một lần mỗi
  dòng:
  1. Từ viết hoa đúng nguyên dạng (phân biệt hoa thường), đứng riêng theo biên chữ Unicode
     (`(?<![\p{L}\p{N}])…(?![\p{L}\p{N}])`, cờ `u`; `\b` của JS không hiểu chữ Việt): `IMPORTANT`, `MUST`, `NEVER`,
     `ALWAYS`, `CRITICAL`, `REQUIRED`, `QUAN TRỌNG`, `BẮT BUỘC`, `PHẢI`, `KHÔNG`, `HÃY`, `LUÔN`, `CẤM`, `RÀNG BUỘC`,
     `TUYỆT ĐỐI`.
  2. Cụm in đậm `**…**` chứa (không phân biệt hoa thường, cùng biên Unicode) `never`, `don't`, `do not`, `must`,
     `always`, `không`, `phải`, `luôn`, `cấm`, `đừng`. Cụm in đậm phải mở và đóng trên cùng một dòng (contract kiểm);
     dòng được đếm là dòng có `**` mở.
  Nhãn in đậm không chứa các từ trên (vd `**Write:**`) không tính. Template hiện tại có 8 dòng nhấn mạnh theo định nghĩa
  này: 58, 64, 88, 97 (nhãn `Do not comment:`, `…must pass:`, `Do not write:`, `Protected — never delete…`) và 116, 118,
  120, 130 (bullet Safety `Don't`); cả tám phải đổi nhãn hoặc bỏ in đậm.
- **Cụm mơ hồ cấm** (không phân biệt hoa thường): `best practice`, `as appropriate`, `where appropriate`, `when
  appropriate`, `khi phù hợp`, `theo chuẩn chung`, `nếu cần thiết`, và các cụm đang có ở template cần viết lại: `real
  complexity` (dòng 25), `significantly longer` (dòng 55), `protected paths or external references` (dòng 23),
  `technical, and neutral` (dòng 71). Bốn cụm sau làm AC4.1 đỏ trước khi sửa.
- **Placeholder** `<…>` trong `CLAUDE.md` template được chấp nhận: đó là chỗ người dùng điền; mục `## Bảo trì` nhắc điền
  hoặc xoá.

### Ba luật được nhấn mạnh

Người dùng chốt ở G1 (2026-12-04): dành ba dòng nhấn mạnh cho các luật **không có hook** mà vi phạm khó
gỡ nhất:
1. Không chạy lệnh phá huỷ hoặc đổi schema (migration/DDL, xoá dữ liệu, `reset --hard`) khi chưa được xác nhận. Khoá
   AC3.2: `reset --hard`.
2. Dừng cho người duyệt diff cả nhánh trước khi merge hoặc push. Khoá AC3.2: `diff review`.
3. Không báo xong khi chưa có bằng chứng (Fail loud, rule 6). Khoá AC3.2: `evidence`.

Cách nhấn mạnh: một cụm in đậm có `never` hoặc `do not` trên dòng chứa khoá, vd `**Never run destructive or
schema-changing operations** (migration/DDL, data deletion, `reset --hard`, history rewrite) → ask first and wait for
an explicit yes.` (khoá phải nằm cùng dòng với `**` mở; câu chữ cuối do task hiện thực viết). Luật đã có hook (push nhánh
bảo vệ, file bí mật, Co-Authored-By) không nhấn mạnh: hook đã chặn ở Claude Code.

### Mục `### Safety` mới

Mỗi luật một bullet theo dạng `- <việc cấm> → <cách thay> (<cơ chế chặn>)`, ≤ 2 dòng. Ví dụ hướng (câu chữ cuối cùng do
task hiện thực viết, phải qua AC2.1–AC2.2):

```
- No push to `main`/`master`/`dev`/`develop` or force push → push a feature branch and leave the diff for review
  (Claude Code with the aip `core` plugin: hook H1 asks).
- No reading, printing or editing secret files (`.env`, `*.env`, credentials, keys) → ask the user for the value or use
  `.env.example` (Claude Code with the aip `core` plugin: hook H3 blocks).
- No `Co-Authored-By` or assistant attribution in commits, PR bodies, tags → plain message per skill `git-workflow`
  (Claude Code with the aip `core` plugin: `guard-bash` denies it in commits).
```

Bullet chế độ `confined`/`open` rút còn ≤ 3 dòng, giữ dạng pin 29 đọc: mở đầu `- **` với nhãn in đậm không chứa từ
nhấn mạnh, dòng nối thụt đúng 2 space, cùng bullet chứa `aip-gate.json`, `confined`, `open`, `bypassPermissions`,
`fullKeep`, `push`, `protected`; trỏ `docs/aip-gate.md` cho chi tiết. Bullet duyệt diff giữ ý `autonomy.mergeLocal` và
cụm `each task ends with at least one commit` (pin 31), và là một trong ba dòng nhấn mạnh. Bullet `Co-Authored-By` giữ
lại vì lý do deny của `guard-bash.mjs:351` trỏ người đọc về `AGENTS.md`.

### Ngân sách dòng của `AGENTS.template.md`

Mỗi hàng tính từ dòng tiêu đề mục tới hết dòng trống cuối mục (đã gồm dòng trống). Chỉ trần 165 toàn file là ràng buộc;
các hàng là gợi ý, hàng nào vượt thì bù từ Comments/Testing.

| Mục | Hiện tại (dòng) | Đích gợi ý (≤) | Cách giảm |
|---|---|---|---|
| Mở đầu (dòng 1–11) | 11 | 8 | Bỏ "Read this file before any task." (file đã được nạp tự động) |
| Priority (12–19) | 8 | 8 | Giữ |
| Rules 1–8 + ghi chú việc dài (20–41) | 22 | 20 | Viết lại dòng mơ hồ; giữ số thứ tự (pin `99-hook-popup` đọc "8. ") |
| Comments (42–72) | 31 | 16 | Gộp danh sách 6 điều kiện, giữ 3 câu hỏi quality gate và các chuỗi pin `30-templates:17-21` |
| Testing (73–113) | 41 | 24 | Gộp Write/Do not write/Protected/Process; giữ ý Protected, đổi nhãn in đậm |
| Safety + ghi chú (114–134) | 21 | 20 | Một bullet mỗi luật, dạng mục trên |
| Command routing (135–143) | 9 | 6 | Gộp hai đoạn |
| Workflow defaults + Docs location (144–165) | 22 | 20 | Giữ chuỗi pin 18, 31, 33, 48; chỉ rút câu |
| Agents in CI and Parallel agents (166–170) | 5 | 5 | Giữ |
| Model and session routing (171–185) | 15 | 15 | Không sửa (request 2) |
| Language (186–192) | 7 | 7 | Giữ |
| Definition of Done + marker END (193–200) | 8 | 8 | Giữ |
| **Tổng** | `calc: 11 + 8 + 22 + 31 + 41 + 21 + 9 + 22 + 5 + 15 + 7 + 8 = 200` | **≤ 165** | `calc: 8 + 8 + 20 + 16 + 24 + 20 + 6 + 20 + 5 + 15 + 7 + 8 = 157` |

Dư 8 dòng. Nếu request 2 làm mục routing dài thêm, task hiện thực bớt ở Comments/Testing; không nới trần 165.

### Dòng mơ hồ (AC4.2)

Task hiện thực ghi kết quả từng dòng (viết lại / xoá / giữ kèm lý do) vào báo cáo review. Số dòng là của template hiện
tại.

| Dòng | Câu | Hướng xử lý đề xuất |
|---|---|---|
| 17-18 | "safest change that still satisfies the user request" | Giữ: Priority cần một luật hoà giải; thêm "and state the assumption" (đã có) |
| 23 | "protected paths or external references" | Viết lại: nêu ví dụ (`build/`, `node_modules/`, thư mục project ghi trong `CLAUDE.md`) |
| 24-26 | "Smallest clear change", "removes real complexity" | Viết lại: "touch only files the request names or that fail without the change" |
| 27 | "Follow local naming/layout/… rules" | Viết lại: trỏ nơi chứa luật (`CLAUDE.md`, lint config, `project-knowledge/code-convention.md` khi có) |
| 28-29 | "risky", "not inferable" | Giữ: ngoặc đã liệt kê irreversible/outward-facing/destructive |
| 30-31 | "proving the requested behavior/invariant" | Giữ: có ví dụ validators, selected tests |
| 39-40 | "define the success condition", "targeted reads" | Viết lại thành một câu có ví dụ lệnh đọc hẹp |
| 44-46 | "experienced engineer" | Giữ: định nghĩa người đọc cho quality gate (pin) |
| 55-56 | "significantly longer" | Xoá khi gộp danh sách điều kiện |
| 70-71 | "technical, and neutral" | Xoá "neutral"; giữ "1–2 lines" (đo được) |
| 75-76 | "catch a real defect" | Giữ: các mục Write/Do not write định nghĩa nó |
| 137-138 | "most specific skill", "fall back" | Giữ, rút câu |
| 182 | "Do not message only to announce" | Không sửa (mục routing, request 2) |
| 183 | "each large enough" | Không sửa (mục routing, request 2) |

### `CLAUDE.md` template mới

Hai file (`templates/init-minimal/CLAUDE.md`, `templates/init/CLAUDE.md`) cùng khung, bản `--full` thêm mục trỏ tài liệu
mà `--full` dựng. Viết tiếng Việt; không từ viết hoa nhấn mạnh. Khung (≤ 35 dòng):

```
# CLAUDE.md

@AGENTS.md

Baseline chung ở `AGENTS.md` (aip init làm mới khối giữa marker). File này chỉ giữ quy ước riêng của project.

## Project
<một câu: project làm gì>

## Lệnh
- Build: <lệnh> · Test: <lệnh> · Lint: <lệnh>

## Quy ước riêng
- <luật cụ thể, kiểm được; cấm thì nêu cách thay, vd "route API mới đặt ở `src/api/handlers`, mỗi file một route">

## Tài liệu                         (chỉ bản --full)
- `project-knowledge/` (gồm `code-convention.md`), `docs/requests/<…>/plan.md`, `docs/decisions/`.

## Skill
- Nguyên tắc nền: skill `principles` (`core:principles`). Commit/push/branch/PR: skill `git-workflow` (`core:git-workflow`).
- Skill aip chưa có trong phiên → hỏi người dùng có muốn cài bằng `aip install` không, chưa đồng ý thì không cài.

## Đặt chỉ dẫn ở đâu
- Luật phải chặn được → hook PreToolUse (plugin `core` của aip), không viết lại ở đây.
- Claude Code nạp nối bốn nơi: managed policy (tổ chức), `~/.claude/CLAUDE.md` (mọi repo của bạn), file này (team,
  commit), `CLAUDE.local.md` (ghi chú riêng cho repo này; tự thêm vào `.gitignore`).
- `@import` chỉ để chia file: nội dung vẫn nạp lúc khởi động, không giảm context.

## Bảo trì
- Claude làm sai lặp lại → thêm một luật cụ thể vào "Quy ước riêng".
- Dòng không chỉ ra được lỗi nó ngăn → xoá; dòng `<…>` chưa điền → điền hoặc xoá. Giữ file ≤ 35 dòng.
```

Bỏ khỏi bản `--full` hiện tại: "Quy ước code (RÀNG BUỘC…)" (thay bằng dòng trỏ `code-convention.md`), "RANH GIỚI AN
TOÀN" (lặp baseline và hook), "Nguồn sự thật khi tài liệu lệch nhau" (đã có trong digest `principles` nhúng ở mọi skill),
đoạn onboarding 5 dòng (rút còn một bullet ở mục Skill). Pin `30-templates:85-100` (import `@AGENTS.md`, trỏ `principles`
và `git-workflow`, không còn câu duyệt diff cũ) vẫn thoả.

### Bảng pin

Pin đọc các template này; task hiện thực chạy chúng sau mỗi lần sửa. Đổi một pin phải ghi thêm dòng vào bảng này trước.

| Pin | Đọc gì | Thay đổi |
|---|---|---|
| `test/contract/30-templates.contract.mjs` | drift guard, comment policy, trần dòng, marker, dòng trỏ reference, `templates/init/CLAUDE.md` import + pointer | Đổi `MAX` 200 → 165; thêm khối kiểm AC1–AC6 |
| `test/content/48-ask-execution-mode.pin.mjs:168-173` | template == `AGENTS.md`, ≤ 200 dòng, cụm cấm | Không đổi (165 vẫn thoả) |
| `test/content/33-request-parts.pin.mjs:393-413` | template == `AGENTS.md`, token cấm | Không đổi |
| `test/content/29-permission-modes-docs.pin.mjs:16-22` | bullet chế độ quyền theo regex `- \*\*[^\n]*\n(?:  [^\n]*\n?)*` và từ khoá | Không đổi; bullet giữ `- **`, thụt 2 space, đủ từ khoá |
| `test/content/31-workflow-self-sufficient.pin.mjs:736-746` | `### Workflow defaults` (`workflow-feature`, `.aip/runs/<request>/<part>/progress.md`, `Keep the branch as-is`) và `each task ends with at least one commit` trong template | Không đổi; bullet duyệt diff giữ cụm đó |
| `test/content/23-agent-permissions.pin.mjs:9-14`, `25-parallel-agents-docs.pin.mjs:9-14` | vị trí `### Agents in CI`, dòng trỏ parallel | Không đổi |
| `test/content/18-superpowers-docs-standard.pin.mjs:78-86` | chuỗi trong Workflow defaults | Không đổi |
| `test/content/20-…`, `21-….pin.mjs` | mục Model and session routing | Không đổi (mục không sửa) |
| `test/contract/99-hook-popup.contract.mjs:474-475` | `8. ` trong `AGENTS.md` | Không đổi |
| `test/init.test.mjs:27-40,127-134` | file sinh ra == template, tập file `--full` | Không đổi (tên file giữ) |
| `test/managed-block.test.mjs`, `test/install.test.mjs` | merge khối với template | Không đổi |

### Contract mới

Thêm một khối vào `test/contract/30-templates.contract.mjs` (nơi đã kiểm template), gồm hàm đo dòng nhấn mạnh có ca âm
tính (AC3.1) và các kiểm AC1.1–AC6.1. Đây là contract định dạng và ngưỡng (tên file, mã hook, trần dòng), không ghim câu
văn: câu chữ đổi tự do miễn giữ cấu trúc.

### Phát hành

`AGENTS.template.md` thuộc `core`; `templates/` được ship trong các skill `*-init` (`backend-init`, `frontend-init`,
`data-oltp-init`, `data-olap-init`). Task cuối chạy `npm run build` rồi `node cli/lib/versions.mjs --lock`; lệnh này từ chối
khi nội dung đổi mà version chưa đổi, nên bump đúng các `.manifest.json` nó nêu (kể cả `data`, plugin draft vẫn được
build).

### Spec sống

Bước gộp spec của `plan-execution` (trước khi kết thúc nhánh) cập nhật `docs/specs/baseline/spec.md` (R9 đổi trần
200 → 165 và ngân sách tổ hợp, thêm R12, R13, thêm dòng Lịch sử) và `docs/specs/cli-wizard/spec.md` (thêm R10), rồi chạy
`check-request.mjs` (W10–W14).

### Thứ tự với request 2

Request 2 (`2026-12-04-aip-standardize`, nhánh `claude/jolly-shamir-6769c0`) sửa `core/agents/AGENTS.template.md` và
`AGENTS.md` (bảng model, finding prompt-audit). Request này chỉ có tài liệu cho tới khi request 2 merge vào `master`; nhánh
hiện thực cắt từ `master` sau merge đó. Plan viết ngay (dừng ở G2); task đầu của plan là cổng: kiểm request 2 đã merge
vào `master` (vd `git log master --oneline -- core/agents/AGENTS.template.md` có commit của request 2, hoặc request 2 ghi
`merged` ở `design.md`), chưa merge thì dừng và báo. Commit `master` lúc cắt nhánh là `<base>` của AC7.2.

## Ảnh hưởng spec
- baseline: đổi R5, đổi R8, đổi R9, thêm R12, thêm R13
- cli-wizard: thêm R10

(baseline/R5: rút bullet confined/open; R8: bỏ hai bullet trùng sang Safety và Testing; R9: trần 165 dòng và 11.000 ký tự cho template, ngân sách tổ hợp; R12: luật cứng có hook một dòng trỏ hook, cấm
kèm cách thay; R13: ngân sách nhấn mạnh ≤ 3 dòng mỗi tổ hợp. cli-wizard/R10: `CLAUDE.md` template ≤ 35 dòng có mục `## Đặt
chỉ dẫn ở đâu` và `## Bảo trì`.)

## Ngoài phạm vi và anti-goal
- Không thêm hook cho luật chưa có hook (`reset --hard`, migration, một lệnh mỗi lần gọi); có thể là request sau.
- Không để `aip init` ghi `.gitignore` hay tạo `CLAUDE.local.md`.
- Không sửa mục Model and session routing, `README*.md`, `CLAUDE.md` gốc của repo aip.
- Anti-goal: bỏ luật cứng khỏi khối baseline (Codex/Cursor/Antigravity mất ranh giới); nới trần dòng để nhét luật mới;
  ghim câu văn template bằng test ngoài các chuỗi đã có pin.

## Ràng buộc
- Giữ tên và thứ tự các mục `###` của template; `AGENTS.md` == template.
- Baseline viết tiếng Anh, `CLAUDE.md` template viết tiếng Việt có dấu.
- Không dùng HTML comment để giấu placeholder: [Unverified] chưa kiểm Claude Code có bỏ HTML comment khỏi context không.

## Kiểm thử
- AC1.1–AC6.1: contract mới trong `30-templates` (tầng thấp nhất đọc file; không cần chạy `aip init`). Builder check
  (2026-12-04) đo định nghĩa nhấn mạnh trên template hiện tại ra 8 dòng; khung `CLAUDE.md` thử 31 dòng, 1.258 ký tự.
- AC4.2: review task hiện thực đối chiếu bảng "Dòng mơ hồ".
- AC7.1: `npm test`. AC7.2: `git diff` trên khoảng mục routing, ghi lệnh và kết quả vào báo cáo task.
- AC7.3: `node cli/lib/versions.mjs --lock` + `60-versions`.

## Để builder quyết
- Câu chữ cuối cùng của từng mục, miễn qua AC và bảng pin.
- Gộp Comments/Testing thế nào để vừa ngân sách.

## Rủi ro và câu hỏi mở
- Request 2 sửa cùng file; nếu nó đổi mục Safety hay Comments, task hiện thực phải đọc lại bảng ngân sách và bảng pin.
- Rút Testing/Comments có thể làm mất luật mà project đích đang dựa vào; reviewer đối chiếu từng luật bị gộp.
- Tài liệu Claude Code không ghi phiên bản; nếu đường dẫn `CLAUDE.local.md` hay hành vi import đổi, AC5.1 cần sửa.
- Câu hỏi mở: ba luật nhấn mạnh ở trên có đúng là ba luật vi phạm gây hại nhất với bạn không?

## Quyết định khi thực thi
- Request `2026-12-04-aip-standardize` đã dùng `baseline/R10` và `R11`, nên luật mới của request này là `baseline/R12` và `R13`.
- Spec sống `baseline/R5` và `R8` cũng đổi theo template mới (bullet confined/open rút gọn, hai bullet commit và full suite chuyển sang Safety và Testing).
- Câu mẫu của mục Safety trong design (push nhánh feature, H3 chặn) là ví dụ hướng; template dùng "work on a feature branch" và "H3 blocks or asks" sau review Task 2.
- Baseline đo được 10.998/11.000 ký tự: ký tự là ràng buộc chính, trần 165 dòng còn dư 15. Thêm câu vào baseline sau này phải cắt câu khác. Đo lại: `node test/validate.mjs --only 30-templates`.
