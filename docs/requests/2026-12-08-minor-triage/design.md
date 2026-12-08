# Thiết kế: phân loại minor lúc kết thúc nhánh
- Ngày: 2026-12-08
- Trạng thái: in-progress — nhánh feature/minor-triage
- Requirement: [requirement.md](requirement.md)
## Vấn đề và lý do
Sau merge, request vẫn để lại nhiều minor không ai quyết. Phiên dọn backlog 2026-12-08 đo 78 minor chưa xử lý trên 6 request đã merged:

| Kết quả | Số minor | Ví dụ và nguồn |
|---|---|---|
| Bỏ: chỉ bổ sung độ phủ hoặc nit | 34 | từ mục "Minor đã phân loại (2026-12-08)" của 6 design: "thiếu ca test `rename` ném EPERM", "cột Ngày chưa dùng `nw`" |
| Lỗi nhỏ thật, gộp thành 6 follow-up | 25 | cùng mục đó: "regex hash của `done` lấy nhầm số 7 chữ số", "`git log` chưa có timeout" |
| Sửa ngay được (đã sửa trước khi có bước phân loại) | 19 | dòng `(đã sửa <hash>)` của mục "Minor còn mở" (18 dòng `ffe64dbb`, 1 dòng `d110df1e`), không nằm ở mục "Minor đã phân loại": "`CLAUDE.md` mô tả W25 rộng hơn mã", "README còn nói W1–W24" |

Cách đếm lại 34, 25, 19 nằm ở `references/minor-triage.md`, mục "Số liệu gốc"; 78 là tổng và là số của phiên dọn backlog, không phải kết quả của bước phân loại mới.

[Inference] Ba nguyên nhân, đều đọc từ mã và docs hiện tại:
1. **Không có bước phân loại.** `finish.md` bước 1 buộc chép mọi `minor (deferred)` vào `## Minor còn mở`, bước 7 chỉ "hỏi mục nào thành follow-up". Không có tiêu chí, và design của 6 request đó không ghi lần hỏi nào. Chép xong thì minor nằm đó.
2. **Trang review đếm sai.** `cli/lib/review.mjs:145` loại dòng bằng `/đã sửa/` viết thường. Dòng "Đã sửa …" viết hoa bị đếm là còn mở. Ngược lại, dòng có cụm "đã sửa" trong mô tả bị loại nhầm: ví dụ thật là dòng "`finish.md` bước 1 chưa nói rõ chép minor có bắt buộc không và nguồn hash của "đã sửa"" ở design closure-hygiene, đang bị coi là xong dù chưa sửa.
3. **Quy ước làm minor không bao giờ được xử lý.** `AGENTS.md` mục Testing coi "độ phủ rộng hơn" là Minor và vòng fix chỉ thêm test cho Critical/Important. Minor đúng nghĩa được phép tồn tại, nhưng không có chỗ nào bảo "bỏ có lý do" là kết quả hợp lệ, nên chúng chỉ chất đống.
## Quyết định đã chốt
Người dùng duyệt toàn bộ năm quyết định bên dưới ở G1 (2026-12-08): thêm W29, trần 10 mục sửa ngay, `MINOR_SINCE` 2026-12-08.
## Quyết định đề xuất
1. **(a) Bước phân loại ở `finish.md` bước 1.** Sau khi chép minor bằng `ledger.mjs --minors`, mỗi minor nhận đúng một kết quả và được ghi vào `## Minor đã phân loại (<yyyy-mm-dd>)`, mỗi dòng `<mô tả> — task <n> — <kết quả>`, kết quả là `sửa ngay (đã sửa <hash>)`, `gộp follow-up F<n> (<tên nhóm>)` hoặc `bỏ: <lý do>` (định dạng 6 design đã dùng). `## Minor còn mở` chỉ còn là chỗ cho minor chưa phân loại: finish không ghi vào đó nữa, và bỏ mục khi rỗng. Các mục `sửa ngay` gom vào một commit `fix(...)` do agent domain làm trước full suite (bước 4), tối đa 10 mục; mục thứ 11 trở đi thành follow-up. Phương án loại: giữ cả hai mục và chỉ thêm hậu tố vào `Minor còn mở` (agent phải sửa hai nơi, dễ lệch).
2. **(b) Một hàm nhận minor đã xong.** `check-request.mjs` export `openMinors(text)`; `review.mjs` đã import module này nên dùng lại, không còn bộ lọc riêng. Một mục (dòng `- ` cộng các dòng gập tiếp theo) là đã xong khi kết thúc bằng `đã sửa <hash 7–40 hex>)`, tuỳ dấu chấm hoặc khoảng trắng cuối, không phân biệt hoa thường; mọi mục khác là chưa xong. Chữ "đã sửa" ở giữa mô tả không có hash không còn đủ. Hậu quả: hai dòng cũ (closure-hygiene, quality-bar-setup) bị tính là mở và được sửa dữ liệu ở task riêng.
3. **(c) Thêm W29, cùng hàm `openMinors`.** Một dòng `[W29]` cho mỗi mục chưa xong khi Trạng thái `merged` và request dated từ `2026-12-08` (hằng `MINOR_SINCE`, như W28). Lý do thêm thay vì chỉ dựa vào trang review: `finish.md` bước 3 chạy lại `check-request.mjs` sau khi đặt `merged <hash>`, nên đường merge local được nhắc ngay lúc đóng, không chờ người dùng mở trang. Đường "giữ nguyên" và "push + PR" có Trạng thái `in-progress` nên W29 không bắn; trang review vẫn đếm. Chi phí: khoảng 15 dòng ở `check-request.mjs` và một nhãn trong docs. Phương án loại: không thêm W29 (chỉ trang review) vì trang chỉ có tác dụng khi người dùng chủ động mở.
4. **(d) Ngưỡng phân loại**, ở reference mới `core/skills/plan-execution/references/minor-triage.md` (finish.md đã 158 dòng, không chép vào đó). Quy tắc thứ tự, mục khớp đầu tiên thắng:
   - **Bỏ** (34/78) khi một trong: chỉ đòi thêm ca test hoặc độ phủ mà không nêu đầu vào cụ thể làm mã sai (đúng `AGENTS.md` mục Testing); nit không đổi hành vi (tên, thứ tự hiển thị, comment, định dạng); hành vi chủ ý hoặc hướng an toàn đã ghi trong design; dữ liệu runtime nằm trong file git-ignore. Bắt buộc có lý do sau `bỏ:`. Không bỏ minor đã nêu đầu vào làm mã sai, dù nhỏ.
   - **Sửa ngay** (19/78) khi đủ: lỗi nhỏ thật (docs hay mô tả lệch mã, nhãn lệch, comment sai sự thật, test ghim sai); sửa được trong vài dòng; không đổi hành vi hay API; nằm trong file nhánh đã đổi hoặc một file docs được trỏ trực tiếp; không cần quyết định thiết kế.
   - **Gộp follow-up** (25/78 thành 6 nhóm) cho phần còn lại: lỗi thật cần đổi hành vi mã, cần test cho đầu vào cụ thể, chạm file ngoài nhánh, hoặc cần người dùng quyết. Gộp theo vùng file hoặc chủ đề thành nhóm `F<n>` kèm tên; mỗi nhóm đủ để làm một request nhỏ.
   - Không chắc giữa hai kết quả thì chọn kết quả nhẹ hơn là `gộp follow-up`, vì nó không mất thông tin; ghi chú trong dòng.
5. **Thẻ G3 (bước 7).** Thay câu "hỏi mục nào thành follow-up" bằng bảng kết quả phân loại: số từng loại, tên các nhóm `F<n>`, danh sách mục bỏ kèm lý do, hash commit sửa ngay. Người dùng đồng ý cả bảng hoặc đổi loại một mục; không thêm câu hỏi riêng cho từng minor (hỏi gom một lần). Mục người dùng chọn "làm" ghi thành follow-up như bước 5 hiện tại.
### Quyết định lúc thực thi
Chép từ các dòng `Ruling:` của ledger (`ledger.mjs <plan.md> --rulings`); ledger git-ignore nên không chép thì mất.
6. **Cách chạy:** subagent, review từng task (người dùng chọn ở thẻ Cách thực thi).
7. **Ví dụ "sửa ngay" của `minor-triage.md`** lấy từ dòng `(đã sửa ffe64dbb)` của `## Minor còn mở`, không từ `## Minor đã phân loại` (6 design cũ không có dòng `sửa ngay` nào, `grep ' — sửa ngay'` ra 0); reference ghi rõ nguồn này.
8. **Task 4 bỏ re-review lần hai:** diff một dòng (`includes` thành regex neo heading, `9ea4e940`) và pin 62 xanh. **Task 6 bỏ review riêng:** chỉ đổi số version và lock do `versions.mjs` ghi; review cuối đọc lại.
9. **Nhánh conflict với `master` (finding major ngoài AC của review cuối):** `master` đã đi tiếp (`51df12aa`, gồm `claude/review-backlog-aced0e` và `feature/ac-input-normalization`); `git merge-tree --write-tree --name-only master HEAD` báo conflict ở `core/.manifest.json`, `docs/specs/workflows/spec.md`, `plugins/_versions.lock.json`, và `frontend 1.18.12`, `backend 1.18.4` trùng số `master` đã dùng cho nội dung khác. Không sửa trong nhánh (gỡ conflict cần merge hoặc rebase, ngoài quyền); trình thẻ G3. Khi merge: gỡ conflict, bump `frontend` 1.18.13 và `backend` 1.18.5 (core 1.44.x vẫn lớn hơn 1.43.5), `npm run build`, `node cli/lib/versions.mjs --lock`, `npm test`.
## Tiêu chí chấp nhận
Xem [requirement.md](requirement.md).
## Thiết kế
- **`core/skills/plan-execution/references/minor-triage.md` (mới):** `## Mục lục`, `## Khi nào`, `## Ba kết quả` (bảng ngưỡng ở quyết định 4), `## Định dạng dòng`, `## Sửa ngay` (một commit, agent domain theo `kind`, tối đa 10, hash lấy từ `git log` sau commit), `## Số liệu gốc` (78/34/25/19 và ba ví dụ mỗi loại). Contract 81 đòi mục lục.
- **`finish.md`:** bước 1 thay đoạn "Chép minor" bằng quy trình chép → phân loại → sửa ngay → ghi `## Minor đã phân loại`; thêm một câu nói hash `đã sửa` lấy từ commit sửa. Bước 7 đổi khối "các mục `## Minor còn mở` (hỏi mục nào thành follow-up)" thành khối kết quả phân loại. Không thêm H2 nên mục lục `finish.md` không đổi.
- **`design.template.md`:** thêm `## Minor đã phân loại (<yyyy-mm-dd>)` ngay sau `## Minor còn mở`, sửa ghi chú của `## Minor còn mở` (chỉ minor chưa phân loại).
- **`check-request.mjs`:** `export function openMinors(text)` trả `[{ line, text }]` (dòng 1-based của dòng đầu mục), `export const MINOR_SINCE = '2026-12-08'`, W29 cạnh W28 (cùng khối `status === 'merged'`, cùng `day` từ `requestName`). W29 đọc `lines['design.md']`; lời gọi cũ không truyền `requestName` giữ nguyên đầu ra.
- **`review.mjs`:** trường `minors` lấy từ `openMinors(design)` (dòng 145); nơi dùng ở dòng 184 chỉ đếm nên giữ. Xoá `sectionOf`/`listItems` nếu không còn nơi nào dùng.
- **Docs đếm cảnh báo:** `docs-conventions.md`, `artifact-templates/SKILL.md`, `CLAUDE.md`, `README.md`, `README_VI.md` đổi `W1–W28` thành `W1–W29`.
- **Dữ liệu cũ:** hai dòng mở ở closure-hygiene và quality-bar-setup được ghi lại thành `(đã sửa <hash>)` đúng commit, hoặc chuyển sang `## Minor đã phân loại` khi chưa sửa.
- **Version:** bump `core/.manifest.json` (1.43.4 → 1.44.0) và mọi plugin chép `design.template.md` khi build (đã gặp ở closure-hygiene: `frontend`); `node cli/lib/versions.mjs --lock` báo plugin nào còn thiếu.
## Bảng part
Không chia part: một request, các task nối tiếp (cùng `finish.md`, `check-request.mjs` và `_versions.lock.json`).
## Ảnh hưởng spec
- artifact-templates: đổi R21, thêm R23
- workflows: đổi R19, thêm R34
- cli-wizard: đổi R11
## Ngoài phạm vi và anti-goal
- Không đổi `AGENTS.md` mục Testing hay baseline: quy ước "độ phủ rộng hơn là Minor" giữ nguyên, bước phân loại chỉ cho nó đường ra hợp lệ (`bỏ: bổ sung độ phủ`).
- Không tự động sửa, không tự động gộp follow-up: agent và người dùng quyết, script chỉ đếm và cảnh báo.
- Không làm lại phân loại của 6 request cũ (đã xong ở phiên dọn backlog), không viết request follow-up `F1–F6`.
- Không thêm cổng dừng mới: phân loại chạy liền giữa review cuối và G3, người dùng thấy kết quả ở thẻ G3.
## Ràng buộc
Xem [requirement.md](requirement.md).
## Kiểm thử
- `openMinors` và `buildReview`: unit, một ca tham số hoá (AC2.1, AC2.2) ở `test/review.test.mjs`; `openMinors` là hàm thuần nên kiểm trực tiếp, không qua git.
- W29: contract trong `test/contract/35-artifact-templates.contract.mjs`, một ca tham số hoá cho cả nhóm điều kiện (AC3.1).
- Nội dung `finish.md`, `minor-triage.md`, template, docs-conventions, dữ liệu cũ: pin test mới `test/content/62-minor-triage.pin.mjs` (số 62 còn trống, kiểm khi lập plan); không pin câu văn, chỉ từ khoá và lệnh.
- Không thêm eval: hành vi phân loại của agent là [Unverified] cho tới khi có một request thật chạy qua `finish.md` mới.
## Để builder quyết
- Tên hàm trả về và dạng `{ line, text }` của `openMinors`.
- Có cần `minor-triage.md` gọi `ledger.mjs --minors` trong ví dụ hay chỉ dẫn từ `finish.md`.
## Rủi ro và câu hỏi mở
- **[Inference] Ngưỡng đủ nhất quán?** Ngưỡng rút từ cách phân loại một lần của một phiên; chưa có phép đo agent khác áp ngưỡng ra cùng kết quả. Giảm thiểu: ba ví dụ mỗi loại và quy tắc "không chắc thì gộp follow-up". Kiểm lại ở request kế tiếp bằng cách so với `aip status --review`.
- **Sửa ngay cuối nhánh có thể gây lỗi mới.** Một commit sửa sau review cuối chỉ được full suite kiểm. Giảm thiểu: tối đa 10 mục, không đổi hành vi hay API; việc đổi hành vi đã nằm ở `gộp follow-up`.
- **Hai dòng cũ bị đếm là mở sau khi sửa bộ lọc** (AC4.1) nên đổi dữ liệu của hai request đã merged; chỉ thêm hậu tố hoặc chuyển mục, không đổi nội dung quyết định.
- **Merge với `claude/review-backlog-aced0e`.** Nhánh này cắt từ đó, cùng sửa `finish.md` và `review.mjs`, cùng bump core; chỉ merge sau nhánh đó, và `_versions.lock.json` có thể conflict.
- **Câu hỏi cho người duyệt:** (1) đồng ý thêm W29 hay chỉ sửa trang review (phương án loại ở quyết định 3)? (2) ngưỡng 10 mục sửa ngay có hợp lý (6 request đo được tối đa 19 mục cho cả 6, tức khoảng 3 mục mỗi request)? (3) `MINOR_SINCE` đặt 2026-12-08 như W28 có chấp nhận được?

## Minor đã phân loại (2026-12-08)
Phân loại bằng chính quy trình mới (`minor-triage.md`): 11 minor hoãn của task 1–5 cộng minor của review cuối và auditor. Hash sửa ngay là `a0636562` (một commit `fix(...)`, 9 mục, dưới trần 10).
- workflows R34 nói `finish.md` bước 1 và bước 7 trỏ tới `minor-triage.md`, chỉ bước 1 trỏ tới — task 5 — sửa ngay (đã sửa a0636562)
- artifact-templates R23 bỏ sót dấu chấm hoặc khoảng trắng được phép sau hậu tố đã sửa — task 5 — sửa ngay (đã sửa a0636562)
- artifact-templates R21 còn ghi `docs-conventions.md` nêu W25–W27 và `docs-conventions.md` dòng 3 ghi W25–W28 — task 5 — sửa ngay (đã sửa a0636562)
- Nguồn của artifact-templates R23 thiếu `test/review.test.mjs` — task 5 — sửa ngay (đã sửa a0636562)
- `minor-triage.md` mục Số liệu gốc chưa ghi cách cộng 25 và 34 và mốc đo của 19 (đếm lại sau request này ra 20) — task 2 — sửa ngay (đã sửa a0636562)
- `artifact-templates/SKILL.md` dòng 39 lặp chữ "cảnh báo" trong câu W1–W29 — task 3 — sửa ngay (đã sửa a0636562)
- Ca contract "minor chỉ ở Minor đã phân loại" chỉ lọc W29, pin 62 chưa kiểm `review.mjs` không còn chuỗi "đã sửa" (AC1.4 vế hai, AC2.2) — review cuối — sửa ngay (đã sửa a0636562)
- `finish.md` bước 1 chưa nói hậu tố đã sửa luôn đứng cuối dòng, sau `— task <n>` — review cuối — sửa ngay (đã sửa a0636562)
- Comment đầu pin 62 kể quy trình theo task và đã cũ — kiểm toán — sửa ngay (đã sửa a0636562)
- Ca W29 ở contract 35 chỉ gọi `checkRequest`, chưa có ca CLI đếm đúng hai dòng `[W29]` như chữ AC3.1 — task 1 — gộp follow-up F1 (tăng độ chắc test W29 và pin 62)
- Pin 62 khối AC4.1 chạy `spawnSync` cho mỗi request (chậm dần) và chưa kiểm `status` của tiến trình con — task 4 — gộp follow-up F1 (tăng độ chắc test W29 và pin 62)
- `review.test.mjs` ca AC2.2 chép lại sáu ca `openMinors` vốn có ở contract 35 — kiểm toán — gộp follow-up F1 (tăng độ chắc test W29 và pin 62)
- `openMinors` chỉ đọc mục `Minor còn mở` đầu tiên, bullet con, dòng gập sau hash, hậu tố sau hash và bullet `*` chưa xử lý đúng, thông điệp W29 luôn nối dấu ba chấm — task 1 — gộp follow-up F2 (mở rộng `openMinors` và thông điệp W29)
- Ca `openMinors` chưa có CRLF, khối code rào, mục ở cuối file và hai mục `Minor còn mở` — task 1 — bỏ: review cuối chạy tay cả bốn dạng cho kết quả đúng và hành vi dựa trên `linesOf` đã có test riêng
- Pin 62 ca AC1.1 thứ hai lặp vế `minor-triage.md` của ca đầu — task 2 — bỏ: nit, một assert rẻ, không làm test đỏ sai
- `minor-triage.md` chép ví dụ diễn đạt lại, không nguyên văn — task 2 — bỏ: nghĩa giữ nguyên và tài liệu nêu rõ đây là ví dụ minh hoạ
- `finish.md` không nêu mục nhận trước khi phân loại và hai nơi nói thời điểm commit hơi khác — review cuối — bỏ: nit, W29 bắt được khi request đã `merged`
- Pin 62 AC4.1 đọc dữ liệu repo thật nên request merged cũ còn minor mở làm `npm test` đỏ — kiểm toán — bỏ: đó là chủ ý của AC4.1
