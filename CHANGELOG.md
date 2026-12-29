# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Cấu hình aip-gate theo tầng (`docs/requests/2026-12-18-aip-gate-layered`): file global `<home>/.claude/aip-gate.json` và khoá `scopes` theo thư mục tuyệt đối, để khai quyền cho một thư mục chứa nhiều repo mà không cần file trong thư mục cha. Thứ tự tầng, bảng gộp và mô hình tin cậy ở `docs/aip-gate.md`. `aip permissions status` in khối `Gate hiệu lực tại`, `aip mode status` nêu nguồn mode từ scope, và `allowEnvFiles` của lệnh Bash/PowerShell được tra theo thư mục của từng file bí mật. File global không nhận `mode` ở cấp cao nhất; `confined` và `open` chỉ đặt được trong scope hoặc file project.

- Giảm token cho chính aip (`docs/requests/2026-12-17-token-diet`): (1) bàn giao phiên tự động: lệnh `aip handoff [--request <slug>] [--print] [--force]` và hook `Stop`/`PostToolUse` ghi bản nháp `.aip/runs/<request>/handoff.md` (≤ 3.000 ký tự, chỉ từ ledger và git, không có nội dung hội thoại) khi context chạm `handoffAutoTokens` (mặc định 250.000, chọn theo mô phỏng ở `design.md` [Inference]); khoá `handoffAuto`, `handoffAutoTokens`; `aip statusline` thêm `aip handoff` vào câu nhắc. (2) Guard `Agent` (`core/hooks/scripts/guard-agent.mjs`, khoá `agentModelGuard` `once`|`deny`|`off`, `agentModelTypes`): lần đầu gọi `general-purpose` không `model` thì deny kèm lý do dặn gọi lại ngay với `model`; không bao giờ `ask`. (3) Công cụ đo: `aip stats --usage` có bảng Agent × model, tách tiền Anthropic khỏi model ngoài Anthropic (`totals.costAnthropicUsd`, `costOtherUsd`, `otherModels`) và `totals.firstTurn`; `scripts/floor-score.mjs` đo floor tĩnh của chữ nạp sẵn, khoá ở `test/floor/floor.lock.json` (tổng 68.242 → 46.350 ký tự, chỉ hạ); `scripts/skill-size.mjs` canh trần 12.000 ký tự của `SKILL.md` đã build, khoá ở `test/skill-size.lock.json` (18 file vượt trần → 9).

- Lệnh `aip sync` (`docs/requests/2026-12-17-aip-sync`): làm mới khối baseline trong `AGENTS.md` của mọi project đã `aip init` mà không phải vào từng project. `aip init` thành công thì ghi đường dẫn project vào sổ `~/.ai-engineering/projects.json` (file riêng, không vào `manifest.json`; lỗi ghi sổ chỉ là cảnh báo); `aip sync` đọc sổ rồi gọi lại `init` cho project có khối cũ, không tạo `CLAUDE.md`, không commit, không push, cuối lệnh in bảng từng project và repo cần commit. Bỏ qua và nêu lý do: `AGENTS.md`/`CLAUDE.md` chưa commit, thư mục không còn hoặc không phải repo git, marker hỏng, `AGENTS.md` là symlink/junction, hoặc không còn khối baseline. `--dry-run` chỉ xem, không ghi file nào (kể cả sổ); `--scan <thư mục cha>` nạp các project đã init từ trước khi có sổ (bỏ `node_modules`, `build`, `.git`, `.claude/worktrees`). Biến `$AIP_REGISTRY_FILE` đổi vị trí sổ; đặt `$AIE_INSTALL_ROOT` mà không có biến này thì sổ tắt, để test không đụng home thật.

- Chuẩn hoá khối `permissions` của `aip init --full` (`docs/requests/2026-12-16-permissions-standardization`; core 1.50.1): `core/permissions/policy.json` lên version 2 với nhóm `allow` gồm 8 lệnh chỉ đọc (`ls`, `cat`, `pwd`, `head`, `tail`, `grep`, `wc`, `git status`); `checkPolicy`, `buildClaudePermissions` và `syncSettings` còn nhận bốn khoá native (`additionalDirectories`, `blockWritesOutsideWorkingDirectories`, `blockReadsOutsideWorkingDirectories`, `sandbox`) khi một policy khai, nhưng policy mặc định không khai khoá nào. Thêm `aip permissions sync [--dry-run]` và `aip permissions status`; `aip mode` nhận diện bản aip sinh theo tập hợp; `guard-bash` hỏi hoặc chặn `aip permissions sync` do agent chạy. `--dry-run` chỉ hợp lệ với `aip permissions` (và `aip sync`), các lệnh khác trả exit 2. `sync` giữ rule policy mà người dùng đặt ở mảng chặt hơn (thứ tự `deny` > `ask` > `allow`) và chỉ gỡ khi mảng hiện tại lỏng hơn. [Unverified] Claude Code chưa được kiểm với bốn khoá native.

- Chế độ điều phối part (`docs/requests/2026-12-08-orchestrator-mode`; core 1.44.1): `plan-execution/references/orchestrator.md` mô tả phiên gốc chia part, giao worker, thu kết quả và chọn bước kế; `scripts/dispatch.mjs` có `plan`, `next`, `brief` (`--ci` thêm lệnh `claude -p` có `--max-turns`, `--max-budget-usd`, `--allowedTools`), `consume` (kiểm `agent_result`, dòng `aip-report` và diff so với `**Files:**`). `brainstorming` trỏ tới điều kiện và khối bàn giao (`references/orchestrator-handoff.md`) mà không thêm cổng duyệt. `plan-execution/SKILL.md` có mục "Chế độ điều phối part" trỏ tới giao thức, `task-loop.md` trỏ sang đó; pin `orchestrator-wiring` khoá các câu này (core 1.44.2).

- Đổi bộ `status` của dòng `aip-report` (core 1.44.1): `status=complete` thành `status=completed`, cùng bộ với `agent_result`. `result-check.mjs --line` từ chối `status=complete`; worker còn gửi giá trị cũ cần được giao lại. Ledger giữ `Part: complete`.

- Chuẩn hoá chuỗi đầu vào trong AC (`docs/requests/2026-11-12-ac-input-normalization`; core 1.43.4, engineering 2.19.1, backend 1.18.3, frontend 1.18.12): "Rà ca biên" của `clarify-core.md` thêm nhóm thứ 6 (cắt khoảng trắng, rỗng/thiếu khoá/`null`, đơn vị đếm độ dài, hoa/thường) và kích hoạt cả với trường chuỗi do bên ngoài nhập; `checklist.md` của `engineering-spec-writing` có mục chặn (ca không áp dụng ghi `N/A` kèm lý do), `elicitation.md` và template `requirement` nhắc thêm.
- Chế độ quyền `open` (`docs/requests/2026-11-19-permission-modes-standard`; core 1.35.0): không hỏi, không rào, chỉ còn chặn ghi file cấu hình quyền (`.claude/aip-gate.json`, `.claude/settings*.json`, `hooks/scope-lock.json` của plugin chỉ với công cụ file, và `aip mode` do agent chạy), `writeScope` và `mcpDeny`. Bật bằng `aip mode open`; cùng ba điều kiện hiệu lực với `confined` (`mode` trong file, `permission_mode` là `bypassPermissions`, file không bị git theo dõi). `session-start` thêm một dòng báo mode khi file xin `confined` hoặc `open`. Giới hạn đã biết (script do agent viết vẫn đổi được mode, `writeScope` chỉ chặn công cụ file) ghi ở `docs/aip-gate.md` và README.

- Reference MCP cho `backend-llm-integration` (`docs/requests/2026-11-16-mcp-advanced-topics`; backend 1.16.0): `references/mcp-llm.md` nói cách xử lý lời gọi LLM khi backend là server MCP theo spec 2026-07-28 (gọi thẳng nhà cung cấp thay cho sampling đã deprecated, sampling chỉ còn cho đối tác bản cũ, bảo mật tối thiểu cho server HTTP, nhận biết đối tác bản cũ hay mới); `description` của skill không đổi.

- Script đo hiệu năng frontend lưu trong `perf/` (`docs/requests/2026-11-13-frontend-perf-script`; frontend 1.17.1): `frontend-performance` chọn công cụ đo theo thứ tự (script đo có sẵn, Lighthouse đã cài, script mẫu Playwright `scripts/playwright-measure.mjs`, đề xuất Lighthouse và hỏi) thay vì đo bằng công cụ trình duyệt tương tác; script kiểm URL đầu vào và URL sau điều hướng ban đầu là host local và từ chối --runs < 3 (request tài nguyên con không bị chặn, residual risk), có một lần warm-up bỏ đi và throttle CPU mặc định 4×; output thô vào `perf/<phía>/results/` không commit; `frontend-init` thêm bước `.gitignore` (`.playwright-mcp/`, `perf/**/results/`, `dist/`, `node_modules/` khi tạo mới).

- Kiểm giao diện thật trong `workflow-feature` (`docs/requests/2026-11-13-frontend-ui-verify`; workflows 3.17.1, frontend 1.17.1): Bước 5 thêm lượt "Kiểm giao diện thật" chạy một lần sau mọi task, gọi `frontend-manual-check` ở chế độ nhúng (ảnh chụp trạng thái loading/rỗng/lỗi/thành công, đối chiếu mockup, focus sau thao tác đổi nội dung tại chỗ, thông báo lỗi sau khi tải lại), ghi `ui-check.md` cho Bước 6; `fidelity-checklist.md` đòi dẫn chứng cho mục "đã chạy thật", `review-dimensions.md` phủ focus rơi về `body` và vùng `role="alert"` bị gỡ cùng danh sách.

- Làm giàu bộ skill từ dữ liệu dùng thật (`docs/requests/2026-11-11-skill-enrichment-from-usage`; core 1.33.0, workflows 3.16.0, engineering 2.15.0, backend 1.15.0, frontend 1.16.0, data 1.8.0): `scripts/ledger-metrics.mjs` đo ledger (cờ `--anon`, số nền ẩn danh ở `baseline.json`); contract 57 giữ nội dung skill trung lập tên riêng; task cỡ Nhỏ chỉ review ở cuối nhánh (ADR-0005 Accepted); `model-routing.md` nêu vai phiên gốc/phiên con; `git-workflow` thêm luật commit chỉ-xoá; worktree dùng `isolation: worktree`; kiểm Files, cặp AC và docs-vs-code; checklist robustness cho backend; ba skill mới `engineering-api-research`, `backend-llm-integration`, `frontend-manual-check`; `data-db-migration` giữ số migration giữa các nhánh song song. Khoá routing đặt positive 69 / negative 94 trên dữ liệu viết mù (149/214 và 151/160).

- Thu hẹp bốn mảng học từ agent-skills (`docs/requests/2026-11-10-agent-skills-gap-closure`; core 1.32.2, backend 1.14.1, frontend 1.15.1, engineering 2.14.0, ops 2.1.0, data 1.7.0): `npm test` chấm routing tất định trên `description` của 50 skill/workflow published (`scripts/routing-score.mjs`, dữ liệu viết mù ở `test/routing/`, ngưỡng khoá positive 70%, negative 94%, `--lock` chỉ nâng) cùng ba case eval "phải im lặng"; mục "Kiểm nguồn" trong skill `principles` (`core/principles/source-check.md`), được `backend-implement`, `frontend-implement`, `frontend-data-integration` trỏ ở bước 0; template `quality-bar` và `review-package.mjs` liệt kê khi `project-knowledge/quality-bar.md` bị nới; bảng "Dấu hiệu đang tự biện minh" cho 8 skill review, refactor, quality gate, deploy, migration, git.

- Bổ sung lớp kỷ luật hành vi (`docs/requests/2026-10-29-superpowers-gap-closure`): skill `core:using-aip` (gọi skill trước khi hành động), `core:git-worktree` (tạo, merge, dọn worktree theo baseline), `engineering-tdd`, `engineering-debugging`; chế độ inline của `plan-execution` (`references/inline.md`, `ledger.mjs` từ chối dòng inline thiếu `tests: <lệnh> exit 0`); ba case eval mới (chưa chạy thật).

- `aip statusline`: statusLine command for Claude Code. Reads the session JSON from stdin and prints one line with model, context % (warns at `--soft` 40 and urgently at `--hard` 60, the baseline's session-rotation thresholds), minutes of prompt cache left, session cost and the 5-hour rate limit; uses only fields Claude Code already sends, never the transcript, and always exits 0 on bad input. [Unverified] not yet observed in a live session.

### Changed

- Giảm chữ nạp sẵn và thân skill (`docs/requests/2026-12-17-token-diet`): `CLAUDE.md` của repo 24.078 → 5.743 ký tự (mục Architecture chuyển nguyên văn sang `docs/architecture.md`); tổng `description` 55 skill xuất bản 21.967 → 18.430 ký tự (rút phần "Không dùng khi" về cặp nhầm nhất và cụm routable thừa, giữ `→ <id>`; routing vẫn 196/234 và 160/168, `rank1.lock.json` không đổi); 8 skill đích (`workflow-*`, `plan-execution`, `artifact-templates`, `brainstorming`) chia chi tiết sang `references/` và `SKILL.md` ≤ 12.000 ký tự; `task-loop.md` 42.156 ký tự chia thành bốn file (`task-loop*.md`, mỗi file ≤ 24.000), `plan-execution` chỉ đọc phần của bước đang làm. Token suy từ ký tự là [Inference]; chưa có số `aip stats --usage` của phiên sau merge nên chưa đo được mức giảm chi phí thật.

- Phiên gốc mặc định Sonnet (`docs/requests/2026-12-17-token-diet`): hàng "Root orchestration session" của bảng tầng model đổi sang `sonnet` (thiết kế, review toàn nhánh, review bảo mật, debug khó → phiên `opus` mở mới); `session-start` thêm một dòng nhắc khi phiên mở bằng Opus (khoá `modelHint`, tắt bằng `false`); `aip init --full` ghi `"model": "sonnet"` vào `.claude/settings.json` mới tạo. Hiệu lực của khoá `model` trong app desktop là [Unverified].

- Template `CLAUDE.md` của `aip init` (`docs/requests/2026-12-15-claude-md-template-slots`; backend 1.21.3, frontend 1.19.4, engineering 2.21.4): thêm mục `## Bản đồ code`, `## Không sửa` (đường dẫn được bảo vệ mà rule 1 của baseline trỏ tới) và mở rộng `## Lệnh` (runtime, cài, chạy dev, chạy một test, test bị ảnh hưởng); gộp `## Đặt chỉ dẫn ở đâu` vào `## Bảo trì` (2 bullet). Vẫn ≤ 35 dòng; trần ký tự tổ hợp baseline + template nâng 13.000 → 13.500. Project đã init không tự nhận bản mới vì `aip init` không ghi đè `CLAUDE.md` có sẵn. Sửa hai câu còn trỏ "mục Onboarding" đã bị xoá khỏi `CLAUDE.md` (README template, `engineering-codebase-onboarding`).

- **BREAKING** — Chuẩn hoá ba chế độ quyền `guarded`/`confined`/`open` (`docs/requests/2026-11-19-permission-modes-standard`; core 1.35.0): `confined` (tên cũ `full`) không bao giờ hỏi nữa; mọi nhánh từng `ask` (push nhánh bảo vệ theo `fullKeep`, ghi `.claude/aip-gate.json` hoặc `settings*.json`, đường dẫn chưa giải được, đọc ngoài root, file bí mật ngoài root, lệnh quá 1000 đoạn, lỗi nội bộ) nay là `deny` kèm câu `Mở:` nêu cách mở (bỏ `push` khỏi `fullKeep`, cấp `fullRoots`/`fullReadRoots`/`fullPaths`, tự làm, hoặc `aip mode open`). Phiên có người canh mất khả năng bấm cho phép ở các nhánh đó; ai cần hỏi thì dùng `guarded`. `aip mode status` in tên mới (`guarded`/`confined`/`open`) thay cho `ask`/`full`, kèm dòng `Ý nghĩa:`; script đọc đầu ra cũ phải đổi. Giá trị `ask`/`full` trong `aip-gate.json` và lệnh `aip mode ask|full` vẫn chạy như bí danh của `guarded`/`confined` nên file cũ không rơi về `guarded` âm thầm; `aip mode` luôn ghi tên mới. `aip mode <đổi mode>` do agent chạy tính là ghi file cấu hình: `ask` ở `guarded`, `deny` ở `confined` và `open`.

- Popup hỏi của hook chỉ nêu việc đang làm và nhánh hoặc đường dẫn bị đụng (`docs/requests/2026-11-16-hook-popup-short`; core 1.34.3): reason `ask` của `guard-bash` và `guard-files` là một câu ngắn nêu việc kèm token khi có (câu full không bypass có thêm câu thứ hai `Đổi: aip mode ask`), bỏ câu khuyên, "vì sao hỏi" và "cho phép thì sao"; dòng `Lệnh gồm` tối đa 3 bước, đường dẫn trong bước giữ 40 ký tự cuối; `deny` và `DENY_COMMIT` không đổi; `summarize` nhận tham số `max` cho test (spec `hooks-gates/R21`).

- Câu `deny` ngoài root của `guard-bash`/`guard-files` liệt kê root có quyền đang thiếu (`docs/requests/2026-11-16-hook-roots-list`; core 1.34.4): chế độ `full` thêm một dòng `Được ghi: …` hoặc `Được xoá: …` (tối đa 6 mục rồi `… và N mục khác`, bỏ root chỉ-đọc và glob) để agent biết làm ở đâu; câu do helper chung `denyOutsideText` ở `gate-config.mjs` dựng, nên hai hook dùng cùng một chữ (spec `hooks-gates/R21`, `R24`).

- Bổ sung phần còn hở sau đợt học từ agent-skills (core 1.31.0): mục `## Dấu hiệu nới kiểm` của `review-package.mjs` còn bắt ngưỡng số bị nới trong cùng khối thay đổi (coverage/`fail_under`/`<minimum>`/`lines`… bị hạ, `--max-warnings`/`max-complexity`… bị nâng; khoá phải đi liền con số, bỏ qua file `.md`), task-review xét các dòng đó như test bị skip; `npm test` in `[warn]` (không fail) cho SKILL.md có thân quá 300 dòng, trần lỗi 500 giữ nguyên.

- Học từ addyosmani/agent-skills (core 1.29.0, engineering 2.12.3, backend 1.13.11, frontend 1.14.18, ops 2.0.6): `review-package.mjs` thêm mục `## Dấu hiệu nới kiểm` liệt kê dòng thêm mới có skip test hoặc tắt cảnh báo (`@Disabled`, `pytest.skip`, `xfail`, `it.only`, `NOSONAR`, `noqa`, `@ts-ignore`…), task-review xếp dòng không có lý do là `major`; `checkSkillBody` báo lỗi khi thân SKILL.md quá 500 dòng; bảng "Dấu hiệu đang tự biện minh" cho `plan-execution`, `backend-fix`, `frontend-fix`, `engineering-spec-writing`, `engineering-plan-writing`; `engineering-spec-writing` hỏi gom một thẻ mỗi lượt như `brainstorming` và `workflow-feature` Bước 2 (trước đó ghi "một câu mỗi tin nhắn", ngược hai nơi kia); `ops-deploy-release` kết thúc checklist bằng đề xuất GO/NO-GO có rollback plan bắt buộc, flag mới cần owner và hạn gỡ; review-dimensions backend/frontend thêm mục "Cỡ thay đổi" (khoảng 300 dòng → `minor` gợi ý tách, khoảng 1000 dòng → ghi phần chưa soát), `git-workflow` bước 2 xét tách commit từ khoảng 300 dòng logic.

- Follow-up kỷ luật phạm vi (core 1.26.7, engineering 2.10.9, workflows 3.14.9): `check-request.mjs --base <ref>` giới hạn W7 vào dòng test thêm từ ref và file chưa track, `finish.md`/`workflow-feature` Bước 7 luôn chạy kèm `--base <nhánh gốc>`; eval `brainstorm-reads-code-first` đòi mặc định ca biên dẫn `cart.mjs:<dòng>` ở thẻ hỏi đầu (2026-11-02: có plugin 1/1, không plugin 0/1); `clarify-core.md` đọc thêm file nhỏ chưa đọc khi rà ca biên; `task-loop.md` nêu số đếm review chỉ tính finding trong phạm vi và "Nhận review" áp cho re-review; trần `minor` ở final-review/quality-auditor nhường quy tắc vi phạm AC; `ask-user.md` quy tắc 5 đòi viết rõ cho merge và duyệt G3; grader `src` không còn khớp nhầm `docs/src-notes.md`.
- Kỷ luật phạm vi (`docs/requests/2026-11-02-aip-scope-discipline`; core 1.26.6, engineering 2.10.8, workflows 3.14.8, backend 1.13.6, frontend 1.14.13): `check-request.mjs` cảnh báo W22 khi khối `calc: <biểu thức> = <kết quả>` của AC tính ra khác số ghi; spec-writing đòi AC có kết quả số kèm `calc:` thay cho tự nhẩm, builder check chạy `check-request.mjs` và coi tính năng cắt bớt là câu hỏi của người dùng; `clarify-core.md` thêm "Rà ca biên" (5 nhóm, mặc định dẫn `file:line` của code đã đọc); `plan-execution` thêm "Nhận review" (trong phạm vi → sửa; ngoài AC không đổi hành vi → hoãn; ngoài AC đổi hành vi → thẻ G3, "làm" thành follow-up) và `core/principles/trust-boundary.md`; ba eval case mới; `ask-user.md` quy tắc 5 làm theo câu trả lời tự viết ("Other") rõ nghĩa như một lựa chọn, chỉ hỏi lại câu mơ hồ (`abacac8`).
- Sửa 10 phát hiện từ lượt eval + E2E 2026-11-02 (core 1.26.4, workflows 3.14.6, engineering 2.10.6): `workflow-feature` Bước 1 không chặn làm rõ khi session không có shell (baseline `not_run`, đo trước Bước 5); review từng task xếp vi phạm AC/tiêu chí đã duyệt là `major` trở lên; lần sửa sau review cuối chạy `sonnet`; `brainstorming` tự đọc code nhỏ trong repo trước khi hỏi; `aip status` coi G1 xong khi G2/G3 đã xong; README nêu mẫu `allowedTools` cho script skill; `gate-stop` bỏ qua file ngoài cwd và gốc git (script tạm); spec-writing yêu cầu tự tính lại ví dụ số trong AC; grader `finding-label` nhận nhãn tiếng Việt, `clarify-or-propose` theo thẻ gom câu hỏi.

- Hook `session-start` (core 1.19) nay mặc định chèn một đoạn bootstrap khoảng 480 ký tự trỏ tới `using-aip` mỗi lần `startup`/`clear`/`compact`, tính vào ngân sách 9.000 ký tự; tắt bằng `{"bootstrapInject": false}` trong `.claude/aip-gate.json`.
- Làm rõ yêu cầu chuyển về session chính (engineering 2.3.0): `engineering-spec-writing` hỏi từng câu, playback từng phần, đề xuất 2–3 hướng kèm khuyến nghị và đánh đổi, xếp cỡ việc (việc rõ và nhỏ, thay đổi nhỏ, dự án) và chạy builder check một lần trước checkpoint. Khi người dùng bỏ qua làm rõ, agent tự chọn hướng và ghi đó là quyết định của agent. `engineering-spec-analyst` chỉ ghi tài liệu, không hỏi người dùng.
- `workflow-feature` (workflows 3.4.0) thêm Bước 2 Làm rõ & cỡ việc, Bước 3 Tài liệu và Bước 4 Plan trước khi implement; ba bước mới có checkpoint người duyệt. Đây là trạng thái trung gian; các bước sau đã được thay bằng Bước 5 Vòng task, Bước 6 Review cuối, Bước 7 Kết thúc nhánh (tổng 7 bước, xem mục `plan-execution` bên dưới).
- `check-request.mjs` skips W10 for request folders dated before 2026-10-21 (`SPEC_SINCE`) and for folders without a date prefix, so
  `--strict` in CI no longer fails on request folders written before living specs (core 1.12.1). W11-W14 still run on any design that lists impact entries.
- `aip init --full` omits the `.env` (`secrets`) rules from the generated `.claude/settings.json` when `.claude/aip-gate.json` has
  `allowEnvFiles: true` (strict `true`, checked once at generation; policy groups gain an optional `omitWhen: "allowEnvFiles"`).
- Claude Code projects now get a generated `.claude/settings.json` (permissions only) on `aip init --full`, and only when the
  file is absent; an existing file is never modified and `aip init` warns with the path of the policy file (`core/permissions/policy.json`).
- Living-spec review fixes (core 1.10.1; backend 1.8.17 and frontend 1.10.16 re-bumped for the baseline text): W13 now resolves the specs folder next to the request folder (nested layouts such
  as `repo/pkg/docs/...` no longer report a false W13), reports W13 once per capability, `R01` is flagged as W14, and a
  backtick-wrapped capability name in `## Ảnh hưởng spec` is accepted. The baseline documents the `## Ảnh hưởng spec`
  section. W10 applies only to request folders named `<yyyy-mm-dd>-<slug>` dated 2026-10-21 or later; older or undated folders have no such section and are skipped.

### Added

- Giai đoạn P5 của workflow tự đủ — ghi quyết định và spec sống (chỉ tài liệu, không đổi nội dung chiếu ra):
  - ADR-0004 (`Proposed`, chủ repo chốt) ghi việc workflow aip thay superpowers làm quy trình chính và đảo quyết định cũ của `docs/requests/2026-10-22-parallel-agents/design.md`.
  - Spec sống: `workflows` đổi R3 (bộ đếm vòng sửa riêng của vòng task) và thêm R7–R10; `artifact-templates` đổi R4 và thêm R9 (`**Kind:**`, W17/W18); `baseline` đổi R2, R3 và thêm R8; `hooks-gates` thêm R11 (`session-start` nạp ledger, khoá `ledgerInject`, chung ngân sách 9000 ký tự với handoff).
  - README, README_VI và CLAUDE.md nhắc `plan-execution`, ledger/`ledgerInject`, luồng 7 bước của `workflow-feature` và mã cảnh báo W1–W18.
- Giai đoạn P4 của workflow tự đủ — vòng lặp có giới hạn, review correctness và baseline build/test (backend 1.11.0; frontend 1.13.0; workflows 3.7.0):
  - `workflow-security-review` Bước 9 (re-scan) thêm `backend-reviewer` ∥ `frontend-reviewer` (chỉ phía có sửa) review correctness song song với `engineering-quality-auditor`; gate thêm 0 finding `blocker` từ reviewer, blocker của reviewer quay lại Bước 8.
  - `workflow-performance` thêm Bước 1 "Baseline build/test": session chính chạy build + test vùng sẽ đụng và ghi số mốc (lệnh, exit code, pass/fail); đỏ thì dừng `blocked` và đề xuất `workflow-bugfix`. Các bước sau dịch sang 2–8; bước đo hiệu năng cũ đổi tên "Baseline hiệu năng" (Bước 3); Gate Bước 5 Tối ưu so với số mốc Bước 1.
  - Mọi vòng sửa/đo lại trong thân và bảng lỗi của workflow có giới hạn "tối đa N rồi hỏi người dùng" thay vì lặp tới khi xanh; contract test AC6.1 kiểm mọi workflow.
  - `workflow-security-review` Bước 8 và `workflow-performance` Bước 5 tách hai loại `blocked` của fixer: hết phạm vi file (người dùng mở rộng danh sách rồi gọi lại) và đã thất bại lần sửa thứ 3 (`ask_user` kèm lý do từng lần); bản sửa hỏng phải revert trước khi thử lại.
  - `workflow-orchestrator` bỏ dòng Supervisor, cột `Nối tiếp` và logic chuỗi workflow, vì Registry không có cặp nào; `cli/lib/workflows.mjs`: `parseRegistry` bỏ trường `next`, `missingAnchors` miễn neo Supervisor cho orchestrator.
- Giai đoạn P3 của workflow tự đủ — điều tra và sửa lỗi có kỷ luật (backend 1.10.0; frontend 1.12.0; workflows 3.6.0):
  - `workflow-bugfix` Bước 3 thử viết script hoặc test tự động ít nhất một lần trước khi chấp nhận tái hiện thủ công; lý do không viết được phải đi kèm evidence. Bug race/timing dùng test chờ theo điều kiện, không sleep cứng, không nới timeout.
  - Bước 4 xem thay đổi gần đây của vùng nghi ngờ và so với code tương tự đang đúng; log tạm chỉ được chèn sau khi ghi mốc `git status --porcelain`, và phải gỡ hết trước Bước 5.
  - Bước 5 phát biểu giả thuyết "X là nguyên nhân vì Y" kèm cách kiểm, truy ngược tới nguồn thay vì dừng ở chỗ lỗi nổ, rồi đối chiếu lý do đỏ của test với root cause; test đỏ lệch root cause quay lại Bước 3.
  - Bước 6 có bộ đếm tổng 3 lần sửa thất bại qua mọi cạnh: đủ 3 lần thì dừng `ask_user` với câu hỏi kiến trúc, không thử lần 4. Bản sửa hỏng được revert trước khi thử lại, và session chính tự chạy lại oracle rồi ghi exit code thay vì chỉ tin báo cáo của fixer.
  - `backend-fix`, `frontend-fix` và agent `backend-fixer`, `frontend-fixer`: mỗi lượt chỉ áp một thay đổi gắn với một giả thuyết (chế độ `performance` là một thay đổi tối ưu mỗi lượt). Chỉ revert phần thay đổi của bản sửa hỏng, không `git reset --hard`; báo số lần thử và giả thuyết của từng lần; trả `blocked` ở lần thất bại thứ 3.
  - Pin test `test/content/31-workflow-self-sufficient.pin.mjs` ghim các quy tắc trên.
- Giai đoạn P2 của workflow tự đủ — vòng task (core 1.16.0; backend 1.9.0; frontend 1.11.0; engineering 2.4.0; workflows 3.5.0):
  - Skill core mới `plan-execution`: giao thức vòng task (brief, giao agent theo `kind`, review từng task kèm `spec_verdict`, sửa tối đa 3 vòng với vòng 3 chạy opus, `Ruling:`, ledger, review cuối, kết thúc nhánh với 3 lựa chọn) cùng 3 script Node `task-brief`, `review-package`, `ledger`.
  - Contract đầu ra của agent mở rộng: `tdd`, `spec_verdict`, `rulings` và re-review có phạm vi.
  - `backend-implementer` tự làm TDD; `backend-test-writer` có luật chất lượng test. Reviewer có 3 chế độ review.
  - `git-workflow`: commit theo task và hỏi trước khi dùng worktree.
  - `workflow-feature`: Bước 5 Vòng task, Bước 6 Review cuối, Bước 7 Kết thúc nhánh; feature backend do `backend-implementer` làm cả test, `backend-test-writer` còn dùng ở bugfix và security-review.
  - Hook `session-start` nạp ledger `docs/requests/*/.sdd/progress.md` (tối đa 2000 ký tự, chung ngân sách 9000 ký tự với handoff); khoá `ledgerInject: false` trong `.claude/aip-gate.json` để tắt.
- Giai đoạn P1 của workflow tự đủ (core 1.15.0; engineering 2.3.0; workflows 3.4.0): `check-request.mjs` thêm W17 (Task trong `plan.md` thiếu dòng `**Kind:**`) và W18 (Kind ngoài tập `BE|FE-UI|FE-INT|E2E|DB|CT|DOCS|TOOLING`); `plan.template.md` có dòng `**Kind:**` cho mỗi task.
- Skill mới `engineering-plan-writing` (engineering 2.3.0): lập `plan.md` thực thi từ design đã duyệt (bản đồ file, task theo kind, Interfaces, Global Constraints, Review Focus), tự soát rồi chạy `check-request.mjs`.
- Agent permissions and MCP gate (core 1.11.1; backend 1.8.18 and frontend 1.10.17 bumped because their `backend-init`/`frontend-init`
  skills embed only the projected AGENTS baseline `AGENTS.template.md`): permission policy `core/permissions/policy.json` (groups `secrets` deny, `git_push`,
  `network`, `production_deploy` ask; Claude-only), `aip init --full` writes `.claude/settings.json` from it only when missing,
  a `guard-mcp` PreToolUse hook with `mcpAllow`/`mcpDeny` in `.claude/aip-gate.json` (deny wins, fail-open, plugin servers as
  `plugin:<plugin>:<server>`), an `Agents in CI` section in the AGENTS baseline, README EN/VI sections for the CI recipe,
  permission policy and MCP gate, and the first living spec `docs/specs/hooks-gates/spec.md` (R1-R3). The `secrets` rules are `Read(.env)`, `Read(.env.local)`, `Read(.env.production)`, `Read(.env.development)` (bare names match at any
  depth; `.env.example`/`.sample`/`.template` stay readable). `guard-mcp` trims list entries. In plugin mode a new PreToolUse entry runs a small
  Node script (about 0.2 s) for every `mcp__*` tool call, even with no config.

- Living specs per capability (core 1.10.0; backend 1.8.16 and frontend 1.10.15 bumped because they embed the projected
  baseline and the init templates `_TEMPLATE/design.md` and `docs/specs/_TEMPLATE.md`): a `spec` template under `artifact-templates` (`docs/specs/<capability>/spec.md`, requirement
  IDs `<capability>/R<n>`, history table), `aip init --full` writes `docs/specs/_TEMPLATE.md`, and the design template
  gains a `## Ảnh hưởng spec` section. `check-request.mjs` adds warnings W10-W14 (missing impact section, unknown
  capability, unmatched requirement ID, spec unchanged since base, malformed spec) and `--base <ref>` for W13. The AGENTS
  baseline gets a spec-merge step before `finishing-a-development-branch`; `docs/specs/README.md` lists the 7 aip
  capabilities (no `spec.md` yet).

- Long-session context support (core 1.9.0): a handoff template under `artifact-templates`, a `SessionStart` hook
  (`session-start`) that injects the newest usable `handoff.md` on `startup`/`clear`/`compact` and warns on `resume`/`fork`
  of a cold session (config keys `handoffInject`, `resumeWarn`, `handoffPath`, `handoffMaxAgeHours`), `aip stats
  [--session <path>] [--json]` to measure context size from Claude Code transcripts, and long-session rules in the
  AGENTS baseline. README documents the `autoCompactWindow` trade-off; aip does not write user settings.

- `core/artifact-templates` skill is the single source of artifact templates, with 9 templates (workflow, skill,
  agent, requirement, design, plan, task, adr, project-knowledge). `SKILL.md` is the index (type, template,
  validator, sources); each template starts with an `artifact-template` header block. Validators that live only in
  this repo are marked as such, and the skill falls back to a manual check when they are absent. The skill is part
  of the Cowork pack (`plugins/_cowork.json`) because `engineering-task-breakdown` and the ADR/spec skills point to it.

- `core/git-release` skill runs Gitflow release and hotfix locally: `release start|finish`, `hotfix start|finish`,
  semver from Conventional Commits (`scripts/next-version.mjs`, picks the highest semver tag so a tag on the
  production merge commit is found from `develop`), branch roles confirmed at every `start`, promotion through
  `staging` before `main`, annotated tag on the last stage, merge-back, Java/Python/Node version files,
  `-SNAPSHOT`/`.devN` handling, optional GitHub Release. Every push waits for confirmation.
  `project-knowledge/release-policy.md` holds per-project defaults and a business-rules table.

- AGENTS baseline overrides the docs location: specs and plans go to `docs/requests/<yyyy-mm-dd>-<slug>/`
  (`requirement.md`, `design.md`, `plan.md`) instead of the superpowers default `docs/superpowers/`, with resume
  rules for long work. A project `docs/requests/_TEMPLATE/` is used only when it has `design.md`; otherwise the
  `artifact-templates` templates apply. Core 1.7.0.
- `core/artifact-templates/scripts/check-request.mjs <dir>` warns when a request folder drifts from the standard
  (one `WARN <file>:<line> [<code>] <message>` per line, last line `<n> cảnh báo`; exit 2 on bad arguments).
  It is the validator for the requirement, design and plan templates; sample ACs inside code fences are ignored.
- Acceptance criteria carry IDs (`AC<n>.<m>`, Given/When/Then); `engineering-spec-writing` writes them and
  `engineering-task-breakdown` reuses the existing IDs. Each plan task records `**Phủ AC:**`. Engineering 2.2.0.
- `workflow-feature`, `workflow-bugfix` and the orchestrator route to the superpowers flow
  (`brainstorming` → `writing-plans` → `subagent-driven-development`) when superpowers is installed; the two
  workflows run only when it is not. Workflows 3.1.0.
- Final-review fixes for the docs standard: the orchestrator now has a "run directly by skill" row that routes
  feature/bugfix requests to `superpowers:brainstorming` before the Registry (installed = the skill is in the
  session's available skills; the user can still name a workflow explicitly). The baseline states the AC format
  that `check-request.mjs` reads (heading `Tiêu chí chấp nhận`, `requirement.md` else `design.md`, bullet
  `- [ ] **AC<n>.<m>** — …`, plan line `**Phủ AC:**`) with the invocation, and how to refresh an old
  `_TEMPLATE` (delete it and re-run `aip init --full`); a legacy `_TEMPLATE` may still serve `requirement.md`
  while `design.md`/`plan.md` follow the core templates, in the baseline and in `engineering-spec-writing`.
  `design.template.md` gains a `Không đổi (bugfix)` section; `workflow-bugfix` starts investigation with
  `superpowers:systematic-debugging` when available. Core 1.7.1, Engineering 2.2.1, Workflows 3.1.1.
- Backend 1.8.8 and Frontend 1.10.7 are patch bumps only: the `*-init` skills ship `AGENTS.template.md`, so the
  baseline change above changes their projected content.

- `aip init [--full]` scaffolds agent instruction files in the current folder for any project type: `AGENTS.md`
  (baseline from `core/agents/AGENTS.template.md`) and `CLAUDE.md` importing `@AGENTS.md`
  (`templates/init-minimal/`). `--full` copies `templates/init/` instead. Existing files are never overwritten;
  an existing `CLAUDE.md` without the import gets a warning. It installs no skills and rejects `-g`. The wizard
  menu (`aip`) offers `init` first, asks minimal or full, then confirms.

- Frontmatter parser reads inline lists `[a, b]`, block lists (indented or at column 0), one-level maps and
  `true`/`false`/`null`; a stray top-level line is an error. The loader fails loud on a frontmatter key outside
  `SOURCE_KEYS` (message names file and key) and the emitter writes lists/maps and quotes strings that look like
  booleans, numbers or `null`.
- Skill frontmatter keys are projected per provider (`SKILL_PASSTHROUGH` with type checks, `PROVIDER_SKILL_KEYS`:
  Claude all, Cursor `paths`/`disable-model-invocation`/`metadata`, Codex none); the Cowork pack keeps only
  `name` + `description`. A value starting with `[` that is not a list (e.g. an unquoted `argument-hint: [PR]`)
  is rejected by the loader.
- The 4 `*-init` skills carry `disable-model-invocation: true`; the generated principles skills carry
  `user-invocable: false` (Claude only); `argument-hint` on 9 skills and 12 workflows.
- Agent keys `tools`, `maxTurns`, `isolation` (validated by `checkAgentTools`). The 5 read-only agents have a
  `tools` allowlist (reviewers/auditor: `Read, Grep, Glob, Bash, Skill`; the 2 ops agents without `Bash`:
  `Read, Grep, Glob, Skill`) and every Claude agent preloads its primary (first) skill through `skills:`.
  `permissionMode` is deliberately not supported (Claude ignores it for plugin agents).
- Workflows with risk `high`/`critical` (db-change, incident, release, security-review) open with a
  start-confirmation gate (`⏸`) in the Claude and Codex preambles; 9 workflow descriptions were rewritten to the
  description template (`test/fixtures/workflow-not-for-ids.json`).
- Rare workflow branches moved to `workflows/<slug>/references/*.md` (12 files across 9 workflows) and 9
  Evidence lines trimmed; the contract checks both directions (pointer → file, file → pointer). The 13
  `WORKFLOW.md` files shrank from 201,722 to 194,572 bytes (-3.54 %; the 10 % target of the plan was not reached).
- Draft skills (and the agents that use them) build to `build/claude/drafts/<plugin>/…` and the marketplace
  only sees published ones; `node cli/build.mjs --include-draft` keeps the previous single layout, and skills-mode
  install reads both locations. Upgrade note: an existing skills-mode install of a draft skill points into
  `build/claude/plugins/data/skills/…`, which a rebuild removes — run `aip update` (or reinstall) to re-link.
  Plugin mode drops draft skills: `--as-plugin` and `aip update` on a plugin-mode `data` install no longer contain
  the 4 `data-oltp-*`/`data-olap-*` skills (aip warns); use skills mode to keep them.
- Claude `plugin.json` gains `homepage`/`repository`/`license` (from `plugins/_marketplace.json`) and a
  per-plugin `keywords` list (from the manifest); manifest descriptions are at most 500 characters and name every
  published skill.
- AGENTS baseline: new **Testing** section (one behavior — one test at the lowest layer, what not to
  write, protected tests, review findings on coverage stay Minor, run full suites of touched
  components + dependents once at the end). Projected into every project's `AGENTS.md`/`CLAUDE.md`.
- `npm run overlap` (`test/overlap.mjs`) prints skill/skill and workflow/workflow content-overlap
  ratios used to decide merges.

- Core hooks (`core/hooks/hooks.json` + `scripts/guard-bash.mjs`, `scripts/guard-files.mjs`, zero-dep Node): the
  Claude adapter projects `hooks/` into `build/claude/plugins/core/hooks/`. Plugin mode only: skills-mode installs no
  hooks (`${CLAUDE_PLUGIN_ROOT}` exists only for installed plugins), and the managed setting `allowManagedHooksOnly`
  disables plugin hooks that are not force-enabled. Rules (PreToolUse):
  H1 `ask` on `git push` to `main`/`master`/`dev`/`develop` and on force/delete/mirror/all/prune pushes
  (compound commands, `-C`, quoted refs and flag clusters are handled); H2 `deny` `git commit -m` with non-ASCII text
  (use `-F`, see `git-workflow`); H3 `deny` Read/Edit/Write/MultiEdit/NotebookEdit/Grep on secret files
  (`.env*`, `*.env`, `.envrc`, `*.pem`/`*.jks`/`*.keystore`/`*.p12`/`*.pfx`/`*.key`/`*.ppk`/`*.p8`, private keys `id_rsa`/`id_dsa`/`id_ecdsa`/`id_ed25519`
  (also `_sk` and any non-`.pub` suffix), `credentials`, `credentials.json`/`.yml`/`.yaml` only; `.env.example`/`.sample`/`.template`
  and `*.pub` stay allowed) and `ask` when a Bash command names
  one; H5 write-scope lock (below). Scripts fail open on internal errors (exit 0, no decision); when Bash parsing is
  unreliable `guard-bash` falls toward `ask` (not `guard-files`). H4 (block Bash for ops agents) was dropped: the ops agents have no Bash.
  This is a regex gate, not a sandbox (see the README "Hooks" section for residual risk).
- Agent key `writeScope` (list of globs, `mode: write` only; matched against the path relative to the git root, `/`
  separators, `*` and `**` supported, not starting with `./` `/` `..`, no `\`, `{`, `?`). The Claude adapter collects it
  into the generated `hooks/scope-lock.json` of `core`; `guard-files` denies Edit/Write/MultiEdit/NotebookEdit outside the
  scope for that agent (including `../x`). Set on 5 agents: `engineering-release-scribe`, `engineering-spec-analyst`,
  `backend-test-writer`, `frontend-test-writer`, `frontend-e2e-test-writer`. The main session and agents without
  `writeScope` are not locked, and an agent that has Bash can still write elsewhere.
- `evals/<plugin>/` (repo level, not shipped in plugins or npm): 3 `claude plugin eval` cases —
  `engineering/spec-writing-routes`, `backend/code-review-readonly`, `workflows/bugfix-routes` — checked
  structurally by `test/contract/95-evals.contract.mjs` in `npm test`. Running them is manual
  (`aip install --provider claude --as-plugin --plugin <id> -g`, then
  `claude plugin eval <id>@ai-engineering-platform --eval-dir evals/<id> --ablation none …`), costs model usage
  on your account and is not part of `npm test` or CI. [Unverified] never run end to end; the first-run checklist
  is in `evals/README.md`.
- `node cli/dist.mjs [--dry-run]` builds a local `dist` branch holding `build/claude` (without `drafts/`) so the
  marketplace can be added with `claude plugin marketplace add <owner>/<repo>@dist`. It never pushes. Requires git >= 2.42
  (`git worktree add --orphan`).
- Hook fixes from the final review: the `guard-bash` matcher is now `Bash|PowerShell` (PowerShell 5.1 was bypassing H1/H2/H3);
  H1 tracks `cd`/`chdir`/`pushd`/`Set-Location`/`sl` between segments and resolves the branch of the target
  directory (unresolvable targets ask for a push with no refspec/`HEAD`/`@`); H5 anchors the write scope to the git root
  of the target file instead of the session cwd. README "Hooks" lists the extra false positives and residual risks
  (PowerShell parsing, Grep on a directory, H5 outside a git repo, `bypassPermissions` [Unverified], about 0.2 s per call on Windows).
- Hook residual fixes (core 1.4.2): for the PowerShell tool `guard-bash` joins backtick line continuations and strips backtick
  escapes before parsing, so a push split by a backtick-newline or written as ``ma`in`` is asked like `git push origin main` (the
  README no longer claims a backtick "fails toward ask"); the `cd` tracker also knows `Push-Location` and skips a `--`
  argument (`cd -- repo && git push`); `popd`/`Pop-Location` count as an unresolvable target, and after `||` or `|` a previous
  `cd` is no longer trusted (`cd repo || git push` asks when it pushes with no refspec/`HEAD`/`@`). Covered in `test/contract/90-hooks.contract.mjs`.
- Skills-mode Claude install warns when the same plugin is already installed in plugin mode (every skill would
  appear twice).

### Changed

- `aip init --full` and the `*-init` skills (backend, frontend, data) read `project-knowledge/`,
  `docs/requests/_TEMPLATE/` and `docs/decisions/_TEMPLATE.md` from `core/artifact-templates` instead of keeping
  their own copies under `templates/init`.
- The ADR template follows MADR 4.0 in Vietnamese (status, date, deciders, context, decision drivers, options,
  outcome with consequences and confirmation, pros and cons per option) instead of Nygard; `engineering-adr`, the
  example ADRs and the 9 architecture templates were updated to match.
- The shared `tasks.md` template of `engineering-task-breakdown` moved to `core/artifact-templates`
  (`task.template.md`); the BE/FE task templates stay in the skill.
- Existing projects: `_TEMPLATE` files created by an older `aip init --full` (old-style ADR, Phase-style
  `plan.md`) are kept because `init` never overwrites. `engineering-adr` and `engineering-spec-writing` follow the
  project's own `_TEMPLATE`, report where it differs from the core template and suggest updating it.

- Codex skills now install to `<root>/.agents/skills/` (global: `~/.agents/skills/`), the path the current Codex docs
  list; Codex agents stay in `.codex/agents/`. Upgrade note: run `aip update` (add `-g` for a global install) or reinstall — the install
  manifest removes the legacy `.codex/skills` copy; a copy that the manifest does not track must be removed by hand.
  [Inference] `.codex/skills` still loaded on Codex 0.147.0 in a local test, but it is no longer documented.
- The installer never overwrites or deletes a foreign regular file when placing skills; a foreign real directory is
  merged and its existing files are kept (skipped with a warning); a symlink/junction at the destination that the manifest
  does not track and that does not already point at the source is treated as foreign and skipped with a warning.
- Removed the dead `.mcp.json` branch from the Claude install layout; `hooks` are plugin-mode only.
- `backend-migrate-vault-consul` no longer reads secret values: the agent works from variable names (the user runs a
  names-only command), and backup/trim of `.env`, generation of `configs/` from `.env.bak` and seeding are commands the
  user runs (or the agent runs after explicit confirmation), never Read/Edit on `.env*`. Keeps the core H3 deny coherent with the skill.
- `backend-migrate-vault-consul` residual fixes (backend 1.7.3): the names-only inventory command now also prints a `CRED`/`-` flag
  per variable (embedded `://user:pw@` or `?password=`-style parameters; values are never printed and multi-line PEM continuation lines
  are skipped; bash `awk` and PowerShell variants) and `CRED` variables are classified SECRET; variables named like a URL/URI/DSN/connection
  string (`*_URL`, `*_URI`, `*_DSN`, `*CONNECTION*`, `*_CONN*`, `DATABASE_*`) with flag `-` go to "CẦN XÁC NHẬN" instead of Consul, so a
  credential embedded in e.g. `REDIS_URL` cannot land in Consul. Confirmation to run a command is an explicit "yes" in chat (user-run
  scripts and skills-mode bypass the hook); multi-profile differences come from the user or a user-run script; the `.env.example`
  template derives from the agreed bootstrap variable names, never from reading the new `.env`; the skill folder `README.md` says
  which commands the user runs. Follow-up: the names-only commands trim whitespace after `=` before detecting a quoted multi-line value
  (`KEY= "-----BEGIN…`), so inner PEM lines are no longer printed as names.
- `test/contract/96-dist.contract.mjs` isolates the temporary repo from the developer's global git config
  (`GIT_CONFIG_GLOBAL`, `GIT_CONFIG_NOSYSTEM`); `cli/dist.mjs` is unchanged.
- Version bumps for Phase 3: core 1.4.2 (MINOR 1.4.0 for hooks, PATCH for the final-review and residual fixes), backend 1.7.3 (vault-consul skill), frontend 1.9.1 (e2e agent body now states that
  `.gitignore` is out of scope), workflows 1.3.2 (orchestrator names `.agents/skills/workflow-<slug>/` for Codex);
  `plugins/_versions.lock.json` refreshed.
- backend 1.7.4 and frontend 1.9.2: their `*-init` skills ship `AGENTS.template.md`, which gained the Testing
  section; lock refreshed.
- core 1.4.3: `guard-bash` and `guard-files` strip a leading BOM (U+FEFF) from stdin before parsing. Input piped
  from PowerShell 5.1 starts with a BOM, which made `JSON.parse` fail and the hooks fail open silently.
- backend 1.7.5, frontend 1.9.3, data 1.5.2: `templates/init/CLAUDE.md` imports the baseline with `@AGENTS.md`.
  Claude Code does not load `AGENTS.md` when a `CLAUDE.md` exists, and a Markdown link does not import it. In
  project scope, `aip install --provider claude` writes the baseline block to `AGENTS.md` instead of `CLAUDE.md`
  when `CLAUDE.md` already imports `@AGENTS.md`, so the baseline is not loaded twice; a reinstall moves an
  existing block out of `CLAUDE.md`.
- `aip check` reads `claude plugin list --json` and falls back to the text output on older Claude Code CLIs;
  `test/install.test.mjs` removes its temp directories on exit.
- All plugins bumped MINOR for Phase 2 (routing behaviour changes: `disable-model-invocation`, agent `tools`):
  core 1.3.0, backend 1.7.0, frontend 1.9.0, engineering 1.6.0, ops 1.4.1, data 1.5.1, workflows 1.3.1
  (ops/data/workflows took a PATCH after the final review: ops agent wording, `*-init` routing in the orchestrator,
  data manifest description); `plugins/_versions.lock.json` refreshed.
- Removed the dead `pipeline`, `next` and `stageNumber` frontmatter keys from every skill, workflow
  and the workflow template; the loader no longer exposes them, and the Antigravity `AGENTS.md`
  lists skills in a single group (the empty "Pipeline" section is gone).
- `SKILL.md` must have `## Quy trình…` and `## Ranh giới an toàn…` headings (`cli/lib/conventions.mjs`);
  headings normalised in 15 skills and the 4 `*-init` skills gained a safety section built from rules
  they already stated.
- Skill and workflow `description`s are at most 500 characters, end with
  `Không dùng khi … → <id>`, and no quoted trigger is shared verbatim between two skills; 22
  descriptions were rewritten to fit with their trigger lists kept (12 of them were already over the 1024-character limit of the earlier standardization).
- Skill descriptions rewritten to a fixed template (action → "Dùng khi" triggers → "Không dùng khi → id"),
  ≤ 450 chars; agent descriptions ≤ 260 — skill descriptions 31,511 → 15,120 chars, agent descriptions
  7,506 → 4,232 chars; `claude plugin details` always-on estimate for `engineering` ~1,968 → ~1,001 tokens
  (after install: core ~177, backend ~1,537, frontend ~1,680, ops ~538, workflows ~1,471).
- 7 workflow descriptions shortened to ≤ 500 chars (triggers and → ids kept).
- Skills no longer force-load the principles skills on every call; a 3-line principles digest is
  embedded instead (full text on demand).
- `workflows` preamble explains `∥`; the orchestrator prints the install command per install mode;
  db-change/incident/release list extra plugins.
- git-workflow ships `scripts/check-commit-message.mjs` (Node) beside the PowerShell check, and it also
  rejects a `Co-Authored-By:` trailer; `.sh` helpers moved under each skill's `scripts/`.
- Validator split into `test/contract/` and `test/content/`; `node test/validate.mjs --only <name>` runs one
  group (a missing value is a usage error, checked before any build).
- All plugins bumped (MINOR for the Phase 1 rewrite, then PATCH for the review fixes below): core 1.2.1,
  backend 1.6.1, frontend 1.8.1, engineering 1.5.1, ops 1.3.1, data 1.4.1, workflows 1.2.2;
  `plugins/_versions.lock.json` refreshed.
- Phase 1 review fixes: `data-db-migration` states again that it never runs migrations on production and verifies on a
  test DB; `frontend-data-integration` / `frontend-refactor` regain "no hardcoded API key/base URL" and "no global
  token/theme change" safety lines; `engineering-quality-gate` regains its dependency-vulnerability trigger; the
  principles digest says "không sửa file bí mật". Added a source frontmatter-key allowlist
  (`SOURCE_KEYS`/`checkSourceKeys`) and a byte contract (`test/contract/70-bytes.contract.mjs`: no BOM, LF in the
  index, valid UTF-8); `--only=<name>` is accepted.
- Workflow drift guards: the five fixed template lines (`WF_ANCHORS`) must appear in every
  `WORKFLOW.md`, and every quoted Registry signal must appear in that workflow's `description`.
- Forks with their own skills: `npm run validate` now fails a `SKILL.md` without `## Quy trình…` /
  `## Ranh giới an toàn…` headings or a description without a trailing `Không dùng khi … → <id>`; the failure
  message names each offending skill.
- The Antigravity `AGENTS.md` index cuts each "Khi nào dùng" line to 200 characters at a word boundary
  (`…`) instead of the validator warning about long first sentences; `checkSkillBody` ignores headings
  inside fenced code blocks; `test/overlap.mjs` no longer throws when imported without `argv[1]`.
- The Antigravity "Khi nào dùng" index line no longer ends inside an unclosed parenthesis: a cut that would leave
  "(" open backs up to before it.
- The Antigravity "Khi nào dùng" index line now stops after a whole clause (`, ` `; ` ` — ` `: ` outside parentheses,
  from character 100 on) instead of mid-clause, falling back to a word boundary.
- Plugin content changes must bump the owning `.manifest.json` version (core: `core/.manifest.json`) and
  refresh `plugins/_versions.lock.json` with `node cli/lib/versions.mjs --lock`; `npm test` fails when the
  lock does not match the build.
- The `workflows` plugin now depends only on `core`, `backend`, `frontend`, `engineering`; `db-change` needs
  `data`, `incident`/`release` need `ops` (stated in each workflow's preamble as "Plugin cần có").
- Built frontmatter values are double-quoted when unsafe as YAML plain scalars (Claude, Codex, Cursor `.mdc`).
- `aip check` also lists installed Claude Code plugins whose version differs from source.
- CI runs on ubuntu/windows × Node 20/24 and validates the built marketplace with
  `claude plugin validate --strict`.
- `ops-deploy-release` checklist takes the gates of the removed workflow: pending migrations since the previous
  tag, migration ↔ deploy order, and an optional pre-deploy e2e smoke run (local/test only, no test edits).

### Removed

- Workflows `workflow-api`, `workflow-code-review`, `workflow-db-change`, `workflow-docs`, `workflow-incident`,
  `workflow-refactor` and `workflow-testing` (plugin `workflows` 2.0.0). A workflow is now only a pipeline across
  several capabilities; single-capability tasks call the skill directly, and `workflow-orchestrator` routes those
  requests to the skill. Their extra gates moved into `data-db-migration`, `ops-incident-troubleshooting`,
  `*-testing`, `*-code-review`, and the API drift/authorization checks into `workflow-feature` step 6.
- **BREAKING:** `workflow-release` and the agents `engineering-release-scribe` and `ops-release-engineer`, which
  only that workflow used. Use `core/git-release` for version, tag and merge-back, and `ops-deploy-release` for the
  deploy checklist. The orchestrator routes "release", "phát hành", "ra version" to `git-release` and
  "chuẩn bị deploy" to `ops-deploy-release`.

### Fixed

- `plan-execution/scripts/ledger.mjs` chỉ ghi đối số dòng đầu và vẫn thoát 0, nên các dòng sau mất khỏi ledger mà không
  ai biết. Giờ thừa đối số thì thoát 2 và không ghi gì; mỗi lệnh đúng một dòng (core 1.62.5).
- `aip update` / `aip install` skip (with a warning) skills recorded in the install manifest that no longer exist
  in the source, instead of failing with `Skill không tồn tại`.
- `core/git-release`: the version-consistency check now accounts for `-SNAPSHOT`/`.devN` suffixes (no false warning on every
  `release start`); skill-created commits stay on the branch of their step; preflight compares `release/*`/`hotfix/*` with
  `origin` and selects branches before build/test; merges use `--no-edit`; interrupted `finish` runs can be resumed; hotfix
  push set is explicit and a same-version open release is rejected; `next-version.mjs` warns when the latest tag is not in
  the base branch.

## [1.2.1] - 2026-10-01

### Added

- **11 agents** — subagents packaging existing skills, projected per provider
  (`plugins/<id>/agents/<agent-id>.md` → `build/claude/plugins/<id>/agents/<agent>.md` +
  `build/codex/<id>/agents/<agent>.toml`): `backend-implementer`, `backend-test-writer`,
  `backend-reviewer`, `frontend-implementer`, `frontend-test-writer`, `frontend-reviewer`,
  `engineering-quality-auditor`, `engineering-spec-analyst`, `engineering-release-scribe`,
  `ops-incident-investigator`, `ops-release-engineer`.
- **12 workflows + `workflow-orchestrator`** — multi-step recipes at the repo-level
  `workflows/<slug>/WORKFLOW.md` that dispatch agents in sequence with human checkpoints
  (`workflow-feature`, `workflow-bugfix`, `workflow-refactor`, `workflow-code-review`,
  `workflow-testing`, `workflow-security-review`, `workflow-db-change`, `workflow-api`,
  `workflow-performance`, `workflow-incident`, `workflow-release`, `workflow-docs`), plus
  `workflow-orchestrator` to classify a free-form request into one of the above.
- **`templates/workflows/workflow.template.md`** — the 7-heading + step-contract template
  every workflow and the orchestrator are authored from.
- **`cli/lib/plugins.mjs`** — `loadAgents()` and `loadWorkflows()` loaders; `loadPlugins()`
  now attaches `agents[]`.
- **Installer dependency closure** — installing a workflow (`--plugin workflows` /
  `--skill workflows/<id>`) pulls in its `requires` plus the skills of every agent it lists,
  recursively, deduped; uninstalling drops what no other remaining workflow still needs.
- **`--all` flag** — `aip --all` / `aip install --all` opens the wizard with the full skill tree
  (drafts such as plugin `data` marked `(draft)`, plus every workflow) instead of only what
  `plugins/_published.json` offers. Non-interactive installs already default to `--plugin all`.
- **Fixer agents + `*-fix` skills** (`backend-fix`, `frontend-fix`), wired into the bugfix,
  security-review and performance workflows behind a diff gate.
- **`backend-performance`** measure/profile skill and `backend-performance-analyst` agent.
- **`frontend-data-integration` and `frontend-e2e-testing`** skills published, wired into the
  feature, api and testing workflows.
- **Pre-deploy e2e smoke** step in `workflow-release`.

### Changed

- **The npm package ships core only** (`core:principles` + `core:git-workflow`). `package.json`
  `files` drops `workflows/` and `plugins/{backend,frontend,engineering,ops}/`; plugins and workflows
  are installed from source (`git clone` + `npm link`, then `aip install --plugin all` or
  `aip --all`). `plugins/_published.json` is unchanged and still gates what the wizard offers.
- **pack-guard** — new `shipPlugins` key in `pack.config.json` (empty = core only): rejects any
  `plugins/<id>/` not listed and all of `workflows/`, and fails if a listed plugin is missing. It no
  longer requires every published plugin to be in the tarball.

## [1.1.1] - 2026-09-03

Re-platform to the zero-dependency `aip` engine. **Breaking change** — there is no
in-place upgrade from the legacy `ai-engineering` / `aie` platform; see
[MIGRATION.md](MIGRATION.md). Legacy history is preserved under
[Legacy (aie platform)](#legacy-aie-platform) below.

### Changed

- **Engine** — rebuilt on pure ESM with **zero runtime dependencies** and **no build
  step** (previously TypeScript compiled to `cli/dist/`). Includes a hand-rolled
  YAML-frontmatter parser and ZIP writer using Node built-ins only.
- **CLI** — renamed `ai-engineering` / `aie` → `ai-engineering-platform` / `aip`.
- **Commands** — `install`, `uninstall` (alias `remove`), `build`, `check`, `list`,
  `update`, `pack`, plus an interactive menu wizard.
- **Plugin manifest** — `plugins/<id>/plugin.yaml` (assets/skills lists) →
  `plugins/<id>/.manifest.json` (`id`/`name`/`description`/`version`) with
  auto-discovered `skills/<skill>/SKILL.md`.
- **Plugin catalog** — 7 abstract plugins (`application`, `architecture`, `data`,
  `knowledge`, `platform`, `quality`, `security`) → 4 domain plugins (`backend`,
  `frontend`, `oltp-database`, `olap-warehouse`) plus `core`.
- **Workflow model** — the 5-stage per-plugin pipeline is gone; skills are now
  **standalone, on-demand recipes** (`pipeline: false`, no mandatory chain).
- **State** — a multi-file `.ai-engineering/` layout (`platform.lock`,
  `ownership.json`, backups) collapsed to a single flat
  `<scope-root>/.ai-engineering/manifest.json`.
- **Install** — symlink-first (junctions on Windows) with a copy fallback, additive
  (unions with what is already installed), and reference-counts the shared managed
  block in `AGENTS.md` / `CLAUDE.md`.

### Added

- **`$AIE_INSTALL_ROOT`** — env override for the scope root (used by tests to isolate
  installs).
- **Cowork packaging** — `aip pack` bundles the `plugins/_cowork.json` skill set into
  deterministic `build/cowork/<skill>.zip` files for Customize → Skills → Upload.
- **npm pack guard** — `cli/lib/pack-guard.mjs` + `pack.config.json` verify on
  `prepack` that the publish file set stays within an allowlist.
- **`--as-plugin`** — install Claude content as a real plugin via the `claude`
  CLI (marketplace + namespaced `<id>:<skill>`) instead of flat `.claude/skills/`.

### Removed

- **MCP registration** — projected `.mcp.json` / registry and the `providers/`
  policy tree are removed.
- **`ai-engineering.config.yaml`** — no longer used.
- **Pipeline skills** — the `*-analysis`, `*-api-contract`, `*-ui-contract`,
  `*-state-model`, `*-erd`, `*-implement`, `*-example`, `*-share-contract`,
  `*-schema-contract`, `*-model-lineage`, `*-migration` skills are gone. Kept: four
  `*-init` scaffolders and two backend recipes (`backend-migrate-architecture`,
  `backend-migrate-vault-consul`).
- **Runnable code skeletons** — `*-init` skills now scaffold **documentation only**
  (no FastAPI / React / Postgres overlays).
- **PowerShell hook subsystem** (`cli/scripts/`) — not part of this engine.

---

## Legacy (aie platform)

The entries below describe the previous `ai-engineering` / `aie` platform, replaced
by the re-platform above. They are retained for history only and do not describe the
current `aip` engine.

### aie 1.1.1 - 2026-06-24

- **Fixed** — runtime crash in `aie remove` / `aie upgrade` (`findOutdated` and the
  uninstall wizard read `plugin.metadata.id` on flat lock entries); broken test suite
  from the v1.1.0 standardization series merged without running `npm test`.
- **Added** — core/plugin workflow sync validator (`aie validate` fails loud when a
  `core/workflows/*.yaml` fallback drifts from its plugin-owned source).
- **Removed** — the empty `youtube-transcript` (`knowledge`) skill and all references.

### aie 1.1.0 - 2026-06-23

- **Changed** — plugin standardization: unified skill/command/workflow naming across
  7 plugins (`fullstack-feature` → `feature-delivery-pipeline`; `migration-plan` →
  `plan-migration`; `java-analyze` → `java-implement`; etc.); removed phantom skill
  references and duplicate identity fields from `plugin.yaml`.
- **Fixed** — stale workflow/skill references after renames.
- **Improved** — CLI reads authoritative `metadata` block; stricter validation.

### aie 1.0.0 - 2026-06

- Initial release — `aie` CLI with a 7-plugin system (`application`, `architecture`,
  `data`, `knowledge`, `platform`, `quality`, `security`), adapter generation for
  Codex, Claude Code, Cursor, and Antigravity, install/uninstall/upgrade wizards, and
  plugin validation / doctor commands.
