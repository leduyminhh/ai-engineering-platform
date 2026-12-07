# Requirement: Vòng tiến hoá aip từ lỗi thật của các project

## Yêu cầu gốc
Cuối mỗi request đi hết `plan-execution` hoặc `workflow-bugfix`, aip PHẢI chạy một bước tự rà soát gồm năm bước, để người dùng xác nhận các lỗi của chính aip, và ghi kết quả vào `docs/requests/<request>/evol.jsonl` (đã commit cùng nhánh). Một skill dự án `aip-evolve` PHẢI đọc các `evol.jsonl` từ nhiều project, gom cụm lỗi, xếp hạng và đề xuất brief nâng cấp, mà không đưa dữ liệu thô của project vào repo aip.

## Bối cảnh
- Brief đã duyệt: [brief.md](brief.md); nguồn tham khảo: [research/standards.md](research/standards.md). Mọi quyết định trong brief (hướng A, năm bước, bảng phân loại ba nhóm MAST, vị trí `evol.jsonl`, hook chỉ nhắc, hai part) được giữ nguyên.
- Request chia hai part tuần tự: part 01 (R1, R2, R3, R6) là MVP có dữ liệu thật; part 02 (R4, R5) làm sau khi đã có vài `evol.jsonl` thật. Tab "Lỗi của aip" (R5) chỉ làm khi part 02 của `2026-12-07-request-closure-hygiene` đã merge.
- Phối hợp với `2026-12-07-request-closure-hygiene` (checkout chính, nhánh `feature/request-closure-hygiene`): phiên đó sở hữu W25–W27 và danh sách file được giữ (R6/W27) của nó; request này dùng cảnh báo từ W28. Cả hai bump `core/.manifest.json` và `plugins/_versions.lock.json`.
- `.aip/` bị git-ignore và aip cài trên nhiều máy, nên bản ghi nằm trong thư mục request; repo aip chỉ giữ số liệu tổng hợp.

## Ràng buộc
- Zero dependency, Node thuần, UTF-8 không BOM, LF; văn bản cho người đọc bằng tiếng Việt có dấu.
- Không ghi `evol.jsonl` khi người dùng chưa xác nhận; bước tự rà soát không chặn merge khi người dùng chọn bỏ qua.
- Không có chuẩn chung cho bản ghi sự cố của agent; số liệu trong `research/standards.md` lấy từ trích đoạn tìm kiếm, chưa kiểm.
- Hook mới không chặn phiên: lỗi nội bộ thì im lặng (fail-open).
- Giữ nguyên: nhánh chặn của `gate-stop.mjs` (sửa code mà chưa chạy test), nội dung `SessionStart`, cảnh báo W1–W24 của `check-request.mjs`, 9 bước của `workflow-bugfix` và `graph.json`, cách merge local của `finish.md` khi người dùng bỏ qua tự rà soát.

## Tiêu chí chấp nhận

### R1 — Bước tự rà soát cuối workflow (part 01)
- [ ] **AC1.1** — Given `finish.md` của `plan-execution` và `workflows/bugfix/WORKFLOW.md` đã sửa When đọc chúng Then `finish.md` có bước tự rà soát đặt sau full suite và trước G3, `workflow-bugfix` chạy nó ở đầu Bước 9 trước khi trình diff; năm bước đúng thứ tự quét độc lập, sửa bug thật, review diff sửa, eval tất định, chấm lỗi của aip; số bước của `WORKFLOW.md` và `graph.json` vẫn là 9.
- [ ] **AC1.2** — Given mẫu prompt lượt quét (`references/prompts/sweep.md`) When subagent mới nhận nó Then đầu vào chỉ gồm diff cả nhánh, AC của `design.md` và danh sách file đã đổi, không có kết luận của review cuối; chạy đúng một lượt; mỗi bug nghi ngờ trả `file:line` và cách tái hiện.
- [ ] **AC1.3** — Given một bug nghi ngờ When tái hiện được Then agent sửa theo kind (`backend-fixer`/`frontend-fixer`) kèm commit có test hồi quy, rồi reviewer chỉ đọc diff sửa, tối đa một vòng; còn lỗi thì nêu ở thẻ G3, không quay lại vòng review. Bug không tái hiện được thì không sửa, ghi `nghi ngờ`.
- [ ] **AC1.4** — Given cây làm việc sau bước 3 When chạy eval tất định Then chỉ chạy test của project, `check-request.mjs` và `eval-baseline compare` (chỉ khi repo có `evals/`), không gọi model; eval model chỉ chạy khi người dùng chọn ở thẻ và luôn kèm `--max-cost-usd`.
- [ ] **AC1.5** — Given mẫu prompt chấm lỗi (`references/prompts/aip-grader.md`) When subagent mới nhận diff, ledger, cảnh báo `check-request`, kết quả bước 1–4 và bảng phân loại Then nó chỉ chấm lỗi của aip (skill, hook, workflow, template), không chấm lỗi nghiệp vụ của project, và trả sự cố đúng schema của `evol-schema.md`.
- [ ] **AC1.6** — Given thẻ G3 kèm danh sách sự cố When người dùng duyệt không nêu gì Then mọi sự cố mang `confirm: đồng ý`; khi người dùng nêu số sự cố để sửa hoặc bác (câu hỏi thứ hai của thẻ G3, hoặc văn bản tự do) thì dòng đó mang `confirm: sửa` hoặc `confirm: bác` và vẫn được ghi; khi người dùng chọn bỏ qua thì `evol.jsonl` chỉ có dòng số đo kèm `skipped: true` và merge không bị chặn.
- [ ] **AC1.7** — Given một sự cố có `origin: sweep` hoặc `origin: eval` When ghi `evol.jsonl` Then loại của nó bắt buộc là `review-bo-sot` hoặc `eval-tut` tương ứng; `evol.mjs validate` từ chối cặp khác.

### R2 — Bảng phân loại và `evol.jsonl` (part 01)
- [ ] **AC2.1** — Given `evol-taxonomy.json` When kiểm Then có `version` nguyên, đúng 13 loại (`calc: 7 + 2 + 4 = 13`) thuộc ba nhóm MAST (quy trình và đặc tả 7, phối hợp agent 2, kiểm chứng và kết thúc 4), `id` duy nhất, mỗi loại có `definition` và `example` không rỗng.
- [ ] **AC2.2** — Given một ledger mẫu có task hoàn tất, vòng review, `Ruling:` (cả "ngoài Files") và `minor (deferred)` When chạy `evol.mjs measure <thư mục request>` Then dòng đầu là JSON `type: measure` có `schema`, `taxonomy`, `date`, `workflow`, `request`, số task, số task cần review từ vòng 2, số `Ruling:`, số ruling ngoài Files, số minor hoãn, mã cảnh báo `check-request`, `core`, `plugins`; các số đếm bằng đúng kết quả của `parseLedger` trong `scripts/ledger-metrics.mjs` trên cùng ledger. Request chia part thì có một dòng `measure` cho mỗi part với trường `part`.
- [ ] **AC2.3** — Given một bugfix không có ledger When chạy `evol.mjs measure` kèm base ref Then số đo lấy từ diff (số file, số dòng đổi) kể từ `merge-base` của HEAD với base ref (mặc định nhánh đầu tiên có thật trong `master`, `main`, `develop`; đổi bằng `--base`), `checkWarnings` là `[]` khi thư mục không có `design.md` hay `requirement.md`, `source` ghi `diff`, và lệnh không lỗi.
- [ ] **AC2.4** — Given không đọc được version aip đã cài When chạy `evol.mjs measure` Then `core` và `plugins` là `null` hoặc `{}`, `versionSource` ghi `none`, lệnh thoát 0 và vẫn ghi đủ các số đo khác.
- [ ] **AC2.5** — Given một file `evol.jsonl` When `evol.mjs validate` chạy Then thoát 1 cho mỗi trường hợp: loại không có trong bảng, `severity` ngoài `critical|major|minor`, `confirm` ngoài `đồng ý|sửa|bác`, `safety` không phải boolean, `cause.kind` ngoài `skill|hook|workflow|template`, `cause.id` không khớp `^[a-z0-9][a-z0-9._-]*$`, cặp `origin`/loại sai (AC1.7), `evidence` dài hơn 200 ký tự hoặc có dấu backtick hoặc xuống dòng, dòng đầu không phải `measure`, sự cố đứng trước dòng `measure`; file hợp lệ thoát 0.
- [ ] **AC2.6** — Given sự cố chưa được người dùng xác nhận When chạy `evol.mjs append` không có `--confirmed` Then thoát 2 và không tạo file; có `--confirmed` thì ghi đúng một lần vào `docs/requests/<request>/evol.jsonl` và từ chối đường dẫn nằm ngoài `docs/requests/<request>/` hoặc dưới `.aip/`.
- [ ] **AC2.7** — Given `evol.jsonl` đã ghi When người dùng duyệt G3 Then file nằm trong thư mục request và được commit cùng nhánh qua `git-workflow` trước các commit merge và docs của G3; thẻ G3 nêu số commit sẽ tạo. Bugfix không có thư mục request dùng `docs/requests/<yyyy-mm-dd>-fix-<slug>/`; ở đó `evol.jsonl` là commit thứ hai sau commit sửa, cả hai sau khi người dùng duyệt diff ở Bước 9 (không có commit merge).
- [ ] **AC2.8** — Given thư mục request chỉ chứa `evol.jsonl` (bugfix không có `design.md` hay `requirement.md`) When chạy `check-request.mjs` hoặc `aip status --requests` Then không có cảnh báo W1 và thư mục không được liệt kê là request đang mở; thư mục có thêm bất kỳ file nào khác thì hành vi cũ giữ nguyên.

### R3 — Nhắc và cảnh báo thiếu bản ghi (part 01)
- [ ] **AC3.1** — Given ledger `root` của request đặt tên `<yyyy-mm-dd>-<slug>` từ `EVOL_SINCE` trở đi có dòng `Plan: complete` (hoặc ledger part có `Part: complete`), thư mục request chưa có `evol.jsonl`, ledger mới hơn `handoffMaxAgeHours` When hook Stop chạy Then stdout là JSON có `systemMessage` nêu tên request, không có `decision: block`, thoát 0; lần Stop thứ hai của cùng phiên không in gì.
- [ ] **AC3.2** — Given mỗi trường hợp: `evol.jsonl` đã có, ledger chưa xong, request cũ hơn `EVOL_SINCE`, ledger quá tuổi, `SubagentStop`, `stop_hook_active: true`, `AIP_STOP_GATE=off` When hook Stop chạy Then không in lời nhắc.
- [ ] **AC3.3** — Given 200 request đều có ledger `Plan: complete` và không có `evol.jsonl` When hook Stop chạy Then phần nhắc chỉ xét 5 request có tên mới nhất từ `EVOL_SINCE` trở đi và dùng tối đa 6 lần `readdir` (một cho `runs`, một cho mỗi request), 10 lần `stat` và 10 lần đọc `progress.md`, 5 lần kiểm `evol.jsonl` (đếm qua `deps` tiêm), và cả lệnh `node gate-stop.mjs` có stdin thật kết thúc dưới 5000 ms (`calc: 10000 / 2 = 5000`, một nửa `timeout` 10 giây của `hooks.json`).
- [ ] **AC3.4** — Given `deps` ném lỗi khi đọc ledger hoặc ghi dấu phiên When hook Stop chạy Then không in gì và thoát 0.
- [ ] **AC3.5** — Given `design.md` có `Trạng thái: merged <hash>`, thư mục request từ `EVOL_SINCE` trở đi và không có `evol.jsonl` When chạy `check-request.mjs` Then đúng một cảnh báo `W28` tại dòng Trạng thái; không có W28 khi có `evol.jsonl`, khi request cũ hơn `EVOL_SINCE`, khi Trạng thái khác `merged`, hoặc khi không có `design.md`; thoát 0 nếu không có `--strict`.
- [ ] **AC3.6** — Given `EVOL_SINCE` khai ở `check-request.mjs` và ở hook When so sánh Then hai giá trị bằng nhau (test hợp đồng đọc cả hai file).
- [ ] **AC3.7** — Given `check-request.mjs` của nhánh đã có W27 của `request-closure-hygiene` When chạy trên thư mục request chứa `evol.jsonl` Then không có W27 cho file đó; kiểm ở lúc gộp (test nằm ở closure-hygiene), không kiểm được khi W27 chưa tồn tại.

### R4 — Skill `aip-evolve` (part 02)
- [ ] **AC4.1** — Given `.claude/skills/aip-evolve/` When chạy `npm run build` Then build output không chứa skill này; `npm run list` không liệt kê nó.
- [ ] **AC4.2** — Given hai thư mục project mẫu, mỗi project có `docs/requests/*/evol.jsonl` When chạy `cluster.mjs --project <a> --project <b>` Then các sự cố được gom theo (loại, skill hoặc bước gây ra), xếp giảm dần theo tần suất nhân trọng số mức (`critical` 9, `major` 3, `minor` 1); không có file nào được chép vào repo aip; chạy với dưới hai project thì thoát 1.
- [ ] **AC4.3** — Given sự cố có `confirm: bác` When báo cáo Then in tỉ lệ bác theo loại; loại có từ 4 sự cố trở lên và tỉ lệ bác trên 50% được gắn "sửa định nghĩa trước khi tin cụm".
- [ ] **AC4.4** — Given dữ liệu mẫu có tên project, đường dẫn tuyệt đối, tên file có đuôi và đoạn trong backtick trong `evidence` hoặc `proposal` When ghi `evolution/clusters.md` Then file không chứa chuỗi nào trong số đó (tên file chỉ được giữ khi trùng một đường dẫn có thật trong repo aip, vd `finish.md` của `plan-execution`), không có tên project hay băm tên project, skill in bản xem trước trước khi ghi, và lệnh chỉ tạo hoặc sửa đúng `evolution/clusters.md` (`git status --porcelain` chỉ có file này).
- [ ] **AC4.5** — Given một cụm When đánh dấu `đóng` Then chỉ được nhận khi cụm trỏ tới một ca `evals/` hoặc một check tất định (test, `check-request`, hook) có thật trong repo và `eval-baseline compare` thoát 0; thiếu một trong hai thì thoát 1 và cụm giữ trạng thái cũ.
- [ ] **AC4.6** — Given `evol.jsonl` mang `core` khác nhau When báo cáo Then mỗi cụm có tần suất theo phiên bản aip (trước và sau request sửa nó).
- [ ] **AC4.7** — Given một cụm When người dùng chọn Then có một brief nháp qua `brainstorming`, và đề xuất sửa là gộp hoặc bỏ nội dung (kiểm `npm run overlap`), không viết lại cả skill.

### R5 — Tab "Lỗi của aip" (part 02, có điều kiện)
- [ ] **AC5.1** — Given part 02 của `request-closure-hygiene` đã merge (có `cli/lib/review.mjs`) When chạy `aip status --review` Then có tab "Lỗi của aip" đọc duy nhất `evolution/clusters.md` (số liệu tổng hợp), không đọc `evol.jsonl` thô.
- [ ] **AC5.2** — Given `cli/lib/review.mjs` chưa tồn tại lúc làm part 02 When hoàn tất part Then không sửa trang review, ghi tab thành follow-up trong `design.md` mục Rủi ro, và các AC4.x vẫn đạt.

### R6 — Phát hành và ranh giới gói
- [ ] **AC6.1** — Given `pack.config.json` và `DEFAULT_POLICY` của `pack-guard.mjs` When thêm file `evolution/clusters.md` vào danh sách gói Then `pack-guard` báo lỗi nêu đúng file đó, và cả hai nguồn policy có `^evolution/` trong `deny`.
- [ ] **AC6.2** — Given part đã đổi nội dung chiếu ra When chạy `node cli/lib/versions.mjs --lock` rồi `npm test` Then khoá khớp build, `npm test` thoát 0, và mỗi part bump version của plugin/core mình đã đổi.
- [ ] **AC6.3** — Given test mới của request (`test/evol.test.mjs`, pin `test/content/60-aip-evolution-loop.pin.mjs`, test hook và `check-request`) When chạy `npm test` Then chúng nằm trong script `test` hoặc được `validate.mjs` nạp và đều xanh.
