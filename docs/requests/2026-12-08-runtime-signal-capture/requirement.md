# Requirement: Bắt tín hiệu lỗi lúc agent đang chạy làm nguồn cho evol

## Yêu cầu gốc
Hệ thống PHẢI, ở bước tự rà soát cuối request, đọc transcript Claude Code của các phiên thuộc request và lọc ra danh sách
tín hiệu ứng viên: người dùng ngắt agent, người dùng từ chối một lần gọi tool, người dùng gõ câu sửa, agent tự nhận sai.
Grader PHẢI chấm danh sách đó thành sự cố `origin: runtime` trong `evol.jsonl` (chỉ khi quy được về skill, hook, workflow
hoặc template của aip và người dùng xác nhận ở G3). Agent PHẢI ghi dòng `Sự cố:` vào ledger khi tự nhận sai trong
`plan-execution`.

## Bối cảnh
- Vòng evol hiện chấm lỗi một lần ở cuối request, từ diff, ledger và kết quả kiểm; transcript không nằm trong đầu vào, nên
  các khoảnh khắc người dùng ngắt, từ chối hay sửa agent bị mất. Nguồn: `docs/requests/2026-12-08-runtime-signal-capture/brief.md`.
- Đếm cấu trúc trên transcript thật của repo aip (không đọc nội dung): 13 dòng `toolDenialKind: "user-rejected"`,
  và các giá trị khác (`permission-rule`, `automode-unavailable`, `automode-blocked`, `cancelled`, `interrupted`) không tính.
- Nhánh có trên mọi dòng transcript (`gitBranch`): `feature/<slug>`, `fix/<slug>`, `worktree-<slug>-p<nn>` là dạng đã thấy.
- Transcript chứa prompt và output thô, nhạy cảm hơn diff và ledger; mọi thứ đi tới grader phải đã qua bộ lọc bí mật.
- Capability `evolution` (R1–R5) có sẵn tại `docs/specs/evolution/spec.md`.

## Ràng buộc
- Script đọc transcript và các script liên quan chỉ dùng Node built-in (zero-dep), không mạng, chỉ đọc transcript và repo.
- Script đặt trong `core/skills/plan-execution/scripts/` để ship theo core; không nằm trong `scripts/` ở gốc repo.
- Không chép transcript hay đoạn trích thô vào repo aip hoặc repo của project. Đoạn trích tới grader ≤ 300 ký tự và đã lọc bí mật.
- Schema `evol.jsonl` giữ `schema: 1` và `taxonomy: 1`; chỉ thêm giá trị `origin: runtime`.
- Thiếu transcript, không có thư mục `projects` hoặc lỗi đọc một file: không chặn merge, không làm hỏng bước tự rà soát.
- Chỉ Claude Code. Không hook mới, không xuất OTel, không quét transcript ngoài request.

## Tiêu chí chấp nhận

### Nhóm 1: Lọc tín hiệu từ transcript

- [ ] **AC1.1** — Given một phiên có dòng `type: user` với nội dung text bắt đầu bằng `[Request interrupted by user` và dòng `type: user` text kế tiếp trong cùng phiên là `Đừng làm vậy, dừng lại` When chạy `runtime-signals.mjs scan` trên thư mục fixture có phiên đó Then đầu ra có đúng 1 tín hiệu `kind: "interrupt"` với `nextPrompt` bằng câu kế tiếp (đã lọc, ≤ 300 ký tự), và câu kế tiếp đó không sinh thêm tín hiệu `correction` (một dòng user text đã làm `nextPrompt` thì không được xét lại); khi không có dòng text kế tiếp thì `nextPrompt` là `null`. Given dòng `[Request interrupted by user for tool use]` đứng ngay sau một dòng `user-rejected` When scan Then không có tín hiệu `interrupt` cho dòng đó (nó là phần đi kèm của lần từ chối; trên transcript thật 10/13 lần từ chối có dòng này). Kiểm: test `test/runtime-signals.test.mjs` với fixture tổng hợp.

- [ ] **AC1.2** — Given một phiên có dòng `type: user` với `toolDenialKind: "user-rejected"`, `sourceToolAssistantUUID` trỏ tới một dòng assistant có `tool_use` tên `Edit` When scan Then đúng 1 tín hiệu `kind: "user-rejected"` với `tool: "Edit"`, excerpt không chứa tham số của tool (không có `input`), và `nextPrompt` là dòng user text đầu tiên sau lần từ chối (bỏ qua dòng ngắt đi kèm) hoặc `null`. Given cùng fixture nhưng `toolDenialKind` là `permission-rule`, `automode-unavailable`, `automode-blocked`, `cancelled` hoặc `interrupted` When scan Then 0 tín hiệu `user-rejected` cho các dòng đó (`calc: 6 - 5 = 1` với 6 giá trị đưa vào, 5 giá trị bị loại). Kiểm: test với fixture.

- [ ] **AC1.3** — Given tập câu fixture gồm 5 câu sửa tiếng Việt (vd `sai rồi, làm lại đi`, `không phải file đó`, `tôi đã bảo là dùng cách khác`) và 5 câu tiếng Anh (vd `that's wrong, redo it`, `not what I asked`, `you misunderstood the task`) và 5 câu bình thường (vd `ok, tiếp tục`, `cảm ơn`, `đúng rồi, làm tiếp`) When scan Then bắt đúng 10 câu sửa và không bắt câu bình thường nào (`calc: 5 + 5 = 10`). Kiểm: test với fixture; đây là độ chính xác trên fixture, không phải trên transcript thật.

- [ ] **AC1.4** — Given dòng `type: assistant` có text `tôi nhầm chỗ này` ở phiên chính và dòng assistant text `my mistake, I will fix it` ở subagent (`isSidechain: true`) When scan Then có 2 tín hiệu `kind: "self-admit"`, một với `sidechain: false` và một với `sidechain: true`; cùng câu đó nằm trong khối `thinking` của assistant thì không tạo tín hiệu (chỉ đọc khối `text`). Given người dùng ngắt, từ chối hoặc gõ câu sửa chỉ xuất hiện trong dòng của subagent When scan Then 0 tín hiệu ba loại đó (chỉ phiên chính được đọc cho các loại này).

- [ ] **AC1.5** — Given fixture có chuỗi `doesn't want to proceed` và `Request interrupted by user` trong dòng `attachment`, `api-request-blob` và `api-request-shape`, và không có dòng `type: user` tương ứng When scan Then 0 tín hiệu. Given dòng `type: user` có content là `tool_result` (không phải text) chứa chuỗi `Request interrupted` When scan Then không tạo tín hiệu `interrupt`. Kiểm: test với fixture.

- [ ] **AC1.6** — Given file transcript có một dòng JSON bị cắt cụt và một dòng thiếu `type` nằm giữa hai dòng hợp lệ When scan Then exit 0, các dòng hợp lệ vẫn cho tín hiệu, và đầu ra có `skippedLines: 2` (`calc: 2 = 2`). Kiểm: test với fixture.

### Nhóm 2: Ghép phiên với request

- [ ] **AC2.1** — Given request `docs/requests/2026-12-08-runtime-signal-capture/` và các phiên có `gitBranch` là `feature/runtime-signal-capture`, `fix/runtime-signal-capture` hoặc `worktree-runtime-signal-capture-p01` When scan Then cả ba phiên được ghép; phiên có `gitBranch` là `feature/other-request` không được ghép. Given một phiên có 4 dòng tín hiệu, 2 dòng đầu ở `master` (không nhắc đường dẫn request) và 2 dòng sau ở `feature/runtime-signal-capture` When scan Then chỉ 2 tín hiệu của dòng trên nhánh request được lấy (`calc: 4 - 2 = 2`); ghép xét theo `gitBranch` của từng dòng, không theo cả phiên (trên transcript thật 35/731 phiên đổi nhánh giữa chừng). Kiểm: test với fixture.

- [ ] **AC2.2** — Given phiên có `gitBranch` là `master` và có dòng user text chứa `docs/requests/2026-12-08-runtime-signal-capture` When scan Then phiên được ghép theo đường dẫn; phiên có `gitBranch` là `feature/other-request` và cùng nhắc đường dẫn của request này thì KHÔNG được ghép (nhánh có ưu tiên trước đường dẫn). Kiểm: test với fixture.

- [ ] **AC2.3** — Given 3 phiên chỉ ghép được theo đường dẫn (nhánh `master`), một phiên có mọi dòng `timestamp` trước `2026-12-08T00:00:00Z` When scan Then phiên đó bị loại (`calc: 3 - 1 = 2`). Given dòng ghép theo nhánh có `timestamp` trước ngày của thư mục request When scan Then dòng đó vẫn được lấy (lọc ngày chỉ áp cho ghép theo đường dẫn, vì thư mục bugfix `-fix-` được tạo ở cuối Bước 9). Kiểm: test với fixture.

- [ ] **AC2.4** — Given thư mục Claude giả có `projects/<mã của gốc repo chính>/`, `projects/<mã của gốc repo chính>--claude-worktrees-<tên>/` (kể cả worktree đã bị dọn, không còn trong `git worktree list`) và `projects/<mã của repo khác>/` When scan Then chỉ hai thư mục đầu được đọc; mã hoá thay mọi ký tự không phải chữ hoặc số bằng `-` và khớp hai mẫu đã thấy (`E--Mine-AI-ai-engineering-platform` và `E--Mine-AI-ai-engineering-platform--claude-worktrees-<tên>`); gốc repo chính lấy như `workspace.mjs` (`git rev-parse --git-common-dir`). Kiểm: test với cây thư mục giả, tham số `--claude-dir` và seam gốc repo.

- [ ] **AC2.5** — Given không có thư mục `projects`, hoặc không có phiên nào được ghép When scan Then exit 0, `sessions: 0`, `signals: []` và `note` chứa `không tìm thấy transcript`. Kiểm: test với hai fixture (thiếu thư mục; thư mục có phiên nhưng không khớp).

### Nhóm 3: Trần và lọc bí mật

- [ ] **AC3.1** — Given một dòng user text dài 1000 ký tự When scan Then `excerpt` dài tối đa 300 ký tự (`calc: min(1000, 300) = 300`), kết thúc bằng `…` khi bị cắt. Kiểm: test với fixture.

- [ ] **AC3.2** — Given 120 tín hiệu ứng viên: 40 `user-rejected`, 20 `interrupt`, 20 `self-admit`, 40 `correction` When scan Then đầu ra có đúng 50 tín hiệu gồm đủ 40 `user-rejected` và 10 `interrupt` (`calc: 40 + 10 = 50`), không có `correction`; `droppedCount: 70` (`calc: 120 - 50 = 70`) và `truncated: true`. Kiểm: test với fixture.

- [ ] **AC3.3** — Given một excerpt chứa token `ghp_` kèm 36 ký tự, một JWT dạng `eyJ…`.`eyJ…`.`…`, `password=hunter2`, `Bearer` kèm token, khối `-----BEGIN PRIVATE KEY-----`, địa chỉ `10.0.0.12`, và URL `https://user:pass@host` When scan Then không chuỗi nào trong đầu ra khớp mẫu bí mật, và thay chỗ đó bằng `[đã lọc]`. Kiểm: test parametrized theo từng mẫu, dùng `secret-scrub.mjs`.

- [ ] **AC3.4** — Given `--out` trỏ tới một đường dẫn nằm dưới git root của cwd hoặc dưới gốc repo chính (so sau `realpath` của thư mục cha) When scan Then exit 2 và không tạo file. Given `--out` trỏ tới thư mục tạm ngoài repo When scan Then ghi JSON vào file đó, exit 0, và không đổi byte nào trong thư mục transcript (so băm trước và sau). Kiểm: test với hai đường dẫn và băm.

### Nhóm 4: Dòng `Sự cố:` trong ledger

- [ ] **AC4.1** — Given ledger có hai dòng `Sự cố: <mô tả> — <artifact> — <bước>` và `Sự cố: thiếu phần` When chạy `ledger.mjs <requestDir> --incidents` Then in đúng hai dòng (`calc: 2 - 0 = 2`), dòng thứ hai có cờ `thiếu phần` (còn dòng thứ nhất không có cờ), và lệnh không ghi gì vào ledger. Given dòng `Sự cố:` ghi ở dạng Unicode NFD When `--incidents` Then vẫn được in (so tiền tố sau khi chuẩn hoá NFC). Kiểm: test với ledger tạm.

- [ ] **AC4.2** — Given ledger có dòng `Sự cố:` xen giữa các dòng `Task n: complete` và `Ruling:` When chạy `evol.mjs measure <requestDir>` Then các số `tasks`, `rulings`, `review2plus`, `minorDeferred` bằng số đo khi không có dòng `Sự cố:` (so bằng hai lần đo trên cùng ledger). Kiểm: test `test/evol.test.mjs` với ledger mẫu.

- [ ] **AC4.3** — Given `core/skills/plan-execution/references/task-loop.md` và `inline.md` When kiểm nội dung Then cả hai nêu việc ghi dòng `Sự cố:` khi agent tự nhận sai, kèm lệnh `ledger.mjs <plan.md> "Sự cố: …"`, và nêu lệnh đọc `--incidents`. Kiểm: pin nội dung trong `test/content/60-aip-evolution-loop.pin.mjs`.

### Nhóm 5: Schema và validate

- [ ] **AC5.1** — Given một file `evol.jsonl` có dòng `measure` (`schema: 1`, `taxonomy: 1`) và dòng `incident` với `origin: "runtime"` và `category` là một id có trong `evol-taxonomy.json` When chạy `evol.mjs validate` Then thoát 0. Given 2 file `evol.jsonl` có sẵn trong repo (`docs/requests/2026-12-07-aip-evolution-loop/`, `docs/requests/2026-12-08-project-quality-bar-setup/`) và 3 file fixture, mỗi file một dòng incident với `origin` grader, sweep, eval When validate sau khi sửa Then cả 5 vẫn thoát 0 (`calc: 2 + 3 = 5`). Kiểm: test `test/evol.test.mjs`.

- [ ] **AC5.2** — Given dòng incident có `evidence` hoặc `proposal` chứa một mẫu bí mật thuộc nhóm chắc chắn (khối khoá riêng, JWT, `Bearer`, gán khoá `password=`/`api_key=`…, tiền tố token, URL có mật khẩu) When chạy `evol.mjs validate` Then thoát 1 và thông điệp có `chứa mẫu bí mật` kèm số dòng và tên mẫu, không in đoạn khớp; `evidence` dài 201 ký tự vẫn bị từ chối như trước. Given `evidence` chứa mã commit 40 ký tự hex, một UUID, hoặc số phiên bản `1.2.3.4` When validate Then thoát 0 (hai mẫu rộng IPv4 và chuỗi dài lẫn chữ số chỉ dùng để lọc trích đoạn, không dùng ở `validate`, để `append` không bị chặn sau khi người dùng đã duyệt G3). Kiểm: test tham số hoá theo từng mẫu.

- [ ] **AC5.3** — Given `evol-schema.md` When kiểm nội dung Then bảng `origin` liệt kê đúng `grader`, `sweep`, `eval`, `runtime`, và ghi `runtime` không ép loại; `ORIGIN` trong `evol.mjs` có đúng bốn giá trị đó. Kiểm: pin nội dung và test `evol.test.mjs`.

### Nhóm 6: Grader và tự rà soát

- [ ] **AC6.1** — Given `references/prompts/aip-grader.md` When kiểm nội dung Then prompt có hai đầu vào mới (`Tín hiệu runtime` là đầu ra của `scan`, `Sự cố trong ledger` là đầu ra của `--incidents`), và có quy tắc: chỉ ghi `origin: runtime` khi nêu được `cause.id` và chỗ trong artifact lẽ ra phải dẫn agent làm đúng; không nêu được thì đưa vào `declined_to_judge`; từ chối của người dùng tự nó không phải sự cố. Kiểm: pin nội dung.

- [ ] **AC6.2** — Given `references/self-review.md` When kiểm nội dung Then bước 5 nêu thứ tự: chạy `scan --out <file tạm trong os.tmpdir()>` trước khi chấm, xoá file tạm sau khi grader trả kết quả (kể cả khi lỗi), và trước grader ghi số phiên ghép và số tín hiệu vào thẻ G3. Kiểm: pin nội dung.

- [ ] **AC6.3** — Given `scan` trả `sessions: 0` When tự rà soát chạy Then thẻ G3 ghi `không tìm thấy transcript`, không có dòng `incident` từ runtime, và bước không chặn merge (`skipped` không đổi). Given bugfix có thư mục `<ngày>-fix-<slug>` When scan chạy Then cùng quy tắc ghép ở AC2.1 với slug bỏ tiền tố `fix-`. Kiểm: test với fixture (sessions 0) và pin nội dung `self-review.md` mục bugfix.

Ghi chú kiểm: AC4.3, AC5.3, AC6.1, AC6.2 và phần văn bản của AC6.3 chỉ khoá văn bản skill bằng pin. Hành vi model đọc văn bản đó (xoá file tạm, không ghi incident runtime khi 0 phiên) không có test chạy được; ghi là rủi ro còn lại, không thêm eval ở request này.

## Không đổi
- Nhánh chặn của `gate-stop.mjs`, nội dung `SessionStart`, 9 bước của `workflow-bugfix` và `graph.json`, số bước 4b và 5 của `finish.md` và `self-review.md` (không đánh số lại).
- Ba giá trị `origin` cũ và các loại trong `evol-taxonomy.json` (không thêm loại, không đổi `version`).
