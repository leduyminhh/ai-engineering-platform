# Thiết kế: Đo chất lượng sau lộ trình nâng cấp (P4)

- Ngày: 2026-12-30
- Trạng thái: approved — G1 duyệt 2026-12-30
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Lộ trình P0–P3 đổi nội dung của nhiều skill nhưng chưa chạy eval thật lượt nào, nên chưa biết hành vi agent tốt lên hay tụt so với mốc 2026-12-01/02. `compare` hiện không đo được một tập con, nên không thể thoát 0 với ngân sách 50 USD.

## Quyết định đã chốt

Người dùng chốt ở lộ trình: trần eval 50 USD; dùng lại mốc 2026-12-01/02, không chạy lại mốc; làm bằng `workflow-feature` với cổng G1, G2, G3.

Người dùng chốt ở G1 2026-12-30: viết 3 case cho `ops-ci-pipeline` và đo.

Kiểm thử: TDD

Quyết định của agent:

- `compare` nhận thêm `--cases <file>`, file JSON dạng `{"<plugin>": ["<case>", …]}`. Khoá theo plugin vì tên case trùng giữa plugin (`implement-trigger`, `init-trigger`).
- Danh sách 64 case ghi ở [`evals/eval-set.json`](../../../evals/eval-set.json), chép từ mục `## Tập đo` của P0c.
- Mỗi case chạy bằng một lệnh `eval-run.mjs --case <tên> --scaffold`, mỗi lệnh ghi một report riêng; `compare` gộp bằng nhiều `--from`. Vòng lặp và cộng dồn chi phí là script tạm ngoài repo.
- Chạy thử trên `core/aip-status-blocked-text` (0,27 USD theo mốc), đủ 3 lượt để report đó dùng luôn làm kết quả của case, không tốn hai lần.
- Skill mới sau mốc là `branch-finish` và `ops-ci-pipeline`. `branch-finish` đã có 3 case (`branch-finish-held-base`, `git-worktree-dirty-cleanup`, `git-worktree-windows-junction`); đo cả ba và chỉ báo tỉ lệ tuyệt đối.
- `ops-ci-pipeline`: viết 3 case trong `evals/ops/` rồi đo, bỏ id khỏi `evals/coverage-pending.json`.
- Số đo tĩnh "trước" lấy từ bản giải nén `git archive 9734c0a7` ở thư mục tạm, build tại đó.

## Thiết kế

### `compare --cases`

- `compareBaseline(baseline, reports, reruns, only)`: `only` là mảng tên case hoặc `undefined`.
- `only` có giá trị: chỉ duyệt các case đó; tên không có trong mốc hoặc case không `measured` thì ném lỗi (CLI thoát 3). Case ngoài danh sách có trong report bị bỏ qua.
- `Σb`, `Σr`, `failed`, `missing`, `rerun` tính trên tập đã giới hạn; luật cổng giữ nguyên.
- CLI đọc file, lấy mảng theo `--plugin`; lỗi đọc, thiếu khoá, mảng rỗng hoặc phần tử không phải chuỗi thoát 3.

Hướng bị loại:

| Hướng | Lý do loại |
|---|---|
| `--only <case>` lặp nhiều lần trên dòng lệnh | Lệnh dài 14–17 tên mỗi plugin, danh sách không lưu lại để kiểm |
| Đọc bảng markdown trong design của P0c | Script phụ thuộc định dạng một tài liệu request |
| Chỉ so các case có trong report | Case chạy hỏng sẽ vắng im lặng, trái yêu cầu vẫn phải báo thiếu |

### Đo và chi phí

Thứ tự chạy: chạy thử → người dùng đồng ý → 64 case theo plugin → `compare` → chạy lại case được nêu → skill mới. Nếu phần còn lại của ngân sách không đủ cho cả hai thì chạy lại trước, vì AC5.1 của lộ trình phụ thuộc vào đó.

| Khoản | Ước tính USD |
|---|---|
| 64 case (gồm case chạy thử) | 39,87 |
| 3 case `branch-finish` | khoảng 1,2 |
| 3 case `ops-ci-pipeline` | khoảng 2,0 |
| Còn cho chạy lại | khoảng 6,9 |

`calc: 50 - 39.87 - 1.2 - 2.0 = 6.93`

[Inference] Ước tính dùng `costUsd` của mốc; skill sau lộ trình dài hơn nên chi phí thật có thể cao hơn. Quyết định của agent:

- Chạy theo thứ tự backend, engineering, frontend, workflows, core, ops, data (plugin đổi nhiều trước).
- Sau mỗi plugin, dự chi phần còn lại bằng tỉ lệ chi phí thật trên mốc. Dự chi vượt 50 USD thì dừng và hỏi người dùng trước khi chạy tiếp.
- Trước mỗi lệnh, script dừng nếu chi phí cộng dồn cộng trần của lệnh vượt 50 USD.

### Chạy lại và xác nhận model

- Lượt mà mọi trial hỏng vì hạ tầng (giới hạn sử dụng, mất mạng) chưa đo được gì: chạy lại rồi thay bằng `--from`, và ghi trong báo cáo.
- Mọi lượt có kết quả của agent, kể cả hết `max_turns`, chỉ được thay bằng `--rerun` theo luật cổng.
- Model trong report chỉ lặp lại giá trị `--model`. Bằng chứng model thật là trường `model` của message agent trong trace; lệch `claude-sonnet-5-5` thì dừng.

`compare` thoát 1 ở một plugin: ghi finding vào báo cáo, đề xuất request `workflow-bugfix`, không sửa skill trong request này.

### Báo cáo

`report.md` trong thư mục request: bảng pass trước/sau theo plugin và theo case giảm; `skill-used` của `fix-confirmed-finding-scope` (backend) và `fix-trigger` (frontend); tỉ lệ tuyệt đối của skill mới; routing, floor, cỡ skill; chi phí; phần chưa đo; trạng thái từng AC của lộ trình.

## Tiêu chí chấp nhận

Xem [requirement.md](requirement.md).

## Ảnh hưởng spec

- skill-quality: đổi R9

## Ngoài phạm vi và anti-goal

- Không sửa nội dung skill, mốc eval, fixture routing có sẵn hay design lộ trình.
- Không đo skill data draft (P3d park).
- Không nới luật cổng `r ≥ b − 1` để kết quả đạt.

## Ràng buộc

- Theo mục Ràng buộc của requirement.
- `scripts/` không thuộc nội dung chiếu nên không bump version.

## Kiểm thử

| AC | Cách kiểm |
|---|---|
| AC1.1–AC1.5 | Unit test trong `test/eval-baseline.test.mjs` cho hàm cổng và cho CLI (mã thoát) |
| AC2.1 | Output ba script đo ở hai cây |
| AC3.1–AC3.3 | Report JSON trong `evals/<id>/results/` và output `compare` |
| AC4.1, AC4.2 | Đối chiếu `report.md` với danh sách mục |

## Rủi ro và câu hỏi mở

- [Unverified] Eval chạy được trên máy này với đăng nhập hiện tại; lần chạy thử sẽ xác nhận. Không chạy được thì báo cáo theo AC5.4.
- Claude Code đang là 2.1.358, mốc đo bằng 2.1.333: `compare` in cảnh báo và Δ có thể gồm khác biệt do phiên bản.
- [Unverified] 64 case có thể chạm giới hạn sử dụng theo giờ của tài khoản; một request trước ghi 13 case hỏng vì giới hạn 5 giờ. Lượt hỏng phải chạy lại và tốn thêm tiền.
- Δ gồm cả thay đổi từ 2026-12-02 tới khi lộ trình bắt đầu, nên không quy hết cho lộ trình.
- Với 3 lượt mỗi case, một lượt lệch đã đổi kết luận của case đó.
