# Thiết kế: part frontend gọi agent frontend, và hoàn tất request nhiều repo

- Ngày: 2026-12-22
- Trạng thái: approved — người dùng duyệt G1 ngày 2026-12-22
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Xem [requirement.md](requirement.md). Tóm tắt: ở chế độ điều phối, part frontend giao cho một worker không gọi được agent
frontend. Request có part ở repo khác thì review cuối, full suite và merge chỉ tính repo chứa `design.md`, còn ba script
tìm ledger và file test sai repo.

## Quyết định đã chốt

- Phương án 1B, 2a-1 và 2b-1 (người dùng duyệt requirement ngày 2026-12-22).
- Kiểm thử: TDD.
- Cỡ việc: dự án, một nhánh, không chia part.

## Quyết định của agent

Phần lớn sinh ra từ builder check; duyệt design là duyệt cả các mục này.

- Thẻ "Cách thực thi" giữ nguyên. Chọn gì thì part vẫn chạy; part có `Repo` khác `.` luôn theo mục "Đa repo", kể cả khi
  chọn Subagent hay Inline (chạy lần lượt trong phiên).
- `plan.md` gốc chỉ chứa việc nền, không phụ thuộc part nào. Việc ở repo chứa design mà phải chờ part khác (vd frontend ở
  repo chứa design, API ở repo khác) thì thành part `Repo` `.` có Phụ thuộc. Lý do: cột Phụ thuộc không diễn đạt được
  "plan gốc chờ part".
- Part frontend do root lái theo đúng quy tắc worktree của điều phối: song song thì có worktree và nhánh part, tuần tự thì
  commit trên `feature/<slug>` của repo part, không tạo worktree; khi đó `<base>` là HEAD trước task đầu.
- Phép đối chiếu file của AC1.2 bỏ qua `docs/requests/<request>/` như `consume`. Mở rộng `**Files:**` bằng `Ruling:` thì
  root ghi thêm file vào `**Files:**` của task trong plan part trước khi đối chiếu.
- `aip status` tự thêm repo của các part (cột `Repo`) vào danh sách gốc ledger, không đòi `--ledger-root`. Không có bước này
  thì ledger chuyển sang repo part làm trang trạng thái báo part chưa làm.
- Hook `session-start` và `evol-remind` không đổi: root đọc lại ledger từng part mỗi lần được đánh thức.

## Thiết kế

### 1. Part frontend trong chế độ điều phối

"Part frontend" là part có ít nhất một task `FE-UI`, `FE-INT` hoặc `E2E` trong `parts/<nn>-<part-slug>/plan.md`.

`orchestrator.md`:

- Bước "Giao": khi `partRunner` là `subagent` (hoặc cột `Chạy` là `subagent`), part frontend không giao cho worker. Root
  làm theo mục "Subagent + review song song" của `task-loop-parts.md` cho part đó; part còn lại giao worker như hiện nay.
  Trần 3 part có việc nền tính chung cho cả worker và part do root lái.
- Bước "Thu" đến "Không đạt" áp cho worker và phiên part. Part do root lái không có `report.md` nên không chạy `consume`.
  Sau `Part: complete`, root đối chiếu `git -C <repo> diff --name-only <base>..<nhánh part>` với hợp `**Files:**` của part
  và kiểm cây sạch; có file ngoài hoặc còn file chưa commit thì không merge, sửa theo vòng sửa của task loop. Đạt thì
  merge và ghi ledger như bước "Đạt".

`task-loop-parts.md` (nhánh `subagent` ở bước 3), `task-loop.md` và `task-size.md` (đoạn "Phạm vi" của cỡ task) và
`inline.md` (mục "Subagent part") đổi câu chữ cho khớp: chỉ part không phải frontend của chế độ điều phối mới giao cả part
cho một worker. Cụm đang được pin "chế độ inline và part của chế độ điều phối part" giữ nguyên, thêm điều kiện phía sau.

### 2. Một part ở repo khác

- `plan-structure.md`, mục "Phía gọi bị ảnh hưởng": việc ở repo chứa design nằm trong `plan.md` gốc; phía gọi ở repo khác
  mới thành part. Chỉ có một part thì chạy bằng "Chạy theo part", vì chế độ điều phối cần ít nhất hai part.
- `task-loop-parts.md`, mục "Chế độ part": part có `Repo` khác `.` thì worktree, nhánh, ledger và merge theo mục "Đa repo"
  của `orchestrator.md`.
- `orchestrator.md`, mục "Đa repo": thêm cách tạo nhánh tích hợp ở repo khác. Trước part đầu tiên của repo đó, root kiểm
  cây sạch ở file đã theo dõi, tạo `feature/<slug>` từ nhánh đang checkout của repo, và ghi vào ledger `root/` dòng
  `Repo <đường dẫn>: base <nhánh> <hash>`. Nhánh đang checkout không phải nhánh mặc định của repo thì hỏi người dùng. Cây
  bẩn thì dừng.

### 3. Script tìm đúng repo của part

`workspace.mjs`:

- Plan là `parts/<nn>-<part-slug>/plan.md` và `design.md` của request có cột `Repo` khác `.` cho part đó: workspace nằm ở
  gốc repo chính của repo part, bất kể thư mục đang đứng. Đường dẫn `Repo` tính giống `dispatch.mjs` (`repoRoot`), để
  `brief`, `status`, `ledger.mjs`, `task-brief.mjs` cùng trỏ một chỗ. Repo không phải repo git thì thoát lỗi, không lui về
  repo hiện tại.
- Plan gốc, request không có cột `Repo`, hoặc `Repo` là `.`: như cũ.
- Thêm hàm liệt kê mọi gốc `.aip` của một request (repo đang đứng, worktree, repo của từng part).

Nơi dùng:

- `ledger.mjs --rulings|--minors|--incidents` và `evol.mjs measure` đọc ledger ở mọi gốc đó. Thiếu bước này thì `Ruling:`
  và minor của part ở repo khác biến mất khỏi review cuối và G3.
- `review-package.mjs --plan <plan của part>`: chạy git trong repo part khi thư mục đang đứng thuộc repo khác.
- `cli/lib/status.mjs`: gốc ledger gồm thêm repo của các part đọc từ Bảng part.

`check-request.mjs`: `parsePartTable` đọc thêm cột `Repo`; đường dẫn test trong `parts/<nn>-<part-slug>/plan.md` được tìm
từ gốc repo của part, kể cả nhánh đọc dòng thêm mới khi có `--base`. `--tests` giữ nguyên.

### 4. Review cuối và kết thúc nhánh nhiều repo

"Repo của request" là repo chứa `design.md` cộng mọi `Repo` trong Bảng part.

`final-review.md`: mỗi repo có thay đổi tạo một review package riêng (`MERGE_BASE` lấy theo base của repo đó, `--plan` là
plan gốc hoặc plan của part ở repo đó). Reviewer của mỗi phía nhận mọi package có file phía mình. Vẫn một lần sửa và một
lần re-review cho cả request.

`finish.md` thêm mục "Nhiều repo" và dòng mục lục, chỉ áp khi Bảng part có `Repo` khác `.`:

1. Docs và spec sống cập nhật ở repo chứa design; docs của repo khác sửa trên nhánh feature của repo đó.
2. Full suite chạy ở từng repo có thay đổi, theo `project-knowledge/quality-bar.md` của repo đó; mỗi repo một dòng ledger
   `Suite: green <hash> — <lệnh> exit 0 (repo <đường dẫn>)`, và "dòng mới nhất" tính theo từng repo. Tự rà soát
   (`self-review.md`) lấy mốc so sánh, diff và chạy lại suite theo từng repo; lượt quét nhận diff của mọi repo.
3. G3 là một câu hỏi, nêu cho từng repo: diff, nhánh feature, nhánh gốc. Lựa chọn (merge local, push + PR, giữ nguyên) áp
   cho mọi repo đã nêu.
4. Merge local chạy hai pha. Thứ tự repo theo cột Phụ thuộc: repo của part được phụ thuộc đứng trước; không có phụ thuộc
   giữa hai repo thì repo chứa design đứng trước. Pha một: ở từng repo theo thứ tự đó, checkout nhánh gốc, `git merge --no-ff
   --no-commit`, chạy full suite trên cây đã merge (bỏ được theo cùng điều kiện như một repo). Một repo lỗi thì
   `git merge --abort` ở mọi repo đã chuẩn bị, không commit gì. Pha hai: commit merge theo cùng thứ tự; commit lỗi thì
   dừng, báo repo nào đã và chưa merge, không revert.
5. `design.md` ghi `merged <hash repo chứa design>` ở Trạng thái và một dòng hash cho mỗi repo khác.
6. Push + PR: mỗi repo push nhánh feature và một PR. Dọn nhánh, worktree theo từng repo.

## Ảnh hưởng spec

- workflows: đổi R14, R36, R37
- workflows: thêm R46
- artifact-templates: đổi R6

## Ngoài phạm vi và anti-goal

- `dispatch.mjs brief --ci`, part chạy `inline`, phiên part (`session`): không đổi cách chạy.
- Không tự mở quyền `confined` cho repo thứ hai; không tạo spec sống ở repo thứ hai.
- Không sửa `SKILL.md` của `plan-execution` và `workflows/`.

## Ràng buộc

- Nhánh đã chứa `master` local `4c4928d4` (có `fe-consumer-planning`).
- Pin `test/content/70-fe-consumer-planning.pin.mjs` giữ câu "mỗi repo một part"; quy tắc mới thêm sau câu đó.
- Script chỉ dùng built-in của Node; request không có cột `Repo` cho kết quả y như cũ.
- `core` và `engineering` bump một lần, `versions.mjs --lock`.

## Kiểm thử

| AC | Tầng |
|---|---|
| AC2.2 | Test chạy script thật với hai repo tạm: `ledger.mjs`, `task-brief.mjs`, `review-package.mjs`, `--rulings` |
| AC2.3 | Test `check-request.mjs` với hai repo tạm |
| AC2.2 (`aip status`) | Test `aip status` với hai repo tạm, không truyền `--ledger-root` |
| AC1.1–AC1.3, AC2.1, AC2.4, AC2.5 | Pin trong `test/content` |
| AC3.1 | `npm test` |

## Để builder quyết

- Tên hàm, chỗ đặt hàm đọc Bảng part dùng chung giữa `workspace.mjs` và `dispatch.mjs`.
- Câu chữ của các mục mới.

## Rủi ro và câu hỏi mở

- [Inference] `Repo` là đường dẫn tương đối tính từ `git rev-parse --show-toplevel` của thư mục request. Request nằm trong
  worktree thì `../repo-b` trỏ sai chỗ; `dispatch.mjs` hiện cũng vậy. Thiết kế giữ cùng một cách tính và không sửa ở đây.
- [Unverified] Mode `confined` có chặn phiên ở repo chứa design chạy git ở repo thứ hai hay không.
- Merge nhiều repo không nguyên tử: pha hai vẫn có thể dừng giữa chừng.
- `check-request.mjs --base <ref>` mà ref không có ở repo part thì đọc cả file test (như khi git lỗi hiện nay), nên ID AC
  cũ trong file đó có thể làm W7 không báo.
- Request nằm trong worktree của repo chứa design: ngoài `dispatch.mjs` và `aip status`, nay `ledger.mjs` và
  `check-request.mjs` cũng thoát lỗi "không phải repo git" với `Repo` tương đối (thử với hai repo tạm ở review cuối).
  Cách chạy được hiện nay: chạy request ở checkout chính.

## Quyết định bổ sung khi thực thi

- Ô `Repo` bọc backtick làm `dispatch.mjs` lỗi là vi phạm AC2.2, nên sửa thêm ở `dispatch.mjs` dù plan không kê file này.

## Minor đã phân loại (2026-12-22)

- `requestRoots` chưa bỏ part Trạng thái `bỏ`, repo thiếu thì lệnh đọc ledger lỗi — task 1 — gộp follow-up F1 (đọc cột Repo)
- cột `Repo` nhận đường dẫn tuyệt đối và UNC — task 1 — gộp follow-up F1 (đọc cột Repo)
- `Repo` tương đối sai khi request nằm trong worktree của repo design — task 1 — gộp follow-up F1 (đọc cột Repo)
- `check-partition.mjs` không coi `-` là dấu chấm ở ô `Repo` — task 1 — gộp follow-up F1 (đọc cột Repo)
- `repoRoots` nuốt lỗi gốc của git — task 1 — bỏ: chỉ là chữ trong thông điệp lỗi
- `--rulings`, `--minors`, `--incidents` xếp theo gốc rồi mới theo part — task 2 — bỏ: chỉ thứ tự hiển thị
- `evol measure` và `aip status` ưu tiên gốc khác nhau khi ledger part có ở hai nơi — task 2 — gộp follow-up F1 (đọc cột Repo)
- `check-request.mjs --base` dùng một ref cho mọi repo nên W7 có thể không báo — task 3 — gộp follow-up F2 (base theo từng repo)
- `countBlocked` (statusline) không đếm part vướng ở repo khác — task 4 — gộp follow-up F3 (trạng thái part ở repo khác)
- `aip status` không xét commit và push ở repo của part, part đã commit có thể bị báo im lặng — task 4 — gộp follow-up F3 (trạng thái part ở repo khác)
- `runtime-signals.mjs scan` không tìm transcript ở repo của part — task 4 — gộp follow-up F3 (trạng thái part ở repo khác)
- `aip-status` SKILL.md và help của CLI còn đòi `--ledger-root` cho mọi request nhiều repo — task 4 — sửa ngay (đã sửa 73a19d47)
- hướng dẫn chưa nói git, test, commit của part chạy ở repo part — task 5 — sửa ngay (đã sửa 73a19d47)
- commit file dùng chung và Bảng part ở hai repo, hướng dẫn chưa nói thành hai commit — task 5 — bỏ: nit, hai repo thì hai commit
- hướng dẫn chưa nói ledger của plan gốc chạy ở repo chứa design — task 7 — sửa ngay (đã sửa 73a19d47)
- `ask-user.md` hàng G3 chỉ nói diff một repo và ba commit — task 7 — sửa ngay (đã sửa 73a19d47)
- thứ tự repo không xác định khi phụ thuộc vòng — task 7 — bỏ: chỉ đổi thứ tự commit ở pha hai, suite đã xanh ở pha một
- repo phụ vẫn hiện request đã xong trong `aip status` vì `Plan: complete` chỉ ghi ở repo chứa design — task 2 — gộp follow-up F3 (trạng thái part ở repo khác)
- pha hai commit lỗi thì repo chưa commit còn giữ merge dở, `finish.md` chưa nói xử lý — task 7 — gộp follow-up F4 (merge nhiều repo)
- `MERGE_HEAD` có sẵn trên cây sạch không được kiểm trước `git merge` (chữ có từ trước nhánh) — task 7 — gộp follow-up F4 (merge nhiều repo)
