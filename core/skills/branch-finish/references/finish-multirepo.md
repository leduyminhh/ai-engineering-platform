# Kết thúc nhánh nhiều repo

Một phần của [finish.md](finish.md). "Bước 5" trong danh sách dưới là mục 5 của chính danh sách; "bước 1–2", "bước 7" và các
mục nêu tên là của finish.md. `references/…`, `ask-user.md` và script
(`ledger.mjs`) không ghi skill đều của skill `plan-execution`.

## Nhiều repo

Chỉ áp khi Bảng part của design có `Repo` khác `.`. "Repo của request" là repo chứa `design.md` cộng mọi `Repo` trong Bảng
part. Repo không có commit nào so với base của nó thì bỏ khỏi suite, G3 và merge, và nêu tên trong báo cáo. Các mục khác của [finish.md](finish.md) giữ nguyên, thêm:

1. **Docs và spec sống** cập nhật ở repo chứa design; docs của repo khác sửa trên nhánh `feature/<slug>` của repo đó.
2. **Full suite** chạy ở từng repo có thay đổi, theo `project-knowledge/quality-bar.md` của repo đó. Mỗi repo một dòng ledger
   `root/` (chạy `ledger.mjs` khi đang đứng ở repo chứa design): `Suite: green <hash> — <lệnh> exit 0 (repo <đường dẫn>)`, repo chứa design ghi `repo .`; "dòng mới nhất" và điều
   kiện bỏ suite tính theo từng repo. Tự rà soát theo `references/self-review.md`, cũng theo từng repo; lượt quét đọc lại package của review cuối, chỉ thêm diff của commit sau package ở repo có commit đó.
3. **G3** là một câu hỏi, nêu cho từng repo: diff, nhánh feature, nhánh gốc (repo khác lấy từ dòng
   `Repo <đường dẫn>: base <nhánh> <hash>` của ledger `root/`). Lựa chọn (merge local, push + PR, giữ nguyên) áp cho mọi repo
   đã nêu. Với merge local, G3 liệt kê mọi commit sẽ tạo (`docs(evolution)`, một commit merge cho mỗi repo, một commit docs); duyệt rõ là đồng ý đúng danh sách đó, thay cho "ba commit" ở bước 7, kể cả khi nhánh gốc của repo khác là protected.
4. **Merge local chạy hai pha.** Thứ tự repo theo cột Phụ thuộc: repo của part được phụ thuộc đứng trước; hai repo không phụ thuộc nhau thì repo chứa design đứng trước.
   - **Cây merge** của mỗi repo: chạy `scan.mjs --repo <repo> --base <nhánh gốc>`; `baseHolder` là worktree khác cây đang đứng của repo đó thì cây merge là `baseHolder.path` (bẩn hoặc đang merge dở là lỗi chặn), còn lại là chính repo đó. Trong hai pha dưới đây, `<repo>` ở lệnh `git -C <repo>` và mọi lần merge, chạy suite, kiểm `MERGE_HEAD`, commit đều là cây merge.
   - Pha một, ở từng repo theo thứ tự đó: bước 1–2 của "Merge local theo khoá" tới hết phần chạy suite trên cây đã merge
     (`git merge --no-ff --no-commit`; bỏ suite được theo cùng điều kiện như một repo), chưa commit ở repo nào. Một repo gặp bất kỳ lỗi chặn nào của hai bước đó (cây bẩn, checkout, feature đã là tổ tiên, git từ chối bắt đầu, conflict, suite đỏ) thì `git merge --abort` chỉ ở các repo mà chính lượt này đã bắt đầu merge, không commit gì; merge dở có sẵn từ trước thì giữ nguyên.
   - Pha hai, chỉ khi pha một xanh ở mọi repo: commit merge theo cùng thứ tự. Commit lỗi thì dừng, báo repo nào đã và chưa merge, không revert.
     Trước khi dừng: nguyên nhân sửa được trong phạm vi quyền (vd chưa gọi `core:git-workflow`, message bị hook từ chối) thì sửa rồi commit lại. Khi dừng thì giữ nguyên merge dở, không tự `--abort`, và với mỗi repo chưa merge đưa hai lệnh để người dùng chọn: `git -C <repo> commit --no-edit` (hoàn tất) hoặc `git -C <repo> merge --abort` (bỏ). Mọi repo commit xong thì làm tiếp bước 5.
     Chạy lại sau pha hai dở: repo còn `MERGE_HEAD` thì người dùng commit hoặc abort trước. Repo mà nhánh gốc đã có commit merge với parent thứ hai là tip nhánh feature (`git log --merges --format="%h %P" <nhánh gốc>` đối chiếu `git rev-parse <nhánh feature>`) là đã merge: bỏ khỏi pha một và pha hai (không tính là lỗi chặn), ghi hash merge đó ở bước 5.
5. **Trạng thái.** `design.md` ghi `merged <hash repo chứa design>` ở Trạng thái và một dòng `Merged <đường dẫn>: <hash>` cho mỗi repo khác.
6. **Push + PR:** mỗi repo push nhánh feature của mình và mở một PR.
7. **Dọn** nhánh, worktree chỉ sau merge local, theo [cleanup.md](cleanup.md), ở từng repo.
