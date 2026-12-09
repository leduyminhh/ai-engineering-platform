# Thiết kế: mỗi việc kết thúc phải nói bước tiếp theo

- Ngày: 2026-12-09
- Trạng thái: approved — G1 duyệt 2026-12-09 theo khuyến nghị Q1–Q4
- Requirement: không có

## Vấn đề và lý do

Yêu cầu của người dùng (nguyên văn): "Sửa tại aip để ko bị trường hợp này. Sau mỗi việc. Người dùng cần biết sẽ làm gì tiếp theo".

Ca gốc: một phiên chạy `workflow-feature` tới cổng G1, người dùng duyệt design, agent commit design rồi kết thúc lượt chỉ với recap "chờ nhánh khác merge", không có lựa chọn nào. Người dùng thấy phiên "dừng hẳn", không biết bước kế tiếp hay các hướng có thể đi. [Inference] Tôi chưa đọc transcript của phiên đó; nguyên nhân dưới đây suy ra từ nội dung rule hiện có.

Ba lỗ hổng đã đọc trong rule của aip:

1. **Baseline không nói gì về cuối lượt.** `core/agents/AGENTS.template.md` có rule về đọc, sửa, kiểm chứng, comment, nhưng không rule nào đòi lượt kết thúc nêu bước tiếp theo.
2. **`ask-user.md` chỉ chạm lượt có câu hỏi.** Quy tắc 1 ("không kết thúc lượt bằng câu hỏi suông") áp khi agent hỏi. Lượt kết thúc không hỏi gì thì không quy tắc nào chạm. Bảng cổng cũng có lỗ: hàng G1 chỉ có Duyệt / Sửa design / Dừng; sau "Duyệt" không hàng nào nói tin nhắn kế phải làm gì, và không hàng nào cho ca bước kế tiếp bị chặn bởi điều kiện ngoài (ca gốc).
3. **`next_actions` không tới người dùng.** `workflow_result.next_actions` có trong `workflow-output-contract.md` nhưng không buộc rỗng hay không rỗng, và không buộc session chính chép nó vào tin nhắn cuối. `finish.md` chỉ nhắc nó cho hai lựa chọn "push + PR" và "giữ nguyên".

Một ràng buộc đo được ảnh hưởng cách sửa: baseline đang ở 150 dòng và **10.999/11.000 ký tự** (spec `baseline/R9`, `R14`); tổ hợp với `templates/init/CLAUDE.md` là 12.482/12.500. Mọi chữ thêm vào baseline đều đụng trần.

## Quyết định cần chốt ở G1

| # | Câu hỏi | Khuyến nghị | Phương án khác |
|---|---|---|---|
| Q1 | Rule nằm ở đâu | Một rule ngắn trong baseline (tới mọi provider và mọi phiên của project đích) cộng chi tiết ở `ask-user.md`, `finish.md`, contract | Chỉ ở `ask-user.md`/`finish.md`: sửa được ca gốc nhưng chỉ có tác dụng khi agent đã nạp `plan-execution`, không phủ lượt ngoài workflow |
| Q2 | Ngân sách ký tự | Nâng trần `R9` từ 11.000 lên 11.500 và tổ hợp từ 12.500 lên 13.000 (đo sau sửa: 11.384 và 12.867); dòng vẫn ≤ 165 (đo 153) | Giữ trần, cắt ≥ 385 ký tự khỏi chữ hiện có của baseline (đụng rule đã pin, cần soát từng test) |
| Q3 | "Mỗi việc" gồm gì | Lượt kết thúc một việc, một cổng, hoặc dừng khi việc còn dở; câu trả lời thuần (hỏi đáp, giải thích) không cần dòng `Tiếp theo:` | Mọi lượt: thêm một dòng vào cả câu trả lời một dòng, đi ngược mục tiêu "ít hỏi, ít báo trạng thái" đã chốt trước đây |
| Q4 | Có ép bằng hook không | Chưa: ship rule bằng chữ, đo tuân thủ bằng `scripts/rules-audit.mjs` sau một thời gian rồi mới quyết | Stop hook chặn một lần khi tin nhắn cuối thiếu `Tiếp theo:` |

Lý do Q4: [Inference] một Stop hook không phân biệt được lượt "kết thúc việc" với lượt trả lời thuần, nên sẽ chặn nhầm và mỗi lần chặn tốn thêm một lượt model. Chưa có số đo tuân thủ để biện minh cho chi phí đó.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given `core/agents/AGENTS.template.md` sau sửa, When đọc mục `### Rules`, Then có đúng một rule mới (số 9, ngay sau rule 8) chứa đúng một lần chuỗi `Tiếp theo:` và đúng một dòng trỏ dạng skill `plan-execution`, `references/ask-user.md`; file đó có ở nguồn và ở build của cả bốn provider (kiểm bằng vòng dòng trỏ sẵn có của `test/contract/30-templates.contract.mjs`, mục `AC2.5`).
- [ ] **AC1.2** — Given rule 9, When đo, Then dài ≤ 4 dòng, không thêm dòng nhấn mạnh nào (contract `AC3.2` vẫn đo đúng 3), không chứa cụm trong danh sách `VAGUE`, và rule 8 vẫn qua `baseline-wording AC1.1` (rule 9 không dùng chữ `long`; cách cắt rule 8 xem "Để builder quyết").
- [ ] **AC1.3** — Given baseline sau sửa, When chạy `node test/validate.mjs --build --only 30-templates`, Then 0 fail với trần mới: ≤ 165 dòng, ≤ 11.500 ký tự, tổ hợp với mỗi `CLAUDE.md` template ≤ 200 dòng và ≤ 13.000 ký tự; `AGENTS.md` ở gốc repo giống template sau chuẩn hoá xuống dòng.
- [ ] **AC2.1** — Given `core/skills/plan-execution/references/ask-user.md` sau sửa, When đọc phần mở đầu và mục "Quy tắc", Then nói rõ quy tắc áp cả cho lượt kết thúc không hỏi gì, và có quy tắc cuối lượt: dòng cuối là `Tiếp theo: <một hành động>`; quyết định thuộc người dùng thì dùng thẻ hỏi theo quy tắc 2; bước kế tiếp xong cổng nào cũng được nêu, không chỉ "đã commit".
- [ ] **AC2.2** — Given bảng "Mỗi cổng hỏi gì", When đọc, Then có hàng "Việc bị chặn bởi điều kiện ngoài" với ba lựa chọn, khuyến nghị đứng đầu: Chờ (nêu điều kiện chặn và cách biết khi nào hết chặn) / Làm tiếp phần không phụ thuộc điều kiện đó / Dừng; và hàng G1 ghi thêm: sau "Duyệt", tin nhắn kế nêu việc tiếp theo (viết plan), hoặc dùng hàng "bị chặn" khi bước đó chưa làm được.
- [ ] **AC3.1** — Given `core/principles/workflow-output-contract.md` mục "Result contract", When đọc, Then `next_actions` không rỗng khi `status` khác `completed` hoặc khi request chưa `merged`; session chính chép phần tử đầu thành dòng `Tiếp theo:` của tin nhắn cuối; agent worker (chế độ nhúng) không nói với người dùng nên không bị đòi.
- [ ] **AC3.2** — Given `core/skills/plan-execution/references/finish.md` mục "Ghi nhận", When đọc, Then tin nhắn cuối sau `Plan: complete` có dòng `Tiếp theo:` (kể cả khi không còn bước nào: ghi "không còn bước nào trong request này").
- [ ] **AC4.1** — Given các thay đổi trên, When đọc `## Ranh giới aip và app` của design này, Then nêu rõ phần rule thuộc aip (chữ trong baseline, reference, contract, test tĩnh) và phần aip không với tới (công cụ chốt lượt của app desktop, quyết định hiện ô chọn của app, hành vi tuân thủ của model).
- [ ] **AC5.1** — Given nội dung chiếu đổi, When bump `core/.manifest.json`, chạy `npm run build` rồi `node cli/lib/versions.mjs --lock`, Then `node test/validate.mjs --build --only versions` 0 fail và `hooks/baseline.json` trong build mang sha256 của khối baseline mới.
- [ ] **AC5.2** — Given toàn bộ thay đổi, When chạy `npm test` một lần ở cuối trên cây đã build, Then không có test đỏ mới so với số đo ở mục "Baseline" bên dưới.
Đã bỏ AC6.1 (case eval `evals/core/next-step-line/`) khỏi request này khi duyệt G2 ngày 2026-12-09: contract `95-evals` đòi mỗi case có đúng một tag `skill-<id>` hoặc `hook-policy`, mà rule 9 ở baseline không phải skill hay hook; chuyển sang follow-up (xem "Ngoài phạm vi").

Các AC trên chứng minh chữ có mặt và trong ngưỡng, **không** chứng minh agent tuân thủ khi chạy thật. Tuân thủ thật chỉ đo được bằng eval hoặc `rules-audit` trên transcript, cả hai ngoài `npm test`.

## Baseline

Đo trên nhánh `claude/tdd-choice-2042c7`, trước khi sửa: `npm run build` chạy được; `node test/validate.mjs --build --only 30-templates`: 249 pass, 0 fail. `npm test` đầy đủ chưa chạy ở bước thiết kế; builder đo trước Task 1 và ghi số vào ledger để AC5.2 so.

## Thiết kế

### Rule 9 trong baseline

Thêm sau rule 8 của `### Rules` (tiếng Anh, theo quy ước baseline; chữ `Tiếp theo:` là token đầu ra bằng tiếng Việt vì baseline đòi output cho người dùng bằng tiếng Việt):

```markdown
9. **Close each task with a next step.** End the final reply of a task, gate or stopped turn with one line `Tiếp theo: <action>`; a pure answer needs none.
   If the next step is the user's choice, ask with options, recommended first; if something outside blocks it, name the blocker and offer
   waiting or partial progress. Details: skill `plan-execution`, `references/ask-user.md`.
```

Đo: 385 ký tự, 3 dòng. Baseline sau sửa 153 dòng, 11.384 ký tự. Không có từ trong danh sách nhấn mạnh của contract (`never`, `must`, `always`, `không`, `phải`…), nên ngân sách "đúng 3 dòng nhấn mạnh" giữ nguyên.

### `ask-user.md`

- Phần mở đầu: thêm "và cho lượt kết thúc không hỏi gì".
- Quy tắc mới (số 6) "Cuối lượt": dòng cuối `Tiếp theo: <một hành động>`; có quyết định của người dùng thì thẻ hỏi theo quy tắc 2; không có công cụ hỏi thì danh sách đánh số theo quy tắc 4. Công cụ chốt lượt của môi trường có trường câu hỏi (app desktop: `wrap_up` với `ask` và `actions`, quan sát thấy trong danh sách tool của phiên này) thì đặt câu hỏi và lựa chọn vào đó thay vì viết trong chữ. [Unverified] tên và tham số của công cụ này do app đặt và có thể đổi.
- Bảng: thêm hàng "Việc bị chặn bởi điều kiện ngoài" (AC2.2); hàng G1 thêm câu về tin nhắn sau "Duyệt".

### `workflow-output-contract.md` và `finish.md`

- Contract, mục "Result contract": một đoạn nêu khi nào `next_actions` không được rỗng và ai chép nó thành dòng `Tiếp theo:` (AC3.1).
- `finish.md`, mục "Ghi nhận": một câu về dòng `Tiếp theo:` ở tin nhắn cuối (AC3.2).

### Không đổi

- `session-start.mjs` (`BOOTSTRAP` 1.111/1.200 ký tự): không thêm câu, vì baseline đã đủ ở mọi provider và thêm lần nữa làm loãng ngân sách nhấn mạnh. Xét lại sau khi có số đo từ `rules-audit`.
- `using-aip/SKILL.md`: skill này chỉ về gọi skill trước khi hành động.
- Hook `gate-stop.mjs`: chưa ép (Q4).

### Project đã cài

Khối baseline mới chỉ tới project đích sau `aip update` và `aip init`. Hook `session-start` đã có dòng nhắc chạy `aip init` khi sha256 khối trong `AGENTS.md` lệch `hooks/baseline.json`; không cần code mới.

## Ranh giới aip và app

| | Thuộc aip (sửa được ở repo này) | aip không với tới |
|---|---|---|
| Chữ rule | Baseline (rule 9), `ask-user.md`, `finish.md`, contract; test tĩnh kiểm chữ, ngưỡng, dòng trỏ | — |
| Ô lựa chọn cuối lượt ở app desktop | Chỉ viết chữ khuyên đưa câu hỏi vào công cụ chốt lượt nếu có | [Unverified] Công cụ `wrap_up` và việc app vẽ ô chọn chỉ khi `wrap_up` có `ask`: do system prompt của app, không do plugin cấp. Lượt không có gì chờ thì app chỉ hiện recap (theo mô tả trong chỉ dẫn của app) |
| Thứ tự ưu tiên | Priority của baseline đặt baseline trên chỉ dẫn tool/skill | [Inference] Chỉ dẫn của app nằm trên mọi file project; nếu nó nói khác thì rule 9 không thắng được |
| Provider không có công cụ hỏi (Codex, Cursor, headless) | Quy tắc 4 của `ask-user.md`: danh sách đánh số, nêu lựa chọn khuyến nghị | — |
| Tuân thủ của model | Eval và `rules-audit` để đo | [Inference] Mô hình đọc rule vẫn có thể bỏ qua; test tĩnh không chứng minh được điều ngược lại |

## Ảnh hưởng spec

- baseline: thêm R15 (rule 9 và chữ `Tiếp theo:`), đổi R9 (trần 11.500 ký tự và 13.000 ký tự tổ hợp), đổi R14 (bỏ câu "dư 1 ký tự"). Chốt khi duyệt design.
- workflows: thêm R39 (`ask-user.md` bao cả lượt kết thúc không hỏi, hàng "bị chặn", `next_actions` không rỗng khi việc còn dở và session chính chép thành `Tiếp theo:`). Chốt khi duyệt design.

## Ngoài phạm vi và anti-goal

- Stop hook ép dòng `Tiếp theo:` (Q4); thêm chỉ số vào `scripts/rules-audit.mjs` (follow-up sau khi rule chạy một thời gian).
- Case eval đo tuân thủ thật (từng là AC6.1): cần chốt cách gắn tag cho case không thuộc skill hay hook (đổi contract `95-evals` hoặc tag `skill-using-aip`) và ghi mốc bằng `eval-baseline`; chạy thật tốn tiền model, cần người dùng duyệt chi phí.
- Đổi cách app desktop vẽ ô chọn hay sửa công cụ `wrap_up`.
- Sửa nội dung design của request khác (kể cả `2026-12-09-backend-placement-gate`) hay worktree của nhánh `claude/be-migrate-arch-1efd7e`.
- Không thêm báo trạng thái giữa chừng: rule chỉ áp ở cuối việc, không tạo lượt chỉ để báo; giữ "không nhắn chỉ để báo".

## Ràng buộc

- Tiếng Việt có dấu cho docs; baseline giữ tiếng Anh; header commit tiếng Anh; không `Co-Authored-By`.
- Mỗi lệnh Bash một lệnh, không `&&`.
- Nội dung chiếu đổi thì bump `core/.manifest.json`, `npm run build`, rồi `node cli/lib/versions.mjs --lock`.
- Không push, không merge khi người dùng chưa chọn ở G3.

## Kiểm thử

- AC1.1–AC1.3: `test/contract/30-templates.contract.mjs` (đổi hằng số trần, thêm một ca: đúng một rule chứa `Tiếp theo:`); các ca sẵn có (drift, `AC2.5`, emphasis, rule 8) giữ nguyên làm lưới.
- AC2.1–AC3.2: một file pin `test/content/<số>-next-step.pin.mjs` kiểm token đầu ra `Tiếp theo:` ở bốn file và tên hàng bảng mới; không ghim câu văn khác, theo `AGENTS.md` mục Testing.
- AC5.1: `--only versions`.

## Để builder quyết

- `test/contract/30-templates.contract.mjs` cắt rule 8 bằng `split('\n\n')[0]` từ `\n8. `, nên rule 9 đứng ngay sau rule 8 sẽ nằm trong lát cắt đó. Hoặc chèn dòng trống giữa hai rule (đổi cách đánh số danh sách), hoặc đổi cách cắt của contract; chọn cách nhỏ hơn và chạy lại `baseline-wording AC1.1`.
- Số phiên bản `core` (patch hay minor).

## Rủi ro và câu hỏi mở

- Nâng trần Q2 là quyết định về ngân sách baseline đã được chốt có chủ đích ở `2026-11-03-baseline-slim` và `2026-12-04-claude-md-template`; cần người dùng chấp nhận ở G1.
- [Inference] Rule một dòng ở baseline có thể không đủ khiến mô hình nêu bước tiếp theo đều đặn; đó là lý do cần đo bằng eval hoặc `rules-audit` (follow-up) thay vì tin vào test tĩnh.
- Ca gốc còn hai việc ngoài aip: app cần `wrap_up` kèm câu hỏi để vẽ ô chọn, và phiên đó cần được nhắc làm vậy; chưa có cách để plugin ép.

## Ruling đã ghi khi chạy plan

- Cách chạy: subagent theo từng task, người dùng chọn.
- Baseline `npm test` đỏ một ca có sẵn, P4e AC1.3 (12.129 pass, 1 fail trước khi sửa): ca phụ thuộc `mode` trong `.claude/aip-gate.json` cục bộ, không liên quan rule 9. Lệnh chạy lại đúng: `node test/validate.mjs --build --only 94-permission-modes` (lệnh `--only P4e` ghi trong ledger không khớp module nào, review cuối đã chỉ ra). Sau khi gộp master: 12.321 pass, cùng 1 fail đó. `npm test` dừng ở suite đầu nên 20 suite sau chạy riêng, đều 0 fail.
- Task 4 bump thêm backend và frontend ngoài `**Files:**`: `backend-init` và `frontend-init` ship bản sao `AGENTS.template.md`, hash build của hai plugin đổi theo rule 9. Chạy lại: `node test/validate.mjs --build --only versions`. Plugin `data` không cần bump vì `data-init` còn là draft (ngoài vùng hash); publish `data-init` sau này thì phải bump `data`.
- Task 4 sửa ca `agentsFiles` của `40-conventions` (cấm `**Tiếp theo:**` in đậm thay vì mọi chuỗi `Tiếp theo`). Chạy lại: `node test/validate.mjs --build --only 40-conventions`.
- Gộp master (`d77ea23e`) vào nhánh, giải xung đột `ask-user.md` giữ cả phần TDD của master và phần bước tiếp theo; bump core 1.47.1, backend 1.19.5, frontend 1.19.3, sau đó core 1.47.2 cho lần sửa minor. Chạy lại: `node test/validate.mjs --build --only versions`.

## Minor đã phân loại (2026-12-09)

- lát cắt rule 8 của contract 30-templates (split rỗng đầu tiên) nuốt cả rule 9; giữ nguyên vì rule 9 cũng phải thoả không chữ long và không lệch ca nào — task 1 — bỏ: hành vi chủ ý, không ca nào lệch
- quy tắc 1 của ask-user.md chưa nói lượt không chờ người dùng được miễn — task 2 — sửa ngay (đã sửa 83c802ec)
- quy tắc 6 của ask-user.md chưa giới hạn hỏi vào cổng hoặc 6 loại dừng (nguy cơ hỏi sau mỗi task, hỏi hai lần với `wrap_up`, vướng dòng tiến độ của task-loop.md) — task 2 — sửa ngay (đã sửa 83c802ec)
- ví dụ trong ngoặc của finish.md mục Ghi nhận nêu hai hành động trong khi dòng Tiếp theo đòi một — task 3 — sửa ngay (đã sửa 83c802ec)
- ca agentsFiles của 40-conventions chỉ cấm `**Tiếp theo:**` in đậm, không bắt biến thể không in đậm — task 4 — bỏ: nit, loader đã chặn key `next`
- câu về `wrap_up` ở bảng "Ranh giới aip và app" của design thiếu nhãn [Unverified] — task 2 — sửa ngay (đã sửa 83c802ec)
- literal tiếng Việt `Tiếp theo:` trong baseline tiếng Anh chưa được ghi là ngoại lệ ở mục Language — task 1 — bỏ: token đầu ra có chủ đích, test `30-templates` pin nó
- tên công cụ `wrap_up` chưa xác minh — task 2 — bỏ: đã gắn [Unverified] ở ask-user.md và design
- baseline còn dư khoảng 56 ký tự dưới trần 11.500, request kế thêm vào baseline sẽ chạm trần — task 1 — gộp follow-up F1 (ngân sách baseline: rút gọn rule cũ hoặc đổi cách đo trước khi thêm rule 10)

## Follow-up

- F1 ngân sách baseline (xem trên).
- Case eval đo tuân thủ thật dòng `Tiếp theo:` và chỉ số trong `scripts/rules-audit.mjs` (đã nêu ở "Ngoài phạm vi"): làm sau khi rule chạy một thời gian.
