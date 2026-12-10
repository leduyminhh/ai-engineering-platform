# Requirement: Cổng commit qua git-workflow

## Yêu cầu gốc
Hệ thống PHẢI chặn lệnh Bash tạo commit (`git commit`, `git merge`, `git revert`, `git cherry-pick`) khi phiên hoặc subagent đang chạy lệnh chưa gọi công cụ Skill `core:git-workflow` kể từ lần compact hoặc clear gần nhất. Mọi commit trong project có aip PHẢI đi qua skill `core:git-workflow`, kể cả khi làm bằng workflow hay code thường. Chế độ `open` bỏ cổng này. Lỗi nội bộ của cổng PHẢI fail-open như các hook khác.

## Bối cảnh
- Qua nhiều phiên (be-iam, aip), agent commit mà không qua skill `core:git-workflow`, nên bước kiểm nhánh, worktree và dừng trên nhánh protected của skill bị bỏ qua. Báo cáo điều tra nằm ngoài repo: `worktree-rootcause.md` (mục 3, RC2).
- Hook hiện chỉ kiểm định dạng message, không kiểm việc đã gọi skill: `commitDeny` ở `core/hooks/scripts/guard-bash.mjs` (dòng 386–400, chặn `Co-Authored-By` và header) và `DENY_COMMIT` (dòng 1179, chặn non-ASCII qua `-m`). [Verified: đọc mã]
- Lời nhắc gọi skill hiện chỉ là chữ: câu bootstrap ở `core/hooks/scripts/session-start.mjs` (dòng 30) đã nêu "trước commit, push, merge đầu tiên … phải gọi công cụ Skill `core:git-workflow`", nhưng không có cơ chế nào kiểm câu đó. [Verified: đọc mã]
- Comment ở `core/hooks/scripts/guard-bash.mjs` dòng 1865 viết "Chặn cả phiên/subagent không gọi skill git-workflow", nhưng đoạn code ngay sau chỉ gọi `commitDeny`. Comment mô tả một cổng chưa tồn tại. [Verified: đọc mã]
- Người dùng đã xác nhận: cổng cứng trong `guard-bash`, deny khi phiên hoặc subagent chưa gọi skill kể từ lần compact gần nhất; mode `open` bỏ cổng; lỗi nội bộ fail-open.

## Ràng buộc
- Zero dependency, chỉ dùng Node built-in; hook fail-open khi lỗi nội bộ; không ghi vào cây làm việc (dấu nằm ngoài repo).
- Không thêm khoá cấu hình mới trong `.claude/aip-gate.json`; `open` là lối thoát.
- Câu bootstrap trong `session-start.mjs` có trần 1200 ký tự do test kiểm. Hiện câu này gần trần (đo mã nguồn: khoảng 1175 ký tự), nên mọi chữ thêm phải bù bằng chữ bớt.
- Tệp `test/contract/90-hooks.contract.mjs` gọi `decide()` không có `session_id`; cổng phải bỏ qua khi thiếu `session_id` để các test đó không đỏ hàng loạt. [Verified: đọc test helper `d()`]
- Văn bản cho người đọc bằng tiếng Việt có dấu; identifier, tên khoá và tên hook bằng tiếng Anh.
- Phần Ngoài phạm vi (worktree cho part tuần tự, `dispatch.mjs`, giữ cwd khi chuyển thẻ, nhắc ở session-start khi đứng ở checkout chính) không thuộc request này.

## Tiêu chí chấp nhận

### R1 — Cổng chặn lệnh tạo commit

- [ ] **AC1.1** — Given phiên `S` chưa có dấu git-workflow (không gọi skill và không có dấu sau compact) When hook `guard-bash` nhận stdin `tool_name: "Bash"`, `session_id: "S"`, `command: "git commit -F m.txt"` Then stdout là JSON có `permissionDecision: "deny"`, `permissionDecisionReason` chứa `core:git-workflow`, exit code 0.
- [ ] **AC1.2** — Given phiên `S` có dấu của agent chính (`main`) When chạy cùng lệnh `git commit -F m.txt` Then cổng không deny; quyết định khác của `guard-bash` vẫn áp dụng (vd message có `Co-Authored-By` vẫn bị deny).
- [ ] **AC1.3** — Given phiên `S` chưa có dấu When chạy từng lệnh `git merge feature/x`, `git revert <hash>`, `git cherry-pick <hash>`, `git cherry-pick --continue` Then mỗi lệnh bị deny bởi cổng; Given cùng phiên When chạy `git merge --abort`, `git merge --quit`, `git cherry-pick --abort`, `git cherry-pick --skip` Then cổng không deny.
- [ ] **AC1.4** — Given phiên `S` chưa có dấu When chạy `git -C <dir> commit -F m.txt` và `cd <dir> && git commit -F m.txt` (tool `Bash`) Then cả hai bị deny; cùng lệnh với `tool_name: "PowerShell"` cũng bị deny.
- [ ] **AC1.5** — Given phiên `S` chưa có dấu When chạy `echo "git commit -m x"`, `git status`, `git commit-tree <hash>`, `git rebase main`, `git am patch.mbox` Then cổng không deny (chuỗi trong nháy và lệnh git khác không bị nhầm).
- [ ] **AC1.6** — Given `permission_mode` là `bypassPermissions` và `.claude/aip-gate.json` có `"mode": "open"` (file không được git theo dõi) When chạy `git commit -F m.txt` chưa có dấu Then cổng không deny; Given cùng lệnh ở `guarded` (mặc định) hoặc `confined` Then cổng vẫn deny.
- [ ] **AC1.7** — Given stdin không có `session_id` When chạy `git commit -F m.txt` Then cổng không deny; Given thư mục dấu không đọc được (lỗi I/O) When chạy cùng lệnh Then cổng không deny và exit code 0.

### R2 — Phạm vi agent

- [ ] **AC2.1** — Given phiên `S` có dấu của `main` nhưng subagent `A` (`agent_id: "A"`) chưa có dấu When `A` chạy `git commit -F m.txt` Then deny kèm lý do chứa `core:git-workflow`.
- [ ] **AC2.2** — Given subagent `A` đã gọi Skill `core:git-workflow` (ghi dấu cho `A`) When `A` chạy `git commit -F m.txt` Then cổng không deny; dấu của `main` không ảnh hưởng tới kết quả này.

### R3 — Ghi dấu

- [ ] **AC3.1** — Given stdin `hook_event_name: "PreToolUse"`, `tool_name: "Skill"`, `tool_input.skill` là `core:git-workflow` hoặc `git-workflow` When chạy `mark-git-workflow.mjs` Then dấu của khoá (`S`, `main` hoặc `agent_id`) tồn tại; Given `tool_input.skill` là `core:git-worktree`, `x:git-workflow-extra` hoặc `git-workflow-extra` Then không có dấu nào được ghi.
- [ ] **AC3.2** — Given stdin `hook_event_name: "UserPromptExpansion"` có lệnh `core:git-workflow` (hoặc `git-workflow`) When chạy `mark-git-workflow.mjs` Then dấu của (`S`, `main`) tồn tại.
- [ ] **AC3.3** — Given stdin hỏng, không có `session_id`, hoặc thư mục tạm không ghi được When chạy `mark-git-workflow.mjs` Then exit code 0, stdout rỗng, stderr rỗng.
- [ ] **AC3.4** — Given cây làm việc sạch trước khi chạy hook When chạy `mark-git-workflow.mjs` với stdin hợp lệ Then `git status --porcelain` vẫn rỗng; mọi dấu nằm ngoài cây làm việc.

### R4 — Xoá dấu khi compact hoặc clear

- [ ] **AC4.1** — Given phiên `S` có dấu của `main` và của subagent `A` When `session-start` nhận `source: "compact"` (hoặc `"clear"`) với `session_id: "S"` Then mọi dấu của `S` bị xoá; commit kế tiếp của `main` bị deny cho tới khi gọi lại Skill `core:git-workflow`.
- [ ] **AC4.2** — Given phiên `S` có dấu When `session-start` nhận `source: "startup"` hoặc `"resume"` Then dấu của `S` còn nguyên.
- [ ] **AC4.3** — Given `session-start` nhận `source: "compact"` và thư mục dấu của `S` không tồn tại When chạy hook Then exit code 0, không in lỗi.

### R5 — Đăng ký và tài liệu

- [ ] **AC5.1** — Given `core/hooks/hooks.json` When đọc Then có hook `mark-git-workflow.mjs` ở `PreToolUse` với matcher `Skill` và ở `UserPromptExpansion` với matcher `^(core:)?git-workflow$`; `session-start` vẫn đăng ký như cũ.
- [ ] **AC5.2** — Given `docs/aip-gate.md`, `docs/aip-gate_VI.md`, `CLAUDE.md` (đoạn Hooks), `core/skills/git-workflow/SKILL.md` When đọc Then mỗi file nêu cổng commit qua git-workflow, lối thoát `open` và việc phải gọi lại skill sau compact; pin bằng test nội dung.
- [ ] **AC5.3** — Given câu bootstrap trong `session-start.mjs` sau khi sửa When đo độ dài runtime Then ≤ 1200 ký tự và vẫn chứa cụm `core:git-workflow`; test kiểm trần hiện có vẫn đạt.

### R6 — Lỗi và hiệu năng

- [ ] **AC6.1** — Given lệnh `git commit` có dấu hợp lệ When chạy `guard-bash` Then cổng chỉ đọc một thư mục dấu, không spawn thêm tiến trình `git` (kiểm bằng seam: `reader` và spy trên `execFileSync` đếm 0 lời gọi thêm).
- [ ] **AC6.2** — Given lỗi bất ngờ trong cổng (ném exception) When chạy `decide()` Then kết quả không bị deny vì cổng; lệnh đi tiếp các kiểm khác (fail-open).

### Phiên bản

- [ ] **AC7.1** — Given nội dung chiếu ra đã đổi When chạy `npm test` trong clone sạch (không có `aip-gate.json` cục bộ) Then exit code 0; `core/.manifest.json` có version cao hơn bản hiện tại và `plugins/_versions.lock.json` khớp build (`node cli/lib/versions.mjs --lock` đã chạy).
