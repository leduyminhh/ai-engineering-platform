# Thiết kế: Chuẩn hóa lại project aip (prompt-audit và một nguồn dữ kiện model)
- Ngày: 2026-12-04
- Trạng thái: approved (G1, 2026-12-04, gồm phạm vi MCP; cảnh báo aip check hoãn; effort không kiểm bằng contract); chưa lập plan
- Requirement: [requirement.md](requirement.md)
- Brief đã duyệt: [brief.md](brief.md)

## Vấn đề và lý do
Nội dung projected chứa dữ kiện model (tầng, alias, effort) ở ba nơi chưa có gì kiểm khớp, và chỉ dẫn có thể đã cũ, mâu thuẫn hoặc trùng lặp mà chưa ai soát. Thiết kế này gồm ba việc:
1. Audit theo tầng bằng `/claude-api prompt-audit` (chỉ đọc), báo cáo theo nhóm để người dùng duyệt, rồi mới áp nhóm đã duyệt.
2. Gom dữ kiện model về một nguồn và thêm contract kiểm khớp các nơi còn lại.
3. (Bổ sung, đã duyệt ở G1) Một reference hướng dẫn giảm context do MCP server và plugin không liên quan, đặt ở skill `using-aip`.

Không đổi hành vi CLI. Ngoài `MODEL_ALIASES` (đổi từ `const` sang `export const`), không sửa mã nguồn cli.

## Hiện trạng đã đo (2026-12-04)
| Nội dung | Vị trí | Ghi chú |
|---|---|---|
| Bảng tầng 5 hàng (tầng, công việc, model mặc định, bước lên) | `core/agents/AGENTS.template.md:171-178` | Đúng 200 dòng cả file (trần của contract `30-templates`) |
| Bản sao byte-identical | `AGENTS.md` | contract `30-templates` kiểm `AGENTS.md == AGENTS.template.md` |
| Bảng tầng trùng nội dung, kèm nguồn | `core/skills/plan-execution/references/model-routing.md:13-19` | Ghi "Moved verbatim"; file thuộc request 1 |
| Luật effort (văn xuôi) | `model-routing.md:26-28` | "opus → medium", "sonnet → high"; không có máy kiểm |
| Alias và luật effort theo tầng | `cli/lib/conventions.mjs:218-240` | `MODEL_ALIASES = ['sonnet','opus','haiku','fable']`; `checkAgentModel`: sonnet cần `high`, opus nhận `medium`/`high` |
| Agent khai model | `plugins/*/agents/*.md` | 15 agent `sonnet`, 1 agent `haiku` |
| Số lượng nội dung | `git ls-files` | 54 SKILL.md, 16 agent, 5 WORKFLOW.md, 223 `references/*.md` (183 trong skill, 40 trong `workflows/` và `plugins/frontend/templates/`) |

Lệch so với brief: brief ghi 17 agent; số đo là 16. Thiết kế dùng 16.
Tầng 5 hàng ở `AGENTS.template.md` và `model-routing.md` được đối chiếu thủ công là giống nhau; chưa có máy kiểm (đó là việc của contract ở part 02).
Đã kiểm: không có model ID dạng `claude-…-N` hay `budget_tokens` trong `plugins/`, `core/`, `workflows/`; không SKILL.md nào vượt 300 dòng; không reference nào vượt 400 dòng (theo brief).
Spec sống: `docs/specs/baseline/spec.md` có R1–R9; R7 giữ bảng 5 hàng và các bullet quy tắc.
Trạng thái worktree: `.git` là file (worktree), nên không có git history thư mục chính.

## Quyết định đã chốt
Nguồn: `brief.md` (trạng thái approved), người dùng đã chốt ở thẻ hỏi.
- Audit theo tầng: SKILL.md, agent, WORKFLOW.md, `AGENTS.template.md`, `AGENTS.md`; reference chỉ khi finding trỏ tới hoặc chứa dữ kiện model.
- Báo cáo rồi duyệt theo nhóm, rồi mới áp; mặc định không áp edit trong pha audit.
- Chỉ trục "một nguồn cho dữ kiện model"; validator, dedupe cấu trúc và docs song ngữ là ngoài phạm vi.
- Audit chỉ đọc chạy trước; mọi chỉnh sửa chờ request 1 merge (với 7 file của request 1).
- Hướng A được chọn (xem Hướng đã cân nhắc). Route `workflow-feature` đã duyệt.

## Quyết định của agent
Người dùng chưa trả lời câu mở về động cơ, nên các mục sau là quyết định của agent; người duyệt G1 có thể sửa.
1. Chia 4 part tuần tự (không song song), thứ tự chạy `01-audit`, `02-model-facts-contract`, `04-mcp-context-saving`, `03-apply`. Các part không chung file, nhưng part 01 chạy ở session chính và báo cáo cần duyệt trước khi lập part 03; chạy tuần tự để có một điểm duyệt rõ. Part 04 chạy sau part 01 để audit đọc `using-aip/SKILL.md` trước khi part 04 thêm dòng trỏ. Số `04` được giữ dù chạy trước `03` (đánh số theo thời điểm thêm, không theo thứ tự chạy).
2. Nguồn dữ kiện model = bảng tầng ở `core/agents/AGENTS.template.md`. Lý do: đây là baseline được chiếu sang mọi project và đã có drift guard với `AGENTS.md`; `model-routing.md` là bản chi tiết và thuộc request 1, nên không chọn làm nguồn.
3. Contract mới `test/contract/37-model-facts.contract.mjs` (số 37 còn trống). Contract chỉ đọc `model-routing.md`, nên chạy được trước và sau khi request 1 merge.
4. Part 02 không bump version: contract nằm ở `test/`, không thuộc nội dung projected; `MODEL_ALIASES` là export thuần, không đổi hành vi. Nếu build thay đổi gì thì bump theo CLAUDE.md.
5. Part 03 không được làm tăng số dòng `AGENTS.template.md` (đang đúng 200, trần của contract `30-templates`). Mỗi thay đổi phải giữ hoặc giảm số dòng; nếu cần thêm thì phải có lựa chọn khác, không tự nới trần.
6. Ảnh hưởng spec: khai `baseline` (xem mục Ảnh hưởng spec). Không khai `skill-quality`: audit và duyệt nhóm là quy trình của request, không đổi cách định tuyến. Nếu part 03 đổi `description` của skill thì phải chạy lại `routing-score` (AC4.2) và khai lại ở bước gộp.
7. Không ghi ADR trong request này: ADR nằm ngoài `docs/requests/<ngày>-<slug>/`, mà agent này không được sửa. Nếu người duyệt muốn lưu quyết định nguồn dữ kiện model, tạo ADR `Status: Proposed` ở bước gộp.
8. Commit không có dòng `Co-authored-by`, theo `AGENTS.md` Safety. Gợi ý attribution khác trong phiên không áp dụng cho các commit của request này.
9. `npm test` chạy sau khi báo cáo đã ghi xong, không chạy trong lúc audit (guide của `prompt-audit` cấm chạy code dự án khi audit).
10. Phạm vi MCP (R5) chỉ là một reference hướng dẫn, đặt ở `using-aip/references/` vì skill này là bootstrap mọi phiên (hook `session-start` trỏ tới) và đã có `agents-in-ci.md` cùng kiểu. Không đặt vào baseline `AGENTS.template.md` vì file đó đúng trần 200 dòng.
11. Ảnh hưởng spec của R5 khai vào `baseline` (R4 của baseline đã nhắc `using-aip/references/`), không vào `hooks-gates`, vì không đổi hành vi hook; người duyệt có thể đổi.
12. Cảnh báo `aip check` về MCP không làm (câu hỏi mở 7): cần đọc cấu hình riêng tư của người dùng và vượt hướng dẫn thuần.
13. Builder check (một lần) đã chạy; kết quả xử lý: ô "Default model" hàng Deep có token `high` (effort) nên AC3.3 tách tập effort {`medium`,`high`} khỏi alias; hunk trên 7 file của request 1 vào nhóm chặn `B<k>`, tách khỏi nhóm áp được `N<k>`; một hunk cho mỗi file bị sửa của finding; danh sách nhóm đã duyệt ghi ở mục "Nhóm đã duyệt" của `parts/03-apply/plan.md` (file commit được); AC1.3 kiểm toàn bộ High/Medium thay vì lấy mẫu; AC3.5 có số đo nền (0 và 0); bằng chứng `npm test` đi vào thân commit vì ledger bị git-ignore; mốc diff AC1.8 là commit ngay trước part 01, mốc AC4.4 là `git merge-base HEAD master`.
14. Part 03 neo hunk bằng chuỗi Evidence chứ không bằng số dòng; trước khi áp, đọc lại đúng chỗ đó (part 04 có thể làm lệch dòng ở `using-aip/SKILL.md`); lệch nội dung thì audit lại file đó trước khi áp.
15. Dừng sớm cho audit: sau khi audit tầng đầu tiên (AGENTS + vài SKILL.md), nếu quá nửa finding High/Medium không qua kiểm Location/Evidence (AC1.3) thì dừng, báo người dùng thay vì tiêu tiếp token; chưa có ngưỡng đo trước, đây là mặc định [giả định].
16. Reference chỉ nêu những tên lệnh/khoá có trong báo cáo tra cứu (mục Spike); thứ chưa xác nhận ghi [Unverified]. Không ghi số bản Claude Code hay đường dẫn tuyệt đối của người dùng.

## Thiết kế
### Part 01 — audit (`parts/01-audit/`)
- Vào: guide `shared/prompt-audit.md` của skill `claude-api` (nằm ngoài repo, nạp trong session chính), danh sách 77 file phạm vi (AC1.4).
- Cách làm: session chính đọc từng tầng, không giao subagent; reference chỉ đọc khi finding trỏ tới hoặc chứa dữ kiện model; không chạy code, không chạy script.
- Ra: chỉ `docs/requests/2026-12-04-aip-standardize/audit-report.md` với các mục: đầu báo cáo (scope, target model giả định, trạng thái git history, câu về `.env`/credential/MCP, câu "did not run"), finding theo Confidence giảm dần (6 trường), diff đề xuất (một hunk cho mỗi finding High/Medium có action sửa), "Reference đã đọc", "Nhóm duyệt" (`N<k>` áp được ngay, `B<k>` chặn), chi phí token thực tế.
- Finding trên 7 file của request 1: gắn nhãn "chờ request 1 merge", hunk vào nhóm chặn `B<k>`, không lẫn vào nhóm `N<k>`.
- Kết thúc: cổng G2 (người dùng duyệt từng nhóm). Chưa duyệt thì không sang part 03.

### Part 02 — contract một nguồn (`parts/02-model-facts-contract/`)
- Thêm `test/contract/37-model-facts.contract.mjs`. Logic:
  - trích hàng bảng dưới heading `### Model and session routing` ở `AGENTS.template.md` và ở `model-routing.md`; lấy cặp (cột Tier, cột Default model); so hai tập;
  - trích mọi token trong backtick của cột Default model; token đứng sau chữ "effort " kiểm thuộc {`medium`,`high`} (nguồn: luật `checkAgentModel`), token còn lại kiểm thuộc `MODEL_ALIASES`;
  - kiểm mutation: hàm so sánh được gọi trên bản sao trong bộ nhớ đã sửa một hàng; phải báo lệch. Không ghi file.
- Sửa `cli/lib/conventions.mjs`: `const MODEL_ALIASES` thành `export const MODEL_ALIASES`. Không đổi thân hàm.
- Không sửa `AGENTS.template.md`, `AGENTS.md`, `model-routing.md`.
- Kiểm: `npm test` xanh; contract mới được nạp tự động (`test/validate.mjs` nạp `test/contract/*.mjs`).

### Part 04 — hướng dẫn giảm context MCP/plugin (`parts/04-mcp-context-saving/`)
- Thêm `core/skills/using-aip/references/mcp-context.md` (≤ 80 dòng, AC5.1) với 4 mục:
  - (a) Xem cái đang nạp: `/mcp` (trạng thái, số tool), `/context` (token từng tool), `claude plugin details <plugin>` (chi phí mỗi lượt).
  - (b) Tắt theo project: server trong `.mcp.json` của project dùng `disabledMcpjsonServers`; server user/plugin/connector tắt bằng `/mcp` (lưu ở `~/.claude.json`, không phải settings); plugin tắt bằng `"<plugin>@<marketplace>": false` trong `enabledPlugins` của `.claude/settings.local.json` hoặc `claude plugin disable`. Ghi [Unverified] cho kiểu giá trị của ba khoá `*McpjsonServers` và cho việc tắt plugin có dừng MCP server của plugin.
  - (c) Tool search: mặc định hoãn nạp định nghĩa tool; biến `ENABLE_TOOL_SEARCH` đổi ngưỡng; `alwaysLoad` theo server. Chỉ nêu tên, ghi "xem docs bản đang dùng".
  - (d) Quan hệ với aip: `mcpAllow`/`mcpDeny` ở `.claude/aip-gate.json` do `guard-mcp` chặn lời gọi; [Inference] định nghĩa tool vẫn có thể được nạp, nên muốn giảm context phải tắt ở phía Claude Code (mục b). Trong `claude -p` và CI, server của project nạp không hỏi (liên quan `agents-in-ci.md`).
- Sửa `core/skills/using-aip/SKILL.md`: thêm một dòng vào `## Tham chiếu` trỏ `references/mcp-context.md` (contract `81-references` đòi SKILL.md trỏ trực tiếp). Không đổi `description`.
- Bump `core/.manifest.json`, chạy `node cli/lib/versions.mjs --lock`.
- Không đọc, in hay sửa cấu hình của người dùng (`~/.claude.json`, `.claude/settings*.json`): mọi bước ghi là hướng dẫn người dùng tự làm (AC5.5).
- Tránh xung đột: part 04 không chạm 7 file của request 1. Cả request 1 và part 03/04 đều bump `core/.manifest.json` và khoá versions nên bước merge sau cùng phải bump lại và `--lock` lại (đã có ở memory: request merge sau phải bump + lock lại).

### Part 03 — áp nhóm đã duyệt (`parts/03-apply/`, plan lập sau G2)
- Điều kiện bắt đầu: báo cáo đã duyệt (G2) và `parts/03-apply/plan.md` đã duyệt (G2b, vòng riêng). Plan chỉ lập sau khi có danh sách nhóm đã duyệt.
- Nếu request 1 chưa merge: chỉ áp hunk không chạm 7 file của request 1; các hunk còn lại hỏi người dùng. Sau khi request 1 merge: audit lại riêng 7 file đó trước khi áp.
- Mỗi commit: header `type(scope): summary`, thân tiếng Việt ghi id nhóm (`N<k>`), không `Co-authored-by`.
- Bump `.manifest.json` của plugin/core bị sửa; chạy `node cli/lib/versions.mjs --lock`; `npm test`; `node scripts/routing-score.mjs` (không tụt ngưỡng).

### Hướng đã cân nhắc
Hướng cho cả request:
- A. Audit theo tầng + một nguồn dữ kiện model (**chọn**). Phủ phần rủi ro cao (nội dung chạy hằng ngày) với khoảng 1/3 khối lượng. Đánh đổi: có thể bỏ sót cruft trong reference mà không finding nào trỏ tới.
- B. Audit toàn bộ 4 nhóm (**loại**). Phủ kín 223 reference nhưng tốn gấp nhiều lần; reference chủ yếu là tài liệu tra cứu nên rủi ro cruft thấp so với chi phí.
- C. Chỉ dữ kiện model (**loại**). Rẻ nhất, nhưng bỏ phần người dùng yêu cầu (mâu thuẫn và trùng lặp).

Hướng con cho nguồn dữ kiện model:
- (i) `AGENTS.template.md` làm nguồn + contract kiểm `model-routing.md` (**chọn**). Đánh đổi: baseline phải giữ 200 dòng, nên mọi sửa đổi bị giới hạn.
- (ii) `model-routing.md` làm nguồn (**loại**). File này thuộc request 1; baseline/R7 yêu cầu baseline giữ bảng 5 hàng, nên vẫn phải kiểm khớp.
- (iii) File mới `core/.../model-facts.md` (**loại**). Thêm nguồn thứ ba trong khi đã có hai bản chép khớp nhau; trái keep-list "trùng lặp đang hoạt động và khớp nhau không phải cruft".

## Ngoài phạm vi và anti-goal
Ngoài phạm vi: xem requirement.md, mục Phạm vi.
Anti-goal (không được làm):
- xoá chỉ dẫn thuộc keep list của prompt-audit;
- làm routing skill tụt dưới `test/routing/rank1.lock.json`;
- ghi model ID, giá, hay tham số API cụ thể vào skill aip;
- sửa 7 file của request 1 khi nó chưa merge;
- hạ ngưỡng `rank1.lock.json` bằng `--lock`.

## Ràng buộc
- `AGENTS.template.md` ≤ 200 dòng; `AGENTS.md` byte-identical với nó.
- Audit chỉ đọc; `npm test` không chạy trong lúc audit.
- Không ghi `.env`, credential, key; không đọc file bí mật.
- Commit không có `Co-authored-by`.
- Mọi thay đổi nội dung projected phải có bump version đúng plugin/core và `versions.lock` khớp build.

## Bảng part
| Part | Phụ thuộc | Song song | Trạng thái |
|---|---|---|---|
| 01-audit | — | — | merged a3ee7d3b |
| 02-model-facts-contract | — | — | merged e7b11d86 |
| 04-mcp-context-saving | 01-audit | — | merged a9fdbdb4 |
| 03-apply | 01-audit, 02-model-facts-contract | — | merged 103df397 |

Các part chạy tuần tự theo Quyết định của agent, mục 1. Plan của từng part (`parts/<nn>-<part-slug>/plan.md`) chưa lập: part 01, 02 và 04 lập sau G1, part 03 lập sau G2 (xem Thiết kế).

## Ảnh hưởng spec
- baseline: thêm R10 — bảng tầng model ở `AGENTS.template.md` và bảng trùng ở `model-routing.md` có cùng tập (tầng, model mặc định), mọi alias trong cột model thuộc `MODEL_ALIASES`; được contract `37-model-facts` kiểm. Ghi Nguồn: request này (`2026-12-04-aip-standardize`).
- baseline: thêm R11 — skill `using-aip` có reference `mcp-context.md` hướng dẫn người dùng tự giảm context do MCP server/plugin không liên quan, nêu rõ `mcpDeny` chỉ chặn lời gọi. Nguồn: request này.

Không khai năng lực khác ở bước thiết kế: `workflows` không bị chạm trực tiếp (finding trên `workflows/orchestrator/WORKFLOW.md` chỉ được áp sau khi request 1 merge; nếu có thì khai lại ở bước gộp). `skill-quality` không khai (xem Quyết định của agent, mục 6).

Năng lực mới: không có.

## Kiểm thử
| AC (requirement.md) | Tầng kiểm | Cách kiểm |
|---|---|---|
| R1 (AC1.1–AC1.8) | Đọc và đối chiếu tay | Mở báo cáo; mở mẫu finding; `git diff --name-only` cho part 01 |
| AC1.4 | Đếm | `git ls-files` theo 4 nhóm, so với `calc` |
| R2 (AC2.1–AC2.3) | Đối chiếu tay và git | Kiểm mục "Nhóm duyệt"; `git log` các commit của part 03 |
| AC3.1–AC3.3 | Unit (contract `37-model-facts`) | `npm test` xanh; mutation trong bộ nhớ đỏ |
| AC3.4 | Contract `40-conventions` | `npm test` |
| AC3.5 | Đếm grep | Đếm trước và sau part 02/03 |
| AC4.1 | Tích hợp | `npm test` exit 0 |
| AC4.2 | Điểm routing | `node scripts/routing-score.mjs` so với `rank1.lock.json` |
| AC4.3 | Contract `60-versions` | `node cli/lib/versions.mjs --lock` rồi `npm test` |
| AC4.4 | Git | `git diff --name-only` giao 7 file của request 1 |
| AC5.1, AC5.3, AC5.5 | Đọc và đối chiếu tay | Mở reference, đếm dòng (`wc -l` ≤ 80), đọc từng mục (a)–(d) và từng bước ghi |
| AC5.2 | Đối chiếu tay | So tên lệnh/khoá với mục Spike bên dưới; nhãn [Unverified] đúng chỗ |
| AC5.4, AC5.6 | Contract `81-references`, `60-versions` và routing | `npm test`; `node scripts/routing-score.mjs`; `grep` liên kết trong SKILL.md |

Kiểm thử ở tầng thấp nhất có thể bắt lỗi: contract cho việc đối chiếu bảng và alias (một contract, không lặp ở content test). Không thêm test cho việc sửa nội dung prose.

## Để builder quyết
- Cách trích bảng từ Markdown (regex hay parser nhỏ), tên hàm trong contract 37 và cách gọi mutation.
- Định dạng hunk trong báo cáo (diff unified hay khối trước/sau).
- Thứ tự sắp nhóm `N<k>` trong báo cáo (mặc định: theo loại pattern rồi theo tầng).
- Nội dung cụ thể của từng finding: thuộc người duyệt G2 và phần kiểm chứng của audit.

## Rủi ro và câu hỏi mở
Câu hỏi mở (người duyệt G1 trả lời; mặc định ghi cạnh câu):
1. Effort không được contract kiểm. Dữ kiện effort nằm ở văn xuôi `model-routing.md:26-28` và ở luật `conventions.mjs`; brief yêu cầu "bảng alias, tầng model, effort" nhưng thiết kế này chỉ kiểm tầng và alias (ràng buộc "không kiểm văn xuôi"). Mặc định: không kiểm effort, ghi là rủi ro còn lại. Nếu muốn kiểm, cần chọn cách biểu diễn effort có cấu trúc (không đổi bảng 5 hàng của baseline).
2. Câu "sonnet → high (the product default is medium)" ở `model-routing.md:26-28`. [Unverified] Bảng model của skill `claude-api` đọc trong phiên này nêu Sonnet 5.5 mặc định effort `high`, Opus 5.5 và Haiku 5.5 `medium`; "product default is medium" có thể chỉ mặc định của Claude Code thay vì của API, nên chưa kết luận được là mâu thuẫn. Mặc định: audit đối chiếu và báo, không sửa khi chưa có kết luận (file này thuộc request 1).
3. Động cơ dọn dẹp: [giả định] dọn định kỳ; chưa có lỗi cụ thể.
4. ADR cho nguồn dữ kiện model: mặc định không ghi trong request này (xem Quyết định của agent, mục 7).
5. Request 1 chưa có thời điểm merge; part 03 có thể bị giới hạn kéo dài.
6. Ngày kiểm lại: số đo ở mục Hiện trạng là 2026-12-04; nếu nội dung đổi trước khi chạy audit thì đo lại (AC1.4).
7. Cảnh báo tuỳ chọn trong `aip check` khi server MCP đang bật mà bị `mcpDeny` chặn. Mặc định: hoãn (không làm trong request này). Lý do [Inference]: muốn biết server nào "đang bật" phải đọc `.claude/settings*.json` và `~/.claude.json` của người dùng (cấu hình riêng tư, có thể chứa secret) trong khi `aip check` hiện chỉ so version plugin; chi phí và rủi ro lớn hơn một reference. Nếu muốn làm, tách thành request riêng.
8. Phạm vi MCP đến từ lời chuyển của phiên gốc ("Gộp vào request 2"), người dùng chưa duyệt nội dung cụ thể (4 mục a–d, đặt ở `using-aip`, ảnh hưởng spec `baseline`). Mặc định: giữ như thiết kế; người duyệt G1 sửa hoặc bỏ.

Spike (tra docs chính thức Claude Code, 2026-12-04, qua subagent `claude-code-guide`; nguồn là bộ tóm tắt trang, không phải bản gốc đọc từng dòng, nên cần người kiểm lại trên bản đang dùng). Đã thấy trong docs:
- Khoá settings (bảng settings-reference): `enableAllProjectMcpServers`, `enabledMcpjsonServers`, `disabledMcpjsonServers`, `enabledPlugins`, `disableClaudeAiConnectors`, `allowedMcpServers`/`deniedMcpServers`. [Unverified] kiểu giá trị của ba khoá `*McpjsonServers` và `enableAllProjectMcpServers`.
- `enabledMcpjsonServers`/`enableAllProjectMcpServers` commit trong `.claude/settings.json` bị bỏ qua ở thư mục chưa trust; trong `claude -p`, Agent SDK và cloud, server của project nạp không hỏi; loại bằng `disabledMcpjsonServers`.
- `disabledMcpServers`/`enabledMcpServers` nằm trong `~/.claude.json` theo từng project, đặt qua `/mcp`; không nằm trong `.claude/settings*.json`.
- Plugin: `enabledPlugins` dạng `"<name>@<marketplace>": true|false`; tắt riêng máy bằng `false` trong `.claude/settings.local.json`; `claude plugin disable|enable`, `claude plugin details`.
- Tool search mặc định bật; `ENABLE_TOOL_SEARCH` (`true`, `auto`, `auto:<N>`, `false`); `alwaysLoad` theo server trong `.mcp.json`; `/context` xem token từng tool.
- Chưa xác nhận: việc tắt plugin có dừng MCP server của plugin; khoá riêng để tắt MCP của plugin theo project; mục "Disable a server without removing it" của trang mcp (chưa đọc tới).
- Cách chạy lại: hỏi lại `claude-code-guide` hoặc đọc trực tiếp `https://code.claude.com/docs/en/mcp.md` và `settings-reference.md`; xác nhận kiểu giá trị bằng `claude --help` và `/mcp` trên bản đang dùng.

Rủi ro:
- Docs Claude Code đổi theo bản; reference có thể cũ nhanh hơn nội dung aip khác. Giảm bằng nhãn [Unverified], chỉ nêu tên, câu "xem docs bản đang dùng", và không ghi số bản.
- Reference nói "tắt server" nhưng khoá thật nằm ở `~/.claude.json` (không phải settings): người đọc dễ sửa nhầm file. Giảm bằng cách nêu rõ từng khoá nằm ở file nào (mục b).
- [Unverified] `prompt-audit` chạy tốt trên văn bản tiếng Việt; guide viết cho prompt tiếng Anh. Cần kiểm ở part 01 bằng cách đọc mẫu finding.
- [Unverified] Chi phí token của audit chưa đo. Ước tính thô, [Inference]: SKILL.md + agent + WORKFLOW.md + AGENTS ≈ 8.000 dòng, cộng guide khoảng 33K token, nên có thể vài trăm nghìn token; chạy ở phiên có cửa sổ lớn và xoay phiên theo `handoff.md` nếu vượt ngưỡng (ADR 0002/0003).
- Worktree không có git history: finding kiểu "hóa thạch" có độ tin cậy thấp hơn; có thể chạy lại ở checkout chính nếu người dùng muốn, nhưng cần xin phép vì nằm ngoài worktree.
- Audit đề xuất xoá chỉ dẫn vẫn còn cần: giảm bằng keep list và duyệt theo nhóm.
- Routing có thể tụt khi sửa `description`: giảm bằng AC4.2.
- `AGENTS.template.md` đang đúng trần 200 dòng: mọi sửa đổi có thể làm đỏ contract `30-templates`.
- Plan chưa lập: `check-request.mjs` sẽ cảnh báo W19 (thiếu `parts/<nn>/plan.md`) và các cảnh báo phụ thuộc plan; đây là cảnh báo dự kiến, không phải lỗi của spec.
- Có xung đột giữa gợi ý attribution (thêm `Co-authored-by`) và `AGENTS.md` (không thêm). Thiết kế theo `AGENTS.md` vì quy tắc dự án ưu tiên hơn gợi ý chung; người dùng có thể đổi.

Phối hợp với request `2026-12-04-claude-md-template` (nhánh `claude/serene-goodall-2cdee3`, chưa merge): request đó cũng sửa `core/agents/AGENTS.template.md` và `AGENTS.md` (rút template xuống ≤ 165 dòng, đổi trần ở contract `30-templates`) và giữ nguyên mục `### Model and session routing`. Phần part 03 của request này chạm hai file đó chỉ ở nhóm N10 (xoá 2 dòng con trỏ catalog ở mục Command routing, `:141-142`) và N11 (sửa một dòng ở mục Workflow defaults, `:152`), không đụng Safety, Comments, Testing hay bảng routing; N10 chỉ làm file ngắn đi. Request này merge trước theo thứ tự họ đã chốt, nếu người duyệt G3 không đổi.
