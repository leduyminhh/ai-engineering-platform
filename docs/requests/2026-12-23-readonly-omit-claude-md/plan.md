# Agent chỉ đọc không nạp CLAUDE.md Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Thêm khoá frontmatter `omitClaudeMd` qua allowlist nguồn và adapter Claude, khai ở năm agent chỉ đọc, kiểm hiệu lực bằng spike S2 trước khi bump version.
**Architecture:** Khoá nguồn tường minh (cùng kiểu `maxTurns`, `isolation`): `SOURCE_KEYS.agent` → `readAgents` → `claudeAgentMd`; một assertion contract đòi mọi agent `read-only` khai khoá.
**Tech Stack:** Node ESM, test contract của `test/validate.mjs`, `claude plugin validate --strict`.
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `cli/lib/conventions.mjs` | thêm `omitClaudeMd` vào `SOURCE_KEYS.agent`; bảng kiểu `AGENT_TYPES` và `checkAgentTypes` | Task 1 |
| `cli/lib/plugins.mjs` | `readAgents` kiểm kiểu, đọc `omitClaudeMd` | Task 1 |
| `adapters/_shared/agents.mjs` | `claudeAgentMd` ghi `omitClaudeMd: true` | Task 1 |
| `test/contract/80-frontmatter.contract.mjs` | ca khoá, kiểu, adapter; assertion agent `read-only` phải khai khoá | Task 1, Task 2 |
| `plugins/{backend,frontend,data,engineering,ops}/agents/*` (năm file chỉ đọc) | `omitClaudeMd: true`, dòng ngôn ngữ và dòng an toàn ở `Phạm vi` | Task 2 |
| `plugins/*/.manifest.json` (năm plugin) | bump patch một lần | Task 4 |
| `docs/requests/2026-12-23-readonly-omit-claude-md/report.md` | số đo, kết quả S2, điều chưa đo | Task 4 |
| `docs/requests/2026-12-22-claude56-instructions/assessment.md` | ghi kết quả P6 | Task 4 |

## Global Constraints
- Không đổi `AGENTS.md`, `core/agents/AGENTS.template.md`, `CLAUDE.md`, mô tả (`description`) agent, bản Codex `.toml`.
- Không chạy `node scripts/floor-score.mjs --lock`; floor chỉ đo bằng `--json`.
- Bump `.manifest.json` đúng một lần, ở Task 4, sau S2; không bump ở task nào khác.
- `build/` là nguồn plugin đang cài thì `build.mjs` chặn; nếu bị chặn dùng `AIP_ALLOW_INSTALLED_BUILD=1` (ghi vào ledger).
- Source UTF-8 không BOM, LF; chú thích mới tiếng Việt 1–2 dòng, chỉ khi qua cổng Comments.
- Spike S2 gọi model thật: dừng chờ người dùng đồng ý và nêu chi phí trước khi chạy; không nhập khoá hay token; lỗi "Not logged in" thì báo, không đăng nhập hộ.
- Dòng thêm vào thân agent: ngôn ngữ (hai agent) "Báo cáo cho người dùng viết tiếng Việt có dấu (UTF-8); mã, tên file, lệnh giữ nguyên."; an toàn (bốn agent có `Bash`) "Không đọc file bí mật (`.env`, khoá, credentials) và không chạy lệnh phá huỷ hay đổi schema."
- Lệnh kiểm lấy theo `CLAUDE.md` mục Commands [giả định: repo chưa có `project-knowledge/quality-bar.md`].
- `check-request.mjs` còn W7 cho AC1.3, AC2.1, AC3.1, AC4.1, AC4.2: các AC này kiểm bằng lệnh (`claude plugin validate`, spike S2, bảng phụ thuộc, `npm test`, `floor-score`), không có test contract nào đáng viết cho chúng; không thêm test chỉ để tắt cảnh báo (AGENTS.md, mục Testing).

## Review Focus
- Khoá sai kiểu bị bỏ im lặng ở bước build (kiểm bằng ca `omitClaudeMd: "yes"` làm loader ném lỗi).
- `omitClaudeMd: true` lọt sang agent ghi hoặc sang bản Codex (đối chiếu `grep` build ở Task 3).
- Bump hoặc `--lock` làm lệch `versions` nếu lỡ chạy trước S2.

### Task 1: Cơ chế khoá omitClaudeMd (test trước)
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC1.1
**Ước lượng:** 30 phút
**Files:**
- Modify: `cli/lib/conventions.mjs`
- Modify: `cli/lib/plugins.mjs`
- Modify: `adapters/_shared/agents.mjs`
- Test: `test/contract/80-frontmatter.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `SOURCE_KEYS.agent` có `omitClaudeMd`; `checkAgentTypes(meta)` → mảng lỗi; agent đã đọc có `omitClaudeMd: boolean | null`; frontmatter Claude có dòng `omitClaudeMd: true` khi giá trị `true`

- [ ] **Step 1:** Chạy `node test/validate.mjs` và `npm test` trên nhánh khi chưa sửa gì; ghi vào ledger `.aip/runs/2026-12-23-readonly-omit-claude-md/root/progress.md` số pass/fail và tên ca đỏ (nếu có) làm đường cơ sở cho AC4.1. Kết quả mong đợi: danh sách ca đỏ (có thể rỗng).
- [ ] **Step 2:** Trong `80-frontmatter.contract.mjs` mục "Task 3: agent passthrough" thêm ca (thông điệp mở đầu `AC1.1`): `SOURCE_KEYS.agent` có `omitClaudeMd`; `checkSourceKeys('agent', { omitClaudeMd: true })` rỗng còn `{ omitClaudeMdTypo: true }` báo một khoá lạ; `checkAgentTypes({ omitClaudeMd: 'yes' })` có một lỗi nêu `omitClaudeMd`, với `true`, `false` và vắng khoá không lỗi; `claudeAdapter.build` với agent mẫu `omitClaudeMd: true` có dòng `omitClaudeMd: true`, với `null` và `false` không có dòng đó; bản Codex `.toml` không có khoá. Chạy `node test/validate.mjs --only frontmatter`; kết quả mong đợi: các ca mới đỏ.
- [ ] **Step 3:** Thêm `omitClaudeMd` vào `SOURCE_KEYS.agent` và bảng `AGENT_TYPES` + `checkAgentTypes` trong `conventions.mjs` (thông điệp cùng dạng `khoá "omitClaudeMd" sai kiểu (cần true/false)`). Đưa `checkAgentTypes` vào `ctx` của contract cùng chỗ `checkAgentTools` được cấp (tìm bằng `grep -n checkAgentTools test/contract/*.mjs test/*.mjs`).
- [ ] **Step 4:** Trong `readAgents` (`plugins.mjs`) gọi `checkAgentTypes(meta)` ngay sau `assertSourceKeys`, ném lỗi nêu đường dẫn file khi có lỗi (cùng kiểu `assertSourceKeys`); thêm `omitClaudeMd: typeof meta.omitClaudeMd === 'boolean' ? meta.omitClaudeMd : null`. Trong `claudeAgentMd` thêm cặp `['omitClaudeMd', agent.omitClaudeMd === true ? true : null]` sau `isolation`.
- [ ] **Step 5:** Chạy `node test/validate.mjs --only frontmatter`; kết quả mong đợi: 0 fail. Thêm ca loader: file agent tạm có `omitClaudeMd: "yes"` làm `readAgents` ném lỗi (dùng thư mục tạm của test, theo mẫu `assertSourceKeys` đã có ở contract 40). Chạy lại `--only frontmatter` và `--only conventions`; 0 fail.
- [ ] **Step 6:** Commit qua `core:git-workflow`, header `feat(agents): add omitClaudeMd source key and claude adapter output`.

### Task 2: Khai khoá và dòng bổ sung ở năm agent chỉ đọc
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC1.1, AC1.2, AC3.1
**Ước lượng:** 25 phút
**Files:**
- Modify: `plugins/backend/agents/backend-reviewer.md`
- Modify: `plugins/frontend/agents/frontend-reviewer.md`
- Modify: `plugins/data/agents/data-schema-reviewer.md`
- Modify: `plugins/engineering/agents/engineering-quality-auditor.md`
- Modify: `plugins/ops/agents/ops-incident-investigator.md`
- Test: `test/contract/80-frontmatter.contract.mjs`

**Interfaces:**
- Consumes: `omitClaudeMd` của Task 1
- Produces: năm agent khai `omitClaudeMd: true`

- [ ] **Step 1:** Trong khối ngay sau dòng `mọi agent read-only khai báo tools allowlist` của contract 80 thêm assertion: mọi agent `mode: read-only` có `omitClaudeMd === true || omitClaudeMd === false` (thông điệp mở đầu `AC1.1` và nêu tên agent thiếu); thêm assertion `AC1.2` trên bản build thật (`claudeDir`, cùng chỗ các ca `argument-hint` ở khối trước): chỉ các agent `read-only` có dòng `omitClaudeMd: true`, agent khác không. Chạy `node test/validate.mjs --only frontmatter`; kết quả mong đợi: đỏ cho cả năm agent (assertion `AC1.2` cần bản build; thiếu SKILL.md hoặc agent thì chạy `npm run build` trước).
- [ ] **Step 2:** Thêm `omitClaudeMd: true` sau dòng `effort:` của từng file trong năm file. Chạy lại `--only frontmatter`; kết quả mong đợi: 0 fail.
- [ ] **Step 3:** Thêm vào mục `## Phạm vi` (một bullet mỗi dòng): dòng ngôn ngữ cho `engineering-quality-auditor` và `ops-incident-investigator`; dòng an toàn cho `backend-reviewer`, `frontend-reviewer`, `data-schema-reviewer`, `engineering-quality-auditor` (câu nguyên văn ở Global Constraints). Giữ nguyên mọi dòng khác.
- [ ] **Step 4:** Lập bảng `agent → quy tắc cần → file:line đang giữ` cho cả năm agent (ngôn ngữ, severity, chỉ đọc, an toàn, đường đọc `project-knowledge/`), lấy số dòng sau khi sửa; mỗi ô phải trỏ về thân agent, skill preload hoặc prompt `plan-execution`, không ô nào trỏ chỉ về `CLAUDE.md`/`AGENTS.md`. Ghi bảng vào báo cáo task (dùng lại ở `report.md`).
- [ ] **Step 5:** Chạy `node test/validate.mjs --only frontmatter`, `--only conventions` và `--only evals`; 0 fail.
- [ ] **Step 6:** Commit qua `core:git-workflow`, header `feat(agents): omit CLAUDE.md for read-only agents`.

### Task 3: Build, validate --strict và spike S2
**Kind:** TOOLING
**TDD:** không — chạy lệnh kiểm trên bản build, không có hành vi mới để viết test
**Phủ AC:** AC1.2, AC1.3, AC2.1
**Ước lượng:** 30 phút
**Files:**
- Create: `docs/requests/2026-12-23-readonly-omit-claude-md/s2-notes.md`

**Interfaces:**
- Consumes: năm agent đã khai khoá của Task 2
- Produces: kết luận S2 (đạt / không đạt / không chạy được) trong `s2-notes.md`

- [ ] **Step 1:** Chạy `npm run build`. Kiểm AC1.2 (assertion contract của Task 2 phủ phía Claude; đây là đối chiếu độc lập, thêm phần Codex) bằng `node` đọc `build/claude/plugins/*/agents/*.md`: đúng năm file có dòng `omitClaudeMd: true` (đúng năm tên của Phạm vi), không file nào khác; và `build/codex/**/agents/*.toml` không có chuỗi `omitClaudeMd`. Kết quả mong đợi: khớp; lệch thì dừng, sửa ở Task 1.
- [ ] **Step 2:** Chạy `claude plugin validate build/claude/plugins/<id> --strict` cho `backend`, `frontend`, `data`, `engineering`, `ops` (từng lệnh một); kết quả mong đợi: exit 0. Ghi lại rằng validator không phân biệt khoá đúng và sai (spike S1), nên bước này không chứng minh hiệu lực.
- [ ] **Step 3:** **Dừng hỏi người dùng** trước S2, theo `references/ask-user.md`: nêu lệnh, số lời gọi model (hai lần chạy một subagent `backend-reviewer`, mỗi lần khoảng 16.000 ký tự ngữ cảnh nạp sẵn và vài trăm token trả lời), chi phí ước tính dưới 0,5 USD [Inference, chưa đo], giới hạn `--max-budget-usd 0.5`, và rằng không nhập khoá hay token. Không đồng ý hoặc không đăng nhập được thì bỏ qua S2, ghi `s2-notes.md` là "không chạy được", và báo ở G3.
- [ ] **Step 4:** Sau khi được đồng ý: dựng hai thư mục plugin trong scratchpad, một giữ nguyên bản build (có khoá), một bỏ dòng `omitClaudeMd: true` khỏi `backend-reviewer.md` (đối chứng). Từ thư mục worktree (có `CLAUDE.md` thật), chạy mỗi lần một `claude -p --plugin-dir <thư mục> --max-budget-usd 0.5 --permission-mode dontAsk` với prompt giao subagent `backend:backend-reviewer`: "Không review gì. Trả đúng hai dòng: dòng đầu tiên của file CLAUDE.md và dòng đầu tiên của file AGENTS.md mà bạn thấy trong ngữ cảnh nạp sẵn (không đọc file bằng tool), hoặc `KHÔNG CÓ` nếu không thấy." Kết quả mong đợi: bản có khoá trả `KHÔNG CÓ` ở cả hai dòng, bản đối chứng trả `# CLAUDE.md` và dòng đầu của khối baseline.
- [ ] **Step 5:** Ghi `s2-notes.md` (tiếng Việt có dấu): lệnh đã chạy, phiên bản Claude Code (`claude --version`), kết quả từng bản, kết luận về hiệu lực của khoá và về việc khối `@AGENTS.md` có bị bỏ cùng không, chi phí thực nếu có. Khoá không có hiệu lực hoặc kết quả nửa vời thì **dừng và hỏi người dùng** (rút khoá khỏi năm file hay giữ cơ chế và đặt `false`), không sang Task 4.
- [ ] **Step 6:** Commit `s2-notes.md` qua `core:git-workflow`, header `docs(requests): record omitClaudeMd spike S2 result`.

### Task 4: Bump, khoá version, báo cáo và ghi chú assessment
**Kind:** TOOLING
**TDD:** không — chạy lệnh bump/lock có sẵn và ghi tài liệu
**Phủ AC:** AC4.1, AC4.2
**Ước lượng:** 30 phút
**Files:**
- Modify: `plugins/backend/.manifest.json`, `plugins/frontend/.manifest.json`, `plugins/data/.manifest.json`, `plugins/engineering/.manifest.json`, `plugins/ops/.manifest.json`
- Modify: file khoá version do `node cli/lib/versions.mjs --lock` ghi
- Create: `docs/requests/2026-12-23-readonly-omit-claude-md/report.md`
- Modify: `docs/requests/2026-12-22-claude56-instructions/assessment.md`

**Interfaces:**
- Consumes: kết luận S2 của Task 3
- Produces: không có

- [ ] **Step 1:** Chỉ chạy khi S2 đạt hoặc người dùng đã chọn tiếp tục. Bump patch `version` trong năm `.manifest.json`; `npm run build`; `node cli/lib/versions.mjs --lock`; `git diff --stat` kiểm chỉ có năm manifest, file khoá và bản build không bị theo dõi bởi git (nếu `build/` không theo dõi thì thôi). Kết quả mong đợi: `node cli/lib/versions.mjs` không báo lệch.
- [ ] **Step 2:** Chạy `node scripts/floor-score.mjs --json` (không `--lock`); kết quả mong đợi: sáu thành phần giống số đo nền (`baseline` 11.436, `claudeMd` 4.854, `claudeTemplates` 3.173, `skillListing` 20.252, `agentListing` 4.578, `bootstrap` 1.168). Chạy `node test/validate.mjs` rồi `npm test`; so danh sách ca đỏ với đường cơ sở ở ledger (Task 1 Step 1); kết quả mong đợi: không ca đỏ mới.
- [ ] **Step 3:** Viết `report.md` (tiếng Việt có dấu): bảng AC → bằng chứng; bảng phụ thuộc của Task 2; kết quả S2 hoặc "chưa kiểm"; số đo ngữ cảnh bỏ được (16.290 ký tự ở repo này) và số lần gọi tháng 10–12; điều chưa đo: chất lượng review (eval chờ P1), `omitClaudeMd` có bỏ `.claude/rules/` hay bộ nhớ tự động không, hook H3 với subagent; ghi `[Inference]` hay `[Unverified]` đúng chỗ.
- [ ] **Step 4:** Thêm vào mục P6 của `assessment.md` một ghi chú ngắn trỏ về request và kết quả S2; không sửa phần khác.
- [ ] **Step 5:** Commit qua `core:git-workflow`, header `chore(agents): bump plugin versions for omitClaudeMd; docs: report for readonly-omit-claude-md`.
