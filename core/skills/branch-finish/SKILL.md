---
name: branch-finish
description: "Kết thúc nhánh: suite, G3, merge local, dọn worktree (cả junction Windows). Dùng khi người dùng muốn \"kết thúc nhánh\", \"dọn worktree\", \"merge nhánh này\", \"worktree remove lỗi junction\". Không dùng khi commit → git-workflow."
order: 10
title: "Branch Finish — kết thúc nhánh, merge local và dọn (dùng chung)"
runsIn: execute
invoke: per-request
---

# Branch Finish (skill dùng chung)

Đưa một nhánh đã xong tới quyết định của người dùng, làm đúng lựa chọn đó rồi dọn phần thừa. Nơi khác chỉ gọi skill
này, không chép lại bước.

## Quy trình

Chọn chế độ rồi đọc file của nó trước khi làm bước đầu tiên:

- **Kết thúc nhánh** ([references/finish.md](references/finish.md), từ bước 1): `plan-execution` sau review cuối,
  `workflow-feature` ở bước kết thúc nhánh, hoặc người dùng muốn merge, kết thúc nhánh.
- **Kết thúc sau bugfix**: `workflow-bugfix`, `workflow-performance`, `workflow-security-review` sau commit cuối, diff đã duyệt và suite đã xanh. Làm bước 6 của
  [references/finish.md](references/finish.md) trước (chọn nhánh gốc, chạy `git remote`), rồi hỏi một câu 3 lựa chọn
  (merge local / push + PR / giữ nguyên, mặc định giữ nguyên), kèm bảng và kết luận theo [verification.md](references/verification.md), không duyệt lại diff của lượt này. `git log <nhánh gốc>..HEAD` có commit không do lượt này tạo thì trình thêm `git diff <nhánh gốc>...HEAD` để duyệt cả nhánh. Câu hỏi nêu nhánh gốc và các commit
  sẽ tạo theo từng lựa chọn; repo chưa có remote thì không mời push + PR. Thư mục request không có `design.md` thì bỏ
  commit `Trạng thái` ở cả ba lựa chọn và không tạo `design.md`. Workflow không ghi `evol.jsonl` thì không có commit `docs(evolution)`. Merge local theo mục "Merge local theo khoá" của file
  đó, rồi dọn. Câu trả lời này tính như lựa chọn ở G3 và vẫn hỏi khi `mergeLocal: true`; push + PR và giữ nguyên theo
  mục "Chi tiết từng lựa chọn".
- **Dọn** ([references/cleanup.md](references/cleanup.md)): người dùng muốn dọn worktree, nhánh, phiên; phiên gốc sau khi
  merge một part. Chỉ dọn thứ đã merge, không merge.

## Ranh giới an toàn

- Không merge, không push khi người dùng chưa chọn ở G3; không khoá nào bật push.
- Không đưa G3 khi full suite còn đỏ.
- Không `git branch -D`, không gỡ worktree bằng `--force`, không `rm -rf` thư mục worktree.
- Phiên chỉ archive, không xoá; không amend, squash hay force-push khi chưa được xác nhận.
- Commit, merge, push đi qua skill `git-workflow`.

## Tham chiếu

- [references/finish.md](references/finish.md): thứ tự bước, G3, merge local, trạng thái, ghi nhận.
- [references/finish-multirepo.md](references/finish-multirepo.md): request nhiều repo.
- [references/spec-impact.md](references/spec-impact.md): dòng `Ảnh hưởng spec` ở thẻ duyệt diff của workflow sửa lỗi; đọc trước commit sửa.
- [references/verification.md](references/verification.md): bảng AC → code → test và kết luận trước G3.
- [references/cleanup.md](references/cleanup.md): quét, chọn, archive phiên, gỡ worktree, xoá nhánh.
- `scripts/scan.mjs`: quét chỉ đọc worktree và nhánh.
