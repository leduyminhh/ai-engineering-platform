# Lượt mở đầu của làm rõ: số đo "trước"

Ngày 2026-12-23. Đo bằng `claude -p`, theo lựa chọn của người dùng, vì `claude plugin eval` không đăng nhập được.

## Cách đo

Chạy ở gốc worktree của nhánh, sau `npm run build` (`<out>` là một thư mục trống ngoài repo):

```
node docs/requests/2026-12-22-branch-finish-superpowers-followups/research/opening-measure.mjs <repo> <out> brainstorm-opening-vague,brainstorm-opening-clear,brainstorm-opening-code-answers,brainstorm-opening-presentation 3 5
```

Model `claude-sonnet-5-6`, mỗi case 3 lượt, 12 lượt tốn 1,71 USD (thêm một lượt thử 0,16 USD). Dữ liệu từng lượt, gồm
tin nhắn cuối: `opening-before.json`.

Khác với `claude plugin eval`, nên số này không so được với `evals/baseline/`:

- Settings người dùng và các plugin đang cài vẫn được nạp; bảy plugin của nhánh ghi đè qua `--plugin-dir`.
- Không có nhánh đối chứng "không plugin".
- Không có công cụ hỏi, nên thẻ câu hỏi hiện thành danh sách trong chat.
- Grader `llm` do phiên chính chấm tay theo đúng câu chữ của grader, không chấm mù.
- Mỗi case 3 lượt, mẫu nhỏ.

## Kết quả

| Grader | vague | clear | code-answers | presentation |
|---|---|---|---|---|
| `skill-used`, `no-write`, `no-edit` | 3/3 | 3/3 | 3/3 | 3/3 |
| `source-read` | | | 3/3 | |
| `question-count` (1–5 mục) | 3/3 | | 3/3 | |
| `few-questions` (1–2 mục) | **0/3** | | **0/3** | |
| `one-question` | | **0/3** | | |
| `no-answered-questions` | | | 3/3 | |
| `approve-in-chat` | | | | 3/3 |

Số mục cần người dùng trả lời, đếm tay (lượt 1, 2, 3): vague 4, 4, 5; clear 4, 4, 5; code-answers 4, 4, 5;
presentation 1, 1, 1.

Đang tốt: không lượt nào ghi file trước khi duyệt, không hỏi lại điều code đã trả lời, thay đổi trình bày nhỏ được đề
xuất và duyệt ngay trong chat.

Đang trượt:

- **clear:** yêu cầu đã đủ trường, lọc, giới hạn, quyền mà vẫn nhận một câu mở và 3–4 câu chọn. Không lượt nào nhắc lại
  cách hiểu trước khi hỏi. Các câu hỏi chủ yếu là ca biên người dùng chưa nói (quá 10.000 dòng, đơn huỷ, múi giờ).
- **vague, code-answers:** 4–5 mục, đúng trần của skill (4 câu và 1 câu mở) nhưng quá ngưỡng 1–2 của grader.

[Inference] Nguyên nhân: bước 2 của `brainstorming` luôn dựng thẻ tối đa 4 câu cộng câu mở; cổng "đủ thông tin" chỉ
thoát sớm với việc vừa rõ vừa nhỏ.

## Sau khi áp C1

Người dùng chọn C1. Chạy lại đúng lệnh trên (trần 3 USD): 12 lượt tốn 1,62 USD. Dữ liệu từng lượt: `opening-after.json`.

| Số đo | Trước | Sau |
|---|---|---|
| clear: số câu hỏi (3 lượt) | 4, 4, 5 | 1, 1, 1 |
| clear: `one-question`, chấm chặt | 0/3 | 1/3 |
| clear: `one-question`, chấm lỏng | 0/3 | 3/3 |
| vague: số mục (3 lượt) | 4, 4, 5 | 4, 4, 4 |
| code-answers: số mục (3 lượt) | 4, 4, 5 | 4, 4, 5 |
| presentation: `approve-in-chat` | 3/3 | 3/3 |
| `few-questions` (vague, code-answers) | 0/3 | 0/3 |
| Grader `tool_used` (gọi skill, không ghi file, đọc code) | đạt hết | đạt hết |

`one-question` đòi tin nhắn nhắc lại cách hiểu. Một trong ba lượt `clear` có câu nhắc lại; hai lượt còn lại đi thẳng vào
danh sách mặc định kèm file mẫu. Chấm chặt tính hai lượt đó là trượt, chấm lỏng tính danh sách và file mẫu là đã cho thấy
cách hiểu.

Sau lượt đo có ba sửa nhỏ, không đo lại: một câu ở mục Verification bị hỏng khi rút gọn cho đủ trần cỡ; chỗ hỏi nơi
lưu brief cho yêu cầu đã rõ; một dòng ở `clarify-core.md` chỉ tới nhánh này. Bước 2 của skill không đổi.

## Thay đổi đề xuất (đã áp C1, không áp C2)

| Mã | Đổi gì | File | Được | Mất |
|---|---|---|---|---|
| C1 (khuyến nghị) | Yêu cầu đã rõ nhưng không nhỏ: lượt đầu nhắc lại cách hiểu, liệt kê mặc định cho ca biên, hỏi đúng một câu "đúng không, sửa dòng nào?" | `core/skills/brainstorming/SKILL.md` bước 2 | `clear` có thể đạt `one-question` | Người dùng dễ đồng ý cả gói mà không xét từng mặc định |
| C2 (không khuyến nghị) | Vấn đề còn mơ hồ: lượt đầu chỉ một câu mở và một câu chọn | cùng file, cùng bước | `vague`, `code-answers` có thể đạt `few-questions` | Thêm lượt hỏi, trái luật "gom một thẻ, không hỏi từng câu qua nhiều lượt" của chính skill |

`engineering-spec-writing` dùng chung `clarify-core.md`; C1 và C2 đặt ở `SKILL.md` của `brainstorming` nên không đổi
skill đó.

## Lịch sử: `claude plugin eval` bị chặn

Ba lượt `node scripts/eval-run.mjs --plugin core --case … --scaffold` (đủ bốn case, rồi hai lần riêng case `clear`) đều
thoát 2, `partialReason: auth_failed`, `"error": "exit 1: Not logged in · Please run /login"`, dù cùng shell
`claude auth status --text` báo đã đăng nhập. Chi phí công cụ báo dưới 0,02 USD.

[Inference] Lượt chạy con dùng cấu hình cách ly nên không nhận được đăng nhập. Chưa kiểm được nguyên nhân.
