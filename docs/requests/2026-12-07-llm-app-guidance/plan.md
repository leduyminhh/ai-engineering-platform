# aip dẫn đúng việc xây ứng dụng gọi LLM Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** mở rộng `backend-llm-integration` (mục 8–10, ba reference mới), thêm trục LLM cho `backend-code-review`, vùng OWASP LLM cho `engineering-quality-gate`, khối câu hỏi LLM cho elicitation và nhánh LLM cho `engineering-debugging`, trung lập nhà cung cấp.
**Architecture:** chỉ nội dung projected (markdown skill/reference) cộng dữ liệu routing và một hằng pin; không đổi CLI, hook, adapter.
**Tech Stack:** Markdown tiếng Việt; Node 20+ chạy contract (`node test/validate.mjs`), `scripts/routing-score.mjs`, `cli/lib/versions.mjs`.
**Spec:** design.md
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `plugins/backend/skills/backend-llm-integration/references/agent-patterns.md` | Pattern agent, context, session, checkpoint, Agent SDK (design C) | Task 1 |
| `plugins/backend/skills/backend-llm-integration/references/tool-design.md` | Thiết kế tool, MCP, chọn Skill/MCP/tool (design D) | Task 1 |
| `plugins/backend/skills/backend-llm-integration/references/mcp-llm.md` | Dòng trỏ `tool-design.md`, "bảy mục đầu" (design D) | Task 1 |
| `plugins/backend/skills/backend-llm-integration/references/llm-evals.md` | Eval cho prompt của ứng dụng (design E) | Task 2 |
| `plugins/backend/skills/backend-llm-integration/SKILL.md` | Thân skill: tiền đề trỏ reference (Task 1), mục 2, 4, 8–11, mở đầu (Task 2), `description` (Task 3) | Task 1, Task 2, Task 3 |
| `plugins/backend/skills/backend-llm-integration/references/llm-call-checklist.md` | Checklist mục 2, 4, 8–10 (design B) | Task 2 |
| `test/routing/backend-llm-integration.json` | 2 positive viết mù (design J) | Task 3 |
| `test/content/50-enrich-backend.pin.mjs` | Hằng `D6` = `description` mới (design K) | Task 3 |
| `plugins/backend/skills/backend-code-review/references/review-dimensions.md` | Trục 7 — Lời gọi LLM + Mục lục (design F) | Task 4 |
| `plugins/backend/skills/backend-code-review/SKILL.md` | Dòng 73 nhắc trục 7 (design F) | Task 4 |
| `plugins/engineering/skills/engineering-quality-gate/references/security-review-areas.md` | Vùng 6 OWASP LLM, 6 vùng, Mục lục (design G) | Task 5 |
| `plugins/engineering/skills/engineering-quality-gate/SKILL.md` | Sửa "5 vùng" (dòng 167, và 16/107 nếu có số vùng) | Task 5 |
| `plugins/engineering/skills/engineering-quality-gate/references/security-rule-engine.md` | Sửa "5 vùng" (dòng 42) | Task 5 |
| `plugins/engineering/skills/engineering-spec-writing/references/elicitation.md` | `## Khi tính năng gọi LLM` (design H) | Task 6 |
| `plugins/engineering/skills/engineering-debugging/references/llm-failures.md` | Phân loại lỗi LLM (design I) | Task 6 |
| `plugins/engineering/skills/engineering-debugging/SKILL.md` | Một dòng trỏ `llm-failures.md` | Task 6 |
| `plugins/backend/.manifest.json` | version 1.17.0 | Task 7 |
| `plugins/engineering/.manifest.json` | version 2.18.0 | Task 7 |
| `plugins/_versions.lock.json` | lock khớp build | Task 7 |
| `test/content/58-llm-app-guidance.pin.mjs` | Pin nội dung theo AC của request (quy ước `test/content/<nn>-<slug>.pin.mjs`) | Task 7 |

## Global Constraints
- Nguồn nội dung: `design.md` mục Thiết kế A–K và `.aip/runs/2026-12-07-llm-app-guidance/research.md` (đã diễn đạt lại). Không chép nguyên văn `claude-api`, docs nhà cung cấp hay OWASP; diễn đạt lại.
- Trung lập nhà cung cấp: không ghi model ID, giá, tên tham số hay beta header. Dòng thêm dưới `plugins/` không được khớp `claude-(opus|sonnet|haiku|fable|mythos)-[0-9]` hay `output_config|cache_control|max_retries|anthropic-beta|disable_parallel_tool_use`.
- Chi tiết API: trỏ skill `claude-api` kèm "nếu có"; không có thì docs nhà cung cấp theo TÊN trang ("Strict tool use", "Mitigate jailbreaks", "Prompt caching", "Model deprecations", …) kèm domain gốc, không đường dẫn sâu. Không khẳng định `claude-api` luôn có.
- OWASP dẫn theo TÊN rủi ro, không dạng `LLM` + số; nguồn: OWASP Top 10 for LLM Applications bản 2025; một dòng: bản 2026 đổi thứ tự và thêm "Hidden Context Exposure", chưa đọc chi tiết.
- Tên mục cố định: `### 8. Output có cấu trúc và tool_use`, `### 9. Ranh giới input và guardrail`, `### 10. Prompt, model và thay đổi`, `### 11. Verify` (SKILL.md); `## 8. Output có cấu trúc và tool_use`, `## 9. Ranh giới input và guardrail`, `## 10. Prompt, model và thay đổi` (checklist); `## Trục 7 — Lời gọi LLM`; `## 6. Ứng dụng gọi LLM`; `## Khi tính năng gọi LLM`.
- Reference > 100 dòng có `## Mục lục` ngay trước H2 đầu tiên, liệt kê nguyên văn, đúng thứ tự mọi H2 còn lại; mọi reference được `SKILL.md` của skill nêu đường dẫn (contract 81).
- `description` của `backend-llm-integration` ≤ 500 ký tự; khoá `test/routing/rank1.lock.json` (positive 76, negative 95) không đổi, không chạy `--lock`.
- Pin `test/content/50-enrich-backend.pin.mjs` ca AC4.3: các cụm `ngân sách theo ngày`, `đặt chỗ`, `jitter`, `4xx`, `degraded`, `lý do`, `thất bại cứng`, `không chứng minh`, usage + token trên một dòng, `redact`, `hash`, `prompt dự phòng`, `khoá`…`log`…`lỗi`…`prompt` trên một dòng phải còn trong `backend-llm-integration/SKILL.md`; SKILL.md ≤ 300 dòng.
- Version: backend 1.16.7 → 1.17.0, engineering 2.17.5 → 2.18.0; `core/`, `workflows/` không đổi.
- Tiếng Việt có dấu, UTF-8 không BOM, LF; câu ngắn, không sáo rỗng; khẳng định về nhà cung cấp chưa đọc docs đúng phiên bản gắn `[Unverified]`; không dùng "đảm bảo", "loại bỏ" khi chưa có bằng chứng.
- Không dùng tên riêng của project nguồn (contract 57).
- Test đỏ sẵn được chấp nhận: `P4e AC1.3` (mode `confined` của repo chính). Commit mỗi task qua `git-workflow`, header tiếng Anh, body tiếng Việt, không `Co-Authored-By`.

## Review Focus
- Mục 2 Backoff viết lại làm mất cụm `jitter` hoặc `4xx` mà pin đòi: phủ bởi `node test/validate.mjs --only enrich-backend` ở Task 2.
- Đếm H3/H2 trùng tiêu đề cố định (vd `### 8.` xuất hiện hai lần do mục Verify cũ chưa đổi số): phủ bởi lệnh `grep -c` của AC1.1/AC1.3 ở Task 2.
- Dòng trỏ checklist ở Trục 7 bắt đầu bằng `- **` làm đếm thành 9: phủ bởi lệnh `sed … | grep -c "^- \*\*"` của AC1.5 ở Task 4.
- Hai prompt positive mới đều trượt làm routing tụt dưới khoá: phủ bởi `node scripts/routing-score.mjs` ở Task 3.
- Một dòng thêm lọt model ID hay tên tham số API (vd ví dụ code trong reference): phủ bởi hai lệnh grep AC2.1 ở Task 7.

### Task 1: Reference agent-patterns và tool-design
**Kind:** DOCS
**TDD:** không — nội dung markdown, kiểm bằng contract có sẵn
**Ước lượng:** 25'
**Phủ AC:** AC1.4, AC2.2
**Files:**
- Create: `plugins/backend/skills/backend-llm-integration/references/agent-patterns.md`
- Create: `plugins/backend/skills/backend-llm-integration/references/tool-design.md`
- Modify: `plugins/backend/skills/backend-llm-integration/references/mcp-llm.md`
- Modify: `plugins/backend/skills/backend-llm-integration/SKILL.md`
- Test: `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `references/agent-patterns.md`, `references/tool-design.md` (đường dẫn task 2 và task 6 trỏ tới)

- [ ] **Step 1:** Viết `agent-patterns.md` theo design C (9 H2 theo thứ tự design, thêm `## Mục lục` nếu > 100 dòng) và `tool-design.md` theo design D (6 H2, `## Mục lục` nếu > 100 dòng).
- [ ] **Step 2:** `mcp-llm.md`: thêm một dòng ở đầu trỏ `tool-design.md`; sửa "cả bảy mục" thành "bảy mục đầu".
- [ ] **Step 3:** `SKILL.md` mục `## Tiền đề`: thêm một gạch đầu dòng trỏ `references/agent-patterns.md` (tính năng có vòng agent, nhiều bước, context dài) và `references/tool-design.md` (định nghĩa tool hoặc server MCP); giữ nguyên dòng `claude-api` hiện có.
- [ ] **Step 4:** Đối chiếu khẳng định (bắt buộc với DOCS): liệt kê khẳng định kiểm được (đường dẫn, tên mục được trỏ như "mục 3 Bảo mật tối thiểu cho server HTTP" của `mcp-llm.md`) → `file:line` → khớp|lệch; sửa dòng lệch.
- [ ] **Step 5:** Chạy `node test/validate.mjs --build --only references` → exit 0; `grep -c "^## " plugins/backend/skills/backend-llm-integration/references/agent-patterns.md` ≥ 9, `tool-design.md` ≥ 7 nếu có Mục lục (≥ 6 nếu không); `grep -n "tool-design.md" plugins/backend/skills/backend-llm-integration/references/mcp-llm.md` ra ≥ 1 dòng; mọi dòng chứa `claude-api` ở hai file mới có "nếu có" hoặc "không có" trong cùng đoạn.

### Task 2: SKILL.md mục 2, 4, 8–11, reference llm-evals và checklist
**Kind:** DOCS
**TDD:** không — nội dung markdown, kiểm bằng contract và pin có sẵn
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC2.2
**Files:**
- Create: `plugins/backend/skills/backend-llm-integration/references/llm-evals.md`
- Modify: `plugins/backend/skills/backend-llm-integration/SKILL.md`
- Modify: `plugins/backend/skills/backend-llm-integration/references/llm-call-checklist.md`
- Test: `test/content/50-enrich-backend.pin.mjs`
- Test: `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: `references/agent-patterns.md`, `references/tool-design.md`
- Produces: `references/llm-evals.md`; tiêu đề `### 8. Output có cấu trúc và tool_use`, `### 9. Ranh giới input và guardrail`, `### 10. Prompt, model và thay đổi`, `### 11. Verify`

- [ ] **Step 1:** Trước khi đổi số mục: `grep -rn "llm-integration" plugins core workflows` và đọc mọi dòng trỏ số mục của skill này; có chỗ trỏ "mục 8" (Verify cũ) thì sửa theo số mới trong cùng task hoặc dừng báo nếu file ngoài `**Files:**`.
- [ ] **Step 2:** Viết `llm-evals.md` theo design E (6 H2 + Mục lục nếu > 100 dòng).
- [ ] **Step 3:** `SKILL.md`: đoạn mở đầu "bảy mục" → "mười mục" kèm một câu nêu ba mục mới; mục 2 Backoff và mục 4 Ghi usage theo design A (giữ các cụm pin); thêm mục 8, 9, 10 theo design A, mục 10 có dòng cách viết prompt và trỏ `references/llm-evals.md`; đổi `### 8. Verify` thành `### 11. Verify` kèm câu trỏ `agent-patterns.md` và `tool-design.md`. Không đổi `description` (Task 3).
- [ ] **Step 4:** `llm-call-checklist.md`: sửa mục 2, 4; thêm `## 8.`, `## 9.`, `## 10.` mỗi mục 3–5 dòng `- [ ]` có `Cách kiểm:` (ví dụ cách kiểm ở design B); thêm `## Mục lục` nếu > 100 dòng.
- [ ] **Step 5:** Đối chiếu khẳng định (bắt buộc với DOCS) → bảng `khẳng định → file:line → khớp|lệch`; sửa dòng lệch.
- [ ] **Step 6:** Chạy và đạt: lệnh `grep -c` của AC1.1 ra `4`; hai lệnh `sed … | grep -c` của AC1.1 ≥ 1; AC1.2 (`≥ 3` và `0`); AC1.3 (`3`, và số `- [ ]` bằng số `Cách kiểm:`); `node test/validate.mjs --build --only enrich-backend` exit 0 (description chưa đổi nên D6 vẫn khớp); `node test/validate.mjs --build --only references` exit 0; `wc -l` SKILL.md ≤ 300.

### Task 3: description, dữ liệu routing và pin D6
**Kind:** TOOLING
**TDD:** không — điều chỉnh dữ liệu theo số đo routing, không có hành vi code mới
**Ước lượng:** 20'
**Phủ AC:** AC3.1, AC3.2, AC3.3, AC5.5, AC6.2
**Files:**
- Modify: `plugins/backend/skills/backend-llm-integration/SKILL.md`
- Modify: `test/routing/backend-llm-integration.json`
- Modify: `test/content/50-enrich-backend.pin.mjs`
- Test: `scripts/routing-score.mjs`
- Test: `test/content/50-enrich-backend.pin.mjs`

**Interfaces:**
- Consumes: tiêu đề mục 8–10 của Task 2 (để "Dùng khi" khớp nội dung)
- Produces: không có

- [ ] **Step 1:** Thêm 2 positive viết mù vào `test/routing/backend-llm-integration.json` theo design J (triệu chứng bằng lời thường, không dùng "tool_use", "prompt injection"). Chạy `node scripts/routing-score.mjs` với `description` cũ, ghi số.
- [ ] **Step 2:** Đổi `description` theo bản nháp design A (≤ 500 ký tự, "Không dùng khi" giữ nguyên). Chạy `node scripts/routing-score.mjs` → exit 0. Tụt dưới khoá: viết lại prompt hoặc rút `description` theo design A; vẫn tụt thì giữ `description` cũ, bỏ Step 3, ghi `Ruling:`.
- [ ] **Step 3:** Sửa hằng `D6` trong `test/content/50-enrich-backend.pin.mjs` thành đúng `description` mới (giữ mọi assert khác).
- [ ] **Step 4:** Chạy và đạt: lệnh `node -e` của AC3.1 in ≤ 500; AC3.2 in `6 3`; `git diff master --name-only -- test/routing/rank1.lock.json` rỗng; `node test/validate.mjs --build --only enrich-backend` exit 0; `git diff master -U0 -- plugins | grep "^[-+]description:"` chỉ có dòng của `backend-llm-integration`.

### Task 4: Trục 7 của backend-code-review
**Kind:** DOCS
**TDD:** không — nội dung markdown
**Ước lượng:** 15'
**Phủ AC:** AC1.5
**Files:**
- Modify: `plugins/backend/skills/backend-code-review/references/review-dimensions.md`
- Modify: `plugins/backend/skills/backend-code-review/SKILL.md`
- Test: `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: `references/llm-call-checklist.md` của `backend-llm-integration` (mục 8–10 từ Task 2)
- Produces: không có

- [ ] **Step 1:** Thêm `## Trục 7 — Lời gọi LLM` trước `## Cỡ thay đổi`: một câu trỏ checklist viết thành đoạn văn thường, rồi đúng 8 dấu hiệu dạng `- **…**` (design F), không dòng con `- **`; thêm `- Trục 7 — Lời gọi LLM` vào `## Mục lục` sau `- Trục 6 — Performance`.
- [ ] **Step 2:** `SKILL.md` dòng 73: sửa để nhắc thêm trục Lời gọi LLM của `review-dimensions.md`; không thêm dòng.
- [ ] **Step 3:** Đối chiếu khẳng định (bắt buộc với DOCS) → bảng; sửa dòng lệch.
- [ ] **Step 4:** Chạy và đạt hai lệnh của AC1.5 (`2` và `8`); `git diff master --numstat -- plugins/backend/skills/backend-code-review/SKILL.md` ra `1	1`; `node test/validate.mjs --build --only references` exit 0.

### Task 5: Vùng 6 OWASP LLM của engineering-quality-gate
**Kind:** DOCS
**TDD:** không — nội dung markdown
**Ước lượng:** 20'
**Phủ AC:** AC1.6, AC2.3
**Files:**
- Modify: `plugins/engineering/skills/engineering-quality-gate/references/security-review-areas.md`
- Modify: `plugins/engineering/skills/engineering-quality-gate/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-quality-gate/references/security-rule-engine.md`
- Test: `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** `security-review-areas.md`: "5 vùng" → "6 vùng" ở tiêu đề, mở đầu và đoạn ánh xạ; thêm dòng bảng "không có vùng tương ứng ở workflow, nạp `6. Ứng dụng gọi LLM` khi code gọi model"; thêm `## 6. Ứng dụng gọi LLM` (một dòng nguồn + 10 điểm kiểm gắn tên rủi ro, điểm Prompt Injection nêu không có cách chặn tuyệt đối); thêm `## Mục lục` ngay trước `## Ánh xạ với vùng rủi ro`.
- [ ] **Step 2:** Sửa "5 vùng" ở `SKILL.md` dòng 167 và `security-rule-engine.md` dòng 42; đọc `SKILL.md` dòng 16 và 107, chỉ sửa nếu nêu số vùng.
- [ ] **Step 3:** Đối chiếu khẳng định (bắt buộc với DOCS) → bảng; sửa dòng lệch.
- [ ] **Step 4:** Chạy và đạt: mỗi tên trong 10 tên rủi ro `grep -c` ≥ 1; `grep -c "Hidden Context Exposure"` ≥ 1; `grep -rn "5 vùng" plugins/engineering` ra 0 dòng; lệnh AC2.3 ra `0`; `node test/validate.mjs --build --only references` exit 0.

### Task 6: Elicitation và debugging cho tính năng LLM
**Kind:** DOCS
**TDD:** không — nội dung markdown
**Ước lượng:** 20'
**Phủ AC:** AC1.7, AC1.8
**Files:**
- Modify: `plugins/engineering/skills/engineering-spec-writing/references/elicitation.md`
- Create: `plugins/engineering/skills/engineering-debugging/references/llm-failures.md`
- Modify: `plugins/engineering/skills/engineering-debugging/SKILL.md`
- Test: `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: `references/agent-patterns.md` của `backend-llm-integration` (Task 1)
- Produces: không có

- [ ] **Step 1:** `elicitation.md`: thêm `## Khi tính năng gọi LLM` sau `## Nhóm 8 — Tiêu chí chấp nhận`, trước `## Sau khi làm rõ`, 6 gạch đầu dòng (design H); đoạn mở đầu thêm một cụm nêu khối bổ sung, không đổi số tám.
- [ ] **Step 2:** Viết `llm-failures.md` theo design I (5 H2; 6 loại lỗi mỗi loại một dòng dấu hiệu + hướng kiểm); `SKILL.md` thêm đúng một gạch đầu dòng ở "Kỹ thuật theo loại lỗi" trỏ `references/llm-failures.md`.
- [ ] **Step 3:** Đối chiếu khẳng định (bắt buộc với DOCS) → bảng; sửa dòng lệch.
- [ ] **Step 4:** Chạy và đạt lệnh của AC1.7 (thứ tự H2, ≥ 6, `8`) và AC1.8 (`1`; numstat `2	0` hoặc `3	0`); `node test/validate.mjs --build --only references` exit 0.

### Task 7: Version, lock và kiểm toàn nhánh
**Kind:** TOOLING
**TDD:** không — bump version và chạy kiểm, không có logic mới
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC1.5, AC1.6, AC1.7, AC1.8, AC2.1, AC2.2, AC2.3, AC3.1, AC3.2, AC3.3, AC4.1, AC5.1, AC5.2, AC5.3, AC5.4, AC5.5, AC6.1, AC6.2
**Files:**
- Modify: `plugins/backend/.manifest.json`
- Modify: `plugins/engineering/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Create: `test/content/58-llm-app-guidance.pin.mjs`
- Test: `test/content/58-llm-app-guidance.pin.mjs`

**Interfaces:**
- Consumes: mọi file của Task 1–6
- Produces: không có

- [ ] **Step 0:** Viết `test/content/58-llm-app-guidance.pin.mjs` theo mẫu `test/content/57-fe-ui-inventory.pin.mjs` (`export default async function run({ ok, ctx })`, mỗi `ok` ghi nhãn `AC<id>: …`): kiểm trên file nguồn các điều kiện nội dung của AC1.1–AC1.8 (tiêu đề cố định, số dấu hiệu, 10 tên rủi ro, 6 loại lỗi, dòng trỏ reference), AC2.1 (các file đích không khớp hai regex trung lập), AC2.2 (mọi dòng có `claude-api` trong file đích kèm "nếu có" hoặc "không có" trong cùng đoạn), AC2.3 (không `LLM` + 2 chữ số trong `security-review-areas.md`), AC3.1 (description ≤ 500), AC3.2 (6 positive, 3 negative). Không pin số version. Một comment đầu file nêu AC kiểm bằng lệnh một lần hoặc bởi test sẵn có: AC3.3 (`test/contract/56-routing-score.contract.mjs`), AC4.1, AC5.1 (contract 81), AC5.2, AC5.3 (`test/contract/60-versions.contract.mjs`), AC5.4, AC5.5 (`50-enrich-backend.pin.mjs`), AC6.1, AC6.2. Chạy `node test/validate.mjs --only llm-app-guidance` → exit 0; thử đảo một điều kiện (vd đổi tạm tên mục) thấy đỏ rồi hoàn tác.
- [ ] **Step 1:** Đổi version backend `1.17.0`, engineering `2.18.0`.
- [ ] **Step 2:** Chạy `npm run build`, `node cli/lib/versions.mjs --lock`, `node test/validate.mjs --build --only versions` → cả ba exit 0.
- [ ] **Step 3:** Chạy hai lệnh grep của AC2.1 → `0` và `0`; lệnh grep AC2.2 không ra đường dẫn sâu; AC4.1 `grep -c` ra `15`; AC6.1 `git diff master --name-only` nằm trong danh sách cho phép, `plugins/_published.json` không đổi; AC5.2 `git diff master --name-only -- core workflows` rỗng.
- [ ] **Step 4:** Chạy `node test/validate.mjs --build` (chỉ đỏ `P4e AC1.3`) rồi lần lượt 14 file `node test/<tên>.test.mjs` của `npm test` → exit 0.
