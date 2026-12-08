# Brief: Vòng tiến hoá aip từ lỗi thật của các project
- Ngày: 2026-12-07
- Trạng thái: approved

## Vấn đề và loại việc
aip chạy trên nhiều project nhưng **không ghi lại chính nó sai ở đâu**. Lỗi của aip (bỏ cổng, gọi sai skill, review bỏ sót bug, hook chặn nhầm, docs lệch, request không được đóng) chỉ lộ ra khi người dùng tình cờ chấm một project, như lần chấm project backend Java ngày 2026-12-07 (bốn lỗ hổng, thành request `2026-12-07-request-closure-hygiene`). Sau đó **không có dữ liệu** để biết lỗi nào lặp lại, ở skill nào, và bản sửa có làm lỗi giảm không.

Loại việc: **feature cho aip**, ba tầng nối nhau:
1. **Tự rà soát cuối mỗi workflow**: lượt quét độc lập tìm bug còn sót và sửa, eval tất định (eval model khi người dùng chọn), agent độc lập chấm lỗi của aip, **người dùng xác nhận**.
2. **Ghi vào request**: bản ghi có cấu trúc nằm trong **thư mục request đã commit** của project, đi theo git của project sang mọi máy.
3. **Vòng tiến hoá**: skill trong repo aip đọc bản ghi từ các project (bản clone trên máy đang chạy), gom cụm, xếp hạng, đề xuất brief nâng cấp; đo lại sau khi sửa.

Điểm đặc biệt:
- **aip cài trên nhiều máy**, project nằm rải rác: không thể dồn dữ liệu thô về một chỗ.
- **`.aip/` bị git-ignore**: ghi ở đó thì mất khi đổi máy hoặc xoá clone, nên không đánh giá được mọi request.
- **Người chấm là agent**, nên chính nó có thể sai.

## Vì sao bây giờ và thành công trông thế nào
Request `2026-11-11-skill-enrichment-from-usage` đã làm đúng vòng này một lần **bằng tay**: đọc 23 ledger của một project (229 `Ruling:`, 221 `minor (deferred)`, 42,6% task cần review từ vòng 2) rồi nâng cấp skill. Script `scripts/ledger-metrics.mjs` ra đời từ đó. Lần chấm hôm nay lại làm tay. Làm thành quy trình thì **mỗi request tự đóng góp dữ liệu**.

Thành công (đo được):
- Mỗi request đi hết `plan-execution` hoặc `workflow-bugfix` có **đúng một `evol.jsonl`** trong thư mục request, đã được người dùng xác nhận và commit cùng nhánh, hoặc có dòng nêu rõ người dùng **bỏ qua** bước này.
- `check-request` **cảnh báo** request đã merged mà thiếu `evol.jsonl` (chỉ với request tạo sau khi tính năng ra mắt), nên đếm được request nào chưa được đánh giá.
- **Lượt quét độc lập** chạy trên diff cả nhánh trước G3; mỗi bug thật nó tìm thấy mà review cuối bỏ sót thành một sự cố loại **"review bỏ sót"**.
- Skill `aip-evolve` đọc `evol.jsonl` từ **ít nhất hai project** và ra danh sách **cụm lỗi xếp hạng**, mỗi cụm kèm bằng chứng và một brief nháp; người dùng chọn cụm để làm.
- Sau khi một cụm được sửa, lần chạy sau cho thấy **tần suất của cụm theo phiên bản aip** (bản ghi có version của core và plugin).

## Goal, non-goal, anti-goal
- Goal: ba tầng ở trên; **bảng phân loại sự cố** cố định có phiên bản; **hook Stop nhắc** khi request đã xong mà chưa có bản ghi; tab **"Lỗi của aip"** trên trang `aip status --review`.
- Non-goal: tự sửa skill không qua người duyệt; dashboard xu hướng phức tạp; chạy eval model mặc định; gửi dữ liệu ra dịch vụ ngoài; **chép dữ liệu thô của project vào repo aip**.
- Anti-goal: **không đưa mã nguồn hay nội dung bí mật** của project vào repo aip; **không ghi khi người dùng chưa xác nhận**; không cho bước tự rà soát **chặn merge** khi người dùng chọn bỏ qua.

## Hiện trạng và tham khảo đã thấy
Đã đọc:
- `scripts/ledger-metrics.mjs`: đọc `.aip/runs/**/progress.md`, đếm task, vòng review, `Ruling:` (cả "ngoài Files"), `minor (deferred)`; có `--anon`; số nền ở `docs/requests/2026-11-11-skill-enrichment-from-usage/research/baseline.json`.
- `docs/requests/2026-11-11-skill-enrichment-from-usage/design.md` mục "Vấn đề và lý do" (lần làm tay trước).
- `evals/README_VI.md`: `scripts/eval-run.mjs` chạy eval model với `--max-cost-usd`; `scripts/eval-baseline.mjs` so mốc, không gọi model; `evals/baseline/<plugin>.json`.
- `core/hooks/hooks.json`: hook `Stop`/`SubagentStop` đang gọi `gate-stop.mjs` (chặn một lần khi sửa code mà chưa chạy test).
- `core/skills/plan-execution/references/finish.md`: review cuối, gom `Ruling:` và minor vào G3, ghi nhận `Plan: complete`.
- `workflows/bugfix/WORKFLOW.md`: có bước kết thúc riêng (Bước 8 Review, Bước 9 Commit ⏸), không dùng `finish.md`; chỉ gọi `plan-execution` để lấy `ask-user.md`.
- `.claude/skills/aip-add-content` là skill dự án duy nhất hiện có (không ship).
- Request `2026-12-07-request-closure-hygiene` (design, chưa duyệt): R6 giữ `brief/requirement/design/plan/research.md` trong thư mục request, W27 cảnh báo file làm việc còn sót.
- [research/standards.md](research/standards.md): chuẩn và project tham khảo (MAST, ACE, GEPA, skill-creator, LangSmith/Braintrust, SRE postmortem, OTel GenAI, telemetry VS Code). Không có chuẩn chung cho bản ghi sự cố của agent; mọi số liệu trong đó lấy từ trích đoạn tìm kiếm.
- Hội thoại 2026-12-07: chấm project backend, bốn lỗ hổng, demo trang review 4 tab.

Chưa xem: prompt review cuối chi tiết; cách `gate-stop.mjs` đọc trạng thái phiên (để hook nhắc dùng lại); cấu trúc `evals/` sâu hơn README.

## Hướng đã cân nhắc
- **A (chọn): bước tự rà soát cuối workflow + `evol.jsonl` trong thư mục request + skill `aip-evolve` đọc thẳng từ các project.** Bản ghi đi theo git của project nên có trên mọi máy; repo aip chỉ giữ kết quả tổng hợp. Đánh đổi: mỗi request thêm **một lượt quét và một lượt chấm** (tốn token) và một câu xác nhận ở G3; `aip-evolve` cần bản clone của các project trên máy đang chạy.
- **A' (loại sau khi người dùng trả lời): ghi ở `.aip/evol/` rồi lệnh `aip evol export` gom về `evolution/field/` của repo aip.** Loại: `.aip/` bị git-ignore nên mất khi đổi máy; aip cài trên nhiều máy nên không có một chỗ gom.
- **B (loại): chỉ mở rộng `ledger-metrics`, không có agent chấm.** Rẻ, tất định. Loại: chỉ thấy triệu chứng (số vòng review, số Ruling), không biết skill hay bước nào gây ra.
- **C (loại): ghi sự cố ngay khi xảy ra trong lúc chạy.** Đầy đủ hơn. Loại: phải sửa hook và `task-loop` ở nhiều chỗ, dữ liệu nhiễu, chưa ai xác nhận; phần tất định đã có trong ledger nên A đọc lại được ở cuối.

## Quyết định của agent

### Chia part (người dùng chốt: 2 part, MVP trước)
- **Part 01, MVP có dữ liệu thật**: bước tự rà soát, `evol.jsonl`, hook nhắc, cảnh báo `check-request`.
- **Part 02**: skill `aip-evolve`, `evolution/clusters.md`, tab "Lỗi của aip". Làm sau khi đã có vài `evol.jsonl` thật. Tab chỉ làm khi part 02 của `2026-12-07-request-closure-hygiene` đã merge; chưa merge thì tab chuyển sang request sau, **không sửa chung trang**.
- Tách thành request riêng, không thành part 03 của closure-hygiene.

### Chi tiết bước tự rà soát (review)
**Vị trí**:
- `plan-execution`: trong `finish.md`, **sau review cuối sạch, trước G3**.
- `workflow-bugfix`: **sau Bước 8 Review, trước Bước 9 Commit**.

**Năm bước, chạy theo thứ tự:**

| # | Bước | Ai làm | Đầu vào | Đầu ra | Giới hạn |
|---|---|---|---|---|---|
| 1 | **Lượt quét độc lập** | Subagent mới, context sạch | Diff cả nhánh, `design.md` (AC), danh sách file đã đổi | Danh sách bug nghi ngờ, mỗi bug có file:line và cách tái hiện | **Đúng một lượt**; không đọc kết luận của review cuối để không bị dẫn dắt |
| 2 | **Sửa bug thật** | Agent fix theo kind (`backend-fixer`, `frontend-fixer`) | Bug đã được tái hiện | Commit sửa **kèm test hồi quy** | Bug không tái hiện được thì không sửa, ghi "nghi ngờ" |
| 3 | **Review diff sửa** | Reviewer theo kind | Chỉ diff của bước 2 | `ok` hoặc finding | **Tối đa một vòng**; còn lỗi thì nêu ở thẻ G3, **không quay lại vòng review** |
| 4 | **Eval tất định** | Session chính chạy lệnh | Cây làm việc sau bước 3 | Kết quả test của project, `check-request`, `eval-baseline compare` (khi repo có `evals/`) | Không gọi model. **Eval model** chỉ chạy khi người dùng chọn ở thẻ, luôn kèm `--max-cost-usd` |
| 5 | **Agent chấm lỗi của aip** | Subagent mới, context sạch | Diff nhánh, ledger, cảnh báo `check-request`, kết quả bước 1–4, **bảng phân loại** | Danh sách sự cố theo bảng | Chỉ chấm **lỗi của aip** (skill, hook, workflow, template), không chấm lỗi nghiệp vụ của project |

**Xác nhận ở G3**:
- Một thẻ liệt kê mọi sự cố, **mặc định "đồng ý"**.
- Người dùng nêu số sự cố để **sửa** (loại, mức hoặc đề xuất) hoặc **bác**.
- Có lựa chọn **"bỏ qua tự rà soát"**: vẫn ghi `evol.jsonl` chỉ gồm số đo tất định và cờ `skipped`, **không chặn merge**.
- Chỉ ghi `evol.jsonl` **sau** khi người dùng xác nhận; sự cố bị bác vẫn ghi để đo độ tin của agent chấm.

**Sự cố được tính** (ngoài lỗi do bước 5 tìm ra):
- Bug thật ở bước 1 → loại **"review bỏ sót"**.
- Eval tụt ở bước 4 → loại **"eval tụt"**.

### Bảng phân loại sự cố
Có phiên bản, đổi qua request, xếp theo **3 nhóm của MAST**:
- **Quy trình và đặc tả**: bỏ cổng; sai route hoặc sai skill; AC phải nới; tràn phạm vi (Ruling ngoài Files); request chưa đóng; docs lệch code; skill dạy lệnh sai.
- **Phối hợp agent**: vòng sửa nhiều (≥ 3); review bỏ sót.
- **Kiểm chứng và kết thúc**: test đỏ sau merge; eval tụt; hook chặn nhầm; hook để lọt.

Mỗi loại có **một câu định nghĩa và một ví dụ**. Mỗi sự cố gồm: loại, **skill hoặc bước gây ra**, bằng chứng (file:line hoặc dòng ledger), **mức** (critical/major/minor), **cờ an toàn** (có/không), đề xuất một câu, `xác-nhận` (đồng ý | sửa | bác).

### Nơi lưu: `docs/requests/<request>/evol.jsonl`
- Nằm **trong thư mục request, commit cùng nhánh** của request, nên đi theo git của project sang mọi máy. Không ghi ở `.aip/`.
- **Dòng đầu là số đo tất định**: `ledger-metrics` của request, cảnh báo `check-request`, **version core và plugin đã cài**, ngày, workflow đã chạy. Request chia part ghi **một dòng số đo cho mỗi part** (trường `part`). Bugfix không có ledger thì số đo lấy từ diff và `check-request`.
- **Các dòng sau là sự cố**, mỗi dòng một sự cố.
- Phối hợp với closure-hygiene: `evol.jsonl` phải vào **danh sách file được giữ** của R6 và không bị W27 báo là file làm việc. Request nào merge sau thì sửa danh sách đó.

### Mốc "đã xong", hook nhắc và cảnh báo
- Mốc: dòng `Plan: complete` hoặc `Part: complete` trong ledger.
- **Hook Stop chỉ nhắc, không chặn**: request đã xong mà thư mục request chưa có `evol.jsonl` thì in một dòng nhắc, **một lần mỗi phiên**.
- `check-request` thêm một cảnh báo: request có `Trạng thái: merged` mà thiếu `evol.jsonl` (chỉ request có ngày từ khi tính năng ra mắt).

### Skill `aip-evolve` (part 02)
- Skill dự án `.claude/skills/aip-evolve/`, **không ship**.
- Đầu vào: `--project <dir>...` trỏ tới **bản clone trên máy đang chạy**; đọc `docs/requests/*/evol.jsonl` của từng project **trong bộ nhớ**, không chép file nào vào repo aip.
- Ba bước theo **ACE**:
  1. **Gom cụm** theo (loại, skill), xếp hạng theo **tần suất × mức**.
  2. **Tìm nguyên nhân**: skill, mục, dòng gây ra.
  3. **Đề xuất sửa cục bộ**, gồm cả **gộp và bỏ nội dung** (kiểm `npm run overlap`), **không viết lại cả skill**. Mỗi cụm một brief nháp qua `brainstorming`; người dùng chọn.
- Báo **tỉ lệ bác theo loại** sự cố; loại bị bác nhiều thì sửa định nghĩa trước khi tin cụm của nó.
- Ghi duy nhất `evolution/clusters.md` trong repo aip (commit được, đồng bộ qua git của aip sang mọi máy):
  - Chỉ số **tổng hợp**: cụm, số lần, mức, version, trạng thái, request sửa, tần suất trước và sau.
  - **Không có tên project** (băm hoặc bỏ), không đường dẫn, không tên file, không đoạn trong backtick lấy từ project; skill lọc trước khi ghi và in bản xem trước.
  - Theo dõi cụm như **action item của postmortem**: một cụm chỉ **đóng** khi trỏ được tới một ca `evals/` hoặc một check tất định (test, `check-request`, hook) bắt lại lỗi đó, và `eval-baseline compare` **không tụt** ca nào.

## Phần đoán
- [giả định] Agent chấm theo bảng phân loại cố định cho kết quả đủ ổn để gom cụm; chưa đo độ lệch giữa hai lần chấm cùng một request.
- [giả định] Lượt quét độc lập tìm được bug mà review cuối bỏ sót với tần suất đủ để đáng chi phí; chưa có số.
- [giả định] Hook Stop đọc được ledger và thư mục request trong giới hạn 10 giây và ngân sách hiện có của hook.
- [giả định] `evolution/` trong repo aip không vào gói npm (pack-guard phải chặn như `workflows/`).
- Hai giả định trên (hook Stop, pack-guard) phải thành **AC kiểm được** trong spec.
- [giả định] Version core và plugin đã cài đọc được từ `.ai-engineering/manifest.json` hoặc cache plugin của project.
- [giả định] Người dùng có bản clone của các project cần đánh giá trên máy chạy `aip-evolve`.

## Định tuyến
loại-việc: feature
phạm-vi: code-be
đầu-ra-mong-đợi: bước tự rà soát cuối workflow ghi evol.jsonl đã xác nhận vào thư mục request, hook nhắc, cảnh báo check-request, rồi skill aip-evolve gom cụm từ nhiều project ra brief nâng cấp xếp hạng
rủi-ro: agent chấm sai mà người dùng xác nhận vội, nội dung project lọt vào evolution/clusters.md, thêm chi phí token mỗi request, xung đột danh sách file giữ với closure-hygiene
ứng-viên-route: [workflow-feature, engineering-spec-writing]
route-đã-duyệt: workflow-feature
