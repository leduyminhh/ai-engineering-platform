# Cỡ task — cách đọc điều kiện

Chi tiết cho mục "Cỡ task và review từng task" của [task-loop.md](task-loop.md). Chỉ đọc khi cần xếp một task vào cỡ Nhỏ hay Lớn.

## Đọc từng điều kiện cỡ Nhỏ

| Điều kiện | Đọc ở đâu | Ghi chú |
|---|---|---|
| `Kind` là `FE-UI`, `TOOLING` hoặc `DOCS` | dòng `**Kind:**` | `FE-INT` (logic client, kể cả nối API) không thuộc hàng này: xem hàng nhóm `BE`/`FE-INT` bên dưới. |
| TDD hiệu lực `không` | dòng `**TDD:**` của brief (đã tính header `**Kiểm thử:**`) | Task có test đỏ → xanh là cỡ Lớn: lỗi logic cần review sớm. Task thuộc phía `không viết test` (`**Kiểm thử BE:**`, `**Kiểm thử FE:**` hoặc dòng chung): TDD hiệu lực `không`, điều kiện này đạt. |
| Không quá 5 file production | các dòng `Modify`/`Create` trong `**Files:**` | Không đếm dòng `Test:`; file test và fixture không tính vào trần 5. |
| Không đường dẫn nhạy cảm | toàn bộ `**Files:**` | Nhạy cảm: thư mục migration, mã auth hoặc phân quyền, secret hoặc credential, cấu hình CI, hook; cộng việc đổi contract API (OpenAPI, schema message) hoặc schema dữ liệu. |

Nhóm `BE`/`FE-INT` (nấc Nhỏ theo diff) dùng cùng cách đọc TDD, file production và đường dẫn nhạy cảm ở trên, chỉ khác trần file và thêm ngưỡng dòng:

| Điều kiện | Đọc ở đâu | Ghi chú |
|---|---|---|
| Nhóm `BE`/`FE-INT`, TDD hiệu lực `không`, không đường dẫn nhạy cảm | dòng `**Kind:**`, `**TDD:**` và `**Files:**` | Không quá 3 file production (không đếm dòng `Test:`). Tổng dòng thêm cộng xoá của file production không quá 80, chỉ kiểm sau commit (mục "Đối chiếu diff sau commit"); vượt thì cỡ Lớn. `DB`, `CT`, `E2E` và task TDD `có` không thuộc nhóm này. |

Nghi ngờ một đường dẫn có nhạy cảm không thì coi là có: nâng lên cỡ Lớn tốn một lượt review, hạ nhầm xuống cỡ Nhỏ có thể để lọt lỗi tới review cuối.

## Đối chiếu diff sau commit

Cỡ tính từ `**Files:**` do plan khai, mà plan có thể sót, nên task cỡ Nhỏ được kiểm lại bằng diff thật. Tóm tắt luật ở mục cỡ task của [task-loop.md](task-loop.md); phần này nêu cách làm.

1. Chạy `git diff --name-only <BASE>..HEAD`, với BASE là hash ghi ở dòng `Task <n>: start` của ledger.
2. So từng file với danh sách `**Files:**` (kể cả dòng `Test:`). Có file ngoài danh sách, hoặc file nằm ở đường dẫn nhạy cảm: nâng lên Lớn và giao review thường. Không có thì task giữ cỡ Nhỏ.
3. Task Nhỏ theo diff (nhóm `BE`/`FE-INT`; không áp cho khoá `chỉ cuối`): chạy thêm `git diff --numstat <BASE>..HEAD`, cùng BASE lấy từ dòng `Task <n>: start` của ledger. Mỗi dòng in `<thêm>`, `<xoá>`, đường dẫn. Cộng thêm và xoá của các file production, tức file không thuộc dòng `Test:` của `**Files:**`.
   - Tổng không quá 80: giữ cỡ Nhỏ.
   - Tổng vượt 80: nâng lên Lớn và giao task review thường ngay.
   - File nhị phân: numstat in `-` thay cho số dòng, không đếm được nên coi là vượt, nâng lên Lớn.
   - File ngoài `**Files:**` hoặc đường dẫn nhạy cảm (bước 2): nâng lên Lớn và giao task review thường ngay, dù tổng còn dưới 80.
4. Task giữ cỡ Nhỏ thì ghi dòng `Task <n>: complete (commits <a>..<b>, review cuối — cỡ nhỏ)`. Dòng này không bắt đầu bằng `Task <n>: review`, vì `ledger.mjs` chỉ nhận dạng dòng review có vòng và verdict.

Hai ví dụ cho task `BE` xếp Nhỏ theo diff:

- `git diff --numstat` cho file production cộng 45 dòng thêm và 35 dòng xoá: 45 + 35 = 80, không vượt ngưỡng, giữ cỡ Nhỏ, ghi `review cuối — cỡ nhỏ`.
- Cộng 46 dòng thêm và 35 dòng xoá: 46 + 35 = 81, vượt 80, nâng lên Lớn, giao task review thường ngay và không ghi dòng `review cuối — cỡ nhỏ` cho task này.

Ngưỡng 80 là [Unverified], lấy từ một run thật ở project khác.

## Đo cụm gom

Cụm gom ở mục "Gom task nhỏ" của [task-loop.md](task-loop.md) dùng cùng phép đo: sau commit của mỗi task, cộng dòng thêm và xoá của file production bằng `git diff --numstat <BASE>..HEAD` với BASE của task đó, rồi cộng vào tổng của cụm. Ví dụ 60 + 50 + 45 = 155 vượt 150: đóng cụm ở task thứ ba (task đã commit), review ngay đơn vị đã có, task kế mở cụm mới. Ngưỡng 150 là [Unverified], lấy từ một run thật ở project khác.

Phạm vi: các chế độ còn review từng task, tức tuần tự không part và part chạy Phiên riêng (`partRunner: session`), Tuần tự trong session gốc hoặc Subagent + review từng task, song song (`partRunner: subagent`). Cỡ Nhỏ, sàn review và gom task nhỏ áp cho part `subagent` có review như vòng task thường. Chỉ chế độ inline và part của chế độ điều phối part (`orchestrator.md`), trừ part frontend (root lái, review từng task), giữ nguyên: chúng bỏ review từng task ở mọi cỡ và ghi dòng `complete` riêng của `inline.md`.

## Đường một lượt

Feature cỡ "thay đổi nhỏ" (không có `plan.md`) hoặc plan có `đúng một task` thì bỏ task review, re-review và sweep riêng, chỉ chạy một lượt review độc lập sau commit cuối. Điều kiện, đọc sau commit bằng `git diff --numstat <BASE>..HEAD`:

- `<BASE>` là hash ở dòng `Task 1: start` của ledger (thay đổi nhỏ fullstack hai task đo chung từ BASE đó).
- Không có task Kind `E2E`.
- Tổng thêm cộng xoá của file production không quá 80 ([Unverified], tái dùng ngưỡng 80 của Nhỏ theo diff); file production là file không thuộc dòng `Test:` của task, hoặc khi không có plan là file không phải test/fixture và không nằm trong `docs/`.
- Không file ngoài `**Files:**` của task (không có plan: ngoài `requirement.md`).
- Không đường dẫn nhạy cảm theo điều kiện (4) của cỡ Nhỏ (hàng "Không đường dẫn nhạy cảm" ở trên).
- Không file nhị phân (numstat in `-`, coi là vượt).

Điều kiện áp cả task TDD `có`: lượt gộp đọc đúng dải `<BASE>..HEAD` mà task review sẽ đọc, nên vẫn có một lượt review độc lập.

- `calc: 50 + 30 = 80`: không vượt, giữ đường một lượt.
- `calc: 50 + 31 = 81`: vượt, về đường đầy đủ.

Vượt điều kiện thì quay về `đường đầy đủ` (task review, review cuối, sweep riêng) và `không làm lại` phần đã xong: commit và test của task giữ nguyên, chỉ giao thêm các lượt review còn thiếu.
