# Thiết kế: rút gọn `CLAUDE.md` của repo (P3) và xử lý đề xuất P4

- Ngày: 2026-12-22
- Trạng thái: approved — G1 duyệt 2026-12-22 (P3 làm trọn, P4-0); chờ G2
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

`CLAUDE.md:44` là một đoạn 1.725 ký tự nạp mọi phiên làm việc trong repo, phần lớn là danh sách skill từng plugin kèm số. Số này có nguồn thật ở
`plugins/_published.json` nên đọc từ đó luôn đúng, còn bản chép trong `CLAUDE.md` phải sửa tay mỗi lần thêm skill và có hai pin ghim nó. Phần không suy ra được từ code
(chính sách published/draft, gói npm chỉ core, chỗ để workflow và agent) vẫn cần ở lại.

### Số đo nền

Đo ngày 2026-12-22 trên nhánh `feature/baseline-trim` (cắt từ `42f83f64`).

| Đại lượng | Nền | Lệnh đo |
|---|---|---|
| `claudeMd` | 5.739 ký tự | `node scripts/floor-score.mjs --json` |
| `CLAUDE.md:44` | 1.725 ký tự | đếm code point dòng 44 |
| `baseline` | 11.436 ký tự | như trên |
| Tổng floor | 46.346 (khoá 46.350) | như trên |
| Bảng tầng model trong `AGENTS.md` | 1.095 ký tự | `node` đếm dòng 124-130 |
| Năm dòng bullet cuối mục model | 863 ký tự (237, 188, 136, 233 và dòng trỏ 65) | như trên |
| `AGENTS.md` | 153 dòng | `test/contract/30-templates.contract.mjs:27` trần 165 |

## Quyết định đã chốt

Của người dùng: làm P3 và P4 (cắt chữ). Phần còn lại là quyết định của agent, người dùng sửa ở G1.

### P3 — phương án đã cân nhắc

- **A. Thay đoạn bằng con trỏ tới `docs/architecture.md`, chuyển danh sách sang đó dạng ảnh chụp có ngày.** Khuyến nghị: nội dung không mất, chỉ rời khỏi chỗ nạp mọi phiên; `docs/architecture.md` đã được các pin đọc kèm `CLAUDE.md`.
- **B. Xoá hẳn danh sách, chỉ giữ chính sách.** Gọn nhất nhưng mất bản liệt kê đã có; người đọc phải mở `plugins/_published.json` và từng thư mục skill.
- **C. Sinh đoạn danh sách bằng script từ `_published.json`.** Đúng nhất nhưng thêm một script và một test canh lệch; vượt phạm vi "rút gọn", chưa có nhu cầu.

Đoạn mới của `CLAUDE.md:44` (khoảng 800 ký tự, giữ tiếng Anh như phần còn lại của file):

> Content spans `core` (principles, git, plan, brief and bootstrap skills) and 5 plugins under `plugins/` (`backend`, `frontend`, `engineering`, `ops`, `data`); which skills each plugin has and which are published or draft is `plugins/_published.json`, with a dated snapshot in [docs/architecture.md](docs/architecture.md) (`Content inventory`). Published plugins are offered by the wizard when run from source; the npm package ships core only; draft skills (`data-oltp-*`/`data-olap-*`) install only through explicit `--plugin`/`--skill` or `aip --all` (skills mode). Cross-plugin **workflows + the orchestrator** live in repo-level `workflows/`; domain **agents** in `plugins/<id>/agents/`. There is no mandatory pipeline; every skill and workflow is invoked on demand.

### Bảng pin (đổi pin phải ghi ở đây trước)

| Pin | File | Nội dung ghim | Việc làm |
|---|---|---|---|
| `data-db-migration` published | `test/content/11-db-change.pin.mjs:55-56` | chữ trong `CLAUDE.md` | bỏ assertion; `11-db-change.pin.mjs:10` đã kiểm `_published.json` |
| `frontend` 12 skill published, `frontend-performance` | `test/content/12-frontend-performance.pin.mjs:169-172` | chữ trong `CLAUDE.md` | bỏ hai assertion; `12-frontend-performance.pin.mjs:79` đã kiểm `_published.json`; số 12 cứng bỏ hẳn |
| `Version gate:` | `test/content/68-execution-weight-cut.pin.mjs:69` | dòng `Version gate:` | giữ nguyên (dòng 31, không đụng) |
| `planRunner`, P6, gate TDD, phần chia part | `48`, `orchestrator-p6-docs`, `63`, `33` | đọc `CLAUDE.md` + `docs/architecture.md` | giữ nguyên, kiểm xanh sau khi sửa |
| `Workflow defaults`, `plan-execution`, `workflow-feature` | `31-workflow-self-sufficient.pin.mjs:749` | chữ ở mục Workflow defaults | giữ nguyên (mục không đụng) |

### P4 — kết quả đối chiếu và phương án

Đối chiếu ngày 2026-12-22 (chi tiết ở requirement, mục Bối cảnh) cho thấy chuyển cả mục `Model and session routing` ra khỏi baseline phá ADR-0002, contract 37, bốn pin và nền của hạng mục 7 của `token-diet`, đồng thời Codex, Cursor và Antigravity mất luật vì không có skill; phép đo "10 tình huống chọn tầng model" của assessment cần chạy model và đang bị chặn đăng nhập (P1). Phương án:

- **P4-0. Không làm, ghi vào `report.md` rằng P4 của assessment không áp dụng.** Khuyến nghị: lợi ích còn lại nhỏ so với rủi ro đổi luật nền cho mọi provider.
- **P4-1. P4 nhỏ: rút chữ bốn bullet (794 ký tự không tính dòng trỏ), không đụng bảng và dòng trỏ.** Tiết kiệm ước tính vài trăm ký tự [Inference]; đổi `AGENTS.md` làm bump `core`; pin 21 ghim `handoff.md`, `foreground`, `[Inference]` trong mục nên phải giữ ba từ khoá đó; không có phép đo chất lượng.
- **P4-2. Chuyển cả mục theo assessment.** Loại: lý do ở trên.

Mặc định của agent: P4-0. P4-1 chỉ làm nếu người dùng chọn.

## Quyết định của agent từ builder check (người dùng sửa ở G1)

Builder check chạy một lần (subagent sonnet); chỉ có hai pin ghim chữ `CLAUDE.md:44` (đã kiểm lại bằng grep), các pin khác ghim mục khác. Mặc định đã chọn:

- `Content inventory` dựng từ `plugins/_published.json` và thư mục skill, không chép đoạn cũ (đoạn cũ sai: backend 11 skill chứ không phải 10). Đoạn mới của `CLAUDE.md` nêu đủ bốn skill draft của `data`, kể cả `data-init`, không chỉ `data-oltp-*`/`data-olap-*` [Unverified: chưa mở thư mục `plugins/data/skills/` để xác nhận `data-init`; plan kiểm trước khi ghi].
- Đọc lại hai pin khi viết plan: cả hai đã kiểm `_published.json` (`11:10`, `12:79`), nên không viết pin mới hay hàm thuần; chỉ bỏ các assertion chữ `CLAUDE.md` (đã sửa bảng pin và AC1.4).
- Không đòi `CLAUDE.md` nêu tên skill.
- P4-1 là phần phụ, chỉ vào plan nếu người dùng chọn ở G1; mặc định plan chỉ có task ghi `report.md` cho P4-0.
- Đo đoạn mới trước khi chốt trần 4.900; `--lock` chạy một lần ở task cuối và kiểm `git diff` của file khoá.
- Task đầu của plan chạy `npm test` để lấy danh sách ca đỏ cơ sở.

## Ảnh hưởng spec

Không ảnh hưởng: người dùng chọn P4-0 ở G1 nên `AGENTS.md` và baseline không đổi (phương án P4-1, nếu được chọn, sẽ đổi yêu cầu về mục model của spec `baseline`). Không có spec nào cho `CLAUDE.md` của repo; không thêm năng lực mới.

## Rủi ro và giả định

- [Inference] rút `CLAUDE.md` làm model đọc ít chữ ngữ cảnh hơn mỗi phiên; tác động lên chất lượng trả lời chưa đo.
- Người đọc tìm số skill từng plugin phải mở `docs/architecture.md` hoặc `plugins/_published.json`; ảnh chụp có ngày sẽ cũ dần, đã ghi rõ trong mục.
- Test chạy `npm test` có ca đỏ có sẵn ở master (theo ghi nhớ `P4e AC1.3`, `AC3.4` phụ thuộc tải máy [Unverified: chưa chạy lại trên nhánh này]); ledger ghi lại trước khi bắt đầu.
- Lệnh `--lock` ghi file khoá; chỉ chạy ở task cuối, không chạy để xem thử.

## Ngoài phạm vi

`AGENTS.md` (trừ P4-1), mô tả skill, `templates/init*/CLAUDE.md`, bootstrap, effort của agent.
