# Đánh giá: viết và tối ưu file chỉ dẫn cho Claude Opus 5.6 và Sonnet 5.6

Ngày 2026-12-22. Chỉ đánh giá và đề xuất, chưa sửa `AGENTS.md`, template, skill hay agent nào. Nhận định về hành vi
của model trên aip mang nhãn [Inference] hoặc [Unverified]; nhận định của nguồn chính thức có số nguồn (S1…S12).

## Kết luận

- Hai model có thật và là bản hiện hành của họ Opus và Sonnet: `claude-opus-5-6` và `claude-sonnet-5-6`, ra mắt 2026-12-21
  theo release notes (S1, S2). Phiên chạy báo cáo này là Sonnet 5.5, nên chưa quan sát được aip chạy trên 5.6.
- Tài liệu chính thức nói thẳng hai điều ảnh hưởng cách làm: các đoạn prompt mẫu của trang Opus 5.6 dành cho ứng dụng
  gọi API, không cần thêm vào Claude Code (S5); và chỉ thêm một dòng khi thấy đúng hành vi đó xảy ra (S5, S6). Vì vậy
  không đề xuất chép sẵn các đoạn mẫu của Anthropic vào `AGENTS.md`.
- aip đã làm đúng phần lớn khuyến nghị về file chỉ dẫn: baseline 152 dòng, không dùng IN HOA tiếng Anh, luật cứng đi cùng
  hook, `CLAUDE.md` import `@AGENTS.md`, template ngắn có chỗ cho lệnh và điều dễ sai.
- Chỗ lệch hoặc chưa đo, theo thứ tự ảnh hưởng: (1) quy tắc "gọi skill nếu có khả năng, dù nhỏ" ở bootstrap, đúng
  mẫu mà tài liệu gọi là dễ gây gọi thừa, trong khi Sonnet 5.6 được ghi là kéo thêm tool vào ngữ cảnh; (2) validator ép
  `effort: high` cho mọi agent sonnet, trong khi mặc định của 5.6 là `medium` và tài liệu bảo thử nhiều mức; (3) `CLAUDE.md`
  của repo mô tả cấu trúc mà `/doctor` sẽ cắt (một đoạn 1.725 ký tự); (4) bảng điều phối model 2.000 ký tự nằm trong
  baseline nạp mọi phiên; (5) chống dòng `Co-Authored-By` bằng chữ trong bootstrap thay vì setting `attribution`.
- Ước lượng gộp nếu làm P3, P4, P5: floor tĩnh giảm khoảng 3.300 ký tự trên 46.350 (7%) [Inference: cộng từ số đo từng
  mục, chưa thử].

## Xác nhận hai model

| | Claude Opus 5.6 | Claude Sonnet 5.6 |
|---|---|---|
| Claude API ID | `claude-opus-5-6` | `claude-sonnet-5-6` |
| Ngày ra mắt | 2026-12-21 (S2) | 2026-12-21 (S2) |
| Context / output tối đa | 1M / 128K token | 1M / 128K token |
| Giá (input / output mỗi MTok) | $4 / $20 | $2 / $10 |
| Thinking | adaptive, luôn bật | adaptive, luôn bật |
| Effort mặc định | `medium` | `medium` (Sonnet 5.5 là `high`) |
| Dữ liệu huấn luyện đến | 2026-10 | 2026-10 |
| Không gỡ sớm hơn | 2027-12-21 | 2027-12-21 |

Nguồn của bảng: S1 (mọi dòng trừ ngày ra mắt), S2 (ngày ra mắt), S3 và S4 (thinking, effort). Opus 5.6 đòi lưu dữ liệu 30
ngày trừ tổ chức đủ điều kiện ZDR (S3); không liên quan trực tiếp tới file chỉ dẫn nhưng ảnh hưởng người dùng aip đang dùng ZDR.

## Bảng nguồn

S1–S12 đọc ngày 2026-12-22 qua WebFetch (trang được chuyển sang markdown rồi một model nhỏ trả lời theo câu hỏi, nên
S2, S11, S12 là bản tóm lược và bị cắt, xem cột phạm vi). S13 đọc từ file cục bộ cùng ngày.

| ID | URL | Phạm vi đã đọc | Dùng cho |
|---|---|---|---|
| S1 | https://platform.claude.com/docs/en/models/overview | cả trang | tên, ID, giá, effort mặc định, ngày gỡ |
| S2 | https://platform.claude.com/docs/en/release-notes/overview | ký tự 0–100.000 trên 182.784 | ngày ra mắt 2026-12-21 |
| S3 | https://platform.claude.com/docs/en/models/opus-5-6/whats-new-opus-5-6 | cả trang | khác biệt hành vi so với Opus 5.5 |
| S4 | https://platform.claude.com/docs/en/models/sonnet-5-6/whats-new-sonnet-5-6 | cả trang | khác biệt hành vi so với Sonnet 5.5 |
| S5 | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6 | cả trang | mẫu prompt và lưu ý riêng Opus 5.6 |
| S6 | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-6 | cả trang | mẫu prompt và lưu ý riêng Sonnet 5.6 |
| S7 | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5 | cả trang | nền mà S5 bảo giữ; reasoning extraction, thinking-off |
| S8 | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices | các mục model-specific, general principles, format, tool use, thinking, subagent, migration | kỹ thuật chung: lý do, ví dụ, over-trigger |
| S9 | https://code.claude.com/docs/en/memory | cả trang | `CLAUDE.md`, `AGENTS.md`, rules, auto memory, khắc phục |
| S10 | https://code.claude.com/docs/en/best-practices | các mục "Keep CLAUDE.md short", "Put team procedures in skills", "What you can stop doing", phần hook | luật nên là hook, IN HOA, subagent |
| S11 | https://code.claude.com/docs/en/skills | 100.000 trên 109.715 ký tự | frontmatter, ngân sách description, `disable-model-invocation` |
| S12 | https://code.claude.com/docs/en/sub-agents | 100.000 trên 113.893 ký tự | frontmatter subagent, nạp lúc khởi động |
| S13 | skill `claude-api` đi kèm Claude Code (bản 2.1.354, cài cục bộ), `shared/prompt-audit.md` và `shared/model-migration.md` | các mục Opus 5.6, Sonnet 5.6, nhóm mẫu Group 1–2 | nguồn phụ để chọn mẫu cần soát; không phải trang docs |

Chưa đọc: hai trang migration guide riêng của 5.6, announcement và system card, trang `settings-reference` (schema
`attribution`, `includeGitInstructions`), `hooks-guide`, phần cuối của S2/S11/S12, blog anthropic.com. Không dùng agent
`claude-code-guide`.

## Thay đổi liên quan tới file chỉ dẫn

| # | Điểm thay đổi | Nguồn | Ảnh hưởng lên `AGENTS.md`/`CLAUDE.md`/skill |
|---|---|---|---|
| N1 | Cả hai chạy thinking luôn bật, effort mặc định `medium`; mức effort không tương đương giữa các model, nên thử nhiều mức trên task thật | S1, S3, S4, S5, S6 | Câu "nghĩ kỹ hơn", "thorough" là chữ thường trong prompt, không phải núm chỉnh; effort mới là núm (S10 mục "What you can stop doing") |
| N2 | Opus 5.6 viết ngắn hơn 5.5, hiếm khi quá cụt; làm theo đúng chữ luật kiểu "bỏ ngữ pháp cho gọn", văn bản khó đọc hơn nhiều | S5, S3 | Không để luật văn phong tuyệt đối trong file chỉ dẫn; giới hạn theo loại văn bản |
| N3 | Opus 5.6 với tool tìm/đọc tài liệu có thể đọc nhiều hơn cần; Sonnet 5.6 kéo thêm tool vào ngữ cảnh, tốn hơn khoảng 10% ở mức mặc định trong Claude Code, làm kỹ hơn 5.5 | S5, S6 | Câu ép dùng tool/skill "nếu có khả năng" dễ gọi thừa; mức thấp `low` thường rẻ hơn mà vẫn tốt hơn Sonnet 5.5 (S6) |
| N4 | Sonnet 5.6 theo luật định dạng rất sát; luật hạn chế Markdown gần như chặn danh sách; "không dùng tag, footnote, markup" có thể làm mất citation | S6, S8 | Soát mọi luật cấm định dạng; aip không có luật dạng này ở baseline |
| N5 | Sonnet 5.6 đôi khi bỏ luật định dạng/persona khi người dùng yêu cầu; nên đặt luật cố định ở system prompt | S6 | `CLAUDE.md` đến model dưới dạng user message, không phải system prompt (S9) [Inference: luật trong file dễ bị người dùng huỷ hơn; luật cứng nên là hook] |
| N6 | Opus 5.6 có thể quá thận trọng: dừng vì tác dụng phụ nhỏ, coi cảnh báo của agent khác như luật. Mẫu sửa kèm ghi chú: kém tuân thủ một số chỉ dẫn system prompt/tool, luật bắt buộc vẫn phải chặn ở tầng ứng dụng | S5 | aip có nhiều cổng "hỏi trước" (AGENTS.md:82-94); cần quan sát có dừng thừa không trước khi thêm mẫu |
| N7 | Cả hai có thể gọi tool trước khi nêu kế hoạch; mẫu thêm dòng "nói kế hoạch trước" tốn thêm 8–10% output token; ở chat Sonnet 5.6 có thể nêu kế hoạch cho cả câu hỏi đơn giản | S5, S6 | Không thêm mặc định (S5: chỉ thêm khi thấy hành vi) |
| N8 | Sonnet 5.6 có lúc hỏi quá nhiều, có lúc tự sửa/gửi thứ không ai yêu cầu; hai đoạn mẫu cân nhau, có tác dụng phụ | S6 | aip đã có rule 2 "Surgical changes" (AGENTS.md:21-22) |
| N9 | Yêu cầu model ghi suy luận vào câu trả lời có thể bị từ chối với category `reasoning_extraction`; xin giải thích ngắn hoặc tóm tắt hành động thì được | S5, S6, S7 | Soát skill có đòi "ghi suy luận"; đọc từ thinking blocks nếu cần |
| N10 | Classifier an toàn trả `stop_reason: "refusal"`; 5.6 từ chối nhiều hơn 5.5 ở sinh học, mật mã, một phần phát triển LLM; việc bảo mật hợp lệ xin qua Cyber Verification Program | S3, S4, S5 | Skill/workflow quét bảo mật của aip chưa có ghi chú vận hành (R27) |
| N11 | Ước lượng thời gian của model thường giả định chính model làm việc; API thêm ghi chú tốc độ vào system prompt, không tắt được | S3, S4, S5 | Task cho người làm cần nói rõ ai làm khi xin ước lượng (R26) |
| N12 | Hướng dẫn file chỉ dẫn của Claude Code: dưới 200 dòng mỗi file, câu cụ thể kiểm được, không mâu thuẫn, chỉ ghi điều model không tự suy ra, không mô tả kiến trúc có sẵn trong code, luật không có ngoại lệ chuyển sang hook, quy trình nhiều bước chuyển sang skill, luật theo vùng code chuyển sang `.claude/rules/` có `paths:`; IN HOA/IMPORTANT làm model áp dụng quá tay | S9, S10 | Cơ sở cho R1–R7, R10 |
| N13 | Công cụ tự kiểm: `/doctor prompt-audit` (Claude Code từ v2.1.283), `/doctor` (đề xuất cắt), `/skill-doctor` (từ v2.1.252) | S9, S10, S11 | Nên chạy làm đường cơ sở trước khi sửa (P0) |

## Đối chiếu khuyến nghị × aip

Trạng thái: **đúng** = aip đã làm; **lệch** = trái khuyến nghị hoặc có dấu hiệu lệch; **chưa có** = aip không có phần tương ứng.
Các số đo floor lấy từ `node scripts/floor-score.mjs --json` ngày 2026-12-22 (baseline 11.436, claudeMd 5.739,
claudeTemplates 3.173, skillListing 20.252, agentListing 4.578, bootstrap 1.168, tổng 46.346 ký tự).

| # | Khuyến nghị (nguồn) | Trạng thái | Bằng chứng trong aip |
|---|---|---|---|
| R1 | Dưới 200 dòng mỗi file (S9) | đúng | `AGENTS.md` 152 dòng, `CLAUDE.md` 54, template 34 và 31. Import không giảm chi phí (S9), nên một phiên nạp 152+54 dòng ở repo này, 152+34 ở project đích. [Inference] ngưỡng 200 tính riêng từng file; S9 không nói rõ cách đếm gộp |
| R2 | Câu cụ thể, kiểm được (S9) | đúng, vài chỗ mơ hồ | Lệnh và con số rõ ở `AGENTS.md:60-78`. Mơ hồ: `AGENTS.md:38-39` "checkpoint after plan/edit/verify/publish" không nói checkpoint là gì |
| R3 | Không mô tả kiến trúc/cấu trúc có sẵn trong code; `/doctor` cắt phần này (S9, S10) | lệch | `CLAUDE.md:44` dài 1.725 ký tự (30% file) liệt kê plugin, số skill, đường dẫn. Template `Bản đồ code` dòng 15 xin "thư mục → vai trò" (`templates/init/CLAUDE.md:15`); dòng 16 (điều phải đọc nhiều file mới thấy) thì đúng hướng |
| R4 | Không mâu thuẫn giữa các file (S9) | đúng ở phần đã đọc | Thứ tự ưu tiên khớp ở `AGENTS.md:11-12`, `using-aip/SKILL.md:30`, `session-start.mjs:28` |
| R5 | Câu thường, không IN HOA/IMPORTANT (S10, S8) | đúng ở baseline, lệch ở skill | Không có `MUST/NEVER/ALWAYS/CRITICAL/IMPORTANT/DO NOT` trong `AGENTS.md`, `CLAUDE.md`, template, `using-aip`, `session-start.mjs`. Nhưng "KHÔNG" in hoa xuất hiện 331 lần trong 47 file skill/agent, ví dụ `backend-migrate-vault-consul/SKILL.md:28,77,78,84,101,114,122` (26 lần), `git-workflow/SKILL.md:29`, `git-release/SKILL.md:36`. Phần lớn nằm ở mục "Ranh giới an toàn" kèm lý do |
| R6 | Nêu lý do để model khái quát (S8) | đúng, một chỗ thiếu | Mục Safety kèm hook và lý do; `AGENTS.md:33` (rule 8, cấm `&&`) không nêu lý do |
| R7 | Luật không có ngoại lệ thành hook, không thêm IN HOA (S9, S10) | đúng | `AGENTS.md:82-94` gắn H1/H3/`guard-bash`; `guard-bash.mjs:378` chặn dòng `Co-Authored-By` |
| R8 | Hạ giọng câu ép dùng tool/skill ("nếu nghi ngờ thì dùng", "CRITICAL: MUST") vì model mới nhạy với system prompt (S8, S13) | lệch (có chủ ý) | `session-start.mjs:26-27` "Nếu có khả năng, dù nhỏ…gọi skill đó trước khi trả lời, hỏi lại hay đọc code"; `using-aip/SKILL.md:21-22,37-38` ("Câu hỏi cũng là một việc"). Thiết kế kế thừa superpowers (xem `2026-12-22-superpowers-compare`), nên cần đo chứ chưa kết luận sai |
| R9 | Luật project xung đột chỉ dẫn git có sẵn của Claude Code thì dùng `includeGitInstructions` hoặc `attribution` (S9) | lệch | aip chặn bằng chữ ở `session-start.mjs:29`, bằng hook `guard-bash.mjs:378,1962` và skill (`git-workflow/SKILL.md:29`). `cli/` không ghi setting nào trong số hai (grep `attribution\|includeGitInstructions` chỉ ra tác giả plugin, không liên quan). [Unverified] schema chi tiết của hai setting, chưa đọc `settings-reference` |
| R10 | Quy trình nhiều bước và nội dung chỉ dùng cho một phần công việc chuyển ra skill hoặc rule theo vùng (S9, S10) | một phần | Baseline mang `Model and session routing` 2.000 ký tự (`AGENTS.md:123-136`), `Workflow defaults` + docs 1.357 (`:101-116`), `Agents in CI and Parallel agents` 454 (`:118-121`), tuy đã có reference (`plan-execution/references/model-routing.md`, `using-aip/references/agents-in-ci.md`). Baseline còn phục vụ Codex/Cursor không có skill [Inference] |
| R11 | Description skill gọn, đặt ý chính trước, tối đa 1.536 ký tự gộp `when_to_use`; skill có tác dụng phụ đặt `disable-model-invocation` (S11) | đúng, một phần | Trần aip 1.024 mỗi description (`test/contract/72-description-budget.contract.mjs:4`) thấp hơn 1.536; chỉ ba skill `*-init` dùng `disable-model-invocation: true` (`backend-init:8`, `data-init:8`, `frontend-init:8`). `git-release` (tag, merge, bump) vẫn tự gọi được, nhưng bảng định tuyến gọi nó (`workflows/orchestrator/WORKFLOW.md:58`), nên không đề xuất tắt |
| R12 | `SKILL.md` dưới 500 dòng (S11) | đúng | Skill dài nhất trong ngoại lệ khoá là 237 dòng (`backend-migrate-vault-consul`); aip còn có trần 12.000 ký tự (`test/skill-size.lock.json`) |
| R13 | Description subagent ngắn, có cụm kích hoạt; cảnh báo khi tổng vượt 15.000 token (S12) | đúng | `agentListing` 4.578 ký tự; description có "Dùng khi…" (`plugins/engineering/agents/*.md:3`) |
| R14 | Thử nhiều mức effort, bắt đầu từ `medium`; `low` cho subagent/việc đơn giản (S5, S6, S13) | lệch | `cli/lib/conventions.mjs:237` bắt buộc `effort: high` cho model sonnet; mọi agent đã đọc đặt `high` (vd `plugins/backend/agents/backend-fixer.md:5-6`); `AGENTS.md:128` nói effort `high` khi nâng lên opus |
| R15 | Subagent không cần chỉ dẫn project thì `omitClaudeMd: true` (S12) | chưa có | Whitelist khoá agent (`cli/lib/conventions.mjs:166`) không có `omitClaudeMd`; không agent nào đặt. Subagent không phải Explore/Plan nạp đủ chuỗi `CLAUDE.md` (S12) |
| R16 | Không đặt luật văn phong tuyệt đối (S5, S13) | đúng | Văn phong giới hạn cho văn bản người đọc, loại trừ code/config/log (`session-start.mjs:31-32`); rule 9 giới hạn ở câu cuối của task (`AGENTS.md:34`) |
| R17 | Đừng đòi ghi suy luận vào câu trả lời (S5–S7) | đúng ở phần đã grep | Không có "show your reasoning", "chain of thought" trong baseline, template, skill, agent, workflow; "step-by-step" chỉ ở tiêu đề `backend-migrate-architecture/SKILL.md:137` (nghĩa quy trình). `Ruling:` ghi quyết định, không phải suy luận nội bộ [Inference] |
| R18 | Không dùng "think harder", "be thorough" làm núm chỉnh (S10) | đúng | Grep các cụm này trong baseline, template, skill, agent, workflow: không có |
| R19 | Không dặn "đừng lười, tiếp tục đến khi xong" (S10) | đúng | Không có; thay bằng điều kiện thành công kiểm được (`AGENTS.md:38`) và `Definition of Done` (`:145-151`) |
| R20 | Delegate không làm câu trả lời tốt hơn, tốn thêm token; đặt giới hạn khi model hay sinh subagent (S8, S10) | đúng | `AGENTS.md:135` chỉ song song giữa part, chạy foreground khi bước sau phụ thuộc; không có luật "fan out mặc định" |
| R21 | Cửa sổ 1M và compaction tự động; `/clear` giữa task vẫn đáng làm (S10 "What you can stop doing") | lệch nhẹ [Inference] | `AGENTS.md:133` handoff ở ~40% (mềm) và ~60% (cứng), đã gắn nhãn heuristic của nhóm; chưa đối chiếu với dữ liệu ledger trên 5.6 |
| R22 | `@AGENTS.md` trong `CLAUDE.md` là cách chuẩn khi vừa có hai file; đừng in `AGENTS.md` bằng hook SessionStart (S9) | đúng | `CLAUDE.md:5`, `templates/init/CLAUDE.md:3`; `baselineLine` chỉ cảnh báo lệch digest (`session-start.mjs:270-279`), không in nội dung |
| R23 | Chỉ dẫn chỉ nằm trong hội thoại mất sau compact; `CLAUDE.md` gốc được nạp lại (S9) | đúng | Bootstrap chèn lại ở `compact`/`clear` (`session-start.mjs:298-322`) |
| R24 | Chú thích HTML dạng khối bị bỏ trước khi nạp, dùng cho ghi chú người bảo trì (S9) | cơ hội nhỏ | Marker `<!-- AI-ENGINEERING:BEGIN … -->` ở `AGENTS.md:6,152` không tốn ngữ cảnh nhưng `floor-score.mjs:17` đếm cả chúng (≈ 90 ký tự) |
| R25 | `MEMORY.md` giữ ngắn, một dòng một mục; nạp 200 dòng hoặc 25KB đầu (S9) | ngoài repo | Memory của người dùng: 80 dòng, 17.076 byte (≈ 68% trần 25KB). Nhiều dòng dài hàng trăm ký tự trái ý "một dòng một mục", nhưng chưa chạm trần |
| R26 | Ước lượng thời gian: nói rõ ai làm việc (S3, S4, S5) | đúng, một chỗ chưa kiểm | `**Ước lượng:**` ở ledger là cho task do agent làm (`plan-execution/references/task-loop-ledger.md:16-24`). [Unverified] `engineering-task-breakdown/references/sizing.md` (size S/M/L cho người) chưa đọc nội dung |
| R27 | Ghi chú xử lý `refusal` và Cyber Verification Program cho việc bảo mật (S3, S5) | chưa có | Grep `refusal\|Cyber Verification\|reasoning_extraction` trong `core/`, `plugins/`, `workflows/`: chỉ một lần ở `backend-llm-integration/SKILL.md`. `workflows/security-review/WORKFLOW.md`, `engineering-quality-gate` không có |

## Đề xuất sửa, xếp theo mức ảnh hưởng

Mọi đề xuất đổi nội dung chiếu nên theo cổng phiên bản của repo (bump `.manifest.json` một lần mỗi nhánh, `npm run build`,
`node cli/lib/versions.mjs --lock`). Tên lệnh đo lấy từ `CLAUDE.md:17-29`.

### P0. Đo đường cơ sở trước khi sửa (không sửa nội dung)

- **Làm gì:** chạy `/doctor prompt-audit` trên repo và trên một project đã `aip init`; chạy `/skill-doctor` trên project đang
  dùng plugin aip để lấy danh sách skill được liệt kê nhưng không bao giờ được gọi; ghi kết quả vào thư mục request.
- **File đụng:** không. **Floor:** 0.
- **AC:** có hai báo cáo lưu vào `docs/requests/<…>/research/`; mỗi finding của `/doctor prompt-audit` được xếp vào P1–P10
  hoặc ghi lý do bỏ. Điều kiện: Claude Code từ v2.1.283 (S9) và v2.1.252 (S11).

### P1. Hạ độ ép gọi skill ở bootstrap và `using-aip` (sau khi đo)

- **Vấn đề:** R8. Sonnet 5.6 làm kỹ hơn và kéo thêm tool (N3). [Inference] câu "dù nhỏ" và "câu hỏi cũng là một việc"
  làm tăng lượt gọi `Skill` cho yêu cầu không có skill áp dụng.
- **File đụng:** `core/hooks/scripts/session-start.mjs:26-28` (`BOOTSTRAP`), `core/skills/using-aip/SKILL.md:21-22,35-43`; test
  pin chữ của hai nơi này (chưa đọc, xem "Phần chưa soát"); bump `core`.
- **Floor:** `bootstrap` 1.168 → khoảng 1.100 nếu viết lại ngắn hơn [Inference]; không phải mục tiêu chính.
- **AC:** trước khi sửa, chạy `scripts/eval-run.mjs` trên Sonnet 5.6 và Opus 5.6 với 20 yêu cầu nhỏ không có skill áp dụng
  (hỏi đáp, đọc file) và đếm số lần gọi `Skill` mỗi yêu cầu (đường cơ sở). Bản mới được nhận khi: số lần gọi thừa giảm so
  với đường cơ sở, và `node scripts/routing-score.mjs` không tụt dưới `test/routing/rank1.lock.json`, và eval "gọi đúng skill khi
  có skill áp dụng" không giảm. Nếu đường cơ sở cho thấy không gọi thừa thì không sửa.

### P2. Effort của agent: bỏ ép `high`, chọn theo đo

- **Vấn đề:** R14. Mặc định 5.6 là `medium`; tài liệu bảo thử `low`/`medium` trước, `max` thử sau cùng, và Sonnet 5.6 ở
  `low` thường vẫn tốt hơn Sonnet 5.5 (S6). Quyết định `effort: high` đang là hợp đồng validator, ghi theo ADR-0002.
- **File đụng:** `cli/lib/conventions.mjs:236-238` và test của nó; frontmatter của các agent trong `plugins/*/agents/`;
  `core/skills/plan-execution/references/model-routing.md`; `AGENTS.md:126-128` (kèm `core/agents/AGENTS.template.md`, hai
  file phải khớp từng byte); ADR mới thay ADR-0002 ở phần effort.
- **Floor:** gần 0 (effort là một dòng frontmatter); lợi ích là token mỗi lần chạy subagent [Inference].
- **AC:** thử A/B `medium` và `high` trên 3 agent (`backend-reviewer`, `backend-test-writer`, `backend-implementer`) với bộ lỗi
  gài sẵn (số lỗi tìm được, số test đỏ đúng) và ghi token; chỉ đổi mặc định cho agent nào `medium` không kém `high`.
  Validator đổi từ "bắt buộc `high`" sang "bắt buộc khai báo `effort` tường minh". `npm test` xanh.

**Cập nhật 2026-12-23 — P2 đã làm trên nhánh `feature/effort-explicit`** (request [2026-12-23-effort-explicit](../2026-12-23-effort-explicit/report.md)). Validator đổi từ ép `high` sang bắt khai `effort` hợp lệ. Thí nghiệm 18 lượt cho ba agent backend đạt ngưỡng `medium`, nhưng người dùng chốt giữ cả 16 agent ở `high`: theo review cuối, các lượt đo chạy trên Sonnet 5.5 chứ không phải 5.6, và điểm chạm trần nên không phân biệt được hai mức. Muốn hạ mức thì đo lại trên 5.6 với fixture khó hơn.

### P3. Rút gọn `CLAUDE.md` của repo (phần suy ra được từ code)

- **Vấn đề:** R3. `CLAUDE.md:44` liệt kê nội dung từng plugin kèm số skill; số này dễ cũ [Unverified: chưa đếm lại số skill từng
  plugin]. `docs/architecture.md` đã có chỗ cho kiến trúc.
- **File đụng:** `CLAUDE.md` (dòng 44, có thể cả 9-11); kiểm test nào pin chữ này trước khi sửa. Không đụng `AGENTS.md`.
- **Floor:** `claudeMd` 5.739 → khoảng 4.300 (−1.400) [Inference: thay đoạn 1.725 ký tự bằng con trỏ ngắn tới
  `docs/architecture.md` và `plugins/_published.json`].
- **AC:** `node scripts/floor-score.mjs --json` cho `claudeMd` ≤ 4.400, rồi `--lock` hạ trần; `npm test` xanh; không còn số
  skill hard-code trong `CLAUDE.md`; tên plugin, lệnh và quy ước ngôn ngữ giữ nguyên.

### P4. Chuyển bảng điều phối model ra khỏi baseline

- **Vấn đề:** R10, R21. Mục `Model and session routing` 2.000 ký tự và `Agents in CI and Parallel agents` 454 ký tự nạp
  mọi phiên, trong khi chỉ dùng khi điều phối hoặc chạy CI. Bảng chỉ biết `haiku/sonnet/opus`; docs subagent còn liệt kê
  `fable` (S12). Ngưỡng 40%/60% context ở `AGENTS.md:133` cần đối chiếu dữ liệu ledger [Inference].
- **File đụng:** `core/agents/AGENTS.template.md` và `AGENTS.md` (khớp từng byte; `baseline.json` do adapter sinh lúc build, `adapters/claude/adapter.mjs:180`), skill
  `plan-execution` (reference đã có), bump `core`. Phụ thuộc: baseline còn đọc bởi Codex/Cursor không có skill, nên chỉ chuyển
  phần dành riêng cho Claude Code và giữ dòng con trỏ.
- **Floor:** `baseline` 11.436 → khoảng 9.600 (−1.800) [Inference].
- **AC:** `floor-score.mjs` cho `baseline` ≤ 9.700; eval thể hiện phiên điều phối vẫn chọn đúng tầng model trên 10 tình huống
  mẫu (đường cơ sở đo trước khi chuyển); `node test/validate.mjs --only baseline` và `--only versions` xanh. Rủi ro:
  agent không nạp skill thì mất luật; nếu eval cho thấy tụt, giữ nguyên.
- **Cập nhật 2026-12-22:** P4 nguyên bản không áp dụng; ước tính −1.800 ký tự ở trên quá lạc quan. Đối chiếu repo cho thấy hai mục CI/Parallel đã là
  dòng trỏ có từ khoá an toàn bị contract ghim, và bảng tầng model là nguồn sự thật theo ADR-0002 (contract 37, bốn pin). Quyết định: không làm.
  Chi tiết: [claude-md-trim](../2026-12-22-claude-md-trim/requirement.md) (mục Bối cảnh) và `report.md` cùng thư mục.

### P5. Dùng setting thay cho dòng nhắc attribution

- **Vấn đề:** R9. Hiện model nhận lời nhắc attribution của harness, rồi bị bootstrap và hook ghi đè; mỗi lần hook chặn là
  thêm một lượt thử lại.
- **File đụng:** `session-start.mjs:29` (xoá câu), `cli/` (bước ghi `attribution` rỗng và/hoặc `includeGitInstructions` vào
  settings project; cùng kênh với `aip permissions sync`); giữ nguyên `guard-bash.mjs:378,1962` làm lớp chặn cuối. Việc ghi
  settings là thay đổi cấu hình của project đích, cần xác nhận người dùng, nên đây là đề xuất để họ quyết.
- **Floor:** `bootstrap` −115 ký tự.
- **AC:** trên một project thử, 10 lần commit qua `git-workflow` cho 0 lần hook `guard-bash` chặn `Co-Authored-By`; `aip permissions status`
  (hoặc lệnh tương đương) báo setting đã áp. [Unverified] schema và tương tác của hai setting: đọc `settings-reference` trước.
- **Cập nhật 2026-12-23 — P5 không làm.** Đo bằng [research/coauthor-deny-count.mjs](research/coauthor-deny-count.mjs) trên 2.442 file transcript
  cục bộ (~/.claude/projects, 892.406 dòng, tháng 10–12/2026, đo ngày 2026-12-23): 0 lần `guard-bash` chặn `Co-Authored-By` trên 2.794 lần gọi `git commit`
  (152 + 670 + 1.972; số lần gọi tăng nhẹ giữa các lượt đo vì chính phiên này cũng ghi transcript). Bộ đếm được kiểm bằng một lý do chặn khác của cùng hook (157 lần trong tháng 12), nên 0 không phải lỗi bộ đếm.
  Một lỗi `check-commit-message.mjs` (2026-11-26) bắt dòng đó trước khi commit; ba lỗi còn lại nhắc chữ này trong kết quả test, không liên quan.
  Vậy "mỗi lần hook chặn là thêm một lượt thử lại" không xảy ra trong dữ liệu có sẵn. Dữ liệu này có điều kiện gây nhiễu: câu ở
  `session-start.mjs:29` đang có mặt trong cả ba tháng, nên 0 là kết quả khi câu còn đó; gỡ câu rồi có tăng hay không thì chưa đo [Inference].
  Lợi ích còn lại là −115 ký tự `bootstrap` (≈ 0,25% floor); chi phí là sửa cơ chế sync quyền (`cli/lib/permissions.mjs`, ADR-0009), nên bỏ P5.

### P6. Cho agent chỉ đọc bỏ nạp `CLAUDE.md`

- **Vấn đề:** R15. Mỗi lần chạy reviewer/auditor/investigator nạp thêm baseline 11,4 nghìn ký tự và `CLAUDE.md`.
- **File đụng:** `cli/lib/conventions.mjs:166` (thêm khoá), adapter sinh agent của Claude, các agent chỉ đọc
  (`*-reviewer`, `engineering-quality-auditor`, `ops-incident-investigator`). [Unverified] `claude plugin validate --strict` (CI) có
  chấp nhận khoá này trong agent của plugin hay không; agent của plugin có thể bị giới hạn khoá.
- **Floor:** floor tĩnh 0; giảm ngữ cảnh mỗi lần chạy subagent.
- **AC:** `claude plugin validate --strict` xanh; đo token đầu vào của một lần chạy `backend-reviewer` trước/sau; chất lượng review trên
  bộ lỗi gài sẵn (cùng bộ với P2) không giảm. Nếu reviewer cần luật comment/test của baseline thì chép phần đó vào thân agent
  rồi mới bỏ.
- **Cập nhật 2026-12-23 — P6 đã làm trên nhánh `feature/readonly-omit-claude-md`** (request [2026-12-23-readonly-omit-claude-md](../2026-12-23-readonly-omit-claude-md/report.md)).
  Khoá `omitClaudeMd: true` ở năm agent chỉ đọc. `claude plugin validate --strict` xanh nhưng không phân biệt khoá đúng và sai (spike S1), nên hiệu lực
  được kiểm bằng spike S2: transcript subagent nạp từ plugin cho thấy khoá bỏ `CLAUDE.md`, khối baseline và chỉ mục bộ nhớ tự động (32.106 ký tự ở máy này).
  Chất lượng review chưa đo (chờ P1): AC "không giảm trên bộ lỗi gài sẵn" chưa đạt, chưa kiểm.

### P7. Hạ chữ "KHÔNG" in hoa trong skill

- **Vấn đề:** R5. S10 và S8 nói IN HOA làm model áp dụng quá tay; chưa có số đo trên 5.6 [Unverified]. Phần lớn nằm ở mục
  "Ranh giới an toàn" có lý do kèm theo, nên giữ nội dung, chỉ đổi giọng và kiểm mỗi luật có lý do kèm theo.
- **File đụng:** theo mật độ, bắt đầu từ 6 file có ≥ 15 lần (`backend-migrate-vault-consul` 26, `backend-api-contract` 17,
  `backend-refactor` 16, `frontend-code-review` 15…); mỗi plugin chạm phải bump.
- **Floor:** 0 (cùng độ dài).
- **AC:** `grep -c "KHÔNG"` trong 6 file này ≤ 3 mỗi file (chỉ giữ luật về secret và thao tác phá huỷ, kèm lý do); các eval an
  toàn hiện có không tụt; không đổi nghĩa luật (soát diff từng hunk).
- **Cập nhật 2026-12-23 — P7 đã làm trên nhánh `feature/skill-caps-trim`** (request [2026-12-23-skill-caps-trim](../2026-12-23-skill-caps-trim/report.md)).
  Sáu file giảm từ 109 xuống 7 lần "KHÔNG" in hoa (sáu chỗ giữ cho secret, phá huỷ, production và một nhãn); nghĩa không đổi theo phép chuẩn hoá hoa thường,
  trừ hai mệnh đề lý do thêm có chủ ý. Nhận định "phần lớn nằm ở Ranh giới an toàn" không đúng với `backend-migrate-vault-consul` (1 trên 28): phần lớn là phủ định thường.
  Hành vi model chưa đo (chờ P1).

### P8. Ghi chú vận hành khi bị từ chối bởi classifier

- **Vấn đề:** R27. Workflow bảo mật và `engineering-quality-gate` có thể gặp `refusal` category `cyber` trên 5.6 (S3, S5).
- **File đụng:** `workflows/security-review/WORKFLOW.md`, `plugins/engineering/skills/engineering-quality-gate/SKILL.md`,
  `core/skills/using-aip/references/agents-in-ci.md`; bump các plugin chạm. [Unverified] Claude Code hiển thị `refusal` ra sao
  trong phiên và trong `claude -p`.
- **Floor:** +vài trăm ký tự trong reference nạp theo yêu cầu, không vào floor tĩnh.
- **AC:** mỗi file có đoạn nói cách nhận biết (category), việc người dùng làm (Cyber Verification Program, nguồn S5) và việc
  agent không làm (không thử lách bằng cách diễn đạt lại); `node test/validate.mjs` xanh.
- **Cập nhật 2026-12-23 — P8 đã làm trên nhánh `feature/refusal-notes`** (request [2026-12-23-refusal-notes](../2026-12-23-refusal-notes/report.md)).
  Ba đoạn nằm ở `references/` (`error-matrix.md`, `triage-and-fix.md`, `agents-in-ci.md`), không ở `SKILL.md` hay `WORKFLOW.md`, vì `engineering-quality-gate` đang đúng trần `skill-size`.
  Trang Sonnet 5.6 không nêu category `cyber` hay Cyber Verification Program (chỉ trang Opus 5.6); aip chạy Sonnet mặc định nên đoạn ghi rõ điều này.
  Hành vi agent khi gặp refusal thật chưa đo.

### P9. Thu hẹp mục "Bản đồ code" của template và ghi ai làm khi ước lượng

- **Vấn đề:** R3 (template) và R26. Chỉ dòng "điều phải đọc nhiều file mới thấy" mới qua phép thử của S10.
- **File đụng:** `templates/init/CLAUDE.md:14-16`, `templates/init-minimal/CLAUDE.md:14-16`;
  `plugins/engineering/skills/engineering-task-breakdown/references/sizing.md` (sau khi đọc nội dung); bump `core` và `engineering`.
  Thay đổi template đã được chốt ở request `2026-12-15-claude-md-template-slots`; cần đọc lý do request đó trước.
- **Floor:** `claudeTemplates` 3.173 → khoảng 2.900 [Inference].
- **AC:** `floor-score.mjs` ghi số mới; test template hiện có xanh; sizing nói rõ "người làm" khi xin ước lượng.
- **Kết quả (2026-12-23, request [2026-12-23-template-code-map](../2026-12-23-template-code-map/report.md), nhánh `feature/template-code-map`, chưa merge):**
  `claudeTemplates` 3.173 → 3.109 (giảm 64 ký tự), tổng floor 45.461 → 45.397 (45.547 → 45.483 sau khi merge master mới); ước tính "khoảng 2.900" ở trên không đạt, vì P9 chỉ đổi mục Bản đồ code.
  Hai trang chính thức không thống nhất về bản đồ thư mục (Best practices: chỉ ghi điều không đọc được từ code; Memory: liệt kê "project layout" là nội dung nên có), nên thu hẹp là một cân nhắc, không phải điều nguồn buộc. Bump engineering 2.26.1, backend 1.22.6, frontend 1.19.12 (không phải core) theo `versions.mjs`. Chưa đo hành vi model.

### P10. Chú thích HTML cho ghi chú người bảo trì và sửa cách đếm floor

- **Vấn đề:** R24. Ghi chú chỉ dành cho người bảo trì (vd các nhãn "[Inference] team heuristics" ở `AGENTS.md:133`) có thể nằm trong
  `<!-- -->` để khỏi tốn ngữ cảnh (S9); `floor-score.mjs` đang đếm cả chú thích. [Unverified] chú thích HTML trong `SKILL.md` có bị
  bỏ như trong `CLAUDE.md` hay không; S9 chỉ nói về `CLAUDE.md`.
- **File đụng:** `scripts/floor-score.mjs:15-17` (bỏ chú thích khối trước khi đếm), file chứa ghi chú.
- **Floor:** số đo giảm khoảng 90 ký tự do sửa cách đếm; lock hạ theo.
- **AC:** test của `floor-score` có ca chú thích khối; `--lock` chỉ hạ.
- **Kết quả (2026-12-23):** đã làm ở `feature/html-maintainer-notes`. Số đo thật: `baseline` 11.436 → 11.346, tổng 45.547 → 45.457, tức đúng 90 ký tự, khớp "khoảng 90 ký tự" ở đề xuất. [Unverified] Claude Code có bỏ chú thích ở file `@import`, chú thích giữa dòng, `SKILL.md`, `.claude/rules/` hay không; trang Memory chỉ nói về `CLAUDE.md`. Chi tiết: `docs/requests/2026-12-23-html-maintainer-notes/report.md`.

## Không đề xuất

- Chép các đoạn prompt mẫu của S5/S6 (tiến độ, check-in, ghi đầy đủ báo cáo) vào `AGENTS.md`: S5 nói Claude Code tự dựng prompt
  và không cần thêm; mỗi đoạn có tác dụng phụ ghi ở S5/S6.
- Bật `disable-model-invocation` cho `git-release`: bảng định tuyến của orchestrator gọi skill này (`WORKFLOW.md:58`).
- Bỏ luật "hook chặn khi chưa gọi `git-workflow`": đúng khuyến nghị luật cứng thành hook (S9, S10).

## Phần chưa soát

- Chưa chạy `/doctor prompt-audit`, `/doctor`, `/skill-doctor` (P0); chưa biết phiên bản Claude Code đang cài.
- Chưa quan sát aip chạy thật trên 5.6: phiên này là Sonnet 5.5. Mọi nhận định "dễ gọi thừa", "dừng thừa" là [Inference].
- Phía aip mới đọc toàn văn `AGENTS.md`, `CLAUDE.md`, hai template, `BOOTSTRAP` và hàm lân cận, `using-aip/SKILL.md`, hai khoá
  floor/skill-size, `floor-score.mjs`, phần liên quan của `conventions.mjs`. Với khoảng 62 skill, 16 agent, 5 workflow: chỉ grep
  mẫu (IN HOA, "think harder", "step by step", `refusal`, `disable-model-invocation`) và đọc vài file; chưa soát ví dụ (số
  lượng, tính đa dạng, thẻ `<example>`), cấu trúc XML, mô tả từng agent.
- Chưa đọc các test pin chữ của `BOOTSTRAP` và `using-aip`, nên chưa biết chi phí sửa P1.
- Floor đo bằng code point, không phải token; tiếng Việt thường tốn token hơn tiếng Anh cho cùng số ký tự [Inference]. Số ước
  lượng "−3.300 ký tự" là ký tự, không đổi thẳng ra token.
- Chưa đo ngữ cảnh động: hook chèn thêm ngữ cảnh ở mỗi lần gọi tool (thấy trong phiên này khi lệnh Bash nối bằng `&&`), cộng vào
  ngữ cảnh ngoài floor tĩnh.
- Chưa đối chiếu Codex, Cursor, Antigravity: các nguồn chỉ nói về Claude; baseline `AGENTS.md` còn phục vụ các công cụ đó.
- Chưa đọc: migration guide riêng của hai model, announcement, system card, `settings-reference`, `hooks-guide`, phần cuối S2/S11/S12.
