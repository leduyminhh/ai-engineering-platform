---
name: workflow-feature
description: "Điều phối feature/user story end-to-end: làm rõ yêu cầu → tài liệu → plan → vòng task review từng task → review cuối → kết thúc nhánh. Dùng khi người dùng muốn \"làm feature\", \"thêm tính năng\", \"thêm endpoint\", \"implement user story\", \"làm chức năng mới end-to-end\". Không dùng khi chỉ sửa lỗi hành vi đã có → workflow-bugfix."
order: 1
title: "Feature — implement end-to-end từ yêu cầu tới commit"
kind: workflow
tier: 1
risk: medium
argument-hint: "[yêu cầu | đường dẫn requirement]"
agents: "engineering-spec-analyst,backend-implementer,frontend-implementer,frontend-data-integrator,frontend-test-writer,frontend-e2e-test-writer,backend-reviewer,frontend-reviewer,engineering-quality-auditor"
requires: "core/git-workflow,core/plan-execution,engineering/engineering-plan-writing,frontend/frontend-manual-check"
runsIn: execute
invoke: per-request
---

# Feature — implement end-to-end từ yêu cầu tới commit

## Mục tiêu & đầu vào

- **Mục tiêu:** biến một yêu cầu/user story thành một feature hoàn chỉnh, có test theo từng acceptance
  criterion, mỗi task đã qua review và commit, nhánh đã qua review cuối và cập nhật docs/spec liên quan, sẵn sàng
  để người dùng duyệt diff cả nhánh và chọn cách tích hợp.
- **Đầu vào bắt buộc:** mô tả yêu cầu/user story (câu lệnh tự nhiên hoặc file `docs/requests/…`).
- **Đầu vào tuỳ chọn:** contract API có sẵn (`docs/contracts/…`), thiết kế UI có sẵn (Figma/HTML/ảnh),
  ADR liên quan.

## Điều kiện tiên quyết

- Skill/agent đã cài: skill `engineering-spec-writing`, `engineering-plan-writing`; agent `engineering-spec-analyst`, `backend-implementer`, `frontend-implementer`,
  `frontend-data-integrator`, `frontend-test-writer`, `frontend-e2e-test-writer`,
  `backend-reviewer`, `frontend-reviewer`, `engineering-quality-auditor`, skill `core/git-workflow`, `core/plan-execution`,
  `frontend/frontend-manual-check` (khi phạm vi có FE có màn hình).
- Artifact phải có sẵn (đọc ở Bước 2): `project-knowledge/architecture.md` (backend và/hoặc frontend, tuỳ phạm vi);
  `design-system.md` nếu có phần frontend.
- Baseline: build/test hiện tại của project đang XANH trước khi bắt đầu implement — được đo và ghi số mốc ở Bước 1.

Thiếu điều kiện nào → dừng, báo thiếu gì, không tự tạo thay.

## Các bước

Mỗi bước có đủ 8 trường. Bước kết thúc bằng checkpoint người duyệt thì gắn ⏸ cuối tên bước.

Ở workflow này, ⏸ ở Bước 2 là điểm dừng hỏi làm rõ (một tin nhắn gom, chỉ khi còn câu cần hỏi), không phải cổng duyệt; ba cổng duyệt là G1 (Bước 3), G2 (Bước 4), G3 (Bước 7).

### Bước 1 — Baseline build/test

- **Thực hiện:** session chính
- **Đầu vào:** yêu cầu tính năng của người dùng
- **Hành động:** trước mọi việc khác, gọi skill `plan-execution` (bản cài plugin: `core:plan-execution`) bằng công cụ gọi skill, với mọi cỡ việc kể cả "thay đổi nhỏ": các cổng từ Bước 2 hỏi theo `ask-user.md` và Bước 5 chạy theo `task-loop.md` của skill đó, nên không làm theo trí nhớ; nạp ở đây chưa bắt đầu vòng task. Có `brief.md` của request (do orchestrator truyền đường dẫn, hoặc `docs/requests/<ngày>-<slug>/brief.md`) thì, trước baseline, đối chiếu `loại-việc` và `phạm-vi` của brief với hàng `workflow-feature` trong Registry của `workflows/orchestrator/WORKFLOW.md` (bản cài: `SKILL.md` của skill `workflow-orchestrator`; không có orchestrator thì bỏ qua phần đối chiếu Registry, chỉ dùng việc thật) (đọc từ bảng, không chép giá trị). Sau đó chạy build và test của vùng sẽ đụng theo lệnh của project; ghi số mốc (lệnh, exit code, số test
  pass/fail) làm baseline cho các bước sau. Sau baseline, đọc vùng code: nếu việc thật chỉ là sửa lỗi hành vi đã có thì không khớp `workflow-feature`.
- **Ràng buộc:** brief `Trạng thái: approved` có `route-đã-duyệt` trùng workflow này (người dùng đã duyệt hoặc ghi đè route) thì không trả `misrouted` chỉ vì `loại-việc` hay `phạm-vi` của brief, chỉ khi việc thật mâu thuẫn rõ với route (vd việc thật là sửa lỗi hành vi có sẵn); chỉ chạy build/test cục bộ; không chạy lệnh tác động môi trường; không sửa code để làm xanh.
- **Đầu ra:** baseline build/test (lệnh + exit code + số liệu).
- **Gate:** build/test xanh (exit code 0) và số mốc đã ghi; session chính không có công cụ chạy lệnh thì xem Khi fail (không chặn Bước 2–4, vẫn đòi đã đo trước Bước 5).
- **Khi fail:** session chính không có công cụ chạy lệnh (shell) → không dừng: ghi baseline `status: not_run`, `reason: no_shell` (điều người dùng tự báo như "đã chạy npm test, exit 0" ghi kèm `[giả định]`), làm tiếp Bước 2–4 (chỉ làm rõ và ghi tài liệu, không sửa code); đo baseline qua subagent có shell hoặc người dùng chạy lệnh trước Bước 5; tới Bước 5 vẫn chưa đo được → dừng `blocked`. Brief lệch route (`loại-việc` hoặc `phạm-vi` không khớp hàng này, trừ khi `route-đã-duyệt` trùng workflow này, xem Ràng buộc) → dừng, trả `workflow_result` với `status: misrouted`, `summary` nêu lý do, `next_actions` nêu route gợi ý; không chạy baseline, không làm tiếp. Baseline đỏ → dừng `blocked`, đề xuất `workflow-bugfix`; không implement trên baseline đỏ. Chỉ khi baseline xanh mà đọc vùng code thấy việc thật chỉ là sửa lỗi hành vi đã có (trừ khi `route-đã-duyệt` trùng workflow này, xem Ràng buộc) → `misrouted` như trên.
- **Evidence:** lệnh build/test + exit code + số liệu pass/fail. Với brief: dòng so khớp `loại-việc` và `phạm-vi`, kết luận (khớp, hoặc `misrouted` kèm lý do); khi dừng trước baseline, baseline ghi `status: not_run`, `reason: misrouted`.

### Bước 2 — Làm rõ & cỡ việc ⏸

- **Thực hiện:** session chính, theo skill `engineering-spec-writing` (không giao agent hỏi người dùng)
- **Đầu vào:** mô tả yêu cầu/user story của người dùng + baseline Bước 1
- **Hành động:** có `brief.md` của request (`docs/requests/<ngày>-<slug>/brief.md`) thì đọc trước: bỏ qua phần brief đã chốt (mục tiêu, phạm vi, hướng đã cân nhắc, quyết định của agent); chỉ hỏi phần brief còn thiếu, vẫn gom vào một tin nhắn. Chạy quy trình làm rõ của skill: cổng "đủ thông tin" (đủ thì không hỏi), lối thoát cho người dùng
  bỏ qua phần hỏi, gom mọi câu còn lại vào một tin nhắn (mỗi câu kèm phương án khuyến nghị; không hỏi từng câu qua nhiều lượt; ca biên theo mục "Rà ca biên" của `clarify-core.md` đi vào tin nhắn gom đó) rồi tóm tắt lại những gì đã hiểu, đề xuất 2–3 hướng kèm 1 khuyến nghị và đánh đổi, xếp
  cỡ việc (việc rõ và nhỏ → không chạy workflow, làm thẳng; thay đổi nhỏ; dự án), tách các request độc lập.
  Xác định phạm vi ảnh hưởng thuộc `backend`, `frontend`, hay `fullstack`; có `brief.md` thì `phạm-vi` của brief ánh xạ `code-be` → backend, `code-fe` → frontend, `fullstack` → fullstack; `phạm-vi` `data` (kể cả khi `route-đã-duyệt` là workflow này) → dừng, đề xuất `data-db-migration`. Phạm vi cần đổi schema DB
  (bảng/cột/index/migration) → dừng, đề xuất chạy skill `data-db-migration` (chế độ `change`, plugin `data`)
  trước rồi quay lại feature. Với phạm vi có FE: đánh dấu AC nào là luồng UI đầu-cuối cần e2e, kèm lý do không
  chứng minh được ở tầng unit/integration (bảng luồng → AC → lý do). Phạm vi `frontend`/`fullstack` mà project đích chưa có `project-knowledge/ui-inventory.md`: Bước 2 chỉ đưa đề nghị chạy `frontend-ui-inventory` vào tin nhắn gom, kèm hệ quả khi từ chối (task `FE-UI`/`FE-INT` sẽ dừng ở implementer cho tới khi có inventory) và lưu ý cổng ⏸ của skill vẫn áp dụng (trình bảng tóm tắt, chờ đồng ý rồi mới ghi); đồng ý thì skill chạy ở đầu Bước 3, trên nhánh `feature/<slug>` (không ghi lên nhánh được bảo vệ), xong trước Bước 4. Trong chính tin nhắn gom, hỏi người dùng có tách task
  không (gợi ý có khi phạm vi `fullstack` hoặc ≥ 2 use case); khi người dùng chọn tách task → đọc
  `references/task-breakdown.md`, mục Bước 2 (`tasks.md` được ghi ở Bước 3). Chưa có câu trả lời cho tin nhắn gom →
  chưa sang Bước 3. Bước này không phải cổng duyệt: hướng, cỡ việc, phạm vi và bảng e2e được duyệt cùng tài liệu ở G1
  (Bước 3).
- **Ràng buộc:** tin nhắn gom hỏi theo tài liệu `ask-user.md` của skill `plan-execution` (mục Tham chiếu của skill đó; bản cài plugin: `core:plan-execution`) (lựa chọn bấm được cho từng câu, phương án khuyến nghị đứng đầu); một tin nhắn gom mọi câu hỏi, không hỏi từng câu; không bịa yêu cầu khi thiếu thông tin — hỏi hoặc đánh dấu `[giả định]`; chưa ghi
  tài liệu ở bước này (Bước 3 ghi); người dùng bỏ qua phần hỏi → agent tự chọn hướng, ghi "quyết định của agent",
  không hỏi thêm; chỉ phân rã task khi người dùng chọn trong tin nhắn gom.
- **Đầu ra:** tóm tắt trong chat (kèm tin nhắn gom hoặc ngay sau câu trả lời; duyệt ở G1): hướng đã chọn (kèm hướng bị loại), cỡ việc, phạm vi BE/FE/fullstack,
  bảng ứng viên e2e (nếu có), quyết định có tách task hay không; cỡ "thay đổi nhỏ" có API và repo chưa có contract cho
  API đó thì nêu mặc định không viết file contract, người dùng chọn có thì Bước 3 viết.
- **Gate:** mọi câu làm rõ đã được trả lời trong một tin nhắn (hoặc không còn câu nào cần hỏi); phạm vi ∈ {backend, frontend, fullstack}; không đổi schema, hoặc
  migration đã viết và verify qua `data-db-migration`; có FE thì có bảng ứng viên e2e hoặc ghi "không có e2e"; cỡ
  "việc rõ và nhỏ" thì kết thúc workflow tại đây.
- **Khi fail:** thông tin còn mơ hồ/không đo được sau khi hỏi → hỏi lại người dùng bằng một tin nhắn gom, không hỏi từng câu, không tự suy diễn tiếp; phạm vi
  có đổi schema → dừng, đề xuất skill `data-db-migration`.
- **Evidence:** bản tóm tắt đã trình (hướng, cỡ việc, phạm vi, bảng e2e) + câu trả lời của người dùng cho tin nhắn gom (hoặc dòng "không còn câu cần hỏi"), hoặc dòng
  "bỏ qua phần hỏi — quyết định của agent"; đề nghị inventory đã đưa vào tin gom và câu trả lời (đồng ý | từ chối | không áp dụng).

### Bước 3 — Tài liệu ⏸

- **Thực hiện:** agent `engineering-spec-analyst` ghi tài liệu → agent `backend-implementer` (skill
  `backend-api-contract`, chỉ khi phạm vi có API và cần file contract) chốt contract → session chính chạy builder check
- **Đầu vào:** hướng, cỡ việc, phạm vi và các quyết định đã chốt ở Bước 2 (session chính chuyển cho agent; agent không
  hỏi người dùng)
- **Hành động:** `engineering-spec-analyst` ghi `requirement.md` (acceptance criteria đo được, phạm vi, bảng ứng
  viên e2e; AC nêu kết quả số kèm `calc:`) và `design.md` chỉ khi cỡ dự án (2–3 hướng, hướng bị loại); ảnh hưởng kiến trúc thì viết thêm ADR đề
  xuất; thiếu đầu vào thì trả `blocked` + `questions[]`, session chính thử trả lời từ đầu vào đã chốt trước khi hỏi
  người dùng. Người dùng đã chọn tách task ở Bước 2 → đọc `references/task-breakdown.md`, mục Bước 3. Có endpoint
  mới/đổi endpoint cũ: `backend-implementer` chốt/đồng bộ OpenAPI contract trong `docs/contracts/` khi cỡ dự án, khi
  repo đã có contract cho API đó, hoặc khi người dùng chọn có contract ở Bước 2. Cỡ "thay đổi nhỏ" ngoài các trường hợp
  đó mặc định không viết file contract: endpoint, status code và schema nằm trong AC của `requirement.md`. Sau cùng session
  chính chạy builder check (subagent mới đọc tài liệu như người sẽ làm; không có tool subagent thì tự đọc như
  builder): câu của người dùng gom một tin nhắn, câu nhỏ ghi "quyết định của agent"; người dùng đã bỏ qua phần hỏi
  thì không hỏi, nêu nổi bật các quyết định của agent ở checkpoint. Spike giả định (theo `engineering-spec-writing`): giả
  định về công cụ hoặc thư viện mà hướng đã chọn dựa vào và kiểm được bằng một lệnh (vd công cụ codegen có chạy với
  TypeScript/Node của project không: mục "Kiểm tương thích công cụ" của reference `contract-and-codegen` trong
  `frontend-data-integration`) thì kiểm trước checkpoint, chỉ đọc hoặc chạy thử trong thư mục tạm ngoài project: không cài vào
  project, không `npx --yes` hay chạy gói chưa được người dùng duyệt; ghi lệnh và kết quả vào tài liệu; không kiểm được thì giữ
  `[Unverified]` kèm lý do và nêu ở G1 như rủi ro chặn hướng, không chặn việc làm rõ hay viết tài liệu.
- **Ràng buộc:** trình tài liệu để duyệt theo tài liệu `ask-user.md` của skill `plan-execution` (mục Tham chiếu của skill đó) (mở file ở pane rồi hỏi bằng lựa chọn Duyệt / Sửa / Dừng, không hỏi suông); agent chỉ ghi trong `docs/`; không code implementation; không đổi kiểu kiến trúc đã chốt; cỡ
  "thay đổi nhỏ" chỉ có `requirement.md`, không có `design.md`; không bịa yêu cầu, phần suy đoán đánh dấu `[giả
  định]`.
- **Đầu ra:** `docs/requests/<ngày>-<slug>/requirement.md` (+ `design.md` nếu cỡ dự án; + `tasks.md` nếu người
  dùng chọn tách task); contract OpenAPI cập nhật (hoặc ghi rõ "không có API" / "không có contract: cỡ thay đổi nhỏ");
  ADR đề xuất nếu ảnh hưởng kiến trúc.
- **Gate:** acceptance criteria đo được (AC nêu kết quả số có `calc:`; `check-request.mjs` không còn W22); builder check xong và câu của người dùng đã được trả lời; mọi giả định công cụ kiểm được bằng một lệnh đã có kết quả spike trong tài liệu (kiểm theo ranh giới chỉ đọc ở Hành động), hoặc được nêu ở G1 như rủi ro chặn hướng; contract OpenAPI
  hợp lệ hoặc ghi rõ "không có API" / "không có contract: cỡ thay đổi nhỏ"; có ảnh hưởng kiến trúc thì ADR đã viết; có `tasks.md` thì `check-tasks.mjs`
  báo 0 lỗi (không có Node → đạt `breakdown-checklist.md` kiểm thủ công) và Checkpoint 1 của
  `engineering-task-breakdown` đã duyệt; người dùng đã duyệt tài liệu cùng hướng, cỡ việc, phạm vi và bảng ứng viên e2e đã trình ở Bước 2 (G1, tính là duyệt E2).
- **Khi fail:** acceptance criteria không đo được hoặc agent `blocked` mà session chính không tự trả lời được →
  hỏi người dùng (gom một tin nhắn); contract xung đột với hệ thống hiện có → dừng, hỏi lại người dùng cách xử lý
  breaking change; tài liệu cho thấy hướng hoặc cỡ việc đã chốt sai → quay lại Bước 2.
- **Evidence:** đường dẫn `requirement.md` (+ `design.md`) + trích đoạn acceptance criteria; kết quả builder check
  (số câu theo nhóm đã trả lời/nhỏ/của người dùng); lệnh spike + kết quả cho từng giả định công cụ (hoặc `not_run` kèm lý do); đường dẫn contract (hoặc dòng "không có API") + đường dẫn ADR nếu
  có; có `tasks.md` thì đường dẫn + output `check-tasks.mjs` (dòng tổng + exit code) hoặc kết quả checklist thủ công.

### Bước 4 — Plan ⏸

- **Thực hiện:** session chính, theo skill `engineering-plan-writing`
- **Đầu vào:** `requirement.md` + `design.md` (+ `tasks.md` nếu có) + contract từ Bước 3 + baseline Bước 1
- **Hành động:** cỡ "thay đổi nhỏ" → bỏ qua bước này, ghi rõ "bỏ qua: cỡ thay đổi nhỏ, không có `plan.md`" và sang
  Bước 5 không có plan (brief là `requirement.md`, số task và kind theo Bước 5). Cỡ dự án: viết `plan.md` theo skill (bản đồ
  file, Global Constraints, task có Kind/Interfaces/Phủ AC, Review Focus), tự soát 6 mục; request lớn có `## Bảng part` ở `design.md` thì plan chia thành `plan.md` gốc + `parts/<nn>-<part-slug>/plan.md`, rồi chạy
  `node <thư mục skill artifact-templates>/scripts/check-request.mjs docs/requests/<ngày>-<slug>/` và, khi có part, `node <thư mục skill artifact-templates>/scripts/check-partition.mjs docs/requests/<ngày>-<slug>/` (chỉ là cảnh báo; nhóm bị báo P1/P2/P4 thì sửa plan hoặc đổi nhóm sang chạy tuần tự: quay lại Bước 3 đặt cột Song song của các part đó thành `—` trong `design.md`, hoặc giữ bảng và ghi `Ruling: nhóm <nhãn> chạy tuần tự — <lý do> — <chi phí nếu sai>` vào ledger `root/` bằng `ledger.mjs`). Có `tasks.md` →
  task trong `plan.md` trỏ ID task của `tasks.md`, và Checkpoint 2 của `engineering-task-breakdown` được duyệt cùng
  `plan.md` (không hỏi hai lần).
- **Ràng buộc:** trình plan để duyệt theo tài liệu `ask-user.md` của skill `plan-execution` (mục Tham chiếu của skill đó) (mở `plan.md` ở pane rồi hỏi bằng lựa chọn Duyệt / Sửa / Dừng); chỉ ghi `plan.md` gốc (nếu có) và `parts/*/plan.md` trong thư mục request; không sinh mã nguồn; không sửa `requirement.md`/`design.md`
  ở bước này (đổi cột Song song thì quay lại Bước 3); không xoá `**Files:**` hay test để tắt cảnh báo.
- **Đầu ra:** `docs/requests/<ngày>-<slug>/plan.md` gốc (nếu có) và `parts/*/plan.md` (nếu có part), hoặc dòng ghi rõ bỏ qua vì cỡ "thay đổi nhỏ".
- **Gate:** `check-request.mjs` không còn cảnh báo ngoài W9 (file test chưa tồn tại lúc lập plan) và W11 của năng lực chỉ khai `thêm` mà chưa có `docs/specs/<năng-lực>/spec.md` (spec được tạo ở bước gộp, nên W11 này bình thường lúc lập plan); khi có part, `check-partition.mjs` không còn cảnh báo, hoặc nhóm còn bị báo P1/P2/P4 đã được đổi sang chạy tuần tự (cột Song song `—` hoặc dòng `Ruling:` như trên); mọi acceptance
  criterion có task phủ trong `plan.md` gốc (nếu có) và `parts/*/plan.md`; người dùng đã duyệt plan (cỡ dự án) — cỡ "thay đổi nhỏ" không có gate này.
- **Khi fail:** `check-request.mjs` còn cảnh báo ngoài W9 và W11 của `thêm` mà sửa `plan.md` không hết vì lỗi nằm ở tài liệu → quay
  lại Bước 3; plan còn điểm mơ hồ về phạm vi hay thứ tự → hỏi người dùng ở checkpoint.
- **Evidence:** đường dẫn `plan.md` gốc (nếu có) và `parts/*/plan.md` + output `check-request.mjs` (số cảnh báo, chỉ còn W9, W11 của `thêm` hoặc 0) + output `check-partition.mjs` khi có part, hoặc dòng bỏ qua.

### Bước 5 — Vòng task

- **Thực hiện:** session chính điều phối theo skill `plan-execution`; mỗi task giao agent domain theo `**Kind:**`:
  agent `backend-implementer`, agent `frontend-implementer` rồi agent `frontend-test-writer`, agent
  `frontend-data-integrator`, agent `frontend-e2e-test-writer`; review từng task bởi agent `backend-reviewer` hoặc
  agent `frontend-reviewer` (chỉ phía có đụng; task cỡ Nhỏ theo mục "Cỡ task và review từng task" của `task-loop.md` bỏ bước này);
  sau mọi task, lượt kiểm giao diện thật theo skill `frontend-manual-check` (chỉ khi phạm vi có FE có màn hình)
- **Đầu vào:** `plan.md` đã duyệt (cỡ "thay đổi nhỏ": không có `plan.md`, brief là `requirement.md`) + `requirement.md`
  (acceptance criteria từ Bước 3) + contract (nếu có) + `design.md`/`tasks.md` (nếu có) + baseline Bước 1 + bảng ứng
  viên e2e đã duyệt ở G1 (Bước 3; đây là duyệt E2 của skill `frontend-e2e-testing`; agent không trình lại)
- **Hành động:** chạy `plan-execution` (mục "Quy trình" 1–2, giao thức trong `task-loop.md` của skill đó; chưa nạp skill ở Bước 1 thì gọi nó bằng công cụ gọi skill trước task đầu tiên), với mọi cỡ việc kể cả "thay đổi nhỏ": trước Task 1 `plan-execution` hỏi thẻ Cách thực thi cho mọi plan, chia part hay không (trừ các trường hợp không hỏi ở bước 1 của `SKILL.md`), rồi dòng `Task <n>: start` ghi trước khi giao agent, mỗi vòng sửa có re-review do agent reviewer làm. Chuẩn bị ledger
  `<gốc repo chính>/.aip/runs/<request>/<part>/progress.md` (đã có thì làm tiếp từ task chưa `complete`, không làm lại task đã
  xong). Mỗi task theo thứ tự: ghi BASE → cắt brief → giao agent theo `**Kind:**` (chuỗi agent do
  `engineering-plan-writing` định nghĩa): `BE` → `backend-implementer`
  (TDD `có` thì viết test đỏ trước rồi code và báo `tdd`);
  `FE-UI` → `frontend-implementer` rồi `frontend-test-writer` viết test trong cùng task; `FE-INT` →
  `frontend-data-integrator` (sau `FE-UI`; type sinh từ contract, data hook đúng tầng, đủ 4 trạng thái); `E2E` →
  `frontend-e2e-test-writer` cho AC luồng UI đầu-cuối trong bảng ứng viên e2e (3–5 luồng, mỗi test map 1 AC, chạy
  `--repeat-each=3`); `DOCS` → `general-purpose` (`model: haiku`); `TOOLING` → session chính tự làm. Plan không chứa task `CT`/`DB` (đã xử lý ở Bước 2–3: contract chốt ở
  Bước 3, đổi schema đã dừng ở Bước 2 sang `data-db-migration`). Session chính kiểm `agent_result`, tự chạy test hẹp, rồi commit theo task qua `git-workflow` không dừng (agent
  không commit). Task cỡ Nhỏ (mục "Cỡ task và review từng task" của `task-loop.md`: `FE-UI`/`TOOLING`, không TDD, tối đa 5 file production, không đường dẫn nhạy cảm) bỏ task review và vòng sửa, chỉ chịu review cuối; mọi task khác review như sau. Task review: reviewer chế độ `task-review` (`model: sonnet`; task `DOCS`: `haiku`) trả `spec_verdict` + finding, không chạy lại suite. Finding
  `blocker`/`major` trong phạm vi hoặc `spec_verdict` khác `compliant` vào vòng sửa (finding ngoài AC xếp theo mục "Nhận review" của `task-loop.md` trong `plan-execution`), tối đa 3 vòng mỗi task (vòng 3 agent mới chạy
  opus; mỗi vòng một re-review có phạm vi); hết vòng còn finding thì session chính phán và ghi `Ruling:`, thuộc loại dừng
  của `plan-execution` thì hỏi người dùng. Task xong ghi `Task <n>: complete` vào ledger. Cỡ "thay đổi nhỏ": brief là
  `requirement.md`, kind lấy theo phạm vi đã chốt ở Bước 2 (backend → `BE`; frontend → `FE-UI`, thêm `FE-INT` khi nối
  API thật); phạm vi backend hoặc frontend chạy một task duy nhất, task id `1`; phạm vi fullstack chạy hai task, `1` là
  `BE` rồi `2` là phía FE. Có `tasks.md` từ Bước 3 → đọc `references/task-breakdown.md`, mục Bước 5. Request chia part (`## Bảng part`) → chạy theo mục "Chế độ part" của `task-loop.md` trong skill `plan-execution` (plan gốc trước, part theo phụ thuộc; trước Task 1 hỏi thẻ Cách thực thi, trước mỗi nhóm Song song hỏi cách chạy part; khoá `planRunner`/`partRunner` của `autonomy.mjs` chỉ đặt lựa chọn đứng đầu, không bỏ câu hỏi).
  **Kiểm giao diện thật** (một lần, sau khi mọi task `complete` và trước Bước 6): áp dụng khi phạm vi `frontend` hoặc `fullstack` và có ít nhất một AC kiểm được trên màn hình; phạm vi có FE mà không có AC như vậy thì ghi `bỏ qua kiểm giao diện: <lý do>` vào ledger và Evidence; phạm vi chỉ backend không cần dòng nào. Request chia part: lượt kiểm chạy sau khi mọi part `merged <hash>` hoặc `bỏ`, `<part>` là `root`.
  Session chính giao một subagent (`general-purpose`, `model: sonnet`) nạp skill `frontend-manual-check` ở chế độ nhúng (không chờ duyệt runbook thêm, vì AC đã duyệt ở G1) kèm danh sách AC, đường dẫn mockup hoặc thiết kế (nếu có), lệnh dựng môi trường local/test theo README hoặc `project-knowledge/`, và đường dẫn ghi.
  Subagent lập runbook từ các AC có UI, chạy walkthrough, chụp ảnh từng trạng thái loading, rỗng, lỗi, thành công, đối chiếu mockup, thử `Tab` sau mỗi lần tải lại hoặc đổi nội dung tại chỗ, rồi ghi `docs/requests/<ngày>-<slug>/ui-check.md` (runbook, kết quả, bảng `## Đối chiếu mockup`); ảnh lưu ở `.aip/runs/<request>/<part>/ui-check/` (ngoài git) tính từ gốc repo chính: session chính truyền đường dẫn tuyệt đối cho subagent, vì trong worktree `.aip/` không bị git bỏ qua (chỉ gốc repo chính có `.aip/.gitignore`).
  Không có công cụ trình duyệt hoặc không dựng được môi trường thì lượt vẫn ghi `ui-check.md` với dòng `Trạng thái: not_run — <lý do>` (các bước `chưa kiểm`) và ghi `not_run` kèm `reason` vào `remaining_risks`, không chặn Bước 6 và không hỏi người dùng. Không có tool subagent thì session chính tự chạy theo skill.
  Session chính commit `ui-check.md` trên `feature/<slug>` qua `git-workflow`; subagent không commit và không sửa code.
- **Ràng buộc:** chỉ sửa file trong `**Files:**` của task; không giả lập data ẩn; không sửa code production để "cho test
  xanh", không xoá hay nới test, không viết test phụ thuộc thứ tự/thời gian thực/mạng thật; integrator không sửa
  `docs/contracts/` — lệch contract thì dừng, quay lại Bước 3; integrator chưa có codegen/thư viện data → dừng, đề
  xuất, chờ người dùng chọn; không viết tay type trùng contract; không gọi `fetch`/`axios` trong component; e2e chỉ chạy
  trên môi trường local/test — thiếu BE/DB test thì agent trả `not_run` + lý do, không tự dựng hạ tầng; không chạy full
  suite ở từng task; agent không commit, không push, không gọi agent khác (ngoại lệ: subagent part của nhóm Song song chọn Subagent tự commit trên nhánh part theo `inline.md`); lượt kiểm giao diện thật chỉ chạy trên host local/test, không tự cài Playwright, không sửa code, chỉ ghi `ui-check.md` và thư mục ảnh (ngoại lệ duy nhất ngoài `**Files:**` của task) và theo luật an toàn L1–L6 của `frontend-manual-check`.
- **Đầu ra:** code + test của từng task, mỗi task ≥ 1 commit trên nhánh `feature/`, ledger cập nhật; có part thì Bảng part cập nhật (mọi part `merged <hash>` hoặc `bỏ`); phạm vi `frontend`/`fullstack` có màn hình: `ui-check.md` (hoặc dòng bỏ qua kiểm giao diện).
- **Gate:** mọi task có dòng `Task <n>: complete` kèm evidence test (lệnh + exit code); có part thì mọi part `merged <hash>` hoặc `bỏ` trong Bảng part; mỗi acceptance criterion ≥ 1 test
  (e2e `not_run` vì thiếu môi trường là hợp lệ, ghi vào `remaining_risks`); task TDD `có` có `tdd.red` và `tdd.green`; không
  còn finding `blocker` mở mà chưa có `Ruling:`; build/`tsc`/lint của phía có đụng xanh; task `FE-INT`: type khớp contract; mọi file đổi của task nằm trong
  `**Files:**`; so với trạng thái ghi lại
  ở đầu bước test (`git status --porcelain` trước lượt của `frontend-test-writer` hoặc `frontend-e2e-test-writer`), các
  file thay đổi hoặc mới trong lượt đó (`git diff --name-only` và `git ls-files --others --exclude-standard`) chỉ gồm
  file test (và fixture/mock của test; e2e: thư mục `e2e/`, `playwright.config.*`, dòng `.gitignore` cho thư mục
  auth/output của Playwright (vd `e2e/.auth/` và thư mục report/kết quả theo config); `package.json` + lockfile CHỈ khi
  người dùng đã duyệt (E-r7: thêm `@playwright/test`; thêm script chạy e2e cũng cần duyệt như E-r7)); phạm vi `frontend`/`fullstack` có màn hình thì có `ui-check.md` (khi `not_run`: dòng `Trạng thái: not_run — <lý do>` và `not_run` kèm `reason` trong `remaining_risks`, không chặn Bước 6), hoặc dòng bỏ qua kiểm giao diện kèm lý do.
- **Khi fail:** `agent_result` hỏng → giao lại cho chính agent đó, tối đa 2 lần rồi hỏi người dùng; build/test đỏ hoặc
  finding review → vòng sửa của task, tối đa 3 vòng rồi `Ruling:` (không xoá/nới test); agent trả `blocked` kèm
  `questions[]` → session chính thử trả lời từ spec/plan trước, chỉ hỏi người dùng khi thuộc loại dừng; contract lệch khi
  nối data → quay lại Bước 3; integrator trả `blocked` vì chưa có codegen/thư viện data → hỏi người dùng chọn, gọi lại;
  plan hỏng đến mức mọi hướng đều là đoán → hỏi người dùng; không có công cụ trình duyệt hoặc không dựng được môi trường khi kiểm giao diện thật → ghi `ui-check.md` với `Trạng thái: not_run — <lý do>` và `not_run` kèm `reason` vào `remaining_risks`, không dừng.
- **Evidence:** ledger `.aip/runs/<request>/<part>/progress.md` (các dòng `Task <n>: complete` và `Ruling:`) + `git log` commit theo task; lệnh
  build (`mvn compile`/`npm run build`/`tsc --noEmit` …) + exit code 0; task `FE-INT`: bằng chứng type sinh từ contract;
  lệnh test + exit code + số liệu (`X tests, X passed`); task TDD `có`: `tdd.red`/`tdd.green`; e2e: lệnh Playwright + kết quả hoặc
  `not_run` + lý do; report của integrator (endpoint ↔ hook ↔ container) khi fullstack có contract; danh sách file thay
  đổi hoặc mới của lượt test so với trạng thái đầu bước; kiểm giao diện thật: đường dẫn `ui-check.md` kèm tổng PASS/FAIL/SKIP (khi `not_run`: dòng `Trạng thái: not_run — <lý do>` kèm `reason` trong `remaining_risks`), hoặc dòng bỏ qua kèm lý do.

### Bước 6 — Review cuối

- **Thực hiện:** agent `backend-reviewer` ∥ agent `frontend-reviewer` (chỉ phía có đụng; reviewer chạy `model: opus`) ∥ agent
  `engineering-quality-auditor` (model mặc định). Diff toàn nhánh không chạm backend hay frontend thì `general-purpose`
  `model: opus` thay hai reviewer đó.
- **Đầu vào:** toàn nhánh `MERGE_BASE..HEAD` (gom bằng `plan-execution` `scripts/review-package.mjs <MERGE_BASE> <HEAD> --plan <plan.md>`), Review Focus
  của `plan.md`, các dòng `Ruling:` (gom bằng `plan-execution` `scripts/ledger.mjs <plan.md> --rulings`, kèm cờ và lệnh chạy lại) và `minor (deferred)` trong ledger, contract (nếu có), `ui-check.md` của Bước 5 (nếu có)
- **Hành động:** theo mẫu `final-review.md` của `plan-execution`: reviewer tìm lỗi mà review từng task không
  thấy (tích hợp giữa các task, interface lệch tên/kiểu, hồi quy, phần plan hứa mà không ai làm, từng mục Review Focus
  có test phủ thật không) và xét từng `Ruling:` (đối chiếu lý do với code, chạy lại lệnh `chạy lại:` chỉ đọc); `engineering-quality-auditor` chạy quality/security gate (chỉ ở bước
  này, không chạy theo task); validate lại từng finding (đọc `file:line`, loại finding không tái lập được). Phạm vi có
  API (Bước 3 có contract): reviewer đối chiếu endpoint/DTO thực tế với contract (thiếu/thừa field, kiểu sai, endpoint
  lệch — drift contract↔code); auditor kiểm authorization của endpoint mới/đổi (kiểm quyền theo vai trò/chủ sở hữu tài
  nguyên, không lộ dữ liệu người khác) và input validation (ràng buộc schema contract được thực thi ở server). Sau đó
  đúng một lần sửa cho toàn bộ finding `blocker`/`major` trong phạm vi (một dispatch, `model: opus`) và một re-review có phạm vi; không
  có làn sửa thứ hai. Có `ui-check.md`: reviewer frontend đọc từng FAIL và xếp severity theo thang của `frontend-code-review` (walkthrough chỉ gán PASS hoặc FAIL); FAIL `blocker`/`major` trong phạm vi vào đúng một lần sửa nêu trên; sau lượt sửa đó chạy lại các bước FAIL đó đúng một lần (tối đa một lần, cùng cách chạy như Bước 5) và ghi kết quả vào Evidence. FAIL còn lại sau lần chạy lại thì ghi vào `remaining_risks` để trình ở Bước 7 (G3); vòng quay lại Bước 5 vì finding khác không chạy lại lượt kiểm.
- **Ràng buộc:** reviewer và auditor chỉ đọc, không tự sửa code; mọi finding phải có `file:line` + evidence quan sát
  được; không lặp lại vòng sửa — phần còn lại trình người dùng ở Bước 7.
- **Đầu ra:** danh sách finding theo severity (contract đầu ra, `core:principles`), `ruling_review[]`, kết quả re-review.
- **Gate:** 0 finding `blocker` trong phạm vi; có contract thì 0 drift contract↔code; finding `major` đã sửa, hoặc ghi vào
  `remaining_risks`/`Ruling:` để người dùng quyết ở Bước 7; `blocker`/`major` ngoài AC đã có `Ruling:` cũng trình ở Bước 7 (G3).
- **Khi fail:** còn finding `blocker` trong phạm vi sau một lần sửa và một re-review → quay lại Bước 5 thêm task sửa, tối đa 2 lần rồi
  hỏi người dùng; drift mà lỗi nằm ở contract → quay lại Bước 3; `Ruling:` hay finding chạm loại dừng của
  `plan-execution` (không đảo ngược, bảo mật, tác động ngoài repo, schema DB, đổi AC đã duyệt) → hỏi người dùng.
- **Evidence:** danh sách finding (severity/category/location/evidence/confidence) + số finding còn lại sau lượt sửa;
  `ruling_review[]`; có contract: bảng đối chiếu contract↔code; có `ui-check.md`: kết quả chạy lại các bước FAIL.

### Bước 7 — Kết thúc nhánh ⏸

- **Thực hiện:** session chính, theo skill `plan-execution` (`finish.md` của skill đó) và skill `git-workflow`
- **Đầu vào:** nhánh đã qua review cuối + ledger + mục `## Ảnh hưởng spec` của `design.md`
- **Hành động:** theo `finish.md` (của `plan-execution`): cập nhật docs bị ảnh hưởng (README/API docs/ADR/`project-knowledge/`); cập nhật spec
  sống `docs/specs/<capability>/spec.md` theo `## Ảnh hưởng spec` (không ảnh hưởng thì ghi lý do); chạy
  `node <thư mục skill artifact-templates>/scripts/check-request.mjs docs/requests/<ngày>-<slug>/` (kèm `--base <nhánh
  gốc>` để W7 chỉ tính test thêm trong nhánh và W13 kiểm spec sống); bump version/lock theo quy ước dự án nếu cần; chạy full suite của mọi component bị chạm và
  component phụ thuộc, một lần; gom mọi dòng `Ruling:` vào `rulings` (Ruling review cuối gắn nhãn cần người dùng quyết thì nêu riêng trong thẻ G3, kèm lý do); trình diff cả nhánh (G3) để người dùng duyệt, cùng tên nhánh gốc đề xuất (nhiều ứng viên thì hỏi chọn ngay trong tin nhắn G3). Khoá `mergeLocal` bật thì bản trình G3 nêu nhánh gốc và hai commit sẽ tạo, duyệt rõ G3 là
  đồng ý merge local, push/PR hỏi riêng một lần sau merge local; thiếu khoá thì đưa
  đúng 3 lựa chọn ngay trong câu hỏi G3: merge local / push + PR / giữ nguyên (mặc định), chọn push + PR là đồng ý push, không hỏi lại. Merge local (theo khoá hoặc lựa chọn tay) dùng chung một cơ chế: cây sạch, kiểm `git merge-base --is-ancestor` trước checkout (đã là tổ tiên của nhánh gốc → lỗi chặn, không merge, không commit rỗng), checkout nhánh gốc thất bại → lỗi chặn (không merge, không `--abort`, không dọn), `git merge --no-ff --no-commit`; git từ chối bắt đầu (không `MERGE_HEAD`) → lỗi chặn, không `--abort`; có `MERGE_HEAD`: full suite trên cây đã merge, xanh mới commit merge, đỏ hoặc conflict thì `git merge --abort`; rồi một commit docs đặt `merged` và xoá plan trên nhánh gốc, rồi dọn theo `cleanup`, xem `finish.md`. Ghi `Plan: complete` vào ledger sau khi việc của lựa
  chọn xong.
- **Ràng buộc:** G3 hỏi theo tài liệu `ask-user.md` của skill `plan-execution` (mục Tham chiếu của skill đó; bản cài plugin: `core:plan-execution`) (mở diff cả nhánh ở pane diff rồi hỏi bằng lựa chọn); không sửa vùng managed block của `AGENTS.md`/`CLAUDE.md`; không merge, không push khi người dùng chưa
  chọn (không trả lời → giữ nguyên; `mergeLocal: true` đã là chọn merge local, không khoá nào bật push) và không push lên nhánh protected; không xoá nhánh, amend, squash hay force-push khi
  chưa được xác nhận (ngoại lệ: `cleanup: true` chỉ xoá nhánh đã là tổ tiên của nhánh gốc, theo `finish.md`); không đưa G3 hay 3 lựa chọn khi full suite còn đỏ; không xoá `**Files:**` hay test để tắt cảnh báo của
  `check-request.mjs`.
- **Đầu ra:** docs và spec sống cập nhật (hoặc ghi "không ảnh hưởng"), output `check-request.mjs`, kết quả full suite,
  `rulings`, lựa chọn của người dùng cùng việc đã làm theo lựa chọn đó.
- **Gate:** docs/spec sống đã cập nhật hoặc ghi "không ảnh hưởng"; `check-request.mjs` không còn cảnh báo chưa xử lý;
  full suite xanh; người dùng đã duyệt diff cả nhánh (G3) và chọn một trong 3 lựa chọn (hoặc `mergeLocal: true` đã gồm lựa chọn merge local).
- **Khi fail:** full suite đỏ → dừng, sửa trong phạm vi plan rồi chạy lại, tối đa 2 lần, vẫn đỏ → báo `blocked`; không xác định được docs
  nào bị ảnh hưởng → hỏi lại người dùng; người dùng yêu cầu sửa thêm sau khi xem diff → quay lại Bước 5, tối đa 2 lần
  rồi hỏi người dùng.
- **Evidence:** output `check-request.mjs` (số cảnh báo); lệnh full suite + exit code + số liệu; danh sách file docs và
  spec sống đã sửa, hoặc dòng "không ảnh hưởng"; dòng `Plan: complete` trong ledger; lựa chọn của người dùng + hash commit
  đầu/cuối (hoặc đường dẫn PR).

## Checkpoint

Một request chỉ dừng chờ người dùng ở ba cổng cố định: G1 duyệt tài liệu (Bước 3), G2 duyệt plan (Bước 4), G3 duyệt diff cả nhánh (Bước 7); thiếu khoá `mergeLocal` thì push + PR là lựa chọn 2 của chính câu hỏi G3, còn `mergeLocal: true` thì câu hỏi push/PR đứng riêng một lần sau merge local. Ngoài ba cổng và câu push chỉ còn Bước 2 (khi còn câu làm rõ, một tin nhắn gom), cổng ⏸ của `frontend-ui-inventory` ở đầu Bước 3 (khi người dùng đã đồng ý ở tin gom), thẻ Cách thực thi trước Task 1 và câu hỏi cách chạy part trước mỗi nhóm Song song (Bước 5; khoá chỉ đặt lựa chọn đứng đầu) và 6 loại dừng của `plan-execution`.

| Sau bước | Người duyệt xem gì | Chỉ đi tiếp khi |
|---|---|---|
| 2 (làm rõ, không phải cổng) | Một tin nhắn gom mọi câu hỏi làm rõ, kèm tóm tắt hướng/cỡ việc/phạm vi/bảng e2e/quyết định tách task | Người dùng trả lời tin nhắn gom (hoặc không còn câu cần hỏi); bỏ qua phần hỏi thì các quyết định của agent được nêu nổi bật |
| 3 (G1) | Hướng đã chọn (kèm hướng bị loại) + cỡ việc + phạm vi BE/FE/fullstack + bảng ứng viên e2e (nếu có); `requirement.md` (+ `design.md` cỡ dự án) + kết quả builder check; contract OpenAPI (nếu có) hoặc ghi chú "không có API"; ADR (nếu có) | Người dùng xác nhận hướng, cỡ việc (và bảng e2e, tính là duyệt E2), tài liệu, contract/ADR, hoặc đồng ý không cần |
| 4 (G2) | `plan.md` gốc (nếu có) và `parts/*/plan.md` + output `check-request.mjs` (+ `check-partition.mjs` khi có part) + bảng task kèm `**Ước lượng:**` từng task và tổng ước lượng tới G3 (cỡ dự án; cỡ "thay đổi nhỏ" bỏ qua bước này) | Người dùng duyệt plan; `check-request.mjs` không còn cảnh báo ngoài W9 và W11 của `thêm`; `check-partition.mjs` không còn cảnh báo (hoặc nhóm bị báo chạy tuần tự) |
| 7 (G3) | Diff cả nhánh (code + test + docs) + `rulings` + finding `major` còn lại trong `remaining_risks` + kết quả full suite | Người dùng duyệt diff cả nhánh, chấp nhận các `Ruling:`/`major` còn lại; có `mergeLocal: true` thì đó là đồng ý merge local, không thì chọn một trong 3 lựa chọn |

Giữa G2 và G3 (Bước 5–6) chạy liên tục, không hỏi người dùng ngoài 6 loại dừng của `plan-execution` và thẻ Cách thực thi cùng câu hỏi cách chạy part (khoá chỉ đặt lựa chọn đứng đầu), còn câu hỏi chỉ ở G1, G2, G3, câu hỏi push, thẻ Cách thực thi, câu hỏi cách chạy part, loại dừng hoặc lỗi chặn (định nghĩa ở mục "Báo cáo" của `task-loop.md` trong skill `plan-execution`). Người dùng vẫn thấy tiến độ tổng thể theo mục "Báo tiến độ" của `task-loop.md`: danh sách task của công cụ đăng đủ mọi task trước Task 1, mỗi task xong có một dòng tiến độ (task n/N, đã chạy, còn lại theo ước lượng) không chờ trả lời. Session chính commit theo task trên nhánh `feature/` qua `core:git-workflow` không dừng; merge, push,
tag chỉ sau lựa chọn của người dùng ở Bước 7 (`mergeLocal: true` đã là chọn merge local; không khoá nào bật push); ngoại lệ: `merge --no-ff` nhánh part vào `feature/<slug>` đã được người dùng đồng ý bằng câu trả lời Subagent hoặc Phiên riêng trước nhóm Song song (Bước 5) là merge local, không chờ Bước 7; agent không tự commit (ngoại lệ: subagent part theo `inline.md`).

## Xử lý lỗi & rollback

Supervisor (session chính) kiểm `agent_result` của worker và giới hạn retry theo contract đầu ra (`core:principles`).

| Tình huống | Hành động |
|---|---|
| Baseline đỏ (Bước 1) | Dừng `blocked`, không tiếp tục trên baseline đỏ; đề xuất workflow-bugfix (bugfix: báo người dùng) |
| Build/test đỏ hoặc finding review trong một task (Bước 5) | Vòng sửa của task: tối đa 3 vòng, vòng 3 agent mới chạy opus, rồi `Ruling:`; không xoá/nới test |
| `agent_result` hỏng (Bước 5) | Giao lại cho chính agent đó, tối đa 2 lần rồi hỏi người dùng |
| Yêu cầu mơ hồ (Bước 2–3) | Dừng, gom mọi câu hỏi vào một tin nhắn rồi hỏi người dùng (cả Bước 2 lẫn builder check) |
| Việc rõ và nhỏ (Bước 2) | Không chạy workflow; làm thẳng và báo người dùng |
| `check-request.mjs` còn cảnh báo ngoài W9 và W11 của `thêm` (Bước 4) | Sửa `plan.md`; lỗi ở tài liệu → quay lại Bước 3, tối đa 2 lần rồi hỏi người dùng |
| Finding `blocker` trong phạm vi sau review cuối (Bước 6; ngoài AC đã có `Ruling:` thì trình ở Bước 7) | Một lần sửa + một re-review; vẫn còn → quay lại Bước 5, tối đa 2 lần rồi hỏi người dùng |
| Full suite đỏ (Bước 7) | Dừng, không đưa G3 hay 3 lựa chọn (và không merge dù `mergeLocal: true`); sửa trong phạm vi plan rồi chạy lại, tối đa 2 lần, vẫn đỏ → báo `blocked` |
| Merge local (theo khoá `mergeLocal` hoặc lựa chọn tay): cây bẩn, nhánh feature đã là tổ tiên của nhánh gốc, checkout nhánh gốc thất bại, git từ chối bắt đầu merge, conflict hoặc suite đỏ trên cây đã merge (Bước 7) | Lỗi chặn: cây bẩn thì không checkout; checkout nhánh gốc thất bại (vd worktree khác giữ nhánh gốc) thì không `git merge`, không `--abort`, không dọn, báo tên nhánh gốc và nơi giữ nó (`git worktree list`), người dùng merge ở worktree đó hoặc chọn nhánh gốc khác; tổ tiên thì không merge, không commit rỗng, người dùng quyết `merged` và xoá plan; git từ chối bắt đầu thì không `--abort` (không có merge để abort); conflict hoặc đỏ khi có `MERGE_HEAD` thì `git merge --abort` (nhánh gốc giữ nguyên); dừng, báo người dùng, không dọn |
| Không có công cụ trình duyệt hoặc không dựng được môi trường khi kiểm giao diện thật (Bước 5) | Ghi `ui-check.md` với `Trạng thái: not_run — <lý do>` và `not_run` kèm `reason` vào `remaining_risks`, không dừng, không hỏi; tiếp Bước 6 |
| Phạm vi có đổi schema DB (Bước 2) | Dừng, đề xuất chạy skill `data-db-migration` trước rồi quay lại feature |

Khi gặp tình huống lỗi theo bước mà bảng trên chưa nêu → đọc `references/error-matrix.md` (trường Khi fail của bước vẫn là nguồn chính).

- **Điều kiện dừng:** acceptance criteria không đo được sau khi hỏi lại; finding `blocker` không sửa được trong
  phạm vi feature; việc thuộc loại dừng của `plan-execution`; người dùng không duyệt diff cả nhánh.
- **Rollback:** các task đã commit trên nhánh `feature/`; người dùng huỷ giữa chừng thì bỏ commit hoặc nhánh bằng thao
  tác git thủ công của họ (workflow không tự `reset --hard`, không xoá nhánh, không amend hay squash khi chưa được xác
  nhận; ngoại lệ: `cleanup: true` xoá nhánh đã merge theo `finish.md`). Chưa duyệt G3 (hoặc chưa chọn ở Bước 7) thì không có merge vào nhánh gốc hay push nào để hoàn tác; merge local (theo khoá `mergeLocal` hoặc lựa chọn tay) gặp conflict hoặc suite đỏ khi đã có `MERGE_HEAD` thì đã được `git merge --abort` nên nhánh gốc không đổi; git từ chối bắt đầu merge, checkout nhánh gốc thất bại hoặc nhánh feature đã là tổ tiên thì không có commit merge nào để hoàn tác; merge part vào `feature/<slug>` (nếu có) hoàn tác bằng thao tác git thủ công của người dùng.

## Definition of Done

- [ ] Baseline build/test đã đo, số mốc đã ghi — evidence: Bước 1
- [ ] Hướng, cỡ việc và phạm vi có xác nhận người dùng (hoặc quyết định của agent nêu rõ khi bỏ qua phần hỏi) — evidence: Bước 2
- [ ] Acceptance criteria đo được, builder check xong, người dùng duyệt tài liệu; contract OpenAPI hợp lệ hoặc ghi rõ
  không có API / không có contract vì cỡ thay đổi nhỏ — evidence: Bước 3
- [ ] `plan.md` gốc (nếu có) và `parts/*/plan.md` (nếu có part) qua `check-request.mjs` (chỉ còn W9 hoặc W11 của `thêm`) và `check-partition.mjs`, và được duyệt, hoặc ghi rõ bỏ qua vì cỡ "thay đổi nhỏ" — evidence: Bước 4
- [ ] Mọi task `complete` trong ledger (có part thì mọi part `merged <hash>` hoặc `bỏ`), mỗi task có commit và đã qua task review (task cỡ Nhỏ chỉ chịu review cuối, theo mục "Cỡ task và review từng task" của `plan-execution`); build xanh cho phần backend/frontend có
  đụng — evidence: Bước 5
- [ ] Mỗi acceptance criterion có ≥1 test và toàn bộ test pass (e2e `not_run` vì thiếu môi trường BE/DB test là
  hợp lệ, ghi vào `remaining_risks`) — evidence: Bước 5
- [ ] Review cuối toàn nhánh: 0 `blocker` trong phạm vi; có contract: 0 drift contract↔code; có API: 0 `blocker` về
  authorization/input validation — evidence: Bước 6
- [ ] Docs và spec sống bị ảnh hưởng đã cập nhật hoặc ghi "không ảnh hưởng", `check-request.mjs` và full suite xanh;
  người dùng đã duyệt diff cả nhánh (G3) và chọn một trong 3 lựa chọn (hoặc `mergeLocal: true`) — evidence: Bước 7
- [ ] Phạm vi `frontend`/`fullstack` có màn hình: có `ui-check.md` (khi `not_run`: `Trạng thái: not_run — <lý do>` và `not_run` kèm `reason` trong `remaining_risks`), hoặc dòng bỏ qua kiểm giao diện kèm lý do — evidence: Bước 5
- [ ] Mọi gate có evidence `passed` (trừ e2e `not_run` có lý do trong `remaining_risks`)
- [ ] 0 finding `blocker` trong phạm vi (ngoài AC đã có `Ruling:` thì trình ở Bước 7)

## Report cuối

Trả về đúng khối sau; mục nào không chạy được ghi `status: not_run` kèm `reason`.

```yaml
workflow_result:
  workflow: workflow-feature
  status: completed        # completed | failed | blocked | misrouted
  summary: "<1–3 câu>"
  changes: { added: [], modified: [], deleted: [] }
  validation:
    - command: "<lệnh>"
      exit_code: 0
      status: passed       # passed | failed | not_run
      summary: "<số liệu>"
      reason: ""
  findings: []             # severity, category, location, evidence, impact, recommendation, confidence
  remaining_risks: []
  docs_updated: []
  next_actions: []
  rulings: []              # mọi dòng `Ruling:` đã ghi trong ledger; rỗng nếu không có
```
