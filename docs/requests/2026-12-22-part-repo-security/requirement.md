# Requirement — chặn repo bare nhúng chạy lệnh và đường dẫn test ra ngoài repo

- Trạng thái: người dùng duyệt D1–D4 ngày 2026-12-22.
- Nhánh: `bugfix/part-repo-security` (từ `master` e877dd7d).

## Tái hiện

PoC chạy trên Windows, git 2.47.1. Repo mẫu có một repo bare được commit như file thường (`HEAD`, `config`, `objects/`,
`refs/`, `index`); `config` đặt `core.worktree = .` và `core.fsmonitor` là một lệnh chỉ tạo file đánh dấu.

| Ca | Kết quả |
|---|---|
| Cột `Repo` trỏ `vendor/evil`, chạy `check-request.mjs --base master` | lệnh bị chạy |
| Cùng ca đó, chạy `dispatch.mjs consume` | lệnh bị chạy |
| Repo bare đặt ở `docs/` (không cần cột `Repo`), chạy `evol.mjs measure` | lệnh bị chạy |
| `**Files:**` ghi đường dẫn tuyệt đối, chạy `check-request.mjs` | file ngoài repo bị đọc |
| `**Files:**` ghi `//localhost/...` (UNC) | script `stat` đường dẫn mạng |
| `**Files:**` ghi `../outside/...` | file ngoài repo bị đọc |
| Chạy lại cả PoC với `safe.bareRepository=explicit` qua `GIT_CONFIG_*` | không ca git nào chạy được lệnh |

[Inference] Với UNC, Windows có thể gửi thông tin đăng nhập SMB tới máy do tài liệu chỉ định; PoC chỉ trỏ `localhost`
nên chưa kiểm điều này.

## Nguyên nhân

- Git tự nhận một thư mục có `HEAD`, `objects/`, `refs/` là repo rồi làm theo `config` của nó. Script aip chạy
  `git -C <thư mục do tài liệu chỉ định>` mà không tắt cách tự nhận đó.
- `readTestFrom` (`check-request.mjs`) nối đường dẫn trong `**Files:**` vào gốc repo rồi đọc, không kiểm kết quả.

## Quyết định (đề xuất)

- D1. Các script aip gọi git trên thư mục project (`check-request`, `dispatch`, `ledger`, `evol`, `review-package`,
  `task-brief`, `aip status`) đặt `safe.bareRepository=explicit` cho mọi lệnh git chúng chạy.
- D2. Cột `Repo` được quy về thư mục gần nhất có `.git`, tính bằng đọc thư mục, không gọi git trong thư mục con. Git
  không cho commit đường dẫn tên `.git`, nên cách này dùng được cả với git cũ hơn 2.38 (vd Ubuntu 22.04 dùng 2.34).
- D3. Đường dẫn test tuyệt đối, UNC, hoặc ra ngoài gốc repo không được `stat` hay đọc; cảnh báo `W9` nêu lý do.
- D4. Áp cùng luật D3 cho link trong spec sống (`W14`). Link ADR trong `design.md` (`W26`) không cần sửa: code chỉ nhận
  đường dẫn tương đối bắt đầu bằng `../../decisions/`.

## Bổ sung sau review (2026-12-22)

- D1 mở thêm cho mọi lệnh `aip`, `autonomy.mjs` và `runtime-signals.mjs`: review tái hiện được lệnh chạy qua
  `git ls-files` trong `.claude/` nhúng.
- D2: thư mục trông như repo bare (có `HEAD`, `objects/`, `refs/` mà không có `.git`) bị từ chối, không quy ngầm về repo cha.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given cột `Repo` trỏ tới repo bare nhúng When chạy `check-request.mjs --base` hoặc `dispatch.mjs consume`
  Then lệnh trong `config` của repo đó không chạy.
- [ ] **AC1.2** — Given repo bare nhúng ở `docs/` When chạy một script ở D1 Then lệnh trong `config` không chạy.
- [ ] **AC1.3** — Given `Repo` là thư mục con của repo thật, worktree, hoặc repo bare kèm worktree When chạy các script
  Then kết quả như trước.
- [ ] **AC2.1** — Given `**Files:**` ghi đường dẫn tuyệt đối, UNC hoặc ra ngoài repo When chạy `check-request.mjs`
  Then đường dẫn đó không bị `stat` hay đọc và có cảnh báo `W9`.
- [ ] **AC2.2** — Given đường dẫn test nằm trong repo When chạy `check-request.mjs` Then file được đọc như trước.
- [ ] **AC2.3** — Given link trong spec sống là UNC hoặc trỏ ra ngoài repo When chạy `check-request.mjs` Then đường dẫn
  đó không bị chạm tới và có cảnh báo `W14`; link tương đối trong repo vẫn hợp lệ.
- [ ] **AC3.1** — Given nhánh đã sửa xong When chạy `npm test` Then exit 0, `core` đã bump và khoá version.

## Ngoài phạm vi

- Hook (`guard-bash`, `session-start`) gọi git theo thư mục của phiên. [Inference] Hook đọc gate bằng `git ls-files` trong
  `.claude/` nên cùng lỗ hổng với `autonomy.mjs` và chạy không cần ai gọi: cần request riêng.
- `route.mjs`, `next-version.mjs`: gọi git theo thư mục đang đứng.
- Tên part trong Bảng part ghép thành đường dẫn: `dispatch.mjs status` và `aip status` đọc được `progress.md` ngoài repo.
- Symlink trong repo trỏ ra ngoài hoặc tới UNC.
- Git cũ hơn 2.38 với repo bare nhúng ở `docs/`: D1 không có tác dụng, D2 chỉ che cột `Repo`.

## Rủi ro

- [Inference] Ai đang chạy script aip từ bên trong một repo bare (không qua worktree) sẽ thấy lỗi git thay vì chạy được.
- [Unverified] Chưa kiểm trên Linux.
