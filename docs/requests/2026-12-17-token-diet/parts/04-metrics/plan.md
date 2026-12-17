# Part 04 — metrics: aip stats và floor tĩnh

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** `aip stats --usage` có bảng agent × model, tách tiền model ngoài Anthropic khỏi tổng, số đo token lượt đầu; `scripts/floor-score.mjs` đo chữ nạp sẵn tĩnh kèm khoá chỉ hạ và contract trong `npm test`.
**Architecture:** Mở rộng `buildSessionUsage`/`buildUsageReport` bằng trường mới (không đổi nghĩa trường cũ), `formatUsageReport` in thêm; `floor-score.mjs` theo mẫu `routing-score.mjs` (hàm thuần `measureFloor` + `lockDecision` + `main`).
**Tech Stack:** Node.js 20+ ESM không dependency; test `test/transcript-usage.test.mjs`, contract `test/contract/59-floor.contract.mjs`.
**Spec:** ../../design.md
**Kiểm thử:** TDD
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `cli/lib/transcript-usage.mjs` | `byAgentModel`, `firstTurn`, tách tiền Anthropic/ngoài Anthropic | Task 1 |
| `cli/lib/usage-report.mjs` | In bảng agent × model, hai khoản tiền, dòng lượt đầu | Task 2 |
| `test/transcript-usage.test.mjs` | Ca mới cho AC5.1–AC5.4 | Task 1, Task 2 |
| `core/hooks/scripts/session-start.mjs` | Thêm `export` cho hằng `BOOTSTRAP` | Task 3 |
| `scripts/floor-score.mjs` | `measureFloor`, `lockDecision`, `main` (`--lock`, `--json`) | Task 3 |
| `test/floor/floor.lock.json` | Trần từng thành phần và tổng | Task 3 |
| `test/contract/59-floor.contract.mjs` | Canh số đo ≤ khoá, ba nhánh quyết định | Task 3 |

## Global Constraints
- `totals.costUsd` giữ nghĩa cũ (tổng cost-state mọi model); trường mới: `costAnthropicUsd`, `costOtherUsd`, `otherModels` (model không bắt đầu bằng `claude-`), `firstTurn: { sessions, median, max }`, `byAgentModel[]` với phần tử `{ agent, model, turns, input, cacheRead, cacheCreate, output }` (phiên chính `agent: null`), tổng `turns` của `byAgentModel` bằng `totals.turns`.
- Dòng đầu của text nêu tiền Anthropic và tiền ngoài Anthropic tách riêng, ghi "không rõ giá, không cộng vào tổng", không in tổng hai khoản.
- `aip stats --usage` không in nội dung hội thoại, không ghi file; test hiện có của `transcript-usage` giữ xanh.
- Floor tĩnh đo bằng code point, xác định (hai lần chạy cùng số): baseline (`core/agents/AGENTS.template.md`), `CLAUDE.md` repo, hai template `CLAUDE.md` của `aip init`, skill listing (`- <plugin>:<skill>: <description>` của skill xuất bản), agent listing, đoạn bootstrap của `session-start`; khoá chỉ hạ, số đo > khoá thì exit 1 và contract đỏ.
- Không đụng `package.json`, `args.mjs`, `cli/index.mjs` (part 01 sửa `index.mjs` cùng nhóm song song; câu help của `stats` sửa ở part 06 Task 1).
- Tên ca test mới nêu ID tiêu chí (vd `AC5.3: …`) để `check-request.mjs` không báo W7.
- Không sửa `.manifest.json`, `plugins/_versions.lock.json`, `CHANGELOG.md`, `docs/specs/**` (part 06). Commit qua `core:git-workflow`, không `Co-Authored-By`, không push.

## Review Focus
- Tiền model proxy bị cộng vào tổng: phủ bởi ca fixture `claude-opus-5-5` $10 + `vendor/other-model` $5 ở Task 1 (Anthropic = 10, ngoài = 5, không có số 15 ở text).
- `firstTurn` đếm phiên fork/resume hai lần hoặc phiên chỉ có subagent: phủ bởi ca fixture ở Task 1.
- Floor không xác định (thứ tự đọc thư mục): phủ bởi ca chạy hai lần ở Task 3.
- Khoá floor bị nâng: phủ bởi ca `lockDecision` ở Task 3.

### Task 1: byAgentModel, firstTurn và tách tiền
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC5.1, AC5.3, AC5.4
**Ước lượng:** 30'
**Files:**
- Modify: `cli/lib/transcript-usage.mjs`
- Test: `test/transcript-usage.test.mjs`

**Interfaces:**
- Consumes: `parseUsageLines`, `buildSessionUsage`, `buildUsageReport` hiện có
- Produces: `isAnthropicModel(model)` (tiền tố `claude-`); `buildSessionUsage(...)` trả thêm `byAgentModel` (object khoá `agent|model`) và `firstTurn` (`{ ctx, ts } | null`); `buildUsageReport(...)` trả thêm `byAgentModel[]`, `totals.firstTurn`, `totals.costAnthropicUsd`, `totals.costOtherUsd`, `totals.otherModels`

- [ ] **Step 1:** Viết ca đỏ trong `transcript-usage.test.mjs`: (a) fixture hai model, một phiên chính và một subagent → `byAgentModel` có đủ cặp, tổng `turns` bằng `totals.turns` (AC5.1); (b) cost-state `claude-opus-5-5` 10 và `vendor/other-model` 5 → `costAnthropicUsd` 10, `costOtherUsd` 5, `otherModels` = `['vendor/other-model']`, `costUsd` vẫn 15 (AC5.3); (c) ba phiên có lượt chính đầu context 100.000/200.000/300.000 → `firstTurn` `{ sessions: 3, median: 200000, max: 300000 }`; phiên chỉ có subagent không đếm; phiên bản sao fork/resume không đếm hai lần (AC5.4). Chạy `node test/transcript-usage.test.mjs`, thấy đỏ.
- [ ] **Step 2:** Sửa `transcript-usage.mjs`: thêm các trường (không đổi trường cũ); `firstTurn` lấy lượt chính sớm nhất theo `ts` trước bộ lọc `--since`, chỉ tính phiên có lượt đó ≥ `sinceMs`. Chạy lại toàn bộ file test, thấy xanh (cả 95 ca cũ).
- [ ] **Step 3:** `node cli/index.mjs stats --usage --since 14 --json` (từ checkout chính qua thư viện, không ghi file) có các trường mới; commit `feat(stats): add agent-by-model, first turn and cost split` qua `core:git-workflow`.

### Task 2: in bảng agent × model và hai khoản tiền
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC5.2, AC5.3, AC5.4
**Ước lượng:** 20'
**Files:**
- Modify: `cli/lib/usage-report.mjs`
- Test: `test/transcript-usage.test.mjs`

**Interfaces:**
- Consumes: `buildUsageReport(...)` từ Task 1 (`byAgentModel[]`, `totals.firstTurn`, `totals.costAnthropicUsd`, `totals.costOtherUsd`, `totals.otherModels`)
- Produces: `formatUsageReport(r)` in thêm bảng, hai khoản tiền, dòng "Lượt đầu"

- [ ] **Step 1:** Viết ca đỏ: dòng đầu chứa `tiền Anthropic: $10.00` và `ngoài Anthropic`, `không rõ giá, không cộng vào tổng`, không chứa `$15.00`; có tiêu đề `Agent × model` và tối đa 10 dòng dữ liệu; có dòng `Lượt đầu: median 200000 max 300000 (3 phiên)`. Chạy lại, thấy đỏ.
- [ ] **Step 2:** Sửa `usage-report.mjs` (không sửa `cli/index.mjs`: câu help "bảng chỉ có tỷ lệ subagent, tách theo từng agent nằm ở --json" sẽ lệch với bảng mới, ghi vào báo cáo task để part 06 Task 1 sửa). Chạy lại test, thấy xanh.
- [ ] **Step 3:** Kiểm trên dữ liệu thật qua thư viện (cwd = checkout chính, chỉ đọc): tiền Anthropic phải khoảng $202 (opus 179,88 + sonnet 19,32 + haiku 3,06), ghi số vào báo cáo task; commit `feat(stats): show agent-by-model table and split costs` qua `core:git-workflow`.

### Task 3: floor-score, khoá và contract
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC5.5, AC5.6
**Ước lượng:** 30'
**Files:**
- Create: `scripts/floor-score.mjs`, `test/contract/59-floor.contract.mjs`, `test/floor/floor.lock.json`
- Modify: `core/hooks/scripts/session-start.mjs`
- Test: `test/contract/59-floor.contract.mjs`

**Interfaces:**
- Consumes: `loadCore`, `loadWorkflows`, `loadPlugins` từ `cli/lib/plugins.mjs`; `offeredCatalog` từ `cli/lib/install.mjs`; `BOOTSTRAP` từ `core/hooks/scripts/session-start.mjs`
- Produces: `measureFloor({ root })` trả `{ components: { baseline, claudeMd, claudeTemplates, skillListing, agentListing, bootstrap }, total }`; `lockDecision({ measured, locked })` trả `{ action: 'write' | 'keep' | 'fail', lock }` (chỉ hạ); `session-start.mjs` xuất `BOOTSTRAP`

- [ ] **Step 1:** Viết contract đỏ: `measureFloor` hai lần cho cùng kết quả; mọi thành phần và tổng ≤ khoá; `lockDecision` ba nhánh (đo thấp hơn → `write` hạ; bằng → `keep`; cao hơn → `fail`, không nâng) và ca âm số đo cao hơn khoá → đỏ. Chạy `node test/validate.mjs --only 59-floor`, thấy đỏ.
- [ ] **Step 2:** Thêm `export` cho `BOOTSTRAP` ở `session-start.mjs` (một từ; không đổi hành vi). Viết `scripts/floor-score.mjs`: skill listing = `- ${plugin}:${skill}: ${description}` cho skill xuất bản (cùng tập với `loadRoutingDocs()`), agent listing = `- ${plugin}:${agent}: ${description}`, đo bằng code point; cờ `--json`, `--lock` (ghi `test/floor/floor.lock.json`, chỉ hạ, exit 1 khi tăng). Chạy `node scripts/floor-score.mjs --lock` lần đầu để tạo khoá = số nền (ghi các số vào báo cáo task). Contract xanh.
- [ ] **Step 3:** `node scripts/floor-score.mjs` hai lần liên tiếp in cùng số; `node test/validate.mjs --only 90-hooks` xanh; commit `feat(scripts): add static floor score with lock` qua `core:git-workflow`.
