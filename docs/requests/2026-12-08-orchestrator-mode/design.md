# Thiết kế: Chế độ điều phối part (orchestrator) từ phiên brainstorming

- Ngày: 2026-12-08
- Trạng thái: approved — design và plan đã duyệt ngày 2026-12-08, kèm các quyết định ở mục "Quyết định đã chốt" (đánh dấu **[người dùng chốt]**); chưa thực thi
- Requirement: không có

## Vấn đề và lý do

Repo đã có các mảnh để chạy một request chia part: phiên riêng cho từng part (ADR-0006, `partRunner: session`), worker song song theo part (`git-worktree`, `references/parallel-agents.md`, `check-partition.mjs`), kết quả có khuôn (`agent_result`, dòng `aip-report`, `result-check.mjs`), và ledger `.aip/runs/`. Chưa có vòng nối các mảnh này: không có một phiên đứng ra chia việc, giao từng part, thu kết quả, kiểm lại rồi chọn bước kế. ADR-0006 ghi rằng người dùng phải nhắn tay giữa các nhóm để phiên gốc đi tiếp.

### Hiện trạng (Bước 1, chỉ đọc)

| Phần | Đã có | Thiếu hoặc lệch best practice |
|---|---|---|
| brainstorming (`SKILL.md`, 4 reference, `scripts/route.mjs`) | `brief.md` có khối `## Định tuyến`; `route.mjs` chọn `chosen`/`candidates` tất định từ bảng Registry của `workflows/orchestrator/WORKFLOW.md`; `route-đã-duyệt` và `Trạng thái: approved` ghi sau khi người dùng duyệt. Brainstorm chỉ chạy ở session chính. | Đầu ra chỉ là một workflow hoặc skill. Không có bước chia part, giao việc hay thu kết quả. Phiên dừng sau khi brief được duyệt. |
| plan-execution: "Chế độ part" (`references/task-loop.md`, `SKILL.md`) | `partRunner` (`subagent` / `session` / `sequential`); hỏi cách chạy trước mỗi nhóm Song song; subagent part chạy nền (`general-purpose`, `sonnet`); phiên part nhận khối bàn giao (bước 6). | Chưa có cơ chế thu kết quả thống nhất cho part. Điều kiện "song song khi check-partition không báo P1/P2/P4" nằm trong text (bước 4), nhưng `check-partition` chỉ cảnh báo, không chặn. |
| `scripts/autonomy.mjs` (`mergeLocal`, `cleanup`, `partRunner`, `planRunner`) | Đọc khoá; `--set` ghi qua script, không sửa `aip-gate.json` bằng Edit. | Khoá chỉ là gợi ý thứ tự lựa chọn. Chưa có khoá cho chế độ điều phối. |
| `scripts/workspace.mjs`, ledger `.aip/runs/<request>/<part>/progress.md` | Ledger nằm ngoài repo, git-ignored; `root/` là ledger của session gốc; có `Part: complete`, `Blocked:`, `Unblocked:`; SessionStart bơm đuôi ledger. | Ledger không ghi thời điểm giao, worker, nhánh của từng lần giao. |
| `references/finish.md` | Thứ tự kết thúc nhánh; merge local theo khoá `mergeLocal`; dọn worktree; đóng phiên con. | Không có bước đối chiếu `git diff --name-only` của từng part với `**Files:**` trước khi merge part. Bước "Đối chiếu sau commit" chỉ áp cho task cỡ Nhỏ. |
| `references/model-routing.md`, `AGENTS.md` (bảng Model and session routing) | Haiku cho việc máy móc, sonnet cho việc logic, opus cho review toàn nhánh; root orchestration session là opus; execution session là sonnet. | Khớp best practice 7. Chưa rõ session gốc của chế độ này theo dòng nào của bảng (xem Để builder quyết). |
| ADR-0006 (Accepted, 2026-12-08) | Phiên gốc tự mở phiên part bằng `start_session` trong lượt người dùng; bị từ chối thì đưa thẻ một lần bấm. | [Unverified] Theo ADR, app chỉ cho `start_session` trong lượt người dùng hoặc chuỗi `<side-sessions-event>` ngay sau đó. Root không tự mở phiên khi đang chờ `SendMessage` từ worker. Chế độ này phải chịu ràng buộc đó. |
| `core/skills/git-worktree/references/parallel-agents.md` | Song song chỉ giữa các part; write set rời nhau; nhánh `worktree-<slug>-p<nn>`; merge `--no-ff`; dọn bằng `git worktree remove`. | Khớp best practice 2. Thiếu: không có bước máy kiểm diff của worker so với write set. [Inference] Ghi "tối đa 3 agent cùng lúc" là heuristic, không phải giới hạn đã đo. |
| `core/skills/artifact-templates/scripts/check-partition.mjs` (P1–P5) | P1 ghi trùng file, P2 ghi file chung, P4 Consumes/Produces cùng nhóm, P5 tên không có backtick. Đọc `## Bảng part` của design và `parts/<nn>/plan.md`. | Chỉ cảnh báo (advisory). Không nằm trong luồng giao việc. |
| Result contract (`core/principles/workflow-output-contract.md`) | `agent_result` (`status: completed \| failed \| blocked`, khoá theo vai, `questions[]` khi blocked); dòng `aip-report v1` (`status: complete \| blocked \| failed`, ≤400 ký tự, không ghi ledger); mục "Kiểm đầu ra worker" (đầu ra hỏng giao lại tối đa 2 lần); `result-check.mjs --role worker` và `--line`. | Hai tập giá trị `status` khác nhau (`completed` ở `agent_result`, `complete` ở `aip-report`). Đây là điểm lệch cần chốt, không phải thiếu. |
| `max_attempts` (`graph.json`, request supervisor-worker-contract) | Ngưỡng quay ngược của cạnh `on_fail` trong workflow; mặc định 2; lần thứ `max_attempts + 1` → `ask_user`. | Là ngưỡng của graph workflow, không áp cho part. Contract tách bộ đếm vòng task (3 vòng sửa) khỏi `max_attempts`; chế độ này giữ nguyên cách tách đó. |
| `workflows/orchestrator/WORKFLOW.md` | Registry, Bước 1–4; dòng 68: "Orchestrator không dispatch agent, không sửa code". | Trùng tên và trái vai: `orchestrator` đã là phân loại và chạy workflow, và bị cấm dispatch. Chế độ mới dispatch part. Không sửa Registry; tài liệu dùng tên khác (xem Quyết định đã chốt, mục 1). |
| `core/skills/using-aip/references/agents-in-ci.md` | Lệnh `claude -p` với `--permission-mode dontAsk`, `--allowedTools`, `--max-turns`, `--max-budget-usd`; token chỉ đọc; môi trường được bảo vệ cho push. | Các cờ chỉ có trong văn bản: grep toàn repo (trừ `docs/`) không thấy code nào đặt `--max-turns` hay `--max-budget-usd`. [Inference] Công cụ Agent trong phiên không có tham số cap chi phí tương đương (đối chiếu schema công cụ của phiên này). |
| Lệnh `aip mode` (`cli/index.mjs`) | `aip mode guarded \| confined \| open \| status`, là chế độ quyền. | Từ "mode" đã mang nghĩa khác. Tài liệu không dùng "mode" đứng một mình cho chế độ điều phối. |

## Quyết định đã chốt

Các mục đánh dấu **[quyết định của agent]** là lựa chọn agent tự đưa ra; người duyệt có thể đổi ở cổng design.

1. **Tên và vị trí.** Chế độ là một phần của `plan-execution`, không phải skill mới và không phải workflow mới. Trong tài liệu gọi là "chế độ điều phối part"; tên "mode orchestrator" của yêu cầu chỉ dùng trong tiêu đề. Lý do: `workflow-orchestrator` đã giữ tên `orchestrator` và cấm dispatch; `aip mode` đã giữ từ "mode". **[người dùng chốt: theo đề xuất]**
2. **Phiên gốc là phiên brainstorming.** Sau khi brief được duyệt và người dùng chọn chế độ này ở thẻ, phiên brainstorming trở thành root: nó giữ design, plan, ledger `root/`, Bảng part, và là nơi duy nhất ghi trạng thái part. Root không sửa code: `SKILL.md` của plan-execution ghi "session chính không tự sửa code" (bảng vai trò, dòng về vòng sửa). Root chạy `opus` (dòng root orchestration session của `AGENTS.md`). **[người dùng chốt: theo đề xuất, opus]**
3. **Không thêm định dạng báo cáo mới.** Worker ghi `agent_result` vào file report (`report_file`) và trả đúng một dòng `aip-report v1`. Root kiểm bằng `result-check.mjs --role worker` và `--line`. **Bộ giá trị `status` được chuẩn hoá** về `completed | failed | blocked` cho cả `agent_result` và dòng `aip-report`: dòng `aip-report` đổi `status=complete` thành `status=completed`. Ledger giữ `Part: complete` và `Task n: complete` vì đó là chữ của ledger, không thuộc contract. Thay đổi này nằm ở part 05. **[người dùng chốt: chuẩn hoá; chọn bộ `completed` vì `result-check.mjs` đã kiểm bộ đó ở `agent_result`; đảo chiều được nếu người dùng muốn bộ `complete`]**
4. **Ba loại worker đã có, không thêm loại mới.** `subagent` (công cụ Agent, nền, trong phiên), `session` (phiên riêng qua `start_session`, ADR-0006), `sequential` (root làm trong chính nó). CI (`claude -p`) không thuộc chế độ này; chỉ được dùng làm đường riêng cho cờ cap chi phí (mục 8).
5. **Brief tự đủ.** Brief = nguyên văn mục `### Task` trong `parts/<nn>-<slug>/plan.md` (đã có ở `task-brief.mjs`), cộng năm mục do root sinh: mục tiêu (từ design), file được ghi (hợp `**Files:**` của part), lệnh kiểm và kết quả mong đợi, định dạng báo cáo (mục 3), đường dẫn ledger và plan của part. Worker không đọc hội thoại của root. **[quyết định của agent]**
6. **Gate song song là chặn, không phải cảnh báo, trong chế độ này.** Root không giao nhóm Song song khi `check-partition` báo P1, P2 hoặc P4. Không đổi `check-partition` (vẫn cảnh báo khi chạy độc lập). **[người dùng chốt: chặn. Câu trả lời "2 recommand" được đọc là đề xuất của câu hỏi 3; xác nhận lại nếu sai]**
7. **Root kiểm lại mỗi part trước khi merge.** `git diff --name-only <base>..HEAD` phải là tập con của `**Files:**` của part; root chạy lệnh kiểm của task; root tự lấy `hash` bằng `git rev-parse`, không tin `hash` và `tests` trong báo cáo. Sau đó `merge --no-ff` vào `feature/<slug>`. Mục này mở rộng bước "Đối chiếu sau commit" hiện chỉ áp cho task cỡ Nhỏ.
8. **Chi phí và vòng lặp.** Vòng sửa tối đa 3 lần mỗi task (đã có ở `task-loop.md`, mục "Breaker và `Ruling:`"); hết vòng thì root phán `Ruling:` hoặc hỏi người dùng, không chạy vòng 4 và không dùng `max_attempts`. Cờ `--max-turns`, `--max-budget-usd`, `--allowedTools` chỉ áp cho worker chạy qua `claude -p`. Worker trong phiên không có cap chi phí do aip đo; giới hạn của họ là phạm vi brief và 3 vòng sửa. **[Inference] dựa trên schema công cụ hiện tại.**
9. **Trạng thái nằm trong file.** Nguồn sự thật: `.aip/runs/<request>/root/progress.md` và cột Trạng thái của Bảng part. Root ghi trạng thái part (`đang làm`, `merged <hash>`) rồi commit, theo quy tắc sẵn có của `task-loop.md` bước 5. Handoff ghi ở `.aip/runs/<request>/root/handoff.md`, không ở `docs/requests/<request>/`, vì `check-request` cảnh báo W27 với file làm việc trong thư mục request dated từ 2026-12-07. [Inference] Hook SessionStart tự nhận `handoff.md` đã được git theo dõi, hoặc đường dẫn khai trong `handoffPath`; file ở `.aip/` không được git theo dõi nên cần khai `handoffPath`, hoặc dựa vào `ledgerInject`, vốn đã nạp đuôi ledger.
10. **Cổng người duyệt.** Chỉ dừng ở: duyệt design, duyệt plan, part vướng loại "người dùng" của `task-loop.md`, và G3 kết thúc nhánh (`finish.md`). Merge local part vào `feature/<slug>` được duyệt bởi câu trả lời chọn chế độ, theo quy tắc `partRunner` hiện có. Không push.
11. **Ràng buộc của phiên part.** Với worker `session`, root đi tiếp sau khi phiên part báo kết quả chỉ khi chuỗi `<side-sessions-event>` đến; nếu không, người dùng phải nhắn. Đây là hệ quả của ADR-0006 [Unverified]. Với worker `subagent`, root nhận thông báo khi worker nền kết thúc (theo mô tả của công cụ Agent [Inference]).

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given brief `Trạng thái: approved` với route `workflow-feature` hoặc `workflow-bugfix` và design có `## Bảng part` với ít nhất hai part, When người dùng chọn chế độ điều phối ở thẻ sau khi duyệt plan, Then root đặt Trạng thái `đang làm` cho part trước khi giao và chỉ giao part có mọi Phụ thuộc đã `merged`.
- [ ] **AC1.2** — Given một part vừa trả báo cáo, When root consume, Then `result-check.mjs --role worker` đạt trên report file và `git diff --name-only` là tập con của `**Files:**` của part; vi phạm bất kỳ mục nào là đầu ra hỏng, giao lại cho chính worker tối đa 2 lần.
- [ ] **AC1.3** — Given worker ghi một dòng `aip-report v1`, When root đọc, Then dòng đó đạt `result-check.mjs --line` và dài tối đa 400 ký tự; root không dùng `hash` và `tests` do worker ghi mà tự chạy `git rev-parse` và lệnh kiểm.
- [ ] **AC2.1** — Given part sắp giao, When root sinh brief, Then brief có đủ năm mục (mục tiêu, file được ghi, lệnh kiểm và kết quả mong đợi, định dạng báo cáo, đường dẫn ledger và plan của part) và chỉ lấy dữ liệu từ design, plan của part và ledger, không từ hội thoại.
- [ ] **AC2.2** — Given một nhóm Song song, When root chuẩn bị giao, Then `check-partition` không báo P1, P2 hoặc P4 cho nhóm đó; nếu báo, root không giao nhóm và báo người dùng. Trong một part, các task chạy tuần tự.
- [ ] **AC3.1** — Given worker chạy qua `claude -p`, When root dựng lệnh, Then lệnh có `--permission-mode dontAsk`, `--allowedTools` không rỗng, `--max-turns` và `--max-budget-usd` đều có giá trị.
- [ ] **AC3.2** — Given một task đã dùng hết 3 vòng sửa, When cần vòng thứ 4, Then root ghi `Blocked:` vào ledger của part và hỏi người dùng; không chạy vòng 4 và không dùng `max_attempts`.
- [ ] **AC4.1** — Given root bị compact hoặc phiên mới mở, When root tiếp tục, Then root xác định part kế (Phụ thuộc đã `merged`, bản thân chưa `merged`, không `bỏ`) chỉ từ design.md và ledger, không cần hội thoại cũ.
- [ ] **AC4.2** — Given root cần handoff, When ghi, Then file nằm ở `.aip/runs/<request>/root/handoff.md` và `check-request` không báo W27 cho thư mục request.
- [ ] **AC5.1** — Given một lần chạy không có part vướng, When root xử lý các part, Then root chỉ dừng ở cổng design, cổng plan, part vướng và G3 kết thúc nhánh; giữa hai part không hỏi người dùng. Kiểm bằng nhật ký lần chạy thử (xem Kiểm thử), không có test tự động.
- [ ] **AC5.2** — Given mọi part đã xong, When root kết thúc nhánh, Then root không push và không merge vào nhánh gốc khi chưa có xác nhận của người dùng; mỗi part merge vào `feature/<slug>` bằng `--no-ff`.

## Thiết kế

### Luồng

1. Brainstorm (root) → brief `approved` → route hiện có (`workflow-feature` hoặc `workflow-bugfix`).
2. Viết design và plan; `check-request` và `check-partition` chạy trước cổng người duyệt. Người duyệt duyệt design, rồi plan.
3. Người duyệt chọn chế độ điều phối ở thẻ sau khi duyệt plan (chỉ khi `## Bảng part` có ít nhất hai part; nếu không thì dùng plan-execution thường).
4. Root ghi `Mode: điều phối part` vào `root/progress.md`, rồi lặp theo thứ tự Phụ thuộc và nhóm Song song:
   - a. Chạy `check-partition` cho nhóm; có P1/P2/P4 thì dừng nhóm và báo người dùng.
   - b. Đặt `đang làm` cho part, commit.
   - c. Part song song: tạo worktree `.claude/worktrees/<slug>-p<nn>/`, nhánh `worktree-<slug>-p<nn>`, cắt từ `feature/<slug>` (skill `git-worktree`).
   - d. Sinh brief; giao worker theo `partRunner`.
   - e. Nhận báo cáo; chạy consume (mục 5 bên dưới).
   - f. Đạt: chạy lệnh kiểm của root, commit (hoặc nhận commit của worker part `subagent`, như `inline.md`), `merge --no-ff`, ghi `Part: complete` và `merged <hash>`.
   - g. Không đạt: giao lại cho chính worker, tối đa 2 lần (đầu ra hỏng); quá 3 vòng sửa của task thì `Blocked:`.
5. Consume (`dispatch.mjs consume`): `result-check --role worker` trên report; `git diff --name-only` ⊆ `**Files:**`; dòng `aip-report` đạt `--line`. Kết quả là JSON `{ok, violations[], next}`; script không ghi gì ngoài stdout.
6. Hết các nhóm: review cuối toàn nhánh (opus) theo `final-review.md`, rồi `finish.md`.

Script mới `scripts/dispatch.mjs` (zero-dep Node, chỉ đọc file, trả JSON) có bốn lệnh: `plan` (thứ tự part và nhóm từ Bảng part), `brief <part>` (in brief), `consume <part> <report.md>` (kiểm đầu ra), `next` (part kế từ Bảng part và ledger). Lệnh CI (`brief --ci`) in lệnh `claude -p` có đủ cờ cap.

## Bảng part

| Part | Phụ thuộc | Song song | Trạng thái |
|---|---|---|---|
| 05-status-unify | — | — | chưa làm |
| 01-orchestrator-protocol | — | — | chưa làm |
| 02-dispatch-scripts | 01-orchestrator-protocol, 05-status-unify | A | chưa làm |
| 03-brainstorm-handoff | 01-orchestrator-protocol | A | chưa làm |
| 04-wiring-and-pins | 02-dispatch-scripts, 03-brainstorm-handoff | — | chưa làm |

Ghi chú: nhóm A (02 và 03) ghi tập file rời nhau: 02 chỉ ghi `core/skills/plan-execution/scripts/dispatch.mjs` và test của nó; 03 chỉ ghi `core/skills/brainstorming/`. Cả hai đều phụ thuộc 01 nên không cùng nhóm với 01. Part 05 chạy trước 02 vì `dispatch.mjs` gọi `result-check.mjs` và phải nhận bộ `status` đã chuẩn hoá; 05 không thuộc nhóm nào vì sửa `result-check.mjs`, file mà 02 chỉ gọi.

## Ảnh hưởng spec

- workflows: thêm R36 (R29 đổi `complete` thành `completed`)

## Ngoài phạm vi và anti-goal

- Không sửa `plugins/`, `core/`, `workflows/` trong phiên này; chỉ viết tài liệu request.
- Không thêm định dạng báo cáo mới, loại worker mới, workflow mới hay dòng mới trong Registry. Việc chuẩn hoá `status` (mục 3) là đổi giá trị trong định dạng có sẵn, không phải định dạng mới.
- Không biến `workflow-orchestrator` thành chế độ này; quy tắc "không dispatch" của nó giữ nguyên.
- Không thiết kế pipeline CI. Cờ `claude -p` chỉ được nêu cho worker CI.
- Không ADR trong phiên này. ADR-0007 (nếu cần) là bước sau, người chốt Status là chủ repo.
- Không tự push, không merge vào `master`.

## Ràng buộc

- Hook `guard-files` chỉ áp `writeScope` cho agent có khai scope. Brief phải ghi file được phép, và root phải kiểm diff, vì worker thường không có `writeScope`.
- Phiên part và subagent không gọi được agent khác (`task-loop.md`, "Chế độ part" bước 6). Không có review từng task trong part `subagent`; review cuối toàn nhánh vẫn chạy.
- Không chạy quá khoảng 3 agent cùng lúc [Inference, heuristic của `parallel-agents.md`].
- Sửa file core cần bump `core/.manifest.json`, chạy `node cli/lib/versions.mjs --lock`; `plugins/_versions.lock.json` là file chung, chỉ phiên chính làm (P2).

## Kiểm thử

- Part 02 (`test/content/orchestrator-dispatch.pin.mjs`): `plan` cho thứ tự và nhóm đúng; `brief` có đủ năm mục; `consume` từ chối diff ngoài `**Files:**`, từ chối dòng `aip-report` sai định dạng hoặc dài quá 400 ký tự; `brief --ci` có đủ `--permission-mode dontAsk`, `--allowedTools`, `--max-turns`, `--max-budget-usd`; `next` chọn đúng part chỉ từ file.
- Part 04 (`test/content/orchestrator-wiring.pin.mjs`): tài liệu nêu đủ bốn cổng người duyệt, nêu "không push", đường dẫn handoff ở `.aip/runs/`, và ngưỡng 3 vòng sửa. Đây là pin kiểm chuỗi văn bản, yếu hơn kiểm hành vi.
- Chạy `npm test` sau khi build; bump version của `core` và chạy lock ở bước gộp.
- Kiểm tay: một lần chạy thử trên repo tạm, không dùng repo này. Ghi nhật ký vào `research/` của request sau khi chạy. Đây là cách duy nhất kiểm AC5.1 và hành vi `start_session`.
- Đây là request tài liệu: `check-request.mjs` và `check-partition.mjs` chạy trước cổng người duyệt.

## Để builder quyết

- Lệnh kiểm `consume` gọi `check-partition` và `result-check` qua đường dẫn tới skill khác (kiểu `node <thư mục skill artifact-templates>/scripts/...`), không import. Đề xuất theo cách `route.mjs` đang gọi.

## Rủi ro và câu hỏi mở

- [Unverified] Ràng buộc `start_session` theo ADR-0006: chưa kiểm ngoài một lần chạy thử. Nếu sai, phiên part `session` cần người dùng nhắn ở mỗi nhóm.
- Không có cap chi phí do aip đo cho worker trong phiên. Mục 8 chỉ dựa vào 3 vòng sửa và phạm vi brief.
- Root đọc lại design và plan mỗi lần được đánh thức; với nhiều part, ngữ cảnh tăng. Ngưỡng 40–60% của team là heuristic [Inference].
- Xung đột với phiên khác đang chạy (xem bên dưới).

### Vùng chạm với phiên khác

- `core/skills/plan-execution/SKILL.md`, `references/task-loop.md`, `references/finish.md`: phiên `engineering-standardize` đang chạy (ledger `.aip/runs/2026-12-08-engineering-standardize/root/progress.md` ghi Task 3 đã xong, Task 4 đang bắt đầu, và một dòng minor về `finish.md`). Part 04 phải chờ phiên đó merge; không sửa các file này trong phiên này.
- `core/skills/brainstorming/`: phiên `brainstorm-runtime-log` đang chạy. [Inference] Đoán từ tên phiên, chưa đọc nhánh của nó. Part 03 phải chờ hoặc kiểm xung đột trước khi giao.
- `core/principles/workflow-output-contract.md`, `core/skills/plan-execution/scripts/result-check.mjs`, `core/skills/plan-execution/references/inline.md` (dòng nói về aip-report): part 05 sửa theo quyết định chuẩn hoá `status`. Nếu phiên `engineering-standardize` đang sửa cùng các file này, part 05 phải chờ phiên đó merge.
- `plugins/_versions.lock.json`, `core/.manifest.json`, `docs/specs/workflows/spec.md`: chỉ phiên chính ở bước gộp.
- `ac-input-normalization-n`, `minor-triage`, `review-backlog`: không biết file nào đang chạm; chưa kiểm được trong phiên này.

## Minor còn mở

Không có.
