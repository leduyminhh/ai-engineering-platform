# Vòng task — review, vòng sửa và breaker

Phần của giao thức vòng task về xếp finding, sửa, re-review và dừng hỏi người dùng.
Bảng bước → file ở đầu [task-loop.md](task-loop.md); lệnh chạy từ gốc project như ở đó.

## Mục lục

- Nhận review
- Vòng sửa
- Breaker và `Ruling:`

## Nhận review

Áp cho review từng task, mỗi re-review và review cuối, ngay sau khi nhận finding và trước khi giao sửa. Session chính xếp mỗi finding vào đúng một nhóm theo AC; nhãn `trong AC`/`ngoài AC` của reviewer chỉ là đầu vào, session chính xác nhận lại:

- **trong phạm vi** (vi phạm AC hay tiêu chí đã duyệt, lỗi đúng/sai với đầu vào hợp lệ của chính tính năng, test sai, lỗ hổng bảo mật) → sửa theo mục "Vòng sửa"; ranh giới tin cậy theo mục "Ranh giới tin cậy" của `core:principles`. Finding bảo mật không hoãn bằng `Ruling:`, đi theo loại dừng 2; trần `minor` của ranh giới tin cậy chỉ áp cho finding kiểm đầu vào.
- **ngoài AC, không đổi hành vi** → `minor (deferred)` hoặc `Ruling:` giữ mức gốc, không sửa (blocker/major hoãn bằng `Ruling:` kèm mức gốc, xem mục Breaker).
- **ngoài AC, đổi hành vi hoặc API** (ném lỗi mới, mã lý do mới, tham số mới) → thẻ G3 kèm hệ quả, không sửa; "làm" thành follow-up sau khi nhánh xong (`finish.md` của skill `branch-finish`). Ghi một dòng ledger `Ruling: ngoài AC, đổi hành vi — <mức gốc> <finding> — task <n> — <hệ quả>` để G3 (`finish.md`, bước 5) vẫn thấy sau compact.

Nhãn phạm vi của reviewer được đổi tự do theo chiều `ngoài AC` → trong phạm vi; đây là đổi nhãn phạm vi, không đổi severity. Hạ nhãn (trong phạm vi → ngoài AC) phải có `Ruling:` nêu AC cụ thể không liên quan hoặc lý do đầu vào không hợp lệ; không đủ thì giữ trong phạm vi. Đầu vào hợp lệ là đầu vào đúng kiểu và đúng miền mà design mô tả.

Ba nhóm trên áp như nhau cho mọi mức severity, kể cả `minor` và rủi ro do implementer hay session chính tự phát hiện:
không có ngoại lệ "nhỏ nên gộp luôn". `Ruling:` không mở rộng `**Files:**` để làm thay đổi hành vi ngoài AC; nó chỉ mở
rộng `**Files:**` cho file thuộc một trong hai loại: file phải đổi để đạt AC đã duyệt (vd adapter nuốt lỗi làm AC "ném lại
lỗi" vô hiệu), hoặc caller/test mà thay đổi của task làm hỏng biên dịch hay làm đỏ test vốn không đổi hành vi (loại mục 6
"Files đủ" của `self-review.md` lẽ ra đã liệt kê). File thuộc phía khác (backend/frontend) hoặc repo khác thì không mở rộng: thành task mới theo mục "Việc phát sinh ngoài plan" của `task-loop.md`, cũng như file ngoài hai loại đó nhưng phải sửa để phía gọi giữ hành vi. File còn lại ngoài hai loại đó đi thẻ G3.

`Ruling:` không được thêm hành vi không có trong AC. `review clean` = không còn blocker/major mở **trong phạm vi**: finding blocker/major ngoài AC đã hoãn bằng `Ruling:` không chặn `Task <n>: complete`, và mọi `Ruling:` đó được liệt kê ở G3.

## Vòng sửa

Mỗi task có tối đa 3 vòng sửa; bộ đếm đặt lại về 0 ở task kế tiếp và không phải cạnh của `graph.json`. Mỗi vòng gồm một
lần sửa + một lần re-review có phạm vi.

- **Vòng 1–2**: tiếp tục implementer cũ bằng `SendMessage` (finding thuộc test → test-writer đã làm test đó), kèm danh sách
  finding và đường dẫn brief. Implementer xác minh finding trước khi sửa; không đồng ý thì ghi bằng chứng vào báo cáo
  sửa, session chính phán và ghi `Ruling:`; không được âm thầm bỏ finding.
- **Vòng 3**: gọi agent mới (cùng loại agent domain, hoặc `*-fixer` vì khoá theo danh sách file) với `model: opus`, đưa
  brief + báo cáo trước + finding còn mở.
- **Task `TOOLING`**: session chính tự sửa ở mọi vòng, thay cho `SendMessage` và agent mới ở hai gạch trên; re-review vẫn do reviewer `general-purpose` làm.
- **Re-review**: `FIX_BASE` = `git rev-parse HEAD` trước khi sửa; gom `node <thư mục skill plan-execution>/scripts/review-package.mjs <FIX_BASE> <head> --plan <plan.md>`
  và gọi reviewer bằng `prompts/re-review.md`. Re-review chỉ xét diff của vòng sửa, trả `ADDRESSED` hoặc `NOT ADDRESSED` cho từng
  finding cộng breakage mới trong diff đó. Quan sát ngoài diff ghi vào ledger, không kéo dài vòng. Re-review luôn do agent
  reviewer làm, kể cả khi vòng sửa chỉ vài dòng; session chính không tự đọc diff thay reviewer và không dùng `Ruling:` để bỏ
  re-review. Kết quả ghi `Task <n>: review <vòng kế> …` như bước 8.
- Mỗi vòng sửa chỉ chạy test hẹp phủ phần vừa sửa. Bugfix có regression test thì kiểm đỏ→xanh: hoàn tác bản sửa phải
  làm test đỏ, khôi phục thì xanh.
- Một task không bao giờ có vòng thứ tư: sau vòng 3, không còn vòng nào nữa; finding còn mở chuyển sang breaker.

Phương án dự phòng (chỉ khi lời gọi lỗi): `SendMessage` không chạy được → gọi agent mới nhận brief + báo cáo + finding;
agent plugin không nhận `model` → dùng `general-purpose` với `model: opus`, nạp skill `backend-code-review`/
`frontend-code-review`, giữ chỉ-đọc bằng prompt. Không thêm agent mới.

## Breaker và `Ruling:`

Hết vòng 3 mà còn finding mở, session chính phán từng finding: hoãn, chấp nhận có điều kiện, hoặc dừng. Mỗi quyết
định ghi một dòng:

```
Ruling: <quyết định> — <lý do> — <chi phí nếu sai>
```

Finding `blocker`/`major` mà hoãn hoặc chấp nhận phải ghi trong `Ruling:` kèm mức gốc (vd `major: …`) để review cuối nhìn
thấy; nhãn `minor (deferred)` chỉ dành cho finding `minor`/`nit`. Phán xong hết finding thì ghi dòng
`Task <n>: complete (commits <a>..<b>, <k> ruled)` (bước 9) và chạy tiếp task sau.

**Dừng hỏi người dùng, không ghi `Ruling:` rồi chạy tiếp** (hỏi theo `ask-user.md`: các hướng xử lý là lựa chọn bấm được, hướng khuyến nghị đứng đầu kèm hệ quả), khi finding hoặc tình huống thuộc một trong:

1. việc không đảo ngược được hoặc phá huỷ (xoá dữ liệu, ghi đè lịch sử, thao tác không hoàn tác được);
2. bảo mật;
3. tác động ngoài repo (merge, push, publish, gọi dịch vụ ngoài); ngoại lệ: `merge --no-ff` nhánh part vào `feature/<slug>` mà người dùng đã đồng ý ở bước 3 của "Chế độ part" (câu trả lời Subagent hoặc Phiên riêng của câu hỏi nhóm Song song) là merge local, không dừng;
4. finding chạm schema DB;
5. plan hỏng đến mức mọi hướng đều là đoán;
6. phải đổi nghĩa hoặc câu chữ một AC người dùng đã duyệt, kể cả khi reviewer trả câu hỏi trong `questions[]`; hoặc kết
   quả chạy thật (test, số đo) bác một giả định mà hướng đã duyệt ở G1 dựa vào. Hỏi ngay ở task đó (giữ hướng kèm rủi ro /
   đổi hướng / dừng), không để tới G3 và không chạy tiếp task sau trên giả định đã bị bác. Giả định `wrong` trong `assumption_review[]` mà hướng G1 dựa vào cũng thuộc loại này.

Các trường hợp còn lại (mơ hồ nhỏ, xung đột giữa hai task, finding không load-bearing) session chính tự quyết, ghi
`Ruling:` và chạy tiếp. Mọi dòng `Ruling:` phải đi vào `rulings` của `workflow_result` lúc kết thúc.

Số đo hay thử nghiệm mà một `Ruling:` hoặc quyết định dựa vào phải tái lập được từ nhánh: một test hoặc script nằm trong
repo, và dòng `Ruling:` ghi lệnh chạy lại. Ledger nằm trong `.aip/` (git bỏ qua) nên chỉ trỏ tới lệnh đó; số đo chỉ có
trong ledger hay trong báo cáo agent không phải bằng chứng cho người duyệt G3. Cú pháp: thêm phần thứ tư
`Ruling: <quyết định> — <lý do> — <chi phí nếu sai> — chạy lại: `<lệnh>``, bắt buộc khi lý do dựa vào số đo, kết quả test
hay thử nghiệm; `ledger.mjs <plan.md> --rulings` gắn cờ `số đo không có lệnh chạy lại` cho dòng thiếu phần này.
Dòng `Ruling:` có `chạy lại:` phải truyền cho `ledger.mjs` trong nháy đơn (bash và PowerShell giữ nguyên backtick trong nháy đơn; nháy kép làm shell chạy hoặc nuốt lệnh); lệnh chạy lại không chứa nháy đơn.

**Báo cáo.** Ngoài 6 loại dừng trên, chỉ có ba cổng cố định G1 (design), G2 (plan), G3 (diff cả nhánh; thiếu khoá
`mergeLocal` thì push + PR là lựa chọn 2 của chính câu hỏi G3), câu hỏi push riêng một lần sau merge local (chỉ khi
`mergeLocal: true`, `finish.md`), câu Kiểm thử cho phía chưa có giá trị (trước Task 1 hoặc khi có task phát sinh) và thẻ Cách thực thi trước Task 1 (`SKILL.md`) cùng câu hỏi cách chạy part trước mỗi nhóm Song song (bước 3 của
"Chế độ part"; khoá chỉ là gợi ý, không bỏ câu hỏi), kèm một lời báo (không phải thẻ) khi app từ chối tự mở phiên part. Giữa G2 và G3 session chính không hỏi người dùng ngoài các điểm trên; nó báo tiến độ theo mục "Báo tiến
độ" (không chờ trả lời). Note "đang chờ" của phiên con hay subagent không sinh dòng nào (nhận note thì đọc ledger, chạy
tiếp); câu hỏi chỉ ở cổng, câu hỏi push, thẻ Cách thực thi, câu hỏi của rà plan (`plan-check.md`), câu hỏi cách chạy part, lời báo khi app từ chối mở phiên part, loại dừng, lỗi chặn hoặc thẻ vướng của mục "Part vướng".

**Lỗi chặn** là: việc đã hết số lần thử theo "Khi fail" của bước hoặc vòng sửa mà vẫn cần người dùng (vd "tối đa 2 lần rồi
hỏi người dùng"); agent trả `blocked` mà session chính không tự trả lời được từ spec/plan/design; subagent part trả
`blocked`/`failed` hoặc kết thúc mà ledger part không có `Part: complete` và mục "Part vướng" xếp vào hàng "người dùng" hoặc đã hết giới hạn của hàng "session gốc, không hỏi" (vd đã khởi động lại một lần; "Chế độ part" bước 7); mọi lỗi chặn của mục "Merge local theo khoá"
trong `finish.md` khi merge local nhánh feature vào nhánh gốc (theo khoá `mergeLocal` hoặc lựa chọn 1 tay); conflict ngoài write set của part (mục "Part vướng"). Lỗi chặn được báo ngay, kèm `questions[]` khi có.
