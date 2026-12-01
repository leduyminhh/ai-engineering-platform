# Thiết kế: mục lục và reference một cấp cho file reference của skill
- Ngày: 2026-12-01
- Trạng thái: in-progress — nhánh claude/reference-toc-eab701
- Requirement: không có
## Vấn đề và lý do
Đợt chấm 2026-12-01 theo Anthropic Skill authoring best practices ghi hai lỗi cấu trúc ở `references/` của skill: file reference dài hơn 100 dòng thiếu mục lục (agent chỉ xem trước một phần file sẽ không biết file còn gì), và reference chỉ đến được qua một reference khác (agent có thể chỉ đọc một phần file trung gian, không tới file đích). Đây là request 3 của brief chung `2026-12-01-quality-score-improvements` (brief nằm ở nhánh `feature/eval-baseline`, commit `025080e1`, trạng thái approved, `route-đã-duyệt: workflow-feature`).

Đo lại trên nguồn ngày 2026-12-01 (script quét `core/skills/*/references/` và `plugins/*/skills/*/references/`): 183 file `.md` dưới `references/` của 54 skill; **29** file dài hơn 100 dòng, không file nào có mục lục (con số 28 của brief đo trên `build/claude`, nơi file draft `data-oltp-implement/references/schema-and-migration.md` nằm ở `drafts/`). Trong 183 file, **một** file không được `SKILL.md` nêu trực tiếp: `core/skills/plan-execution/references/task-size.md`, chỉ `task-loop.md` trỏ tới. Các link chéo khác giữa reference (khoảng 42 file) không phải lỗi vì đích của chúng đã có link từ `SKILL.md`.
## Quyết định đã chốt
Từ brief: chỉ đổi cấu trúc, không đổi nội dung hướng dẫn; thêm link trực tiếp từ `SKILL.md` cho reference lồng và giữ link chéo cũ dạng "xem thêm"; không chép nội dung giữa các file; thêm một contract test ở lớp thấp nhất; bump version và lock.

Quyết định của agent (chốt cùng design ở G1):
1. **Dạng mục lục.** Một mục `## Mục lục` đặt ngay trước H2 đầu tiên của file (sau phần mở đầu dưới H1), mỗi H2 còn lại một dòng `- <tiêu đề>` chép nguyên văn, đúng thứ tự, không link anchor. Anchor tiếng Việt có dấu dễ lệch giữa trình hiển thị, còn agent chỉ cần thấy danh sách mục.
2. **Hai template miễn.** `core/skills/artifact-templates/references/task.template.md` và `workflow.template.md` được chép nguyên ra project đích (skill `artifact-templates` bước 5 chỉ bỏ khối `<!-- artifact-template … -->`), nên thêm mục lục sẽ lọt vào artifact của người dùng. Nhận biết bằng khối `<!-- artifact-template` mở đầu; hai file giữ nguyên byte. Số file phải sửa là 27, không phải 28 hay 29.
3. **Reference lồng.** Thêm một dòng trỏ `references/task-size.md` vào mục `## Tham chiếu` của `core/skills/plan-execution/SKILL.md`; link trong `task-loop.md` giữ nguyên.
4. **Contract.** `test/contract/81-references.contract.mjs` đọc nguồn (không cần build) và kiểm hai bất biến; có fixture trong chính file để chứng minh checker bắt từng lỗi. Thông báo lỗi in ra khối mục lục mong đợi để người sửa chép vào. Khối code chỉ nhận hàng rào ba dấu backtick (repo không có hàng rào `~~~` trong `references/`). Mục lục so với H2 theo chuỗi nguyên văn sau khi bỏ khoảng trắng hai đầu. Chặn "quét ít": cây thật phải có ít nhất 150 file `.md` dưới `references/` và ít nhất 25 file dài hơn 100 dòng.
5. **Nêu thư mục cha là đủ.** `SKILL.md` nêu `references/<thư mục>/` thì mọi `.md` trong thư mục đó tính là trỏ trực tiếp: `project-knowledge/`, `java-spring/`, `python/`, `spring-boot/` là bộ file cùng loại được gọi như một khối, bắt nêu từng file chỉ lặp tên mà không giúp agent chọn đúng file.
6. **Version.** Bump patch cho `core`, `backend`, `data`, `engineering`, `frontend` (đều có file chiếu bị đổi); `ops` không đổi. Lock chốt ở task cuối.
7. **Không tách `tasks.md`.** Việc cơ học, chia task theo plugin ngay trong `plan.md`.
## Tiêu chí chấp nhận
- [ ] **AC1.1** — Given 27 file `references/**/*.md` dài hơn 100 dòng ngoài hai template When đọc từng file Then `## Mục lục` là H2 đầu tiên (ngoài khối code), liệt kê đủ mọi H2 sau nó theo thứ tự và nguyên văn.
- [ ] **AC1.2** — Given diff của 27 file đó so với `5b3eb3b2` When chạy `git diff --numstat` Then mỗi file có 0 dòng xoá và đúng `<số H2> + 3` dòng thêm (không đổi nội dung hướng dẫn).
- [ ] **AC1.3** — Given `task.template.md` và `workflow.template.md` When so với `5b3eb3b2` Then diff rỗng.
- [ ] **AC2.1** — Given `core/skills/plan-execution/SKILL.md` When đọc mục `## Tham chiếu` Then có link tới `references/task-size.md`, và `task-loop.md` vẫn trỏ tới `task-size.md`.
- [ ] **AC2.2** — Given mọi skill nguồn có `references/` When contract chạy Then mọi `.md` dưới `references/` được `SKILL.md` nêu đường dẫn của chính nó hoặc của thư mục cha.
- [ ] **AC3.1** — Given `81-references.contract.mjs` When chạy trên cây trước khi sửa nội dung Then đỏ (27 file thiếu mục lục và `task-size.md` không được trỏ), When chạy sau khi sửa Then xanh; fixture trong chính file đó đỏ nếu checker không bắt thiếu mục lục, mục lục thiếu H2, H2 nằm trong khối code bị tính nhầm, hoặc reference không được `SKILL.md` trỏ.
- [ ] **AC4.1** — Given nội dung chiếu đổi Then `core` 1.38.1 → 1.38.2, `backend` 1.16.1 → 1.16.2, `data` 1.8.0 → 1.8.1, `engineering` 2.17.3 → 2.17.4, `frontend` 1.18.3 → 1.18.4, và `plugins/_versions.lock.json` khớp build sau `npm run build` rồi `node cli/lib/versions.mjs --lock`.
- [ ] **AC4.2** — Given nhánh hoàn tất When chạy `node test/validate.mjs --build` Then chỉ còn đỏ `P4e AC1.3` (cấu hình `aip-gate.json` cục bộ ở checkout chính, đã biết); nếu `hook-copy-alias-brace AC3.4` (đo thời gian) đỏ trong lượt này thì chạy lại riêng bằng `node test/validate.mjs --only hook-copy-alias-brace` và phải xanh, không xanh thì báo là lỗi thật. Mọi suite còn lại của `npm test` (`install`, `wizard`, `managed-block`, `init`, `pack-guard`, `args`, `transcript-stats`, `transcript-usage`, `mode`, `eval-run`, `statusline`, `status`, `route`) exit 0.
## Thiết kế
Không đổi code CLI, hook hay script chiếu; chỉ đổi file nguồn `.md`, một contract test, năm `.manifest.json` và file lock.
1. **Contract** `81-references.contract.mjs`: quét `core/skills/*` và `plugins/*/skills/*` có `SKILL.md`.
   - Bất biến 1: file `.md` dưới `references/` dài hơn 100 dòng và không mở đầu bằng khối `<!-- artifact-template` thì có mục lục như quyết định 1. H2 trong khối code bị bỏ qua khi tìm H2.
   - Bất biến 2: mỗi `.md` dưới `references/` có chuỗi `references/<đường dẫn tương đối>` hoặc `references/<thư mục cha>/` trong `SKILL.md` của skill.
   - Một `ok` chặn nhầm lẫn "quét ít": số file quét lớn hơn mức kỳ vọng.
2. **Mục lục** cho 27 file bằng một script tạm ở scratchpad (không commit): chèn khối trước H2 đầu tiên; chia thành bốn lượt commit theo chủ sở hữu (core, backend + data, engineering, frontend).
3. **SKILL.md plan-execution**: một dòng trong `## Tham chiếu`.
4. **Manifest và lock**: bump từng manifest cùng lượt commit của chủ sở hữu; `npm run build` rồi `node cli/lib/versions.mjs --lock` ở task cuối.
## Ảnh hưởng spec
- skill-quality: thêm R6
## Ngoài phạm vi và anti-goal
- Không đụng `workflows/` (request 2), `evals/` (request 1), `plugins/frontend/agents/frontend-implementer.md` (request 4a), `description` của bất kỳ skill.
- Không đổi lời hướng dẫn trong reference, không thêm mục lục cho file ngắn hơn hoặc bằng 100 dòng, không sửa SKILL.md ngoài một dòng ở plan-execution, không đổi thứ tự hay tiêu đề H2 hiện có.
- Không thêm mục lục cho hai template artifact; không chuyển file reference thành cấp khác; không push, không merge vào master.
- Không sửa test `hook-copy-alias-brace AC3.4` (đo thời gian, đỏ ngẫu nhiên khi máy bận; ghi để request riêng nếu cần).
## Ràng buộc
Tiếng Việt có dấu, UTF-8 không BOM, LF. Header commit tiếng Anh, body tiếng Việt, không `Co-Authored-By`. Mỗi lệnh Bash một lần gọi. Bump version trong cùng lượt commit đổi nội dung chiếu.
## Kiểm thử
AC1.1, AC2.2, AC3.1: contract `81-references` (đỏ trước khi sửa, xanh sau, kèm fixture). AC1.2, AC1.3: `git diff --numstat` và `git diff --stat` ở review từng task và review cuối. AC2.1: contract (AC2.2 đỏ nếu `SKILL.md` không nêu `task-size.md`) và đọc diff để thấy `task-loop.md` giữ link. AC4.1, AC4.2: `node cli/lib/versions.mjs`, `node test/validate.mjs --build` và các suite liên quan.
Spike (2026-12-01): áp thử mục lục lên 27 file trong cây làm việc rồi chạy `node test/validate.mjs --build`: không pin hay contract nào về nội dung vỡ; chỉ đỏ `versions lock khớp build` (đúng dự kiến cho tới khi bump), `P4e AC1.3` và hai test thời gian của `hook-copy-alias-brace AC3.4`; đã hoàn lại cây làm việc.
## Để builder quyết
Câu chữ thông báo lỗi và tên biến của contract, miễn đúng AC3.1.
## Rủi ro và câu hỏi mở
- [Inference] Khi merge với request 1, 2, 4 sẽ đụng `plugins/_versions.lock.json`, các `.manifest.json` và có thể số R của `skill-quality`: bump và lock lại, đánh lại số R theo thứ tự merge.
- [Inference] Người sửa reference sau này phải cập nhật mục lục khi đổi H2; contract chủ ý đỏ lúc đó và in khối cần chép.
- Câu hỏi mở: không.
