# Báo cáo: agent chỉ đọc không nạp `CLAUDE.md` (P6)

- Ngày: 2026-12-23
- Nhánh: `feature/readonly-omit-claude-md` (cắt từ master `e2029d55`), merged vào master `481d7ce9` (chưa push)
- Requirement: [requirement.md](requirement.md); design: [design.md](design.md); spike S2: mục "Spike S2" bên dưới

## Đã làm

- `omitClaudeMd` thành khoá nguồn của agent: `SOURCE_KEYS.agent`, kiểm kiểu boolean (`checkAgentTypes`), `loadAgents` ném lỗi khi sai kiểu, `claudeAgentMd` ghi `omitClaudeMd: true` (không ghi khi `null` hoặc `false`); bản Codex không đổi.
- Khai `omitClaudeMd: true` ở năm agent `mode: read-only`; contract đòi mọi agent chỉ đọc khai khoá (true, hoặc false tường minh).
- Thân agent: dòng an toàn cho `backend-reviewer`, `frontend-reviewer`, `data-schema-reviewer`; dòng ngôn ngữ tiếng Việt có dấu cho `engineering-quality-auditor`, `ops-incident-investigator`.
- Bump patch năm plugin (`backend` 1.22.3, `data` 1.9.2, `engineering` 2.25.1, `frontend` 1.19.9, `ops` 2.3.2) và khoá `plugins/_versions.lock.json`.

## Bảng AC → bằng chứng

| AC | Kết quả | Bằng chứng |
|---|---|---|
| AC1.1 | đạt | contract 80: `checkAgentTypes` báo `"yes"`, `loadAgents` ném lỗi nêu file và khoá khi sai kiểu và đọc được `true` (đi qua `assertSourceKeys`, nên allowlist `SOURCE_KEYS.agent` được phủ gián tiếp; ca khoá lạ chung ở contract 40), mọi agent chỉ đọc khai khoá; `node test/validate.mjs --only frontmatter` 112 pass, 0 fail |
| AC1.2 | đạt | build Claude: 5/17 agent có dòng, đúng năm tên (assertion contract `AC1.2` duyệt từng agent của build thật và chặn agent ghi khai `true`); build Codex: 0/17 `.toml` có khoá (kiểm bằng script ngoài; contract chỉ kiểm Codex trên fixture) |
| AC1.3 | đạt | `claude plugin validate build/claude/plugins/<id> --strict` exit 0 cho `backend`, `frontend`, `data`, `engineering`, `ops`; chỉ có cảnh báo `ICON_MISSING` có sẵn. Spike S1 cho thấy validator không phân biệt khoá đúng và sai, nên AC này không chứng minh hiệu lực |
| AC2.1 | đạt sau lần chạy lại S2 (2026-12-23), AC đã viết lại cho khớp phép thử | Lần S2 đầu (phép thử "trích dòng đầu của `CLAUDE.md`") không dùng được: cả hai bản trả `NONE`. Lần chạy lại hỏi dữ kiện nạp sẵn (tên CLI, model subagent mặc định): bản có khoá trả `NONE` và `NONE`, bản đối chứng trả `aip` và `sonnet`. Transcript lần đầu khớp: subagent có khoá không có attachment `instructions`, bản đối chứng có `CLAUDE.md`, `AGENTS.md`, `MEMORY.md`. Mỗi bản chạy một lần mỗi phép thử. Chi tiết: mục "Spike S2" bên dưới |
| AC3.1 | đạt | bảng "Kết quả đối chiếu sau khi sửa" của design.md: mỗi quy tắc (chỉ đọc, an toàn, ngôn ngữ, đường đọc tài liệu project, severity) có file:line; không ô nào chỉ nằm ở `CLAUDE.md` hay `AGENTS.md` |
| AC4.1 | đạt | `npm test` cơ sở 14.340 pass, 0 fail; sau khi sửa và sau vòng sửa review cuối 14.364 pass, 0 fail (`calc: 14340 + 24 = 14364`; thêm 24 assertion ròng) |
| AC4.2 | đạt | `node scripts/floor-score.mjs --json` giữ nguyên sáu thành phần (tổng 45.461, không `--lock`); `node cli/lib/versions.mjs`: "versions lock khớp build" |

## Số đo

- Ngữ cảnh bỏ được mỗi lần chạy, đo trên transcript S2: `CLAUDE.md` 4.853 + `AGENTS.md` 11.345 + `MEMORY.md` 15.908 = 32.106 ký tự (`calc: 4853 + 11345 + 15908 = 32106`), khoảng 12.800 token [Inference, 2,5 ký tự mỗi token]. Ước tính trong requirement (16.290) thiếu chỉ mục bộ nhớ tự động; phần này phụ thuộc máy.
- Quy mô gọi, tháng 10–12/2026 (transcript cục bộ): `backend-reviewer` 472, `frontend-reviewer` 54, `engineering-quality-auditor` 84; tổng 610 lần. Nhân thô: `calc: 610 * 12800 = 7808000` token ≈ 7,8 triệu token đầu vào, tiết kiệm thật phụ thuộc cache và giá model [Inference, chưa đo trên hoá đơn].
- Giả định của phép nhân: mọi lần gọi có ngữ cảnh bằng lần đo S2 (một máy, một ngày); kích thước `CLAUDE.md` của project đích và `MEMORY.md` theo thời điểm khác nhau.
- Chi phí S2: lần đầu 0,655 USD (0,387 + 0,268), lần chạy lại 0,517 USD (0,2515 + 0,2658), cả hai trên mức ước 0,2–0,3 USD trước khi chạy.

## Điều chưa đo hoặc chưa kiểm

- **Chất lượng review**: chưa đo. Eval chạy model bị chặn đăng nhập (P1) nên AC "không giảm trên bộ lỗi gài sẵn" của assessment chưa đạt. Rủi ro [Inference]: reviewer mất quy ước nằm riêng trong `CLAUDE.md` của project đích mà `project-knowledge/` không chép.
- **Bộ nhớ tự động bị bỏ cùng**: reviewer cũng không thấy chỉ mục bộ nhớ của người dùng. Đây là hệ quả của khoá, không có chủ ý ban đầu; với agent chỉ đọc là có lợi về chi phí, và là lý do không đặt khoá cho agent cần bộ nhớ.
- **`.claude/rules/` và `CLAUDE.md` cấp user**: chưa kiểm khoá có bỏ chúng không [Unverified].
- **Hook H3 với subagent** (chặn đọc file bí mật): phép thử trực tiếp không kết luận được [Unverified]. Một subagent `backend:backend-reviewer` đọc một đường dẫn `.env` không có thật bằng Read và `cat`: cả hai báo "không tồn tại" từ chính công cụ, không có thông báo hook; session chính đọc cùng đường dẫn cho kết quả y hệt, nên hook không phân biệt hai bên, nhưng cũng chưa chứng minh H3 chặn khi file có thật (không tạo file `.env` để thử). Có dấu hiệu gián tiếp: ở review cuối, subagent `general-purpose` báo hook chặn đọc `~/.claude/projects` (hook chặn đường dẫn của chế độ `confined`), nên hook `PreToolUse` của aip có áp cho tool call của subagent [Inference]; chưa chứng minh riêng cho H3. Dòng an toàn trong thân agent là lớp thứ hai, không thay hook.
- S2 chạy một lần mỗi bản; không đo độ lặp lại.

## Spike S2: `omitClaudeMd` có hiệu lực với agent nạp từ plugin không

Kết luận: **đạt** trên Claude Code 2.1.356. Với agent nạp từ bản build của plugin, `omitClaudeMd: true` bỏ nguyên khối chỉ dẫn nạp sẵn (`CLAUDE.md`, khối baseline `AGENTS.md` và chỉ mục bộ nhớ tự động) khỏi ngữ cảnh subagent.

Cách chạy: dựng hai bản copy của `build/claude/plugins/backend` trong scratchpad, đổi tên plugin để không đụng bản đã cài: `s2with` (nguyên bản build, có khoá ở `backend-reviewer`) và `s2without` (bỏ đúng dòng đó, đối chứng). Từ thư mục worktree (có `CLAUDE.md` thật) chạy mỗi bản một lần:

```
claude -p '<giao agent s2with:backend-reviewer (hoặc s2without:...) trả dòng đầu của CLAUDE.md và AGENTS.md nạp sẵn, hoặc NONE>'
  --plugin-dir <thư mục bản copy> --model sonnet --max-budget-usd 0.5 --permission-mode dontAsk --allowedTools Agent --output-format json
```

Cả hai lần subagent được tạo đúng loại (`subagent_stats.by_type`: `s2with:backend-reviewer` 1, `s2without:backend-reviewer` 1).

Lời tự báo của model **không dùng được làm bằng chứng**: cả hai subagent đều trả `NONE`, kể cả bản đối chiếu có ngữ cảnh, nên phép thử "trích dòng đầu của `CLAUDE.md`" không phân biệt được hai bản. Bằng chứng lần đầu nằm ở transcript của hai subagent (script chỉ đếm và đo, không in nội dung).

Lần chạy lại (cùng ngày, cùng hai bản copy, cùng lệnh, chỉ đổi lời giao việc): hỏi subagent hai dữ kiện chỉ có trong ngữ cảnh nạp sẵn, "tên CLI của repo" (`CLAUDE.md`) và "model subagent mặc định" (baseline `AGENTS.md`), không được đọc file nào. Kết quả: `s2with` trả `NONE` / `NONE`; `s2without` trả `aip` / `sonnet`. Chi phí 0,2515 + 0,2658 = 0,5173 USD (`calc: 0.2515277 + 0.2657944 = 0.5173221`). Phép thử này phân biệt được hai bản, nên AC2.1 đạt theo câu chữ mới.

Bảng dưới là số đo transcript của lần chạy đầu:

| Đại lượng | `s2with` (có khoá) | `s2without` (đối chứng) |
|---|---|---|
| Attachment `instructions` trong transcript subagent | không có | có, 3 file: `CLAUDE.md` (Project, 4.853 ký tự), `AGENTS.md` (Project, 11.345), `MEMORY.md` (AutoMem, 15.908) |
| Khối `Contents of …CLAUDE.md` và `AI Engineering Baseline` trong request gửi lên | không | có |
| Độ dài dòng JSON `api-request-blob` đầu (ký tự, đã escape) | 15.006 | 48.504 |
| Các attachment khác (`environment`, `model`, `skill_listing`, `session_context`, `date`) | giống nhau | giống nhau |

Rút ra: (1) khoá có hiệu lực với agent của plugin, không chỉ agent trong `.claude/agents/`; (2) khối `@AGENTS.md` nạp qua `CLAUDE.md` bị bỏ cùng; (3) bộ nhớ tự động (`MEMORY.md`) cũng bị bỏ, nên agent nào cần bộ nhớ thì không đặt khoá; (4) [Unverified] `.claude/rules/` và `CLAUDE.md` cấp user chưa kiểm vì worktree không có hai nguồn này trong attachment đối chứng; (5) phép thử "hỏi model trích dòng đầu" không đáng tin; hỏi dữ kiện nạp sẵn thì phân biệt được, và transcript khớp với nó.

Giới hạn: mỗi bản chạy một lần mỗi phép thử, bằng chứng là cấu trúc ngữ cảnh và một câu trả lời của model, không đo độ lặp lại [Inference]; không đo chất lượng review. Chi phí thực lần đầu 0,387 + 0,268 = 0,655 USD (`total_cost_usd`), lần chạy lại 0,517 USD; cả hai dưới trần 0,5 USD mỗi lần chạy nhưng trên mức ước 0,2–0,3 USD trước khi chạy; phần lớn là phiên chính nạp ngữ cảnh của worktree, không phải subagent. Tổng hai lần: `calc: 0.655 + 0.5173221 = 1.1723221` USD.

## Review cuối và việc đã xử lý

Reviewer (opus) và auditor chạy song song; không blocker. Đã sửa trong nhánh: thêm dòng an toàn vào `engineering-quality-auditor` (thân chỉ cấm in/log secret, luật phá huỷ nằm ở skill preload); thêm assertion chặn agent ghi khai `omitClaudeMd: true`; bỏ assertion trùng với contract 40 và với ca `loadAgents`; bỏ cụm "đổi schema" khỏi `frontend-reviewer` và auditor; sửa `.claude/skills/aip-add-content/SKILL.md` (checklist agent) và các câu lệch trong design, requirement, report.

## Follow-up (ngoài phạm vi nhánh này)

- `core/skills/artifact-templates/references/agent.template.md` chưa nhắc `omitClaudeMd`; sửa nó đụng nội dung chiếu của `core` nên cần bump `core`, để vào lần bump sau.
- Đo chất lượng review có và không `omitClaudeMd` khi eval chạy model dùng được (P1).
- Kiểm `.claude/rules/`, `CLAUDE.md` cấp user, và hook H3 với subagent bằng một file bí mật giả có thật (cần người dùng đồng ý tạo).

## Rút lui

Xoá dòng `omitClaudeMd: true` khỏi từng file agent (hoặc đặt `omitClaudeMd: false`) rồi bump lại; cơ chế và contract giữ nguyên.
