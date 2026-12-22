# Requirement: đọc đúng cột `Repo` của Bảng part

Trạng thái: người dùng duyệt ngày 2026-12-22.

## Yêu cầu gốc

Sửa các lỗi ở cách đọc cột `Repo` mà review cuối của
[part-agents-cross-repo](../2026-12-22-part-agents-cross-repo/design.md) để lại (mục "Minor đã phân loại", follow-up F1
và F2).

## Kết quả tái hiện

Chạy script thật trên repo tạm ngày 2026-12-22, `master` `a6e67c59`:

| # | Tình huống | Hiện trạng |
|---|---|---|
| 1 | Request nằm trong worktree của repo chứa design, `Repo` là `../web` | `ledger.mjs` exit 1, `check-request.mjs` và `dispatch.mjs status` exit 2, `aip status` báo part "không rõ" |
| 2 | Part Trạng thái `bỏ` trỏ repo không có trên máy | `ledger.mjs --rulings/--minors/--incidents` và `evol.mjs measure` exit 1; `check-request.mjs` cũng exit 2 |
| 3 | `Repo` là đường dẫn tuyệt đối hoặc UNC | Đường dẫn tuyệt đối được nhận, ledger ghi vào đó; UNC được đưa cho git mở (truy cập mạng) |
| 4a | Hai part cùng nhóm Song song, ô `Repo` là `-` và `.` | `check-partition.mjs` coi là hai repo, không so trùng file |
| 4b | Ledger của một part có ở cả repo design lẫn repo part | `evol.mjs measure` đọc bản ở repo design (`tasks: 0`), `aip status` đọc bản ở repo part (`1/1`) |
| 5 | `check-request.mjs --base <ref>`, repo part không có `ref` | Đọc cả file test, ID AC cũ làm W7 im |

## Root cause

- Lỗi 1: bốn chỗ tính đường dẫn từ `git rev-parse --show-toplevel` (`workspace.mjs`, `dispatch.mjs`, `check-request.mjs`,
  `cli/lib/status.mjs`); trong worktree, toplevel là thư mục worktree nên `../web` trỏ sai.
- Lỗi 2: `workspace.mjs` (`requestRoots`) và `check-request.mjs` giải đường dẫn cho mọi hàng, không xét Trạng thái.
- Lỗi 3: không chỗ nào kiểm `Repo` là đường dẫn tương đối.
- Lỗi 4a: `normRepo` của `check-partition.mjs` thiếu `-`. 4b: `evol.mjs` lấy gốc đứng trước, `aip status` ưu tiên repo khai.
- Lỗi 5: `readTestSince` dùng một `ref` cho mọi repo và lùi im lặng về đọc cả file.

## Cách sửa đề xuất

Các mục này là lựa chọn của agent; duyệt requirement là duyệt cả chúng.

- **D1 (lỗi 1):** đường dẫn `Repo` trỏ ra ngoài repo chứa design thì tính từ checkout chính; trỏ vào trong repo (vd
  submodule) thì vẫn tính từ toplevel đang đứng. Một hàm dùng chung cho bốn chỗ.
- **D2 (lỗi 2):** part `bỏ` mà repo không dùng được thì bỏ qua, không lỗi. Repo còn thì vẫn đọc ledger của nó, để không
  mất `Ruling:` đã ghi.
- **D3 (lỗi 3):** `Repo` tuyệt đối (`/…`, `C:…`) hoặc UNC (`\\…`, `//…`) là lỗi, báo trước khi chạm đĩa hay gọi git.
  `../repo-anh-em` vẫn được. `aip status` báo part "không rõ" kèm lý do.
- **D4 (lỗi 4b):** mọi nơi ưu tiên ledger ở repo khai trong Bảng part, như `aip status` hiện nay.
- **D5 (lỗi 5):** khi có `--base`, part ở repo khác lấy hash ở dòng ledger `root/` `Repo <đường dẫn>: base <nhánh> <hash>`
  thay cho `--base`. Không có dòng đó thì dùng `--base` nếu repo part có ref này; không có cả hai thì vẫn đọc cả file
  test nhưng in cảnh báo W7 nêu rõ không có base, thay vì im. Không có `--base` thì như cũ.

## Phạm vi

File sản phẩm được sửa:

- `core/skills/plan-execution/scripts/workspace.mjs`, `dispatch.mjs`, `evol.mjs`
- `core/skills/artifact-templates/scripts/check-request.mjs`, `check-partition.mjs`
- `cli/lib/status.mjs`
- `core/skills/plan-execution/references/orchestrator.md` (mục "Đa repo": quy tắc đường dẫn `Repo`)
- `core/.manifest.json`, `plugins/_versions.lock.json`; `docs/specs/` nếu yêu cầu hiện có nói về cách tính `Repo`

Cỡ: đủ, vì có hơn một file sản phẩm. Kiểm thử: test đỏ trước trong `test/content`, dựng repo tạm cho từng lỗi.

## Ràng buộc

- Request không có cột `Repo`, hoặc `Repo` là `.`: hành vi không đổi.
- Script chỉ dùng built-in của Node.
- Không push, không merge khi chưa được xác nhận.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given request nằm trong worktree của repo design và `Repo` là `../web` When chạy `ledger.mjs`,
  `check-request.mjs`, `dispatch.mjs status` và `aip status` Then cả bốn dùng repo `web` cạnh checkout chính, không lỗi.
- [ ] **AC1.2** — Given part `bỏ` trỏ repo không có When chạy `ledger.mjs --rulings`, `--minors`, `--incidents`,
  `evol.mjs measure` và `check-request.mjs` Then exit 0 và vẫn thấy ledger của các part còn lại.
- [ ] **AC1.3** — Given `Repo` tuyệt đối hoặc UNC ở part không `bỏ` When chạy `ledger.mjs`, `dispatch.mjs status` hoặc
  `check-request.mjs` Then exit khác 0 với thông báo đòi đường dẫn tương đối, không tạo `.aip/` ở đường dẫn đó; `aip status`
  báo "không rõ". `../web` vẫn chạy.
- [ ] **AC1.4** — Given hai part cùng nhóm ghi cùng file, ô `Repo` là `-` và `.` When chạy `check-partition.mjs` Then có P1.
- [ ] **AC1.5** — Given ledger của một part có ở cả hai repo When chạy `evol.mjs measure` Then số đếm lấy từ ledger ở repo
  khai trong Bảng part.
- [ ] **AC1.6** — Given `--base <ref>` và ledger `root/` có dòng base của repo part When file test ở repo đó chỉ có ID AC
  từ trước base Then W7 báo, kể cả khi repo part không có `ref`.
- [ ] **AC1.7** — Given `--base <ref>`, repo part không có `ref` và không có dòng base When chạy `check-request.mjs` Then
  có cảnh báo W7 nêu repo không có base để so.
- [ ] **AC2.1** — Given đã sửa xong When chạy `npm test` Then exit 0, version `core` đã bump và khoá.

## Ngoài phạm vi

- `countBlocked` (statusline), commit/push ở repo part, `runtime-signals.mjs scan` (follow-up F3).
- Merge nhiều repo dở dang (follow-up F4).
- `aip status` chưa xét Trạng thái `bỏ`: part `bỏ` trỏ repo thiếu vẫn hiện "không rõ" ở "Cần bạn xử lý" (thấy khi tái
  hiện lỗi 2).

## Quyết định bổ sung khi thực thi

Từ review cuối; duyệt diff là duyệt cả các mục này.

- `design.md` nằm ngoài repo git (thư mục gom nhiều repo) thì `Repo` tính từ thư mục chứa `docs/`.
- Repo bare kèm worktree không có checkout chính, nên `Repo` tính từ worktree đang đứng.
- `dispatch.mjs` chặn `Repo` tuyệt đối ngay khi đọc Bảng part, nên `plan`, `next`, `status` cùng từ chối.

## Follow-up (có từ trước, chưa sửa)

- [Inference] Bảo mật: `Repo` trỏ thư mục con dạng bare repo nằm trong repo clone về có thể khiến git chạy lệnh qua
  `core.fsmonitor`; chưa dựng PoC.
- [Inference] Bảo mật: đường dẫn test trong `**Files:**` của plan chưa bị chặn UNC hay đường dẫn tuyệt đối.
- Symlink trên đường đi của `Repo` chưa được kiểm.
- [Inference] Repo chứa design dùng `--separate-git-dir` hoặc là submodule, request nằm trong worktree của nó: `../web`
  vẫn tính từ worktree như trước, vì git không cho biết checkout chính theo cùng cách.

## Rủi ro

- [Unverified] Chưa kiểm trên Linux.
- [Inference] Request chạy trước khi có quy tắc dòng `Repo …: base` sẽ gặp cảnh báo của AC1.7 nếu repo part không có ref.
