# Thiết kế: Bắt tín hiệu lỗi lúc agent đang chạy làm nguồn cho evol
- Ngày: 2026-12-08
- Trạng thái: merged 2931a4b6
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do
Vòng evol chấm lỗi của aip một lần, ở cuối request, từ diff, ledger và kết quả kiểm. Transcript của phiên không nằm trong
đầu vào, nên ba loại khoảnh khắc mất hẳn: người dùng ngắt agent, người dùng từ chối một lần gọi tool, người dùng gõ câu
sửa, và agent tự nhận sai. Các khoảnh khắc này đã nằm sẵn trong transcript Claude Code (`~/.claude/projects/<mã hoá>/*.jsonl`).
Thiết kế này lấy chúng vào bước tự rà soát mà không thêm hook, không đổi cấu hình, và không chép transcript vào repo.

## Quyết định đã chốt
Từ brief đã duyệt (`brief.md`, Quyết định của agent) và từ người dùng ở bước làm rõ:
- Hướng A: script chỉ đọc lọc transcript của các phiên thuộc request tại bước tự rà soát; grader chấm thành `origin: runtime`; G3 xác nhận.
  Không hook `UserPromptSubmit`/`PostToolUse`, không OTel, chỉ Claude Code, không quét transcript ngoài request.
- Tín hiệu: ngắt (kèm prompt kế tiếp), từ chối tool (chỉ `user-rejected`), câu sửa (heuristic tiếng Việt và tiếng Anh), agent tự nhận sai.
- Đầu ra: incident trong `evol.jsonl`, không có file riêng. Danh sách ứng viên chỉ ở file tạm ngoài repo, xoá sau khi chấm.
- Vị trí script: `core/skills/plan-execution/scripts/`.
- Dòng `Sự cố:` do agent ghi trong `plan-execution` (task loop và inline), không ở skill khác.
- Trần: 300 ký tự mỗi trích đoạn, 50 tín hiệu mỗi request, ưu tiên từ chối và ngắt trước câu sửa.
- Lọc bí mật (token, JWT, `password=`, khoá riêng, IP) nằm trong phạm vi: trên trích đoạn trước khi tới grader, và `evol.mjs validate`
  từ chối `evidence`/`proposal` khớp mẫu.
- Cỡ dự án: `requirement.md` + `design.md`. Một plan tuần tự, không chia part.

### Thay đổi so với brief: ghép phiên theo nhánh trước, đường dẫn sau
Brief ghép phiên theo đường dẫn `docs/requests/<request>` hoặc `.aip/runs/<request>` trong transcript, và viết rằng tên nhánh
worktree "không chứa slug (vd `claude/<tên ngẫu nhiên>`)". Đếm cấu trúc trên transcript thật của repo aip (chỉ đếm giá trị `gitBranch`,
không đọc nội dung) cho thấy:
- `feature/<slug>`, `fix/<slug>` và `worktree-<slug>-p<nn>` có mặt rõ (vd `feature/aip-evolution-loop` ~2.5 nghìn dòng,
  `fix/fe-ui-inventory-minors` ~240 dòng, `worktree-eval-baseline-p03` ~60 dòng);
- trong 12 nhóm nhánh đầu có tiền tố `worktree-`, `fix/` hoặc `claude/`, không thấy nhóm `claude/`.
Vì vậy ghép theo `gitBranch` trước, đường dẫn sau. Đây là quyết định đổi so với brief, dựa trên dữ liệu thật.

## Quyết định của agent
1. **Không ADR.** Thay đổi không đổi kiến trúc: một script đọc mới, một giá trị enum mới (`origin: runtime`), một lệnh đọc ledger mới.
   Quyết định ghép theo nhánh được ghi ở đây, không tách thành ADR.
2. **Script là một file `runtime-signals.mjs`, lọc bí mật là file riêng `secret-scrub.mjs` trong cùng thư mục.** Lý do: `evol.mjs` cần
   cùng bộ mẫu để `validate` từ chối `evidence`/`proposal`; một nguồn tránh hai bản lệch nhau (cùng cách `workspace.mjs` được dùng chung).
3. **Chỉ đọc phiên chính cho ngắt, từ chối và câu sửa.** Dòng `type: user` trong subagent là prompt do phiên cha giao, nên
   chứa câu kiểu "sai rồi" mà không phải người dùng gõ. Câu tự nhận sai đọc cả subagent.
4. **Chỉ đọc dòng `type: user` và `type: assistant`.** Các loại `attachment`, `api-request-blob`, `api-request-shape` chứa lại system
   prompt và request cũ; grep chuỗi thô đếm thừa (brief: 276 khớp so với 13 từ chối thật).
5. **Thứ tự ưu tiên khi cắt trần 50:** `user-rejected` > `interrupt` > `self-admit` > `correction`; trong cùng nhóm giữ thứ tự thời gian.
   Đặt `self-admit` trước `correction` vì câu tự nhận sai là dấu hiệu chắc hơn heuristic câu sửa. [giả định]
6. **Tool trong tín hiệu từ chối chỉ lấy tên**, không lấy tham số (`input`): tham số của `Bash` hay `Edit` có thể chứa bí mật.
7. **Ngắt không có prompt kế tiếp** thì `nextPrompt: null`; grader vẫn nhận tín hiệu, nhưng không phân biệt được ngắt do bất mãn hay do đổi ý.
8. **Lỗi của model không thành sự cố aip.** Grader chỉ ghi incident khi nêu được `cause.id` và chỗ trong artifact; không nêu được thì vào `declined_to_judge`.
9. **Không thêm loại vào `evol-taxonomy.json`.** Không có bằng chứng từ transcript thật cho loại mới; `origin: runtime` không ép loại (theo brief).
10. **`evidence` vẫn ≤ 200 ký tự, không backtick, không xuống dòng** (như hiện có); nhóm mẫu bí mật chắc chắn được kiểm thêm cho `evidence` và `proposal`.

### Quyết định sau builder check (session chính, dựa trên đếm cấu trúc transcript thật)
11. **Dòng ngắt đi kèm từ chối không là tín hiệu riêng.** Trên transcript thật, 10/13 lần `user-rejected` có ngay sau đó dòng `[Request interrupted by user for tool use]`, và cả 10 dòng "for tool use" đều thuộc loại này. Ngắt thật là dòng `[Request interrupted by user]` (34 dòng). `scan` bỏ dòng "for tool use" đứng ngay sau một `user-rejected`; `nextPrompt` của lần từ chối là dòng user text đầu tiên sau đó.
12. **Một dòng user text chỉ được dùng một lần.** Dòng đã làm `nextPrompt` của ngắt hoặc từ chối thì không xét lại thành `correction`.
13. **Ghép theo `gitBranch` của từng dòng, không theo cả phiên.** 35/731 phiên đổi nhánh giữa chừng. Dòng có nhánh khớp request thì lấy; dòng có nhánh thuộc request khác (`feature/`, `fix/`, `worktree-…-p<nn>` khác slug) thì bỏ; dòng ở nhánh khác (vd `master`) chỉ lấy khi phiên đó có nhắc đường dẫn request.
   *Bổ sung 2026-12-17 ([runtime-signals-branch-match](../2026-12-17-runtime-signals-branch-match/brief.md)):* project không đặt nhánh theo mẫu aip (`refactor/*`, `claude/*`, `chore/*`) chỉ còn đường nhắc đường dẫn nên quét ra 0 tín hiệu. Nhánh của request còn có thể khai tường minh: cờ `--branch <tên>` (lặp được, tên đúng chữ, không glob) và dòng `Trạng thái: in-progress — nhánh <b>` của `design.md`; hai nguồn hợp lại. Dòng có `gitBranch` khớp một nhánh khai tường minh thì lấy dù phiên không nhắc đường dẫn. Nhánh bảo vệ `master`, `main`, `develop`, `HEAD` không bao giờ thành nhánh khai tường minh: truyền qua `--branch` vẫn đi đường nhắc đường dẫn và lọc ngày. Request đã `merged` không còn tên nhánh trong `design.md`, nên phải truyền `--branch` tay.
14. **Lọc ngày chỉ áp cho ghép theo đường dẫn.** Thư mục bugfix `-fix-` được tạo ở cuối Bước 9, nên ngày trong tên là ngày kết thúc; ghép theo nhánh không lọc ngày. *Bổ sung 2026-12-17:* nhánh khai tường minh (cờ hoặc `design.md`) cũng được tính là ghép theo nhánh nên không lọc ngày.
15. **Thư mục transcript chọn theo tiền tố mã hoá của gốc repo chính** (`<mã>` và `<mã>--claude-worktrees-*`), không theo `git worktree list`, để worktree đã bị dọn trước tự rà soát vẫn được đọc. Gốc repo chính lấy như `workspace.mjs`. *Bổ sung 2026-12-17:* project là thư mục con của repo git (vd `repo-git/project-con`) có transcript ở thư mục mã hoá theo đường dẫn con (`…-repo-git-project-con`, `…-repo-git-project-con--claude-worktrees-*`), nên chỉ thử gốc git thì ra 0 phiên. `scan` thử thêm gốc project (cha của `docs/requests/<request>`) và mọi thư mục tổ tiên của nó tới gốc git, rồi gộp các thư mục khớp tiền tố (mỗi thư mục chỉ đọc một lần). Project nằm đúng ở gốc git thì chỉ còn một gốc, kết quả không đổi; `<requestDir>` không có dạng `docs/requests/<request>` thì chỉ dùng gốc git. Vẫn chỉ so tên thư mục trong `~/.claude/projects`, không đọc gì ngoài đó.
16. **`--out` bị từ chối khi nằm dưới git root của cwd hoặc gốc repo chính**, so sau `realpath` của thư mục cha.
17. **`validate` chỉ dùng nhóm mẫu chắc chắn** (khối khoá riêng, JWT, `Bearer`, gán khoá, tiền tố token, URL có mật khẩu). IPv4 và chuỗi dài lẫn chữ số chỉ dùng để lọc trích đoạn, vì chúng khớp mã commit, UUID, số phiên bản; nếu `validate` dùng thì `append` có thể bị chặn sau khi người dùng đã duyệt G3. `secret-scrub.mjs` xuất hai nhóm (`STRICT`, `BROAD`).
18. **`self-admit` chỉ đọc khối `text` của assistant**, không đọc `thinking`.
19. **Tiền tố `Sự cố:` so sau chuẩn hoá NFC** ở `--incidents` và `parseLedger`.
20. **Hành vi model đọc `self-review.md`** (xoá file tạm, 0 phiên thì không incident runtime) chỉ khoá bằng pin văn bản; không thêm eval ở request này.

## Thiết kế

### Luồng ở bước tự rà soát (`self-review.md`, bước 5)
1. Chạy `scan` của `runtime-signals.mjs` trên thư mục request, ghi ra file tạm trong `os.tmpdir()`.
2. Chạy `ledger.mjs <requestDir> --incidents` để lấy dòng `Sự cố:`.
3. Subagent grader (`aip-grader.md`) nhận thêm hai đầu vào mới ở các bước đầu của prompt: tín hiệu runtime và dòng `Sự cố:`.
4. Xoá file tạm sau khi grader trả kết quả, kể cả khi lỗi.
5. Thẻ G3 ghi số phiên ghép và số tín hiệu; 0 phiên thì ghi "không tìm thấy transcript". Không chặn merge.

Bước này không đổi số bước của `finish.md` và `self-review.md`; nằm trong bước 5 (chấm lỗi) có sẵn.

### Script `runtime-signals.mjs`
Cách dùng:
```bash
node <thư mục plan-execution>/scripts/runtime-signals.mjs scan <requestDir> [--claude-dir <dir>] [--out <file>] [--branch <tên>]...
```
- `<requestDir>`: `docs/requests/<yyyy-mm-dd>-<slug>` hoặc `…-fix-<slug>`.
- `--branch`: tên nhánh của request ngoài mẫu `feature/`, `fix/`, `worktree-…-p<nn>`; lặp được, đúng chữ (Quyết định 13).
- `--claude-dir`: mặc định `CLAUDE_CONFIG_DIR` hoặc `~/.claude`.
- `--out`: ghi JSON vào file; từ chối (exit 2) nếu đường dẫn nằm trong cây làm việc của repo. Không có `--out` thì in ra stdout.
- Thoát 0 khi chạy xong, kể cả 0 phiên hay lỗi đọc một file (ghi vào `note`); thoát 2 khi sai cách dùng.

Đầu ra:
```json
{"request":"2026-12-08-runtime-signal-capture","sessions":3,"skippedLines":0,"droppedCount":0,"truncated":false,
 "note":null,
 "signals":[{"kind":"interrupt","timestamp":"…","sessionId":"…","sidechain":false,"tool":null,
             "excerpt":"…≤300…","nextPrompt":"…≤300… | null"}]}
```
`kind` ∈ `user-rejected | interrupt | self-admit | correction`. Không có trường nào chứa thân message gốc ngoài `excerpt`/`nextPrompt`.

### Đọc transcript
- Thư mục: `<claudeDir>/projects/<mã>/<sessionId>.jsonl` và `<sessionId>/subagents/*.jsonl` (`isSidechain: true`), theo `rules-audit.mjs`
  (không import, chỉ mượn cách duyệt).
- Mã hoá cwd: thay mọi ký tự không phải chữ/số bằng `-`. Đã kiểm trên tên thư mục thật: `E:\Mine\AI\ai-engineering-platform\.claude\worktrees\brave-mendeleev-bc8981`
  → `E--Mine-AI-ai-engineering-platform--claude-worktrees-brave-mendeleev-bc8981`. [Inference] quy tắc đúng cho mọi ký tự, mới khớp hai mẫu.
- Gốc repo chính lấy như `workspace.mjs`; đọc mọi thư mục `projects/<mã gốc>` và `projects/<mã gốc>--claude-worktrees-*` (Quyết định 15).
- Dòng hỏng JSON bỏ qua và cộng `skippedLines`.
- Trường đã kiểm trên một dòng thật (chỉ khoá, không nội dung): `type`, `sessionId`, `timestamp`, `cwd`, `gitBranch`, `isSidechain`, `uuid`,
  `parentUuid`, `promptId`, `toolUseResult`, `toolDenialKind`, `sourceToolAssistantUUID`, `message`. Dòng từ chối có `message.content[]`
  với `type: tool_result`, `is_error: true`.

### Tách tín hiệu
| Kind | Điều kiện | Phạm vi phiên |
|---|---|---|
| `user-rejected` | dòng `type: user` có `toolDenialKind === "user-rejected"`; `tool` lấy từ `tool_use` của assistant có `uuid` = `sourceToolAssistantUUID` | phiên chính |
| `interrupt` | dòng `type: user` có content text (chuỗi hoặc khối `text`) bắt đầu `[Request interrupted by user`, trừ dòng `…for tool use]` đứng ngay sau một `user-rejected` (Quyết định 11); `nextPrompt` là dòng user text kế tiếp trong cùng file | phiên chính |
| `correction` | dòng `type: user` có text khớp mẫu câu sửa (VI và EN, bộ mẫu trong `runtime-signals.mjs`), không bắt đầu bằng `<` (tag hệ thống), và chưa được dùng làm `nextPrompt` (Quyết định 12) | phiên chính |
| `self-admit` | dòng `type: assistant`, khối `text` (không đọc `thinking`) khớp mẫu tự nhận sai (VI: `tôi nhầm`, `tôi đã sai`, `xin lỗi`; EN: `my mistake`, `I was wrong`, `I made an error`) | phiên chính và subagent |

Bỏ qua: `toolDenialKind` khác `user-rejected`; content chỉ là `tool_result` cho ngắt và câu sửa; dòng `attachment` và các dòng `api-request-*`.
[giả định] dòng có `isMeta: true` (nếu có) bị bỏ qua; chưa kiểm trường này có ở bản Claude Code nào.

### Ghép phiên với request
- Tên request → các nhánh ứng viên: slug = tên thư mục bỏ tiền tố ngày; nếu có `fix-` thì thêm slug bỏ `fix-`. Nhánh khớp: `feature/<slug>`, `fix/<slug>`, `worktree-<slug>-p<nn>`.
- Nhánh khai tường minh (Quyết định 13, bổ sung): cờ `--branch` và dòng `in-progress — nhánh <b>` của `design.md`, trừ nhánh bảo vệ; tính như nhánh ứng viên.
- Xét theo từng dòng (Quyết định 13): dòng có `gitBranch` khớp một nhánh ứng viên thì lấy; dòng có nhánh của request khác thì bỏ.
- Dòng có `gitBranch` không thuộc nhóm nhánh request nào (vd `master`) thì lấy nếu phiên đó có một dòng user text nhắc `docs/requests/<request>` hoặc `.aip/runs/<request>`.
- Lọc ngày chỉ cho ghép theo đường dẫn (Quyết định 14): `timestamp` của dòng ≥ `00:00Z` của ngày trong tên request. Không có giới hạn trên.
- Một phiên có thể đóng góp cho nhiều request (theo nhánh một, theo đường dẫn nhiều). [giả định] đúng với hành vi thực tế; hiện không đo.

### Lọc bí mật (`secret-scrub.mjs`)
Hàm `scrub(text)` trả chuỗi đã thay mẫu bằng `[đã lọc]`; hàm `findSecret(text)` trả tên mẫu đầu tiên khớp hoặc `null`.
| Mẫu | Ví dụ |
|---|---|
| Khối khoá riêng | `-----BEGIN [A-Z ]*PRIVATE KEY-----` khớp cả khối tới `-----END … PRIVATE KEY-----`, hoặc tới hết chuỗi khi bị cắt |
| JWT | `(?<![\w-])eyJ[\w-]{5,}\.[\w-]{5,}\.[\w-]{5,}` |
| Bearer | `Bearer\s+[\w.~+/=-]{8,}` |
| Gán khoá | `(password\|passwd\|pwd\|secret\|token\|api[_-]?key)["']?\s*[:=]\s*\S+` (không phân biệt hoa thường; bắt cả dạng JSON `"password": "…"`) |
| Tiền tố token | `\b((sk\|pk\|ghp\|gho\|ghs\|github_pat\|xox[abprs])[_-]\|AKIA\|AIza)[\w-]{8,}` |
| URL có thông tin đăng nhập | `://[^/\s:@]+:[^/\s@]+@` |
| IPv4 | `\b(\d{1,3}\.){3}\d{1,3}\b` |
| Chuỗi dài lẫn chữ và số | `\b(?=[\w-]*\d)(?=[\w-]*[A-Za-z])[\w-]{32,}\b` |

[giả định] bộ mẫu bắt được phần lớn bí mật thường gặp, nhưng không đầy đủ: mẫu khác (vd mật khẩu không có khoá, chuỗi base64 ngắn) có thể lọt.
[giả định] IPv4 bắt cả số phiên bản dạng `a.b.c.d`; chấp nhận vì thừa còn hơn thiếu. Rủi ro còn lại ghi ở mục Rủi ro.

Thứ tự: lọc trước khi cắt 300 ký tự (để một mẫu không bị cắt đôi làm lọt); sau khi lọc thì cắt; ký tự `…` ở cuối khi bị cắt.

### Trần
- Trích đoạn ≤ 300 ký tự (`excerpt`, `nextPrompt`).
- Tối đa 50 tín hiệu mỗi request. `droppedCount` = số tín hiệu ứng viên bị bỏ, `truncated` = `droppedCount > 0`.
- Thứ tự cắt như Quyết định 5.

### Dòng `Sự cố:` trong ledger
- Mẫu: `Sự cố: <mô tả ngắn> — <artifact> — <bước>` (ba phần cách bởi ` — `, giống dòng `Ruling:`).
- `ledger.mjs <plan.md|requestDir> --incidents` in các dòng `Sự cố:` của root và part (cùng cách `--rulings`), kèm cờ `thiếu phần` khi
  không đủ ba phần. Không ghi.
- `ledger.mjs <plan> "Sự cố: …"` ghi như mọi dòng ledger; không thêm kiểm dòng mới (đã đủ: `validateLine` hiện có).
- `measure` (`parseLedger`) không đếm dòng `Sự cố:`; test AC4.2 khoá điều này.
- Ghi vào `task-loop.md` và `inline.md` một dòng: khi agent tự nhận sai, ghi một dòng `Sự cố:` bằng `ledger.mjs`. Đây là văn bản skill, không có code kiểm;
  [Inference] tần suất ghi phụ thuộc agent tuân thủ, dựa trên mẫu quan sát của dòng `Ruling:`.

### Schema và validate (`evol.mjs`, `evol-schema.md`)
- `ORIGIN` thành `['grader', 'sweep', 'eval', 'runtime']`; `ORIGIN_CATEGORY` không đổi (runtime không ép loại).
- `checkIncident`: thêm bước `findSecret(evidence, STRICT)` và `findSecret(proposal, STRICT)` (Quyết định 17); khớp thì lỗi `incident: <trường> chứa mẫu bí mật (<tên mẫu>)`.
  Lỗi không lộ đoạn khớp (chỉ tên mẫu) để thông báo không mang bí mật ra terminal.
- `schema` vẫn 1, `taxonomy` vẫn 1.
- `evol-schema.md`: bảng `origin` thêm `runtime`; mục "Ràng buộc của validate" thêm mục bí mật.

### Grader và self-review
- `aip-grader.md`: thêm đầu vào "Tín hiệu runtime" và "Sự cố trong ledger", và quy tắc của Quyết định 8.
- `self-review.md`: bước 5 có thứ tự Luồng ở trên; mục "Sự cố tự động" nêu `origin: runtime` là nguồn từ chấm; bước bugfix nêu
  slug bỏ `fix-` ở ghép phiên (không tách đường riêng).
- Thẻ G3: một dòng về số phiên và số tín hiệu, không thêm câu hỏi.

## Ảnh hưởng spec
- evolution: thêm R6, đổi R1, đổi R2

Giải thích: R1 đổi vì bước 5 (chấm lỗi) có đầu vào mới và thẻ G3 có một dòng số liệu; R2 đổi vì `origin` có giá trị mới và `validate`
từ chối mẫu bí mật; R6 thêm mới cho việc lọc tín hiệu, ghép phiên, lọc bí mật và dòng `Sự cố:`. Năng lực `evolution` đã có spec, nên không cần tạo spec mới.

## Ngoài phạm vi và anti-goal
- Ngoài phạm vi: hook mới; OTel; provider khác Claude Code; quét transcript không thuộc request; tự ghi CLAUDE.md hay memory; bộ lọc bí mật ở
  `aip-evolve` (follow-up); loại mới trong bảng phân loại.
- Anti-goal: không chép transcript hay đoạn trích thô vào repo aip hoặc repo project; không gửi dữ liệu ra dịch vụ ngoài; không ghi gì khi
  người dùng chưa xác nhận ở G3; không để phần runtime chặn merge hay làm hỏng bước tự rà soát.
- Không chạm: `gate-stop.mjs`, `evol-remind.mjs`, `session-start.mjs`, `hooks.json`, `check-request.mjs`, `pack-guard`.

## Ràng buộc
- Ship trong core: `core/skills/plan-execution/scripts/` nằm trong gói npm; `pack-guard` không đổi.
- Projected content đổi → bump `core/.manifest.json` (hiện `1.43.3`, đọc lại lúc làm) và chạy `node cli/lib/versions.mjs --lock`
  sau `npm run build`. Không chạy trong giai đoạn spec.
- Thêm `node test/runtime-signals.test.mjs` vào chuỗi `npm test` trong `package.json`, sau `node test/rules-audit.test.mjs`.
- Zero-dep, chỉ Node built-in; không `import` từ `scripts/` ở gốc repo hay `cli/lib/` (không ship).
- Lệnh chạy một dòng, không `&&` trong hướng dẫn (rule 8 của `AGENTS.md`).

## Kiểm thử
| AC | Tầng và cách kiểm |
|---|---|
| AC1.1–AC1.6 | unit cho `scan` với fixture tổng hợp trong `test/fixtures/runtime-signals/` (phiên chính, subagent, dòng hỏng); không chép transcript thật |
| AC2.1–AC2.5 | unit cho ghép phiên với cây thư mục giả và `--claude-dir`; dùng seam nhận gốc repo chính, không gọi git thật trong test |
| AC3.1–AC3.2 | unit với fixture dài và 120 tín hiệu |
| AC3.3 | parametrized trên `secret-scrub.mjs` và `scan` |
| AC3.4 | unit cho `--out` (đường dẫn trong repo bị từ chối) và băm thư mục transcript trước/sau |
| AC4.1 | `ledger.mjs --incidents` với ledger tạm |
| AC4.2 | `test/evol.test.mjs`, so `measure` có và không có dòng `Sự cố:` |
| AC4.3, AC5.3, AC6.1, AC6.2 | pin nội dung trong `test/content/60-aip-evolution-loop.pin.mjs` |
| AC5.1, AC5.2 | `test/evol.test.mjs`, tham số hoá theo mẫu |
| AC6.3 | `scan` với 0 phiên (fixture) và pin mục bugfix |

Chạy: `node test/runtime-signals.test.mjs`, `node test/evol.test.mjs`, rồi `npm test` đầy đủ (trên clone sạch nếu có file cục bộ như `.claude/aip-gate.json` làm lệch).

## Để builder quyết
- Tên hàm seam cho gốc repo chính (tham số truyền vào thay vì gọi git trong test).
- Cách biểu diễn fixture (một file JSONL mỗi phiên, thư mục con `subagents/`).
- Có gộp `--incidents` vào `--rulings` hay tách lệnh riêng; design chọn tách cho đơn giản.
- Vị trí đoạn "bugfix" trong `self-review.md`.

## Rủi ro và câu hỏi mở
- **Heuristic câu sửa nhiễu (chưa đo).** [Unverified] tỉ lệ đúng của heuristic trên transcript thật chưa biết: AC1.3 chỉ đo trên fixture. Brief đã ghi chưa xem tỉ lệ này. Giảm bằng: grader lọc lại, G3 xác nhận; đo sau bằng `aip-evolve` (tỉ lệ bác theo loại).
- **Cấu trúc transcript đổi giữa các bản Claude Code.** [giả định] các khoá đã kiểm là ổn định trên máy này; chưa kiểm bản khác. Nếu đổi, `scan` trả 0 tín hiệu và `note` ghi lý do; không chặn.
- **Cấu trúc ngắt và từ chối đã kiểm bằng khoá, chưa kiểm qua nhiều bản Claude Code.** Session chính đã in khoá (không nội dung) của dòng thật: ngắt là `type: user` với `message.content[]` gồm khối `{type: "text", text: "[Request interrupted by user…"}`; có ở phiên chính và subagent. Đếm theo cấu trúc trên 731 file: 44 dòng ngắt (34 ngắt thật, 10 đi kèm từ chối), 13 `user-rejected`. Grep chuỗi thô của brief đếm thừa vì gồm dòng `api-request-*`.
- **Lọt bí mật.** Bộ mẫu không đầy đủ (mục Lọc bí mật). Residual risk: một bí mật không khớp mẫu có thể vào `excerpt` rồi tới grader, và nếu grader chép vào `evidence` thì `validate` có thể không bắt. Giảm: `evidence` ≤ 200 ký tự, không backtick, grader đọc bản đã lọc; G3 người duyệt đọc `evidence`. Review cuối tái hiện được các dạng còn lọt: tên khoá ghép (`AWS_SECRET_ACCESS_KEY=`, `SECRET_KEY=`), `Authorization: Basic …`, cờ CLI `--password …`, `curl -u user:…`, URL `redis://:…@host` (user rỗng), token `glpat-` ngắn. Ngược lại, `key-assignment` của `STRICT` chặn cả câu thường như "file secret: .env", "token: 8100 mỗi lượt", nên `validate` có thể từ chối một `evidence` vô hại sau G3 (sửa tay được theo `self-review.md`). Nới hay siết bộ mẫu là đổi hành vi ngoài AC: để người dùng quyết ở G3.
- **Đưa trích đoạn tới grader.** [giả định] không làm dữ liệu đi xa hơn phiên đang chạy (cùng một model, cùng máy). Chưa đo chi phí token; brief ghi là có thêm.
- **Ghép nhầm phiên.** Phiên trên nhánh `feature/<slug>` của request khác cùng slug (hai request cùng slug khác ngày) sẽ bị ghép chung. Giảm: lọc ngày từ ngày request; chưa có giải pháp khác.
- **Dòng `Sự cố:` phụ thuộc agent tuân thủ.** Văn bản skill, không có code kiểm.
- **Số đo thành công chưa đặt ngưỡng.** Theo brief: tỉ lệ bác ở G3 của `origin: runtime`, không đặt ngưỡng lần này.

## Quyết định khi thực thi
Chép từ `Ruling:` của ledger (ledger nằm trong `.aip/`, không vào nhánh).
- **Bộ mẫu bí mật.** So với bảng ban đầu: tiền tố `sk`/`pk`/`gh*`/`xox*` phải có `_` hoặc `-` ngay sau, nếu không sẽ khớp từ thường như `skill-creator`; khối khoá riêng khớp tới dòng END để thân khoá không lọt. `long-alnum` giữ đúng mẫu ban đầu, kể cả khi nó lọc thừa tên request dài. Sau review cuối, gán khoá bắt thêm dạng có nháy và JWT neo điểm bắt đầu (bảng ở mục Lọc bí mật đã cập nhật). `STRICT` gồm sáu mẫu chắc chắn (dùng cho `validate`), `BROAD` = `STRICT` + `ipv4` + `long-alnum` (chỉ dùng để lọc). Chạy lại: `node test/runtime-signals.test.mjs`.
- **Guard của `--out`.** Từ chối symlink (kể cả symlink treo), thư mục, hard link (`nlink > 1`) và, trên Windows, đích UNC (`\\host\…`, `\\?\…`), vì `realpath` của cha UNC không so được với gốc repo dạng `C:\…`. Lỗi ghi thoát 2. File ghi với mode `0600`. Chạy lại: `node test/runtime-signals.test.mjs`.
- **Cách hiểu AC6.3.** "Không có dòng `incident` từ runtime" khi `sessions: 0` được hiểu là không có incident từ tín hiệu transcript; dòng `Sự cố:` do agent tự ghi trong ledger vẫn được grader chấm và mang `origin: runtime` (`self-review.md` bước 5, `aip-grader.md`). Cần người dùng xác nhận ở G3; nếu bác thì đổi `origin` của dòng `Sự cố:` hoặc sửa câu chữ AC6.3. Chạy lại: `node test/validate.mjs --only 60-aip`.
- **Số đo trên máy thật (chỉ đếm).** Ở Task 3, `scan` trên request này ra 1 phiên, 0 tín hiệu; trên `2026-12-07-aip-evolution-loop` ra 6 phiên (3 `user-rejected`, 1 `interrupt`, 2 `correction`); trên `2026-12-08-project-quality-bar-setup` ra 3 phiên (1 `user-rejected`, 2 `correction`). Chạy lại: `node core/skills/plan-execution/scripts/runtime-signals.mjs scan docs/requests/<request> --out <file ngoài repo>` rồi đếm theo `kind`.

## Minor đã phân loại (2026-12-08)
- scrub có độ phức tạp bậc hai với chuỗi gạch nối rất dài do lookahead của `long-alnum`; `clip` đã cắt 4000 ký tự trước khi scrub nên `scan` không bị ảnh hưởng (`secret-scrub.mjs`) — task 1 — gộp follow-up F1 (bộ lọc bí mật: mẫu và hiệu năng)
- `nextPrompt` bỏ dòng user text bắt đầu bằng `<` (design chỉ nêu điều kiện này cho `correction`), chưa có test (`runtime-signals.mjs`) — task 2 — gộp follow-up F2 (độ chính xác của `runtime-signals.mjs`)
- `byUuid` gom dòng thiếu `uuid` vào khoá `undefined`; dòng từ chối thiếu `sourceToolAssistantUUID` có thể lấy nhầm tên tool thay vì `null` (`runtime-signals.mjs`) — task 2 — gộp follow-up F2 (độ chính xác của `runtime-signals.mjs`)
- `sessionFiles` so tên thư mục project phân biệt hoa thường; chữ ổ đĩa Windows khác hoa thường giữa git và Claude Code sẽ ra `sessions: 0` (`runtime-signals.mjs`) — task 3 — gộp follow-up F2 (độ chính xác của `runtime-signals.mjs`)
- Ca `..` của AC3.4 dùng `path.join` nên đã chuẩn hoá trước khi vào code; chưa có ca đổi hoa thường cho `isInside` (`test/runtime-signals.test.mjs`) — task 3 — bỏ: chỉ đòi thêm ca test, không nêu đầu vào làm mã sai
- Interfaces của plan ghi `scan({ …, cwdRoot })` nhưng `scan` không dùng `cwdRoot`; kiểm `--out` nằm ở `main()` (`runtime-signals.mjs`) — task 3 — bỏ: lệch chữ ở plan đã xoá sau merge, mã đúng ý design
- Pin AC5.3 "`origin: runtime` không ép loại" khớp cả file chứ không riêng hàng `origin` của bảng (`test/content/60-aip-evolution-loop.pin.mjs`) — task 4 — bỏ: chỉ đòi pin chặt hơn, không nêu đầu vào làm mã sai
- `main()` có thể thoát 1 kèm stack khi đọc workspace lỗi thay vì thoát 2 có thông báo; review cuối thấy tiền đề không khớp code (`workspaceDirs` đã bắt lỗi git), giữ lại để kiểm (`runtime-signals.mjs`) — task 6 — bỏ: tiền đề không khớp code, `workspaceDirs` đã bắt lỗi git
- `self-review.md` bước 5 ghi "số tín hiệu (`signals`)" nhưng `scan` trả `signals` là mảng; nên ghi rõ là độ dài mảng (`self-review.md`) — task 7 — sửa ngay (đã sửa 3b251aa0)
- File tạm của bước 5 đặt thẳng trong `os.tmpdir()` có thể nằm ngoài gốc được phép ở mode `confined`, làm grader không đọc được; nên đặt trong scratchpad của phiên hoặc dán nội dung JSON (`self-review.md`, `aip-grader.md`) — review cuối — gộp follow-up F3 (vị trí file tạm của bước 5, cần quyết định thiết kế)
- Dòng `Sự cố:` của ledger không qua kiểm bí mật khi ghi (`ledger.mjs`) — review cuối — bỏ: ledger nằm trong `.aip/` git-ignore và `--incidents` đã scrub khi đọc
- `timestamp`, `sessionId`, `tool` xuất nguyên giá trị, không kiểm kiểu (`runtime-signals.mjs`) — review cuối — gộp follow-up F2 (độ chính xác của `runtime-signals.mjs`)
- Thông báo lỗi `--out` vẫn ghi "đích là thư mục hay symlink" dù giờ còn từ chối hard link và đích UNC (`runtime-signals.mjs`) — re-review sau review cuối — sửa ngay (đã sửa 3b251aa0)
- `key-assignment` bỏ lọt giá trị trong nháy chưa đóng, nháy kép thoát và nháy đơn lồng (vd `secret: "unclosed horse battery`): phần sau khoảng trắng lọt ra (`secret-scrub.mjs`) — tự rà soát bước 3 — gộp follow-up F1 (bộ lọc bí mật: mẫu và hiệu năng)
- `nextPrompt` sau khi bỏ dòng bị `keep` loại có thể lấy câu kept ở xa, không giới hạn khoảng cách và chưa có test cho ca này; nên dừng ở prompt đầu tiên (`runtime-signals.mjs`) — tự rà soát bước 3 — gộp follow-up F2 (độ chính xác của `runtime-signals.mjs`)
- `since` là `T00:00:00Z` (UTC) còn ngày thư mục là ngày địa phương nên người dùng múi giờ dương mất dòng trong vài giờ đầu của ngày request (`runtime-signals.mjs`) — tự rà soát bước 1 — gộp follow-up F2 (độ chính xác của `runtime-signals.mjs`)
- heuristic câu sửa và tự nhận sai khớp theo chuỗi con (`không phải`, `dừng lại`, `wrong`) nên sinh `correction` giả (`runtime-signals.mjs`) — tự rà soát bước 1 — gộp follow-up F2 (độ chính xác của `runtime-signals.mjs`)

## Follow-up
- F1 — Mở rộng bộ mẫu bí mật của `secret-scrub.mjs` (đã được người dùng chọn ở G3); gồm cả hiệu năng bậc hai của `long-alnum` và giá trị trong nháy chưa đóng: tên khoá ghép (`AWS_SECRET_ACCESS_KEY=`), `Authorization: Basic`, cờ CLI `--password`, `redis://:pass@`, token `glpat-` ngắn, giá trị trong nháy chưa đóng hoặc thoát; thêm mỗi dạng một ca vào test AC3.3. Không gộp với việc bớt báo nhầm của `STRICT` (đổi hành vi riêng).
- F2 — độ chính xác của `runtime-signals.mjs`: `nextPrompt` (dòng `<`, khoảng cách tới prompt), khoá `undefined` của `byUuid` và tên tool nhầm, so hoa thường tên thư mục project, `since` UTC với ngày địa phương, heuristic khớp chuỗi con sinh `correction` giả, kiểm kiểu `timestamp`/`sessionId`/`tool`.
- F3 — vị trí file tạm của bước 5 ở mode `confined` (`self-review.md`, `aip-grader.md`): scratchpad của phiên hoặc dán JSON.
- Sửa chữ AC6.3 cho khớp cách hiểu đã chốt ở G3: không có incident từ tín hiệu transcript khi `sessions: 0`; dòng `Sự cố:` của ledger vẫn được chấm (`origin: runtime`).
- Bộ lọc bí mật ở `aip-evolve` khi gom cụm (brief đã nêu là follow-up riêng).
- Đo độ chính xác của heuristic câu sửa trên transcript thật: một mẫu có người đọc, chỉ ghi số đếm và phân loại, không chép nội dung.
- Loại mới trong `evol-taxonomy.json` (vd "hiểu sai ý định") nếu dữ liệu runtime cho thấy cần; khi đó tăng `version`.
- Hook `UserPromptSubmit`/`PostToolUse` chỉ khi dữ liệu từ cách này không đủ (brief loại B).
- Provider khác Claude Code (Codex, Cursor) nếu có transcript cùng dạng.
