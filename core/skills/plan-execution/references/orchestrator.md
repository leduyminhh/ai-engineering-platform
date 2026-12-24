# Chế độ điều phối part

Giao thức để phiên gốc (root) chia một request có `## Bảng part` thành các part, giao từng part cho worker, thu kết quả, kiểm lại rồi chọn bước kế. Root là phiên brainstorming sau khi brief được duyệt, hoặc phiên plan-execution đang chạy request đó. Root chỉ điều phối: không tự sửa code (`SKILL.md`, bảng vai trò). Chế độ này chỉ là một cách chạy part trong `task-loop-parts.md` ("Chế độ part"); các quy tắc của task-loop vẫn áp dụng khi giao tiếp này không nói khác.

## Mục lục

- Điều kiện vào
- Vòng giao và thu
- Mở phiên part
- Đa repo
- Trạng thái và đánh thức
- Cổng người duyệt
- Vòng sửa và Blocked
- Handoff
- Model

## Điều kiện vào

Chế độ chỉ bật khi đủ cả bốn điều kiện:

1. Brief của request có `Trạng thái: approved` và route là `workflow-feature` hoặc `workflow-bugfix`.
2. `design.md` có `## Bảng part` với ít nhất hai part, và mỗi part có `parts/<nn>-<part-slug>/plan.md`.
3. Design và plan đã duyệt (cổng người duyệt 1 và 2 ở mục dưới).
4. Người dùng chọn chế độ điều phối ở thẻ sau khi duyệt plan. Thiếu một điều kiện thì chạy plan-execution thường, không tự bật chế độ.

Root ghi `Mode: điều phối part` vào `.aip/runs/<request>/root/progress.md` trước part đầu tiên.

## Vòng giao và thu

Root lặp theo thứ tự `node <thư mục skill plan-execution>/scripts/dispatch.mjs plan <dir>` (nhóm và thứ tự). Với mỗi nhóm Song song, theo đúng các bước sau:

1. **Kiểm nhóm.** Chạy `dispatch.mjs plan` (nó gọi `check-partition.mjs`). Có P1, P2 hoặc P4 thì không giao nhóm; báo người dùng trong thẻ gom. Nhóm không có P1, P2, P4 mới tiếp tục.
2. **Đánh dấu.** Đặt Trạng thái của part trong Bảng part thành `đang làm`, commit (theo `core:git-workflow`).
3. **Worktree.** Part song song có worktree `.claude/worktrees/<slug>-p<nn>/` và nhánh `worktree-<slug>-p<nn>`, cắt từ đỉnh `feature/<slug>` (skill `git-worktree`). Part tuần tự không tạo worktree.
4. **Brief.** `dispatch.mjs brief <dir> <part>` in brief gồm năm mục:
   - mục tiêu (từ design);
   - file được ghi (hợp `**Files:**` của part);
   - lệnh kiểm và kết quả mong đợi;
   - định dạng báo cáo (mục dưới);
   - đường dẫn ledger và plan của part.
   Brief không chứa hội thoại của root; worker không đọc được hội thoại đó.
5. **Giao.** Theo `partRunner` đã chọn: `subagent` (công cụ Agent, nền), `session` (phiên riêng theo ADR-0006, mục "Mở phiên part" dưới đây), `sequential` (root làm trong chính nó). Worker `subagent` không gọi được agent khác và không review từng task trong part.
   **Part frontend** là part có ít nhất một task `FE-UI`, `FE-INT` hoặc `E2E` trong `parts/<nn>-<part-slug>/plan.md`. Khi cách chạy là `subagent`, part frontend không giao cho worker: root tự lái part đó theo mục "Subagent + review song song" của `task-loop-parts.md`, để từng task đến đúng agent frontend. Root không chạy bước 4 (Brief) ở trên cho part đó; ở bước 4 của mục kia root chỉ ghi `Part: complete <hash>`, còn merge theo đoạn "Part do root lái". Part frontend tuần tự không tạo worktree và nhánh part: commit trên `feature/<slug>` của repo part, thay cho bước 1 và chỗ nói worktree của mục đó. Part không phải frontend vẫn giao worker như cũ. Trần 3 part có việc nền tính chung cho cả worker và part do root lái.
6. **Thu.** Bước 6 đến bước 8 áp cho worker và phiên part; part do root lái theo đoạn "Part do root lái" sau bước 8. Worker ghi `agent_result` vào file report và trả đúng một dòng `aip-report v1`. Root chạy `dispatch.mjs consume <dir> <part> <report.md> --base <ref> [--line "<aip-report …>"]` (`--base` bắt buộc; `--line` là tuỳ chọn); lệnh này kiểm:
   - `result-check.mjs --role worker` đạt trên report;
   - `result-check.mjs --line` đạt trên dòng `aip-report`, khi root truyền `--line`;
   - `status` trong `agent_result` là `completed` (worker `blocked` hay `failed` không đi nhánh merge);
   - `git diff --name-only <base>..HEAD` là tập con của `**Files:**` của part.
   Kết quả là JSON `{ok, worker_status, result_check, line_check, out_of_scope, hash, next}`, với `next` là `merge`, `verify`, `retry` hoặc `blocked`; `verify` kèm khoá `verified` (mục "Đa repo"). Còn file chưa commit ở worktree của nhánh part (hoặc ở checkout khi part không có nhánh), kết quả có thêm `uncommitted: true` và `next` tính như khi đã commit (`merge` nếu khớp **Files:**, `retry` nếu có file ngoài), không bao giờ `verify`; thư mục chứa request (`docs/requests/`) không tính. Script chỉ in ra, không ghi file.
7. **Đạt.** Root chạy lệnh kiểm của task và tự lấy `hash` bằng `git rev-parse` ở repo của part (khoá `hash` của `consume` đã là giá trị đó: đầu nhánh part trước merge, dùng cho `verified` và để đối chiếu); không dùng `hash` hay `tests` do worker ghi. `next` là `verify` thì không merge: làm theo mục "Đa repo". Commit (nếu worker chưa commit, theo `inline.md`), rồi với part chạy song song `merge --no-ff` vào `feature/<slug>`, ghi `Part <nn>: merged <hash>` vào ledger `root/` và `merged <hash>` vào Bảng part, với `<hash>` là HEAD của `feature/<slug>` ngay sau merge (theo `task-loop-parts.md` bước 9), không phải `hash` của `consume`. Part `sequential` (tuần tự) không có merge commit (`task-loop-parts.md` bước 8): không merge, `<hash>` là HEAD sau commit task cuối, ghi vào cùng hai chỗ. Dòng `Part: complete <hash>` là của worker (theo `inline.md`), không thay cho dòng của root.
8. **Không đạt.** Đầu ra hỏng (vi phạm mục 6) giao lại cho chính worker, tối đa 2 lần. Hết 2 lần thì ghi `Blocked:` (mục "Vòng sửa và Blocked").

**Part do root lái.** Part do root lái không có `report.md` nên không chạy `consume`. Sau `Part: complete`, root đối chiếu `git -C <repo> diff --name-only <base>..<nhánh part>` (part tuần tự: `<base>` là HEAD trước task đầu, `<nhánh part>` là `HEAD`), bỏ qua `docs/requests/<request>/`, với hợp `**Files:**` của part. Part song song: `<base>` là BASE của `Task 1` trong ledger part. Rồi kiểm cây sạch ở worktree của part (part tuần tự: ở checkout của repo part), cả hai phép kiểm bỏ qua `docs/requests/<request>/`. Task được mở rộng `**Files:**` bằng `Ruling:` thì root ghi file đó vào `**Files:**` của task trong plan part trước khi đối chiếu. Có file ngoài hợp `**Files:**` của part hoặc còn file chưa commit thì không merge, sửa theo vòng sửa của task loop. Đạt thì chạy lệnh kiểm, merge và ghi ledger như bước 7.

Định dạng báo cáo: dùng `agent_result` (`status: completed | failed | blocked`) và dòng `aip-report v1 from=part-<nn> status=<completed|blocked|failed> ...` như `workflow-output-contract.md`, mục "Báo cáo giữa phiên (aip-report)". Không định dạng nào khác. Khi root ghi dòng `aip-report` cho ledger, giá trị `status` lấy đúng từ `agent_result`.

Sau nhóm cuối, root chạy review cuối toàn nhánh theo `prompts/final-review.md` (`model: opus`), rồi skill `branch-finish`.

## Mở phiên part

Áp cho `partRunner` `session`. Tiền đề đã quan sát ở một lần chạy thật (báo cáo `docs/requests/2026-12-08-aip-run-review/assessment.md`, nhánh `claude/aip-run-review-c7d2ac`): `start_session` chỉ gọi được trong lượt người dùng gõ; câu trả lời `AskUserQuestion`, `SendMessage` của phiên part và sự kiện tự động khác không tính là lượt đó và bị từ chối. Vì vậy root mở phiên một lần cho cả nhóm, không mở rải rác theo từng sự kiện.

1. **Hai tập.** `dispatch.mjs plan <dir>` trả `open_now` (part `chưa làm`, mọi Phụ thuộc đã `merged`) và `park_until` (part `chưa làm` còn Phụ thuộc chưa `merged`, ánh xạ sang danh sách Phụ thuộc chưa `merged` đó). Part `đang làm`, `merged`, `bỏ` không nằm trong tập nào.
2. **Trust trước.** Trước khi gọi `start_session`, thẻ Cách thực thi hoặc Cách chạy part (`ask-user.md`) đã liệt kê mọi thư mục cần trust (worktree hoặc thư mục làm việc của từng part trong `open_now` và `park_until`) và người dùng chấp nhận. Hộp thoại trust của app chỉ người ngồi máy trả lời được; phiên part chưa qua trust thì không chạy.
3. **Mở cùng lượt người dùng gõ.** Trong một lượt do người dùng gõ, root gọi `dispatch.mjs brief <dir> <part> --session` rồi `start_session` với `model`, `cwd`, `name`, `prompt` của lệnh đó, cho mọi part trong `open_now`. Part có worktree riêng (bước 3 của "Vòng giao và thu") thì root thay `cwd` bằng đường dẫn worktree đã tạo.
4. **Id phiên gốc.** Root lấy id của chính nó bằng `get_session` với `self` và ghi vào prompt của mỗi phiên part để phiên part `SendMessage` về đúng nơi (dòng `aip-report`). `get_session` không cho id thì ghi "không có" như `task-loop-parts.md`, "Chế độ part" bước 6.
5. **Part trong `park_until`.** Root mở sẵn phiên của chúng ở bước 3 với prompt mở đầu bằng "chờ tin kích hoạt của phiên gốc, chưa làm gì". Khi mọi Phụ thuộc của part đã `merged`, root tạo worktree rồi kích hoạt phiên đó bằng `SendMessage` (nêu đường dẫn worktree, tuyệt đối). Root không gọi `start_session` từ lượt sự kiện, vì lượt đó bị từ chối.
6. **`start_session` bị từ chối.** Root ghi `Blocked: chờ lượt người dùng để mở phiên part <nn>` vào ledger `root/progress.md`, báo người dùng đúng một lần (cần một tin nhắn bất kỳ để mở phiên) và không nhắn lặp lại, không hỏi lại cách chạy. Khi người dùng nhắn, root đọc ledger, thấy `Blocked:` thì ghi `Unblocked:` rồi mở lại theo bước 3.
7. **Quyền đọc của subagent.** Trước khi giao subagent đọc, root kiểm project có khối `permissions` trong `.claude/settings.json` (`aip init --full` ghi khối này; chi tiết ở `docs/aip-gate.md`, không chép khối vào đây). Thiếu thì báo người dùng đúng một lần; root không tự ghi file đó.

## Đa repo

Bảng part có hai cột tuỳ chọn, `dispatch.mjs` và `check-partition.mjs` đọc theo tên cột, nhưng đặt chúng sau bốn cột đầu vì `check-request.mjs` đọc bốn cột đầu theo vị trí: `Repo` (đường dẫn tương đối tới repo của part, tính từ gốc repo chứa `design.md`, mặc định `.`; đường dẫn ra ngoài repo tính từ checkout chính kể cả khi request nằm trong worktree; đường dẫn tuyệt đối hay UNC là lỗi) và `Chạy` (`session`, `subagent` hoặc `inline`; giá trị khác thì `dispatch.mjs` thoát 2). Thiếu cột thì bảng bốn cột chạy y như cũ: không có cột `Chạy` thì cách chạy vẫn hỏi ở thẻ Cách thực thi.

1. **Tính theo repo.** `dispatch.mjs plan` trả `repos` và `runners` (chỉ khi bảng có cột tương ứng), `next` trả `repo` và `runner` của part. `check-partition.mjs` chỉ so P1, P2, P4, P5 giữa part cùng nhóm Song song và cùng `Repo`: hai part ghi cùng đường dẫn file ở hai repo khác nhau không bị P1. Hệ quả: Consumes/Produces xuyên repo không được P4 kiểm; P6 báo khi part dùng interface của repo khác mà thiếu Phụ thuộc hay `**Chờ:** <part>`, nên khai một trong hai.
2. **Nhánh theo repo.** Repo nào có part thì có nhánh tích hợp `feature/<slug>` riêng; worktree `.claude/worktrees/<slug>-p<nn>/` và nhánh part cắt trong repo của part. `brief` ghi ledger part ở `<repo>/.aip/runs/<request>/<part>/`, `brief --session` đặt `cwd` ở gốc repo của part, `consume` chạy `git -C <repo>`. Trước part đầu tiên của một repo khác repo chứa `design.md`, root kiểm file đã theo dõi của repo đó sạch (`git -C <repo> status --porcelain --untracked-files=no` rỗng), tạo `feature/<slug>` từ nhánh đang checkout và ghi vào ledger `root/` dòng `Repo <đường dẫn>: base <nhánh> <hash>`; ledger đã có dòng đó (chạy tiếp) thì chỉ checkout `feature/<slug>`. `check-request.mjs --base` lấy `<hash>` của dòng này làm base cho part ở repo đó. Nhánh đang checkout không phải nhánh mặc định của repo thì hỏi người dùng; cây bẩn thì dừng. `review-package.mjs` gọi khi đang đứng ở repo khác repo của part thì head là hash hoặc tên nhánh part, không phải `HEAD`, vì `HEAD` của checkout bên repo đó chưa chắc là nhánh part.
3. **Merge theo từng repo.** Root `merge --no-ff` part vào nhánh tích hợp của đúng repo đó, rồi ghi `Part <nn>: merged <hash>` vào ledger `root/` với `<hash>` là HEAD nhánh tích hợp của đúng repo đó ngay sau merge (`git -C <repo> rev-parse HEAD`), không dùng hash của repo chứa `design.md` và không dùng khoá `hash` của `consume` (đó là đầu nhánh part trước merge).
4. **Tài liệu ở một chỗ.** `design.md` và `plan.md` nằm ở checkout của phiên gốc; `brief` ghi đường dẫn tuyệt đối của chúng. Part chỉ đọc: không sửa, không chép vào worktree của part, kể cả khi part ở repo khác.
5. **Part không có commit.** Part chỉ kiểm chứng (HEAD của repo bằng `--base`) thì `consume` trả `next` là `verify` kèm `verified` (HEAD của repo đó), không có `merge`. Root ghi `Part <nn>: verified <hash>` vào ledger `root/`, không ghi `merged`. Bảng part vẫn đặt `merged <hash>` (hash đó) vì `W19` của `check-request.mjs` và `dispatch.mjs` chỉ nhận `merged <hash>` là part đã xong để mở Phụ thuộc kế tiếp.
6. **Chạy lệnh ở đâu.** Part có `Repo` khác `.`: mọi lệnh git, test và commit của part, kể cả lấy BASE của task, chạy ở checkout hoặc worktree của repo part. `ledger.mjs` cho plan gốc thì luôn chạy khi đang đứng ở repo chứa `design.md`, vì ledger `root/` lấy theo repo đang đứng.

## Trạng thái và đánh thức

Áp khi root chờ worker nền hoặc phiên part. Một phiên part đang chờ thông báo subagent nền của chính nó không phải part vướng.

1. **Tỉnh dậy thì đọc trạng thái.** Mỗi lần root được đánh thức (part báo xong, người dùng nhắn, lịch đánh thức), việc đầu tiên là `dispatch.mjs status <dir> [--stale-minutes <số>]`. Lệnh chỉ đọc, in JSON `{ok, parts, line}`; mỗi phần tử của `parts` có `part`, `repo`, `state`, `task`, `last_activity`, `waiting_on`, `report_user`. Root in `line` (một dòng: từng part chưa xong, task đang làm, hoạt động cuối, đang chờ part nào) trước bước kế (`next`, `consume`, mở phiên).
2. **Trạng thái part.** `state` thuộc `merged`, `bỏ`, `chưa làm`, `đang làm`, `im lặng`. `im lặng` là part `đang làm` mà cả ledger của part lẫn commit mới nhất ở repo của part đều cũ hơn ngưỡng `--stale-minutes` (mặc định 30, cùng giá trị mặc định của khoá `statusStaleMinutes` mà `aip status` đọc; `dispatch.mjs status` không đọc khoá đó, nên root truyền `--stale-minutes` khi đã đặt giá trị khác). Part đã ghi `Part: complete` không bị coi là im lặng: đó là part chờ root merge. `waiting_on` liệt kê Phụ thuộc chưa `merged` của part `chưa làm`.
3. **Chỉ báo khi `report_user`.** Chỉ `im lặng` mang `report_user: true`. Root báo người dùng về một part chỉ khi part đó có `report_user: true`: nêu part, task, thời điểm hoạt động cuối, rồi hỏi tiếp tục chờ hay xử lý theo "Part vướng" của `task-loop-parts.md`. Mọi trường hợp khác (part `đang làm` còn hoạt động, part `chưa làm` chờ Phụ thuộc, root đang chờ thông báo subagent nền) root không nhắn "đang chờ" và không báo người dùng; kết thúc lượt trong im lặng.
4. **Tạm dừng.** Root không còn việc làm được ngay thì ghi `Paused until <giờ>` vào ledger `root/progress.md` trước khi kết thúc lượt. Dòng này không có tiền tố sự kiện nào của `ledger.mjs` hay `aip status`, nên cả hai nhận mà không đổi trạng thái part (đã kiểm ở `validateLine` của `ledger.mjs` và `blockedReason` của `cli/lib/status.mjs`). Lần tỉnh dậy sau, root đọc dòng này cùng kết quả `dispatch.mjs status`.
5. **Lịch đánh thức chỉ hỗ trợ.** Lịch đánh thức (lệnh lập lịch, vòng lặp, thông báo của app) chỉ giúp root tỉnh dậy sớm hơn; không coi nó là cơ chế bảo đảm vì lịch có thể không chạy. Trạng thái đúng nằm trong ledger root và Bảng part, root tỉnh dậy bằng cách nào cũng làm bước 1.

## Cổng người duyệt

Root dừng và hỏi người dùng ở đúng bốn chỗ:

1. Duyệt design (trước khi viết plan).
2. Duyệt plan (trước khi chọn chế độ).
3. Part vướng loại "người dùng" của `task-loop-parts.md`, mục "Part vướng".
4. G3 / kết thúc nhánh (skill `branch-finish`): duyệt diff cả nhánh, rồi merge local hoặc push theo lựa chọn người dùng.

Giữa hai part không hỏi người dùng, trừ khi cần chọn cách chạy nhóm (câu hỏi gom một thẻ) hoặc gặp một trong bốn chỗ trên. Merge local của part vào `feature/<slug>` được đồng ý khi người dùng chọn chế độ điều phối (cùng quy tắc với `partRunner` của `task-loop-parts.md`). Push và merge vào nhánh gốc chỉ ở bước kết thúc nhánh, khi người dùng xác nhận.

## Vòng sửa và Blocked

- Mỗi task có tối đa 3 vòng sửa finding (đã có ở `task-loop-review.md`, mục "Breaker và `Ruling:`"). Hết vòng 3 mà còn finding mở, root phán `Ruling:` hoặc hỏi người dùng.
- Đầu ra hỏng: giao lại cho worker, tối đa 2 lần; không tính vào 3 vòng sửa.
- Khi cần vòng thứ 4 hoặc đầu ra hỏng quá 2 lần: root ghi `Blocked: <lý do>` vào ledger của part, dừng part đó, hỏi người dùng. Không chạy vòng 4 và không dùng `max_attempts` (đó là ngưỡng của `graph.json`, không áp cho part).
- Worker `blocked` kèm `questions[]`: root thử trả lời từ design hoặc plan trước; chỉ hỏi người dùng khi câu hỏi thuộc loại dừng của `task-loop-review.md`.

## Handoff

- Trạng thái nằm trong file, không nằm trong hội thoại. Nguồn sự thật: Bảng part trong design và ledger `.aip/runs/<request>/root/progress.md`.
- Root xác định part kế chỉ từ hai nguồn đó: `dispatch.mjs next <dir>` trả part có mọi Phụ thuộc `merged` và bản thân chưa `merged`, không có `bỏ`.
- Khi context của root vượt khoảng 40% (mềm) hoặc 60% (cứng) cửa sổ, ghi `handoff.md` và mở phiên mới. Ngưỡng này là heuristic của team [Inference].
- `handoff.md` nằm ở `.aip/runs/<request>/root/handoff.md`, không nằm ở `docs/requests/<request>/`: thư mục request từ 2026-12-07 chỉ giữ tài liệu quyết định (W27 của `check-request.mjs`).
- Hook SessionStart tự nhận handoff đã được git theo dõi, hoặc đường dẫn khai trong `handoffPath` của `.claude/aip-gate.json`. File ở `.aip/` không được git theo dõi, nên cần khai `handoffPath`, hoặc dựa vào đuôi ledger mà `ledgerInject` đã nạp [Inference].
- Ràng buộc của app (đã quan sát, ADR-0006): `start_session` chỉ gọi được trong lượt người dùng gõ. Root không mở được phiên part khi đang chờ `SendMessage` từ worker; khi đó ghi `Blocked:` và chờ người dùng nhắn (mục "Mở phiên part").

## Model

Root chạy `sonnet` (dòng "Root orchestration session" của bảng routing trong `AGENTS.md`); `opus` chỉ ở phiên mới khi thiết kế, review toàn nhánh, review bảo mật hoặc debug khó. Worker theo `model-routing.md`: `haiku` cho việc máy móc, `sonnet` cho việc logic, `opus` cho review toàn nhánh.
