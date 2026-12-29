# Contract đầu ra — evidence, finding, workflow_result

Đây là **định dạng đầu ra mà agent và workflow phải tuân theo** khi báo kết quả; không phải dữ liệu để CLI
parse. Mọi pointer "contract đầu ra" trong agent/workflow đều trỏ về mục này.

Luật của session chính (kiểm đầu ra worker, kiểm bằng script, aip-report, retry, vòng sửa, re-review, `workflow_result`) ở
skill `core:plan-execution`, `references/output-contract.md`.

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

## Quy tắc chung

- `status: completed` chỉ khi mọi mục Definition of Done có evidence `passed`. Mục `not_run` ghi vào
  `remaining_risks`; mục bắt buộc mà `not_run` → `blocked`. Mọi mục chưa tới được vì workflow pipeline dừng `misrouted` ở Bước 1 (baseline chưa chạy hoặc việc thật lệch route sau baseline) không thuộc luật này: ghi evidence `status: not_run` với `reason: misrouted`, kết quả là `misrouted`, không `blocked`.
- Không kết luận về hiệu năng nếu không có số đo trước/sau trên cùng điều kiện.
