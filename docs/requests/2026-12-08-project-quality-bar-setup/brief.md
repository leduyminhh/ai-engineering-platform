# Brief: Hỏi cấu hình test và review của project khi workflow cần
- Ngày: 2026-12-08
- Trạng thái: approved

## Vấn đề và loại việc
Người dùng đã chạy nhiều lần `workflow-feature`/`workflow-bugfix` → spec → plan → `plan-execution` trên project đích,
nhưng chưa bước nào hỏi họ project dùng lệnh test, lint, build nào, ngưỡng chất lượng (coverage, số cảnh báo) bao nhiêu,
hay muốn review thế nào. Hiện agent tự đoán lệnh ở baseline, plan-writing tự suy lệnh test của từng task, còn cách review
cố định theo `**Kind:**`.

Loại việc: feature trên nội dung projected (skill, reference, template). Không đổi CLI, hook hay adapter.

## Vì sao bây giờ và thành công trông thế nào
`project-knowledge/quality-bar.md` đã có template và `review-package.mjs` đã đọc file này để báo chỗ nới kiểm (D4 của
`docs/requests/2026-11-10-agent-skills-gap-closure/design.md`). Nhưng không skill hay workflow nào tạo hoặc hỏi để điền
file, nên cơ chế báo nới kiểm hiện không có dữ liệu để chạy, và người dùng không thấy chỗ nào khai được cấu hình của họ.

Thành công khi:
- Lần đầu một workflow (`workflow-feature`, `workflow-bugfix`) hoặc `plan-execution` chạy trên project chưa có
  `project-knowledge/quality-bar.md`, agent tự dò lệnh từ file build/CI của project rồi hỏi **một thẻ** xác nhận lệnh, ngưỡng
  và cấu hình review, ghi file, và các lần chạy sau không hỏi lại.
- Project đã có file thì không bị hỏi. Người dùng bỏ qua phần hỏi thì agent ghi file với giá trị đã dò được và đánh dấu
  phần còn thiếu, không chặn workflow.
- Baseline của workflow, lệnh test trong task của `plan.md`, full suite và review cuối của `plan-execution` lấy lệnh và cấu
  hình review từ file này, không tự đoán khi file đã có.
- Template `quality-bar` có thêm mục Review. Review-package vẫn báo nới kiểm cho mục Lệnh kiểm như cũ.
- `npm test` xanh, version bump đúng plugin hoặc core bị sửa, `plugins/_versions.lock.json` khớp build.

## Goal, non-goal, anti-goal
- **Goal:**
  - Một reference dùng chung (nơi đặt do design chốt) mô tả: khi nào kiểm file, cách dò lệnh (`package.json`, `pom.xml`,
    `build.gradle`, `Makefile`, `pyproject.toml`, file CI), cách hỏi một thẻ theo `ask-user.md`, cách ghi file.
  - Template `quality-bar.template.md` thêm mục `## Review`. Mức chỉnh gồm: review từng task hay chỉ review cuối, có chạy
    `engineering-quality-auditor` hoặc công cụ quét (Sonar...) ở review cuối không, ai duyệt diff ở G3.
  - Bước 1 của `workflow-feature` và `workflow-bugfix`, `engineering-plan-writing` và `plan-execution` (full suite, review
    cuối, review từng task) đọc file này.
- **Non-goal:** hỏi ở `aip init` hay wizard; sinh `testCommands` của `.claude/aip-gate.json` cho Stop gate; cho chỉnh model
  của reviewer hay số vòng sửa; mục kiểm và review riêng trong `design.md` của từng request.
- **Anti-goal:** hỏi lại ở mỗi request khi file đã có; tự đặt ngưỡng coverage khi project chưa cấu hình; cho cấu hình review
  hạ cổng duyệt của con người (G1, G2, G3) hay bỏ review cuối toàn nhánh; làm routing skill tụt dưới
  `test/routing/rank1.lock.json`.

## Hiện trạng và tham khảo đã thấy
- `core/skills/artifact-templates/references/quality-bar.template.md`: có `## Lệnh kiểm` (Lệnh, Ngưỡng, Owner) và
  `## Ngoại lệ`. Header ghi rõ `aip init --full` không chép file này.
- `core/skills/plan-execution/scripts/review-package.mjs`: hằng `QUALITY_BAR = 'project-knowledge/quality-bar.md'`; hàm
  `qualityBarLoosening` so hai bản để báo nới kiểm. Ngoài script này, grep không thấy skill, workflow hay `cli/lib` nào nhắc
  `quality-bar`.
- `core/skills/artifact-templates/references/project-knowledge/tech-stack.yml` có trường `test:` và `lint:` (khung trống).
- `workflows/feature/WORKFLOW.md` Bước 1 và `workflows/bugfix/WORKFLOW.md` Bước 1: "chạy build/test vùng sẽ đụng / vùng nghi
  ngờ", không nói lấy lệnh ở đâu.
- `core/skills/plan-execution/references/task-loop.md`: reviewer chọn theo `**Kind:**`; review cuối chạy `model: opus`;
  `engineering-quality-auditor` chỉ chạy ở review cuối; full suite chạy một lần sau vòng sửa cuối.
- `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md`: mỗi step ghi lệnh chạy và kết quả mong
  đợi, không nói nguồn lệnh.
- `core/skills/plan-execution/scripts/gate-file.mjs`: `testCommands` chỉ có hiệu lực từ file git không theo dõi.
- Chưa xem: project đích thật của người dùng (người dùng không kể tình huống cụ thể ở câu mở).

## Hướng đã cân nhắc
- **A. Hỏi khi cần (chọn, người dùng chốt):** reference dùng chung; workflow và `plan-execution` thấy thiếu `quality-bar.md`
  thì dò, hỏi một thẻ, ghi file; plan và review đọc từ file. Đánh đổi: sửa nhiều skill, đổi lại project đã init từ trước
  cũng được hỏi, chạy được ở mọi provider.
- **B. Chỉ hỏi ở `aip init` (loại):** CLI zero-dep không có LLM nên chỉ dò bằng heuristic; project đã init hoặc người dùng
  Codex/Cursor không chạy init thì không bao giờ được hỏi.
- **A + bước tùy chọn ở `aip init --full` (loại lần này):** thêm việc ở CLI và wizard trong khi A đã phủ lúc cần; có thể làm
  sau nếu thấy cần điền sớm.
- **C. Hỏi theo từng request trong `design.md` (loại):** hỏi lặp mỗi request, không có nguồn chung cho cả project.

## Đã chốt sau builder check (người dùng)
- **Sàn review:** cấu hình "chỉ review cuối" không bỏ review từng task với task đụng đường dẫn nhạy cảm hoặc task `BE` có
  `**TDD:** có`. Tắt `engineering-quality-auditor` hay công cụ quét không tính là bỏ review cuối; review cuối toàn nhánh
  luôn chạy.
- **Đường nhanh miễn hỏi:** bugfix nhỏ và việc "rõ và nhỏ → làm thẳng" không hiện thẻ và không ghi file; dùng lệnh dò được
  và ghi lệnh đó vào evidence. Thẻ chỉ hiện ở luồng đầy đủ.

## Quyết định của agent
- **Một cổng hỏi:** chỉ lối vào đầu tiên của luồng đầy đủ hỏi: Bước 1 của `workflow-feature`/`workflow-bugfix`, hoặc
  `plan-execution` khi chạy độc lập. `engineering-plan-writing` chỉ đọc file. Thiếu file thì dùng lệnh dò được và đánh dấu
  `[giả định]` trong plan, không hỏi. Subagent không hỏi, chỉ dùng giá trị dò.
- **Phạm vi lệnh:** bảng `## Lệnh kiểm` thêm cột `Phạm vi` (vd `be`, `fe`, `toàn project`) để plan chọn lệnh cho từng task.
  Ô đầu vẫn là khoá dòng nên `qualityBarLoosening` không phải đổi cách parse.
- **Phần thiếu khi bỏ qua phần hỏi:** không ghi dòng placeholder. File chỉ ghi các dòng dò được. Đã có file thì không hỏi lại.
  Thêm dòng sau này không bị báo nới, vì thêm lệnh không tính là nới.
- **Nguồn ưu tiên:** `quality-bar.md` thắng `tech-stack.yml`. Khi dò lệnh, agent đọc cả trường `test:`/`lint:` của
  `tech-stack.yml`.
- **Báo nới mục Review:** mở rộng `qualityBarLoosening` để báo khi mục `## Review` hạ mức (từ review từng task sang chỉ review
  cuối, tắt auditor hay công cụ quét). Đây là chiều an toàn của câu "mọi chỗ nới hiện ở review package" trong template.
- **Commit file:** ghi `project-knowledge/quality-bar.md` trên nhánh làm việc của request và commit qua `git-workflow` cùng
  commit đầu. Trên nhánh protected thì theo Safety của baseline (dừng trước commit).
- **Phạm vi định tuyến:** giữ `code-be` như các brief trước về nội dung projected (`2026-12-07-llm-app-guidance`,
  `2026-12-04-aip-standardize`). `workflow-feature` chỉ nhận phạm vi backend, frontend hoặc fullstack.
- **Version:** bump mọi đơn vị bị sửa (core, engineering, workflows) rồi `versions.mjs --lock`. Design chốt danh sách cụ thể.

## Phần đoán
- [giả định] Trước khi hỏi, agent dò lệnh từ file build/CI và đưa làm đáp án khuyến nghị (người dùng đã xác nhận playback).
- [giả định] Ngưỡng coverage lấy từ cấu hình sẵn có của project (jacoco, nyc...); không có thì để trống.

## Định tuyến
loại-việc: feature
phạm-vi: code-be
đầu-ra-mong-đợi: reference dò và hỏi cấu hình test/review một lần, template quality-bar có mục Review, workflow-feature/bugfix, plan-writing và plan-execution đọc quality-bar.md; version + lock khớp, npm test xanh
rủi-ro: thêm chữ vào thân skill làm routing tụt dưới ngưỡng rank1; thêm một thẻ hỏi làm workflow dài hơn ở lần chạy đầu; cấu hình review sai làm bỏ review từng task ở task rủi ro
ứng-viên-route: [workflow-feature]
route-đã-duyệt: workflow-feature
