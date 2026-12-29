# Thiết kế: Gọn core và workflows, thêm năm điểm học (P3e)

- Ngày: 2026-12-29
- Trạng thái: in-progress — nhánh feature/core-workflows-trim
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

`core:principles` mang cả luật của session chính (kiểm đầu ra worker, retry, re-review), trong khi worker chỉ cần biết định dạng phải trả. Ở cursor phần này nằm trong rule luôn nạp. Một số reference dài chứa mục chỉ dùng khi có tình huống riêng (đa repo, việc phát sinh). Hai workflow dừng ở commit, không đi qua bước kết thúc nhánh.

## Quyết định đã chốt

Người dùng chốt ở G1 ngày 2026-12-29: duyệt design (gồm các mục park và bỏ), làm cả phạm vi trên một nhánh.

Kiểm thử: TDD

## Thiết kế

### Tách output contract

`core/principles/workflow-output-contract.md` giữ phần worker và một dòng trỏ sang phần còn lại. Bảy mục phía session chính (khoảng 10.200 ký tự) chuyển nguyên văn sang `core/skills/plan-execution/references/output-contract.md`. 23 file plugin trỏ `core:principles` cho định dạng đầu ra nên vẫn đúng, không sửa. Câu neo `WF_ANCHORS` (`cli/lib/workflows.mjs:17`) giữ nguyên để không sửa `cli/`; nó tới luật retry qua dòng trỏ. Con trỏ nêu tên mục đã chuyển (`finish.md`, `model-routing.md`, `inline.md`, `task-loop.md`, `plan-execution/SKILL.md`) đổi sang file mới.

| Hướng | Nội dung | Đánh đổi |
|---|---|---|
| A (khuyến nghị) | Tách theo người đọc: worker ở lại principles, session chính sang `plan-execution` | Diff nhỏ; câu chung của workflow ("contract đầu ra (`core:principles`)") tới luật retry qua một bước chuyển |
| B | Cả contract thành skill `core:output-contract` | Sửa 23 con trỏ; thêm một description, floor tăng và routing đang sát ngưỡng |
| C | Cả contract vào reference của `plan-execution` | Agent worker phải đọc reference của skill điều phối |

### Gọt references

Chuyển nguyên văn mục có điều kiện ra file riêng, giữ heading stub và dòng mục lục ở file cũ để các con trỏ còn đúng; `SKILL.md` nêu tên từng file. `plan-execution/SKILL.md` bản build còn 199 ký tự tới trần, nên phải gọt ít nhất 400 ký tự trước khi thêm tên file:

| Từ | Mục | Sang |
|---|---|---|
| `task-loop.md` | Việc phát sinh ngoài plan | `task-loop-unplanned.md` |
| `task-loop.md` | Thân mục "Rà plan trước khi chạy" (giữ heading và con trỏ) | `plan-check.md` |
| `orchestrator.md` | Đa repo | `orchestrator-multirepo.md` |
| `finish.md` | Nhiều repo | `finish-multirepo.md` |

`finish.md`, mục Nhiều repo, có câu được `adapters/_shared/neutral.mjs` lọc theo đường dẫn nguồn, nên phải đổi một dòng `source` ở đó (contract 61 bắt buộc).

Mục `## Mở Claude bên cạnh` của `ask-user.md` (khoảng 4.800 ký tự): **park**. Năm quy tắc lọc của `neutral.mjs` và một content pin bám vào vị trí hiện tại.

`workflow-orchestrator`: **park**. `WORKFLOW.md` 13.070 byte, dưới trần 14.999, đã có references; hai bảng Registry được `route.mjs` đọc trực tiếp.

### Hai workflow và branch-finish

`workflow-performance` (Bước 8) và `workflow-security-review` (Bước 10): sau `git-workflow` gọi `branch-finish`. Mode "Kết thúc sau bugfix" của skill đổi thành mode cho workflow không dùng vòng task. Thêm `core/branch-finish`, `core/plan-execution` vào `requires`; cập nhật `graph.json`. Skill được thêm vào bước commit sẵn có (không thêm bước), chạy full suite trước khi gọi. Trên nhánh protected, tạo `refactor/<slug>` (performance) hoặc `fix/<slug>` (security) theo `branch-convention.md`, ở bước đầu tiên có ghi file.

### References của workflow-feature

`task-loop.md`, `error-matrix.md`, `checkpoints.md`: bỏ đoạn chép lại `plan-execution`, bỏ bảng lỗi lặp, giữ phần riêng của workflow và trỏ sang skill.

### Năm điểm học

| # | Nơi đặt |
|---|---|
| 1 Phản biện giả định của plan | `plan-execution/references/plan-check.md` |
| 2 Bảng AC → code → test | `branch-finish/references/verification.md`, con trỏ ở `finish.md`, mục `## Kiểm chứng` trong `design.template.md` |
| 3 Lệnh khớp 0 file | một đoạn trong `quality-bar-setup.md` |
| 4 Template bugfix | `artifact-templates/references/bugfix.template.md`, điền ra `report.md` của thư mục request (tên được W27 cho phép) |
| 5 File preview release | `git-release`: ghi `.aip/release/<version>-preview.md` trước khi tag |

File cấu hình release riêng (tiền tố tag, mặc định rc) ở điểm 5: **bỏ**. `release-policy.md` đã có khoá định dạng tag; mặc định rc chưa có người cần.

"Không học" (trạng thái request commit trong repo, review không giới hạn vòng, luật nằm ngoài repo): **bỏ**, theo design lộ trình.

### Floor

Không thêm skill hay description. Rút gọn description của hai agent trong `plugins/engineering/agents/` (khoảng 100 ký tự [Inference]).

## Ảnh hưởng spec

- workflows: sửa R2, R3, R7, R29, R48; thêm R50, R51, R52, R53
- artifact-templates: sửa R2; thêm R26

## Ngoài phạm vi và anti-goal

- Không viết lại chữ của mục được chuyển file.
- Không sửa `AGENTS.template.md`, bootstrap, `cli/`.
- Không đổi định dạng `agent_result` hay luật của `result-check.mjs`.

## Ràng buộc

Theo [requirement.md](requirement.md).

## Kiểm thử

| AC | Cách kiểm |
|---|---|
| AC1.1, AC1.2, AC2.1, AC4.1 | Contract mới đo cỡ file và tìm mục ở đúng chỗ, không còn con trỏ cũ |
| AC3.1, AC3.2 | Contract 50 (graph) và content pin mới |
| AC5.1–AC5.5 | Content pin cho từng nơi đặt |
| AC2.2, AC6.2 | Review đọc design |
| AC6.1 | `npm test`, `floor-score`, `routing-score`, `skill-size` |

Test đang đọc mục được chuyển (`test/task-loop-text.mjs`, contract 55, pin 31, 53, 56, 63, 68, 72, 73, 76, `orchestrator-multirepo-docs`) đổi nơi đọc, giữ nguyên điều kiện.

## Để builder quyết

- Tên heading trong file mới, chữ của con trỏ, cấu trúc file preview.

## Rủi ro và câu hỏi mở

- [Unverified] Worker không cần bảy mục đã chuyển. Cơ sở: tên và nội dung mục nói về việc của session chính; `backend-implement` chỉ dùng "Quy tắc chung", mục này ở lại.
- [Unverified] Antigravity chép file reference mới giống claude và cursor; `npm run build` sẽ cho biết.
- Request P3a–P3d trỏ tới contract phải theo đường dẫn mới nếu nói về phần session chính.
- [Inference] Một nhánh khoảng 8 task. Có thể cắt: nhánh 1 gồm điểm 1–4 của phạm vi, nhánh 2 gồm năm điểm học.

## Quyết định trong lúc chạy

- Task 5 thêm cạnh `on_fail` và gọt chỗ lặp trong hai `WORKFLOW.md` để bản build không quá 12.000 ký tự; không nâng trần.
- Bump năm plugin, gồm `backend` và `frontend`, vì `design.template.md` được chép vào `_TEMPLATE` của các skill init.
- Preview release giữ câu "(đã xác nhận ở `start`)": version nằm trong tên nhánh `release/X.Y.Z`, tạo sau bước xác nhận.
- Chế độ "Kết thúc sau bugfix" trình thêm diff cả nhánh khi nhánh có commit không do lượt chạy tạo (review cuối).

## Minor đã phân loại (2026-12-29)

- Spec workflows R3, R29 còn trỏ file contract cũ — task 1 — sửa ngay (đã sửa 4d8a3e73)
- Spec workflows còn nói mode kết thúc chỉ cho bugfix — task 5 — sửa ngay (đã sửa 4d8a3e73)
- check-request báo W1 cho thư mục chỉ có `report.md`; miễn W1 là đổi validator, ngoài AC — task 7 — gộp follow-up F1 (check-request cho request chỉ có report.md)
- Report cuối của security-review bỏ chú thích "theo contract đầu ra" ở khoá `findings` — task 5 — bỏ: nit, Bước 3 vẫn trỏ `core:principles`

## Kiểm chứng

Kết luận: **Đạt có điều kiện** (HEAD `3709d523`, `npm test` exit 0; G3 duyệt 2026-12-29).

| AC | Code | Test | Kết quả |
|---|---|---|---|
| AC1.1 | `core/principles/workflow-output-contract.md:35` | pin 85 | đạt |
| AC1.2 | `core/skills/plan-execution/references/output-contract.md:15` | pin 85 | đạt |
| AC2.1 | `core/skills/plan-execution/references/task-loop-unplanned.md:5`, hai file `*-multirepo.md` | pin 85 | đạt |
| AC2.2 | mục thiết kế của file này (park `workflow-orchestrator`) | không có test tự động | đạt theo đọc design |
| AC3.1 | `workflows/performance/WORKFLOW.md:116`, `workflows/security-review/WORKFLOW.md:136` | pin 85 | đạt |
| AC3.2 | `workflows/performance/WORKFLOW.md:63`, `workflows/security-review/WORKFLOW.md:105` | pin 85 | đạt |
| AC4.1 | `workflows/feature/references/task-loop.md:13` | pin 85 | đạt |
| AC5.1 | `core/skills/plan-execution/references/plan-check.md:15` | pin 85 | đạt |
| AC5.2 | `core/skills/branch-finish/references/verification.md:7` | pin 85 | đạt |
| AC5.3 | `core/skills/plan-execution/references/quality-bar-setup.md:52` | pin 85 | đạt |
| AC5.4 | `core/skills/artifact-templates/references/bugfix.template.md:14` | pin 85 | đạt |
| AC5.5 | `core/skills/git-release/references/release-flow.md:48` | pin 85 | đạt |
| AC6.1 | các file lock | `npm test` exit 0, `floor-score`, `routing-score`, `skill-size` | đạt |
| AC6.2 | file này | không có test tự động | đạt theo đọc design |

Phần không kiểm được: agent có làm đúng theo workflow và skill đã đổi hay không (chỉ kiểm chữ, chưa chạy eval thật); cách tự
kiểm là chạy thử `workflow-performance` và `release finish` trên repo thử.
