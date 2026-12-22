# Chặn repo bare nhúng ở đường đọc gate của hook, và tên part đi ra ngoài repo

Trạng thái: người dùng duyệt D1–D4 ngày 2026-12-22

## Vấn đề

Đã tái hiện trên Windows, git 2.47.1, bằng repo tạm (lệnh nhúng chỉ tạo một file đánh dấu).

| Đường | Kết quả trước bản sửa |
|---|---|
| `.claude/` commit thành repo bare nhúng, chạy `session-start`, `guard-bash`, `guard-files`, `gate-stop`, `guard-agent`, `handoff-auto-post` | Cả 6 hook chạy lệnh trong `config` |
| Cùng repo đó, `aip-gate.json` đã commit đặt `mode: open` | Hook coi file là chưa theo dõi nên tin: `git push origin master` không bị hỏi |
| `next-version.mjs` chạy trong repo bare nhúng (`log.showSignature` + `gpg.program`) | Chạy lệnh |
| `route.mjs` cùng điều kiện | Không chạy lệnh (chỉ `rev-parse`) |
| Tên part `../../../../outside` trong Bảng part | `dispatch.mjs status` và `aip status` đọc `progress.md` ngoài repo |

Nguyên nhân: hook hỏi "file này có bị git theo dõi không" bằng `git -C <repo>/.claude ls-files`. Git nhận ra `.claude/` là một repo, đọc `config` và index của người tạo repo: lệnh trong đó chạy, còn file gate không nằm trong index đó nên bị báo là chưa theo dõi.

## Quyết định cần duyệt

- **D1.** Lời gọi git của hook không chạy trong thư mục trông như repo bare (`HEAD` kèm `commondir`, hoặc kèm `objects/` và `refs/`). Gate nằm trong thư mục đó coi là không xác định, nên khoá nới quyền bị bỏ. Phiên mở ngay trong đó quy về repo cha. Cách này không phụ thuộc phiên bản git.
- **D2.** Thêm lớp thứ hai: `ls-files`, `status`, `log` của hook đặt `safe.bareRepository=explicit` (git ≥ 2.38). `guard-bash` giữ nguyên vì `rev-parse` không chạy lệnh, và đổi nó sẽ làm push trong repo bare thật hết bị hỏi.
- **D3.** `next-version.mjs` đặt `safe.bareRepository=explicit` và thêm `--no-show-signature`. `route.mjs` không sửa.
- **D4.** Tên part chứa `/`, `\`, hoặc là `.`, `..` không được ghép thành đường dẫn: `dispatch.mjs` từ chối, `aip status` báo part "không rõ", statusline không đếm.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given `.claude/` là repo bare nhúng, When từng hook chạy, Then lệnh trong `config` không chạy.
- [ ] **AC1.2** — Given `aip-gate.json` đã commit trong repo đó, When đọc gate, Then `mode` bị bỏ qua và push lên `master` vẫn bị hỏi.
- [ ] **AC1.3** — Given phiên mở trong thư mục nhúng, When xác định gốc repo, Then ra repo cha.
- [ ] **AC1.4** — Given thư mục trông như repo bare, When kiểm file gate, Then không lời gọi git nào chạy trong đó.
- [ ] **AC1.5** — Given `next-version.mjs` chạy trong repo bare nhúng, When tính version, Then không lệnh nào trong `config` chạy.
- [ ] **AC2.1** — Given tên part đi ra ngoài, When `dispatch.mjs status`, Then exit 2 kèm thông báo tên part, không đọc ledger ngoài.
- [ ] **AC2.2** — Given tên part đi ra ngoài, When `aip status` hoặc statusline, Then không đọc ledger ngoài.
- [ ] **AC3.1** — Given mọi thay đổi trên, When `npm test`, Then exit 0 và version `core` đã khoá.

## Ngoài phạm vi

- Lệnh git mà agent hoặc người dùng tự chạy trong thư mục nhúng.
- `repoHome` của request trước chưa bắt `HEAD` là symlink trỏ tới ref không có file (git cũ hơn 2.38, Linux).
- Symlink trong đường dẫn part.
- Chưa kiểm trên Linux và git cũ hơn 2.38.

Test tái hiện: `test/content/75-hook-bare-repo.pin.mjs` (đỏ 15/16 trước bản sửa).

## Ảnh hưởng spec

- hooks-gates: thêm R37
- workflows: đổi R37
