---
name: branch-finish
description: "Kết thúc nhánh: suite, G3, merge local, dọn worktree (cả junction Windows). Dùng khi người dùng muốn \"kết thúc nhánh\", \"dọn worktree\", \"merge nhánh này\". Không dùng khi commit → git-workflow."
order: 10
title: "Branch Finish — kết thúc nhánh, merge local và dọn (dùng chung)"
runsIn: execute
invoke: per-request
---

# Branch Finish (skill dùng chung)

Đưa một nhánh đã xong tới quyết định của người dùng, làm đúng lựa chọn đó rồi dọn phần thừa. Nơi khác chỉ gọi skill
này, không chép lại bước.

## Quy trình

Đọc [references/finish.md](references/finish.md) trước khi làm bước đầu tiên, rồi làm từ bước 1. `plan-execution` sau
review cuối, `workflow-feature` ở bước kết thúc nhánh và yêu cầu trực tiếp của người dùng đi cùng một đường này.

## Ranh giới an toàn

- Không merge, không push khi người dùng chưa chọn ở G3; không khoá nào bật push.
- Không đưa G3 khi full suite còn đỏ.
- Không `git branch -D`, không gỡ worktree bằng `--force`, không `rm -rf` thư mục worktree.
- Phiên chỉ archive, không xoá; không amend, squash hay force-push khi chưa được xác nhận.
- Commit, merge, push đi qua skill `git-workflow`.

## Tham chiếu

- [references/finish.md](references/finish.md): thứ tự bước, G3, merge local, nhiều repo, trạng thái, ghi nhận.
