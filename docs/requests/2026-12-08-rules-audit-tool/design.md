# Thiết kế: phát hiện khối baseline cũ và công cụ đo tuân thủ rule
- Ngày: 2026-12-08
- Trạng thái: merged 679cee08
- Requirement: không có (AC nằm trong file này)

## Vấn đề và lý do

Báo cáo đo 24 project dùng aip (`.aip/runs/project-rules-audit/report.md`, mục 7) cho thấy chỉ 2/24 project có khối baseline khớp template hiện tại; 22/24 chạy với khối cũ hoặc không có khối, nên rule 8 chỉ nằm trong context của 81/212 phiên (38%). Template đổi thì project lệch mà không ai biết. Cũng theo báo cáo, các script đo là bản dùng một lần (đường dẫn cứng, heuristic rải rác), nên không đo lại được sau mỗi thay đổi rule.

Request này làm hai việc độc lập, theo thứ tự:

1. **Phần 1 (đề xuất 7).** Báo khi khối baseline trong `AGENTS.md` của project lệch template.
2. **Phần 2 (đề xuất 8).** `scripts/rules-audit.mjs`: công cụ chỉ đọc, chạy lại được, đo tuân thủ rule trên các project dùng aip.

## Quyết định đã chốt

Người dùng (phiên cha) giao hai phần, không đổi `core/agents/AGENTS.template.md`, `guard-bash.mjs`, `.claude/skills/aip-evolve/`, `evolution/`. Phiên cha cũng cho phép làm phần SessionStart nếu `git log master` cho thấy `session-start.mjs` chưa bị phiên khác sửa.

Kiểm tra lúc viết design: `git log master -- core/hooks/scripts/session-start.mjs` có commit mới nhất `36502b96` (đã nằm trong master, thuộc request khác đã merge); hai phiên đang chạy nhắm vào `AGENTS.template.md` và `guard-bash.mjs`, không phải `session-start.mjs`. Vì vậy phần SessionStart được làm. [Giả định] hai phiên kia không chạm thêm `session-start.mjs`; nếu chúng merge trước, plan Task 4 phải rebase lại.

## Thiết kế

### Phần 1 — phát hiện khối baseline cũ

**Hiện trạng đã đọc.** `aip check` đã so khối `AGENTS.md` với template ở `cli/lib/install.mjs` (`baselineWarnings`, dòng ~853–886) và in "AGENTS.md có khối baseline cũ — chạy "aip init" để làm mới."; đường `aip check` luôn chạy doctor (`cli/index.mjs`, nhánh check). Cái thiếu là (a) hàm so khối nằm lẫn trong `install.mjs` nên công cụ khác không dùng lại được, (b) SessionStart không nhắc gì, nên người dùng không bao giờ chạy `aip check`.

**Quyết định 1: không ghi băm hay phiên bản vào marker.** Đề xuất ban đầu là đổi marker `AI-ENGINEERING:BEGIN` thành có băm. Tôi chọn không làm vì:

- So thẳng nội dung khối (đã chuẩn hoá `\r\n`) với template cho kết quả giống hệt so băm, và khối cũ vốn khác template nên tự động bị coi là cũ, không cần thêm quy ước "không có băm thì cũ".
- Đổi marker buộc đổi `BEGIN`/`END` ở `managed-block.mjs`, `init.mjs`, `install.mjs`, test drift `AGENTS.md == template` (AC1.3 của `30-templates`) và mọi project đã init: rủi ro lớn hơn lợi ích. Giữ marker nguyên văn cũng thoả "không ghi ngoài vùng giữa hai marker" và "tương thích khối cũ" mà không cần code tương thích.
- Đánh đổi: không biết khối cũ hơn hay mới hơn bản đang cài (một project init bằng aip mới hơn plugin sẽ bị báo "lệch"). Thông điệp vì thế nói "khác bản của plugin core", không nói "cũ hơn".

**Quyết định 2: một hàm thuần dùng chung.** Thêm vào `cli/lib/managed-block.mjs`:

- `baselineStatus(agentsText, templateBlock)` → `'none'` (không có marker) | `'broken'` (marker hỏng) | `'current'` | `'stale'`. Chuẩn hoá `\r\n` hai phía.
- `baselineDigest(templateBlock)` → sha256 hex của khối chuẩn hoá (cho hook).

`install.mjs` `baselineWarnings` đổi sang gọi hàm này (hành vi `aip check` giữ nguyên chữ). `scripts/rules-audit.mjs` (Phần 2) cũng dùng nó để báo tình trạng từng project.

**Quyết định 3: SessionStart đọc băm do build sinh.** Hook phải đứng độc lập với `cli/` và không biết template (plugin chỉ có `hooks/`). Theo tiền lệ `hooks/scope-lock.json`, adapter Claude sinh thêm `plugins/core/hooks/baseline.json` = `{ "sha256": "<băm của khối template>" }`. `session-start.mjs`:

- chỉ chạy ở `startup`/`clear`/`compact` (như bootstrap), thuộc nhóm `bootstrapInject` (`bootstrapInject:false` tắt luôn dòng này, không thêm khoá cấu hình mới vì khoá mới kéo theo bảng trust 9+9 và `docs/aip-gate.md`);
- đọc `baseline.json` cạnh script và `AGENTS.md` ở gốc git của cwd (cwd nếu không có git); thiếu file nào, `AGENTS.md` là symlink/junction, không có marker, marker hỏng: im lặng (fail-open, không đoán);
- băm khối của project bằng cùng thuật toán (tách khối giữa marker, chuẩn hoá `\r\n`, sha256) và so; lệch thì thêm một dòng ≤ 220 ký tự: `aip: khối baseline trong AGENTS.md khác bản của plugin core; chạy "aip init" (nếu plugin cũ hơn, "aip update" trước).`
- dòng này đứng sau dòng báo mode, trừ vào ngân sách `MAX_TOTAL` như `modeNote`; không đụng `BOOTSTRAP` (vẫn ≤ 1200 ký tự). Không ghi file, không thêm lời gọi git (dùng `gitInfo` đã có).

Không làm: cảnh báo cho project **không có** khối (11/24 project chỉ nhận bootstrap, có project chủ ý không dùng `aip init`; báo mỗi phiên là phiền). Tình trạng "không có khối" vẫn hiện ở `rules-audit` và `aip check` nếu sau này cần.

### Phần 2 — `scripts/rules-audit.mjs`

Node thuần, không phụ thuộc, chỉ đọc; theo mẫu `scripts/ledger-metrics.mjs` (xuất hàm thuần, CLI sau `import.meta.url` guard). Chạy: `node scripts/rules-audit.mjs [--since <ngày|N>] [--project <đường dẫn>] [--anon] [--md] [--claude-dir <thư mục>]`.

**Tìm project.** Quét `<claude-dir>/projects/*/*.jsonl` (mặc định `~/.claude`; `--claude-dir` để test và máy khác). Gom theo `cwd` đọc từ transcript; `cwd` dạng `<gốc>/.claude/worktrees/<tên>` quy về `<gốc>` (worktree gom về project gốc). Một project được tính là "dùng aip" nếu còn trên đĩa, không nằm trong thư mục tạm/scratchpad, và (một phiên của nó trong 400 dòng đầu chứa dấu aip — bootstrap `AIP — quy tắc nền`/`using-aip`, `core:git-workflow`, marker `AI-ENGINEERING:BEGIN` — hoặc `AGENTS.md` có marker). `--project` bỏ bước dò, chỉ đo đường dẫn đó. `--since` dùng lại `parseSince` của `transcript-usage.mjs` (ngày `yyyy-mm-dd` hoặc N ngày), lọc theo mtime file; mặc định 30 ngày. File subagent (`<phiên>/subagents/*.jsonl`) được tính riêng là "subagent".

**Rule nào đã nạp.** Lấy từ các attachment `type:"instructions"` đầu phiên (nội dung `CLAUDE.md` + `@AGENTS.md` thực sự nạp). Rule 8 coi là đã nạp khi văn bản chứa một trong: `One Bash command per call`, `Một lệnh Bash`, `Không nối lệnh bằng`. [Giả định] Hai phiên khác đang sửa lời rule 8; danh sách mẫu này là chỗ duy nhất cần cập nhật nếu họ đổi câu.

**Chỉ số (tối thiểu, mỗi project và tổng):**

| Chỉ số | Cách đếm |
|---|---|
| `&&` | Lệnh `Bash` có `&&` sau khi bỏ chuỗi trong nháy và nội dung heredoc (regex, không parse shell); chia bốn ô: rule nạp/chưa nạp × phiên chính/subagent; giữ số lệnh và số có `&&` |
| Skill-first | Phiên chính có hành động (Edit/Write/MultiEdit/NotebookEdit hoặc `git commit` qua Bash): đạt nếu có tool_use `Skill` trước hành động đầu; in đạt/áp dụng |
| Trailer | `git log --since=<ngày> --author=<git user> --no-merges`, đếm commit có dòng bắt đầu bằng `Co-Authored-By:` (chỉ trailer thật), chia trước/sau ngày chốt hook `2026-11-24` như báo cáo; repo = project nếu có `.git`, ngược lại các thư mục con cấp 1–2 có `.git` |
| Baseline | Với `AGENTS.md` của project: `none` (không có `AGENTS.md`)/`no-block`/`broken`/`current`/`stale` (hàm `baselineStatus` của Phần 1 so với template của repo aip đang chạy script) và `CLAUDE.md` có import `@AGENTS.md` hay không (`importsAgentsMd`) |

`git log` lọc tác giả theo `git config user.name` của máy chạy (báo cáo gốc cứng một tên tác giả); `--author <tên>` ghi đè. Đây là chỗ khác báo cáo, nêu trong `--help`.

**Đầu ra.** JSON mặc định ra stdout (`{ window, projects:[…], totals }`); `--md` in bảng tiếng Việt cùng số liệu. `--anon` thay tên và đường dẫn project bằng `p1..pN` (đường dẫn, tên repo con và mọi chuỗi từ transcript không bao giờ vào đầu ra; đầu ra chỉ có số đếm, nhãn trạng thái và tên project/p-N). Không ghi file, không gọi mạng (không import `http`/`https`/`net`/`dns`), không sửa project; `git` chạy chỉ với `log`. Thiếu `~/.claude/projects` hoặc không có project: exit 1, lý do ra stderr.

**Heuristic và hạn chế (ghi trong `--help`, theo mục 6 của báo cáo):** `&&` không parse shell; skill-first đo ở mức phiên, chỉ phiên có hành động; "dùng aip" gồm cả project chỉ nhận bootstrap plugin; chỉ commit của một tác giả; rule 8 nhận diện bằng ba mẫu chữ; worktree gom theo `cwd`, hai project trùng tên khác đường dẫn tách riêng; tương quan chứ không phải thí nghiệm. Không đo ở bản này: commit trước khi gọi `core:git-workflow` (R2), push nhánh bảo vệ, file bí mật, `rm -rf`, test sau lần sửa cuối, ngôn ngữ. Không nối vào `aip-evolve`.

## Tiêu chí chấp nhận

### Phần 1
- [ ] **AC1.1** — Given khối của `AGENTS.md` khớp khối template (chênh `\r\n`/`\n` không đáng kể), khối khác template (kể cả khối cũ thiếu rule 8), không có marker, và marker hỏng (thiếu `END`) When gọi `baselineStatus` Then lần lượt `current`, `stale`, `none`, `broken`.
- [ ] **AC1.2** — Given `aip check` ở project có khối cũ When chạy Then vẫn in đúng câu cảnh báo cũ, và `install.mjs` không còn so khối bằng mã riêng (dùng `baselineStatus`).
- [ ] **AC1.3** — Given `node cli/build.mjs --target claude` When xong Then `build/claude/plugins/core/hooks/baseline.json` có `sha256` bằng `baselineDigest` của khối `core/agents/AGENTS.template.md`.
- [ ] **AC1.4** — Given phiên `startup`, `clear` hoặc `compact` ở project có `AGENTS.md` mang khối khác `baseline.json` When SessionStart chạy Then `additionalContext` có đúng một dòng chứa `aip init`, ≤ 220 ký tự, đứng trước `BOOTSTRAP`.
- [ ] **AC1.5** — Given khối khớp, hoặc không có khối, hoặc marker hỏng, hoặc `AGENTS.md` là symlink, hoặc không có `AGENTS.md`, hoặc thiếu `baseline.json`, hoặc `bootstrapInject:false`, hoặc source `resume` When SessionStart chạy Then không có dòng baseline và đầu ra y hệt trước thay đổi.
- [ ] **AC1.6** — Given `aip init` chạy trên project chưa có `AGENTS.md` và trên project có khối cũ When xong Then marker trong file giữ nguyên văn `<!-- AI-ENGINEERING:BEGIN AGENTS_BASELINE -->`/`END`, và phần ngoài hai marker không đổi byte (test `init.test.mjs`/`managed-block.test.mjs` hiện có vẫn xanh, không sửa kỳ vọng).

### Phần 2
- [ ] **AC2.1** — Given fixture gồm phiên chính và subagent, trong đó rule 8 nạp ở một phiên và không nạp ở phiên kia, có lệnh `&&` thật, `&&` trong chuỗi nháy và `&&` trong heredoc When chạy Then bốn ô đếm khớp số đã biết và `&&` trong nháy/heredoc không tính.
- [ ] **AC2.2** — Given ba phiên: Skill trước Edit, Edit trước Skill, và phiên chỉ đọc When chạy Then đạt/áp dụng = 1/2 (phiên chỉ đọc không áp dụng).
- [ ] **AC2.3** — Given repo git fixture có commit trailer `Co-Authored-By:` thật, commit nhắc chữ này giữa thân và commit sạch, với ngày trước và sau 2026-11-24 When chạy Then chỉ trailer thật được đếm, đúng bên trước/sau.
- [ ] **AC2.4** — Given project fixture lần lượt có khối khớp/cũ/không khối/không `AGENTS.md`, có và không import `@AGENTS.md` When chạy Then trạng thái baseline và cờ import đúng.
- [ ] **AC2.5** — Given hai thư mục transcript, một là worktree `…/.claude/worktrees/x` của project A When chạy Then số phiên gom về A; `--project` chỉ đo project đó; `--since` bỏ transcript cũ hơn mốc; `--anon` làm đầu ra không chứa tên hay đường dẫn project nào (kiểm bằng tìm chuỗi trên toàn bộ stdout JSON và `--md`).
- [ ] **AC2.6** — Given cây fixture (project + `.claude`) When chạy mọi chế độ Then băm toàn bộ cây trước và sau bằng nhau, và mã nguồn script không import `node:http`, `node:https`, `node:net`, `node:dns` và chỉ gọi `git` với `log`/`rev-parse`/`config`.
- [ ] **AC2.7** — Given `--help` When in Then có đủ mục heuristic và hạn chế nêu ở trên; `--md` in bảng tiếng Việt có đủ bốn chỉ số.
- [ ] **AC2.8** — Given máy thật của người dùng When chạy `node scripts/rules-audit.mjs --md --since 2026-11-04` Then kết quả so với mục 7 báo cáo (số project dùng aip, `&&` nạp/chưa nạp, R8, tổng trailer) và chênh lệch được liệt kê trong báo cáo cuối; không gate cứng vì dữ liệu thật đổi theo thời gian.

## Ảnh hưởng spec

- install-lifecycle: thêm R14
- hooks-gates: thêm R26

(Phần 2 là công cụ đo của repo, không chiếu ra project, cùng loại với `scripts/routing-score.mjs` và `ledger-metrics.mjs` chưa có spec: không ghi R mới.)

## Ngoài phạm vi và anti-goal

- Không sửa `core/agents/AGENTS.template.md`, `guard-bash.mjs`, `.claude/skills/aip-evolve/`, `evolution/`.
- Không đổi marker, không thêm băm vào `AGENTS.md`; không cảnh báo project thiếu khối; không thêm khoá `aip-gate.json`.
- Không tự chạy `aip init` ở bất kỳ project nào, không sửa project nào.
- Không đo thêm R2, push, file bí mật, `rm -rf`, test sau lần sửa, ngôn ngữ; không nối vào `aip-evolve`; không gửi dữ liệu ra ngoài.

## Ràng buộc

- Pure ESM, zero dependency, UTF-8 không BOM, LF; hook fail-open, không ghi file, không thêm tiến trình.
- Nội dung chiếu ra đổi (adapter, hook) thì bump `core/.manifest.json` rồi `node cli/lib/versions.mjs --lock`. Công cụ `scripts/` và test không chiếu ra.
- `npm test` phải gồm test mới: thêm vào chuỗi `test` của `package.json` và danh sách lệnh trong `CLAUDE.md`/README nếu liệt kê.
- Mỗi lệnh Bash một lệnh; commit qua `core:git-workflow`; không push, không merge.

## Kiểm thử

| AC | Tầng |
|---|---|
| AC1.1, AC1.6 | `test/managed-block.test.mjs` (hàm thuần), `test/init.test.mjs` (giữ nguyên) |
| AC1.2 | `test/install.test.mjs` (đã có ca `check` khối cũ; thêm khẳng định nếu thiếu) |
| AC1.3 | `test/contract/20-build…` hoặc contract hook mới, trên `build/` |
| AC1.4, AC1.5 | `test/contract/90-hooks.contract.mjs` (gọi `decide` với deps tiêm) |
| AC2.1–AC2.7 | `test/rules-audit.test.mjs` mới với fixture nhỏ dựng trong thư mục tạm bằng Node `fs`; xoá bằng `fs.rmSync` |
| AC2.8 | chạy tay, ghi vào báo cáo cuối |

## Để builder quyết

- Vị trí đặt `baselineDigest` (thêm vào `managed-block.mjs` hay riêng) miễn hook không import `cli/`.
- Tên cờ ghi đè tác giả git và cách đọc `git config user.name`.
- Định dạng cột bảng `--md`.

## Rủi ro và câu hỏi mở

- **Xung đột bump:** hai phiên kia cũng sửa nội dung chiếu ra của `core`, nên `core/.manifest.json` và `plugins/_versions.lock.json` sẽ xung đột khi người dùng merge; cách xử lý: merge xong bump và `--lock` lại.
- **Baseline đỏ có sẵn:** `npm test` trên master ở worktree này đỏ một ca, `P4e AC1.3: Grep glob bí mật phụ thuộc full hiệu lực` (11723 pass, 1 fail), nằm ngoài các file của request này. [Inference] nguyên nhân là `.claude/aip-gate.json` ở repo chính bật mode `confined`/`open` (ghi chú trong memory về test hook đỏ ở repo chính); tôi chưa xác nhận. Plan coi ca này là mốc nền, không sửa.
- **Báo sai "lệch":** project init bằng aip mới hơn plugin sẽ bị báo lệch; thông điệp đã nêu "nếu plugin cũ hơn thì `aip update`". Chấp nhận.
- **Tốc độ `rules-audit`:** đọc toàn bộ transcript (hàng trăm MB), từng file một vào bộ nhớ (không stream); `--since` mặc định 30 ngày giữ thời gian chạy hợp lý. Chưa đo trên máy thật; AC2.8 sẽ ghi thời gian.
- **Câu hỏi cho người duyệt (G1):** có đồng ý bỏ ý tưởng "ghi băm vào marker" và giữ so nội dung như trên không? Nếu muốn phiên bản trong marker để biết khối cũ hơn hay mới hơn, Phần 1 tăng cỡ (đổi marker ở 4 nơi, test drift).

## Kết quả kiểm tay AC2.8

- Ngày chạy: 2026-12-08, máy của người dùng (Windows), nhánh `feature/rules-audit-tool`.
- Lệnh: `node scripts/rules-audit.mjs --md --since 2026-11-04 --anon` (và bản JSON cùng tham số). Thời gian chạy khoảng 24–27 giây mỗi lần, exit 0.
- Nguồn so: mục 7 của báo cáo `.aip/runs/project-rules-audit/report.md` (cửa sổ 2026-11-04 → 12-08, 24 project).
- Không đưa tên hay đường dẫn project vào file này. Số của công cụ lấy từ lần chạy sau khi sửa hai lỗi bên dưới; số của phiên đang chạy (phiên này) tăng nhẹ giữa các lần chạy, nên con số thứ ba trở đi có thể lệch vài đơn vị so với lần chạy khác.

### Hai lỗi lộ ra ở lần chạy thật đầu tiên (đã sửa, commit `e6796d65` test đỏ rồi `1ce7e488`)

| Triệu chứng lần 1 | Nguyên nhân | Sửa |
|---|---|---|
| 42 project thay vì khoảng 24 | Subagent chạy ở thư mục con hoặc repo con có `cwd` khác phiên cha, nên mỗi thư mục thành một project 0 phiên chính | `discoverProjects` lấy `cwd` của file subagent từ phiên cha |
| Tổng trailer trước 11-24 là 44 thay vì 31 | Project cha không có `.git` quét repo con, repo con lại là project riêng nên bị đếm hai lần (báo cáo gốc đã ghi tay "không cộng dồn") | `audit` gán repo cho project sâu nhất, đếm một lần |

### So sánh sau khi sửa

| Chỉ số | Mục 7 báo cáo | Công cụ | Chênh lệch và lý do |
|---|---|---|---|
| Số project dùng aip | 24 | 26 | +2: hai thư mục scratch mỗi thư mục 1 phiên chính, báo cáo gốc không có. [Inference] báo cáo lọc tay thư mục scratch; công cụ chỉ loại thư mục tạm của hệ điều hành và đường dẫn có `scratchpad`. 24 project còn lại khớp theo tên với danh sách ở 7.1 |
| Phiên chính | 212 | 220 | +8: 2 từ hai thư mục scratch; 3 ở project của repo này (79 so với 76); +1 ở mỗi trong ba project khác (đối chiếu theo từng project với mục 7.2). Phần phiên phát sinh sau lúc đo báo cáo [Inference], chưa quy đủ từng phiên |
| Rule 8 đã nạp, phiên chính | 81/212 (38%) | 86/220 (39,1%) | Cùng mức; chênh theo số phiên thêm |
| `&&`, rule nạp, phiên chính | 3238/10546 (31%) | 3482/11557 (30,1%) | Cùng mức |
| `&&`, rule chưa nạp, phiên chính | 3497/6277 (56%) | 5483/8873 (61,8%) | **Chênh lớn** (+1986 lệnh chứa `&&`, +2596 tổng lệnh, +6 điểm). Nguyên nhân do reviewer Task 7 tìm ra và đối chiếu trên ba project, tôi chưa tự kiểm lại: `--since` lọc file transcript theo mtime, còn báo cáo gốc đếm theo timestamp của từng sự kiện; file có mtime sau 2026-11-04 nhưng nội dung từ trước đó vẫn bị công cụ đếm. Ba project đối chiếu: lệnh Bash có timestamp từ 2026-11-04 khớp đúng mẫu số của mục 7.2 (189, 179, 58), không lọc timestamp thì khớp công cụ (1318, 723, 90). Hai thư mục scratch đóng góp 0 lệnh nên không phải nguyên nhân |
| `&&`, rule nạp, subagent | 3939/7494 (53%) | 3995/7722 (51,7%) | Cùng mức |
| `&&`, rule chưa nạp, subagent | 5942/8317 (71%) | 6471/9031 (71,7%) | Cùng mức |
| Skill-first, đạt/áp dụng | 92/152 (61%) | 108/188 (57,4%) | Số phiên áp dụng 188 so với 152. Cùng nguyên nhân cửa sổ mtime của hàng `&&` (reviewer đối chiếu: số phiên chính bằng nhau nhưng số phiên có hành động trong cửa sổ khác, ví dụ 8 so với 3 ở một project). Khác biệt định nghĩa hành động (`MultiEdit`, `NotebookEdit`, Bash `git commit`) [Inference] không phải nguyên nhân chính |
| Trailer `Co-Authored-By` trước 11-24 | 31 | 31 | Khớp (sau khi sửa đếm đôi) |
| Trailer từ 11-24 | 0 | 0 | Khớp |
| Commit của tác giả trong cửa sổ | 1439 ("commit của phiên chính") | 2213 | Khác định nghĩa: công cụ đếm mọi commit không-merge của tác giả trên nhánh đang checkout của các repo thuộc project, báo cáo gốc đếm commit của phiên chính. Không so được |
| Baseline `current` | 2 (repo này và một project khác) | 1 | Repo này chuyển từ `current` sang `stale` giữa hai lần chạy của tôi: `AGENTS.md` ở master đổi lúc 10:09 hôm nay (commit `1a830b8e`, [Unverified] do phiên khác), còn công cụ so với template của checkout đang chạy script (nhánh này cắt trước commit đó). Công cụ đúng với định nghĩa; số của báo cáo là trước thay đổi |
| Baseline `stale` | 9 (4 có rule 8 + 5 chưa có) | 10 | +1 là repo này (xem trên); 9 còn lại khớp |
| Baseline `no-block` | 2 | 2 | Khớp |
| Baseline `no-agents` | 11 | 13 | +2 là hai thư mục scratch |

### Điều chưa kiểm

- Các hàng `&&` chưa nạp và skill-first của công cụ không so trực tiếp được với mục 7 vì cửa sổ `--since` theo mtime file so với timestamp sự kiện; có nên lọc theo timestamp sự kiện là quyết định của người duyệt (design nêu mtime là thiết kế, `--help` đã ghi).
- Bảng baseline là số tại thời điểm chạy: sau đó nhiều project được `aip init` hàng loạt (reviewer thấy `stale` lên 23 lúc chạy lại), không phải do công cụ, [Inference] do phiên hoặc người dùng khác.
- Không so được các chỉ số R2, R4, R6 vì công cụ không đo (đã ghi trong `--help`).
- Chưa chạy trên Linux hoặc macOS.

## Minor còn mở

- Guard CLI không qua realpath, ký tự U+FEFF thô trong `session-start.mjs` (đã sửa d110df1e).

## Minor đã phân loại (2026-12-08)
- `--since` lọc theo mtime file, không theo timestamp sự kiện, nên hàng `&&` chưa nạp và skill-first lệch mục 7; có đổi sang timestamp sự kiện hay không là quyết định của người duyệt — review cuối — gộp follow-up F6 (rules-audit: `--since` theo timestamp sự kiện, tác giả, timeout, UNC, session-start, bảng `--md`)
- Thiếu `git config user.name` thì trailer và commit đếm mọi tác giả mà báo cáo không ghi tác giả đã dùng — task 6, review cuối — gộp follow-up F6 (rules-audit: `--since` theo timestamp sự kiện, tác giả, timeout, UNC, session-start, bảng `--md`)
- `git log` chưa có timeout; lỗi đọc file hoặc repo bị nuốt, báo cáo không đếm số file hay repo bị bỏ — review cuối — gộp follow-up F6 (rules-audit: `--since` theo timestamp sự kiện, tác giả, timeout, UNC, session-start, bảng `--md`)
- cwd đọc từ transcript chưa kiểm là đường dẫn tuyệt đối cục bộ (UNC trên Windows); `--help` chưa ghi giả định transcript tin cậy — review cuối — gộp follow-up F6 (rules-audit: `--since` theo timestamp sự kiện, tác giả, timeout, UNC, session-start, bảng `--md`)
- `install.mjs` `baselineWarnings` tính template trước khi cần, `aip check` ném nếu template hỏng — task 1 — gộp follow-up F6 (rules-audit: `--since` theo timestamp sự kiện, tác giả, timeout, UNC, session-start, bảng `--md`)
- Hook `session-start` tìm `AGENTS.md` ở gốc git thay vì thử `cwd` trước, và chưa giới hạn kích thước file — task 3, review cuối — gộp follow-up F6 (rules-audit: `--since` theo timestamp sự kiện, tác giả, timeout, UNC, session-start, bảng `--md`)
- Thiếu test: thứ tự `modeNote` rồi dòng nhắc baseline rồi bootstrap, chạy process hook đã build, `--author` có ký tự đặc biệt, `--since` quá lớn, heredoc cụt hoặc CRLF — task 3, 4, 5, 6 — bỏ: bổ sung độ phủ
- `adapters/claude/adapter.mjs` suy đường dẫn template từ `hooksDir/../agents` — task 2 — bỏ: nit
- Tên project có `|` làm vỡ bảng `--md`; `HEREDOC_RE` có thể chậm với lệnh rất dài — task 6 — gộp follow-up F6 (rules-audit: `--since` theo timestamp sự kiện, tác giả, timeout, UNC, session-start, bảng `--md`)
