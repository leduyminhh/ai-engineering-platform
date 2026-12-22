# Requirement: chọn kiểm thử riêng cho backend và frontend, chốt trước khi thực thi plan

Trạng thái: đã duyệt

## Yêu cầu gốc

"Phiên mới check gate chọn test. Tách chọn backend và frontend riêng. Phải có lựa chọn trước khi execute plan nếu liên
quan."

Hệ thống PHẢI cho chọn cách kiểm thử riêng cho backend và frontend, và PHẢI đưa lựa chọn của mỗi phía mà plan có đụng
cho người dùng trước khi thực thi plan.

## Hiện trạng

Gate được thêm ở [2026-12-09-tdd-choice](../2026-12-09-tdd-choice/design.md).

| Chỗ | Hành vi hiện tại |
|---|---|
| `core/skills/plan-execution/scripts/task-brief.mjs:35-49` | `testMode` đọc một dòng `**Kiểm thử:**`, một giá trị cho cả plan |
| `core/skills/plan-execution/scripts/task-brief.mjs:64-74` | `không viết test` áp cho mọi kind; `TDD` áp cho `BE`, `TOOLING`, `FE-INT`; vắng thì chỉ `BE` |
| `ledger.mjs:185`, `result-check.mjs:339` | Dùng cùng giá trị chung đó để đòi `red:`, `tdd.red`, `tdd.green` |
| `core/skills/artifact-templates/scripts/check-request.mjs:359-370,396-398` | W30, W31 và việc bỏ W7–W9 tính theo cả plan |
| `core/skills/plan-execution/references/startup-details.md:12` | Thẻ Kiểm thử chỉ hỏi khi chạy độc lập **và** plan thiếu header **và** ledger thiếu `Ruling: kiểm thử` |
| `core/skills/plan-execution/references/ask-user.md:52` | Một câu chung; chạy độc lập mặc định `giữ như plan` |
| `workflows/feature/references/clarify.md:19` | Bước 2 hỏi một câu chung `TDD` / `Không viết test`; dòng `Kiểm thử:` của `design.md` hoặc `requirement.md` |
| `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md:85-91` | Plan chép một header `**Kiểm thử:**` |

Lỗ hổng:

1. Không chọn được "BE viết test, FE không" (hoặc ngược lại). Dòng `**TDD:**` của task chỉ tắt test đỏ trước, không tắt
   việc viết test.
2. Trong workflow, `plan-execution` không bao giờ hỏi (`startup-details.md:12`). Header bị thiếu (người dùng bỏ qua phần
   hỏi, hoặc plan quên chép từ design: follow-up F8, chưa làm) thì thực thi luôn mà người dùng chưa chọn, không có cảnh báo.
3. Task phát sinh giữa chừng (`task-loop.md:89-106`) có thể đưa thêm một phía chưa từng được chọn.
4. Spec sống `docs/specs/` không có quy tắc nào cho gate Kiểm thử (grep `Kiểm thử` không ra kết quả); design 2026-12-09
   hoãn việc này tới bước gộp.

## Phương án

| Phương án | Đánh đổi |
|---|---|
| **A. Hai header `**Kiểm thử BE:**`, `**Kiểm thử FE:**`; dòng cũ `**Kiểm thử:**` áp cho cả hai (chọn)** | Plan cũ không đổi; script phải tính theo kind của từng task |
| B. Một dòng ghi cả hai phía | Ít dòng hơn, nhưng khó đọc bằng regex và khó báo lỗi |
| C. Khai ở từng task | Không còn là gate; người dùng phải sửa từng task |

```markdown
**Spec:** design.md
**Kiểm thử BE:** TDD
**Kiểm thử FE:** không viết test — người dùng chọn không viết test ở gate Kiểm thử (2026-12-22)
```

| Phía | Kind | Thẻ được hỏi khi plan có |
|---|---|---|
| BE | `BE`, `DB`, `CT` | ít nhất một task `BE` |
| FE | `FE-UI`, `FE-INT`, `E2E` | ít nhất một task `FE-UI`, `FE-INT` hoặc `E2E` |
| Không thuộc phía | `TOOLING`, `DOCS` | plan không có task `BE`/FE mà có `TOOLING`: hỏi một câu chung như hiện nay |

```js
// task-brief.mjs: header theo phía của task thắng dòng chung
const SIDE = { BE: 'BE', DB: 'BE', CT: 'BE', 'FE-UI': 'FE', 'FE-INT': 'FE', E2E: 'FE' };
export function testMode(planText, kind) { /* header[SIDE[kind]] ?? header.chung */ }
```

## Quyết định đã chốt

Người dùng trả lời khi duyệt (2026-12-22): "Duyệt, luôn hỏi khi duyệt spec hay plan".

Cách hiểu: câu BE và câu FE đi cùng lượt hỏi của thẻ duyệt spec (G1) và thẻ duyệt plan (G2). Đã ghi giá trị thì giá trị
đó đứng đầu. `plan-execution` chỉ hỏi phía chưa có giá trị.

## Quyết định của agent

Duyệt tài liệu này là chốt các dòng dưới.

- `TOOLING`, `DOCS` trong plan có phía BE/FE: theo dòng chung nếu có; không thì `TDD` khi có phía chọn `TDD`, `không viết
  test` khi mọi phía đã khai đều chọn vậy.
- Lựa chọn mỗi phía: `TDD`, `Không viết test`; thêm `Giữ như plan` khi đã có plan mà chưa ghi giá trị (FE viết test sau
  như hiện nay). `FE-UI` vẫn không TDD.
- Bỏ câu Kiểm thử trong tin nhắn gom Bước 2 của `workflow-feature`: câu hỏi chuyển sang G1, trước khi viết plan.
- Ở G1 phía được hỏi lấy theo phạm vi đã chốt; việc không thuộc backend hay frontend thì hỏi một câu chung.
- Trả lời ở G1 ghi thành dòng `Kiểm thử BE:`, `Kiểm thử FE:` trong `design.md` (cỡ "thay đổi nhỏ": `requirement.md`); plan
  chép vào header của `plan.md` và mọi plan part.
- Ở G2 mà đổi giá trị thì sửa plan, chạy lại `check-request.mjs` và trình lại G2.
- "Giữ như plan" ghi `Ruling: kiểm thử` vào ledger để không hỏi lại.
- Phiên part và subagent part không hỏi; phiên gốc hỏi trước khi giao.
- Quy tắc mới đặt ở `references/`: `SKILL.md` đã build của `plan-execution` còn 37 ký tự, `workflow-feature` còn 6 ký tự
  dưới trần 12.000.
- Kiểm thử cho chính request này: `TDD`.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given header theo phía, dòng chung hoặc không header When cắt brief cho đủ 8 kind Then giá trị hiệu lực
  theo đúng bảng phía và quy tắc `TOOLING`/`DOCS` (test tham số hoá).
- [ ] **AC1.2** — Given plan chỉ có `**Kiểm thử:**` hoặc không có header When chạy `task-brief.mjs`, `ledger.mjs`,
  `result-check.mjs`, `check-request.mjs` Then đầu ra như trước thay đổi.
- [ ] **AC1.3** — Given BE `TDD`, FE `không viết test` When chạy vòng task Then task `BE` đòi `tdd.red`/`tdd.green`; brief
  task FE có `**Kiểm thử:** không viết test` và không bị đòi `red:`.
- [ ] **AC1.4** — Given header theo phía When chạy `check-request.mjs` Then giá trị sai là W30; task `**TDD:** có` ở phía
  `không viết test` là W31; AC và file test của phía đó không bị W7, W8, W9.
- [ ] **AC2.1** — Given request đụng cả hai phía When trình G1 hoặc G2, trong workflow hay độc lập Then cùng lượt hỏi có câu
  BE và câu FE riêng; request một phía chỉ có câu của phía đó. G1 xét theo phạm vi đã chốt; G2 và trước Task 1 xét theo
  kind, plan chỉ có `DOCS`, `DB`, `CT` không có câu nào.
- [ ] **AC2.2** — Given câu trả lời ở G2 khác giá trị đã ghi When ghi lại Then header được cập nhật; đổi sang viết test thì
  task phía đó có bước test và `- Test:`, `check-request.mjs` sạch, G2 được trình lại.
- [ ] **AC2.3** — Given plan có phía chưa có giá trị và ledger không có `Ruling: kiểm thử` When chuẩn bị trước Task 1, trong
  workflow hay độc lập Then hỏi phía đó; phía đã có giá trị không hỏi lại.
- [ ] **AC2.4** — Given task phát sinh thuộc phía chưa có lựa chọn When sắp chạy task đó Then hỏi trước khi giao.
- [ ] **AC3.1** — Given `workflow-feature` When chạy luồng đầy đủ Then tin nhắn gom Bước 2 không còn câu Kiểm thử, câu được
  hỏi ở G1.
- [ ] **AC3.2** — Given `plan.template.md`, `plan-structure.md`, `spec-structure.md`, `ask-user.md` When đọc Then nêu hai
  header theo phía; `workflow-bugfix` và skill test gọi trực tiếp không đổi.
- [ ] **AC4.1** — Given thay đổi xong When chạy `npm run build`, `node scripts/skill-size.mjs`, `npm test` Then không có ca
  đỏ mới so với `master`, `SKILL.md` không quá 12.000, version đã bump và khoá, spec sống `workflows` và
  `artifact-templates` có quy tắc gate.

## Ngoài phạm vi

- Cấu hình kiểm thử cấp project trong `quality-bar.md`.
- Mở `**TDD:** có` cho `FE-UI`; đổi `workflow-bugfix`.
- Các follow-up F1–F9 của request 2026-12-09, trừ phần F8 được câu hỏi trước khi thực thi che.

## Rủi ro

- Hai phiên khác đang sửa `cli/lib/status.mjs` và `core`: trước khi merge phải đồng bộ `master`, bump và khoá lại version.
- [Unverified] Hành vi agent có hỏi đúng thẻ trong phiên thật chỉ kiểm được bằng trial; test chỉ pin chữ và script.
