# Thiết kế: Thống nhất ba cách thực thi plan (Subagent + review, Inline, Chạy theo part)
- Ngày: 2026-12-21
- Trạng thái: approved — người dùng duyệt G1 ngày 2026-12-21 (hướng B, điều phối part giữ nguyên)
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Brief của phiên cha nói về việc cho Phiên riêng chạy ở `claude` CLI. Người dùng đã làm rõ qua ba lượt: không thêm cách chạy mới cho CLI; thống nhất ở cả desktop và CLI **ba cách thực thi plan** (Subagent + review, Inline, Chạy theo part); nhiều part vẫn chạy cùng lúc; Phiên riêng vẫn dùng được khi các part không ảnh hưởng nhau.

Ba chỗ hiện tại lệch:

1. Ở CLI, thẻ Cách chạy part mời "Phiên riêng" (và `partRunner` mặc định `session` đặt nó đứng đầu kèm "(Recommended)") nhưng CLI không có `start_session`/`SendMessage`.
2. Thẻ Cách thực thi thêm "Phiên riêng mỗi part" khi có part ngoài nhóm Song song: lựa chọn thứ ba nằm sai chỗ (nó là cách chạy part, không phải cách thực thi plan).
3. `subagent` ở thẻ Cách chạy part giao cả part cho một subagent. Subagent không gọi được agent khác (`inline.md`, "Subagent part") nên part chạy kiểu này không có review từng task.

Về câu hỏi "subagent khác phiên riêng thế nào": Phiên riêng là một phiên đầy đủ có vòng task riêng (gọi được implementer và reviewer); subagent part chỉ là một worker làm trọn plan của part. Khác biệt đó là chỗ mất review. Thiết kế này lấy lại review cho `subagent` bằng cách để **session gốc** lái vòng task của từng part thay vì ủy cả part cho một worker, còn Phiên riêng giữ nguyên ở nơi có công cụ mở phiên.

## Quyết định đã chốt

Theo người dùng (2026-12-21, phiên này):

- Hướng B: thống nhất cho desktop và CLI, ba cách thực thi: Subagent + review, Inline, Chạy theo part.
- Chế độ điều phối part giữ nguyên "như hiện tại".
- Phiên riêng vẫn có khi các part không ảnh hưởng nhau (điều kiện `check-partition.mjs` không báo P1/P2/P4 đã có).
- Kiểm thử TDD (pin cho phần tài liệu).

## Các hướng đã cân nhắc

| Hướng | Mô tả | Đánh đổi | Kết luận |
|---|---|---|---|
| A | CLI: `subagent` có review; desktop giữ nguyên | Cùng giá trị `subagent` hai giao thức theo môi trường | Người dùng không chọn |
| **B** | Thống nhất: ba cách ở cả hai môi trường; `subagent` của thẻ Cách chạy part đổi nghĩa thành "có review" ở cả hai; Phiên riêng chỉ khác ở chỗ có hay không công cụ mở phiên | Đổi hành vi desktop (subagent part trước đây không review) và phải sửa pin cũ; đổi lại một nghĩa cho một giá trị | **Chọn** |
| C | CLI chỉ chạy part tuần tự | Trái yêu cầu "vẫn chạy nhiều part cùng lúc" | Loại |
| D | Mỗi part một tiến trình `claude -p` nền, `--resume` theo `session_id` | Có review trong tiến trình con, nhưng là dạng thực thi thứ ba; phải xử lý quyền, trần chi phí (một lệnh `-p` rỗng khoảng 0,24 USD do ngữ cảnh nạp sẵn ~59K token), hook `git-workflow` theo phiên con | Loại theo yêu cầu |
| E | Mỗi part một phiên `claude --bg` | Dạng thứ ba; `claude logs` chỉ ra màn hình TUI có mã ANSI, khó đọc bằng máy | Loại |

Kết quả spike hướng D/E (thư mục tạm ngoài project, 2026-12-21, `claude` 2.1.353), giữ lại để khỏi làm lại:

- `claude -p ... --output-format json` trả `session_id`, `total_cost_usd`, `result`; chạy nền qua Bash `run_in_background` thì phiên gọi được báo khi tiến trình thoát.
- `--resume <session_id>` giữ ngữ cảnh; prompt UTF-8 qua stdin giữ nguyên dấu tiếng Việt.
- Tiến trình `-p` tạo được subagent (`subagent_stats.spawned = 1`).
- `--permission-mode` của bản này gồm `acceptEdits`, `auto`, `bypassPermissions`, `manual`, `dontAsk`, `plan`.

## Thiết kế

Chỉ sửa tài liệu và pin; không đổi `dispatch.mjs`, `autonomy.mjs`, hook (AC5.1).

**1. Luồng thẻ.**

```
Thẻ Cách thực thi (trước Task 1)
 ├─ Subagent + review từng task   → vòng task tuần tự (như nay)
 ├─ Inline                        → inline.md (như nay)
 └─ Chạy theo part                → chỉ khi có `## Bảng part`
        └─ Thẻ Cách chạy part, trước mỗi nhóm Song song (không P1/P2/P4)
             ├─ Subagent + review từng task, song song   (cả hai môi trường)
             ├─ Phiên riêng                              (chỉ khi có công cụ mở phiên)
             └─ Tuần tự trong session gốc
```

- Part ngoài nhóm Song song (hoặc nhóm bị P1/P2/P4) chạy tuần tự trên `feature/<slug>`; nhóm không hỏi (như bước 3 hiện có).
- "Chạy theo part" thay "Phiên riêng mỗi part" của thẻ Cách thực thi. Phiên riêng mỗi part tuần tự (bước 8 hiện có) vẫn là một cách của thẻ Cách chạy part ở desktop; chi tiết cho part tuần tự thuộc phần "Để builder quyết".
- Thẻ Cách chạy part chỉ còn là câu hỏi con của "Chạy theo part"; không hỏi nếu người dùng chọn hai cách còn lại.

**2. Nhận biết CLI.** Một điều kiện (Q1), viết một lần ở `task-loop-parts.md` bước 3; file khác chỉ trỏ. Ở CLI, `partRunner`, cột `Chạy` và `Ruling: cách chạy session` đọc như `subagent` (hoặc `part` với ledger); không in khối bàn giao dán tay; không `--set partRunner` (Q6) để gợi ý của desktop không bị ghi đè.

**3. Giao thức "Subagent + review từng task, song song".** Cho mỗi part trong nhóm (tối đa 3 part có việc nền cùng lúc, Q2), session gốc:

1. Làm bước 5 hiện có: đặt `đang làm`, tạo worktree `.claude/worktrees/<slug>-p<nn>`, nhánh `worktree-<slug>-p<nn>`.
2. Chạy vòng task của `task-loop.md` cho `parts/<nn>-<part-slug>/plan.md`: ghi BASE và `Task <n>: start` vào ledger part, `task-brief.mjs`, giao implementer theo `kind` bằng subagent nền với đường dẫn tuyệt đối của worktree, `review-package.mjs --plan <plan part>`, reviewer nền, sửa tối đa 3 vòng, commit trên nhánh part qua `core:git-workflow`, `Task <n>: complete`.
3. Giữa hai bước nền của một part, session gốc chỉ ghi ledger; các part khác tiến lên trong lúc đó. Ở nhóm Song song session gốc được kết thúc lượt để chờ subagent nền (Q7); mỗi lần được đánh thức, đọc ledger từng part và `dispatch.mjs status` rồi chọn bước kế, không nhắn "đang chờ". Brief, review package và báo cáo reviewer ở workspace `.aip/` tính theo `plan.md` của từng part nên các part không ghi đè nhau (Q9).
4. Task xong hết thì `Part: complete <hash>`; phần merge, file dùng chung, full suite và `Part <nn>: merged <hash>` theo bước 7 hiện có, mỗi lần một part, ở foreground (Q3).

Giữ ngữ cảnh session gốc nhỏ: chỉ đọc đường dẫn brief, `spec_verdict` và finding đã xếp, ledger; không đọc diff vào hội thoại. Ngưỡng handoff 40%/60% của `orchestrator.md` vẫn áp.

**4. Phiên riêng (không đổi).** Nhánh `session` của bước 3, 6, 7, 8, 10 giữ chữ nguyên; chỉ thêm câu ở đầu bước 3 nói nhánh này chỉ áp khi phiên gốc có công cụ mở phiên. Điều kiện "không ảnh hưởng nhau" chính là `check-partition.mjs`.

**5. Phần không đổi.** Chế độ điều phối part (`orchestrator.md`, `dispatch.mjs consume`), mục "Subagent part" của `inline.md`, `dispatch.mjs`, `autonomy.mjs`, hook, `check-partition.mjs`.

**6. File phải sửa (dự kiến, builder xác nhận).** `core/skills/plan-execution/`: `SKILL.md` (dòng nói ba cách chạy), `references/startup-details.md` (thẻ Cách thực thi), `references/ask-user.md` (hai hàng), `references/task-loop-parts.md` (bước 3 và mục CLI), `references/task-loop.md` và `references/task-size.md` (câu "part chạy Subagent không đổi"); `core/skills/git-worktree/SKILL.md` và `workflows/feature` (câu mô tả câu trả lời thẻ); spec sống `docs/specs/workflows/spec.md`.

## Ảnh hưởng spec

- workflows: đổi R14, đổi R23.

## Ngoài phạm vi và anti-goal

- Không thêm dạng thực thi thứ tư; không `claude -p`, không `claude --bg`, không in khối bàn giao dán tay cho CLI trong plan-execution thường.
- Không đổi chế độ điều phối part, kể cả đường lui của nó ở CLI.
- Không đo hay đặt trần chi phí subagent (thuộc `model-routing.md`).
- Không đổi tập giá trị `partRunner`/`planRunner`/cột `Chạy`.

## Ràng buộc

- Một nguồn cho thẻ: hàng "Cách thực thi" và "Cách chạy part" của `ask-user.md`.
- Request không chia part; bump `core` một lần, `node cli/lib/versions.mjs --lock` sau `npm run build`; nhánh `feature/cli-part-session`.
- Số pin và contract lấy theo số kế tiếp lúc làm; request `2026-12-21-gate-open-claude-terminal` đang dùng pin 64 và contract 91, nên lấy số sau khi request đó merge.

## Kiểm thử

TDD, tầng thấp nhất bắt được lỗi:

| AC | Tầng |
|---|---|
| AC1.1–AC4.2 | pin tài liệu mới `test/content/<số>-cli-part-subagent-review.pin.mjs`; đỏ trước khi sửa |
| AC5.1 | `git diff` rỗng cho file không đổi, cộng pin cũ `orchestrator-session*.pin.mjs`, `orchestrator-wiring.pin.mjs` xanh |
| AC6.2 | sửa `48-ask-execution-mode.pin.mjs` (các dòng khoá hàng Cách thực thi/Cách chạy part, "Phiên riêng mỗi part", câu trả lời Subagent hoặc Phiên riêng ở `git-worktree` và `workflow-feature`) thành khẳng định cho chữ mới, cùng commit với sửa tài liệu |
| AC6.3 | `node cli/lib/versions.mjs --lock` |
| AC6.4 | `npm test` toàn bộ |

Test code của `autonomy.mjs` (`34-autonomy-gates.pin.mjs`) không đổi vì không sửa code.

## Để builder quyết

- Cấu trúc đoạn mới ở `task-loop-parts.md`: mục riêng "Subagent + review song song" (ưu tiên, để giữ chữ nhánh `session`) hay thêm điều kiện vào từng bước.
- Part tuần tự (ngoài nhóm Song song) khi người dùng chọn "Chạy theo part": chạy vòng task thường của session gốc (như `sequential`), và Phiên riêng cho từng part tuần tự có được hỏi hay chỉ ở nhóm Song song. Mặc định: hỏi một lần cho cả request, thẻ Cách chạy part áp cho mọi part, như "Phiên riêng mỗi part" hiện nay.
- Task `TOOLING` (session gốc tự làm) trong nhóm song song: foreground tuần tự giữa các part hay giao `general-purpose`. Mặc định foreground.
- Nhãn lựa chọn khi `partRunner` là `session` ở CLI: dùng nhãn của `subagent`, không nhắc Phiên riêng.

## Rủi ro và câu hỏi mở

- [Unverified] Số lần đánh thức liên tiếp session gốc nhận được khi nhiều subagent nền xong lần lượt; nếu bị giới hạn, nhóm lớn có thể treo. Đường lui: `Paused until` ở ledger `root/`, chờ người dùng nhắn.
- [giả định] Trần 3 part (Q2), nhận biết CLI bằng công cụ (Q1), và IDE extension chưa kiểm.
- [giả định] Cách hiểu của agent: "Chạy theo part" là lựa chọn thứ ba của thẻ Cách thực thi và mở thẻ Cách chạy part. Nếu người dùng muốn một thẻ duy nhất gộp mọi cách chạy, đổi ở G1.
- Đổi hành vi desktop: `subagent` ở thẻ Cách chạy part nay có review từng task và session gốc phải sống suốt nhóm; trước đây part là một worker độc lập và nhẹ hơn. Đảo ngược được bằng cách khôi phục câu "Subagent part" trong `task-loop-parts.md`.
- Residual: chế độ điều phối part ở CLI còn đường lui khối bàn giao khi chọn `session`; pin chỉ chứng minh chữ có mặt, chưa chứng minh agent hiện đúng thẻ khi chạy thật.
