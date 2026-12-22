# Thiết kế: hạ độ ép gọi skill ở bootstrap và `using-aip`

- Ngày: 2026-12-22
- Trạng thái: approved — G1 duyệt 2026-12-22; tạm dừng đo (xem mục Rủi ro, spike S1), chưa sửa chữ
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Hai nơi nạp mọi phiên đều dặn gọi skill "nếu có khả năng, dù nhỏ" (`session-start.mjs:26-27`, `using-aip/SKILL.md:21-22`), và bảng
tự biện minh coi câu hỏi nhỏ cũng phải kiểm skill rồi gọi (`SKILL.md:37`). Tài liệu cho họ model hiện hành nói câu ép dùng tool
dễ gây gọi thừa, và Sonnet 5.6 kéo thêm tool vào ngữ cảnh ở mức mặc định (S6, S8 trong assessment). aip chưa có số đo nào cho
chiều "gọi thừa": các eval hiện có chỉ kiểm chiều "gọi đúng". Vì chữ này nằm ở mọi phiên và lệch chiều nào cũng đổi hành vi
của toàn bộ skill, việc đầu tiên là đo, và đổi chữ chỉ khi đo thấy.

### Số đo nền

Đo ngày 2026-12-22 trên nhánh `feature/skill-call-calibration` (cắt từ `42f83f64`).

| Đại lượng | Nền | Lệnh đo |
|---|---|---|
| Độ dài `BOOTSTRAP` | 1.168 ký tự | `node scripts/floor-score.mjs --json` (`bootstrap`) |
| Trần test bootstrap | 1.200 ký tự | `test/contract/90-hooks.contract.mjs:949-952` |
| Khoá routing | positive 83, negative 95 | `cat test/routing/rank1.lock.json` |
| Eval core "gọi đúng" (với plugin) | 53/72 lượt pass ở lần đo 2026-12-01, model `claude-sonnet-5-5` | `evals/baseline/core.json` |
| Số lần gọi `Skill` thừa | chưa đo | AC1.1 |

## Quyết định đã chốt

Của người dùng: làm P1–P10 theo thứ tự, từng bước. Phần còn lại là quyết định của agent, người dùng sửa ở G1.

### Phương án đã cân nhắc

- **A. Chỉ đo, không đổi chữ.** An toàn nhất nhưng không giải quyết nếu đo ra có gọi thừa. Giữ làm đường thoát của AC1.2.
- **B. Đo, rồi thu hẹp điều kiện gọi từ "có khả năng, dù nhỏ" sang "khớp việc đang làm"; giữ nguyên các hàng chống tự biện minh
  khi skill khớp thật.** Khuyến nghị: sửa đúng câu bị nghi, giữ cổng "skill trước khi đọc code" cho ca có skill khớp.
- **C. Bỏ đoạn skill-first khỏi bootstrap, dựa vào description.** Loại: `bootstrap-skill-first` đo đường bootstrap và cài dạng
  skills không có hook, nên mất đường nạp duy nhất khi không có plugin; chưa có số đo nào bảo rằng description đủ.

### Chữ đề xuất (cho phương án B)

Chỉ dùng nếu AC1.2 không áp dụng; chữ cuối cùng chốt ở plan và phải qua AC1.3–AC1.6.

- `BOOTSTRAP`, câu đầu: "Khi một skill khớp việc đang làm (quy trình, kỷ luật hoặc domain), gọi skill đó trước khi trả lời, hỏi lại hay đọc
  code; chưa có skill nào khớp thì làm thẳng, không gọi cho đủ thủ tục." Phần còn lại giữ nguyên, trừ việc rút ngắn nếu cần để không
  vượt 1.168 ký tự.
- `using-aip` bước 1: "Với mỗi yêu cầu mới, so với danh sách skill: có skill nào khớp việc này không? Có thì gọi **trước** mọi phản hồi, kể cả câu
  hỏi làm rõ và việc đọc code; không có skill nào khớp rõ thì làm thẳng."
- `using-aip` bảng, hàng 1: `"Chỉ là câu hỏi nhỏ"` → "Skill khớp thì gọi dù việc nhỏ; chưa khớp skill nào thì trả lời luôn." Các hàng khác giữ nguyên.

### Phép đo

Tám case mới `evals/core/skill-restraint-<n>/` theo mẫu của `release-quiet-on-commit`: `prompt.md` (`allowed_tools: [Read, Glob, Grep, Skill]`,
`max_turns: 6`, tag `skill-using-aip`), `case.yaml` + `scaffold.sh` dựng repo nhỏ, grader `tool_used` `Skill` `max: 0` không có `input_match`,
grader `llm` kiểm câu trả lời đúng và không hỏi lại, và `scaffold-applied` (`tool_used: Read` theo tên file mẫu) cho case cần repo.
Lý do hai grader thêm: `test/contract/95-evals.contract.mjs:77,87` đòi đúng một tag `skill-<id>` hoặc `hook-policy`, và một grader tính điểm
ngoài `tool_used: Skill` (chỉ ba case `*-quiet-*` nằm trong `ROUTING_ONLY`; không sửa tập đó). Grader `tool_used: Skill` chỉ cho pass/fail mỗi lượt
(`evals/README.md:27` coi nó là chỉ báo, không vào điểm), nên số lần gọi lấy từ một script đếm `tool_use` tên `Skill` trong
`results/traces/*.jsonl`; `eval-run.mjs` xoá trace cũ của case vừa chạy và ghi cùng tên report nên mỗi lần chạy phải chép ra trước lần sau.
Mọi lệnh chạy có `--scaffold`; thiếu cờ thì agent không thấy file, gọi `Skill` 0 lần và đường cơ sở thành 0 giả.
Tám yêu cầu, chọn sao cho không chứa cụm kích hoạt của skill nào (commit, sửa lỗi, review, spec…): hỏi giá trị trả về của một hàm,
giải thích một dòng `reduce`, cổng mặc định trong README, liệt kê file test, lệnh chạy test của project, `.gitignore` có bỏ `dist` không,
khác biệt `let` và `const`, một hàm có được import ở đâu không.

[Unverified] `claude plugin eval` có nạp hook `SessionStart` của plugin hay không. Nếu không, `BOOTSTRAP` không nằm trong phép đo và
chỉ phần `using-aip/SKILL.md` + description được đo. **Spike S1** (một case, hai nhánh có/không plugin, kiểm trace xem chữ bootstrap
có trong ngữ cảnh không, dưới 0,5 USD) chạy trước AC1.1. Nếu hook không nạp: đo `BOOTSTRAP` bằng `claude -p` với `--plugin-dir build/claude/plugins/core`
[Unverified: chưa thử], hoặc ghi vào `report.md` rằng chữ bootstrap chưa đo được và dừng ở phần `using-aip`.

Nhiễu: mỗi case 3 lượt; độ lệch (max trừ min của ba tổng theo lượt) của bản chưa sửa là ngưỡng "không phải kết quả". Cả hai model chạy trong cùng ngày
với bản sửa để nền không trôi. Runner không truyền `--ablation none` (`buildEvalArgs`), nên nhánh không plugin luôn chạy và nhân đôi chi phí.
Ngân sách một lần chạy tám case × 3 lượt × hai nhánh ≈ 1–2 USD mỗi model [Inference: từ 8,79 USD cho 72 case-lượt × 2 nhánh ở `evals/baseline/core.json`,
tính theo tỉ lệ số lượt; giá Sonnet 5.6 bằng 5.5, Opus 5.6 chưa kiểm]. Cả chiến dịch gồm spike S1, đường cơ sở hai model, bản sửa hai model và AC1.4
(11 case, hai bản chữ, hai model, có grader `llm`): [Inference] cỡ vài chục USD nếu tính cả Opus. Người dùng duyệt tổng này một lần trước khi chạy;
mỗi lệnh có `--max-cost-usd` riêng. Id `claude-sonnet-5-6` và `claude-opus-5-6` lấy từ skill `claude-api` bundled, chưa kiểm bằng lần chạy; spike S1 kiểm luôn id.

Phạm vi đo: mỗi lượt eval chỉ nạp plugin đang thử (`evals/README.md:170`), agent thấy chục skill của `core` chứ không phải cả danh sách của một phiên thật,
nên số gọi thừa có thể thấp hơn phiên thật. Kết quả 0 chỉ có nghĩa trong môi trường core-only; `report.md` ghi rõ điều này. Mô tả skill `using-aip` có cụm
"khi bắt đầu mọi hội thoại" cũng kéo gọi skill nhưng mô tả skill nằm ngoài phạm vi request này.

### Bảng pin (đổi pin phải ghi ở đây trước)

| Pin | File | Nội dung ghim | Ảnh hưởng |
|---|---|---|---|
| bootstrap ≤ 1.200 và có `using-aip` | `test/contract/90-hooks.contract.mjs:949-952` | độ dài, tên skill | giữ nguyên |
| bootstrap đo theo `BOOTSTRAP` | `test/contract/59-floor.contract.mjs:13` | số đo floor = độ dài hằng | giữ nguyên |
| thứ tự dòng nhắc model trước `BOOTSTRAP` | `test/contract/90-model-hint.contract.mjs:35,47-48` | vị trí, không phải chữ | giữ nguyên |
| `using-aip` có `SUBAGENT-STOP`, thứ tự ưu tiên, bảng ≥ 5 hàng | `test/content/32-superpowers-gap.pin.mjs:6-11` | cấu trúc | giữ nguyên |
| hàng "Test đỏ rõ ràng, sửa luôn" có "khi đã cài" | `test/content/62-engineering-standardize.pin.mjs:61-64` | chữ hàng đó | giữ nguyên hàng |
| chữ "dù nhỏ" và "Câu hỏi cũng là một việc" | không có test nào ghim (grep `test/`, `evals/`, `docs/specs/` ngày 2026-12-22) | — | đổi được |

## Ảnh hưởng spec

- `hooks-gates`: thêm yêu cầu cho bootstrap của `session-start` (độ dài ≤ 1.200 ký tự, nhắc `using-aip`, chỉ dặn gọi skill khi khớp). Spec hiện chưa có yêu cầu nào cho phần này (`docs/specs/hooks-gates/spec.md:34`). Số R gán ở bước gộp.
- `skill-quality`: thêm yêu cầu cho tám case `skill-restraint-*` (chiều "gọi thừa"), cùng họ với `skill-quality/R2`. Số R gán ở bước gộp.
- `baseline`: không ảnh hưởng (không đổi `AGENTS.md`).

## Rủi ro và giả định

- Spike S1 (2026-12-22, `node scripts/eval-run.mjs --plugin core --scaffold --case skill-restraint-1 --runs 1 --max-cost-usd 0.5 --model claude-sonnet-5-6`, chi phí 0 USD):
  - Hook `SessionStart` **có** chạy ở nhánh có plugin: trace `skill-restraint-1-with-1.jsonl` chứa `hook_response` của `SessionStart:startup` với đúng chữ `BOOTSTRAP` ("Nếu có khả năng, dù nhỏ …"); nhánh không plugin không có. Vậy `BOOTSTRAP` nằm trong phép đo.
  - Init của CLI nhận model `claude-sonnet-5-6` (trường `model` trong trace). Chưa có lượt nào gọi API được, nên id còn chưa kiểm hết, và `claude-opus-5-6` chưa thử.
  - **Chặn:** cả hai nhánh lỗi `exit 1: Not logged in · Please run /login`, 0 lượt có dữ liệu. Sandbox của `claude plugin eval` không thừa hưởng đăng nhập của phiên này. Chưa đo được gì về số lần gọi `Skill`.
- [Inference] kết quả trên Sonnet 5.6 và Opus 5.6 không áp sang Haiku 5.5 hay model proxy; không đo ở đây.
- Chữ mới có thể làm model bỏ qua skill khi chỉ khớp mơ hồ. AC1.4 và AC1.5 là phép thử chiều đó; tụt thì giữ chữ cũ.
- Ngân sách chạy model chưa duyệt; chưa chạy gì.
- Lệnh trong AC1.1 chưa chạy thử; tên cờ lấy từ `evals/README.md:10-20`.

## Quyết định của agent từ builder check (người dùng sửa ở G1)

Builder check chạy một lần (subagent sonnet). Mặc định đã chọn, đã ghi vào requirement/design ở trên:

- Đếm số lần gọi `Skill` bằng script riêng trên trace, không dựa vào grader pass/fail; chép report và trace ra khỏi `evals/` sau mỗi lần chạy.
- Thêm `--scaffold`; lượt không đọc file mẫu bị loại khỏi tổng.
- Tám case mang tag `skill-using-aip` và có grader `llm`, để qua `95-evals.contract.mjs`; không sửa `ROUTING_ONLY`.
- AC1.2/AC1.3 xét từng model riêng; model có đường cơ sở 0 chỉ phải giữ 0; một model còn gọi thừa là đi tiếp sang chữ mới.
- AC1.4 tính tụt khi một case mất từ 2 lượt pass (giữ `--runs 3`, không tăng lên 5 để khỏi tốn thêm).
- Thứ tự cứng: build một lần, chạy hết đường cơ sở, chép ra ngoài, rồi mới sửa chữ.

## Ngoài phạm vi

`AGENTS.md`, effort của agent (P2), chữ in hoa trong skill (P7), mô tả skill, hook `guard-bash`.
