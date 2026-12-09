# Thiết kế: duyệt spec hoặc plan xong thì bấm được skill kế tiếp

- Ngày: 2026-12-09
- Trạng thái: approved — G1 duyệt 2026-12-09, Q3 và Q4 theo khuyến nghị
- Requirement: không có

## Vấn đề và lý do

Phản ánh của người dùng: sau khi viết xong spec hoặc plan bằng aip, không có gate nào điều hướng sang skill hoặc bước tiếp theo.

Đã đọc trong repo (master `e7191072`, core 1.47.2, engineering 2.21.1):

1. `plugins/engineering/skills/engineering-spec-writing/SKILL.md` dòng 41 và `plugins/engineering/skills/engineering-plan-writing/SKILL.md` bước 7 chỉ hỏi "Duyệt / Sửa / Dừng". Không dòng nào nói chọn "Duyệt" thì gọi skill nào.
2. Hàng G1 và G2 của bảng cổng trong `core/skills/plan-execution/references/ask-user.md` cũng là Duyệt / Sửa / Dừng. Request `2026-12-09-next-step-every-turn` đã thêm dòng chữ `Tiếp theo:` sau "Duyệt" ở hàng G1, nhưng đó là một dòng chữ, không phải lựa chọn bấm được. Hàng G2 chưa có gì tương tự.
3. Trong `workflow-feature` thì đường đi đã cố định (G1 → Bước 4 plan, G2 → Bước 5 vòng task). Lỗ hổng chỉ ở **skill chạy độc lập**: người dùng gọi `engineering-spec-writing` hay `engineering-plan-writing` trực tiếp thì không có gì nối sang bước kế.
4. Tiền lệ đã có: thẻ duyệt brief của `brainstorming` (hàng "Thẻ duyệt brief" của `ask-user.md`, bước 10–11 của `brainstorming/SKILL.md`) đã có lựa chọn "Duyệt và chạy `<route>` ngay / Duyệt brief, chưa chạy / Sửa brief hoặc đổi route / Dừng".

[Inference] Tôi chưa đọc transcript của phiên người dùng nói tới; nguyên nhân suy ra từ nội dung file.

## Quyết định cần chốt ở G1

| # | Câu hỏi | Khuyến nghị | Phương án khác |
|---|---|---|---|
| Q1 | Lựa chọn Duyệt ở checkpoint spec và plan có thành "Duyệt và chạy `<skill kế>` ngay / Duyệt, chưa chạy / Sửa / Dừng" không | **Có**, đúng 4 lựa chọn, chỉ khi skill chạy độc lập. Do workflow điều phối thì giữ Duyệt / Sửa / Dừng như cũ, vì bước kế đã do workflow quyết | Giữ 3 lựa chọn và chỉ thêm dòng `Tiếp theo:`: người dùng phải gõ lại tên skill, đúng cái họ phản ánh |
| Q2 | Ghi ở đâu | **Một nơi**: hai hàng G1 và G2 của bảng cổng trong `ask-user.md`. Hai `SKILL.md` chỉ trỏ tới hàng đó, không chép danh sách lựa chọn | Chép vào từng `SKILL.md`: xem lý do bên dưới |
| Q3 | Lựa chọn nào đứng đầu (kèm "(Recommended)") | "Duyệt và chạy `<skill kế>` ngay" ở cả G1 và G2 | "Duyệt, chưa chạy" đứng đầu ở G2, vì chạy `plan-execution` là bước tốn nhất (nhiều commit, nhiều lượt model). [Inference] Việc này đổi thứ tự một nhãn, không đổi cấu trúc |
| Q4 | G1 gắn vào từng file hay cả bộ spec | Một thẻ cho cả bộ (`requirement.md` + `design.md`), vì hàng G1 hiện đã liệt kê chung | Một thẻ mỗi file như câu "mỗi file một gate duyệt riêng" ở `engineering-spec-writing/SKILL.md` dòng 41: gấp đôi số thẻ, và thẻ `requirement.md` không có skill kế hợp lý (bước kế là `design.md` đã ghi sẵn) |

### Vì sao một nơi (Q2)

- Tiền lệ đo được: thẻ duyệt brief chép chuỗi lựa chọn ở cả `brainstorming/SKILL.md` và `ask-user.md`, nên `test/content/36-brainstorming-routing.pin.mjs` phải ghim **hai bản** bằng cùng một regex (dòng 18–19). Mỗi lần đổi chữ là sửa hai file và một test.
- `ask-user.md` đã là nơi giữ tập lựa chọn của mọi cổng, và hai `SKILL.md` đã gọi nó ngay trên dòng cần sửa.
- `core/` đã nhắc `engineering-plan-writing` (ở `plan-execution/SKILL.md` và `AGENTS.template.md`), nên bảng cổng ở core nêu tên skill kế không tạo phụ thuộc mới.
- Cái giá: người dùng không còn thấy tập lựa chọn khi đọc `SKILL.md` riêng lẻ. Chấp nhận, vì `SKILL.md` vẫn trỏ tới đúng hàng.

### Skill kế là gì

| Cổng | Cỡ việc | Skill kế | Lý do |
|---|---|---|---|
| G1 (spec) | Dự án (có `design.md`) | `engineering-plan-writing` | Viết `plan.md` từ design đã duyệt |
| G1 (spec) | Thay đổi nhỏ (chỉ `requirement.md`) | `plan-execution` | `engineering-plan-writing` dừng với cỡ này; `requirement.md` là brief, `plan-execution` tự chốt số task và kind |
| G2 (plan) | Mọi cỡ có `plan.md` | `plan-execution` | Thẻ Cách thực thi là thẻ kế tiếp của chính skill đó |

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given `core/skills/plan-execution/references/ask-user.md` sau sửa, When đọc hàng "G1 duyệt design", Then nêu: skill chạy độc lập thì có đúng 4 lựa chọn `Duyệt và chạy <skill kế> ngay / Duyệt, chưa chạy / Sửa design / Dừng`, skill kế là `engineering-plan-writing` (cỡ dự án) hoặc `plan-execution` (cỡ thay đổi nhỏ); do workflow điều phối thì giữ `Duyệt / Sửa design / Dừng`; hàng vẫn chứa chuỗi `Tiếp theo:` (pin `63-next-step` đang đo).
- [ ] **AC1.2** — Given cùng file, When đọc hàng "G2 duyệt plan", Then nêu: chạy độc lập có đúng 4 lựa chọn `Duyệt và chạy plan-execution ngay / Duyệt, chưa chạy / Sửa plan / Dừng`; do workflow điều phối giữ `Duyệt (chạy liền tới G3) / Sửa plan / Dừng`. Cột "Liệt kê" và "Mở ở pane" của hai hàng không đổi.
- [ ] **AC1.3** — Given lựa chọn "Duyệt, chưa chạy" ở G1 hoặc G2, When người dùng chọn, Then tin nhắn kế kết thúc bằng dòng `Tiếp theo: <skill kế>` theo quy tắc 6 sẵn có của `ask-user.md`; không thêm quy tắc mới.
- [ ] **AC2.1** — Given `engineering-spec-writing/SKILL.md` và `engineering-plan-writing/SKILL.md` sau sửa, When đọc dòng checkpoint (dòng 41 và bước 7), Then mỗi file trỏ tới hàng G1 (spec) hoặc G2 (plan) của bảng cổng trong `ask-user.md`, và không còn chép chuỗi `Duyệt / Sửa`.
- [ ] **AC3.1** — Given một file pin mới `test/content/64-approve-next-skill.pin.mjs`, When chạy `node test/validate.mjs --build --only 64-approve-next-skill`, Then 0 fail, và pin kiểm: (a) hai hàng G1, G2 chứa các token `Duyệt và chạy`, `Duyệt, chưa chạy`, `Sửa`, `Dừng` và đúng 4 lựa chọn tách bằng ` / ` cho dạng chạy độc lập (giới hạn 4 lựa chọn của `AskUserQuestion`, bài học trial 2026-11-02 trong pin 36); (b) mọi id skill trong backtick ở hai hàng là thư mục skill có thật (`core/skills/<id>` hoặc `plugins/*/skills/<id>`), để đổi tên skill không để lại tham chiếu chết; (c) hai `SKILL.md` ở AC2.1 trỏ `ask-user.md` và không chứa `Duyệt / Sửa`.
- [ ] **AC4.1** — Given nội dung chiếu đổi, When bump `core/.manifest.json` và `plugins/engineering/.manifest.json`, chạy `npm run build` rồi `node cli/lib/versions.mjs --lock`, Then `node test/validate.mjs --build --only versions` 0 fail.
- [ ] **AC4.2** — Given toàn bộ thay đổi, When chạy `npm test` một lần ở cuối trên cây đã build, Then không có test đỏ mới so với số đo ở mục "Baseline".

Các AC trên chứng minh chữ có mặt và tham chiếu không chết, **không** chứng minh agent hiện thẻ 4 lựa chọn khi chạy thật. [Inference] Việc đó chỉ đo được bằng eval hoặc transcript, ngoài `npm test`.

## Baseline

Chưa đo ở bước thiết kế. Request `next-step-every-turn` ghi `npm test` đỏ một ca có sẵn là `P4e AC1.3` (`node test/validate.mjs --build --only 94-permission-modes`), phụ thuộc `mode` trong `.claude/aip-gate.json` cục bộ. Builder đo lại trước Task 1 và ghi số vào ledger để AC4.2 so.

## Thiết kế

### `ask-user.md`

Chỉ sửa hai ô "Lựa chọn" của hàng G1 và G2 trong bảng "Mỗi cổng hỏi gì, liệt kê gì và mở gì", theo khuôn câu của hàng "Thẻ duyệt brief" (một câu nêu dạng đủ 4 lựa chọn và điều kiện áp, một câu nêu dạng khi workflow điều phối). Bảng "Skill kế là gì" ở trên là nội dung cần đưa vào hai ô đó, dạng một mệnh đề ngắn mỗi cỡ việc. Không thêm quy tắc đánh số; quy tắc 6 sẵn có phủ "Duyệt, chưa chạy".

"Chạy độc lập" nghĩa là không có workflow nào đang điều phối request này (không có ledger của `workflow-feature` hay `workflow-bugfix` đang mở cho thư mục request). [Inference] Phân biệt này đủ cho agent, vì skill chạy trong workflow đã được workflow gọi theo Bước.

Sau "Duyệt và chạy `<skill kế>` ngay", phiên gọi thẳng skill đó với đường dẫn thư mục request, như `brainstorming` bước 11 gọi route đã duyệt, không qua `workflow-orchestrator`.

### Hai `SKILL.md`

Thay phần ngoặc liệt kê "Duyệt / Sửa / Dừng" bằng một cụm trỏ tới hàng G1 (spec-writing) hoặc G2 (plan-writing). Giữ nguyên "mở file ở pane rồi hỏi bằng lựa chọn bấm được". Không thêm mục mới, không đổi `description`.

### Không đổi

- `brainstorming` và thẻ duyệt brief.
- `workflow-feature` và các workflow khác: Duyệt / Sửa / Dừng giữ nguyên khi workflow điều phối.
- Baseline `AGENTS.template.md`: còn dư khoảng 56 ký tự dưới trần (follow-up F1 của request trước), không thêm chữ.
- Skill kết thúc khác có checkpoint Duyệt / Sửa / Dừng: `engineering-adr` (Accepted / Sửa / Giữ Proposed) và `engineering-task-breakdown` (Checkpoint 1 và 2). Đã đọc, không đổi: ADR là điểm cuối; bảng việc giao cho người không có skill kế tự động. Nếu người dùng muốn nối, đó là request riêng.

## Ảnh hưởng spec

- workflows: thêm R40 (hàng G1 và G2 của `ask-user.md` có dạng 4 lựa chọn nối sang skill kế khi chạy độc lập, và hai `SKILL.md` trỏ tới hàng đó). Chốt khi duyệt design.

## Ngoài phạm vi và anti-goal

- Tự chạy skill kế mà không có lựa chọn của người dùng: duyệt vẫn là cổng của con người, "Duyệt, chưa chạy" luôn có.
- Chuỗi tự động spec → plan → execute không dừng: vẫn có hai cổng G1, G2.
- Case eval đo hành vi thật (tốn tiền model, cần người dùng duyệt chi phí): follow-up nếu cần.
- Cập nhật plugin cài global trên máy người dùng (core 1.43.3, engineering 2.19.0): do phiên khác xử lý. Cho tới khi đó người dùng không thấy thay đổi này.
- Sửa `workflow-orchestrator`, `route.mjs` hay hook `session-start`.

## Ràng buộc

- Tiếng Việt có dấu cho docs; header commit tiếng Anh; không `Co-Authored-By`.
- Mỗi lệnh Bash một lệnh, không `&&`.
- Gọi skill `aip-add-content` trước khi sửa `plugins/` hay `core/`.
- Nội dung chiếu đổi thì bump `core/.manifest.json` và `plugins/engineering/.manifest.json`, `npm run build`, rồi `node cli/lib/versions.mjs --lock`.
- Không push, không merge khi người dùng chưa chọn ở G3.

## Kiểm thử

- AC3.1 (một file pin, theo `AGENTS.md` mục Testing: ghim token, thứ tự lựa chọn và tham chiếu chết, không ghim câu văn khác). Không viết test cho AC1.3 vì nó dùng lại quy tắc 6 đã có pin ở `63-next-step`.
- AC4.1: `--only versions`.

## Để builder quyết

- Số phiên bản: [Inference] core patch (1.47.3) và engineering patch (2.21.2), vì không đổi khoá nào ở frontmatter. Builder xác nhận bằng `--only versions` có cần bump thêm plugin nào ship bản sao `ask-user.md` không (request trước phải bump `backend` và `frontend` vì bản sao `AGENTS.template.md`).
- Grep `evals/` và `test/` tìm chuỗi `Duyệt / Sửa` để biết case nào đang dựa vào dạng 3 lựa chọn của hai skill này; cái nào lệch thì sửa cùng task.
- Cách viết hai ô bảng sao cho hàng không dài quá mức dễ đọc: nếu vượt khoảng 600 ký tự mỗi ô, tách phần "Skill kế là gì" thành một đoạn dưới bảng và hàng chỉ trỏ tới đoạn đó (chọn cách nhỏ hơn, giữ chuỗi `Tiếp theo:` ở hàng G1).

## Rủi ro và câu hỏi mở

- Câu hỏi của người dùng ở G1: lựa chọn đứng đầu (Q3) và gắn thẻ vào cả bộ spec (Q4) có đúng ý không.
- [Inference] Agent có thể bỏ qua hàng bảng khi chạy skill độc lập, vì dòng trỏ nằm trong `SKILL.md` chứ không phải bước bắt buộc. Cách giảm đã chọn là dòng trỏ nằm ngay tại câu checkpoint; chưa có cách ép bằng hook.
- Hai thẻ liền nhau ở G2: "Duyệt và chạy `plan-execution`" rồi thẻ của chính skill đó (thẻ Kiểm thử khi plan thiếu header `**Kiểm thử:**`, nếu không thì thẻ Cách thực thi). Chấp nhận, vì mỗi thẻ hỏi một việc khác; gộp hai thẻ là đổi `plan-execution`, ngoài phạm vi. Hàng G2 không nêu thẻ nào trong hai thẻ đó (review cuối F2).

## Kết quả thực hiện (2026-12-09)

- Số phiên bản thực tế: core 1.47.4 và engineering 2.21.3 (mỗi bản đã bump hai lần: lần đầu 1.47.3 / 2.21.2, lần hai sau vòng sửa review cuối). Không plugin nào khác ship bản sao `ask-user.md`: `--only versions` 39 pass, lock chỉ đổi hai plugin này.
- Baseline `npm test` 12321 pass, 1 fail (`P4e AC1.3`, có sẵn). Sau cùng: `validate --build` 12331 pass, 1 fail (cùng ca đó), tăng 10 assert là 10 assert của pin 64; 20 suite còn lại 0 fail (số ở bước full suite của finish).
- Review cuối (opus) tìm F1 (major): `engineering-spec-writing/SKILL.md` dòng 41-42 và 83 còn "mỗi file một gate", trái Q4; nguồn lỗi là `plan.md` Task 2 Step 2 bảo giữ nguyên văn câu đó. Đã sửa, kèm assert hồi quy ở pin 64.

## Ruling (chép từ ledger)

- Cách chạy subagent: người dùng chọn (nếu sai: chạy lại phần còn lại ở chế độ inline).
- Baseline 12321 pass, 1 fail (`P4e AC1.3`, ca có sẵn phụ thuộc `mode` ở `aip-gate.json` cục bộ; `npm test` dừng ở suite đầu nên 20 suite sau chạy riêng ở Task 3), mốc so cho AC4.2. Chạy lại: `node test/validate.mjs --build --only 94-permission-modes`.
- Nâng finding a3 của pin 64 từ minor lên major: plan Step 2 ghi đếm đúng 4 lựa chọn mà regex chỉ khớp một đoạn liên tiếp (nếu sai: thêm một vòng sửa không cần thiết).
- Sửa F1 của review cuối theo hướng Q4 và sửa kèm F2 (bỏ mệnh đề "dẫn tới thẻ Cách thực thi" ở hàng G2) trong một vòng sửa, không đổi AC (nếu sai: hoàn tác một commit).

## Minor đã phân loại (2026-12-09)

- hàng G2 thêm mệnh đề "dẫn tới thẻ Cách thực thi" ngoài Global Constraints; dạng do workflow điều phối ở G1/G2 chưa có pin (mệnh đề đã bỏ ở vòng sửa review cuối, phần pin chỉ là độ phủ) — task 1 — sửa ngay (đã sửa 371ed6c1)
- pin 64 không đếm lựa chọn thứ 5 nối bằng dấu phẩy hoặc chấm phẩy sau "Dừng" và không ràng buộc skill ở G1 với quy tắc cỡ — task 1 — bỏ: chỉ đòi thêm độ phủ cho pin, không nêu đầu vào làm mã sai
- auditor: comment đầu pin 64 nói sửa câu văn không làm test đỏ nhưng pin ghim nhãn Duyệt, chưa chạy, Sửa design, Sửa plan, Dừng và chuỗi hàng G1, hàng G2 — task 1 — sửa ngay (đã sửa dae36d52)
- auditor: nhóm (Recommended) tuỳ chọn trong pin 64 nên Q3 không được ghim; câu Tiếp theo: skill kế ở G2 không có pin; hai comment pin dòng 31 và 41 chỉ lặp lại assert — task 1 — bỏ: nhãn (Recommended) cố ý để tự do, `Tiếp theo:` ở G2 theo design chỉ đọc diff, comment là nit (comment dòng 31 đã rút gọn ở dae36d52)

## Follow-up ghi nhận

- `engineering-task-breakdown/SKILL.md:34` còn "Duyệt / Sửa / Dừng" (ngoài phạm vi, design dòng 79): request riêng nếu muốn nối skill kế.
- Nhãn "Sửa design" cũng hiện ở cỡ thay đổi nhỏ chỉ có `requirement.md` (review cuối F3, nit): đổi nhãn là đổi chữ AC1.1, để người dùng quyết.
- Chưa đo agent có hiện thẻ 4 lựa chọn khi chạy thật; cần eval hoặc transcript (tốn chi phí model), người dùng duyệt chi phí.
