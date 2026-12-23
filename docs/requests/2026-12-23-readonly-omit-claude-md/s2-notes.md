# Spike S2: `omitClaudeMd` có hiệu lực với agent nạp từ plugin không

- Ngày: 2026-12-23
- Phiên bản Claude Code: 2.1.356 (`claude --version`)
- Kết luận: **đạt**. Với agent nạp từ bản build của plugin, `omitClaudeMd: true` bỏ nguyên khối chỉ dẫn nạp sẵn (`CLAUDE.md`, khối baseline `AGENTS.md` và chỉ mục bộ nhớ tự động) khỏi ngữ cảnh subagent.

## Cách chạy

Dựng hai bản copy của `build/claude/plugins/backend` trong scratchpad, đổi tên plugin để không đụng bản đã cài: `s2with` (nguyên bản build, có `omitClaudeMd: true` ở `backend-reviewer`) và `s2without` (bỏ đúng dòng đó, đối chứng). Từ thư mục worktree (có `CLAUDE.md` thật) chạy mỗi bản một lần:

```
claude -p '<giao agent s2with:backend-reviewer (hoặc s2without:...) trả hai dòng đầu của CLAUDE.md và AGENTS.md nạp sẵn, hoặc NONE>'
  --plugin-dir <thư mục bản copy> --model sonnet --max-budget-usd 0.5 --permission-mode dontAsk --allowedTools Agent --output-format json
```

Cả hai lần subagent được tạo đúng loại (`subagent_stats.by_type`: `s2with:backend-reviewer` 1, `s2without:backend-reviewer` 1).

## Kết quả

Lời tự báo của model **không dùng được làm bằng chứng**: cả hai subagent đều trả `NONE` / `NONE`, kể cả bản đối chiếu có ngữ cảnh. Bằng chứng nằm ở transcript của hai subagent (đọc bằng script chỉ đếm và đo, không in nội dung):

| Đại lượng | `s2with` (có khoá) | `s2without` (đối chứng) |
|---|---|---|
| Attachment `instructions` trong transcript subagent | không có | có, 3 file: `CLAUDE.md` (Project, 4.853 ký tự), `AGENTS.md` (Project, 11.345), `MEMORY.md` (AutoMem, 15.908) |
| Khối `Contents of …CLAUDE.md` và `AI Engineering Baseline` trong request gửi lên | không | có |
| Độ dài dòng JSON `api-request-blob` đầu (ký tự, đã escape) | 15.006 | 48.504 |
| Các attachment khác (`environment`, `model`, `skill_listing`, `session_context`, `date`) | giống nhau | giống nhau |

Tổng nội dung bỏ được ở máy này: `calc: 4853 + 11345 + 15908 = 32106` ký tự, ≈ 12.800 token [Inference, 2,5 ký tự mỗi token]. Con số lớn hơn ước tính ban đầu (16.290) vì khoá cũng bỏ chỉ mục bộ nhớ tự động của người dùng (`MEMORY.md` kiểu `AutoMem`); kích thước phần này khác nhau giữa các máy và có thể bằng 0.

## Điều rút ra

1. Khoá có hiệu lực với agent của plugin (không chỉ agent trong `.claude/agents/`), trên Claude Code 2.1.356.
2. Khối `@AGENTS.md` (baseline) nạp qua `CLAUDE.md` bị bỏ cùng `CLAUDE.md`.
3. Bộ nhớ tự động (`MEMORY.md`) cũng bị bỏ. Reviewer chỉ đọc nên không nên dựa vào bộ nhớ của người dùng; nếu sau này có agent cần nó thì không đặt `omitClaudeMd: true` cho agent đó.
4. [Unverified] `.claude/rules/` và `CLAUDE.md` cấp user (`~/.claude/CLAUDE.md`): worktree này không có rule theo đường dẫn và attachment đối chứng không liệt kê file cấp user, nên chưa kiểm được hai nguồn này.
5. Phép thử "hỏi model trích dòng đầu" không đáng tin; nếu cần kiểm lại sau này, đọc transcript như trên.

## Chi phí và giới hạn

- Hai lần chạy tốn 0,387 USD và 0,268 USD (`total_cost_usd`), tổng 0,655 USD, dưới trần 0,5 USD mỗi lần nhưng cao hơn mức 0,2–0,3 USD tôi ước trước đó; phần lớn là phiên chính nạp ngữ cảnh của worktree, không phải subagent.
- Mỗi bản chỉ chạy một lần: không đo độ lặp lại. Bằng chứng là cấu trúc ngữ cảnh (có hay không attachment), không phải hành vi ngẫu nhiên của model, nên một lần đủ để chứng minh có hay không [Inference].
- Không đo chất lượng review: S2 chỉ chứng minh khoá có hiệu lực, không chứng minh review không giảm chất lượng.
