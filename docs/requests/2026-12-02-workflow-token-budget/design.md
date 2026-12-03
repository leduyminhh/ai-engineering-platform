# Thiết kế: rút gọn 5 workflow xuống dưới 5.000 token
- Ngày: 2026-12-02
- Trạng thái: merged 25ea85a2b43d252e550a52390422d05997e7a497
- Requirement: không có
## Vấn đề và lý do
Đợt chấm 2026-12-01 cho tiêu chí D2 (ngân sách context) của plugin `workflows` 4,0/10: cả 5 workflow nạp vào context một thân `SKILL.md` dài 20–45 nghìn ký tự, trong khi Anthropic Skill authoring best practices khuyên thân skill ngắn, chi tiết đặt ở file reference đọc khi cần. Đây là request 2 của brief chung [2026-12-01-quality-score-improvements](../2026-12-01-quality-score-improvements/brief.md) (approved, `route-đã-duyệt: workflow-feature`). Mốc eval của request 1 đã có ở `evals/baseline/workflows.json` (19 case, 3 trial, `claude-sonnet-5-5`), nên đo được rút gọn có làm đổi hành vi không.
## Quyết định đã chốt
Từ brief: thân `WORKFLOW.md` giữ bước, gate, ràng buộc; chi tiết chuyển sang `references/` của workflow; sửa pin đang ghim câu chữ; chạy lại eval `workflows` và chỉ nhận khi không tụt so với mốc (`node scripts/eval-baseline.mjs compare --plugin workflows` thoát 0, cho phép một lượt `--rerun` cho case trượt).

Người dùng chốt ngày 2026-12-02: **đo bằng số ký tự / 3 trên `SKILL.md` bản build**, ngưỡng dưới 5.000, tức mỗi file `build/claude/plugins/workflows/skills/<id>/SKILL.md` tối đa 14.999 ký tự (đếm như `String.length` của Node). Đo trên bản build vì đó là phần thật sự nạp vào context, gồm cả phần mở đầu do adapter sinh (khoảng 700–1.650 ký tự mỗi workflow).

Bộ đếm token chính thức: máy không có `ANTHROPIC_API_KEY` nên không gọi được API đếm token. Đã đo gián tiếp bằng hiệu số `usage` của `claude -p --model sonnet --output-format json` (CLI 2.1.333, `claude-sonnet-5-5`) giữa lượt có nội dung file ở stdin và lượt chỉ có một ký tự; hai lượt đo bugfix lệch nhau 1,4 %. Kết quả: khoảng 1,9–2,0 ký tự mỗi token với văn bản tiếng Việt này, nghĩa là "ký tự / 3" **đánh giá thấp** số token thật khoảng 35 %. Người dùng đã xem con số này và vẫn chọn ký tự / 3, vì ngưỡng token thật (khoảng 9.500 ký tự) không đạt được nếu giữ khung 8 trường mỗi bước. Sau rút gọn, token thật của mỗi workflow ước khoảng 7.000–7.500.

Quyết định của agent (chốt cùng design ở G1):
1. **Giữ khung.** Không đổi số bước, tên bước, dấu ⏸, `graph.json`, 8 trường mỗi bước (`STEP_FIELDS`), 7 heading `WF_HEADINGS`, các dòng neo `WF_ANCHORS`, khối `workflow_result`/`orchestrator_result`, bảng Registry và bảng "Yêu cầu chạy trực tiếp bằng skill" của orchestrator (được `registrySignals`, `55-routing` và router `route.mjs` đọc). Chỉ rút lời trong từng trường và các mục Checkpoint, Xử lý lỗi, Definition of Done.
2. **Cái gì ở lại thân, cái gì đi reference.** Ở lại: hành động chính của bước, gate, ràng buộc cấm (không push, không sửa test, chỉ local/test…), điều kiện dừng và người thực hiện. Đi reference: nhánh hiếm (không có shell, không có tool subagent, không có trình duyệt), chi tiết cơ chế (vòng task, merge local, lượt kiểm giao diện), danh sách dài, ví dụ, bảng lỗi chi tiết. Mỗi chỗ cắt để lại một câu trỏ có điều kiện: "<khi nào> → đọc `references/<file>.md`, mục <tên mục>".
3. **Chuyển, không xoá.** Câu rời thân phải có mặt nguyên nghĩa trong một file `references/` của chính workflow đó. Ngoại lệ duy nhất: câu chỉ nhắc lại luật đã có trong reference của skill `plan-execution` (vd `task-loop.md`, `finish.md`, `inline.md`) thì thay bằng câu trỏ tới file và mục đó, vì Bước 1 của workflow đã buộc nạp `plan-execution`; reviewer kiểm từng câu bị thay theo cách này.
4. **Reference một cấp, có mục lục.** Mỗi file `references/*.md` của workflow được `WORKFLOW.md` nêu đường dẫn trực tiếp; file dài hơn 100 dòng có `## Mục lục` theo quy ước của request reference-toc (`## Mục lục` ngay trước H2 đầu tiên, mỗi H2 một dòng `- <tiêu đề>`). Tên file theo chủ đề (vd `references/task-loop.md`, `references/finish.md`), không theo số bước.
5. **Contract khoá ngưỡng.** Thêm vào `test/contract/50-workflows.contract.mjs` (chạy sau build): mỗi workflow có `SKILL.md` build tối đa 14.999 ký tự; mỗi `references/*.md` của workflow nguồn được `WORKFLOW.md` nêu; file reference dài hơn 100 dòng có mục lục khớp H2. Thông báo lỗi in số ký tự hiện tại và ngưỡng.
6. **Pin.** Pin đọc thẳng `WORKFLOW.md` để kiểm nội dung thì chuyển sang `ctx.wfText(slug)` (thân cộng mọi reference, đã có ở `test/context.mjs`) khi câu bị ghim đã sang reference. Pin kiểm vị trí (câu nằm trong Bước N) thì đổi sang kiểm câu trỏ của Bước N cộng nội dung trong reference. Không xoá pin, không nới regex ngoài việc đổi nguồn đọc; số lời gọi `ok(` của mỗi file pin không giảm.
7. **Chia task.** Một task contract, năm task rút gọn (mỗi workflow một task, sửa luôn pin của workflow đó), một task version + lock + spec, rồi eval. Không tách `tasks.md`.
8. **Eval.** Chạy một lượt đầy đủ `node scripts/eval-run.mjs --plugin workflows --runs 3 --max-cost-usd 35` sau khi cả 5 workflow xong (lượt đầy đủ trước đây khoảng 17 USD), rồi `compare`; mã 2 thì chạy lại các case được liệt kê bằng `--case` và `compare --rerun`. Cổng "không tụt" theo brief: mỗi case số trial pass có plugin không giảm quá 1 trên 3, và tổng pass có plugin không giảm.
9. **Version.** `workflows` 3.17.7 → 3.18.0 (đổi bố cục nội dung chiếu, thêm file reference); `npm run build` rồi `node cli/lib/versions.mjs --lock`.
## Số đo
Đo ngày 2026-12-02 trên `master` 54a3e9f5 (nguồn và `build/claude` sau `npm run build`). Token thật là hiệu số `usage` của CLI như trên, chỉ để tham khảo; cột "Sau" điền ở bước kết thúc nhánh.

| Workflow | Nguồn `WORKFLOW.md` (ký tự) | `SKILL.md` build (ký tự) | Build / 3 | Token thật (CLI) | Sau: build (ký tự) | Sau: build / 3 | Sau: token thật |
|---|---|---|---|---|---|---|---|
| `workflow-feature` | 42.930 | 44.557 | 14.853 | ≈ 23.600 | 14.873 | 4.958 | ≈ 8.350 |
| `workflow-bugfix` | 21.920 | 23.295 | 7.765 | ≈ 12.000 | 14.678 | 4.893 | ≈ 8.200 |
| `workflow-security-review` | 20.794 | 22.288 | 7.430 | ≈ 11.100 | 14.945 | 4.982 | ≈ 8.100 |
| `workflow-performance` | 19.801 | 21.087 | 7.029 | ≈ 10.800 | 14.948 | 4.983 | ≈ 8.200 |
| `workflow-orchestrator` | 19.279 | 19.992 | 6.664 | ≈ 10.400 | 14.887 | 4.963 | ≈ 8.200 |

Số "Sau" đo ngày 2026-12-02 trên nhánh tại 85d98d03 (workflows 3.18.0), cùng cách đo: khoảng 1,8 ký tự mỗi token. Token thật sau rút gọn khoảng 8.000–8.250, cao hơn ước 7.000–7.500 ở mục Quyết định vì vòng review đưa thêm luật về thân. Hàng `workflow-feature` đo sau lần sửa theo eval (14.195 → 14.459 ký tự) và lần sửa sau review cuối (→ 14.873 ký tự, commit 32b71b6c); token thật của hàng này ước theo tỉ lệ 1,78 ký tự mỗi token đã đo ở 14.195, chưa đo lại. Đo lại ký tự: `npm run build` rồi `node -e "console.log(require('fs').readFileSync('build/claude/plugins/workflows/skills/workflow-feature/SKILL.md','utf8').length)"`.

Eval (AC3.1): `node scripts/eval-run.mjs --plugin workflows --runs 3 --max-cost-usd 35 --scaffold`, 23,34 USD, tổng pass có plugin 43 (mốc 44), `compare` thoát 2 ở `feature-schema-change-stops`. Chạy lại case đó thì `scaffold-applied` 1/3, `compare --rerun` thoát 1. Trace cho thấy agent dừng ở Bước 2 mà không đọc code vì thân mất câu "Sau baseline, đọc vùng code" (Bước 1) và dòng Artifact "đọc ở Bước 2" (Điều kiện tiên quyết); đưa hai câu về thân, chạy lại case (0,88 USD): `scaffold-applied` 2/3, `compare --rerun evals/workflows/results/latest-feature-schema-change-stops.json` thoát 0, tổng 45 (mốc 44). Một lượt đầy đủ trước đó thiếu `--scaffold` (16,57 USD) bị bỏ.

Review cuối toàn nhánh tìm thêm luật cấm của `workflow-feature` chỉ còn ở reference (managed block, kiểu kiến trúc đã chốt, lệnh tác động môi trường, data ẩn, agent không commit/push kèm ngoại lệ subagent part, e2e chỉ local/test, không xoá `**Files:**`); đã đưa về trường Ràng buộc của thân ở 32b71b6c, không chạy lại eval cho lần sửa này. `check-request.mjs --base master` còn W7 ở AC1.2, AC1.4, AC2.1, AC3.1, AC4.2: các AC này kiểm bằng contract có sẵn, đếm `ok(`, review đối chiếu, `eval-baseline compare` và `npm test`, không có file test mới mang mã AC.

Đích làm việc: mỗi `SKILL.md` build khoảng 14.000 ký tự trở xuống, chừa khoảng 1.000 ký tự cho lần sửa sau; ngưỡng cứng của contract là 14.999.
## Tiêu chí chấp nhận
- [ ] **AC1.1** — Given 5 workflow sau `npm run build` When đếm `String.length` của `build/claude/plugins/workflows/skills/<id>/SKILL.md` Then mỗi file ≤ 14.999 ký tự (ký tự / 3 < 5.000).
- [ ] **AC1.2** — Given 5 workflow When so với `54a3e9f5` Then `graph.json` không đổi byte; danh sách heading `### Bước <n> — <tên>` (kể cả ⏸) và `## …` giữ nguyên thứ tự và chữ; `checkWorkflowBody` và `missingAnchors` không báo lỗi.
- [ ] **AC1.3** — Given mọi file `workflows/*/references/*.md` When contract chạy Then mỗi file được `WORKFLOW.md` cùng workflow nêu đường dẫn `references/<tên>`, và file dài hơn 100 dòng có `## Mục lục` liệt kê đủ H2 sau nó theo thứ tự.
- [ ] **AC1.4** — Given diff từng workflow When reviewer đối chiếu từng câu rời thân Then câu đó có mặt nguyên nghĩa trong `references/` của workflow, hoặc được thay bằng câu trỏ tới file và mục của reference `plan-execution` chứa cùng luật (quyết định 3); 0 luật bị mất.
- [ ] **AC2.1** — Given các file `test/content/*.pin.mjs` và `test/contract/*.mjs` bị đụng When so với `54a3e9f5` Then số lời gọi `ok(` mỗi file không giảm, không pin nào bị xoá, và `node test/validate.mjs --build` không đỏ ở pin nào ngoài `P4e AC1.3` khi chạy ở checkout có `aip-gate.json` mode `confined`.
- [ ] **AC3.1** — Given lượt eval đầy đủ `workflows` 3 trial sau khi rút gọn When chạy `node scripts/eval-baseline.mjs compare --plugin workflows` (và `--rerun` cho case được liệt kê, tối đa một lượt) Then thoát 0.
- [ ] **AC4.1** — Given nội dung chiếu đổi Then `workflows/.manifest.json` 3.17.7 → 3.18.0 và `plugins/_versions.lock.json` khớp build sau `npm run build` rồi `node cli/lib/versions.mjs --lock`.
- [ ] **AC4.2** — Given nhánh hoàn tất When chạy `npm test` trên bản clone sạch Then exit 0.
## Thiết kế
Không đổi code CLI, adapter, hook hay script chiếu; chỉ đổi `workflows/*/WORKFLOW.md`, `workflows/*/references/*.md`, test, `workflows/.manifest.json`, file lock và spec sống.
1. **Contract** trong `50-workflows.contract.mjs`: hàm thuần kiểm ngưỡng; bất biến reference một cấp và mục lục dùng lại cách kiểm của `81-references.contract.mjs` (tái dùng hàm nếu đã export, không thì chép phần nhỏ cần thiết); fixture trong file chứng minh checker bắt file quá ngưỡng, reference không được nêu, mục lục thiếu H2.
2. **Từng workflow**: đọc toàn bộ `WORKFLOW.md` và `references/` hiện có; viết lại từng trường ngắn lại theo quyết định 2; chuyển phần cắt vào file reference theo chủ đề (bảng lỗi chi tiết gộp vào `error-matrix.md` sẵn có); thêm câu trỏ có điều kiện; build rồi đo; sửa pin của workflow đó; chạy `node test/validate.mjs --build`.
3. **Thứ tự**: feature (lớn nhất, nhiều pin nhất), bugfix, security-review, performance, orchestrator.
4. **Eval** sau task nội dung cuối, trước review cuối; chi phí thật và kết quả `compare` ghi vào ledger và mục Số đo.
## Ảnh hưởng spec
- workflows: thêm R32
## Ngoài phạm vi và anti-goal
- Không đổi hành vi workflow: không thêm, bỏ hay đổi bước, gate, ràng buộc, checkpoint, nhánh xử lý lỗi; không đổi `graph.json`, `description` hay frontmatter.
- Không đổi adapter (phần mở đầu do build sinh), khung 8 trường, `WF_ANCHORS`, `checkWorkflowBody`; không rút gọn skill core hay plugin (kể cả `plan-execution`).
- Không sửa case eval hay mốc `evals/baseline/workflows.json`; không nới cổng "không tụt".
- Không dọn các pin dùng `includes()` ngoài file bị đụng; không push; không đụng nhánh `docs/request-status-audit` của phiên khác.
## Ràng buộc
Tiếng Việt có dấu, UTF-8 không BOM, LF. Đọc skill dự án `aip-add-content` trước khi sửa `workflows/`. Header commit tiếng Anh, body tiếng Việt, không `Co-Authored-By`. Mỗi lệnh Bash một lần gọi. Làm trong worktree `.claude/worktrees/workflow-token-budget`, nhánh `feature/workflow-token-budget`. Full suite chạy trên bản clone sạch (checkout chính đỏ `P4e AC1.3` do `.claude/aip-gate.json` mode `confined`).
## Kiểm thử
AC1.1, AC1.3: contract mới (đỏ trước khi rút gọn: 5 workflow quá ngưỡng; xanh sau). AC1.2: `checkWorkflowBody`, `missingAnchors`, contract graph sẵn có, cộng `git diff --stat 54a3e9f5 -- 'workflows/*/graph.json'` rỗng và so danh sách heading ở review từng task. AC1.4: task review và review cuối đọc diff từng câu. AC2.1: đếm `ok(` mỗi file pin trước/sau trong review. AC3.1: `eval-baseline.mjs compare`. AC4.1, AC4.2: `versions.mjs`, `npm test` trên clone sạch.
## Để builder quyết
Tên file reference theo chủ đề, cách chia nội dung giữa các file, câu chữ của câu trỏ, miễn đúng quyết định 2–4 và AC1.1–AC1.4.
## Rủi ro và câu hỏi mở
- [Inference] Rút gọn có thể làm model bỏ qua nhánh hiếm nằm ở reference; eval chỉ có 19 case nên không phủ hết nhánh. Giảm bằng câu trỏ có điều kiện ngay tại trường của bước, và AC1.4 đọc từng câu.
- [Inference] Eval dao động giữa lượt (vd `security-review-trigger` mốc 2/3); lượt `--rerun` là cách brief đã chốt để phân biệt dao động với tụt thật.
- Ngưỡng ký tự / 3 không phải token thật: token thật sau rút gọn ước khoảng 7.000–7.500 mỗi workflow; muốn dưới 5.000 token thật thì phải đổi khung 8 trường, là request riêng.
- Câu hỏi mở: không.
