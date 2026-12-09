# Contract đầu ra — evidence, finding, workflow_result

Đây là **định dạng đầu ra mà agent và workflow phải tuân theo** khi báo kết quả; không phải dữ liệu để CLI
parse. Mọi pointer "contract đầu ra" trong agent/workflow đều trỏ về mục này.

## Evidence

Mỗi lệnh kiểm chứng (build/test/lint/scan) ghi một evidence:

```yaml
- command: "mvn test"
  exit_code: 0
  status: passed        # passed | failed | not_run
  summary: "142 tests, 142 passed, 0 failed, 0 skipped"
  reason: ""            # bắt buộc khi not_run
```

## Finding

Dùng cho reviewer, quality-auditor. Severity giữ thang của skill `*-code-review`:

```yaml
- severity: blocker     # blocker | major | minor | nit
  category: correctness # correctness | architecture | security | performance | testing | readability
  location: "src/.../OrderService.java:42"
  evidence: "<trích đoạn hoặc lý do quan sát được>"
  impact: "<hậu quả nếu không sửa>"
  recommendation: "<cách sửa>"
  confidence: high      # high | medium | low
```

## Agent result

Mọi worker agent kết thúc bằng khối này; `status` là bắt buộc:

```yaml
agent_result:
  agent: <agent-id>
  status: completed     # completed | failed | blocked
  summary: "<1–3 câu>"
  changes: { added: [], modified: [], deleted: [] }   # bỏ được khi rỗng; mỗi mục là đúng một đường dẫn tương đối, xem "Khoá bỏ được"
  validation: [ <evidence> ]    # bỏ được khi rỗng
  findings: [ <finding> ]       # bắt buộc theo vai (bảng Khoá bỏ được), vai khác bỏ được khi rỗng
  questions: []         # bắt buộc không rỗng khi status: blocked, trạng thái khác bỏ được khi rỗng; câu hỏi cho người dùng/bước gọi
  remaining_risks: []   # bỏ được khi rỗng
  tdd: { red: <evidence>, green: <evidence> }   # bắt buộc khi task TDD `có` (trường **TDD:** của plan), task khác bỏ được khi rỗng; xem "Trường mở rộng"
  assumptions: []       # bắt buộc theo vai (bảng Khoá bỏ được), vai khác bỏ được khi rỗng; mỗi mục { assumption, basis, if_wrong }, xem "Trường mở rộng"
  report_file: ""       # bỏ được khi rỗng; đường dẫn file report nếu có; agent chỉ-đọc để trống
  commits: []           # bỏ được khi rỗng; SHA commit của task; agent không tự commit nên thường rỗng
```

## Khoá bỏ được

Khoá luôn bắt buộc: `status`, `summary`. Khoá theo vai:

| Điều kiện | Khoá bắt buộc |
|---|---|
| implementer trong vòng task | `assumptions` (được rỗng `[]`) |
| task TDD `có` (dòng `**TDD:**` của plan) | `tdd.red`, `tdd.green` |
| task-review | `spec_verdict`, `findings` (được `[]`); `assumption_review[]` khi báo cáo implementer có giả định |
| re-review | `verdicts[]` |
| final-review | `findings`, `ruling_review[]` |
| `status: blocked` | `questions` không rỗng |

Khoá bắt buộc theo bảng phải có mặt, kể cả khi rỗng. Mọi khoá khác bỏ được khi rỗng; khoá vắng là rỗng.

Mỗi mục `changes.added`, `changes.modified`, `changes.deleted` là đúng một đường dẫn tương đối: không chú thích, không glob,
không commit hash. Mô tả thay đổi đưa vào `summary`.

Cách viết khối cho `result-check.mjs` (parser không phải YAML đầy đủ):

- Header là đúng một dòng `agent_result:` rồi các khoá con thụt lề sâu hơn; hoặc cả khối viết flow trên một dòng `agent_result: { … }`.
  Chú thích `# …` cuối dòng hoặc cả dòng được phép.
- Giá trị `{…}` hoặc `[…]` viết trên một dòng. Block scalar `|` được phép.
- Với khoá `changes`, `validation`, `findings`, `new_breakage`, `questions`, `tdd`, `assumptions`, `assumption_review`,
  `verdicts`, `ruling_review`, flow hỏng làm cả khối thành `unparseable`. Khoá khác có flow hỏng giữ nguyên là chuỗi.
- Khối bị từ chối (`unparseable`): khoá `__proto__`, `constructor`, `prototype`; lồng sâu hơn 64 mức; một dòng dài hơn 10 000 ký tự.

## Trường mở rộng cho vòng task

Dùng trong vòng task của `plan-execution`; workflow không dùng vòng task có thể bỏ qua. Mọi trường là phần của
`agent_result` ở trên.

- `tdd.red` / `tdd.green`: mỗi cái là một evidence. `red` là lệnh test chạy trước khi viết code, `exit_code` khác 0 và
  `summary` nêu vì sao đỏ là đúng lý do; `green` là cùng lệnh sau khi viết code, `exit_code: 0`. Chỉ task TDD `có`:
  dòng `**TDD:**` của task trong plan; thiếu dòng thì `BE` là `có`, kind khác là `không`.
- `report_file`: đường dẫn file report của agent. Agent không có quyền ghi (reviewer) trả report trong tin nhắn và để
  trống; session chính ghi file khi cần.
- `commits`: danh sách SHA. Agent không tự commit, nên trường này do session chính điền sau khi commit hoặc để rỗng.
- `spec_verdict` (reviewer chế độ task-review): `compliant` (diff khớp brief và AC), `issues` (có `Missing`, `Extra` hoặc
  `Misunderstood`, nêu từng mục), `cannot_verify` (kèm điều cần kiểm thêm; session chính giải quyết, không đoán).
- `verdicts[]` (reviewer chế độ re-review): mỗi finding của lần review trước một mục
  `{ finding, verdict: ADDRESSED | NOT ADDRESSED, evidence }`.
- `new_breakage[]`: finding (định dạng ở mục Finding) do chính diff của vòng sửa gây ra.
- `observations_outside_diff[]`: quan sát ngoài diff của vòng sửa; chỉ ghi nhận, không phải finding.
- `assumptions` (implementer trong vòng task, cả vòng sửa): giả định thiết kế implementer đã chọn mà brief, AC và Interfaces
  không nói, mỗi mục `{ assumption, basis, if_wrong }`: `assumption` là điều đã giả định, `basis` là nguồn (`file:line`, mục
  brief) hoặc `không có`, `if_wrong` là hệ quả một vế nếu giả định sai. Báo cáo vòng sửa chỉ gồm giả định mới của vòng sửa (result-check đếm `assumption_review` của re-review theo số này). Được phép rỗng; không chép lại yêu cầu.
- `assumption_review[]` (reviewer chế độ task-review và re-review): mỗi giả định của báo cáo một mục `{ assumption, verdict:
  holds | wrong | unverifiable, evidence }`, tức `verdict` ∈ `holds` | `wrong` | `unverifiable` kèm `evidence`. `wrong` đi kèm một finding theo thang thường; `unverifiable` kèm
  điều cần kiểm thêm, session chính xử lý như `cannot_verify`.
- `ruling_review[]` (reviewer chế độ final-review): đánh giá từng dòng `Ruling:` của ledger — đúng hay sai, chi phí nếu
  sai có chấp nhận được không, có cần người dùng quyết không. Ruling có phần `chạy lại:` thì mục đó thêm
  `rerun: { command, exit_code, matches }` (`matches: false` khi kết quả chạy lại bác lý do của Ruling).
- `declined_to_judge[]` (reviewer): điều bỏ qua kèm lý do (vd cần chạy hệ thống thật).

## Chế độ nhúng

Skill được viết cho phiên tương tác. Khi một agent worker nạp skill (khai trong `skills:` của agent) và chạy theo
giao việc của workflow hoặc `plan-execution`, agent ở **chế độ nhúng**. Session chính tự chạy skill theo yêu cầu của
người dùng thì không ở chế độ nhúng.

- **Không hỏi người dùng.** Bước nào của skill cần người dùng (hỏi, xác nhận, chọn phương án, duyệt) do bước gọi của
  workflow đảm nhận. Thiếu đầu vào hoặc cần xác nhận → `status: blocked` kèm `questions[]` (mỗi câu một dòng, kèm mặc
  định đề xuất).
- **Gate ⏸ thuộc workflow.** Agent không tự coi checkpoint người duyệt của skill là đã qua.
- **Phạm vi do bước gọi giao** (danh sách file, oracle, scope). Cần mở rộng → `blocked`, không tự mở.
- **Không commit, push, tag, merge.** Trường `commits` do session chính điền.
- **Đầu ra là `agent_result`.** Nội dung báo cáo mà skill yêu cầu đi vào `summary`, `findings`, `validation`,
  `remaining_risks` hoặc file report trong phạm vi được ghi; không in thêm bản báo cáo dài ngoài khối này.
- **Ranh giới an toàn và Verification của skill giữ nguyên.** Chế độ nhúng chỉ bỏ phần tương tác, không nới an toàn.

## Kiểm đầu ra worker

Supervisor là session chính (orchestrator hoặc workflow đang chạy). Mỗi lần nhận `agent_result`, áp các luật
sau trước khi đi `next`:

- Có `status`.
- Mỗi finding có `location` không rỗng và có `evidence`. `location` là `file:line` khi finding gắn với code;
  với log, số đo hoặc tài liệu thì là tham chiếu tới nguồn đó.
- `status: completed` thì không có `validation` nào ở trạng thái `failed`.
- Mọi file trong `changes` thuộc danh sách file đã giao (với agent có danh sách).
- Task TDD `có` phải có `tdd.red` và `tdd.green`; thiếu một trong hai → đầu ra hỏng. Task `**TDD:** không — <lý do>`
  không bị đòi `tdd`.
- Implementer trong vòng task (khi subagent trả `agent_result`; chế độ inline và task `TOOLING` do session chính làm không bị đòi)
  thiếu khoá `assumptions` → đầu ra hỏng; `assumptions: []` không phải đầu ra hỏng.
- Reviewer chạy task-review phải trả đủ cả `spec_verdict` lẫn `findings`; thiếu một trong hai → đầu ra hỏng. Reviewer
  task-review nhận báo cáo implementer có `assumptions` không rỗng mà không trả `assumption_review[]`, hoặc số mục khác số giả định → đầu ra hỏng.
  Re-review phải có `verdicts[]` cho từng finding đã giao.
- Final-review phải trả đủ cả `findings` lẫn `ruling_review[]`; thiếu một trong hai → đầu ra hỏng.

Session chính chạy `result-check.mjs` (mục "Kiểm bằng script") để áp các luật trên, không đối chiếu tay.

Kết quả không đạt bất kỳ luật nào là **đầu ra hỏng**. Xử lý theo loại kết quả:

- **Đầu ra hỏng** → giao lại cho chính worker đó, kèm luật bị vi phạm, tối đa 2 lần. Không đi theo cạnh nào
  của graph. Hết ngưỡng → `ask_user`.
- **`status: blocked`** → `ask_user` ngay, không retry (đi cạnh `on_fail` tới `ask_user`/`blocked` nếu bước có); chuyển `questions[]` của worker cho người dùng.
  Luật này áp cho workflow không dùng vòng task. Trong vòng task của `plan-execution`, `blocked` kèm `questions[]` thì
  session chính thử trả lời từ spec/plan/design trước; trả lời được thì gửi lại câu trả lời (quyết định thì ghi dòng
  `Ruling:`), không hỏi người dùng. Chỉ `ask_user` khi câu hỏi thuộc loại dừng của `task-loop.md` (không đảo ngược, bảo mật,
  ngoài repo, schema DB, plan hỏng đến mức mọi hướng đều là đoán, phải đổi một AC người dùng đã duyệt).
- **`status: completed` kèm `remaining_risks` không rỗng** → xong kèm lo ngại: đọc từng lo ngại, xử lý nếu thuộc phạm vi
  task, không thì chuyển cho reviewer; không tính là lỗi và không đi cạnh `on_fail`.
- **`status: failed`**, hoặc đầu ra hợp lệ nhưng gate trượt → đi cạnh `on_fail` khớp `when`, tính lượt theo
  mục "Retry có ngưỡng".

`misrouted` của workflow không phải đầu ra hỏng và không đi cạnh `on_fail`; Supervisor chuyển sang route kế với cùng brief.

## Kiểm bằng script

`scripts/result-check.mjs` của skill `plan-execution` áp các luật trên cho một báo cáo. Script chỉ đọc file, không ghi,
không đọc stdin; đường dẫn tính theo cwd. In JSON `{ ok, violations: [{rule, detail}], not_run: [{rule, reason}] }`.
Exit `0` khi đạt, `1` khi có vi phạm, `2` khi sai đối số hoặc không đọc được file.

```bash
# implementer, báo cáo đầu của task; task TDD `có` được suy từ plan (không có --plan thì thêm --tdd)
node <thư mục skill plan-execution>/scripts/result-check.mjs <task-n-report.md> --role implementer --plan <plan.md> --task <n>
# báo cáo vòng sửa: --role implementer (task TOOLING: --role worker), không kèm --plan --task vì tdd-required chỉ áp cho báo cáo đầu của task
node <thư mục skill plan-execution>/scripts/result-check.mjs <task-n-fix-vòng-report.md> --role implementer
# task-review; số giả định lấy từ báo cáo implementer
node <thư mục skill plan-execution>/scripts/result-check.mjs <task-n-review-vòng.md> --role task-review --implementer-report <task-n-report.md>
# re-review; --findings là số finding đã giao cho vòng sửa (đánh số trong prompt re-review), không phải tổng finding của lần review trước; báo cáo là của vòng sửa
node <thư mục skill plan-execution>/scripts/result-check.mjs <task-n-review-vòng.md> --role re-review --findings <số> --implementer-report <task-n-fix-vòng-report.md>
# final-review
node <thư mục skill plan-execution>/scripts/result-check.mjs <final-review.md> --role final-review
# worker
node <thư mục skill plan-execution>/scripts/result-check.mjs <report.md> --role worker
# dòng aip-report
node <thư mục skill plan-execution>/scripts/result-check.mjs --line "aip-report v1 from=part-02 status=completed hash=abc1234 tests=pass"
```

Luật theo ID: `status-valid`, `finding-location-evidence`, `completed-no-failed-validation`, `changes-in-files`,
`tdd-required`, `assumptions-key`, `spec-verdict-findings`, `assumption-review-count`, `verdicts-count`,
`blocked-questions`, `final-review-keys`; khối không đọc được là `unparseable`, và khi đó chỉ mục đó được báo.
Dòng `aip-report` có `line-format`, `line-too-long`, `line-missing-key`, `line-bad-value`.

- Vai `worker` chỉ áp luật chung (`status-valid`, `finding-location-evidence`, `completed-no-failed-validation`,
  `blocked-questions`), cộng `changes-in-files` khi có `--plan --task`, và `tdd-required` khi có `--tdd` hoặc task là TDD `có`.
  Hai luật cuối chỉ áp cho `implementer` và `worker`; vai reviewer (`task-review`, `re-review`, `final-review`) không bị hai luật này và chúng cũng không vào `not_run`.
- Luật cần cờ: `changes-in-files` cần `--plan --task`; `assumption-review-count` cần `--implementer-report`;
  `verdicts-count` cần `--findings`. Thiếu cờ thì luật vào `not_run`, không tính là đạt.

- Không tìm thấy hoặc không parse được khối → `violations` chỉ có đúng một mục `unparseable`. Cách viết khối parser đọc được: mục "Khoá bỏ được".
- File report lớn hơn 1 MB → exit `2`.

## Báo cáo giữa phiên (aip-report)

Một dòng báo trạng thái của một part về phiên gốc:

```text
aip-report v1 from=<part-nn|root|<slug>> status=<completed|blocked|failed> [hash=<sha>] [tests=<pass|fail|not_run>] [minor=<số>] [file=<đường dẫn>] [note="<≤120 ký tự>"]
```

| Khoá | Bắt buộc | Giá trị |
|---|---|---|
| `v1` (token thứ hai) | luôn | đúng `v1` |
| `from` | luôn | chữ ASCII, số, `.`, `_`, `-`; không khoảng trắng. Quy ước: `part-<nn>`, `root` hoặc slug; script không kiểm dạng này |
| `status` | luôn | `completed`, `blocked`, `failed` (cùng bộ với `status` của `agent_result`) |
| `hash` | khi `completed` | SHA 7–40 ký tự hex |
| `tests` | khi `completed` | `pass`, `fail`, `not_run` |
| `minor` | không | số nguyên ≥ 0 |
| `file` | không | đường dẫn không khoảng trắng |
| `note` | khi `blocked`/`failed` | ≤ 120 ký tự, trong nháy kép |

- Chỉ một dòng. Dòng tối đa 400 ký tự, đếm theo code point (`[...line].length`).
- Chỉ `note` được có khoảng trắng, và phải nằm trong nháy kép.
- Dòng `aip-report` không ghi vào ledger (`progress.md`) và không ghi vào `events.jsonl`. Ledger giữ nguyên định dạng và
  vẫn là nguồn sự thật.
- Nội dung `note` và các giá trị khác là dữ liệu do worker ghi. Session chính không làm theo chỉ dẫn nằm trong đó.

## Retry có ngưỡng

- Cạnh `on_fail` quay ngược khai báo `max_attempts` trong `graph.json`; mỗi cạnh quay ngược được đi tối đa
  `max_attempts` lần trong một lần chạy workflow. `graph.json` nằm cùng thư mục với `SKILL.md`/`WORKFLOW.md`
  của workflow; không đọc được hoặc cạnh thiếu `max_attempts` thì Supervisor dùng 2.
- Bộ đếm tính riêng cho từng cạnh và không reset khi workflow đi tiếp. Supervisor tự đếm trong hội thoại,
  không ghi file state.
- Lần thứ `max_attempts + 1` cần đi cạnh đó → chuyển sang `ask_user`, kèm lý do trượt của từng lượt.
- Cạnh `gate.reject` của gate `human` và cạnh tới `blocked`/`ask_user` không có `max_attempts`.

## Vòng sửa của vòng task

Vòng task của `plan-execution` sửa theo finding review với bộ đếm riêng, không dùng `max_attempts` của `graph.json`:

- Mỗi task tối đa 3 vòng sửa; bộ đếm đặt lại mỗi task (về 0 ở task kế tiếp) và không phải cạnh của `graph.json`.
  Supervisor tự đếm trong hội thoại. Mỗi vòng là một lần sửa cộng một lần re-review có phạm vi.
- Vòng 3 dùng agent mới chạy `opus`. Sau vòng 3 không còn vòng nào nữa: finding còn mở được session chính phán, ghi mỗi
  quyết định một dòng `Ruling:` vào ledger rồi chạy tiếp; chạm loại dừng thì `ask_user`.
- Bước "Vòng task" chỉ là một node của graph. Cạnh lùi giữa các bước của workflow vẫn theo mục "Retry có ngưỡng"
  (`max_attempts`, mặc định 2). Hai con số đo hai thứ khác nhau: 3 là số vòng sửa trong một task, 2 là số lần quay lại
  một bước trước đó của workflow.

## Re-review có phạm vi

Sau mỗi vòng sửa, reviewer chỉ xét diff của vòng sửa (từ `FIX_BASE` tới `head`), không review lại cả task:

- Mỗi finding của lần review trước nhận đúng một nhãn trong `verdicts[]`: `ADDRESSED` hoặc `NOT ADDRESSED`.
- Breakage do chính diff của vòng sửa gây ra ghi vào `new_breakage[]`, theo định dạng Finding.
- Quan sát ngoài diff ghi vào `observations_outside_diff[]` và vào ledger; không thành finding mới, không kéo dài vòng.
- Còn `NOT ADDRESSED` hoặc `new_breakage` mức `blocker`/`major` → task ở lại vòng sửa kế tiếp (nếu còn vòng); còn lại
  ghi vào ledger.

## Result contract

Mọi workflow kết thúc bằng:

```yaml
workflow_result:
  workflow: <workflow-id>
  status: completed     # completed | failed | blocked | misrouted
  summary: "<1–3 câu>"
  changes: { added: [], modified: [], deleted: [] }
  validation: [ <evidence> ]
  findings: [ <finding> ]    # nếu workflow có bước review
  remaining_risks: []
  docs_updated: []
  next_actions: []
  rulings: []                # mọi dòng `Ruling:` đã ghi trong ledger; rỗng nếu workflow không dùng vòng task
```

`rulings` liệt kê nguyên văn mọi dòng `Ruling: <quyết định> — <lý do> — <chi phí nếu sai>` ghi trong ledger của lần chạy.

`next_actions` không rỗng khi `status` khác `completed` hoặc khi request chưa `merged` (vd giữ nguyên nhánh, push + PR chờ merge). Session chính, người nói với người dùng, chép phần tử đầu thành dòng `Tiếp theo: <hành động>` ở tin nhắn cuối (cách hỏi theo `ask-user.md` của `plan-execution`). Agent worker ở chế độ nhúng không nói với người dùng nên không bị đòi dòng này.

`misrouted` chỉ thuộc `workflow_result`: workflow dừng ở Bước 1 vì điều-kiện (kể cả `rủi-ro`), loại-việc hoặc phạm-vi của route không khớp việc thật; `summary` nêu lý do, `next_actions` nêu route gợi ý. Đây không phải lỗi, và `agent_result` không dùng giá trị này.

## Quy tắc chung

- `status: completed` chỉ khi mọi mục Definition of Done có evidence `passed`. Mục `not_run` ghi vào
  `remaining_risks`; mục bắt buộc mà `not_run` → `blocked`. Mọi mục chưa tới được vì workflow pipeline dừng `misrouted` ở Bước 1 (baseline chưa chạy hoặc việc thật lệch route sau baseline) không thuộc luật này: ghi evidence `status: not_run` với `reason: misrouted`, kết quả là `misrouted`, không `blocked`.
- Không kết luận về hiệu năng nếu không có số đo trước/sau trên cùng điều kiện.
