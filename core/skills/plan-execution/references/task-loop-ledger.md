# Vòng task — báo tiến độ và ledger

Phần của giao thức vòng task về dòng tiến độ và các dạng dòng ledger.
Bảng bước → file ở đầu [task-loop.md](task-loop.md); lệnh chạy từ gốc project như ở đó.

## Mục lục

- Báo tiến độ
- Ledger

## Báo tiến độ

Người dùng theo dõi qua danh sách task của công cụ và một dòng tiến độ, không phải đọc ledger.

- **Trước Task 1** (ngay sau G2): đăng lên danh sách task của công cụ (Claude Code: `update_plan` của app hoặc `TodoWrite`;
  công cụ khác: danh sách tương đương, không có thì bỏ) mọi task của plan theo đúng thứ tự, kèm `**Ước lượng:**` của task,
  rồi hai mục cuối "review cuối toàn nhánh" và "G3 duyệt diff". Task 1 ở trạng thái đang làm.
- **Sau mỗi dòng `Task <n>: complete`** trong ledger: chuyển task đó sang xong, task kế sang đang làm, và gửi đúng một dòng tiến độ:
  `Tiến độ: Task <n>/<N> xong — <tiêu đề> · đã chạy <phút>' (task này <phút>') · còn lại <k> task ≈<phút>' · minor hoãn <m> · Ruling <r>`.
  `đã chạy` tính từ thời điểm dòng `Task 1: start` (trường `ts` của dòng đó trong `events.jsonl` cạnh ledger); `còn lại` cộng
  `**Ước lượng:**` của các task chưa xong (task thiếu dòng này thì bỏ phần `≈`, chỉ đếm số task); `minor hoãn` và `Ruling`
  là số dòng `minor (deferred)` và `Ruling:` trong ledger. Request chia part: `<N>` và `đã chạy` tính cho cả request (tổng
  task mọi part, từ `Task 1: start` sớm nhất trong các ledger). Task vượt ước lượng hơn 50% thì thêm
  `vượt ước lượng: <lý do một vế>` vào dòng.
- Cùng một dòng như vậy khi merge xong một part (`Part <nn>: merged`; lúc mới nhận `Part: complete` thì vẫn không báo,
  như bước 7 của "Chế độ part"), khi bắt đầu review cuối và khi chuyển sang G3.
- Dòng tiến độ không phải câu hỏi, không chờ trả lời và không thay cổng nào; lượt vẫn chạy tiếp ngay sau đó. Không gửi dòng
  cho các bước giữa task (giao agent, chờ reviewer, vòng sửa); vòng sửa và blocked chỉ hiện qua thời gian `task này` và
  số `Ruling`.
- Người dùng hỏi tiến độ giữa chừng: trả bằng cùng định dạng (task đang làm, đã chạy, còn lại), không kể lại từng bước.

## Ledger

`<gốc repo chính>/.aip/runs/<request>/<part>/progress.md`, mỗi dòng thêm bằng `scripts/ledger.mjs <plan.md> "<dòng>"` (cỡ
"thay đổi nhỏ" không có `plan.md`: đối số đầu là thư mục request). Mỗi lệnh đúng một dòng; nhiều dòng thì gọi nhiều lệnh, thừa đối số
là exit 2, không ghi. Bảng dưới là đủ mọi dạng dòng, theo thứ tự xuất hiện; không cần đọc mã nguồn `ledger.mjs`:

```
# Ledger — plan: <đường dẫn plan.md hoặc thư mục request>
Task <n>: start (base <hash>)
Task <n>: review <vòng> <compliant|issues|cannot_verify> <blocker>/<major>/<minor>
Ruling: <quyết định> — <lý do> — <chi phí nếu sai>
minor (deferred): <finding minor/nit> — task <n>
Sự cố: <mô tả ngắn> — <artifact> — <bước>
Task <n>: complete (commits <a>..<b>, review clean|<k> ruled[, red: <lệnh> exit <n khác 0>][, tests: <lệnh> exit 0])
Task <n>: complete (commits <a>..<b>, review cuối — cỡ nhỏ)
Blocked: <lý do>
Unblocked: <cách giải>
Plan: complete
```

`Ruling:` mà người dùng đã quyết thì ghi thêm `người dùng chốt` trong dòng; review cuối không hỏi lại dòng đó.

`red:`/`tests:` bắt buộc theo bước 9 (task TDD do session chính làm, chế độ inline). `ledger.mjs` kiểm định dạng, exit 2 khi sai
và không ghi; mỗi dòng ghi thêm bản ghi vào `events.jsonl` cạnh `progress.md`.

Khi agent tự nhận sai (báo cáo, re-review hay chính session chính nhận đã làm sai một bước), ghi một dòng
`Sự cố: <mô tả ngắn> — <artifact> — <bước>` bằng `ledger.mjs <plan.md> "Sự cố: …"`: `<artifact>` là file skill, prompt hay
reference lẽ ra phải dẫn làm đúng, `<bước>` là task hoặc bước. Không chép nội dung bí mật hay đoạn hội thoại vào dòng này.
Bước tự rà soát đọc lại bằng `ledger.mjs <plan.md> --incidents` (chỉ đọc, gắn cờ `thiếu phần` khi chưa đủ ba phần); `measure` không đếm dòng này.

Ledger part (`<nn>-<part-slug>/`) có thêm `Part: complete <hash>` (cả khi part chạy tuần tự); ledger `root/` có thêm `Part <nn>: merged <hash>`.

Sau compact hoặc resume, tin ledger + `git log` hơn trí nhớ: làm tiếp từ task chưa `complete`. Dòng `Plan: complete`
chỉ ghi ở ledger `root/`, cuối bước kết thúc nhánh; hook `session-start` ngừng nạp ledger khi thấy dòng này.
