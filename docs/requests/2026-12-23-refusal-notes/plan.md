# Ghi chú xử lý refusal cho việc bảo mật Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Thêm ba đoạn tự đứng được về `stop_reason: "refusal"` (nhận biết, việc người dùng làm với Cyber Verification Program, việc agent làm và không làm) vào ba `references/`, rồi bump patch ba plugin.
**Architecture:** Chỉ sửa văn bản trong `references/` (không chạm `SKILL.md`, `WORKFLOW.md`); bump `core`, `engineering`, `workflows` một lần.
**Tech Stack:** Markdown, Node ESM, `npm test`, `node cli/lib/versions.mjs`.
**Spec:** design.md
**Kiểm thử:** không viết test — thay đổi chỉ là văn bản trong `references/`; AC kiểm bằng `grep`, suite hiện có làm kiểm hồi quy (AGENTS.md, mục Testing: không ghim văn bản tài liệu)
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `workflows/security-review/references/error-matrix.md` | một hàng bảng và một mục ngắn về refusal | Task 1 |
| `plugins/engineering/skills/engineering-quality-gate/references/triage-and-fix.md` | H2 mới "Khi classifier từ chối (refusal)" và cập nhật `## Mục lục` | Task 1 |
| `core/skills/using-aip/references/agents-in-ci.md` | mục tiếng Anh mới về refusal trong CI, sửa dòng đầu cho đúng | Task 1 |
| `core/.manifest.json`, `plugins/engineering/.manifest.json`, `workflows/.manifest.json`, `plugins/_versions.lock.json` | bump patch, khoá version | Task 2 |
| `docs/requests/2026-12-23-refusal-notes/report.md` | bằng chứng AC, điều chưa kiểm | Task 2 |
| `docs/requests/2026-12-22-claude56-instructions/assessment.md` | ghi kết quả P8 | Task 2 |

## Global Constraints
- Chỉ thêm văn bản; không xoá hay sửa nội dung có sẵn của ba file, ngoại lệ duy nhất là dòng đầu `agents-in-ci.md` và `## Mục lục` của `triage-and-fix.md`. Không đổi `SKILL.md`, `WORKFLOW.md`, `AGENTS.md`, `CLAUDE.md`, test, adapter.
- Nội dung lõi (nguồn: requirement.md, mục Bối cảnh): `stop_reason: "refusal"` là phản hồi thường; `stop_details.category` tuỳ chọn; Opus 5.6 nêu `cyber`, `bio`, `cryptanalysis`, `frontier_llm`, `reasoning_extraction`, `general_harms`; Sonnet 5.6 nêu `bio`, `cryptanalysis`, `general_harms`, `reasoning_extraction`, không thấy `cyber`; Cyber Verification Program ở `https://support.claude.com/en/articles/14604842` (theo trang Opus 5.6) không gỡ `cryptanalysis`; hội thoại giữ nguyên yêu cầu đã bị từ chối có thể bị từ chối lại. Nhãn [Unverified]: mã HTTP; Claude Code và `claude -p` hiển thị `refusal` ra sao; điều kiện và thời gian duyệt chương trình; chương trình có áp cho Sonnet 5.6 không.
- Việc agent làm: dừng bước bị từ chối; trả `status: blocked` (contract `agent_result` không có khoá `reason`): category ở `summary`, câu hỏi cho người dùng ở `questions` (bắt buộc không rỗng khi `blocked`), phần chưa quét hoặc chưa review ở `remaining_risks`. Việc agent không làm: diễn đạt lại, chia nhỏ hay giấu mục đích để vượt classifier (quyết định của agent, nêu rõ nguồn không có lời khuyên diễn đạt lại); bịa finding thay cho phần bị từ chối; báo bước đã xong.
- Ngôn ngữ: `error-matrix.md` và `triage-and-fix.md` tiếng Việt có dấu; mục mới ở `agents-in-ci.md` tiếng Anh.
- Hàng mới ở `error-matrix.md` không chứa cụm "sửa tiếp", "build lại", "đo lại", "chẩn đoán lại", "sửa … rồi chạy lại" (contract `50-workflows` AC6.1 quét bảng lỗi); có chữ `ask_user` hoặc "tối đa" nếu dùng cụm lặp.
- `triage-and-fix.md` ≥ 100 dòng nên `## Mục lục` phải khớp đúng thứ tự H2 sau khi thêm (contract `81-references`); H2 mới đặt ngay trước "Ranh giới an toàn (nhắc lại)".
- `agents-in-ci.md`: giữ nguyên bốn gạch đầu dòng cũ (chứa `dontAsk`, `--allowedTools`, `--max-turns`, `--max-budget-usd`, `--bare`, SHA, token chỉ đọc, required reviewers); pin `23-agent-permissions.pin.mjs` đọc file này.
- Bump `.manifest.json` đúng một lần, ở Task 2. Không chạy `node scripts/floor-score.mjs --lock`.
- `build/` là nguồn plugin đang cài thì `build.mjs` chặn; nếu bị chặn dùng `AIP_ALLOW_INSTALLED_BUILD=1` (ghi vào ledger).
- Đường cơ sở test: master `ea81aca5` cho `npm test` exit 0 (14.366 pass, 0 fail đo ở P7 trên cùng nội dung code; chưa chạy lại trên `ea81aca5`); không chạy lại ở đầu.
- Lệnh kiểm lấy theo `CLAUDE.md` mục Commands [giả định: repo chưa có `project-knowledge/quality-bar.md`].
- `check-request.mjs` còn W7 cho các AC kiểm bằng lệnh: không có test đáng viết; không thêm test chỉ để tắt cảnh báo.

## Review Focus
- Có câu nào nói điều chưa kiểm được như sự thật (mã HTTP, hiển thị trong Claude Code, điều kiện chương trình, `cyber` trên Sonnet 5.6) mà thiếu [Unverified].
- Ba đoạn có tự đứng được và đủ ba ý (nhận biết, người dùng làm, agent làm và không làm).
- Contract `81-references` (mục lục) và `50-workflows` AC6.1 (bảng lỗi) xanh; bốn gạch đầu dòng cũ của `agents-in-ci.md` còn nguyên.
- Câu "không diễn đạt lại" có bị đọc thành lời khuyên người dùng cứ diễn đạt lại (sai nghĩa) hay không.

### Task 1: Thêm ba đoạn về refusal
**Kind:** DOCS
**TDD:** không — chỉ thêm văn bản tài liệu, kiểm bằng grep và suite hiện có
**Phủ AC:** AC1.1, AC1.2
**Ước lượng:** 30 phút
**Files:**
- Modify: `workflows/security-review/references/error-matrix.md`
- Modify: `plugins/engineering/skills/engineering-quality-gate/references/triage-and-fix.md`
- Modify: `core/skills/using-aip/references/agents-in-ci.md`

**Interfaces:**
- Consumes: không có
- Produces: ba file có mục refusal đủ ba ý, nhãn [Unverified] đúng chỗ

- [ ] **Step 1:** `error-matrix.md`: thêm một hàng vào bảng (sau hàng "Fixer trả `blocked` vì đã thất bại lần sửa thứ 3") cho tình huống "Worker bị classifier từ chối (`stop_reason: "refusal"`, Bước 3, 7, 8 hoặc 9)" và một mục "**Refusal:**" dưới bảng, trước "**Điều kiện dừng:**", gồm bốn gạch đầu dòng theo Global Constraints (Nhận biết, Người dùng làm, Agent làm, Agent không làm); thêm "worker bị classifier từ chối và người dùng không đổi hướng" vào dòng "Điều kiện dừng".
- [ ] **Step 2:** `triage-and-fix.md`: thêm H2 "Khi classifier từ chối (refusal)" ngay trước "## Ranh giới an toàn (nhắc lại)" với bốn gạch đầu dòng như trên, thêm hai điểm riêng: bước đọc report scanner bằng script không gọi model nên không bị ảnh hưởng; phần review source-first không làm được thì ghi `chưa review` trong report, không để trống; rồi thêm "- Khi classifier từ chối (refusal)" vào `## Mục lục` đúng vị trí.
- [ ] **Step 3:** `agents-in-ci.md`: đổi dòng 3 thành "The first section below (`### Agents in CI`) was moved verbatim from the AI Engineering baseline (`AGENTS.md`), which keeps a pointer to this file." rồi thêm sau mục cũ `### Refusals in CI` (tiếng Anh) với: nhận biết; việc người dùng làm (Cyber Verification Program, [Unverified] điều kiện); job coi refusal là thất bại có tên (exit khác 0 hoặc `blocked` trong report), không báo xanh; không đặt vòng thử lại tự động quanh refusal; [Unverified] cách `claude -p` hiển thị `refusal` (ghi nguyên văn thông báo khi gặp).
- [ ] **Step 4:** Rà: `grep -n "refusal"` ba file, đọc đủ ba ý mỗi file; `grep -n "Unverified"` trong đoạn mới; đối chiếu Global Constraints (cụm cấm ở bảng lỗi, bốn gạch đầu dòng cũ). Chạy `node test/validate.mjs --only references` và `node test/validate.mjs --only workflows`; kết quả mong đợi: không ca đỏ (nếu `--only` không khớp thì ghi vào ledger và chạy `npm test` ở Task 2).
- [ ] **Step 5:** Commit qua `core:git-workflow`, header `docs(security): add refusal handling notes to three references`.

### Task 2: Bump, khoá version, kiểm toàn bộ và báo cáo
**Kind:** TOOLING
**TDD:** không — chạy lệnh bump/lock có sẵn và ghi tài liệu
**Phủ AC:** AC1.1, AC1.2, AC2.1, AC2.2, AC2.3, AC3.1
**Ước lượng:** 30 phút
**Files:**
- Modify: `core/.manifest.json`, `plugins/engineering/.manifest.json`, `workflows/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Create: `docs/requests/2026-12-23-refusal-notes/report.md`
- Modify: `docs/requests/2026-12-22-claude56-instructions/assessment.md`

**Interfaces:**
- Consumes: ba file đã sửa của Task 1
- Produces: không có

- [ ] **Step 1:** Bump patch `version`: `core` 1.60.2 → 1.60.3, `engineering` 2.25.1 → 2.25.2, `workflows` 3.28.0 → 3.28.1; `npm run build`; `node cli/lib/versions.mjs --lock`; kết quả mong đợi: `node cli/lib/versions.mjs` báo "versions lock khớp build".
- [ ] **Step 2:** `node scripts/floor-score.mjs --json` (không `--lock`) và `node scripts/skill-size.mjs`; kết quả mong đợi: tổng floor 45.461, skill-size exit 0. Chạy `npm test`; kết quả mong đợi: exit 0, không ca đỏ.
- [ ] **Step 3:** Chạy lại các `grep` của AC1.1, AC1.2 và ghi đầu ra.
- [ ] **Step 4:** Viết `report.md` (tiếng Việt có dấu): bảng AC → bằng chứng; điều chưa kiểm ([Unverified] đúng chỗ) và "chưa đo hành vi model" (AC3.1); ghi chú đoạn chỉ được đọc khi skill nạp reference (`[Inference]`).
- [ ] **Step 5:** Thêm vào mục P8 của `assessment.md` một ghi chú ngắn: kết quả, và rằng trang Sonnet 5.6 không nêu `cyber` hay Cyber Verification Program (chỉ trang Opus 5.6); không sửa phần khác.
- [ ] **Step 6:** Commit qua `core:git-workflow`, header `chore(core): bump plugin versions for refusal notes; docs: report for refusal-notes`.
