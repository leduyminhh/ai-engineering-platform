# Thiết kế: chọn kiểm thử riêng cho backend và frontend
- Ngày: 2026-12-22
- Trạng thái: approved — người dùng duyệt G1 ngày 2026-12-22
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Một header `**Kiểm thử:**` áp cho cả plan, và trong workflow người dùng không được hỏi lại trước khi thực thi. Hiện trạng
kèm `file:line` nằm ở [requirement.md](requirement.md).

## Quyết định đã chốt

- Kiểm thử: TDD (chính request này; việc không thuộc backend hay frontend).
- Hai header theo phía, dòng cũ `**Kiểm thử:**` vẫn dùng được (phương án A).
- Câu BE và câu FE đi cùng lượt hỏi của thẻ G1 và thẻ G2 (người dùng: "luôn hỏi khi duyệt spec hay plan").
- Các dòng ở mục "Quyết định của agent" của requirement.md.

## Thiết kế

### A. Header và hiệu lực theo kind

```markdown
**Kiểm thử BE:** TDD
**Kiểm thử FE:** không viết test — <lý do>
**Kiểm thử:** <chỉ cho việc không thuộc phía nào, hoặc plan cũ>
```

Mỗi khoá lấy dòng đầu tiên ngoài khối code và trước `### Task` đầu tiên; giá trị sai coi như vắng (W30).

| Kind của task | Chế độ |
|---|---|
| `BE`, `DB`, `CT` | dòng BE, vắng thì dòng chung |
| `FE-UI`, `FE-INT`, `E2E` | dòng FE, vắng thì dòng chung |
| `TOOLING`, `DOCS`, thiếu kind | dòng chung; vắng thì `TDD` nếu có phía chọn `TDD`, `không viết test` nếu mọi phía đã khai chọn vậy |

Không có dòng nào khớp thì theo kind như cũ. Bảng "giá trị + kind → TDD hiệu lực" của `effectiveTdd` không đổi.

```js
// task-brief.mjs
const SIDE = { BE: 'BE', DB: 'BE', CT: 'BE', 'FE-UI': 'FE', 'FE-INT': 'FE', E2E: 'FE' };
export function headerModes(planText) { /* { all, BE, FE } */ }
export function testMode(planText, kind) {
  const h = headerModes(planText);
  if (SIDE[kind]) return h[SIDE[kind]] ?? h.all;
  if (h.all) return h.all;
  const declared = [h.BE, h.FE].filter(Boolean);
  return declared.includes('TDD') ? 'TDD' : declared[0];
}
```

`task-brief.mjs`, `ledger.mjs`, `result-check.mjs` gọi `testMode(planText, taskField(task, 'Kind'))`. Dòng
`**Kiểm thử:** không viết test` trong brief giữ nguyên chữ, chỉ xuất hiện ở task của phía đó, nên prompt và agent đang
đọc dòng này không phải đổi khoá.

### B. `check-request.mjs`

- W30 kiểm cả ba khoá, thông báo nêu tên khoá sai.
- W31, W7, W8, W9 tính theo chế độ của từng task, không theo cả plan: W9 bỏ qua dòng `- Test:` thuộc task
  `không viết test`; W7 bỏ qua AC mà mọi task phủ nó đều `không viết test`; W8 chỉ báo khi plan còn task được viết test.
  Sửa ở review cuối: W7 chỉ bỏ qua như vậy khi request có dòng theo phía; request chỉ dùng dòng chung giữ cách tính cũ
  (AC1.2). Kiểm lại bằng `node test/validate.mjs --only test-gate-side`.
  Sửa ở tự rà soát: task `DOCS` không viết test nên không tính là task được viết test (W7, W8). Vì vậy plan không còn
  task nào viết test thì không có W7, kể cả với AC chỉ task `DOCS` phủ.
- Hai script vẫn không import nhau; bảng phía và quy tắc đọc header đồng bộ bằng bộ vector chung của test.

### C. Hỏi người dùng

Nguồn duy nhất là hàng "Gate Kiểm thử" của `ask-user.md`; hàng G1 và G2 trỏ tới nó.

| Lúc | Hỏi phía nào | Lựa chọn (đứng đầu là khuyến nghị) | Ghi vào |
|---|---|---|---|
| G1 | Theo phạm vi đã chốt; không thuộc BE/FE thì một câu chung | `TDD` / `Không viết test` | `design.md`, cỡ nhỏ `requirement.md`: `Kiểm thử BE:`, `Kiểm thử FE:` |
| G2 | Theo kind của task trong plan | giá trị đã ghi đứng đầu; chưa ghi thì `giữ như plan` / `TDD` / `Không viết test` | header `plan.md` và plan part; `giữ như plan` thì ghi `Ruling: kiểm thử <BE\|FE>` bằng `ledger.mjs` ngay lúc đó |
| Trước Task 1 | Phía chưa có giá trị và chưa có `Ruling: kiểm thử` | `giữ như plan` / `TDD` / `Không viết test` | header, hoặc `Ruling: kiểm thử <BE\|FE>` |
| Task phát sinh | Phía của task mới nếu chưa có giá trị | như trước Task 1 | như trước Task 1 |

- Thẻ có câu Kiểm thử dùng công cụ hỏi nhiều câu một lượt (thẻ duyệt + tối đa 2 câu), không dùng công cụ chốt lượt chỉ có
  một câu. Không có công cụ hỏi thì hỏi bằng chữ.
- Câu trả lời Kiểm thử chỉ được ghi khi thẻ được duyệt.
- G1 chưa có plan nên không có `giữ như plan` (quyết định của agent): giống câu ở Bước 2 hiện nay.
- Ledger chưa có thì G2 ghi dòng `# Ledger — plan: …` trước dòng `Ruling:`.
- `Ruling: kiểm thử — giữ như plan` cũ (không ghi phía) tính cho cả hai phía.
- `design.md` đã có dòng mà header plan thiếu thì chép sang header, không hỏi.
- Đổi giá trị ở G2: sửa header; bật test thì thêm bước test và `- Test:`, tắt test thì bỏ chúng và task `E2E`; chạy lại
  `check-request.mjs`, trình lại G2.
- `workflow-bugfix`, phiên part, subagent part và skill test gọi trực tiếp không hỏi.

### D. File sẽ sửa

| File | Thay đổi |
|---|---|
| `core/skills/plan-execution/scripts/task-brief.mjs` | `headerModes`, `testMode(planText, kind)` |
| `.../scripts/ledger.mjs`, `result-check.mjs` | Truyền kind |
| `core/skills/artifact-templates/scripts/check-request.mjs` | Mục B |
| `.../artifact-templates/references/plan.template.md`, `template-index.md` | Header theo phía; mô tả W30, W31 |
| `core/skills/plan-execution/references/ask-user.md` | Hàng Gate Kiểm thử, hàng G1, G2 |
| `.../references/startup-details.md`, `SKILL.md` | Hỏi phía thiếu giá trị, kể cả trong workflow |
| `.../references/task-loop.md`, `task-size.md`, `inline.md`, `kinds.md`, `quality-bar-setup.md`, `prompts/implementer.md`, `prompts/final-review.md` | "Plan không viết test" thành "task không viết test"; task phát sinh; bỏ câu Kiểm thử khỏi thứ tự ưu tiên 4 câu |
| `workflows/feature/WORKFLOW.md`, `references/clarify.md`, `references/task-loop.md` | Bỏ câu ở Bước 2, thêm vào G1 |
| `plugins/engineering/.../plan-structure.md`, `spec-structure.md` | Hai dòng theo phía |
| `plugins/engineering/skills/engineering-plan-writing/SKILL.md`, `references/self-review.md` | "Plan header `không viết test`" thành "task không viết test" |
| `test/content/63-tdd-gate.pin.mjs`, `test/content/test-gate-side.pin.mjs` (mới) | Sửa pin cũ theo quy tắc mới; test cho AC |
| `README.md`, `README_VI.md`, `docs/specs/` | Mô tả W30; spec sống |
| `.manifest.json` của `core`, `engineering`, `workflows`, `backend` | Bump và khoá (`backend-init` đóng gói template plan) |

Giới hạn cỡ: `plan-execution/SKILL.md` còn 37 ký tự, `workflow-feature` còn 6, `engineering-spec-writing` đang chạm trần
khoá. Câu thêm vào phải bù bằng câu bỏ ra; không sửa `SKILL.md` của `engineering-spec-writing`.

## Hướng đã cân nhắc

- Thời điểm hỏi: hỏi trước mỗi lần thực thi (loại, người dùng chọn gắn với thẻ duyệt); chỉ hỏi phía thiếu (loại, giá trị
  đã chốt không hiện lại); giữ thêm câu ở Bước 2 (loại, một lựa chọn bị hỏi ba lần).

## Ảnh hưởng spec

- workflows: thêm R47, đổi R7, R33
- artifact-templates: đổi R11, thêm R24

## Ngoài phạm vi và anti-goal

- Ngoài phạm vi: như requirement.md.
- Anti-goal: agent tự đặt giá trị thay người dùng; hỏi lại ở bước thực thi khi giá trị đã có; làm brief của plan cũ đổi.

## Ràng buộc

- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF; reference dài hơn 100 dòng giữ `## Mục lục` khớp H2.
- Không đổi `description` của skill và workflow.
- Trước khi merge: đồng bộ `master`, bump lại và khoá version.

## Kiểm thử

| AC | Cách kiểm |
|---|---|
| AC1.1–AC1.4 | Unit tham số hoá trên `testMode`, `check-request.mjs`, `task-brief.mjs`, `ledger.mjs`, `result-check.mjs` |
| AC2.1–AC3.2 | Pin nội dung các reference |
| AC4.1 | `npm run build`, `node scripts/skill-size.mjs`, `npm test` |

## Để builder quyết

- Câu chữ của câu hỏi và mô tả lựa chọn; tên hàm nội bộ ngoài `headerModes`, `testMode`, `effectiveTdd`.

## Rủi ro và câu hỏi mở

- [Unverified] Agent có hỏi đúng ở G1, G2 và giữa chừng chỉ kiểm được bằng trial; pin chỉ kiểm chữ.
- Đổi `không viết test` thành `TDD` ở G2 buộc sửa plan vừa trình.
- Request chỉ có `TOOLING` vẫn được hỏi một câu chung như hiện nay.
- BE chọn `giữ như plan`, FE chọn `không viết test` thì task `TOOLING`, `DOCS` cũng `không viết test` (đúng "Quyết định
  của agent" đã duyệt; auditor nêu ở review cuối).
- Test so hai bản đọc header chưa có ca header đặt sau `### Task` và ca lý do rỗng cho riêng `check-request.mjs`; code
  hiện đúng, ca ngẫu nhiên của review cuối không thấy lệch.

## Minor đã phân loại (2026-12-22)

- `startup-details.md` coi dòng header sai giá trị là đã có — task 3 — sửa ngay (đã sửa a76512ac)
- `task-loop.md` nhánh "Còn lại" không nêu ngoại lệ câu Kiểm thử — task 4 — sửa ngay (đã sửa a76512ac)
- prompt review và `task-loop.md` cỡ nhỏ chỉ nhắc dòng Kiểm thử chung — task 4 — sửa ngay (đã sửa a76512ac)
- bảng cổng G1, G2 của `workflow-feature` thiếu câu Kiểm thử — task 5 — sửa ngay (đã sửa a76512ac)
- `ask-user.md` không nêu dạng `Ruling:` cho câu chung — task 3 — sửa ngay (đã sửa a76512ac)
- comment của `check-request.mjs` nêu sai test đồng bộ — task 2 — sửa ngay (đã sửa a76512ac)
- `engineering-tdd` chỉ nêu header Kiểm thử chung — task 6 — gộp follow-up F1 (gom quy tắc kiểm thử vào một skill)
- "mỗi AC ≥ 1 test (trừ không viết test)" ở `workflow-feature` không nói theo phía, `SKILL.md` sát trần cỡ — task 5 — gộp follow-up F1 (gom quy tắc kiểm thử vào một skill)
- `headerModes` không chuẩn hoá NFC như `check-request.mjs` (có từ trước) — task 1 — gộp follow-up F2 (đọc header Kiểm thử)
- `checkpoints.md` liệt kê "câu Kiểm thử" trong vế "chỉ ở" không kèm điều kiện — task 5 — bỏ: nit, vế trước cùng đoạn đã nêu điều kiện
- `ask-user.md` cụm "áp cho kind" dễ đọc thành `DB`, `CT` kích hoạt câu hỏi — task 3 — bỏ: nit, câu ngay sau nêu quy tắc hỏi
- test so hai bản đọc header thiếu ca header sau `### Task` và lý do rỗng — task 2 — bỏ: chỉ đòi thêm độ phủ
