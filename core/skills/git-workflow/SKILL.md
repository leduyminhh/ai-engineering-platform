---
name: git-workflow
description: "Git an toàn: commit Conventional Commits (header tiếng Anh, body tiếng Việt có dấu, commit -F), branch theo role, merge, revert, gom lịch sử cho changelog; không push khi chưa xác nhận. Dùng khi người dùng muốn \"commit\", \"push\", \"tạo branch\", \"chuẩn bị PR\", \"merge\", hoặc khi skill khác (plan-execution) sắp chạy git commit/merge. Không dùng khi cần viết changelog/release notes → engineering-release-notes; release/hotfix có version → git-release."
order: 2
title: "Git Workflow — commit, branch, push, PR, merge, release (dùng chung)"
runsIn: execute
invoke: per-request
---

# Git Workflow (skill dùng chung)

Điều phối luồng publish git của repository: kiểm tra worktree, chọn/xác nhận branch,
gom thay đổi thành các commit sạch, sinh commit message (header tiếng Anh, body tiếng
Việt CÓ DẤU UTF-8), push an toàn và chuẩn bị PR. Hỗ trợ thêm việc gom lịch sử git
(giữa commit, tag, branch, khoảng thời gian) làm nguồn cho changelog/release notes —
phần VIẾT changelog/release notes cuối cùng giao cho skill `engineering-release-notes`
khi được cài.

Gọi ở mọi giai đoạn có thao tác git (init commit scaffold, implement commit từng task,
release/hotfix...).

## Ranh giới an toàn

- Đọc diff trước khi stage; chỉ stage file thuộc phạm vi người dùng yêu cầu — thay đổi
  không liên quan để nguyên trừ khi người dùng nói rõ.
- Không commit khi chưa đọc diff; không push khi chưa xác nhận branch hiện tại.
- Hỏi người dùng một lần trước khi tạo worktree; chưa được đồng ý thì không tự tạo. Khi được đồng ý,
  đặt theo quy ước `.claude/worktrees/<slug>-p<nn>/` trong skill `git-worktree`, `references/parallel-agents.md` (chỉ song song giữa part, `<nn>` là số part).
- KHÔNG thêm bất kỳ dòng nào có prefix `Co-authored-by` / `Co-Authored-By` hay attribution
  của assistant vào commit message, PR body, tag/release notes.
- Không commit công việc đang fail trừ khi người dùng muốn checkpoint tường minh.
- Chạy validator/test liên quan trước khi commit/push khi diff chạm code, config, skill,
  hoặc cấu trúc; nếu bỏ qua kiểm tra nào phải báo rõ.
- Cổng hook chặn `git commit`/`merge`/`revert`/`cherry-pick` khi phiên hoặc subagent chưa gọi `core:git-workflow`; sau `compact` hoặc `clear` phải gọi lại, và chế độ `open` bỏ cổng này.

## Quy tắc ưu tiên branch

Quy tắc đặt branch trong [references/branch-convention.md](references/branch-convention.md)
GHI ĐÈ mọi prefix mặc định của app/harness (ví dụ prefix `codex/`) — chỉ dùng prefix
mặc định đó khi người dùng yêu cầu tường minh. Nếu branch hiện tại là `main`, `master`,
`develop`, `dev`: nạp branch-convention và tạo/chuyển sang branch dạng
`<role>/<scope-or-module>-<short-summary-slug>` TRƯỚC khi commit.

## Quy trình — commit & push

Dùng khi người dùng yêu cầu: commit, push, commit & push, tạo branch, chuẩn bị PR.

1. Chạy `git status --short` và đọc diff liên quan.
2. Quyết định worktree là MỘT thay đổi logic hay NHIỀU nhóm commit — tách commit khi
   trộn nhiều mục tiêu; giữ code + test + docs phụ trợ đi cùng nếu phục vụ một mục tiêu. Một commit khoảng 300 dòng
   logic trở lên (`git diff --cached --shortstat`, bỏ file sinh tự động và lockfile) thì xét tách theo mục tiêu.
   **Khi xoá file đã tracked:** một commit chỉ gồm các file bị xoá, body liệt kê từng file và lý do xoá. Việc sửa tham chiếu tới
   các file đó (import, đường dẫn, tài liệu) là commit riêng sau đó. Chấp nhận build có thể đỏ giữa hai commit (kể cả test), chỉ khi đỏ vì file bị xoá còn được tham chiếu; ngoại lệ này không áp cho lint hay hook. Không dùng `--no-verify`; hook chặn commit chỉ-xoá thì dừng và hỏi người dùng; không gộp
   hai commit cho xanh và không viết lại lịch sử để che chỗ đỏ.
3. Nếu cần branch mới: nạp [references/branch-convention.md](references/branch-convention.md)
   và tạo/chuyển branch theo quy ước (xem Quy tắc ưu tiên branch ở trên).
4. Stage đúng các file của nhóm commit hiện tại.
5. Nếu người dùng đã cho commit message: giữ nguyên ý, chỉ chuẩn hoá lỗi format rõ ràng.
   Nếu chưa có: nạp [references/commit-convention.md](references/commit-convention.md)
   và sinh title + body theo quy ước đó (kèm template/ví dụ khi cần — xem Bản đồ tài liệu).
6. Ghi toàn bộ message vào file tạm UTF-8, chạy `node <thư mục skill>/scripts/check-commit-message.mjs <file>`
   (hoặc `scripts/test-commit-message-encoding.ps1 -MessageFile <file>` trên PowerShell), kiểm tra pass.
7. **DỪNG cho người dùng duyệt diff** khi branch hiện tại là protected (`main`/`master`/`dev`/`develop`)
   hoặc chưa có plan đã duyệt: trình bày `git status --short` (file đã stage) + toàn bộ nội dung
   commit message, chờ người dùng xác nhận TRƯỚC khi chạy lệnh commit. Nhánh protected luôn dừng
   trước mỗi commit. Trên nhánh feature đang chạy plan đã duyệt: session chính commit theo từng
   task qua skill này, không dừng; mỗi task ít nhất 1 commit (vòng sửa có thể thêm commit); không
   amend/squash khi người dùng chưa xác nhận (ngoại lệ duy nhất: sửa encoding ở bước 10). Cỡ
   "thay đổi nhỏ" không có `plan.md`: `requirement.md` đã duyệt được tính là plan đã duyệt. Trên nhánh
   feature, kế hoạch C2 của `data-db-migration` đã duyệt (cho commit migration của nó) và `brief.md` đã duyệt
   (cho commit chính file đó) cũng tính là plan đã duyệt, không dừng hỏi lại. Người
   dùng duyệt toàn bộ diff branch trước merge/push.
8. Sau khi xác nhận (hoặc khi bước 7 không yêu cầu dừng): commit bằng `git commit -F <file>`
   (KHÔNG truyền tiếng Việt qua tham số shell). Check ở bước 6 fail: sửa xử lý UTF-8, không được
   bỏ dấu tiếng Việt để lách.
9. Chạy verification liên quan khi khả thi.
10. Sau khi commit: kiểm tra `git log -1 --format=%B` còn đọc được tiếng Việt. Encoding
    hỏng và commit **CHƯA push** → amend ngay để sửa. Đã push rồi → KHÔNG amend (viết đè
    lịch sử đã chia sẻ); tạo commit sửa mới thay thế.
11. Push branch hiện tại (dùng tracking khi cần) sau khi commit thành công và đã biết
    branch đích. Branch có commit tạo không dừng ở bước 7: chỉ push sau khi người dùng duyệt
    toàn bộ diff branch và xác nhận.
12. Khi người dùng muốn publish hoặc luồng tự nhiên tới PR: dùng Pull Request Notes
    Template trong [references/commit-templates.md](references/commit-templates.md),
    ghi rõ migration, testing, risk, notes.

Báo cáo branch, commit, push, PR, verification và ghi chú bằng tiếng Việt theo
[references/output-template-vi.md](references/output-template-vi.md).

## Dấu hiệu đang tự biện minh

| Suy nghĩ | Thực tế |
|---|---|
| "Diff chắc ổn, commit luôn" | Ranh giới an toàn: không commit khi chưa đọc diff; bước 1 là `git status --short` và đọc diff liên quan. |
| "Stage hết cho nhanh" | Bước 4 và ranh giới an toàn: chỉ stage file thuộc nhóm commit hiện tại, thay đổi không liên quan để nguyên. |
| "Message tiếng Việt truyền thẳng qua -m" | Bước 8: dùng `git commit -F <file>`; check ở bước 6 fail thì sửa xử lý UTF-8, không bỏ dấu để lách. |
| "Nhánh này chắc không phải protected, khỏi dừng" | Bước 7: nhánh protected luôn dừng cho người dùng duyệt diff trước mỗi commit. |
| "Thêm dòng Co-Authored-By cho đủ" | Ranh giới an toàn: không thêm dòng `Co-authored-by` hay attribution của assistant vào commit, PR body, tag. |

## Kết thúc nhánh

Khi nhánh feature đã chạy xong plan: làm theo `plan-execution/references/finish.md` (cổng G3: khoá
`mergeLocal: true` thì duyệt G3 là đồng ý merge local, push/PR hỏi riêng sau đó; thiếu khoá thì 3 lựa
chọn merge local / push + PR / giữ nguyên, mặc định giữ nguyên). Skill này chỉ thực hiện phần git của
lựa chọn người dùng đã chọn.

## Quy trình — changelog / release notes

Dùng khi người dùng yêu cầu: release notes, tóm tắt thay đổi từ tag/version, tổng hợp
tuần/tháng từ commit, changelog thân thiện người dùng.

1. Chốt phạm vi so sánh nhỏ nhất có ích: giữa 2 tag (`v2.4.0..v2.5.0`), giữa 2 ngày,
   N ngày gần nhất, hoặc từ nhóm commit trước.
2. Đọc lịch sử commit của phạm vi đó; giữ lại tag, hash, PR, ticket để truy vết.
3. Giao phần phân loại, lọc theo đối tượng đọc, xử lý breaking change và VIẾT nội dung
   cuối cho skill `engineering-release-notes` khi được cài. Nếu không có: tạo bản tóm tắt
   tối thiểu theo nhóm (New Features / Improvements / Fixes / Breaking Changes / Security),
   lọc bớt churn nội bộ, và NÓI RÕ rằng skill `engineering-release-notes` chưa được cài.
4. Với release notes hướng người dùng: viết lại commit khô khan thành ngôn ngữ kết quả,
   không lặp nguyên văn subject.

## Merge / Revert / Release / Hotfix

Theo checklist trong [references/gitflow-checklist.md](references/gitflow-checklist.md):

- **Merge:** xác định rõ source/target, xử lý conflict có chủ đích, không reset/checkout
  phá huỷ; verify sau khi resolve.
- **Revert:** ưu tiên `git revert`, xác định đúng hash và title commit gốc, nêu tác động
  rollback dự kiến; verify sau revert.
- **Release / Hotfix có version** (tạo `release/*` / `hotfix/*`, bump, tag, merge-back): dùng skill
  `git-release`; skill này chỉ lo commit bên trong các branch đó.

## Verification (trước khi báo hoàn thành)

- Đã xem `git status --short` và diff liên quan.
- File đã stage khớp đúng phạm vi yêu cầu.
- Validator/test bắt buộc đã pass, hoặc phần bị bỏ qua đã được báo rõ.
- Commit/push/PR chỉ được báo cáo SAU khi lệnh thật sự thành công.
- Body tiếng Việt trong `git log -1` còn nguyên dấu.

## Bản đồ tài liệu

Nạp đúng file khi cần, đừng nạp tất cả:

- [references/commit-convention.md](references/commit-convention.md): quy ước type,
  scope, title, body Changed/Reason, quy tắc sinh tự động (grounding) và an toàn encoding.
- [references/commit-templates.md](references/commit-templates.md): template theo cỡ
  thay đổi (daily, structured, multi-module, long body, refactor, fix, breaking,
  architecture) + PR notes template + chuẩn chất lượng.
- [references/commit-examples.md](references/commit-examples.md): ví dụ commit hoàn
  chỉnh (body tiếng Việt) — nạp khi cần khớp văn phong.
- [references/config-env-rules.md](references/config-env-rules.md): khi nào mục
  Important notes / Breaking impact là BẮT BUỘC và cách khai báo biến môi trường/config.
- [references/branch-convention.md](references/branch-convention.md): role prefix, quy
  tắc đặt tên và sinh branch tự động.
- [references/gitflow-checklist.md](references/gitflow-checklist.md): checklist an toàn
  staging, commit, push, merge, revert, release, hotfix.
- [references/output-template-vi.md](references/output-template-vi.md): template trả lời
  tiếng Việt (trước commit, sau commit/push, changelog).
- [scripts/check-commit-message.mjs](scripts/check-commit-message.mjs):
  bản Node (ưu tiên, chạy mọi OS) — kiểm UTF-8, BOM, header Conventional Commits và dấu tiếng Việt trước `git commit -F`.
- [scripts/test-commit-message-encoding.ps1](scripts/test-commit-message-encoding.ps1):
  kiểm tra message tiếng Việt còn UTF-8 hợp lệ trước `git commit -F`.
