# Requirement: theo dõi trạng thái và merge cho part ở repo khác

- Trạng thái: in-progress — nhánh bugfix/part-repo-followup
- Duyệt: phương án A cho cả lỗi 2 và lỗi 4a, ngày 2026-12-22
- Workflow: `workflow-bugfix`
- Tiếp nối: [part-agents-cross-repo](../2026-12-22-part-agents-cross-repo/design.md), follow-up F3 và F4

## Yêu cầu gốc

Request trước cho phép part nằm ở repo khác repo chứa `design.md` (cột `Repo` của Bảng part). Review cuối để lại phần
theo dõi trạng thái và merge ở repo phụ, ngoài AC nên chưa sửa.

## Lỗi đã tái hiện

Chạy script thật ngày 2026-12-22 với hai repo tạm: A chứa `design.md`, B chứa part `01-api`.

| # | Hiện tượng | Nguyên nhân | Kết quả chạy thử |
|---|---|---|---|
| 1a | Part ở B vừa commit vẫn bị báo "im lặng quá lâu" | `cli/lib/status.mjs` tìm nhánh part và `git log` ở repo chứa design | trạng thái `stale` |
| 1b | Cổng `push` hiện ✓ khi B chưa push | cổng chỉ xét nhánh ở repo chứa design | `push: true` |
| 2a | Request đã `Plan: complete` vẫn là request đang chạy ở B | `Plan: complete` chỉ ghi ở A; B không có gì trỏ về A | A: không còn; B: vẫn chọn request |
| 2b | Hook `evol-remind` ở B nhắc thiếu `evol.jsonl` | hook thấy `Part: complete` ở B và tìm `docs/requests/` ở B | nhắc nhầm |
| 2c | Statusline không đếm part vướng ở B | `countBlocked` chỉ đọc `.aip/` của A | `0`, trong khi `aip status` báo 1 |
| 3 | `runtime-signals.mjs scan` không thấy phiên chạy ở B | chỉ tìm thư mục transcript theo gốc repo chứa design | `sessions: 0` |
| 4a | Commit lỗi ở pha hai thì repo còn lại giữ merge dở, không có hướng xử lý | `finish.md` mục "Nhiều repo" chỉ nói dừng và báo | đọc file, chưa chạy |
| 4b | `MERGE_HEAD` có sẵn trên cây sạch không được kiểm | "Merge local theo khoá" không kiểm trước checkout và merge | cây sạch ở file theo dõi mà vẫn có `MERGE_HEAD` |

## Phương án cần chốt

### Lỗi 2: repo phụ biết request của ai và đã xong chưa

| Phương án | Được | Mất |
|---|---|---|
| **A (đề xuất):** khi tạo workspace part ở repo phụ, script ghi lại đường dẫn repo chứa design trong `.aip/` của repo phụ; `aip status`, statusline và `evol-remind` đọc con trỏ đó | Đúng cả lúc đang chạy lẫn sau khi xong; không phụ thuộc bước cuối do agent làm | Thêm một file trạng thái; repo chứa design bị dời thì con trỏ hỏng (khi đó giữ hành vi như hiện nay) |
| B: lúc kết thúc, `ledger.mjs` ghi `Plan: complete` sang cả repo phụ | Sửa ít hơn | Đang chạy mà một part xong thì `evol-remind` ở B vẫn nhắc nhầm |

### Lỗi 4a: commit merge lỗi giữa pha hai

| Phương án | Được | Mất |
|---|---|---|
| **A (đề xuất):** giữ merge dở; sửa được nguyên nhân thì commit lại, không thì dừng và đưa cho từng repo chưa commit hai lệnh `git -C <repo> commit --no-edit` và `git -C <repo> merge --abort` | Không mất cây đã chạy suite; không phải chạy lại cả lượt | Checkout còn ở trạng thái merge tới khi người dùng xử lý |
| B: `git merge --abort` ở mọi repo chưa commit | Nhánh gốc sạch ngay | Chạy lại phải bỏ qua repo đã merge, cần thêm quy tắc |

Cả hai phương án đều không revert repo đã commit.

## Ràng buộc

- Request một repo, Bảng part không có cột `Repo`: hành vi không đổi.
- Script chỉ dùng built-in của Node; statusline không gọi thêm git.
- Repo khai ở cột `Repo` không tồn tại: `aip status`, statusline và `scan` vẫn chạy, không thoát lỗi vì repo đó.
- Kiểm thử: TDD, test đỏ trước cho từng lỗi script và pin cho quy tắc chữ.
- Bump `core` một lần, `versions.mjs --lock`. Không push, không merge khi chưa được xác nhận.

## Tiêu chí chấp nhận

Viết theo phương án A của cả hai lỗi.

- [x] **AC1.1** — Given part ở repo khác có commit mới hơn ngưỡng ở nhánh part (hoặc ở `feature/<slug>` khi part không có
  nhánh part) và ledger cũ hơn ngưỡng When chạy `aip status` Then part không bị xếp "im lặng quá lâu".
- [x] **AC1.2** — Given một repo của request có `feature/<slug>` chưa nằm ở remote nào When chạy `aip status` Then cổng
  `push` chưa đạt.
- [x] **AC2.1** — Given ledger `root/` ở repo chứa design đã `Plan: complete` When chạy `aip status` ở repo phụ Then request
  đó không được chọn làm request đang chạy.
- [x] **AC2.2** — Given repo phụ có ledger part `Part: complete` và không có `evol.jsonl` When hook `Stop` chạy ở repo phụ
  Then không có lời nhắc `evol.jsonl`; ở repo chứa design hành vi nhắc như cũ.
- [x] **AC2.3** — Given part ở repo khác đang `Blocked:` When statusline đếm ở repo chứa design Then số vướng gồm part đó.
- [x] **AC3.1** — Given phiên làm part chạy ở repo khác When `runtime-signals.mjs scan <requestDir>` Then tín hiệu của
  phiên đó có trong kết quả.
- [x] **AC3.2** — Given `--out` trỏ vào trong một repo của request When `scan` Then bị từ chối, như với repo hiện tại.
- [x] **AC4.1** — Given commit merge lỗi ở pha hai When làm theo `finish.md` Then quy tắc nêu cách xử lý merge dở theo
  phương án đã chốt và không revert repo đã commit.
- [x] **AC4.2** — Given repo đã có `MERGE_HEAD` từ trước When bắt đầu merge local (một repo hay nhiều repo) Then quy tắc
  đòi dừng và báo trước checkout, không `git merge`, không `git merge --abort`.
- [x] **AC5.1** — Given thay đổi đã xong When chạy `npm test` Then exit 0, version đã bump và khoá.

## Phạm vi file dự kiến

- `cli/lib/status.mjs`, `cli/index.mjs`
- `core/hooks/scripts/evol-remind.mjs`
- `core/skills/plan-execution/scripts/workspace.mjs`, `runtime-signals.mjs`
- `core/skills/plan-execution/references/finish.md` và bản chép quy tắc merge ở `workflows/feature/references/`
- `docs/specs/` (workflows, cli-wizard, evolution), test, `.manifest.json`, `plugins/_versions.lock.json`

## Ngoài phạm vi

- `aip status` chạy từ repo phụ với request chưa xong: hiện dựng một hàng `root` từ thư mục không có design; không sửa ở đây.
- Các follow-up F1 (đọc cột `Repo`) và F2 (`--base` theo từng repo) của request trước.
- Request đã xong trước khi có bản sửa: repo phụ không có con trỏ nên vẫn như cũ.

## Rủi ro còn lại sau review

- [Inference] Symlink hoặc junction trong project trỏ tới đường UNC vẫn lọt qua kiểm tra chuỗi (`cli/lib/status.mjs`); việc đi theo symlink khi đọc file có từ trước.
- `runtime-signals.mjs --out` vẫn nhận đích ở worktree nằm ngoài gốc repo part.
- `buildStatus`, `ledger.mjs` và `dispatch.mjs` vẫn chạy git ở đường UNC ghi trong cột `Repo` (follow-up F1 của request trước).
- Cột `Repo` trỏ đường dẫn không tồn tại nằm trong một repo cha có ledger cùng tên part thì statusline đếm theo ledger đó (chỉ ảnh hưởng số đếm).
- Chưa chạy thử trên Linux; chưa chạy thử với submodule.
