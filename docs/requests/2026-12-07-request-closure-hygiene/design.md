# Thiết kế: đóng request sạch sau merge
- Ngày: 2026-12-07
- Trạng thái: merged df1a4b74
- Requirement: [requirement.md](requirement.md)
## Vấn đề và lý do
Chấm một project backend Java đã dùng aip thấy bốn lỗ hổng (mục 1–4). Mỗi lỗ hổng là một việc aip biết nhắc nhưng không kiểm sau đó. Mục 5 là nhu cầu người dùng nêu thêm sau khi xem repo aip.

1. **Request không được đóng sau merge.** Request `hoan-thien-luong-job` của project đó vẫn có `- Trạng thái: in-progress — nhánh feature/worker-job-flow-completion` dù nhánh đã vào `master` (và đã xoá nhánh); `plan.md` còn; ADR-0005 mà requirement link tới vẫn `Trạng thái: Proposed`. Nguyên nhân: ở G3 người dùng chọn "giữ nguyên" (`finish.md` ghi `in-progress — nhánh <tên>`), sau đó merge tay: một nhánh bugfix tách từ nhánh feature được fast-forward vào `master`. `finish.md` chỉ nhắc đặt `merged` trong `next_actions`; không công cụ nào kiểm sau đó. `aip status --requests` có `suspectMerged` (spec `cli-wizard/R9`) nhưng chỉ dò nhánh `feature/<slug bỏ ngày>`: slug `hoan-thien-luong-job` khác tên nhánh `worker-job-flow-completion`, và nhánh đã bị xoá, nên không bắt được.
2. **Minor hoãn mất dấu.** Ledger `root/progress.md` của request đó có 29 dòng `minor (deferred)` và 12 dòng `Ruling:`. Ledger git-ignore. Bước 1 của `finish.md` chỉ chép `Ruling:` vào `design.md`; bước 5 gom minor vào G3 nhưng không ghi bền. Sau merge các minor biến mất: một assertion yếu trong một test tích hợp (minor của task 1) vẫn nguyên, `design.md` không nhắc.
3. **Docs lỗi thời sau khi design đổi.** `CLAUDE.md` của project (phần riêng, ngoài khối baseline) vẫn ghi "code hiện tại vẫn theo Layered" sau khi đã migrate Hexagonal. README vẫn hướng dẫn `docker build -f producer/Dockerfile` và `kubectl apply -f infra/k8s/...` dù hai thứ không còn. Bước "Cập nhật docs" của `finish.md` và prompt review cuối không nói phải soát các file này.
4. **`mvn test` đỏ khi tắt Docker.** Test dùng Testcontainers đặt tên `*Test` (hai ví dụ: một test idempotency của worker, một test controller) nên chạy ở pha unit. `backend-testing/SKILL.md` đã nêu `mvn test` (unit) và `mvn verify` (integration `*IT`) ở bước 0 nhưng không thành quy tắc, và `backend-code-review` không bắt.5. **Không có một nơi review.** Sau nhiều phiên, docs của request rải ở nhiều thư mục và nhiều file; người dùng không trả lời nhanh được ba câu: AI đã làm gì, xong gì, cần mình gì. Số liệu đo trên chính repo aip bằng một prototype chỉ đọc: 92 request; 16 mục cần xử lý (2 ADR chờ chốt, 1 plan sót, 10 request còn file làm việc trong thư mục docs, 3 thiếu trạng thái); 9 request đang dở; 103 thay đổi spec trong 30 ngày; 79 request đã xong. Thư mục request còn lẫn file làm việc (log phiên thử, brief/review từng task) vốn chỉ có ích trong lúc chạy.
## Quyết định đã chốt
Người dùng chọn hướng A cho R1–R4 và chốt thêm R5, R6: (1) trang review sinh tự động, không thêm file phải giữ; (2) sau merge giữ tài liệu quyết định, bỏ file làm việc; (3) gộp vào request này, chia hai part. Nội dung trang chốt qua 4 vòng demo; prototype (git-ignore, không vào repo) cho đúng quy tắc trích dữ liệu.
- **R1 Đóng request.**
  - `check-request.mjs` thêm **W25** và **W26** (W24 là số lớn nhất hiện có).
  - W25: `design.md` có Trạng thái `in-progress` mà dòng đó nêu tên nhánh (`— nhánh <nhánh>` hoặc `— PR nhánh <nhánh>`), HEAD hiện tại không phải nhánh đó, và dòng Trạng thái y hệt có trong `design.md` ở HEAD (`git show HEAD:<path>`) → cảnh báo "nhánh đã vào <nhánh HEAD>, đặt `merged <hash>` và xoá plan". Lỗi git hoặc không trong repo → không cảnh báo.
  - W26: request `merged` (hoặc dính W25) mà `requirement.md`/`design.md` link tới file `docs/decisions/*.md` có dòng trạng thái `Proposed` (khớp cả `Trạng thái:` và `Status:`) → cảnh báo nêu ADR. Chỉ cảnh báo; người chốt Status (skill `engineering-adr`).
  - `aip status --requests` (`cli/lib/status.mjs`): `suspectMerged` thêm nguồn thứ hai là cùng điều kiện W25, dùng chung một hàm, không chép logic; giữ cách dò `feature/<slug>` cũ.
  - `finish.md`: G3 liệt kê ADR `Proposed` mà request link tới để người dùng chốt.
- **R2 Minor hoãn.** `ledger.mjs` thêm `--minors` (như `--rulings`, đọc cả ledger part). `finish.md` bước 1 chép mọi `minor (deferred)` vào mục `## Minor còn mở` của `design.md` (mỗi dòng giữ `— task <n>`, minor đã sửa ở vòng review cuối ghi kèm `(đã sửa <hash>)`); G3 hỏi mục nào thành follow-up. `design.template.md` có mục này (tuỳ chọn, bỏ khi không có minor).
- **R3 Docs lỗi thời.** Chỉ chỉ dẫn, không script. `finish.md` bước 1 và `core/skills/plan-execution/references/prompts/final-review.md` (kiểm đường dẫn thật trước khi trích) nêu: soát `CLAUDE.md` (phần ngoài khối baseline do `aip init` quản lý), `README.md`/`README_VI.md`, `project-knowledge/*` đối chiếu điều design đổi (kiến trúc, lệnh, cấu trúc thư mục, file được nhắc nhưng không tồn tại); câu lệch thì sửa ở bước docs hoặc thành finding có `file:line`.
- **R4 Tách test.** `backend-testing` thành quy tắc: `mvn test`/`./gradlew test`/`pytest` mặc định chạy xanh không cần Docker; test cần container (Testcontainers, DB/broker thật) tách bằng hậu tố `*IT` + failsafe (Maven), task `integrationTest` (Gradle) hoặc marker `@pytest.mark.integration` loại khỏi lần chạy mặc định; thêm hàng vào bảng gate T-row. `backend-code-review` bắt test mới trong diff vi phạm.
- **R5 Trang review (part 02).** `aip status --review` với `--json` (model), `--html` (ghi `<gốc repo chính>/.aip/review.html`), mặc định in text gọn. HTML một file, không tài nguyên ngoài, 4 tab (Cần bạn xử lý, Đang dở, Thay đổi spec 30 ngày, Đã xong), mỗi tab một thẻ số, bảng phân trang 15 dòng, chi tiết `<details>` cho tab 2 và 4. Không tạo skill mới: mở rộng `core/skills/aip-status` thành điểm vào duy nhất; request đang chạy vẫn dùng `status.html` cũ.
- **R6 Giữ file sau merge (part 01).** Thư mục request chỉ giữ `brief.md`, `requirement.md`, `design.md`, `plan.md` (xoá khi merged), `report.md`, `evol.jsonl`, `parts/`, `research/`. File làm việc nằm ở `.aip/runs/<request>/`. `check-request.mjs` thêm **W27** cho request từ 2026-12-07. Không xoá hay di chuyển file của request cũ trong repo này; dọn là việc riêng, người dùng quyết sau khi xem trang review.

### Quyết định của agent
- **[Đề xuất, người dùng duyệt cùng design] `evol.jsonl` là file được giữ.** Request `2026-12-07-aip-evolution-loop` (brief đã duyệt) ghi bản ghi tiến hoá vào `docs/requests/<request>/evol.jsonl`; đó là tài liệu quyết định, không phải file làm việc. Vì vậy `evol.jsonl` nằm trong danh sách cho phép của R6: W27 không báo nó và tab "Cần bạn xử lý" của trang review không liệt nó vào "File làm việc sót". Danh sách nằm ở một hàm duy nhất (mục I), nên thêm tên file là đổi một chỗ.
- **Một request, hai part tuần tự** (đổi so với bản đầu, theo chốt (3) của người dùng): `01-dong-request` (R1–R4, R6), `02-trang-review` (R5). Không song song: part 02 dùng hàm W25, bộ đọc ADR, mục `## Minor còn mở` và danh sách file cho phép của part 01. Plan từng part lập sau G1; mỗi part ghi `plugins/_versions.lock.json` nên chạy tuần tự là bắt buộc.
- **Danh sách file cho phép dùng chung, mốc ngày chỉ ở W27.** Một hàm trong `check-request.mjs` trả file/thư mục lạ của thư mục request; tham số `since` bật mốc 2026-12-07 cho W27, bỏ tham số cho trang review (liệt kê "File làm việc sót" của mọi request).
- **Module mới `cli/lib/review.mjs`** cho trang review. [giả định] Vì `status.mjs` đã 372 dòng; plan đọc lại và chọn `status.mjs` nếu phần thêm nhỏ.
- **Đánh số lại AC phát hành** từ AC5.x thành AC7.x (R7) để R5, R6 đứng trước, số liền mạch.
- **Tab Đã xong không dùng "Quyết định đã chốt"** vì đó là ý định, không phải kết quả; dùng R từ bảng Lịch sử spec và commit trong git.
- **Test mới `test/review.test.mjs`** cạnh `test/status.test.mjs`, đăng ký vào script `test` của `package.json` (ngoài danh sách file ban đầu, đã đưa vào AC7.4).
- **Severity review cho R4:** `major` khi test cần container được **thêm trong diff** mà chạy ở pha unit; test cũ ngoài diff không báo.
- **W25 dựa vào dòng Trạng thái có tên nhánh**, định dạng do `finish.md` mục "Chi tiết từng lựa chọn" ghi. Không dò reflog hay tên nhánh đã xoá.
- **Minor "còn mở" = mọi `minor (deferred)` trong ledger.** Ledger không có dấu "đã sửa" nên session chính đánh dấu tay ở bước docs.
- **Version, mỗi part một lần bump.** Part 01: core `1.38.5` → `1.39.0`, backend `1.17.0` → `1.18.0`, frontend `1.18.8` → `1.18.9` (build chép `design.template.md` vào `frontend-init`, nên hash frontend đổi). Part 02: core `1.39.0` → `1.40.0`. Lý do: `versions.mjs --lock` từ chối khi nội dung đổi mà version không đổi, và `npm test` đòi khoá khớp build ở cuối mỗi part; bump một lần ở part cuối làm `npm test` đỏ giữa hai part. Đọc số thật từ manifest lúc làm. `plugins/engineering` không đổi.
- **HEAD detached thì không cảnh báo W25.** `git rev-parse --abbrev-ref HEAD` trả `HEAD`; câu "nhánh đã vào HEAD" vô nghĩa.
- **Hàm dùng chung đặt ở `check-request.mjs`**, không tạo module mới (lý do ở mục Thiết kế).
- **Tên pin test mới `test/content/59-request-closure-hygiene.pin.mjs`.** 58 đã dùng; plan có thể đổi số nếu trùng khi viết.

### Hướng đã loại
- **B. Hook `session-start` cảnh báo request merged-nhưng-in-progress mỗi phiên.** Bắt được sớm nhất. Loại: tốn ngân sách 9000 ký tự dùng chung của hook, cảnh báo lặp mỗi phiên cho tới khi sửa, và hook không nên chạy `git log`/`git show` nặng.
- **C. Script tự sửa Trạng thái thành `merged`.** Không tốn công người dùng. Loại: tự ghi docs không qua người, trái nguyên tắc con người chốt, và không biết hash merge đúng khi fast-forward (không có merge commit).
- **D. Một file index giữ tay (`docs/requests/INDEX.md`) cho mục review.** Đọc được ở GitHub. Loại: thêm file phải giữ, sẽ lỗi thời đúng như vấn đề đang giải; người dùng đã chốt trang sinh tự động.
- **E. Skill mới `aip-review`.** Tách rõ khỏi `aip-status`. Loại: thêm trigger trùng ("xem tiến độ" và "tổng quan") và một dòng orchestrator; mở rộng `aip-status` rẻ hơn và giữ một điểm vào.
- **F. Tự xoá file làm việc sót của request cũ.** Dọn nhanh. Loại: thao tác phá huỷ; người dùng quyết sau khi xem trang review.
- **A (chọn): mở rộng công cụ có sẵn** (`check-request`, `status`, `ledger`, `finish.md`, `backend-testing`). Đánh đổi đã nhận: người dùng vẫn phải chạy `check-request.mjs` hoặc `aip status --requests` mới thấy cảnh báo; không nhắc chủ động.
## Thiết kế
Mọi đường dẫn tính từ gốc repo.

### A. W25 và hàm dùng chung (`core/skills/artifact-templates/scripts/check-request.mjs`)
- **Hàm export mới** `inProgressMergedInto({ designPath, git })` (tên là gợi ý; plan chốt). Quy tắc:
  1. Đọc dòng `- Trạng thái:` đầu tiên của `designPath` bằng `requestStatusToken` đã có. Token khác `in-progress` → `null`.
  2. Tách tên nhánh bằng `/—\s*(?:PR\s+)?nhánh\s+(\S+)/`. Không khớp → `null`.
  3. `head = git rev-parse --abbrev-ref HEAD`. `head` bằng `HEAD` (detached) hoặc bằng nhánh đã tách → `null`.
  4. `git show HEAD:./design.md` (chạy bằng `git -C <thư mục chứa designPath>`; `./` làm path tương đối thư mục đó, đã spike). Dòng `- Trạng thái:` của blob HEAD, bỏ khoảng trắng hai đầu, phải bằng dòng của file làm việc. Khác hoặc `git show` lỗi → `null`.
  5. Trả `{ branch, head }`.
- **Chữ ký `git`** giống `defaultGit` của `status.mjs`: `git(args, cwd)` ném lỗi khi lệnh thoát khác 0. Mặc định trong `check-request.mjs` dùng `execFileSync('git', ['-C', cwd, ...args], { timeout: 3000, stdio: ['ignore','pipe','ignore'] })`. Mọi lỗi bắt trong hàm, trả `null`.
- **`checkRequest`** nhận thêm tuỳ chọn `mergedInto` (kết quả hàm trên hoặc `null`/thiếu = tắt), cùng kiểu với `changedSpecs`/`readSpec`: lời gọi cũ không đổi hành vi. Khi có giá trị, cảnh báo `W25` tại dòng Trạng thái của `design.md`: `nội dung nhánh <branch> đã có trong <head>: nếu đã merge vào nhánh gốc, đặt "merged <hash>" và xoá plan.md`. `main()` tính `mergedInto` từ `design.md` của thư mục đang kiểm.
- **Vì sao đặt ở `check-request.mjs`:** `status.mjs` đã import `requestStatusToken`, `STATUSES`, `parsePartTable` từ file này; thêm một import cùng nguồn không tạo phụ thuộc mới. Module mới chỉ cho một hàm là thừa. [giả định] `status.mjs` import được hàm mới mà không vòng phụ thuộc (hiện nó đã import từ file này).

### B. W26 (`check-request.mjs`)
- **Điều kiện bật:** Trạng thái là `merged`, hoặc `mergedInto` khác `null`.
- **Tìm ADR:** trong `requirement.md` và `design.md`, các link markdown `](<href>)` trỏ tới `.md` nằm dưới `docs/decisions/` (resolve theo thư mục request, bỏ `#fragment`). Link ra ngoài `docs/decisions/` bị bỏ qua, cùng cách `readSpec` chặn đường dẫn ra ngoài `docs/specs`.
- **Đọc ADR:** tuỳ chọn mới `readDecision(absPath)` do `main()` cấp (như `readSpec`); thiếu = tắt W26.
- **Khớp Proposed:** dòng bắt đầu (sau `-`/`*`/`**` tuỳ chọn) bằng `Trạng thái:` hoặc `Status:` rồi `Proposed`, không phân biệt hoa thường; `docs/decisions/_TEMPLATE.md` không phải ADR thật nên không nằm trong link. Hai định dạng của repo: `- Trạng thái: Accepted (2026-10-21)` ở ADR đã có; template nêu `<Proposed | Accepted | Superseded by ADR-xxxx>`.
- **Cảnh báo:** `W26` tại dòng link: `ADR <tên file> còn Proposed khi request đã merged: người chốt Status (engineering-adr)`.

### C. `aip status --requests` (`cli/lib/status.mjs`, `listOpenRequests`)
- Giữ khối dò `feature/<slug>`. Thêm nguồn hai: `inProgressMergedInto({ designPath: <docsRoot>/docs/requests/<name>/design.md, git })`, khác `null` thì `suspectMerged = true`. `suspectMerged = nguồnCũ || nguồnMới`.
- `git` là tham số có sẵn của `listOpenRequests`, nên test tiêm git giả như hiện nay. Không đổi `--json` (`{ name, status, suspectMerged }`) hay mã thoát.
- Spec `cli-wizard/R9` đổi: thêm câu nguồn hai (xem mục Ảnh hưởng spec).

### D. `ledger.mjs --minors`
- Cạnh `listRulings`, thêm `listMinors` dùng cùng cơ chế đọc ledger root rồi part (hàm đọc dùng chung nếu tách gọn, không chép vòng lặp). Lọc dòng bắt đầu `minor (deferred):`; in `- [<part>] <dòng>`; rỗng → `(không có minor hoãn)`; exit 0. Rẽ `--minors` trước mọi kiểm dòng như `--rulings` (không bao giờ ghi thành dòng ledger); `--minors` ở vị trí `planArg` → usage, exit 2. Cập nhật chuỗi `usage` và dòng chú thích đầu file.
- [giả định] Mọi dòng minor có tiền tố `minor (deferred):` (theo `task-loop.md` dòng 70); dòng viết sai tiền tố không được liệt kê.

### E. Chỉ dẫn (`finish.md`, `prompts/final-review.md`, `design.template.md`)
- **`finish.md` bước 1 "Cập nhật docs":** thêm hai ý. (a) Chép minor: lấy bằng `ledger.mjs <plan.md gốc> --minors`, chép vào `## Minor còn mở` của `design.md` (mục tuỳ chọn, bỏ khi rỗng), giữ `— task <n>`, thêm `(đã sửa <hash>)` cho minor đã sửa ở vòng review cuối. (b) Soát docs lỗi thời theo R3.
- **`finish.md` G3 (bước 7):** thêm vào tin nhắn G3 hai khối: ADR `Proposed` mà `requirement.md`/`design.md` link tới (người dùng chốt Status), và các mục `## Minor còn mở` (mục nào thành follow-up). Bước 3 (`check-request.mjs`) nêu thêm W25/W26 là cảnh báo người dùng phải xử lý hoặc ghi vào `remaining_risks`. Sửa mục "Mục lục" của `finish.md` khi thêm H2 mới (contract 81); chỉ thêm đoạn trong mục có sẵn thì không đổi mục lục.
- **`final-review.md`:** thêm một mục vào "Cách làm": đối chiếu `CLAUDE.md` (ngoài khối baseline), `README.md`/`README_VI.md`, `project-knowledge/*` với điều design đổi; kiểm bằng `grep`/`ls` rằng đường dẫn và lệnh được trích còn tồn tại trước khi trích; câu lệch là finding có `file:line` (mức theo thang của contract, thường `minor`, `major` nếu lệnh hướng dẫn chạy sai).
- **`design.template.md`:** thêm `## Minor còn mở` (tuỳ chọn) sau `## Rủi ro và câu hỏi mở`. [giả định] `check-request.mjs` không cảnh báo H2 lạ của `design.md`; AC2.3 kiểm.

### F. Tách test (`backend-testing`, `backend-code-review`)
- **`backend-testing/SKILL.md`:** thêm quy tắc ở bước 0 hoặc bước 2 (plan chọn chỗ đọc hợp): lệnh test mặc định phải xanh không cần Docker; test cần container tách bằng `*IT` + failsafe (Maven), task `integrationTest` (Gradle), marker `@pytest.mark.integration` (pytest) loại khỏi lần chạy mặc định; sửa dòng Gradle ở bước 0 cho khớp. Thêm hàng `T6` vào `## Bảng gate`: "Test cần container tách khỏi lệnh test mặc định (`*IT`/`integrationTest`/marker)" | bước 2 | "Đổi tên hoặc gắn marker trước khi báo xong". Cập nhật `references/java-python-testing.md` nếu nó nêu cách đặt tên trái quy tắc (plan đọc rồi quyết; ngoài danh sách file thì không đổi).
- **`backend-code-review`:** trục 5 "Test coverage" của `references/review-dimensions.md` thêm một dòng: test **thêm trong diff** dùng Testcontainers hoặc DB/broker thật mà tên `*Test` và không marker/hậu tố tách (chạy ở pha unit) là `major`; test cũ ngoài diff không báo. Chọn `review-dimensions.md` vì trục 5 đã nêu Testcontainers; không đổi `SKILL.md` trừ khi trục 5 không đủ chỗ.

### G. Tài liệu repo
- `CLAUDE.md` dòng 58 liệt kê "warns W1–W24": sửa thành W1–W26 và nêu W25/W26 một cụm ngắn; mô tả `ledger.mjs` thêm `--minors` nếu dòng đó nêu `--rulings`.
- Spec sống (mục Ảnh hưởng spec) cập nhật ở bước gộp của `finish.md`, không ở đây.

### H. Trang review (part 02; `cli/lib/review.mjs`, `cli/lib/args.mjs`, `cli/index.mjs`)
- **Lệnh.** Cờ `--review` của `aip status`; `aip status` không tham số và `--requests` giữ nguyên. `--review` đi kèm `<request>`, `--part` hoặc `--watch` → stderr và exit 2 (luật giống `--requests`). `--json` in model; `--html` ghi `<gốc repo chính>/.aip/review.html` (cạnh `.aip/runs/`, đã git-ignore) và in đường dẫn; mặc định in text gọn (số đếm từng tab và các dòng Cần bạn xử lý). Chỉ đọc file và git đọc (`rev-parse`, `rev-list`, `log`, `diff --name-only`, `show`); lỗi git thì phần đó ghi "không đọc được", không ném lỗi. `aip --help` thêm một dòng `--review`; README.md/README_VI.md mục lệnh status nếu có.
- **Model (`buildReview`).** Bốn nhóm. Dùng lại, không chép: `requestStatusToken`, `inProgressMergedInto`, bộ đọc ADR của W26, `parsePartTable`, danh sách file cho phép của R6 (không mốc ngày), `buildStatus` (lấy `needs` cho request có ledger). Git giả tiêm như `status.test.mjs`.
  1. **Cần bạn xử lý** (Loại, Mục, Việc cần làm): Chưa đóng (W25), ADR chờ chốt (kèm request link tới), Minor còn mở (dòng của `## Minor còn mở` không có "đã sửa"), Plan sót (merged mà còn plan, W16), File làm việc sót (R6), Thiếu trạng thái (không design hoặc token lạ; brief/requirement có dòng Trạng thái thì dùng), Part vướng (`needs` của `buildStatus`).
  2. **Đang dở** (Ngày, Request, Trạng thái chỉ token, Task, Rủi ro): draft/approved/in-progress, trừ request dính W25. Dòng Trạng thái đầy đủ ở `title` và Chi tiết. Task = số `Task n: complete` trong ledger trên số `### Task` trong plan. Rủi ro = số ý mục Rủi ro. Tab trỏ sang `status.html` cho request đang chạy.
  3. **Thay đổi spec 30 ngày** (Ngày, Năng lực, Yêu cầu = thêm/đổi/bỏ + ID, Request): hàng bảng Lịch sử của mọi `docs/specs/*/spec.md` có ngày trong 30 ngày.
  4. **Đã xong** (Ngày, Request, Merge = hash), mới nhất trước.
- **Chi tiết** (`<details>`, tab 2 và 4). "Vấn đề cần giải quyết": tối đa 6 ý, mỗi ý ≤ 240 ký tự, từ mục `## Vấn đề…` của design, không có thì `## Yêu cầu gốc` của requirement, rồi `## Vấn đề…` của brief; mục danh sách → mỗi mục một ý, đoạn văn → tách câu ở dấu chấm. Tab 2 thêm Trạng thái đầy đủ, "Hướng đã chốt" (≤ 5 ý của `## Quyết định đã chốt`), "Rủi ro và câu hỏi mở" (≤ 4 ý). Tab 4 thêm "Hệ thống làm được gì mới" (các R request thêm/đổi theo bảng Lịch sử spec, mỗi dòng `ID (thêm/đổi): câu R` ≤ 260 ký tự, dải "x/R1 đến x/R6" mở thành từng ID; không có thì "Request không ghi thay đổi spec sống") và "Việc đã giao (từ git)": commit của nhánh trong commit merge (`<hash>^1..<hash>^2`, `--no-merges`; commit không phải merge thì chỉ commit đó), dòng quy mô "n commit · m file (top 5 thư mục) · k AC", nhóm theo type (Tính năng/Sửa lỗi/Refactor/Test/Tài liệu/Khác), mỗi commit hiện dòng đầu body (bỏ dòng kết thúc bằng ":" và dòng ≤ 15 ký tự, bỏ `- `; không có body thì header bỏ `type(scope):`), tối đa 6 mỗi nhóm kèm "… n commit khác". Hash là token hex 7–40 đầu tiên sau `merged` trong dòng Trạng thái; không đọc được thì ghi rõ. Cuối Chi tiết: file docs còn giữ của request và ADR liên quan.
- **HTML.** Một file, không CDN, chạy bằng `file://`, sáng/tối theo `prefers-color-scheme`. Mọi chữ từ docs/git được escape; chỉ `code` và `b` dựng từ backtick và `**`. Bốn thẻ số làm tab (`role=tab`), tab ghi vào `#hash`, mặc định tab 1. Bảng phân trang 15 dòng (Trước/Sau, "Trang x/y · n dòng"; nhãn trang đầu render sẵn ở server). Cột Request giãn phần còn lại; cột phụ `width:1%; white-space:nowrap`. Quy tắc trích dữ liệu lấy từ prototype `.aip/runs/2026-12-07-request-closure-hygiene/review-demo.mjs` (git-ignore); plan chép quy tắc vào mã và test, không phụ thuộc file đó.
- **Skill `core/skills/aip-status/SKILL.md`.** Thêm quy trình "xem tổng quan": `aip status --review --html` rồi đưa lên panel; CLI thì text. `description` thêm trigger kiểu "AI đã làm gì", "tổng quan request", "review việc đã xong", "cần tôi xử lý gì", ≤ 450 ký tự (`skill-quality/R5`, contract 40-conventions), phần "Không dùng khi" giữ nguyên. Thêm prompt positive viết mù vào `test/routing/aip-status.json` (file có thật). `node scripts/routing-score.mjs` không tụt dưới `test/routing/rank1.lock.json`; tụt thì giữ `description` cũ, chỉ đổi thân skill.

### I. Giữ file sau merge (part 01; W27)
- **Danh sách cho phép:** `brief.md`, `requirement.md`, `design.md`, `plan.md`, `report.md`, `evol.jsonl`, thư mục `parts/`, `research/`. Hàm export `strayRequestFiles(dir, { since })` trong `check-request.mjs` (tên gợi ý) trả các mục còn lại; `since` bật mốc ngày: thư mục không tên `<yyyy-mm-dd>-<slug>` hoặc ngày trước 2026-12-07 trả rỗng (cùng cách W10 dùng `SPEC_SINCE`). `main()` đọc `readdir` rồi truyền cho `checkRequest` qua tuỳ chọn mới `strays`; thiếu = tắt W27.
- **W27:** mỗi mục lạ một cảnh báo `<tên>: file làm việc nằm ngoài tài liệu quyết định; chuyển sang .aip/runs/<request>/`.
- **Chỉ dẫn:** `finish.md` bước 1 và `artifact-templates/references/docs-conventions.md` nêu quy tắc giữ file. Part 01 grep "docs/requests" trong `core/skills/plan-execution`: chỗ nào hướng dẫn ghi file làm việc (brief/review từng task, log) vào thư mục request thì sửa sang `.aip/runs/` (dòng 215 của `task-loop.md` nói về `ledger.mjs` với plan của part, không phải file làm việc, nên giữ).

### Kiểm thử
| AC | Tầng | Test |
|---|---|---|
| AC1.1 | Contract, repo git thật trong thư mục tạm | `test/contract/35-artifact-templates.contract.mjs` |
| AC1.2–AC1.5 | Contract, git giả tiêm (hàm có tham số `git`) | cùng file; một ca tham số hoá cho AC1.4 |
| AC1.6 | Unit | `test/status.test.mjs` (khối `listOpenRequests`, thêm ca vào bảng `cases`) |
| AC1.7, AC1.8, AC2.2, AC2.3 (template), AC3.1, AC3.2, AC4.1–AC4.3 | Pin nội dung | `test/content/59-request-closure-hygiene.pin.mjs` |
| AC2.1 | Contract | `test/contract/98-ledger-rulings.contract.mjs` |
| AC2.3 (không cảnh báo) | Contract | `test/contract/35-artifact-templates.contract.mjs` |
| AC5.1–AC5.8 | Unit, fixture thư mục + git giả tiêm; HTML kiểm chuỗi | `test/review.test.mjs` (mới, thêm vào `package.json`) |
| AC5.9–AC5.11 | Pin nội dung, routing tất định | `test/content/59-request-closure-hygiene.pin.mjs`; `node scripts/routing-score.mjs` |
| AC6.1 | Contract | `test/contract/35-artifact-templates.contract.mjs` |
| AC6.2 | Unit | `test/review.test.mjs` |
| AC6.3 | Pin nội dung | `test/content/59-request-closure-hygiene.pin.mjs` |
| AC6.4 | Kiểm lệnh | `git diff master --name-status` |
| AC7.1–AC7.4 | Phát hành, phạm vi | `versions.mjs --lock`, `npm test`, `git diff master --name-only` |

Mỗi hành vi một test ở tầng thấp nhất bắt được lỗi: W25 cần git thật một lần (AC1.1: `git show HEAD:` là chỗ dễ sai), còn lại dùng git giả. Không chạy eval thật.
## Bảng part
| Part | Phụ thuộc | Song song | Trạng thái |
|---|---|---|---|
| 01-dong-request | — | — | merged ea1106a80864d2884d28ae66987daca7679bc6c7 |
| 02-trang-review | 01-dong-request | — | merged c3900ede59a137187a0b5b88a4fc22cde7ab9738 |

Part 01: R1–R4, R6 (W25, W26, W27, `ledger --minors`, chỉ dẫn, `backend-testing`). Part 02: R5. Part 02 cần hàm `inProgressMergedInto`, bộ đọc ADR và danh sách file cho phép của part 01 nên chạy sau. AC chỉ khai ở `requirement.md`.
## Ảnh hưởng spec
Đã đọc `docs/specs/README.md`. Số R cuối: `artifact-templates` R18, `cli-wizard` R10, `workflows` R32.
- artifact-templates: thêm R19, thêm R20, thêm R21
- cli-wizard: đổi R9, thêm R11
- workflows: đổi R19, đổi R24

Giải thích: R19, R20, R21 của `artifact-templates` là W25, W26, W27 (giữ file sau merge). `cli-wizard/R9` đổi vì `suspectMerged` có nguồn thứ hai; `cli-wizard/R11` là `aip status --review`. `workflows/R19` cũng nêu quy tắc giữ file ở bước docs của `finish.md`. `workflows/R19` nói về Trạng thái `design.md` ghi ở mọi lựa chọn G3 và dòng nhắc merge tay: thêm kiểm sau merge và ADR `Proposed` ở G3. `workflows/R24` nói về `Ruling:` và `ledger.mjs --rulings`: thêm `--minors`, mục `## Minor còn mở` và soát docs ở bước docs. Nội dung `backend-testing` và `backend-code-review` (R4) không thuộc năng lực nào trong `docs/specs/` (README liệt kê 8 năng lực, không có nội dung skill backend), nên không khai.
## Ngoài phạm vi và anti-goal
- Non-goal: xoá hay di chuyển file của request cũ (dọn là việc riêng); trang review có nút hành động hay ghi lại file; thay `status.html` của request đang chạy; hook `session-start`; script tự sửa Trạng thái hay ADR; dò reflog hoặc nhánh đã xoá ngoài dòng Trạng thái; script soát docs lỗi thời (R3 chỉ là chỉ dẫn); đổi cách dò `feature/<slug>`; sửa project backend đã chấm (chỉ đọc làm bằng chứng); đổi `plugins/engineering`; chạy eval thật.
- Anti-goal: ghi đường dẫn tuyệt đối máy người dùng; tên project hoặc test thật của project đã chấm trong nội dung dưới `plugins/` và `core/` (contract 57); cảnh báo W25 khi git lỗi; chèn HTML thô từ docs vào trang review; nạp tài nguyên ngoài (CDN, font) trong trang review.
## Ràng buộc
- Danh sách file được phép đổi nằm ở AC7.4 của `requirement.md`.
- Ngôn ngữ đo được: không dùng "đảm bảo", "loại bỏ" cho W25/W26; chúng là cảnh báo gợi ý.
- Mọi comment mới trong mã theo `AGENTS.md` (tiếng Việt, 1–2 dòng, chỉ lý do).
## Để builder quyết
- Tên hàm dùng chung và vị trí chính xác của hai quy tắc trong `backend-testing/SKILL.md`.
- Có tách hàm đọc ledger dùng chung cho `listRulings`/`listMinors` hay không: chỉ tách khi bớt được vòng lặp trùng, không đổi `--rulings`.
- Câu chữ từng chỉ dẫn; điều kiện: đủ ý ở mục E, F và đúng các cụm `grep` của AC.
- Số hiệu pin test nếu `59` trùng.
## Rủi ro và câu hỏi mở
- **Spike 2026-12-07 (đã kiểm):** repo tạm, nhánh `feature/x` ghi `- Trạng thái: in-progress — nhánh feature/x`, `git merge --squash` vào `master` rồi commit: `git -C docs/requests/r1 show HEAD:./design.md` in đúng dòng đó, `git -C docs/requests/r1 rev-parse --abbrev-ref HEAD` in `master`. Vậy squash cũng kích hoạt W25 (fast-forward là ca đã chấm), và `HEAD:./design.md` chạy đúng khi `git` nhận `-C <thư mục chứa design.md>` bất kể cwd của tiến trình. Chạy lại: tạo repo tạm như trên rồi chạy hai lệnh `git -C`. Rebase chưa kiểm ([Inference] cùng kết quả vì blob trên nhánh gốc vẫn chứa dòng). Working tree có thể là CRLF (`core.autocrlf`) còn blob là LF: so sánh sau khi trim hai đầu (bước 4 mục A) xử lý được `\r`.
- **Part worktree không bị W25 báo sai (đã đối chiếu).** Dòng `in-progress — nhánh <tên>` chỉ được ghi ở bước kết thúc (`finish.md`, "Chi tiết từng lựa chọn"), sau khi mọi part đã merge vào nhánh feature; nhánh `worktree-<slug>-p<nn>` tách trước đó nên không kế thừa dòng này. Ca còn lại: request đã "giữ nguyên" rồi làm tiếp bằng part mới tách từ nhánh feature; khi đó W25 báo, và câu cảnh báo vẫn đúng về nội dung (xem ý dưới).
- **Nhánh con (quyết định của agent).** Đứng trên nhánh tách từ nhánh feature (vd nhánh bugfix ở ca đã chấm) khi nhánh feature chưa vào nhánh gốc: W25 vẫn báo. Không thêm điều kiện "nhánh nêu tên còn tồn tại mà không là tổ tiên HEAD" vì ở ca này nhánh feature là tổ tiên của HEAD, điều kiện đó không lọc được. Câu cảnh báo viết trung tính "nội dung nhánh `<branch>` đã có trong `<head>`" thay vì khẳng định đã merge vào nhánh gốc.
- **Git giả của `test/status.test.mjs`** phải trả lời thêm `rev-parse --abbrev-ref HEAD` và `show HEAD:<path>`; mở rộng giả trong file đó (đã nằm trong AC7.4).
- **W25 chỉ bắt dòng `in-progress` có tên nhánh.** Request để `approved` hoặc `draft` rồi merge tay không bắt được; `suspectMerged` cũ chỉ bắt khi nhánh `feature/<slug>` còn.
- **Cảnh báo không chủ động.** Phải chạy `check-request.mjs` hoặc `aip status --requests` (đánh đổi của hướng A).
- **Minor "đã sửa" đánh dấu tay.** Session chính có thể quên; ledger không có dấu này.
- **Nhiều file chung `plugins/_versions.lock.json`:** chạy `--lock` một lần cuối mỗi part, sau build và bump của part đó.
- **Trang review đọc nhiều file và gọi git theo từng request** (92 request ở repo aip). [giả định] Chạy vài giây, chưa đo; plan đo trên repo này và gom git theo lô (`rev-list`, `log`) nếu chậm. Mỗi lệnh git `timeout` 3000 ms như `defaultGit`.
- **Quy tắc trích "Vấn đề" và dòng body là heuristic.** Tách câu ở dấu chấm có thể cắt sai ở số thập phân hoặc tên file; chỉ ảnh hưởng chữ hiển thị. [giả định] Chấp nhận, giới hạn 6 ý và 240 ký tự.
- **W27 chỉ áp từ 2026-12-07.** Request cũ còn file làm việc chỉ hiện ở tab Cần bạn xử lý; dọn là việc riêng.
- **Mở rộng `aip-status` có thể làm routing tụt.** Ngưỡng ở `test/routing/rank1.lock.json`; dự phòng: giữ `description` cũ, chỉ đổi thân skill (khi đó phần `description` của AC5.9 bỏ và ghi lý do).
- **Test đỏ có sẵn:** ghi trong báo cáo AC7.3 nếu gặp (ca `hook-copy-alias-brace AC3.4` ngưỡng 1 giây từng đỏ theo tải máy ở request trước).
## Quyết định bổ sung khi thực thi
Chép từ ledger (`ledger.mjs <plan.md> --rulings`); ledger git-ignore nên mục này là bản bền.
- **Cách chạy:** người dùng chọn một phiên riêng cho mỗi part. Hệ quả: mất kiểm chéo task review nếu phiên part bỏ bước review.
- **W26 khử trùng:** một ADR link ở hai nơi chỉ ra một cảnh báo (design chỉ nói "tại dòng link"); người dùng chỉ thấy ít hơn một dòng, exit code không đổi.
- **Task 6 (part 01):** bảng đối chiếu khẳng định nằm ở báo cáo task, bổ sung sau; diff không đổi nên không mở vòng sửa.
- **`review-dimensions.md` không mở rộng cho test Python dùng Testcontainers không marker:** ngoài AC4.3, brief chỉ nhắm tên `*Test` Java không marker hoặc hậu tố tách.
- **AC7.4 nới thêm `plugins/frontend/.manifest.json` (frontend 1.18.9):** `frontend-init` chép `design.template.md` khi build, nên đổi template buộc bump frontend; người dùng chọn phương án này.
- **Ba ca đỏ có sẵn của `npm test` được chấp nhận:** `P4e AC1.3` (aip-gate mode full của máy) và hai ca `hook-copy-alias-brace AC3.4` (ngưỡng 1 giây, đỏ theo tải máy); `core/hooks` và `adapters` không đổi so với master. Chạy lại: `node test/validate.mjs --build`. Lần chạy cuối của part 02 chỉ đỏ `P4e AC1.3`.
- **AC5.9 phần bốn trigger trong `description` của `aip-status` không đạt:** bản `description` thêm trigger đo được positive 173/231 (74%) và negative 158/167 (94%), dưới ngưỡng khoá 76 và 95 nên giữ `description` cũ, chỉ đổi thân skill (dự phòng design mục Rủi ro cho phép, AC5.10). Nếu sai, câu như "AI đã làm gì" hay "tổng quan request" có thể không kích hoạt `aip-status`. Chạy lại: `node scripts/routing-score.mjs`. Ngày 2026-12-07 người dùng chốt giữ giới hạn 3–5 trigger và bỏ phần bốn trigger của AC5.9; không mở việc riêng (bản đủ bốn trigger lên 9 trigger, contract mẫu description đỏ, đã revert ở 8df8e526).
- **Gom lô git trong `buildReview`:** `rev-list` và `log --name-only` một lần cho mọi hash merge. Đo trên repo này (79 request): `--review --json` 18,0 s, quá ngưỡng 10 s của plan; sau gom lô 6,4 s, kết quả `deepStrictEqual` với đường từng commit. Một hash không tồn tại làm lô lỗi, `buildReview` lùi về từng commit (đúng nhưng ~16 s). Chạy lại: `node cli/index.mjs status --review --json`.
## Minor còn mở
- nit comment "what" ở `strayRequestFiles` và helper `mk` của test W27 — task 3 (đã sửa ffe64dbb)
- `finish.md` và `docs-conventions.md` mô tả W25 thiếu điều kiện blob HEAD có đúng dòng Trạng thái và W26 chưa nêu trường hợp `mergedInto` — task 6 (đã sửa ffe64dbb)
- `finish.md` bước 1 chưa nói rõ chép minor có bắt buộc không và nguồn hash của "đã sửa"; `docs-conventions.md` dòng 3 còn nói "Moved verbatim" — task 6 (đã sửa ffe64dbb)
- `CLAUDE.md` mô tả W25 rộng hơn mã (mã chỉ so dòng Trạng thái của `design.md` ở HEAD) — task 7 (đã sửa ffe64dbb)
- `artifact-templates/SKILL.md` thiếu biến thể PR nhánh của W25 và chưa liệt kê danh sách file giữ của W27 — task 7 (đã sửa ffe64dbb)
- `README.md`/`README_VI.md` còn nói W1–W24 — task 7 (đã sửa 0cadc121)
- `review-dimensions.md` ba điều kiện viết thành một cụm dễ đọc thành AND; `backend-testing/SKILL.md` bước 2 lặp quy tắc tách ở bước 0 — task 8 (đã sửa ffe64dbb)
- `aip-status/SKILL.md` mục xem tổng quan thiếu nhãn [Unverified] cho việc đưa `review.html` lên panel app desktop; `README.md` tiếng Anh dịch tên tab — task 6 (part 02) (đã sửa ffe64dbb)
- comment dài hơn 2 dòng hoặc chỉ nói "cái gì" trong `review.mjs` — review cuối (đã sửa ffe64dbb)
- `core/skills/aip-status/SKILL.md:37` nói `--review` không đi cùng `<request>`, `--part`, `--watch`, thiếu `--requests` (spec `cli-wizard/R11` đã ghi đủ; sửa dòng này phải bump core và `--lock`) — re-review (đã sửa ffe64dbb)
- "Plan sót" chỉ báo request `merged`, còn W16 báo cả `abandoned`, nên nhãn "(W16)" lệch với request `abandoned` còn plan — re-review (đã sửa ffe64dbb)

## Minor đã phân loại (2026-12-08)
- regex tách nhánh W25 dùng `\S+` nên nhánh có dấu phẩy hoặc backtick cuối cho branch sai (design A quy định regex) — task 1 — gộp follow-up F2 (check-request và review.mjs: regex nhánh/hash, trạng thái git lỗi, cột Task request chia part, tỉa test ghim chi tiết)
- test W26 chưa có ca link trong `design.md` và ca cùng ADR link ở hai file — task 2 — bỏ: bổ sung độ phủ
- W26 lọc link bằng tiền tố `../../decisions/` nên cách viết link dài tới cùng ADR bị bỏ sót (hướng an toàn) — task 2 — bỏ: hướng an toàn, đã ghi trong design
- `plugins/backend/agents/backend-test-writer.md:12-13` vẫn hướng agent đặt `*Test.java` cho test cần container, ngoài Files của task 8 — task 8 — gộp follow-up F3 (backend-test-writer và backend-testing: lệnh test mặc định khớp AC4.1)
- regex AC6.3 `docs/requests/<[^>]*>/(trial|turn|task-)` không khớp dạng thật `<ngày>-<slug>/trial-1.md`; pin theo đúng chữ AC — task 9 — bỏ: pin theo đúng chữ AC
- pin 59 AC1.8 vẫn xanh khi xoá câu ADR Proposed ở `finish.md` vì từ Proposed còn ở chỗ khác — task 9 — bỏ: bổ sung độ phủ
- `requirement.md` AC7.1 thiếu dấu phẩy giữa mục core và mục backend, không đổi nghĩa — task 10 — bỏ: không đổi nghĩa
- `Chưa đóng` chỉ có `head` null để báo không đọc được; git lỗi từng phần hiện như không có việc — task 1 (part 02) — gộp follow-up F2 (check-request và review.mjs: regex nhánh/hash, trạng thái git lỗi, cột Task request chia part, tỉa test ghim chi tiết)
- hash của `done` phân biệt hoa thường nên dòng "Merged abc1234" ra hash null (chỉ hiển thị) — task 2 (part 02) — gộp follow-up F2 (check-request và review.mjs: regex nhánh/hash, trạng thái git lỗi, cột Task request chia part, tỉa test ghim chi tiết)
- cột Task tab Đang dở là 0/0 với request chia part vì chỉ đọc `root/progress.md` và `plan.md` gốc (chính request này thuộc ca đó) — task 2 (part 02) — gộp follow-up F2 (check-request và review.mjs: regex nhánh/hash, trạng thái git lỗi, cột Task request chia part, tỉa test ghim chi tiết)
- regex `Task complete` thiếu `\b` như `status.mjs`; `readText` bỏ CR chưa có ca CRLF — task 2 (part 02) — bỏ: nit
- "Vấn đề" tách câu sau số (`6. Ứng`) và nối bảng markdown thành ý rác; `expandIds` bỏ ID lẻ khi trộn với dải, dải ngược ra rỗng — task 3 (part 02) — gộp follow-up F2 (check-request và review.mjs: regex nhánh/hash, trạng thái git lỗi, cột Task request chia part, tỉa test ghim chi tiết)
- `delivered.groups` theo thứ tự commit, không theo thứ tự nhóm chuẩn; docs chưa sort — task 3 (part 02) — bỏ: chỉ thứ tự hiển thị
- thiếu ca test body có dòng ngắn hoặc kết thúc ":"; cột Rủi ro đếm bằng `listItems` còn chi tiết dùng `itemsOf` nên lệch với Rủi ro đánh số — task 3 (part 02) — bỏ: bổ sung độ phủ
- test render chưa phủ nhánh `delivered` có groups (thứ tự, cắt 6, "n commit khác") và escape ở ô action, specChanges, done — task 4 (part 02) — bỏ: bổ sung độ phủ
- cột Ngày và các bảng Cần bạn xử lý, Thay đổi spec chưa dùng `nw`; `md` gỡ liên kết sau khi dựng `code`/`b` nên có thể để thẻ không đóng; `@import` từ docs có thể xuất hiện dạng chữ — task 4 (part 02) — bỏ: nit hiển thị
- `runReview` chưa có ca test `rename` ném EPERM cho đường lui ghi trực tiếp; khối ghi file trùng `writeHtml` — task 5 (part 02) — bỏ: bổ sung độ phủ
- `batchGit` lùi về từng commit khi một hash không tồn tại và chưa có ca test cho nhánh lùi; pin AC5.9 chỉ kiểm độ dài, `plan-execution`, `status --review` (bốn trigger bỏ theo Ruling, `requirement.md` vẫn ghi AC5.9 gốc) — task 7 (part 02) — bỏ: bổ sung độ phủ
- `ADR chờ chốt` liệt kê mọi ADR `Proposed` trong `docs/decisions/`, không xét request link tới đã merged hay chưa (khác điều kiện W26) — review cuối — bỏ: hành vi chủ ý của trang review
- regex hash của `done` lấy token hex 7–40 đầu tiên sau `merged`; số liền 7 chữ số đứng trước hash thật bị lấy nhầm — review cuối — gộp follow-up F2 (check-request và review.mjs: regex nhánh/hash, trạng thái git lỗi, cột Task request chia part, tỉa test ghim chi tiết)
- `backend-testing/SKILL.md` đặt lệnh mặc định `pytest -m "not integration"`, AC4.1 đòi `pytest` mặc định xanh không cần Docker — review cuối — gộp follow-up F3 (backend-test-writer và backend-testing: lệnh test mặc định khớp AC4.1)
- `review.html` không có meta Content-Security-Policy như `status.html` (đã escape đủ nên chỉ là lớp phụ) — review cuối — bỏ: đã escape đủ, chỉ là lớp phụ
- `--review --json --html` cho `--html` thắng, không báo — review cuối — bỏ: nit
- lý do "Part vướng" lấy thẳng từ ledger nên trang sinh ra có thể chứa đường dẫn máy (dữ liệu runtime, `.aip/review.html` git-ignore) — review cuối — bỏ: dữ liệu runtime, file git-ignore
- test ghim chi tiết cài đặt hoặc văn xuôi (chuỗi CSS, `history.replaceState`, `!status.includes('HEAD:')`) và `inProgressMergedInto` kiểm ở ba tầng (contract 35, `status.test`, `review.test`) — review cuối — gộp follow-up F2 (check-request và review.mjs: regex nhánh/hash, trạng thái git lỗi, cột Task request chia part, tỉa test ghim chi tiết)
