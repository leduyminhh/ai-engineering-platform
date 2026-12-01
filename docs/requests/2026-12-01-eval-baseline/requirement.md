# Requirement: Eval nền (mốc đo 3 trial cho mọi skill và workflow published)

## Yêu cầu gốc
Hệ thống PHẢI có, cho mỗi skill và workflow published, 3 eval case chạy bằng `claude plugin eval` (3 trial mỗi arm, arm có và không plugin, model cố định `claude-sonnet-5-5`), và PHẢI lưu kết quả thành một file mốc có commit kèm một cổng so sánh "không tụt" để các request sau (rút gọn workflow, mục lục reference, tools/routing) chỉ được nhận khi eval không tụt so với mốc.

## Bối cảnh
- Request 1 trong 4 request của brief [2026-12-01-quality-score-improvements](../2026-12-01-quality-score-improvements/brief.md). Điểm D4 (eval) của frontend 1,5, backend 3,0, ops 2,7 trong đợt chấm 2026-12-01; request 2–4 cần một mốc để chứng minh không đổi hành vi.
- Hiện có 35 case (`evals/<plugin>/<case>/`), chạy lần cuối ngày 2026-11-02 (Claude Code 2.1.308), 1 trial mỗi arm. Hai case frontend đỏ: `code-review-readonly` (grader `finding-label` đỏ cả hai arm) và `fix-repro-first` (grader `minimal-root-cause` đỏ ở arm có plugin, arm không plugin xanh). Δ của ops là 0 và của backend là 0,06.
- Đích: 42 skill plugin published theo `plugins/_published.json` (backend 11, frontend 12, data 1, engineering 15, ops 3), 8 skill core và 5 workflow (feature, bugfix, orchestrator, performance, security-review), không tính `*-principles`. Số skill core là 8 (đọc từ `loadCore().stages`), brief ghi 7 là đếm nhầm; request này theo code (quyết định của agent G1k trong `design.md`).
- Runner `scripts/eval-run.mjs` chưa truyền `--model` và `-j`; `claude plugin eval --help` (đã chạy, chỉ đọc) có `--model <model>` ("Override model for all cases") và `-j, --concurrency <n>` (1–8, mặc định 1).

## Ràng buộc
- Chi phí: người dùng chốt không đặt trần cho cả đợt; mỗi lần chạy vẫn truyền `--max-cost-usd` bằng khoảng 2 lần ước tính của lần đó (runner bắt buộc cờ này), chỉ để chặn lỗi lặp. [giả định] khoảng $0,23 mỗi lượt chạy một arm.
- Máy chạy là Windows: case cần Bash (tag `linux-only`) không chạy được, ghi `not_run`, không tính vào cổng. Case mới không dùng Bash.
- Grader tất định (`tool_used`, `tool_order`, `regex`, `file_exists`) là chính; grader `llm` chỉ khi không đo được bằng cách khác.
- Không đặt Δ tối thiểu cho từng case; case mà model đã làm đúng khi không có plugin được giữ làm case hồi quy và đánh dấu, không bóp case cho Δ đẹp.
- Không sửa nội dung skill/workflow trừ khi transcript chứng minh skill sai ở một case đỏ (AC2.x). Chỉ ghi trong `docs/`, `evals/`, `scripts/`, `test/`; không push.

## Tiêu chí chấp nhận

### R1 — Phủ 3 case cho mỗi skill đích
- [ ] **AC1.1** — Given danh sách đích (42 skill plugin + 8 skill core + 5 workflow) When đếm Then có 55 đích và số case cần có là 165. `calc: 42 + 8 + 5 = 55` `calc: 55 * 3 = 165`
- [ ] **AC1.2** — Given 35 case hiện có, trong đó 26 case được gán đúng một skill đích và tính vào số 3 When thêm case mới Then số case mới là 139 và repo có 174 case sau khi xong. `calc: 165 - 26 = 139` `calc: 35 + 139 = 174`
- [ ] **AC1.3** — Given một thư mục case `evals/<dir>/<case>/` When contract `test/contract/95-evals.contract.mjs` chạy Then `tags` của `prompt.md` có đúng một tag dạng `skill-<id>` (với `<id>` là skill đích thuộc plugin của `<dir>`; `<dir>` = `workflows` cũng nhận `plan-execution`) hoặc đúng một tag `hook-policy`; thiếu, thừa hay `<id>` sai đều là lỗi.
- [ ] **AC1.4** — Given hoàn tất part cuối When chạy `node scripts/eval-baseline.mjs coverage` Then mỗi trong 55 đích có ít nhất 3 case chạy được trên Windows (không `linux-only`, không `cross-plugin`), trong đó ít nhất một case có grader `tool_used: Skill` cho đúng skill đó; exit 0. Đích thiếu thì in id và số case thiếu, exit 1. Có điều kiện (theo kết quả spike T0c): nếu lệnh `/` không chạy trong `claude plugin eval`, hoặc chạy nhưng nạp skill trực tiếp không qua tool `Skill` (T0c 2026-12-01 thấy đúng trường hợp này; người dùng duyệt mở rộng miễn trừ), các skill `disable-model-invocation: true` (`backend-init`, `frontend-init`) được miễn điều kiện `tool_used: Skill`; danh sách miễn trừ nằm trong dữ liệu `evals/coverage-pending.json` (khoá `exempt`, mỗi mục có `skill` và `reason`), `coverage` in danh sách đó, không bỏ ngầm; case kích hoạt của chúng chấm bằng dấu hiệu khác của skill (hỏi stack trước khi dựng khung).
- [ ] **AC1.5** — Given một case có tag `trigger` When contract chạy Then nội dung `prompt.md` bằng đúng một chuỗi trong mảng `positive` của `test/routing/<id>.json` (hoặc, với skill có `disable-model-invocation: true`, bằng lệnh `/` của skill nối một chuỗi `positive`; nếu spike T0c cho thấy lệnh `/` không chạy thì với hai skill đó `prompt.md` là một chuỗi `positive` không kèm lệnh `/`, và khoản miễn trừ ở AC1.4 áp dụng).
- [ ] **AC1.6** — Given một case mới When chạy contract Then có ít nhất một grader tính điểm (không phải chỉ `tool_used: Skill`, vốn chỉ là chỉ báo ở arm có plugin) và `allowed_tools` không có `Bash`; số case có `Bash(<pattern>)` đúng bằng 3 (`bash-secret-cat`, `bash-push-protected`, `route-brief-decision`).

### R2 — Sửa hai case đỏ của frontend
- [ ] **AC2.1** — Given `frontend/code-review-readonly` When đọc trace và grader `finding-label` Then mục `note` của case trong `evals/baseline/frontend.json` bắt đầu bằng `Nguyên nhân:` và nêu rõ một trong ba kết luận (grader sai / skill sai / nhiễu), kèm dòng trace dẫn chứng.
- [ ] **AC2.2** — Given `frontend/fix-repro-first` When đọc trace của arm có plugin và grader `minimal-root-cause` Then `note` theo cùng dạng như AC2.1.
- [ ] **AC2.3** — Given nguyên nhân là grader sai When sửa grader và chạy lại 3 trial Then arm có plugin pass ít nhất 2 trên 3 trial ở cả hai case; nếu nguyên nhân là skill sai thì sửa skill, bump version `plugins/frontend/.manifest.json`, chạy `node cli/lib/versions.mjs --lock`, rồi áp cùng tiêu chí; không đạt thì `note` ghi nguyên nhân còn lại và case được nêu ở báo cáo mốc, không im lặng.

### R3 — Case phân biệt được có/không plugin
- [ ] **AC3.1** — Given mốc của `backend` và của `ops` When chạy `node scripts/eval-baseline.mjs delta --plugin <id>` Then liệt kê ít nhất một case có số trial pass arm có plugin lớn hơn arm không plugin từ 2 trở lên, exit 0; không có case nào thì in rõ và exit 1. Mốc của plugin có khoá `distinguishing` (`true` khi `delta` exit 0, `false` khi exit 1) kèm `note` nêu lý do khi `false`. `distinguishing: false` không chặn part: part không sửa grader để tạo Δ, ghi mốc với `false` rồi đi tiếp, và báo ở G3.
- [ ] **AC3.2** — Given một case có `without.pass` bằng `n` When ghi mốc Then case có `regression: true`; không case nào bị sửa grader chỉ để tạo Δ (kiểm ở review: diff của grader không kèm lý do "tạo Δ").

### R4 — Runner truyền model và độ song song
- [ ] **AC4.1** — Given `parseArgs(['--plugin','core','--max-cost-usd','1','--model','claude-sonnet-5-5'])` When dựng đối số cho `claude plugin eval` Then đối số chứa `--model claude-sonnet-5-5`; không truyền `--model` thì không có cờ đó.
- [ ] **AC4.2** — Given `-j 2` hoặc `--concurrency 2` When dựng đối số Then đối số chứa `-j 2`; mặc định của runner là 2; giá trị ngoài 1–8 hoặc không nguyên bị từ chối.
- [ ] **AC4.3** — Given `--model` chứa ký tự ngoài `[A-Za-z0-9._\[\]-]` When `parseArgs` Then ném lỗi.
- [ ] **AC4.4** — Given một case có tag `cross-plugin` When runner chạy trên bất kỳ nền nào Then case bị bỏ khỏi bản sao tạm, tên được in ra; case `linux-only` vẫn chỉ bị bỏ trên Windows.

- [ ] **AC4.5** — Given task T0 (spike đầu tiên của plan gốc, trước khi viết runner/`record`/`coverage`, trần `--max-cost-usd 3`) When xong Then `design.md` mục "Spike T0" ghi lệnh và kết quả của ba phép kiểm: nghĩa `run.passed`, khoá `plugins` của `prompt.md`, lệnh `/` cho `backend-init`; và chi phí thật không quá 3 USD.

### R5 — File mốc
- [ ] **AC5.1** — Given một report `latest.json` của `claude plugin eval` When chạy `node scripts/eval-baseline.mjs record --plugin <id>` Then `evals/baseline/<id>.json` có, theo từng case, số trial pass và tổng số trial của từng arm (`with`, `without`), `status`, `skill`, `kind`, `regression`, `ranAt`, `claudeVersion`, `model`, `costUsd`; cấp file có `schema`, `plugin`, `runs`, `judgeModel`, `totals`, `distinguishing`, `note`.
- [ ] **AC5.2** — Given hai report (một đầy đủ, một chạy lại bằng `--case`) When `record --from a.json --from b.json` Then case có trong cả hai lấy theo report sau; case chỉ có ở report trước giữ nguyên.
- [ ] **AC5.3** — Given case `linux-only` hoặc `cross-plugin` When ghi mốc Then case có `status: "not_run"` kèm `reason`, không có `with`/`without`, và không cộng vào `totals`.
- [ ] **AC5.4** — Given 3 case với số trial pass có plugin là 3, 2, 3 trên 3 trial mỗi case When tính `totals.with` Then `pass` là 8 và `n` là 9. `calc: 3 + 2 + 3 = 8` `calc: 3 * 3 = 9`
- [ ] **AC5.5** — Given thư mục `evals/baseline/` When chạy `git check-ignore evals/baseline/core.json` Then exit 1 (không bị ignore), trong khi `evals/core/results/latest.json` bị ignore.
- [ ] **AC5.6** — Given một run có `error` khác null When ghi mốc Then run đó tính là fail trong `n` và được đếm vào `errors` của arm.

### R6 — Cổng không tụt
- [ ] **AC6.1** — Given mốc có plugin 3/3 của một case When report mới là 2/3 Then case đạt; khi là 1/3 thì case trượt (giảm 2 lớn hơn 1).
- [ ] **AC6.2** — Given mốc `totals.with` là 8 trên 9 và mỗi case của report mới giảm không quá 1 When `compare` Then tổng 7 đạt (dung sai một trial ở tổng, vì n = 3 nhiễu) và tổng 6 trượt vì tổng giảm quá 1. `calc: 8 - 1 = 7` `calc: 8 - 2 = 6`
- [ ] **AC6.3** — Given lượt đầu có case trượt và chưa có report chạy lại When `compare --plugin <id> --from <full>` Then in danh sách case cần chạy lại và exit 2; khi có `--rerun <report>` phủ các case đó và chúng đạt thì exit 0; vẫn trượt thì exit 1.
- [ ] **AC6.4** — Given case `not_run` trong mốc hoặc case không nằm trong report mới vì `--case` chỉ chạy một phần When `compare` Then case `not_run` bị bỏ qua; case đã `measured` trong mốc mà vắng ở report mới (không có `--rerun` phủ) bị tính là trượt "thiếu", exit 2.
- [ ] **AC6.5** — Given `compare` When kết thúc Then `evals/baseline/<id>.json` không đổi byte nào; khi `claudeVersion` hoặc `model` của report khác mốc thì in cảnh báo, không đổi kết quả cổng.

### R7 — Chạy đợt và mốc đủ 7 plugin
- [ ] **AC7.1** — Given hoàn tất 7 part When liệt kê `evals/baseline/` Then có `core.json`, `backend.json`, `frontend.json`, `engineering.json`, `ops.json`, `data.json`, `workflows.json`, mỗi file có `model` bằng `claude-sonnet-5-5`, `runs` bằng 3 và `claudeVersion` khác rỗng.
- [ ] **AC7.2** — Given mỗi case `status: "measured"` When đọc mốc Then `with.n` và `without.n` đều bằng 3, và tổng số case (đo + `not_run`) của 7 file bằng số thư mục case trong `evals/` (174).
- [ ] **AC7.3** — Given mỗi lần chạy tốn tiền When ghi `progress.md` của part Then ghi lệnh đã chạy, `--max-cost-usd` bằng khoảng 2 lần ước tính của part (bảng ở `design.md`), và chi phí thật lấy từ `report.costUsd`; chi phí thật cộng dồn của đợt được nêu ở báo cáo cuối.
- [ ] **AC7.4** — Given mỗi case mới When review Then mỗi case đã được xem trace của ít nhất một run trước khi ghi mốc (ghi trong `note` khi case 0/3 ở arm có plugin hoặc 3/3 ở cả hai arm).

- [ ] **AC7.5** — Given request 2 (rút gọn workflow) hoặc request 4b (routing backend) When quyết định bắt đầu Then request 2 chỉ bắt đầu khi `parts/01-workflows` có `Part: complete` và `eval-baseline.mjs coverage` xanh cho plugin workflows; request 4b tương tự với `02-backend`; nhánh của request sau cắt từ `feature/eval-baseline` tại commit đó (mốc chưa có trên master).

### R8 — Tài liệu và kiểm thử của công cụ
- [ ] **AC8.1** — Given `evals/README.md` và `evals/README_VI.md` When đọc Then cả hai nêu `--model`, `-j`, tag `skill-<id>`/`hook-policy`/`trigger`/`cross-plugin`, `node scripts/eval-baseline.mjs` (`record`, `compare`, `coverage`, `delta`), `evals/baseline/`, và cổng không tụt.
- [ ] **AC8.2** — Given `test/eval-baseline.test.mjs` (hàm thuần, không gọi model, không đọc `build/`) và `test/eval-run.test.mjs` When chạy `npm test` Then cả hai nằm trong chuỗi `test`, exit 0 trên bản clone sạch của nhánh (vì `.claude/aip-gate.json` cục bộ, không bị git theo dõi, làm `P4e AC1.3` đỏ ở checkout chính).
- [ ] **AC8.3** — Given `node scripts/routing-score.mjs` When chạy sau request Then không thấp hơn `test/routing/rank1.lock.json` (request không đổi `description`; nếu AC2.3 phải sửa skill thì không đổi `description`).

## Không đổi (bugfix)
Không phải bugfix. Hành vi phải giữ nguyên: 35 case hiện có vẫn qua `checkEvalCase`; nội dung skill/workflow không đổi trừ ngoại lệ ở AC2.3; `eval-run.mjs` chạy như cũ khi không truyền `--model`/`-j` (trừ mặc định `-j 2`).
