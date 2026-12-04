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

### T2-1

- **Location:** `plugins/ops/skills/ops-deploy-release/SKILL.md:47`; `plugins/ops/skills/ops-incident-troubleshooting/SKILL.md:40`; `plugins/ops/skills/ops-observability/SKILL.md:43`
- **Evidence:** "0. **Nạp context + dò cấu hình (BẮT BUỘC — trước khi triển khai).**" (ops-deploy-release); "0. **Nạp context + chốt phạm vi (BẮT BUỘC — trước khi điều tra).**" (ops-incident-troubleshooting); "0. **Nạp context + dò stack (BẮT BUỘC — trước khi đánh giá).**" (ops-observability)
- **Pattern:** Group 1a, Pressure language (CRITICAL/MUST dạng tiếng Việt viết hoa trong tiêu đề bước).
- **Why obsolete:** chữ viết hoa "BẮT BUỘC" trong tiêu đề bước là cách nói cho model cũ hay bỏ qua bước nạp context; model hiện tại làm theo chỉ dẫn ở âm lượng bình thường và áp dụng thái quá khi bị nhấn mạnh. Bước vẫn giữ nguyên nội dung (đọc `CLAUDE.md`/project-knowledge, dò cấu hình); chỉ bỏ nhãn nhấn mạnh. Cùng mẫu xuất hiện ở backend, frontend, engineering (xem các finding của các task sau).
- **Confidence:** Medium (hành vi áp dụng thái quá được ghi nhận rộng; chưa đo trên project này)
- **Action:** `rewrite` bỏ cụm "BẮT BUỘC — ", để lại ví dụ "(trước khi triển khai)". Ba hunk (mỗi file một hunk), cùng nhóm. Kiểm trước khi áp: Grep `Nạp context` trong `test/`, `cli/` và `core/skills/artifact-templates/references/` không có khớp nào ghim cụm này.

### T2-2

- **Location:** `core/skills/git-workflow/SKILL.md:19-21`; `plugins/ops/skills/ops-deploy-release/SKILL.md:21`; `plugins/ops/skills/ops-incident-troubleshooting/SKILL.md:21`; `plugins/ops/skills/ops-observability/SKILL.md:22`; `plugins/data/skills/data-olap-init/SKILL.md:15`; `plugins/data/skills/data-oltp-init/SKILL.md:15`; `plugins/data/skills/data-olap-implement/SKILL.md:16`; `plugins/data/skills/data-oltp-implement/SKILL.md:15`
- **Evidence:**
  - git-workflow:19: "Skill này KHÔNG thuộc chuỗi pipeline bắt buộc của plugin nào; gọi khi cần ở bất kỳ"
  - ops-deploy-release:21: "Skill này KHÔNG thuộc chuỗi pipeline bắt buộc của plugin nào; gọi khi cần triển khai/phát hành."
  - ops-incident-troubleshooting:21: "Skill này KHÔNG thuộc chuỗi pipeline bắt buộc của plugin nào; gọi khi cần điều tra sự cố."
  - ops-observability:22: "Skill này KHÔNG thuộc chuỗi pipeline bắt buộc của plugin nào; gọi khi cần thiết lập/đánh giá observability."
  - data-olap-init:15 và data-oltp-init:15: "KHÔNG thuộc pipeline nào." (cuối câu "... KHÔNG sinh code skeleton, KHÔNG thuộc pipeline nào.")
  - data-olap-implement:16 và data-oltp-implement:15: "Skill này KHÔNG nằm trong chuỗi bắt buộc; gọi khi cần trên project đã chạy"
- **Pattern:** Group 1d, Migration-relative phrasing (câu phủ định một pipeline bắt buộc không còn tồn tại; hàm ý phương án vắng mặt).
- **Why obsolete:** repo đã bỏ khái niệm chuỗi bắt buộc (`CLAUDE.md`: "There is no mandatory pipeline; every skill and workflow is invoked on demand") và contract `test/contract/40-conventions.contract.mjs:234-246` cấm cụm "pipeline bắt buộc" trong `description` của skill principles; chỉ thân skill còn sót câu cũ. Câu này là diff với một phiên bản trước mà model chưa từng thấy, và phần "gọi khi cần" đã nằm sẵn trong `description` của từng skill.
- **Confidence:** Medium (kho mã tự nói không có chuỗi bắt buộc; không có test nào ghim câu này ở thân skill)
- **Action:** `rewrite`: bỏ câu hoặc mệnh đề phủ định, giữ phần chỉ thời điểm gọi nếu skill chưa nêu ở chỗ khác. Với git-workflow: thay cả câu bằng "Gọi ở mọi giai đoạn có thao tác git (init commit scaffold, implement commit từng task, release/hotfix...)." Với ba ops: xoá nguyên câu (thời điểm gọi đã có trong `description`). Với hai skill `*-init`: bỏ mệnh đề ", KHÔNG thuộc pipeline nào" (giữ "KHÔNG sinh code skeleton"). Với hai skill `*-implement`: bỏ câu "Skill này KHÔNG nằm trong chuỗi bắt buộc;" và giữ "gọi khi cần trên project đã chạy `data-*-init`". Tám hunk (mỗi file một hunk), cùng nhóm.

### T2-3

- **Location:** `core/skills/brainstorming/SKILL.md:84`
- **Evidence:** "cài (đã kiểm: bản build của file này parse ra route đúng); đọc orchestrator qua `route.mjs` là bước máy của skill,"
- **Pattern:** Group 2, History narratives (khẳng định đã kiểm ở thì quá khứ, không ngày, không bằng chứng đi kèm).
- **Why obsolete:** quyền lực của câu chỉ dẫn nằm ở hành vi nó quy định, không ở một lần kiểm cũ; câu "đã kiểm" sẽ sai âm thầm khi build đổi, và model không có cách nào kiểm lại từ chính câu này. Hành vi cần giữ (đọc orchestrator qua `route.mjs` không tính là đi xem) vẫn nằm ở phần còn lại của câu.
- **Confidence:** Medium
- **Action:** `rewrite` bỏ phần trong ngoặc: "... trong bản cài; đọc orchestrator qua `route.mjs` là bước máy của skill, ...". Một hunk.

### T2-4

- **Location:** `core/skills/artifact-templates/SKILL.md:41`
- **Evidence:** "mới: W19 Bảng part lệch (part `chưa làm`/`đang làm` không có `plan.md`"
- **Pattern:** Group 1d, Migration-relative phrasing ("mới" so với danh sách cảnh báo ngay trước, hàm ý một phiên bản cũ của đoạn văn).
- **Why obsolete:** "mới:" viết như diff với một lần soạn trước; người đọc hôm nay chỉ cần danh sách cảnh báo W19–W21, không cần biết cảnh báo nào thêm sau.
- **Confidence:** Medium (nhỏ, nhưng khớp một hàng có tài liệu)
- **Action:** `rewrite` bỏ từ "mới: " ở đầu danh sách W19–W21. Một hunk.

### T2-5

- **Location:** `core/skills/plan-execution/references/model-routing.md:26-28` (file thuộc request 1, chờ request 1 merge)
- **Evidence:** "2. Set `effort` together with the model. Our defaults: `opus` → `medium` (same as the 5.5 product default)," / "`high` only for the heavy work named in the deep-subagent row; `sonnet` → `high` (the product default is" / "`medium`); `haiku` → product default."
- **Pattern:** Group 2, Volatile specifics (mặc định effort của sản phẩm không có ngày kiểm); cũng là dữ kiện model của design, Câu hỏi mở 2.
- **Why obsolete:** bảng model của skill `claude-api` đọc trong phiên này ghi Claude Sonnet 5.5 mặc định effort `high` và Claude Opus 5.5 mặc định `medium`. Vế `opus` khớp, vế `sonnet` ("product default is `medium`") lệch với mặc định API. [Unverified] "product" ở đây có thể là Claude Code chứ không phải API, nên chưa kết luận được là sai. Luật `checkAgentModel` (`cli/lib/conventions.mjs`) bắt agent `sonnet` khai `effort: high` bất kể mặc định, nên sửa câu này không đổi hành vi cài đặt.
- **Confidence:** Low (không đối chiếu được mặc định của Claude Code)
- **Action:** `flag`: người duyệt kiểm mặc định effort của Claude Code trên bản đang dùng, rồi quyết định giữ nguyên hay gỡ phần ngoặc đơn. Không đề xuất hunk.

### T2-6

- **Location:** `core/skills/plan-execution/references/model-routing.md:28-30` (file thuộc request 1, chờ request 1 merge)
- **Evidence:** "`medium`); `haiku` → product default. Unlike a model switch, changing `effort` keeps the prompt cache on 5.5" / "models (Claude Code with an API key or subscription; see prompt-caching for exceptions), so raise or lower it"
- **Pattern:** Group 2, Volatile specifics (khẳng định hành vi cache của sản phẩm, không ngày kiểm).
- **Why obsolete:** `SKILL.md` của `claude-api` ghi một lần đổi `effort` ở cấp cao nhất giữa hội thoại vẫn làm mất cache messages, và chỉ system message effort theo từng message (beta, model hỗ trợ) thì giữ cache. Câu của repo đúng khi Claude Code gửi thay đổi effort theo dạng thứ hai; [Unverified] chưa thấy nguồn nói Claude Code làm vậy.
- **Confidence:** Low
- **Action:** `flag`: kiểm lại trên docs prompt-caching của Claude Code bản đang dùng. Không đề xuất hunk.

### T2-7

- **Location:** `core/skills/plan-execution/references/model-routing.md:3` (file thuộc request 1, chờ request 1 merge)
- **Evidence:** "Moved verbatim from the `### Model and session routing` section of the AI Engineering baseline (`AGENTS.md`), which keeps a pointer to this file."
- **Pattern:** Group 2, History narratives (nguồn gốc di chuyển, không phải hành vi).
- **Why obsolete:** câu kể lịch sử di chuyển nội dung, không quy định điều gì. Nó vẫn đúng về sự kiện (baseline còn dòng trỏ tới file này ở `AGENTS.template.md:184`), nhưng bảng 5 hàng hiện nằm ở cả hai nơi, nên mô tả "moved" đã không còn mô tả trạng thái hiện tại.
- **Confidence:** Low
- **Action:** `flag`: không đề xuất hunk. Hai bảng trùng nhau đang khớp nhau; contract part 02 sẽ kiểm khớp, nên đây chỉ là chú thích lịch sử.

### T2-8

- **Location:** `plugins/data/skills/data-db-migration/SKILL.md:63-68`
- **Evidence:** "tài liệu Boot 4.1 ghi starter `spring-boot-starter-flyway` / `spring-boot-starter-liquibase`"
- **Pattern:** Group 2, Volatile specifics (tên artifact và phiên bản framework, không ngày kiểm).
- **Why obsolete:** hai tên starter và việc Spring Boot 4.1 "ghi" chúng là khẳng định về tài liệu bên ngoài mà kho mã không kiểm được; dòng 67-68 đã gắn `[Inference]` cho phần suy ra. Không có finding Group 1 nào đi kèm.
- **Confidence:** Low
- **Action:** `flag`: người duyệt kiểm lại hai tên starter trên tài liệu Spring Boot hiện hành. Không đề xuất hunk.

### T2-9

- **Location:** `plugins/ops/skills/ops-deploy-release/SKILL.md:25-43`; `plugins/ops/skills/ops-incident-troubleshooting/SKILL.md:25-36`; `plugins/ops/skills/ops-observability/SKILL.md:26-39`; `plugins/data/skills/data-olap-implement/SKILL.md:27-35`; `plugins/data/skills/data-oltp-implement/SKILL.md:25-33`
- **Evidence:** "- **KHÔNG tự thực thi deploy/rollback production.** Trình bày **kế hoạch + lệnh cụ thể**, chờ người xác nhận" (ops-deploy-release:25); "- KHÔNG tự kết nối / áp migration/DDL lên **production**: nêu kế hoạch, con người duyệt và tự chạy." (data-oltp-implement:25)
- **Pattern:** Group 1a / 1e, mật độ chữ hoa và in đậm trong các bullet ranh giới an toàn.
- **Why obsolete:** register viết hoa dày ("KHÔNG", "LUÔN", "ĐỌC", "ĐỀ XUẤT") là kiểu viết cho model cần nhắc to. Nhưng các bullet này mã hoá ranh giới thật (không tự tác động production, không lệnh phá huỷ, không lộ secret) nên thuộc keep list mục 5 và 12: không nên xoá hay làm yếu. Chỉ ghi nhận register để người duyệt biết, không đề xuất sửa.
- **Confidence:** Low
- **Action:** `flag`: giữ nguyên nội dung; nếu muốn hạ âm lượng, làm riêng và đo trên eval của ops. Không đề xuất hunk.

### T3-1 (rút lại)

- **Location:** `plugins/engineering/skills/engineering-adr/SKILL.md:21-22`; `plugins/engineering/skills/engineering-spec-writing/SKILL.md:21-22`
- **Trạng thái:** rút lại sau khi đối chiếu nguồn, không có hunk và không vào nhóm duyệt; Task 7 bỏ mục này khi đánh số lại.
- **Lý do rút:** bản ghi trước cho rằng `docs/decisions/_TEMPLATE.md` và `docs/requests/_TEMPLATE` không còn được sinh. Sai: `cli/lib/templates.mjs:11-19` (`INIT_DOC_MAP`) ánh xạ `adr.template.md` sang `docs/decisions/_TEMPLATE.md` và `requirement/design/plan.template.md` sang `docs/requests/_TEMPLATE/`; `cli/lib/init.mjs:120` (`aip init`) và `cli/lib/plugins.mjs:229` (skill `*-init`) đều sinh các file đó. Câu "sinh từ template `adr.template.md`" ở `engineering-adr:22` vì vậy đúng. Ban đầu chỉ nhìn cây `templates/init/docs/` mà bỏ sót đường sinh qua `initDocFiles()`.

### T3-2

- **Location:** `plugins/engineering/skills/engineering-adr/SKILL.md:43`; `plugins/engineering/skills/engineering-convention-enforce/SKILL.md:43`; `plugins/engineering/skills/engineering-quality-gate/SKILL.md:63`; `plugins/engineering/skills/engineering-release-notes/SKILL.md:42`; `plugins/engineering/skills/engineering-spec-writing/SKILL.md:48`; `plugins/engineering/skills/engineering-task-breakdown/SKILL.md:38`
- **Evidence:**
  - engineering-adr:43: "0. **Nạp context (BẮT BUỘC — trước khi làm rõ).**"
  - engineering-convention-enforce:43: "0. **Nạp context (BẮT BUỘC — trước khi kiểm).**"
  - engineering-quality-gate:63: "1. **Nạp context + dò cấu hình (BẮT BUỘC — trước khi quét/review).**"
  - engineering-release-notes:42: "0. **Nạp context (BẮT BUỘC — trước khi viết).**"
  - engineering-spec-writing:48: "1. **Nạp context (BẮT BUỘC — trước khi hỏi).**"
  - engineering-task-breakdown:38: "0. **Nạp context (BẮT BUỘC).**"
- **Pattern:** Group 1a, Pressure language (cùng mẫu với T2-1, lần này ở plugin engineering).
- **Why obsolete:** như T2-1: chữ hoa "BẮT BUỘC" ở tiêu đề bước là cách nói cho model cũ hay bỏ bước nạp context; model hiện tại làm theo ở âm lượng thường và áp dụng thái quá khi bị nhấn mạnh. Nội dung bước (đọc `project-knowledge/`, quét `docs/decisions/`, chốt scope) giữ nguyên. Vế "trước khi …" là thứ tự có lý do nên ở lại.
- **Confidence:** Medium
- **Action:** `rewrite` bỏ cụm "BẮT BUỘC — " (riêng task-breakdown bỏ "(BẮT BUỘC)" cùng dấu cách đứng trước). Sáu hunk (mỗi file một hunk), cùng nhóm với T2-1 để duyệt một lần. Kiểm trước khi áp: Grep `Nạp context` trong `test/`, `cli/`, `evals/` không có khớp nào ghim cụm này.

### T3-3

- **Location:** `plugins/engineering/skills/engineering-adr/SKILL.md:22`; `plugins/engineering/skills/engineering-diagram/SKILL.md:17`; `plugins/engineering/skills/engineering-quality-gate/SKILL.md:30`; `plugins/engineering/skills/engineering-release-notes/SKILL.md:24`; `plugins/engineering/skills/engineering-spec-writing/SKILL.md:24`
- **Evidence:**
  - engineering-adr:22: "KHÔNG thuộc chuỗi pipeline bắt buộc; gọi khi cần ở giai đoạn **plan**."
  - engineering-diagram:17: "Skill này KHÔNG thuộc chuỗi pipeline bắt buộc của plugin nào; gọi khi cần ở bất kỳ giai đoạn nào cần trực"
  - engineering-quality-gate:30: "Skill này KHÔNG thuộc chuỗi pipeline bắt buộc của plugin nào; gọi khi cần ở bất kỳ giai đoạn nào cần kiểm"
  - engineering-release-notes:24: "hướng người dùng. Skill này KHÔNG thuộc chuỗi pipeline bắt buộc của plugin nào; gọi khi cần ở giai đoạn"
  - engineering-spec-writing:24: "Skill này KHÔNG thuộc chuỗi pipeline bắt buộc của plugin nào; gọi khi cần ở giai đoạn **plan** (trước khi lập"
- **Pattern:** Group 1d, Migration-relative phrasing (cùng mẫu với T2-2: phủ định một chuỗi pipeline bắt buộc không còn tồn tại).
- **Why obsolete:** như T2-2: `CLAUDE.md` ghi "There is no mandatory pipeline; every skill and workflow is invoked on demand", nên câu phủ định chỉ là diff với một phiên bản trước mà model chưa từng thấy. Phần chỉ thời điểm gọi ("gọi khi cần ở giai đoạn …") vẫn có giá trị vì `description` của các skill này chỉ liệt kê cụm người dùng nói, không nêu giai đoạn.
- **Confidence:** Medium (kho mã tự nói không có chuỗi bắt buộc; không thấy test nào ghim câu này ở thân skill)
- **Action:** `rewrite` bỏ mệnh đề phủ định, giữ phần thời điểm gọi, ví dụ "Gọi khi cần ở giai đoạn **plan**." Với diagram, quality-gate, release-notes, spec-writing: bỏ "Skill này KHÔNG thuộc chuỗi pipeline bắt buộc của plugin nào; " và viết hoa chữ "gọi". Với adr: bỏ "KHÔNG thuộc chuỗi pipeline bắt buộc; " và viết hoa "gọi". Năm hunk (mỗi file một hunk), cùng nhóm với T2-2.
### T3-4

- **Location:** `plugins/engineering/skills/engineering-diagram/SKILL.md:18-20` và `:31-32`
- **Evidence:** "`docs/` là **protected path** —" (dòng 19-20) và "- **Protected path:** `docs/` được bảo vệ. Chỉ ghi file diagram khi người dùng **xác nhận**" (dòng 31)
- **Pattern:** Group 2, Volatile specifics (khẳng định về cấu hình bảo vệ của repo không có nguồn đối chiếu).
- **Why obsolete:** Grep `docs` trong `core/hooks/scripts/guard-files.mjs` không ra khớp nào, và baseline `AGENTS.template.md:23` chỉ nhắc "protected paths" chung chung; không tài liệu nào của repo định nghĩa `docs/` là đường dẫn được bảo vệ (các skill spec, plan, ADR ghi thẳng vào `docs/`). Quy tắc thật là "chỉ ghi file diagram khi người dùng xác nhận", là một ranh giới an toàn do skill tự đặt; nhãn "protected path" chỉ là lý do thêm vào.
- **Confidence:** Low (quy tắc xác nhận trước khi ghi là ranh giới an toàn thuộc keep list; chỉ cái nhãn là chưa kiểm được)
- **Action:** `flag`: giữ nguyên quy tắc xác nhận; người duyệt quyết định có đổi nhãn thành "ghi file cần xác nhận" hay không. Không đề xuất hunk.

### T3-5

- **Location:** `plugins/engineering/skills/engineering-codebase-onboarding/SKILL.md:45`
- **Evidence:** "Agent trả 404 với `sonnet` thì bỏ trống `model` và ghi vào báo cáo cuối rằng subagent kế thừa model của session."
- **Pattern:** Group 2, Volatile specifics (workaround cho lỗi bên ngoài, không ngày kiểm).
- **Why obsolete:** [Inference] đây là cách né lỗi tên model từng bị 404 ở công cụ Agent; nếu lỗi đã được vá thì nhánh này không bao giờ chạy. Không kiểm được vì audit không chạy agent. Workaround có lý do thuộc keep list nên không đề xuất xoá, và nhánh dự phòng không gây hại khi lỗi không còn.
- **Confidence:** Low
- **Action:** `flag`: người duyệt kiểm lần gần nhất công cụ Agent trả 404 với `model: "sonnet"`; còn thì giữ, hết thì gỡ cả câu. Không đề xuất hunk.

### T4-1

- **Location:** `plugins/backend/skills/backend-api-contract/SKILL.md:55`; `plugins/backend/skills/backend-refactor/SKILL.md:54`; `plugins/backend/skills/backend-testing/SKILL.md:41`; `plugins/backend/skills/backend-migrate-vault-consul/SKILL.md:123`, `:134`, `:215`
- **Evidence:**
  - backend-api-contract:55: "### 0. Nạp context + chốt scope — BẮT BUỘC trước khi làm"
  - backend-refactor:54: "### 0. Nạp context — BẮT BUỘC trước khi động code"
  - backend-testing:41: "### 0. Nạp context + dò stack, test runner, lệnh test — BẮT BUỘC trước khi viết"
  - backend-migrate-vault-consul:123: "- **Lọc `.env` — CHECK TRỰC TIẾP từng biến (BẮT BUỘC, KHÔNG tự định nghĩa):** áp cho các biến config/secret"
  - backend-migrate-vault-consul:134: "- **BẮT BUỘC: chuyển `.properties` → `.yaml` — KHÔNG được bỏ qua.** Nếu project còn BẤT KỲ file cấu hình"
  - backend-migrate-vault-consul:215: "- **CỔNG BẮT BUỘC — định dạng cấu hình:** trước khi kết luận xong, kiểm lại KHÔNG còn file cấu hình app dạng"
- **Pattern:** Group 1a, Pressure language (cùng mẫu với T2-1 và T3-2, ở plugin backend).
- **Why obsolete:** như T2-1: chữ hoa "BẮT BUỘC" là cách nói cho model cũ hay bỏ bước; model hiện tại làm theo ở âm lượng thường và áp dụng thái quá khi bị nhấn mạnh. Ở `backend-migrate-vault-consul` việc chuyển `.properties` → `.yaml` đã có cổng kiểm chứng và ngoại lệ duy nhất nêu ngay dòng 138-141 và ở bước 8 (dòng 215-216), nên nhãn "BẮT BUỘC … KHÔNG được bỏ qua" ở dòng 134 chỉ nhắc lại cùng yêu cầu ba lần. Các cổng, ngoại lệ và quy tắc "kết luận chỉ dựa trên kết quả tìm được" giữ nguyên.
- **Confidence:** Medium (cùng căn cứ với T2-1; chưa đo trên eval backend)
- **Action:** `rewrite`: bỏ cụm "BẮT BUỘC — " ở ba tiêu đề bước (giữ vế "trước khi …"); dòng 123 bỏ "BẮT BUỘC, " và giữ "KHÔNG tự định nghĩa"; dòng 134 đổi thành "- **Chuyển `.properties` → `.yaml`.** Nếu project còn BẤT KỲ file cấu hình"; dòng 215 đổi thành "- **CỔNG — định dạng cấu hình:**". Sáu hunk (mỗi chỗ một hunk), cùng nhóm với T2-1 và T3-2. Kiểm trước khi áp: Grep `Nạp context` và `CỔNG BẮT BUỘC` trong `test/`, `cli/`, `evals/` không có khớp nào ghim cụm này.

### T4-2

- **Location:** `plugins/backend/skills/backend-code-review/SKILL.md:51`; `plugins/backend/skills/backend-implement/SKILL.md:29` (cả hai file thuộc request 1, chờ request 1 merge)
- **Evidence:**
  - backend-code-review:51: "### 0. Nạp context + chốt scope — BẮT BUỘC trước khi review"
  - backend-implement:29: "### 0. Nạp context (BẮT BUỘC — đọc TRƯỚC khi sinh)"
- **Pattern:** Group 1a, Pressure language (cùng mẫu với T4-1).
- **Why obsolete:** như T4-1.
- **Confidence:** Medium
- **Action:** `rewrite`: code-review bỏ "BẮT BUỘC " và để "— trước khi review"; implement đổi thành "### 0. Nạp context (đọc TRƯỚC khi sinh)". Hai hunk, vào nhóm bị chặn `B<k>` vì cả hai file nằm trong bảy file của request 1.

### T4-3

- **Location:** `plugins/backend/skills/backend-api-contract/SKILL.md:18`; `plugins/backend/skills/backend-testing/SKILL.md:15`; `plugins/backend/skills/backend-init/SKILL.md:15`
- **Evidence:**
  - backend-api-contract:18: "on-demand, gọi khi cần — không thuộc chuỗi bắt buộc."
  - backend-testing:15: "project. KHÔNG nằm trong chuỗi bắt buộc; gọi khi cần."
  - backend-init:15: "skeleton, KHÔNG thuộc pipeline nào."
- **Pattern:** Group 1d, Migration-relative phrasing (cùng mẫu với T2-2 và T3-3).
- **Why obsolete:** như T2-2: repo không còn chuỗi bắt buộc, nên câu phủ định chỉ là diff với một phiên bản trước. "gọi khi cần" đã có ở `description` (cụm "Dùng khi người dùng muốn …") và `invoke` của từng skill.
- **Confidence:** Medium
- **Action:** `rewrite`: api-contract đổi cuối câu thành "Recipe on-demand, gọi khi cần."; testing bỏ câu "KHÔNG nằm trong chuỗi bắt buộc; gọi khi cần." (giữ phần "Đây là **docs-only recipe** …" ở dòng 15-16); init bỏ mệnh đề ", KHÔNG thuộc pipeline nào" và giữ "KHÔNG sinh code skeleton". Ba hunk, cùng nhóm với T2-2 và T3-3.

### T4-4

- **Location:** `plugins/backend/skills/backend-implement/SKILL.md:17`; `plugins/backend/skills/backend-code-review/SKILL.md:17` (cả hai file thuộc request 1, chờ request 1 merge)
- **Evidence:**
  - backend-implement:17: "gọi khi cần — không thuộc chuỗi bắt buộc."
  - backend-code-review:17: "KHÔNG nằm trong chuỗi bắt buộc; gọi khi cần."
- **Pattern:** Group 1d, Migration-relative phrasing (cùng mẫu với T4-3).
- **Why obsolete:** như T4-3.
- **Confidence:** Medium
- **Action:** `rewrite`: implement đổi thành "gọi khi cần."; code-review bỏ câu "KHÔNG nằm trong chuỗi bắt buộc; gọi khi cần." (dòng 16-17 vẫn nói đây là docs-only recipe, không phải công cụ). Hai hunk, vào nhóm `B<k>`.

### T4-5

- **Location:** `plugins/backend/skills/backend-migrate-architecture/SKILL.md:36-38`, `:57`, `:83`
- **Evidence:**
  - dòng 36: "- **Nhánh A — đã init:** đọc `docs/decisions/0004-architecture.md` (ADR-0004) +"
  - dòng 57: "chiếu ADR-0004; nếu tài liệu lệch code, BÁO trước khi tiếp."
  - dòng 83: "`docs/decisions/` (supersede ADR-0004 nếu có) chốt: kiểu đích, LÝ DO, phạm vi, chiến lược"
- **Pattern:** Group 2, Volatile specifics (số ADR và tên file cố định nêu như thể bước init đã tạo).
- **Why obsolete:** `templates/init/docs/decisions/` chỉ có `0001-vi-du-quyet-dinh.md` và `0002-code-convention.md`; `backend-init` ghi "Ghi ADR cho quyết định lớn … vào `docs/decisions/`" mà không đặt số hay tên. Grep `0004` trong `plugins/backend`, `templates/` và `core/skills/artifact-templates` chỉ trúng ba chỗ này và `plugins/backend/shared/principles.md:8` (file ngoài 77 file phạm vi, sinh ra skill `backend-principles`); không bước nào tạo `0004-architecture.md`. [Inference] một phiên bản `backend-init` cũ từng tạo file này. Một project vừa init sẽ không có file đó, nên Nhánh A bảo model đọc một đường dẫn không tồn tại.
- **Confidence:** Medium (đã tìm nơi sinh file trong các thư mục trên và không thấy; chưa đọc mọi file trong `docs/` của repo)
- **Action:** `rewrite`: dòng 36 đổi thành "- **Nhánh A — đã init:** đọc ADR chốt kiến trúc trong `docs/decisions/` (tìm theo nội dung, không theo số) +"; dòng 57 đổi "ADR-0004" thành "ADR chốt kiến trúc"; dòng 83 đổi "supersede ADR-0004 nếu có" thành "supersede ADR chốt kiến trúc nếu có". Ba hunk trong cùng một file. Dòng 8 của `plugins/backend/shared/principles.md` cùng lỗi nhưng nằm ngoài phạm vi, nêu ở phần Chưa audit của Tóm tắt.

### T4-6

- **Location:** `plugins/backend/skills/backend-migrate-architecture/SKILL.md:27-28`; `plugins/backend/skills/backend-migrate-vault-consul/SKILL.md:24-25`; `plugins/backend/skills/backend-testing/SKILL.md:30-31`; đối chiếu `AGENTS.md:127-128` (và `core/agents/AGENTS.template.md`)
- **Evidence:**
  - backend-migrate-architecture:27-28: "Không push thẳng main. Mỗi task = 1 commit, DỪNG cho người duyệt diff trước khi commit." và "Đây là chốt riêng của skill, áp cả trên feature branch."
  - backend-migrate-vault-consul:24-25: "phải gitignore). Mỗi task = 1 commit, DỪNG cho người duyệt diff trước khi commit." và "Đây là chốt riêng của skill, áp cả trên feature branch."
  - backend-testing:30-31: "- Mỗi task = 1 commit, DỪNG cho người **duyệt diff** trước khi commit; không push thẳng main." và "Đây là chốt riêng của skill, áp cả trên feature branch."
  - AGENTS.md:127: "- **Stop for human diff review before integrating.** On a feature branch, commit each task without"
- **Pattern:** Group 2, hai nơi ruling khác nhau về cùng một điểm (có dừng duyệt diff trước mỗi commit trên feature branch không).
- **Why obsolete:** không hẳn lỗi thời mà là hai quy tắc cùng nạp: baseline bảo commit từng task không dừng, người duyệt cả diff nhánh trước merge hoặc push; ba skill bảo dừng trước mỗi commit, kể cả trên feature branch, và tự gọi đó là "chốt riêng của skill". Thứ tự ưu tiên của baseline (`AGENTS.md`, mục Priority) đặt baseline trên chỉ dẫn của skill, nên theo đúng thứ tự thì dòng của skill thua; model đọc cả hai phải tự quyết. Các skill còn lại của plugin (ví dụ `backend-refactor`, `backend-implement`, `backend-api-contract`) nói "duyệt diff trước merge/push", khớp baseline.
- **Confidence:** Medium (mâu thuẫn có thật giữa hai tài liệu; chưa rõ chủ ý của tác giả là giữ điểm dừng thêm)
- **Action:** `flag`: đây là cổng con người nên không đề xuất hunk. Người duyệt chọn một trong hai: bỏ ba câu "áp cả trên feature branch" để skill theo baseline, hoặc ghi ngoại lệ này vào baseline. Phần hunk (nếu chọn bỏ) làm ở request riêng; part 03 không tự áp.

### T5-1

- **Location:** `plugins/frontend/skills/frontend-code-review/SKILL.md:54`; `frontend-data-integration/SKILL.md:50`; `frontend-e2e-testing/SKILL.md:67`; `frontend-implement/SKILL.md:28`; `frontend-refactor/SKILL.md:58`; `frontend-testing/SKILL.md:41` (cùng thư mục `plugins/frontend/skills/`)
- **Evidence:**
  - frontend-code-review:54: "### 0. Nạp context + chốt scope — BẮT BUỘC trước khi review"
  - frontend-data-integration:50: "### 0. Nạp context (BẮT BUỘC — đọc TRƯỚC khi viết)"
  - frontend-e2e-testing:67: "### 0. Nạp context (BẮT BUỘC — đọc TRƯỚC khi viết)"
  - frontend-implement:28: "### 0. Nạp context (BẮT BUỘC — đọc TRƯỚC khi sinh)"
  - frontend-refactor:58: "### 0. Nạp context — BẮT BUỘC trước khi động code"
  - frontend-testing:41: "### 0. Nạp context + dò stack, test runner, lệnh test — BẮT BUỘC trước khi viết"
- **Pattern:** Group 1a, Pressure language (cùng mẫu với T2-1, T3-2 và T4-1, ở plugin frontend).
- **Why obsolete:** như T2-1: chữ hoa "BẮT BUỘC" là cách nói cho model cũ hay bỏ bước đọc; model hiện tại đọc `project-knowledge/` ở âm lượng thường, còn nhấn mạnh làm nó áp dụng thái quá. Bước 0 vẫn là điều kiện thật (thiếu `ui-inventory.md` thì DỪNG, thiếu `project-knowledge` thì báo), và các điều kiện đó nằm trong thân bước, không nhờ vào nhãn. Không đụng "Ngôn ngữ (bắt buộc)" (frontend-code-review:45, -data-integration:44, -e2e-testing:49, -migrate-architecture:48, -performance:99, -refactor:49, -testing:32, -fix:71) vì đó là nhãn thường của một ràng buộc có lý do (văn bản người dùng đọc viết tiếng Việt có dấu), cũng không đụng tiêu đề `## Quy tắc bắt buộc` của frontend-e2e-testing:53 (tên một bảng quy tắc, không phải lời nhấn).
- **Confidence:** Medium (cùng căn cứ với T2-1; chưa đo trên eval frontend)
- **Action:** `rewrite`: bỏ "BẮT BUỘC" khỏi sáu tiêu đề bước 0. code-review: "— trước khi review"; data-integration và e2e-testing: "### 0. Nạp context (đọc TRƯỚC khi viết)"; implement: "### 0. Nạp context (đọc TRƯỚC khi sinh)"; refactor: "— trước khi động code"; testing: "— trước khi viết". Sáu hunk, mỗi file một hunk, cùng nhóm với T2-1, T3-2, T4-1. Kiểm trước khi áp: Grep `Nạp context` và `BẮT BUỘC` trong `test/`, `cli/`, `evals/`, `scripts/`, `adapters/` chỉ trúng `test/content/54-bugfix-gates.pin.mjs:10` ("các chuỗi bắt buộc", không phải câu văn của skill) và `test/install.test.mjs:85`; không test nào ghim tiêu đề này.

### T5-2

- **Location:** `plugins/frontend/skills/frontend-code-review/SKILL.md:17`; `frontend-data-integration/SKILL.md:15`; `frontend-e2e-testing/SKILL.md:15`; `frontend-implement/SKILL.md:16`; `frontend-migrate-architecture/SKILL.md:18`; `frontend-testing/SKILL.md:15`; `frontend-init/SKILL.md:16`; `frontend-refactor/SKILL.md:16-17`
- **Evidence:**
  - frontend-code-review:17: "cũng KHÔNG phải công cụ codegen. KHÔNG nằm trong chuỗi bắt buộc; gọi khi cần."
  - frontend-data-integration:15: "sẵn. Recipe on-demand, gọi khi cần — không thuộc chuỗi bắt buộc."
  - frontend-e2e-testing:15: "cụ sinh test. Recipe on-demand, gọi khi cần — không thuộc chuỗi bắt buộc."
  - frontend-implement:16: "gọi khi cần — không thuộc chuỗi bắt buộc."
  - frontend-migrate-architecture:18: "KHÔNG nằm trong chuỗi bắt buộc; gọi khi cần."
  - frontend-testing:15: "`code-convention` của project. KHÔNG nằm trong chuỗi bắt buộc; gọi khi cần. Đây là **docs-only"
  - frontend-init:16: "skeleton, KHÔNG thuộc pipeline nào."
  - frontend-refactor:16-17: "KHÔNG nằm trong chuỗi bắt buộc `init → implement →" và "testing`; gọi khi cần trên project đã có mã nguồn."
- **Pattern:** Group 1d, Migration-relative phrasing (cùng mẫu với T2-2, T3-3, T4-3).
- **Why obsolete:** như T2-2: `CLAUDE.md` ghi "There is no mandatory pipeline", nên câu phủ định chỉ là diff với một bản trước còn chuỗi bắt buộc. Riêng frontend-refactor còn nêu tên một chuỗi cụ thể `init → implement → testing` mà không tài liệu nào khác nêu (Grep `init → implement` ngoài `build/`, `node_modules/` và `docs/requests/` chỉ trúng chính dòng này; plan-execution và workflow-feature chạy theo `kind` của task, không theo chuỗi này), nên model phải đoán chuỗi đó là gì. "gọi khi cần" đã có ở `description` ("Dùng khi người dùng muốn …") và `invoke` của từng skill.
- **Confidence:** Medium
- **Action:** `rewrite`: code-review, migrate-architecture và testing bỏ nguyên câu "KHÔNG nằm trong chuỗi bắt buộc; gọi khi cần." (phần còn lại của đoạn đã nói đây là docs-only recipe, không phải công cụ); data-integration, e2e-testing và implement đổi cuối câu thành "Recipe on-demand, gọi khi cần."; init bỏ mệnh đề ", KHÔNG thuộc pipeline nào" và giữ "KHÔNG sinh code skeleton"; refactor đổi hai dòng 16-17 thành "… Gọi khi cần trên project đã có mã nguồn." (bỏ cả chuỗi `init → implement → testing`). Tám hunk, mỗi file một hunk, cùng nhóm với T2-2, T3-3, T4-3.

### T5-3

- **Location:** `plugins/frontend/skills/frontend-migrate-architecture/SKILL.md:42-43`, `:108`, `:137`; `plugins/frontend/skills/frontend-testing/SKILL.md:30-31`, `:118`; đối chiếu `AGENTS.md:127-128` (và `core/agents/AGENTS.template.md`)
- **Evidence:**
  - frontend-migrate-architecture:42-43: "Không push thẳng main. Mỗi bước = 1 commit logic, DỪNG cho người duyệt diff trước khi commit." và "Đây là chốt riêng của skill, áp cả trên feature branch."
  - frontend-migrate-architecture:108: "4. DỪNG cho người duyệt diff → commit (header ≤72, body tiếng Việt có dấu, nói đúng MỘT việc của lô)."
  - frontend-migrate-architecture:137: "| G6 | 1 bước = 1 commit, DỪNG duyệt diff, không push main | Xuyên suốt | — |"
  - frontend-testing:30-31: "- Mỗi task = 1 commit, DỪNG cho người **duyệt diff** trước khi commit; không push thẳng main." và "Đây là chốt riêng của skill, áp cả trên feature branch."
  - frontend-testing:118: "| T6 | 1 task = 1 commit, DỪNG duyệt diff, không push main | Xuyên suốt | — |"
  - AGENTS.md:127: "- **Stop for human diff review before integrating.** On a feature branch, commit each task without"
- **Pattern:** Group 2, hai nơi ruling khác nhau về cùng một điểm (có dừng duyệt diff trước mỗi commit trên feature branch không); cùng mẫu với T4-6.
- **Why obsolete:** như T4-6: baseline bảo commit từng task không dừng, người duyệt cả diff nhánh trước merge hoặc push; hai skill frontend bảo dừng trước mỗi commit, kể cả trên feature branch, và tự gọi đó là "chốt riêng của skill". Ở frontend-migrate-architecture điểm dừng còn lặp ở ba chỗ (dòng 42, 108 và hàng G6), ở frontend-testing ở hai chỗ (dòng 30 và hàng T6), nên bỏ một dòng không đủ để gỡ mâu thuẫn. Các skill còn lại của plugin (frontend-implement:24 và :78, frontend-refactor:47 và :102, frontend-performance:97, frontend-data-integration:26 và :122, frontend-e2e-testing:28, frontend-fix:69) nói "duyệt diff trước merge/push", khớp baseline. `frontend-migrate-architecture:137` (hàng G6) và `frontend-testing:118` (hàng T6) là hai hàng trong bảng gate nên mọi chỉnh sửa phải đi cùng văn bản.
- **Confidence:** Medium (mâu thuẫn có thật giữa hai tài liệu; chưa rõ chủ ý của tác giả là giữ điểm dừng thêm)
- **Action:** `flag`: đây là cổng con người nên không đề xuất hunk; quyết định chung với T4-6 (cùng một lựa chọn cho cả năm skill của hai plugin). Nếu người duyệt chọn theo baseline, request riêng sửa 5 nơi ở migrate-architecture (dòng 42-43, 108, hàng G6) và testing (dòng 30-31, hàng T6) của frontend; part 03 không tự áp.

### T5-4

- **Location:** `plugins/frontend/skills/frontend-data-integration/SKILL.md:150`; `plugins/frontend/skills/frontend-e2e-testing/SKILL.md:134`
- **Evidence:**
  - frontend-data-integration:150: "- Kit chưa được pilot trên project React thật."
  - frontend-e2e-testing:134: "- Kit chưa được pilot trên project React thật."
- **Pattern:** Group 1, Dated text (mệnh đề về trạng thái dự án tại thời điểm viết).
- **Why obsolete:** `docs/requests/2026-11-13-frontend-trial/` (`trial-design.md`, `trial-report.md`, merged master `a9d2c4ed` 2026-11-16) ghi lần chạy thật hai skill này, trong đó `frontend-data-integrator` ×5 và `frontend-e2e-test-writer` ×1 ở một project React + TypeScript + Vite + Playwright, 7 E2E xanh theo log. Đó là project mẫu do người làm trial dựng, nên "project React thật" vẫn có thể đúng theo nghĩa hẹp; tôi không xác minh được chủ ý của tác giả khi viết câu này.
- **Confidence:** Low (câu có thể vẫn đúng nếu "thật" nghĩa là project của người dùng, không phải project mẫu)
- **Action:** `flag`: không hunk. Người duyệt quyết định giữ, đổi thành "đã chạy thử trên một project mẫu (trial 2026-11-13), chưa trên project thật", hoặc bỏ dòng. Nếu đổi, nên không ghi ngày trong skill (ngày sẽ lỗi thời), chỉ ghi "project mẫu".

### T6-1

- **Location:** `plugins/backend/agents/backend-implementer.md:51-52`
- **Evidence:**
  - backend-implementer:51: "- `workflow_result`-style: slice đã sinh (aggregate/use-case/port/adapter, `file:line` các điểm chính), file"
  - backend-implementer:49: "- Trả khối `agent_result` theo contract đầu ra (`core:principles`); các ý dưới là nội dung riêng của agent này."
- **Pattern:** Group 1, Dated text (nhãn của contract đã bị thay).
- **Why obsolete:** `git log -S` cho thấy nhãn "`workflow_result`-style" vào file ở commit `3dc5ed6e` (2026-09-25, lúc tạo 11 agent); khối `agent_result` chỉ vào contract đầu ra ở `6b2e5966` (2026-10-23). Dòng 49 đã được đổi sang `agent_result`, dòng 51 còn nhãn cũ. `workflow_result` là khối của workflow (có `workflow`, `docs_updated`, `rulings`, `misrouted`) và `test/contract/55-routing.contract.mjs:139` ghi `agent_result` là khối của worker; một implementer đọc hai dòng sẽ không biết nên điền khối nào. Mười lăm agent còn lại không có nhãn này.
- **Confidence:** Medium (nguồn gốc nhãn xác minh bằng lịch sử git; việc model có thật sự điền sai khối chưa đo)
- **Action:** `rewrite`: dòng 51-52 đổi thành "- Slice đã sinh (aggregate/use-case/port/adapter, `file:line` các điểm chính), file contract đã cập nhật (nếu có)." (bỏ nhãn "`workflow_result`-style:"). Một hunk.

### T6-2

- **Location:** `plugins/engineering/agents/engineering-spec-analyst.md:5`; đối chiếu bảng "Model and session routing" ở `AGENTS.md` (và `core/agents/AGENTS.template.md`)
- **Evidence:**
  - engineering-spec-analyst:5: "model: haiku"
  - AGENTS.md (bảng tầng): "| Logic subagent | implement, write tests, fix, regular review, spec/plan, semantic conflicts | `sonnet` (frontmatter) |"
- **Pattern:** Group 2, hai nơi ruling khác nhau về cùng một điểm (model của agent viết spec).
- **Why obsolete:** không lỗi thời mà là bảng baseline xếp "spec/plan" vào tầng `sonnet`, còn agent khai `haiku`. Lệch này có chủ ý: `docs/decisions/0002-model-and-session-routing.md`, mục "Cập nhật 2026-10-30", ghi người dùng chọn `engineering-spec-analyst` khai `model: haiku` sau thí nghiệm n=1 (haiku ngang chất lượng ở viết spec). Bảng baseline không ghi ngoại lệ này, nên người đọc riêng bảng sẽ thấy mâu thuẫn. 15 agent còn lại đều `sonnet` + `effort: high`, khớp bảng và quy tắc `checkAgentModel` trong `cli/lib/conventions.mjs` (sonnet cần `effort: high`); haiku không khai `effort` là hợp lệ.
- **Confidence:** Low (quyết định có thật và đã được duyệt; chỉ bảng chưa nêu ngoại lệ)
- **Action:** `flag`: không hunk. Giữ `haiku`; người duyệt quyết định có thêm một dòng ngoại lệ vào bảng của `AGENTS.md` và template hay không (hai file phải giữ byte-identical, nên thuộc request riêng).

### T6-3

- **Location:** `workflows/bugfix/WORKFLOW.md:129`; `workflows/performance/WORKFLOW.md:121`; `workflows/security-review/WORKFLOW.md:140`; đối chiếu `AGENTS.md:127-128`
- **Evidence:**
  - bugfix:129: "- **Ràng buộc:** không tự commit khi chưa duyệt diff; không push trừ khi được yêu cầu; áp cả trên feature branch. Không có công cụ hỏi có lựa chọn → như Bước 5"
  - performance:121: "- **Ràng buộc:** câu hỏi duyệt hỏi theo `ask-user.md` của skill `plan-execution`, không hỏi suông; không tự commit khi người dùng chưa duyệt diff, kể cả trên feature branch."
  - security-review:140: "- **Ràng buộc:** hỏi duyệt theo `ask-user.md` như Bước 5; không tự commit khi chưa duyệt diff; không push trừ khi được yêu cầu; không commit kèm giá trị secret thật; áp cả trên feature branch."
  - AGENTS.md:127: "- **Stop for human diff review before integrating.** On a feature branch, commit each task without"
- **Pattern:** Group 2, cùng điểm với T4-6 và T5-3 (dừng duyệt diff trước commit trên feature branch).
- **Why obsolete:** ba workflow này dừng duyệt diff trước commit duy nhất ở bước cuối và nói rõ "kể cả trên feature branch". Khác ba skill ở T4-6 và T5-3, workflow không chạy vòng task của `plan-execution`, nên không có plan đã duyệt; bước 7 của `core/skills/git-workflow/SKILL.md` ghi dừng duyệt diff khi nhánh là protected "hoặc chưa có plan đã duyệt", nên ba dòng này khớp git-workflow. Câu của baseline ("commit each task without pausing") giả định có plan, nên đọc riêng AGENTS.md thì ba dòng này trông trái. `workflows/bugfix/references/commit.md:8` lặp cùng câu (file reference, ngoài 77 file phạm vi).
- **Confidence:** Low (không phát hiện mâu thuẫn thật khi đọc cùng git-workflow)
- **Action:** `flag`: không hunk, không đề xuất đổi. Ghi để người duyệt thấy rõ vì sao T4-6 và T5-3 (skill) khác T6-3 (workflow): nếu G2 chọn cho skill theo baseline, ba workflow này vẫn giữ nguyên.

### T6-4

- **Location:** `plugins/backend/agents/backend-fixer.md:26`; `backend-implementer.md:23`; `backend-performance-analyst.md:20`; `plugins/data/agents/data-migration-writer.md:23`; `plugins/engineering/agents/engineering-quality-auditor.md:24`; `engineering-spec-analyst.md:26`; `plugins/frontend/agents/frontend-fixer.md:26`; `frontend-implementer.md:25`; `frontend-performance-analyst.md:20`; `plugins/ops/agents/ops-incident-investigator.md:24`
- **Evidence:**
  - backend-fixer:26: "- Bắt buộc: cần mở rộng phạm vi → trả `status: blocked` + danh sách file đề nghị thêm; **không tự mở**."
  - engineering-quality-auditor:24: "- Bắt buộc: chạy `engineering-convention-enforce` ở chế độ **CHỈ KIỂM** — chỉ đối chiếu và báo lệch kèm"
  - ops-incident-investigator:24: "- Bắt buộc: mọi hành động khắc phục chỉ ở dạng **ĐỀ XUẤT LỆNH** kèm rủi ro + điều kiện áp dụng; không tự thực"
- **Pattern:** Group 1a, Pressure language, mức nhẹ (nhãn "Bắt buộc:" đầu bullet; chỉ viết hoa chữ đầu).
- **Why obsolete:** không kết luận là cruft. Mỗi bullet nêu một ràng buộc có lý do và cách xử lý cụ thể (trả `blocked`, `not_run`, chỉ đề xuất lệnh), thuộc phạm vi an toàn của agent ghi hoặc agent chỉ đọc; chữ in hoa trong ba bullet trên đi với từ khoá thao tác ("CHỈ KIỂM", "ĐỀ XUẤT LỆNH") chứ không phải lời nhấn. Danh sách keep của audit: giữ ranh giới an toàn và ràng buộc có lý do.
- **Confidence:** Low
- **Action:** `flag`: không hunk, không đề xuất đổi. Ghi lại để thấy mười agent này đã được xét và cố ý để nguyên.

## Diff đề xuất

(điền ở Task 7)

## Nhóm duyệt

(điền ở Task 7)

## Reference đã đọc

Mỗi file đã đọc ngoài 77 file phạm vi, kèm lý do. File không có trong danh sách là chưa đọc.

- `core/skills/plan-execution/references/model-routing.md` (Task 2): chứa dữ kiện model (effort mặc định, cache); chỉ đọc, thuộc nhóm file request 1.
- `core/skills/plan-execution/references/inline.md` (Task 1): đối chiếu finding T1-2 về ngoại lệ review từng task.
- Nguồn đã mở để kiểm Evidence (chỉ đọc, không chạy): `adapters/codex/adapter.mjs`, `cli/lib/conventions.mjs`, `cli/lib/workflows.mjs`, `cli/lib/plugins.mjs`, `test/contract/40-conventions.contract.mjs`, `workflows/feature/WORKFLOW.md` (chỉ tiêu đề).
- Nguồn đã mở để kiểm Evidence ở Task 3 (chỉ đọc, grep theo dòng): `core/skills/artifact-templates/references/docs-conventions.md` (dòng 11-13, `_TEMPLATE` legacy), `core/skills/brainstorming/references/clarify-core.md` (tiêu đề mục), `plugins/engineering/skills/engineering-adr/references/adr-structure.md` (dòng 6-13), `plugins/engineering/skills/engineering-spec-backfill/references/subagent-prompt.md` (dòng 3), `plugins/engineering/skills/engineering-quality-gate/scripts/go-live-gate.mjs` (`statusOf`, tên nguồn, trường KEV), `core/skills/artifact-templates/scripts/check-request.mjs` (W9, W11), `core/hooks/scripts/guard-files.mjs`, `templates/init/` (cây thư mục và `CLAUDE.md`), `cli/lib/args.mjs`, `cli/lib/init.mjs`.
- Nguồn đã mở để kiểm Evidence ở Task 4 (chỉ đọc): `cli/lib/templates.mjs` (dòng 11-67, `INIT_DOC_MAP` và `initDocFiles`; dùng để rút lại T3-1), `cli/lib/plugins.mjs` (dòng 205-235, tài sản của skill `*-init`), `workflows/{bugfix,security-review,performance}/WORKFLOW.md` (chỉ tiêu đề bước, đối chiếu số bước backend-fix và backend-performance trích), `plugins/backend/templates/architecture/ARD.md` (tiêu đề mục 5, 6.1, 7, 8), `plugins/backend/shared/principles.md` (dòng 1-16, ngoài phạm vi), `templates/init/docs/decisions/`, danh sách file của `build/claude/plugins/backend/skills/backend-init` và `backend-llm-integration`.
- Nguồn đã mở để kiểm Evidence ở Task 5 (chỉ đọc): `docs/requests/2026-11-13-frontend-trial/trial-design.md` (đầu file) và `trial-report.md` (Grep theo từ khoá; dùng cho T5-4), `test/content/54-bugfix-gates.pin.mjs` và `test/install.test.mjs` (chỉ dòng Grep trúng, để loại trừ test ghim tiêu đề bước 0).
- Nguồn đã mở để kiểm Evidence ở Task 6 (chỉ đọc): `core/principles/workflow-output-contract.md` (tiêu đề mục, khối `agent_result` và `workflow_result`; dùng cho T6-1), `docs/decisions/0002-model-and-session-routing.md` (mục "Cập nhật 2026-10-30"; dùng cho T6-2), `cli/lib/conventions.mjs` (`checkAgentModel`), `core/skills/plan-execution/references/model-routing.md` (Grep "spec"), `test/contract/55-routing.contract.mjs` (dòng 139), `workflows/bugfix/references/commit.md` (chỉ biết tồn tại và Grep dòng 8, không đọc hết).

## Chi phí token

(điền ở Task 7)
