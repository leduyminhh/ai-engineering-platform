# Kết thúc nhánh

Chạy sau khi review cuối sạch (không còn blocker/major mở **trong phạm vi**, hoặc phần còn lại đã có `Ruling:`/được người dùng chấp nhận). Mục tiêu: đưa
nhánh về trạng thái người dùng có thể quyết định, không tự merge hay push thay họ.

Mọi `references/…`, file `task-loop*.md`, `ask-user.md` và script (`ledger.mjs`, `autonomy.mjs`) nhắc ở đây mà không ghi
skill đều của skill `plan-execution`.

## Mục lục

- Thứ tự
- Merge local theo khoá
- Nhiều repo
- Chi tiết từng lựa chọn
- Xoá và huỷ
- Dọn theo khoá
- Đóng phiên con
- Ghi nhận

## Thứ tự

1. **Cập nhật docs.** Docs của thay đổi (README, hướng dẫn, `design.md`/`requirement.md` đổi trạng thái) theo đúng
   những gì đã làm; ghi các file docs đã đụng vào `docs_updated` của `workflow_result`. Ledger nằm trong `.aip/` không vào
   nhánh, nên mọi `Ruling:` đổi hay bổ sung quyết định của design và mọi số đo mà quyết định dựa vào (kèm lệnh chạy lại)
   được chép vào `design.md` ở bước này; comment trong code không trỏ tới ledger.
   Chép minor: lấy bằng `node <thư mục skill plan-execution>/scripts/ledger.mjs <plan.md gốc> --minors`, chép mọi
   `minor (deferred)` vào `design.md` giữ `— task <n>` ở mỗi dòng; ledger git-ignore nên không chép thì mất. Phân loại từng minor
   theo `references/minor-triage.md` (`bỏ`, `sửa ngay`, `gộp follow-up`): các mục `sửa ngay` gom vào một commit `fix(...)` trước full suite bước 4, tối đa 10 mục mỗi commit (xem `references/minor-triage.md`), với hash lấy từ `git log`. Chép các minor đã phân loại vào mục `## Minor đã phân loại (<yyyy-mm-dd>)`, dòng `— task <n> — <kết quả>`; minor chưa phân loại xong thì tạm để ở `## Minor còn mở`, mục này bỏ khi rỗng. `(đã sửa <hash>)` luôn đứng cuối dòng, sau `— task <n>` (W29 chỉ coi mục xong khi hậu tố ở cuối dòng).
   Soát docs lỗi thời: `CLAUDE.md` (phần ngoài khối baseline do `aip init` quản lý), `README.md`/`README_VI.md` và
   `project-knowledge/*` đối chiếu với điều design đổi (kiến trúc, lệnh, cấu trúc thư mục, file được nhắc mà không còn
   tồn tại); câu lệch thì sửa ngay ở bước này.
   Giữ trong thư mục request: `brief.md`, `requirement.md`, `design.md`, `plan.md` (xoá khi merged), `report.md`,
   `evol.jsonl`, `tasks.md`, `parts/`, `research/`; file làm việc để ở `.aip/runs/<request>/`.
2. **Cập nhật spec sống.** Làm theo mục `## Ảnh hưởng spec` của design: thêm, sửa hoặc gạch bỏ `R<n>` trong
   `docs/specs/<capability>/spec.md`, thêm một hàng vào bảng lịch sử của spec; capability mới thì thêm vào
   `docs/specs/README.md`. Design ghi "Không ảnh hưởng" thì bỏ qua và ghi lý do. Design ghi "Không ảnh hưởng" mà repo chưa có `docs/specs/<năng-lực>/spec.md` nào thì không tự tạo spec; cảnh báo W23 còn lại ghi vào `remaining_risks` kèm gợi ý chạy skill `engineering-spec-backfill` (plugin `engineering`).
   - Capability chưa có `spec.md`: tạo từ `<thư mục skill artifact-templates>/references/spec.template.md`. Bỏ khối
     `<!-- artifact-template … -->` đầu file, điền Mục đích, Phạm vi, các `R<n>` đúng số design khai và một dòng Lịch sử.
     Project đã chạy `aip init --full` thì `docs/specs/_TEMPLATE.md` có sẵn cùng khung.
   - Chưa có `docs/specs/README.md`: tạo từ `<thư mục skill artifact-templates>/references/specs-readme.template.md`,
     bỏ khối `<!-- artifact-template … -->`, rồi thêm dòng capability vào bảng.
3. **Chạy `check-request.mjs`** trên thư mục request (`node <thư mục skill artifact-templates>/scripts/check-request.mjs
   docs/requests/<ngày>-<slug>/`, kèm `--base <nhánh gốc>` để W7 chỉ tính test thêm trong nhánh và W13 kiểm spec sống). Cảnh báo nào còn lại phải sửa hoặc ghi vào
   `remaining_risks`; không xoá mục `**Files:**` hay test để làm cảnh báo biến mất. W25 (request còn `in-progress` mà nhánh nêu tên không phải nhánh hiện tại và blob HEAD của `design.md`
   đã mang đúng dòng Trạng thái đó, thường do merge tay sau khi giữ nguyên) và W26 (ADR còn `Proposed` khi request đã merged hoặc W25 báo) là
   việc của người dùng: đặt `merged <hash>` và xoá plan, hoặc người chốt Status theo `engineering-adr` (khi đã cài); chưa xử lý thì ghi
   vào `remaining_risks`.
4. **Full suite** của mọi component bị chạm và component phụ thuộc vào chúng, chạy một lần, chọn theo component chứ không
   theo từng test. Lệnh lấy từ `project-knowledge/quality-bar.md`, mục `## Lệnh kiểm`: các dòng có `Phạm vi` trùng component bị chạm hoặc `toàn project`; component là thư mục chứa file build của file đã đổi (monorepo: `be`, `fe` hoặc tên module), cùng cách `references/quality-bar-setup.md` đặt `Phạm vi`. File thiếu, hoặc không dòng nào khớp: dò theo `references/quality-bar-setup.md`, ghi lệnh dò được vào evidence, không hỏi và không ghi đè hay thêm dòng vào file. Nếu thay đổi cần bước phát hành theo quy ước dự án (bump version, cập nhật lock), làm trước lần chạy
   này. Đỏ → dừng: sửa trong phạm vi plan rồi chạy lại, hoặc báo `blocked`. Không đưa menu khi suite còn đỏ.
   Xanh thì session chính ghi một dòng ledger nguyên văn `Suite: green <hash> — <lệnh> exit 0` (hash là HEAD lúc chạy).
4b. **Tự rà soát.** Làm theo `references/self-review.md` (năm bước; không chặn merge). Nếu bước sửa có commit thì chạy lại full suite
   của bước 4 trước khi sang bước 5 khi điều kiện ở mục "Thứ tự sau bước sửa" của `self-review.md` đạt (commit sau `Suite: green` đụng ngoài thư mục request); đỏ thì dừng và báo như bước 4. Kết quả trình ở thẻ G3 (bước 7).
5. **Gom `Ruling:`.** Đọc ledger (request chia part: ledger `root/` và mọi ledger part), liệt kê mọi dòng `Ruling:` (cùng `minor (deferred)` còn mở) và đưa vào trường `rulings`
   của `workflow_result` (định dạng theo contract đầu ra, `core:principles`); `Ruling:` lấy bằng `ledger.mjs <plan.md gốc> --rulings`. Trình các dòng này cho người dùng cùng
   diff cả nhánh ở G3 (bước 7); dòng nào thuộc loại dừng hỏi của `task-loop-review.md` thì nêu riêng để người dùng quyết. Ruling mà review cuối gắn nhãn cần người dùng quyết (`ruling_review[]`: `matches: false`, cờ số đo không có lệnh chạy lại, lý do sai với code) cũng nêu riêng trong thẻ G3, kèm nhãn và lý do, không gộp vào danh sách Ruling thường.
   Liệt kê trong thẻ G3 mọi finding **ngoài AC, đổi hành vi hoặc API** (`task-loop-review.md`, mục "Nhận review"), mỗi mục kèm hệ quả.
   Người dùng chọn "làm" cho mục nào thì ghi mục đó thành follow-up (request hoặc task riêng, làm sau khi nhánh xong); không chạy tiếp trong nhánh và không thêm lane mới.
6. **Chọn nhánh gốc đề xuất** (nhánh sẽ merge vào hoặc làm đích của PR), không hỏi riêng: một ứng viên thì nêu nó trong
   tin nhắn G3; nhiều ứng viên thì không đoán, liệt kê và hỏi chọn ngay trong tin nhắn G3 (bước 7). Chạy
   `git remote`: kết quả rỗng thì repo chưa có remote, lựa chọn push + PR ghi "không khả dụng: repo chưa có remote" và
   không gợi ý lệnh `git push`.
7. **G3.** Theo `ask-user.md`: mở diff cả nhánh ở pane diff trước, rồi hỏi bằng lựa chọn bấm được (`mergeLocal: true`: Duyệt / Sửa thêm / Giữ nguyên; thiếu khoá: 3 lựa chọn bên dưới), không chỉ viết câu hỏi bằng chữ. Thẻ G3 hiện người duyệt phụ của `Người duyệt diff G3` (nếu có) cạnh người dùng, chỉ để hiển thị; quyền duyệt không đổi. Một tin nhắn: diff cả nhánh + `rulings` + finding còn lại (`remaining_risks`) + tên nhánh feature và nhánh gốc
   (bước 6), dòng nhắc merge tay (cho lựa chọn 2 hoặc 3, xem "Ghi nhận"), hai khối: ADR `Proposed` mà `requirement.md`/`design.md` link tới (người dùng chốt Status theo `engineering-adr`, khi đã cài) và kết quả phân loại (`## Minor đã phân loại`: đếm từng loại, nhóm `F<n>` kèm tên, danh sách mục `bỏ` kèm lý do, hash commit sửa ngay; xin một quyết định gom cả bảng, đổi loại một mục nếu cần, không hỏi từng minor), rồi rẽ theo khoá `mergeLocal` của `autonomy.mjs` (đã đọc ở bước Chuẩn bị của `plan-execution`; chưa đọc thì chạy script đó):
   - `mergeLocal: true`: bản trình G3 nêu tên nhánh gốc và ba commit sẽ tạo, theo thứ tự: `docs(evolution)` trên nhánh feature (evol.jsonl, ghi sau khi người dùng trả lời thẻ G3, theo `references/self-review.md`), rồi trên nhánh gốc commit merge `--no-ff` của nhánh
     feature và một commit docs (Trạng thái `merged <hash>`, xoá `plan.md` và `parts/*/plan.md`); và xin một câu duyệt
     rõ (vd "duyệt" hoặc "merge"). Câu trả lời mơ hồ thì hỏi lại đúng một lần; vẫn không rõ thì không merge, áp lựa chọn
     mặc định giữ nguyên và nói như vậy. Duyệt rõ là đồng ý cả ba commit, kể cả khi nhánh gốc là protected (ngoại lệ có
     chủ đích của "dừng trước mỗi commit" trên nhánh protected, chỉ cho đúng ba commit này). Làm theo mục "Merge local
     theo khoá" bên dưới, không hỏi thêm; push/PR hỏi riêng một lần sau khi merge local xong (bước 5 của mục đó).
   - Thiếu khoá (hoặc `mergeLocal: false`): đưa đúng 3 lựa chọn dưới đây ngay trong câu hỏi G3, lựa chọn mặc định là giữ
     nguyên. Lựa chọn 1 gồm ba commit (`docs(evolution)`, merge `--no-ff`, commit docs `merged <hash>`): chọn nó là đồng ý cả ba, như đường `mergeLocal: true`. Push + PR là lựa chọn 2 của chính câu hỏi này: chọn nó là đồng ý push nhánh feature đã nêu tên, không hỏi lại.

   Không khoá nào bật push.

Khi có bước 4b, G3 có hai câu hỏi (`references/self-review.md`, mục "Thẻ G3"): câu 1 là duyệt diff như trên; câu 2 là tự rà soát (Đồng ý mọi sự cố, mặc định / Sửa hoặc bác / Bỏ qua), không chặn merge. Lựa chọn 2 (push + PR) và 3 (giữ nguyên) chỉ có hai commit: `docs(evolution)` rồi commit docs ghi `Trạng thái`.

| # | Lựa chọn | Việc làm |
|---|---|---|
| 1 | merge local | Làm theo "Merge local theo khoá" (cây sạch, `git merge --no-ff --no-commit`, full suite trên cây đã merge hoặc bỏ theo điều kiện ở bước 2, đỏ hoặc conflict thì `git merge --abort`, xanh mới commit merge, rồi commit docs đặt `Trạng thái: merged <hash>`); chọn lựa chọn này là đồng ý cả ba commit. |
| 2 | push + PR | Push nhánh feature (tên đã nêu ở G3) và mở PR qua Skill `core:git-workflow` (gọi lại nếu context đã compact). |
| 3 | giữ nguyên | Commit docs ghi `Trạng thái` (xem "Chi tiết từng lựa chọn"); báo tên nhánh và commit đầu/cuối. |

Không merge nhánh `feature/<slug>` vào nhánh gốc, không push khi người dùng chưa chọn (merge nhánh part vào `feature/<slug>` đã làm ở "Chế độ part" của `task-loop-parts.md`; `mergeLocal: true` đã là chọn merge local); không trả lời rõ → áp lựa chọn mặc định (giữ nguyên) và nói như vậy.

## Merge local theo khoá

Áp cho hai cách kích hoạt: `mergeLocal: true` và người dùng đã duyệt rõ G3, hoặc người dùng chọn lựa chọn 1 (merge local) ở G3 khi thiếu khoá:

1. Trước khi chuyển sang nhánh gốc, cây làm việc phải sạch ở file đã theo dõi (`git status --porcelain --untracked-files=no`
   rỗng). Còn thay đổi → lỗi chặn (`task-loop-review.md`, mục "Breaker và `Ruling:`", đoạn "Báo cáo"): dừng, báo người dùng, không checkout, không stash.
2. Trước checkout (checkout có thể xoá trạng thái merge), chạy `git rev-parse -q --verify MERGE_HEAD`. In ra hash nghĩa là đã có sẵn một merge dở → lỗi chặn: dừng, báo, không checkout, không `git merge`, không `git merge --abort`.
   Không có thì chạy `git merge-base --is-ancestor <nhánh feature> <nhánh gốc>`. Thoát 0 (nhánh feature đã là tổ tiên của nhánh gốc) → lỗi chặn: dừng, báo hash tip nhánh feature (`git rev-parse <nhánh feature>`) và tên nhánh gốc; không merge, không commit rỗng, không chạy bước 3–5 (không đặt `merged`, không xoá plan, không dọn); người dùng quyết có đặt `merged <hash>` và xoá plan không.
   Thoát khác 0 (nhánh feature không phải tổ tiên): chạy `git checkout <nhánh gốc>` (nhánh gốc đã nêu ở G3).
   - Checkout thoát khác 0 (vd nhánh gốc đang được worktree khác giữ) → lỗi chặn: dừng, báo tên nhánh gốc và nơi đang giữ nó (`git worktree list`); không `git merge`, không `git merge --abort`, không dọn; người dùng merge ở worktree đó hoặc chọn nhánh gốc khác.
   - Checkout thoát 0: chạy `git merge --no-ff --no-commit <nhánh feature>` (local, không push), rồi xét kết quả:
     - Git từ chối bắt đầu (thoát khác 0 và `git rev-parse -q --verify MERGE_HEAD` không in gì; vd file chưa theo dõi bị ghi đè) → lỗi chặn: dừng, báo, không `git merge --abort` (không có merge để abort), không dọn.
     - Có `MERGE_HEAD`: chạy full suite trên cây đã merge (chưa commit), trừ khi bỏ được: `git merge-base --is-ancestor <nhánh gốc> <nhánh feature>` thoát 0 (chiều này: nhánh gốc không có commit mới, cây merge trùng cây đã test) và mọi commit sau hash dòng `Suite: green` mới nhất chỉ đụng `docs/requests/<request đang làm>/`. Thiếu dòng `Suite: green` hoặc điều kiện không đạt thì chạy như cũ. Conflict hoặc suite đỏ → `git merge --abort` (nhánh gốc giữ nguyên như trước merge), dừng, báo là lỗi chặn, không dọn gì. Xanh mới commit merge (`git commit --no-edit`, message merge mặc định của git).
3. Đặt `Trạng thái` trong `design.md` thành `merged <hash merge>`, và xoá `plan.md` cùng `parts/*/plan.md` (nếu có):
   `check-request.mjs` W16 đòi xoá plan khi request đã `merged`. Commit thay đổi docs này qua Skill `core:git-workflow` (commit docs
   thứ ba của merge local, đã được G3 đồng ý), rồi chạy lại `check-request.mjs` trên thư mục request; cảnh báo còn lại ghi vào `remaining_risks`.
4. `cleanup: true` → dọn như mục "Dọn theo khoá" bên dưới, rồi đóng phiên con như mục "Đóng phiên con". `cleanup` không phải `true` (thiếu hoặc `false`) → hỏi một câu gộp xoá nhánh feature và đóng phiên con (xem "Đóng phiên con").
5. Chỉ với `mergeLocal: true`: push/PR hỏi riêng một lần sau bước này; không trả lời rõ → không push. Đường tay không hỏi push: push là lựa chọn 2 của chính câu hỏi G3.

## Nhiều repo

Chỉ áp khi Bảng part của design có `Repo` khác `.`. "Repo của request" là repo chứa `design.md` cộng mọi `Repo` trong Bảng
part. Repo không có commit nào so với base của nó thì bỏ khỏi suite, G3 và merge, và nêu tên trong báo cáo. Các mục khác của file này giữ nguyên, thêm:

1. **Docs và spec sống** cập nhật ở repo chứa design; docs của repo khác sửa trên nhánh `feature/<slug>` của repo đó.
2. **Full suite** chạy ở từng repo có thay đổi, theo `project-knowledge/quality-bar.md` của repo đó. Mỗi repo một dòng ledger
   `root/` (chạy `ledger.mjs` khi đang đứng ở repo chứa design): `Suite: green <hash> — <lệnh> exit 0 (repo <đường dẫn>)`, repo chứa design ghi `repo .`; "dòng mới nhất" và điều
   kiện bỏ suite tính theo từng repo. Tự rà soát theo `references/self-review.md`, cũng theo từng repo.
3. **G3** là một câu hỏi, nêu cho từng repo: diff, nhánh feature, nhánh gốc (repo khác lấy từ dòng
   `Repo <đường dẫn>: base <nhánh> <hash>` của ledger `root/`). Lựa chọn (merge local, push + PR, giữ nguyên) áp cho mọi repo
   đã nêu. Với merge local, G3 liệt kê mọi commit sẽ tạo (`docs(evolution)`, một commit merge cho mỗi repo, một commit docs); duyệt rõ là đồng ý đúng danh sách đó, thay cho "ba commit" ở bước 7, kể cả khi nhánh gốc của repo khác là protected.
4. **Merge local chạy hai pha.** Thứ tự repo theo cột Phụ thuộc: repo của part được phụ thuộc đứng trước; hai repo không phụ thuộc nhau thì repo chứa design đứng trước.
   - Pha một, ở từng repo theo thứ tự đó: bước 1–2 của "Merge local theo khoá" tới hết phần chạy suite trên cây đã merge
     (`git merge --no-ff --no-commit`; bỏ suite được theo cùng điều kiện như một repo), chưa commit ở repo nào. Một repo gặp bất kỳ lỗi chặn nào của hai bước đó (cây bẩn, checkout, feature đã là tổ tiên, git từ chối bắt đầu, conflict, suite đỏ) thì `git merge --abort` chỉ ở các repo mà chính lượt này đã bắt đầu merge, không commit gì; merge dở có sẵn từ trước thì giữ nguyên.
   - Pha hai, chỉ khi pha một xanh ở mọi repo: commit merge theo cùng thứ tự. Commit lỗi thì dừng, báo repo nào đã và chưa merge, không revert.
     Trước khi dừng: nguyên nhân sửa được trong phạm vi quyền (vd chưa gọi `core:git-workflow`, message bị hook từ chối) thì sửa rồi commit lại. Khi dừng thì giữ nguyên merge dở, không tự `--abort`, và với mỗi repo chưa merge đưa hai lệnh để người dùng chọn: `git -C <repo> commit --no-edit` (hoàn tất) hoặc `git -C <repo> merge --abort` (bỏ). Mọi repo commit xong thì làm tiếp bước 5.
     Chạy lại sau pha hai dở: repo còn `MERGE_HEAD` thì người dùng commit hoặc abort trước. Repo mà nhánh gốc đã có commit merge với parent thứ hai là tip nhánh feature (`git log --merges --format="%h %P" <nhánh gốc>` đối chiếu `git rev-parse <nhánh feature>`) là đã merge: bỏ khỏi pha một và pha hai (không tính là lỗi chặn), ghi hash merge đó ở bước 5.
5. **Trạng thái.** `design.md` ghi `merged <hash repo chứa design>` ở Trạng thái và một dòng `Merged <đường dẫn>: <hash>` cho mỗi repo khác.
6. **Push + PR:** mỗi repo push nhánh feature của mình và mở một PR.
7. **Dọn** nhánh, worktree chỉ sau merge local, theo "Dọn theo khoá", ở từng repo.

## Chi tiết từng lựa chọn

Ghi `Trạng thái` trong `design.md` bằng một commit docs trước khi kết thúc, theo lựa chọn đã chọn:

| Lựa chọn | Trạng thái ghi | Thời điểm |
|---|---|---|
| merge local (theo khoá hoặc tay) | `merged <hash merge>` | như bước 3 của "Merge local theo khoá" (kèm xoá plan) |
| push + PR | `in-progress — PR nhánh <tên nhánh feature>` | commit docs trước khi push |
| giữ nguyên | `in-progress — nhánh <tên nhánh feature>` | commit docs trên nhánh feature |

Với hai trạng thái `in-progress`, dòng nhắc merge tay (xem mục "Ghi nhận") đi kèm tin nhắn G3 và `next_actions`.

- **merge local** (lựa chọn tay, khi thiếu khoá `mergeLocal`; với `mergeLocal` xem "Merge local theo khoá"): nhánh gốc là nhánh protected thì cần người dùng đã chọn tường minh lựa chọn này. Làm bước 1–4 của "Merge local theo khoá"
  (cây sạch, `git merge --no-ff --no-commit`, full suite trên cây đã merge hoặc bỏ theo điều kiện ở bước 2; đỏ hoặc conflict thì `git merge --abort`; xanh mới commit merge rồi commit docs, dọn hoặc hỏi dọn theo `cleanup`).
- **push + PR**: không push lên nhánh protected; chỉ push nhánh feature đã nêu tên ở G3 (chọn lựa chọn này là xác nhận
  tên nhánh). Mô tả PR bằng tiếng Việt, tóm
  tắt thay đổi, kết quả test, các `Ruling:`; không thêm dòng `Co-Authored-By` hay attribution. Push và tạo PR theo
  Skill `core:git-workflow`.
- **giữ nguyên**: đây là lựa chọn mặc định; chỉ thêm hai commit: `docs(evolution)` rồi commit docs ghi `Trạng thái` (bảng trên), nhánh và (nếu có) worktree để nguyên.

## Xoá và huỷ

- Xoá nhánh, huỷ công việc hoặc bỏ commit chỉ khi người dùng xác nhận rõ, sau khi bạn liệt kê commit sẽ mất. Xoá nhánh
  feature sau merge local cũng cần xác nhận, không làm mặc định (trừ `cleanup: true`, xem "Dọn theo khoá").
- Dọn worktree chỉ với worktree đã merge và sạch, thuộc `.claude/worktrees/`; trên Windows không `rm -rf` thư mục có
  junction, dọn bằng `git worktree remove` hoặc `fs.rmSync` của Node.
- Không amend, squash hay force-push khi người dùng chưa xác nhận.

## Dọn theo khoá

Chỉ khi `cleanup: true` và merge local đã xanh (full suite trên cây đã merge, hoặc bỏ theo điều kiện ở bước 2 của "Merge local theo khoá"): tự gỡ
worktree sạch thuộc `.claude/worktrees/` (theo `git-worktree`) và xoá nhánh mà `git merge-base --is-ancestor <nhánh> <nhánh gốc>`
báo là tổ tiên của nhánh gốc. Phạm vi: nhánh feature vừa merge và các nhánh part `worktree-<slug>-p<nn>` của request. Xoá bằng
`git branch -d <nhánh>` (git từ chối khi chưa merge; không dùng `-D`). Nhánh chưa merge và worktree còn thay đổi (kể cả
file chưa theo dõi) thì giữ nguyên. Báo một dòng đã gỡ/xoá gì. Không dọn khi suite đỏ.

## Đóng phiên con

Chỉ khi merge local đã xanh (cả merge theo khoá lẫn lựa chọn tay). `cleanup: true`: làm sau bước "Dọn theo khoá". Session gốc
archive các phiên con đã mở cho request này (phiên part, phiên thực thi), chỉ phiên đã idle:

- Danh sách phiên con lấy từ công cụ quản lý phiên của môi trường (liệt kê phiên liên kết với session gốc, archive); phiên
  idle là phiên môi trường báo không đang chạy và không chờ người dùng. Không có công cụ, hoặc không xác định được danh
  sách hay trạng thái: không archive gì, ghi một dòng trong báo cáo.
- Phiên part đã archive sau merge (bước 10 của "Chế độ part" trong `task-loop-parts.md`) thì bỏ qua; phiên part chưa archive được lúc đó thì archive ở đây.
- Phiên còn chạy hoặc đang chờ người dùng: giữ và nêu tên từng phiên.
- `cleanup: true`: archive luôn, không hỏi thêm. `cleanup` không phải `true` (thiếu hoặc `false`, mặc định của `autonomy.mjs`):
  hỏi một câu gộp xoá nhánh feature và đóng phiên con; đây là câu hỏi duy nhất, cả hai đường merge local (theo khoá và lựa chọn tay) dùng chung.
- Archive đảo ngược được; không xoá phiên vì xoá không đảo ngược.

## Ghi nhận

Khi người dùng đã chọn (hoặc duyệt G3 với `mergeLocal: true`) và việc của lựa chọn đó xong (kể cả giữ nguyên), ghi
`node <thư mục skill plan-execution>/scripts/ledger.mjs <plan.md gốc> "Plan: complete"` rồi trả `workflow_result` có `rulings` đã gom. Truyền đường dẫn `plan.md` gốc kể cả khi file đã bị xoá ở bước 3 của "Merge local theo khoá" (script tính workspace từ đường dẫn, không cần file còn), không truyền đường dẫn `progress.md`. `Plan: complete` chỉ ghi ở ledger `root/` (plan gốc), không bao giờ ở ledger part. Dòng
`Plan: complete` làm hook `session-start` ngừng nạp ledger.

Với push + PR hoặc giữ nguyên, tin nhắn G3 và `workflow_result` (`next_actions`) nhắc: khi nhánh được merge tay hoặc qua PR, đặt `Trạng thái: merged <hash>` và xoá `plan.md`/`parts/*/plan.md` (W16 chỉ đòi xoá plan khi `merged`/`abandoned`).

Tin nhắn cuối sau `Plan: complete` mở đầu dòng cuối bằng `Tiếp theo: <hành động>` lấy từ `next_actions` (merge local xong: push; push + PR hoặc giữ nguyên: merge tay rồi đặt `merged`); không còn bước nào thì ghi `Tiếp theo: không còn bước nào trong request này`.

Tự rà soát bỏ qua (câu 2 của G3 là "Bỏ qua", hoặc subagent bước 5 của `references/self-review.md` lỗi): `evol.jsonl` chỉ có dòng `measure` với `skipped: true`, không có `incident`; không chặn merge, không đổi lựa chọn ở G3.
