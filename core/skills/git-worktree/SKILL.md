---
name: git-worktree
description: "Tạo git worktree cho việc song song: đường dẫn, merge về nhánh tích hợp. Dùng khi người dùng muốn \"tạo worktree\", \"cô lập nhánh đang làm\", \"merge nhánh worktree của part\". Không dùng khi chỉ commit/merge → git-workflow."
order: 7
title: "Git Worktree — tạo và merge worktree theo quy ước Parallel agents (dùng chung)"
runsIn: execute
invoke: per-request
---

# Git Worktree (skill dùng chung)

Worktree là một cây làm việc riêng của cùng repo. Dùng khi hai agent hoặc hai part chạy cùng lúc với tập file không giao
nhau, hoặc khi cần cô lập việc mới khỏi thay đổi đang dở. Task chạy tuần tự (mặc định của `plan-execution`, kể cả trong một part) thì ở yên một
cây, không cần skill này. Skill dành cho session chính; worktree do `isolation: worktree` của Claude Code tự tạo cho
subagent có quy trình riêng ở mục "worktree do `isolation: worktree` tạo" bên dưới.

Quy ước dưới đây tóm tắt `references/parallel-agents.md` của skill này; skill không đặt quy ước khác. Chỉ song song giữa part (`<nn>` là số part trong Bảng part); bên trong một part các task chạy tuần tự.

## Quy trình — tạo worktree

1. **Hỏi một lần.** Theo `git-workflow`, chưa được người dùng đồng ý thì không tạo. Nêu tên nhánh, đường dẫn và nhánh gốc. Part chạy qua `plan-execution`: câu trả lời Subagent hoặc Phiên riêng cho nhóm Song song, ở bước 3 của "Chế độ part", thay câu hỏi này (khoá `partRunner` chỉ đặt lựa chọn đứng đầu); Subagent hoặc Phiên riêng cũng là đồng ý tạo worktree của nhóm, Tuần tự không tạo worktree.
2. **Kiểm trước.**
   - Nhánh tích hợp `feature/<slug>` đã tồn tại, cây hiện tại đang ở đúng nhánh đó (`git branch --show-current`) và không có
     thay đổi dở thuộc việc khác (`git status --short`).
   - `git check-ignore -q .claude/worktrees/` thành công. Chưa bị bỏ qua thì đề xuất thêm `.claude/worktrees/` vào
     `.gitignore` và chờ người dùng đồng ý; không tự sửa.
3. **Tạo từ tip hiện tại của nhánh tích hợp:**
   ```bash
   git worktree add -b worktree-<slug>-p<nn> .claude/worktrees/<slug>-p<nn> feature/<slug>
   ```
   Tên nhánh là `worktree-<slug>-p<nn>`, thư mục là `.claude/worktrees/<slug>-p<nn>/`. Sau mỗi lần merge, part kế tiếp cắt
   từ tip mới của nhánh tích hợp, không từ tip cũ.
4. **Baseline trong worktree mới.** Cài dependency nếu project cần, rồi chạy build/test hẹp. Đỏ thì dừng và báo; không
   implement trên baseline đỏ.
5. **Làm việc.** Hook `core` đọc `.claude/aip-gate.json` từ gốc worktree rồi từ gốc repo chính, nên cấu hình gate vẫn áp dụng.

## Quy trình — worktree do `isolation: worktree` tạo

Công cụ giao agent với `isolation: worktree` tự tạo worktree và nhánh `worktree-agent-*`, có thể được dựng từ `origin/<nhánh gốc>` chứ không từ đỉnh `feature/<slug>` ở máy [Unverified: hành vi công cụ, chưa kiểm]. Commit chưa push trên `feature/<slug>` có thể vắng mặt trong worktree đó.

1. Việc đầu tiên của agent: `git merge-base --is-ancestor <hash đỉnh feature> HEAD`, hash do session chính ghi trong brief. Không đạt thì trả `blocked` kèm lý do, không làm tiếp trên nền sai.
2. Xong việc, session chính `cherry-pick` các commit của nhánh `worktree-agent-*` về `feature/<slug>`; không `reset --hard` nhánh tích hợp theo nhánh agent, vì mất commit chưa push.

## Quy trình — merge về nhánh tích hợp

1. Chạy ở cây tích hợp (session chính): `git merge --no-ff worktree-<slug>-p<nn>`; sau mỗi merge chạy test của các component
   bị chạm.
2. Xung đột nằm ngoài tập file đã khai cho part đó thì dừng và báo người dùng; không tự giải quyết.
3. File dùng chung (version bump, lock, spec sống, README) chỉ sửa ở session chính: sau mỗi lần merge part, trước khi chạy full suite (`plan-execution`, mục "Chế độ part").

## Quy trình — dọn worktree

Dọn worktree, nhánh và phiên đã merge là việc của skill `branch-finish` (`references/cleanup.md`): gọi skill đó.

## Ranh giới an toàn

- Không tạo worktree khi chưa được người dùng đồng ý; không tạo ngoài `.claude/worktrees/`.
- Không `rm -rf` hay `Remove-Item -Recurse` lên thư mục worktree; không gỡ worktree bằng `--force`; không `git branch -D`.
- Hai worktree không được ghi cùng một file; kiểm tập file bằng `check-partition.mjs` của `artifact-templates` trước khi chạy song song.
- [Inference] Chạy tối đa 3 agent cùng lúc, theo heuristic trong `references/parallel-agents.md` (không phải giới hạn chính thức của git).
- Không push từ worktree; push và PR đi qua `git-workflow` sau khi người dùng duyệt diff cả nhánh tích hợp.
- Không xoá nhánh tích hợp; không amend hay squash khi chưa được người dùng xác nhận.

## Tham chiếu

- [references/parallel-agents.md](references/parallel-agents.md): quy ước chạy nhiều agent song song theo part (nhánh, worktree, merge, dọn), chuyển từ baseline.
