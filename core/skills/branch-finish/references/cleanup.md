# Chế độ dọn

Dọn worktree, nhánh và phiên đã xong việc. Không merge gì ở chế độ này. Vào đây khi người dùng gọi trực tiếp ("dọn
worktree", "dọn nhánh và phiên"), khi phiên gốc vừa merge một part, và từ bước dọn sau merge local của
[finish.md](finish.md).

## Thứ tự

1. **Quét** (chỉ đọc): `node <thư mục skill branch-finish>/scripts/scan.mjs --base <nhánh gốc>`. Chỉ mục
   `action: "remove"` mới được dọn; mục `keep` giữ nguyên, báo kèm `reason`. Không chạy được script thì không gỡ, không xoá gì:
   liệt kê bằng `git branch --merged <nhánh gốc>` (nhánh đang được worktree dùng có tiền tố `+`) và
   `git -C <worktree> status --short --ignored` để người dùng tự quyết, vì hai lệnh này không thấy đủ các ca phải giữ.
   Đi từ `finish.md` thì phạm vi là nhánh vừa merge, worktree của nó và các nhánh part `worktree-<slug>-p<nn>` của
   request; gọi sau khi phiên gốc merge một part thì chỉ worktree và nhánh của part đó, và `<nhánh gốc>` là `feature/<slug>`
   (part chưa vào nhánh gốc của request); gọi trực tiếp thì là mọi mục `remove`.
2. **Loại theo phiên.** Worktree có phiên đang chạy hoặc đang chờ người dùng thì giữ, kể cả phiên hiện tại đứng trong
   worktree đó: liệt kê kèm lệnh, hoặc để phiên gốc gỡ sau khi archive phiên này. Worktree còn phiên mở mà bước 5
   không archive được (vd phiên người dùng tự mở) cũng giữ. Có công cụ quản lý phiên mà không xác định được worktree
   nào còn phiên đứng trong đó, hoặc trạng thái phiên đó: giữ worktree ấy.
3. **Chép `.aip/runs/`** (ledger, brief, review package): worktree sắp dọn có thư mục này thì chép về gốc repo chính, trước khi archive
   và trước khi gỡ worktree, vì archive có thể xoá file git-ignored. Không ghi đè file đã có ở đích, chỉ chép:
   ```bash
   node -e "require('fs').cpSync(process.argv[1], process.argv[2], { recursive: true, force: false, errorOnExist: true })" "<worktree>/.aip/runs" "<gốc repo chính>/.aip/runs"
   ```
   Đích đã có file trùng tên thì lệnh lỗi và có thể đã chép một phần: dừng, không xoá worktree; so từng file, gộp tay.
4. **Hỏi.** Đọc khoá bằng `node <thư mục skill plan-execution>/scripts/autonomy.mjs`. `cleanup: true` thì không hỏi. Còn lại hỏi đúng một câu gộp, liệt kê worktree, nhánh và phiên sẽ dọn; câu
   này dùng chung cho cả merge theo khoá lẫn lựa chọn tay. Không khoá nào bật push.
5. **Archive phiên** đủ điều kiện ở mục "Đóng phiên con".
6. **Quét lại** bằng `scan.mjs`: archive có thể đã đổi worktree (vd chuyển thành detached HEAD).
7. **Gỡ worktree** thuộc danh sách đã chốt và vẫn `remove` sau khi quét lại, mỗi lệnh một worktree:
   ```bash
   git worktree remove .claude/worktrees/<slug>-p<nn>
   ```
8. **Xoá nhánh** (cùng điều kiện) tại cây đang đứng trên nhánh gốc (`baseHolder.path`), vì git xét "đã merge" theo HEAD:
   ```bash
   git -C <worktree giữ nhánh gốc> branch -d <nhánh>
   ```
   `baseHolder` là `null` thì chạy ở checkout chính; git từ chối thì giữ nhánh và báo.
9. **Báo** đã gỡ và xoá gì, giữ lại gì kèm lý do. `git worktree prune` chỉ chạy sau khi thư mục đã không còn.

Request nhiều repo ([finish-multirepo.md](finish-multirepo.md)) thì quét, chép, gỡ, xoá theo từng repo: lệnh quét ở bước 1 và 6
thêm `--repo <repo>`, đích chép ở bước 3 là `.aip/runs/` ở gốc của repo đó, bước 7 chạy
`git -C <repo> worktree remove <đường dẫn worktree>`. Câu hỏi ở bước 4 vẫn là một câu gộp mọi repo.

Sau merge local, chỉ dọn khi merge đã xanh; suite đỏ thì không dọn.

## Đóng phiên con

- Chỉ xét phiên do phiên này hoặc phiên gốc mở cho việc đang dọn (phiên part, phiên thực thi), đang idle, nhánh đã merge.
  Phiên idle là phiên môi trường báo không đang chạy và không chờ người dùng.
- `cleanup: true`: archive luôn, không hỏi thêm; còn lại nằm trong câu gộp ở bước 4.
- Phiên còn chạy hoặc đang chờ người dùng: giữ, nêu tên từng phiên. Không có công cụ quản lý phiên, hoặc không xác định được danh
  sách hay trạng thái: không archive gì, ghi một dòng trong báo cáo.
- Chỉ archive, không xoá phiên. Công cụ có thể archive kèm phiên con đã xong của phiên đó.
- Phiên part đã archive sau merge (bước 10 của "Chế độ part", `task-loop-parts.md` của skill `plan-execution`) thì bỏ qua.

## Giữ lại

- `scan.mjs` giữ `main`, `master`, `dev`, `develop`, `development`, `staging`, `production`, `release/*` và `hotfix/*` kể cả
  khi đã merge; muốn xoá thì người dùng nêu tên nhánh.
- Worktree ngoài `.claude/worktrees/`: chỉ liệt kê kèm lệnh cho người dùng tự chạy, không gỡ.
- Xoá nhánh chưa merge, huỷ công việc hoặc bỏ commit chỉ khi người dùng xác nhận rõ, sau khi bạn liệt kê commit sẽ mất.
- Phiên Claude Code còn mở trong worktree giữ cwd ở đó: trên Windows `git worktree remove` gỡ đăng ký nhưng để lại thư
  mục không xoá được, nên giữ worktree tới khi phiên đóng hoặc được archive.

## Windows và junction

Worktree có thể chứa junction (vd `node_modules`, `build/` trỏ ra ngoài). Cả `git worktree remove` lẫn xoá đệ quy bằng
shell đều có thể đi xuyên junction và xoá nội dung ở đích, nên `scan.mjs` giữ worktree có link trỏ ra ngoài. Muốn dọn
worktree đó: liệt kê link bằng `fs.lstatSync(p).isSymbolicLink()`, gỡ chính link bằng `fs.unlinkSync`, quét lại rồi mới
gỡ worktree.
