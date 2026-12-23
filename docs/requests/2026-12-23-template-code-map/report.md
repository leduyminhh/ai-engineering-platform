# Báo cáo: thu hẹp "Bản đồ code" của template và ghi ai làm khi ước lượng (P9)

- Ngày: 2026-12-23
- Nhánh: `feature/template-code-map` (cắt từ master `db8679fd`, sau commit merge P7 `ea81aca5`), chưa merge, chưa push
- Requirement: [requirement.md](requirement.md); design: [design.md](design.md)

## Đã làm

- Hai template `CLAUDE.md`: mục `## Bản đồ code` còn một bullet xin điều phải đọc nhiều file mới thấy, bỏ bullet "thư mục → vai trò"; hai file có mục này giống hệt nhau.
- `sizing.md`: thêm đoạn nói size đo bằng ngày công của một người làm tay, cần nêu ai làm khi xin model ước lượng, nhãn [Unverified] và chỉ sang `**Ước lượng:**` của plan.
- Spec sống `cli-wizard/R10`: ghi nội dung mới của mục và thêm request vào Nguồn.
- Khoá floor, bump patch backend 1.22.6, engineering 2.26.1, frontend 1.19.12 (đúng tập `versions.mjs` báo sau khi merge master mới), khoá version. Lần bump đầu (1.22.5, 2.25.2, 1.19.11) đã được thay vì master di chuyển giữa chừng (xem mục Merge).

## Bằng chứng theo AC

| AC | Bằng chứng | Kết quả |
|---|---|---|
| AC1.1 | `diff` hai đoạn `## Bản đồ code` của hai template; đọc diff commit `2fa5bf33` | một bullet, không còn `→ <vai trò>`, có vế "đọc được từ cây thư mục" (sau G3), hai đoạn giống nhau |
| AC1.2 | `node test/validate.mjs --only templates` 255 pass, 0 fail; `node test/init.test.mjs` 48 pass, 0 fail | đạt |
| AC1.3 | `node scripts/floor-score.mjs --json` trước: `claudeTemplates` 3.173, tổng 45.461; sau G3: 3.109 và 45.397 (`calc: 3173 - 64 = 3109`, `calc: 45461 - 64 = 45397`); bản G1 (bullet thiếu vế của AC1.1) là 3.061 và 45.349; `--lock` chỉ hạ nên khoá được sửa tay lên 3.109 và 45.397; sau khi merge master mới (skillListing 20.338): tổng 45.483 (`calc: 45547 - 64 = 45483`) và `--lock` hạ khoá master xuống 3.109 và 45.483; `node scripts/floor-score.mjs` thoát 0 | đạt, AC1.3 đã đổi từ 112 sang 64 theo lựa chọn của người dùng ở G3 |
| AC2.1 | đọc `sizing.md` sau commit `2fa5bf33`; pin `13-task-breakdown.pin.mjs` nằm trong `npm test` xanh | đạt |
| AC3.1 | `npm run build`; `node cli/lib/versions.mjs` báo lệch backend, engineering, frontend; bump; build lại; `--lock`; chạy lại: "versions lock khớp build" | đạt |
| AC3.2 | `npm test` exit 0; `validate --build` 14.366 pass, 0 fail; `node scripts/skill-size.mjs` exit 0 | đạt |
| AC4.1 | không đo được | xem bên dưới |

## Điều chưa kiểm hoặc chưa chắc

- **Chưa đo hành vi model:** không biết agent điền `CLAUDE.md` tốt hơn hay kém đi khi mất dòng bản đồ thư mục; không biết model có ước lượng đúng người làm khi đọc `sizing.md`. Eval bị chặn (P1: cần đăng nhập sandbox và ngân sách) và chưa có project thật đã init để so.
- **[Unverified]** câu "Describe your architecture and file layout" trong mục "What you can stop doing" của trang Best practices: chỉ có ở bản tóm tắt, phần đó chưa đọc nguyên văn (cắt ở khoảng 39.941 trên 53.048 ký tự).
- **[Unverified]** ghi chú tốc độ trong system prompt có xuất hiện trong Claude Code hay không: hai trang what's new nói về API.
- Hai trang chính thức không thống nhất về bản đồ thư mục (Best practices theo bài test "Could it find this by reading the code?", Memory liệt kê "project layout" là nội dung nên có). Phương án A theo Best practices; người dùng đã duyệt ở G1.
- Ước tính "khoảng 2.900" của assessment không đạt (số đo thật 3.109); cơ sở của ước tính đó không được ghi.
- Số dòng thật của hai template sau sửa: 33 và 30 (đếm `\n`), dưới trần 35.
- **Đã xử lý ở G3: lệch giữa AC1.1 và bullet (review cuối finding 4, sweep):** bản bullet duyệt ở G1 chỉ nói "không ghi thư mục hay vai trò", thiếu vế "đọc được từ cây thư mục" của AC1.1 và spec R10, nên câu cấm rộng hơn ý định và mâu thuẫn ví dụ `src/repo` cùng dòng. Người dùng chọn thêm vế; AC1.3 đổi từ giảm 112 sang 64 ký tự (đo thật, không phải ước lượng 56 của câu hỏi G3).
- **`data` không bị bump:** `data-init` cũng nhận template mới (có trong `build/claude/drafts` và các build codex, cursor, antigravity), nhưng `versions.mjs` chỉ băm `build/claude/plugins`, mà `data` là plugin published một phần nên skill init của nó nằm ở drafts. Vì vậy `versions.mjs` không báo `data`; `plan.md` và `design.md` có nêu `data` như một khả năng, không phải điều bắt buộc.

## Merge và rút lui

- Nhánh cắt từ master `db8679fd` (đã có P7). Giữa chừng người dùng merge `feature/branch-finish-superpowers-followups` vào master (`364ae43a`), nên nhánh này đã merge master vào (commit `75bddc3a`): xung đột ở `plugins/_versions.lock.json`, `plugins/engineering/.manifest.json` (master 2.26.0) và `test/floor/floor.lock.json` (master tổng 45.547). Giải bằng: lấy khoá của master, bump lại từ số của master (backend 1.22.5 → 1.22.6, engineering 2.26.0 → 2.26.1, frontend 1.19.11 → 1.19.12), build, `versions.mjs --lock`, `floor-score.mjs --lock` (hạ). `core`, `data`, `ops`, `workflows` không bump vì `versions.mjs` không báo.
- `feature/refusal-notes` (P8, chưa merge) cũng bump engineering (từ 2.25.1 lên 2.25.2), core và workflows trên nền cũ: khi merge vào master mới sẽ xung đột `plugins/_versions.lock.json`, `plugins/engineering/.manifest.json` và có thể `floor.lock.json`; người merge sau bump lại từ số của master rồi `versions.mjs --lock`, không giữ số cũ.
- Rút lui: `git revert` các commit của nhánh (kể cả commit merge cần `-m 1`), `npm run build`, `node cli/lib/versions.mjs --lock`; `floor-score.mjs --lock` chỉ hạ nên phải sửa tay `test/floor/floor.lock.json` (đưa `claudeTemplates` về 3.173 và tổng về 45.547).
- `assessment.md`: `git merge-tree` với P8 (đo trước khi master di chuyển) báo tự ghép; chưa đo lại. Spec R10 không bị P8 đụng.

## Việc để request khác

- Không có việc mới. Cắt `CLAUDE.md` của chính repo aip đã nằm ở request `2026-12-22-claude-md-trim`.
