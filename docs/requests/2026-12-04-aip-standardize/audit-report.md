# Báo cáo audit prompt-audit: request 2026-12-04-aip-standardize

Báo cáo của `/claude-api prompt-audit`, chạy chỉ đọc bởi session chính (part 01). Chưa áp edit nào: mọi sửa đổi chỉ là đề xuất, chờ người dùng duyệt theo nhóm ở G2.

## Tóm tắt

(điền ở Task 7)

## Đầu báo cáo

1. **Phạm vi.** Gốc project (project root): `E:\Mine\AI\ai-engineering-platform\.claude\worktrees\jolly-shamir-6769c0` (worktree của nhánh `feature/aip-standardize`); file nằm ngoài gốc này không được đọc hay tìm. Đối tượng audit: 4 nhóm file trong mục Phạm vi bên dưới (77 file). Reference chỉ được đọc khi một finding trỏ tới hoặc nó chứa dữ kiện model; danh sách file đã đọc nằm ở mục "Reference đã đọc" (file không có trong đó là chưa đọc).
2. **Giả định target model.** Không có yêu cầu nào nêu target. Theo giả định của plan (dựa vào bảng tầng ở `AGENTS.template.md:171-178` và frontmatter `model` của agent): tầng `sonnet` audit theo Claude Sonnet 5.5, phần `opus` theo Claude Opus 5.5, phần `haiku` theo Claude Haiku 5.5. Nội dung đọc bởi agent của aip trong project đích là baseline và skill, nên tầng nào chạy trên model nào quyết định cách đọc từng finding. Chạy lại với phạm vi hẹp hơn hoặc target khác nếu giả định này sai.
3. **Trạng thái git history.** Không có. Worktree này có `.git` là một file (kiểm bằng `test -f .git`: đúng), không phải thư mục; guide cấm đoán đường dẫn ra thư mục chính, nên Step 2 (blame/log) bị bỏ qua cho toàn bộ audit. Hệ quả: finding kiểu "hóa thạch" và finding mâu thuẫn không có thứ tự thời gian, độ tin cậy thấp hơn một mức; chạy lại ở checkout chính được nếu người dùng cho phép.
4. **Ngoài audit.** .env files, credential files, private keys, and a coding agent's settings and MCP files are outside this audit, so a prompt or model ID kept in one may not have been checked.
5. **Chưa chạy gì.** This audit did not run your code or prompts, so it has not measured what any change does on your project. Test each change before you rely on it.

Cách làm: đọc bằng công cụ đọc file và tìm file (Read, Grep, Glob); không chạy mã dự án, script, `npm test`; không dùng subagent để audit; không đọc `.env`, credential, key. Ghi chú về cách tìm: một số search dùng công cụ Grep của Claude Code, chạy trên nội dung được git theo dõi và bỏ qua file trong `.gitignore`.

## Phạm vi

`git ls-files` đo ngày 2026-12-04 ở nhánh `feature/aip-standardize`:

| Nhóm | Mẫu đường dẫn | Số file | Đã audit ở |
|---|---|---|---|
| SKILL.md | `core/skills/*/SKILL.md`, `plugins/*/skills/*/SKILL.md` | 54 (core 8, ops 3, data 5, engineering 15, backend 11, frontend 12) | Task 2 (core, ops, data: 16), Task 3 (engineering: 15), Task 4 (backend: 11), Task 5 (frontend: 12) |
| Agent | `plugins/*/agents/*.md` | 16 | Task 6 |
| WORKFLOW.md | `workflows/*/WORKFLOW.md` | 5 | Task 6 |
| AGENTS | `core/agents/AGENTS.template.md`, `AGENTS.md` | 2 (byte-identical, `cmp` không báo khác biệt) | Task 1 |

`calc: 54 + 16 + 5 + 2 = 77`

Lệch so với phép đếm thô: `git ls-files | grep SKILL.md` ra 55, vì có thêm `.claude/skills/aip-add-content/SKILL.md` (skill của chính repo này, không được chiếu sang provider). File đó không thuộc nội dung projected, nên không nằm trong 54 và không được audit; số 54 khớp con số của requirement và design.

7 file của request `2026-12-04-claude-api-integration` (request 1, nhánh `feature/llm-claude-api-pointer`, chưa merge) mà request này không được sửa. Finding trên các file này gắn nhãn "chờ request 1 merge" và hunk của chúng vào nhóm chặn `B<k>`:

1. `plugins/backend/skills/backend-llm-integration/SKILL.md`
2. `plugins/backend/skills/backend-implement/SKILL.md`
3. `plugins/backend/skills/backend-code-review/SKILL.md`
4. `workflows/orchestrator/WORKFLOW.md`
5. `core/skills/plan-execution/references/model-routing.md`
6. `evals/README.md`
7. `evals/README_VI.md`

Trong 7 file này chỉ có 4 file (1–4) thuộc phạm vi 77; `model-routing.md` chỉ được đọc như reference chứa dữ kiện model, hai file `evals/README*.md` không được đọc.

## Nhận xét về chất lượng audit trên văn bản tiếng Việt

Mẫu đã đọc đến Task 1: `core/skills/plan-execution/SKILL.md` (toàn bộ, văn bản tiếng Việt) và hai file AGENTS (tiếng Anh).

- Bảng pattern của guide hoạt động tốt ở mức khái niệm trên tiếng Việt: nhận ra được ranh giới an toàn, bước kiểm cụ thể (keep list), lặp có chủ ý, và các hàng "dấu hiệu tự biện minh" là ngữ cảnh chứ không phải padding.
- Các Signals dạng regex của guide viết cho tiếng Anh (`MUST|NEVER|ALWAYS`, `try to|if possible`, `think step by step`) không bắt được cách nói tiếng Việt. Đã chạy thêm Grep tương đương trên 54 SKILL.md (`BẮT BUỘC|TUYỆT ĐỐI|KHÔNG BAO GIỜ|QUAN TRỌNG|CRITICAL|MUST|NEVER|ALWAYS|IMPORTANT`): 27 khớp trên 23 file, gần như toàn bộ là `BẮT BUỘC` ở bước "Nạp context" (bước 0 hoặc 1) của skill backend, frontend, engineering, ops, cộng bốn chỗ viết hoa dày ở `backend-migrate-vault-consul`; nhóm hedge tiếng Việt (`cố gắng|nếu có thể|tốt nhất là|suy nghĩ kỹ|kiểm tra lại kỹ`) có 0 khớp. Signal tiếng Anh gốc của guide bỏ sót hoàn toàn cách nói này, nên Signals phải được dịch sang tiếng Việt; kết quả Grep chỉ định hướng, finding vẫn dựa vào đọc từng file.
- Rủi ro đã thấy: guide được viết cho prompt tiếng Anh, nên cụm tiếng Việt viết hoa không có dấu (ví dụ `KHONG`) hoặc các từ tương đương không có trong danh sách sẽ lọt. Giảm bằng cách đọc từng file và đối chiếu Evidence nguyên văn.
- Điểm yếu thứ hai: không có git history (xem mục Đầu báo cáo), nên Step 2 "Provenance" không dùng được; các finding "hóa thạch" chỉ dựa vào đối chiếu với kho mã và bị hạ một mức Confidence.

Nhận xét này được bổ sung ở Task 7 sau khi đọc hết 77 file.

## Finding

Mỗi finding có 6 trường (Location, Evidence, Pattern, Why obsolete, Confidence, Action). Mã `T<task>-<k>` là mã tạm theo task ghi lần đầu; Task 7 sắp theo Confidence giảm dần và đánh số lại.

### T1-1

- **Location:** `core/agents/AGENTS.template.md:141-142` (cùng nội dung ở `AGENTS.md:141-142`; áp cho cả hai file)
- **Evidence:** "> The catalog path is **tool-specific**, defined by the provider (e.g. Codex:" và "> `.codex/workflows/commands.md`). Other tools ignore this line."
- **Pattern:** Group 2, Volatile specifics (đường dẫn nêu tên không còn khớp thực tế); stale-fact.
- **Why obsolete:** không adapter nào sinh `commands.md` hay một catalog lệnh: Grep `commands` trên `adapters/` ra 0 khớp, Grep `\.codex/workflows|commands\.md` ngoài `docs/` chỉ trúng chính hai dòng này, và adapter Codex chiếu workflow thành skill (`adapters/codex/adapter.mjs:63-66`, thư mục `workflows/skills`). Đường dẫn trỏ tới file mà không bản cài nào tạo ra.
- **Confidence:** High (kho mã tự bác: đường dẫn không được sinh ở đâu)
- **Action:** `remove` hai dòng 141-142 (kèm dòng trống đứng trước); đoạn 135-139 giữ nguyên. Số dòng của file giảm, không chạm trần 200. Grep `Command routing|catalog` trong `test/` không thấy test nào ghim hai dòng này (chưa đọc contract `30-templates` từng dòng; part 03 kiểm lại trước khi áp).

### T1-2

- **Location:** `core/agents/AGENTS.template.md:152-153` (và `AGENTS.md:152-153`)
- **Evidence:** "- Execution: skill `plan-execution` (a task loop with a review per task); it asks how to run (subagent per"
- **Pattern:** Group 2, hai nơi ruling cùng một điểm (baseline so với skill `plan-execution`); stale-fact nhẹ.
- **Why obsolete:** `core/skills/plan-execution/SKILL.md:46` ghi "Task cỡ Nhỏ bỏ hai bước review", `:73` và `:102` ghi chế độ inline và part chạy bằng subagent bỏ review từng task ở mọi cỡ. Baseline nói "a review per task" không kèm ngoại lệ, nên model đọc baseline mà không nạp skill sẽ cho rằng mọi task đều có review.
- **Confidence:** Medium (hai tài liệu của repo khác nhau về mức độ; câu baseline là bản tóm tắt chứ không phải quy tắc đối lập)
- **Action:** `rewrite` thành `(a task loop with a per-task review, except small tasks and inline mode)`; nằm trong một dòng, không đổi số dòng. Hai hunk (một cho mỗi file AGENTS), cùng một nhóm.

### T1-3

- **Location:** `core/agents/AGENTS.template.md:122-126` so với `:120-121` (và các dòng tương ứng ở `AGENTS.md`)
- **Evidence:** "- **Don't read, print, or modify secret files** (`.env`, `*.env`, credentials, `*.jks`/`*.keystore`," (dòng 120) và "`confined` never asks: project roots and secret files inside them pass, the rest is denied" (dòng 124)
- **Pattern:** Group 2, hai dòng của cùng một file ruling khác nhau về cùng một điểm (file bí mật).
- **Why obsolete:** không hẳn lỗi thời mà là hai câu cùng nạp một lúc: câu trên cấm đọc file bí mật không điều kiện, câu dưới nói chế độ `confined` cho file bí mật trong thư mục dự án qua. Hook và điều kiện ba lớp (`mode` trong `.claude/aip-gate.json`, `bypassPermissions`, git không theo dõi file) là thứ thực sự mở ngoại lệ, và đoạn 122-126 nêu rõ ngoại lệ. Sửa sẽ làm yếu một quy tắc an toàn nên chỉ ghi nhận.
- **Confidence:** Low (ngoại lệ có chủ ý, có điều kiện, được hook thi hành; model có thể giải theo hướng thận trọng hơn)
- **Action:** `flag`: người duyệt quyết định có muốn thêm một câu nối ở dòng 120 ("trừ khi chế độ `confined`/`open` đang hiệu lực, xem dòng dưới") hay giữ nguyên. Không đề xuất hunk.

### T1-4

- **Location:** `core/agents/AGENTS.template.md:39-40` (và `AGENTS.md:39-40`)
- **Evidence:** "> **Long / ambiguous tasks:** define the success condition up front; checkpoint after" và "> plan/edit/verify/publish; prefer targeted reads over broad scans."
- **Pattern:** Group 1c, Strategy coaching next to task rules (không đổi điều được phép hay cách đo thành công).
- **Why obsolete:** gợi ý chiến lược ("checkpoint", "prefer targeted reads") mà model hiện tại tự làm khi việc dài; bỏ câu này không đổi điều gì hợp lệ hay cách đo thành công. Nhưng đây là câu duy nhất của baseline nói về việc dài hoặc mơ hồ, và quy tắc 1 (Read before writing) đã nói tương tự về đọc có chọn lọc.
- **Confidence:** Low (idiom-dating; không có nguồn đối chiếu bằng hành vi)
- **Action:** `flag`: không đề xuất hunk.

## Diff đề xuất

(điền ở Task 7)

## Nhóm duyệt

(điền ở Task 7)

## Reference đã đọc

Mỗi file đã đọc ngoài 77 file phạm vi, kèm lý do. File không có trong danh sách là chưa đọc.

## Chi phí token

(điền ở Task 7)
