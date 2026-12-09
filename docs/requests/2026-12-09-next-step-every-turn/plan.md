# Next Step Every Turn Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** mỗi việc, cổng hoặc lượt dừng kết thúc bằng một dòng `Tiếp theo: <hành động>`; quyết định của người dùng đi qua thẻ hỏi; việc bị chặn nêu điều kiện và hai hướng đi.
**Architecture:** một rule 9 ngắn trong baseline (`core/agents/AGENTS.template.md`, `AGENTS.md` giống hệt) trỏ sang `plan-execution/references/ask-user.md`; chi tiết ở `ask-user.md`, `finish.md` và contract `workflow-output-contract.md`; kiểm bằng contract `30-templates` (trần mới) và một pin mới.
**Tech Stack:** Markdown, Node ESM test (`test/validate.mjs`), không dependency.
**Spec:** design.md
**Requirement:** không có

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/agents/AGENTS.template.md` | Nguồn baseline: thêm rule 9 | Task 1 |
| `AGENTS.md` | Bản sao giống hệt template (drift guard R1) | Task 1 |
| `test/contract/30-templates.contract.mjs` | Trần mới 11.500 ký tự và 13.000 tổ hợp; ca "đúng một rule chứa `Tiếp theo:`"; lưới cho rule 8 | Task 1 |
| `core/skills/plan-execution/references/ask-user.md` | Quy tắc cuối lượt, hàng "bị chặn", câu sau G1 | Task 2 |
| `test/content/63-next-step.pin.mjs` | Pin token `Tiếp theo:` ở ask-user, finish, contract và tên hàng bảng mới | Task 2 (tạo), Task 3 (mở rộng) |
| `core/principles/workflow-output-contract.md` | `next_actions` không rỗng khi việc còn dở; session chính chép thành `Tiếp theo:` | Task 3 |
| `core/skills/plan-execution/references/finish.md` | Dòng `Tiếp theo:` ở tin nhắn cuối mục "Ghi nhận" | Task 3 |
| `core/.manifest.json` | Bump version core | Task 4 |
| `plugins/_versions.lock.json` | Lock sinh bởi `versions.mjs --lock` | Task 4 |

## Global Constraints

- Rule 9 nguyên văn (tiếng Anh, 3 dòng, 385 ký tự), đứng ngay sau rule 8 của `### Rules`:

  ```markdown
  9. **Close each task with a next step.** End the final reply of a task, gate or stopped turn with one line `Tiếp theo: <action>`; a pure answer needs none.
     If the next step is the user's choice, ask with options, recommended first; if something outside blocks it, name the blocker and offer
     waiting or partial progress. Details: skill `plan-execution`, `references/ask-user.md`.
  ```

- Trần mới (spec `baseline/R9`): `AGENTS.template.md` ≤ 165 dòng và ≤ 11.500 ký tự; tổ hợp với mỗi `CLAUDE.md` template ≤ 200 dòng và ≤ 13.000 ký tự. Đo sau sửa: 153 dòng, 11.384 ký tự, tổ hợp 12.867.
- Contract đo đúng 3 dòng nhấn mạnh (`AC3.2`): rule 9 không chứa `never`, `must`, `always`, `không`, `phải`, `luôn`, `cấm`, `đừng`, `don't`, `do not` trong cụm in đậm, và không có từ viết hoa nguyên dạng trong danh sách `CAPS`.
- Rule 9 không chứa chữ `long` và không chứa cụm trong `VAGUE` của contract.
- Token đầu ra là `Tiếp theo:` (chữ T hoa, dấu hai chấm), nguyên văn ở mọi file.
- Docs tiếng Việt có dấu; baseline tiếng Anh; không đổi số phiên bản ngoài `core`.
- Header commit tiếng Anh, body tiếng Việt, `git commit -F`; không `Co-Authored-By`; mỗi lệnh Bash một lệnh, không `&&`.
- Không push, không merge.

## Review Focus

1. Rule 8 bị cắt bằng `split('\n\n')[0]` từ `\n8. ` (`baseline-wording AC1.1`): rule 9 đứng liền sau có thể lọt vào lát cắt. Task 1 chạy lại ca này.
2. Số dòng nhấn mạnh của baseline vẫn đúng 3 và không dòng nào nhận thêm khoá: ca `claude-md-template AC3.2` ở Task 1.
3. Tổ hợp ký tự với cả hai `CLAUDE.md` template (`templates/init`, `templates/init-minimal`) ≤ 13.000: ca `AC1.3` ở Task 1.
4. Pin cũ chạm `ask-user.md`, `finish.md`, contract (`31`, `33`, `48`, `53`, `56`) không đỏ vì chữ mới: Task 2 và Task 3 chạy `--only` từng pin.
5. `Tiếp theo:` xuất hiện đúng một lần trong baseline: ca mới ở Task 1.

### Task 1: Rule 9 trong baseline và trần mới
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25 phút
**Phủ AC:** AC1.1, AC1.2, AC1.3
**Files:**
- Modify: `core/agents/AGENTS.template.md`
- Modify: `AGENTS.md`
- Test: `test/contract/30-templates.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: chuỗi `Tiếp theo:` trong baseline và dòng trỏ skill `plan-execution`, `references/ask-user.md` (Task 2 viết nội dung file đó)

- [ ] **Step 1:** đo baseline trước khi sửa: `npm run build`, rồi `npm test`; ghi số pass/fail vào ledger (số mốc để AC5.2 so). Kết quả mong đợi: ghi lại được, đỏ nào có sẵn thì ghi tên.
- [ ] **Step 2:** sửa `test/contract/30-templates.contract.mjs`: `MAX_AGENTS_CHARS` 11000 → 11500, ngưỡng tổ hợp 12500 → 13000 (cả chuỗi trong thông báo); thêm một ca: trong `### Rules` của template có đúng một dòng chứa `` `Tiếp theo:` `` và nó thuộc rule số 9. Chạy `node test/validate.mjs --build --only 30-templates`. Kết quả mong đợi: ĐỎ ở ca mới (chưa có rule 9), các ca trần xanh.
- [ ] **Step 3:** thêm rule 9 nguyên văn (Global Constraints) vào `core/agents/AGENTS.template.md` sau rule 8, rồi chép byte-identical sang `AGENTS.md` (chỉ khác nhau xuống dòng được chuẩn hoá). Nếu lát cắt rule 8 của contract nuốt rule 9, chọn cách nhỏ hơn: chèn dòng trống giữa hai rule hoặc sửa điểm cắt trong contract; ghi lựa chọn vào ledger.
- [ ] **Step 4:** chạy lại `node test/validate.mjs --build --only 30-templates` sau `npm run build`. Kết quả mong đợi: 0 fail; đo dòng ≤ 165, ký tự ≤ 11.500, tổ hợp ≤ 13.000, đúng 3 dòng nhấn mạnh, `baseline-wording AC1.1` xanh, vòng dòng trỏ `AC2.5` xanh cho `plan-execution/references/ask-user.md` ở cả bốn build.
- [ ] **Step 5:** commit qua `core:git-workflow`: `feat(baseline): add next-step rule 9 and raise baseline size ceilings`.

### Task 2: Quy tắc cuối lượt và hàng "bị chặn" trong ask-user.md
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20 phút
**Phủ AC:** AC2.1, AC2.2
**Files:**
- Modify: `core/skills/plan-execution/references/ask-user.md`
- Create: `test/content/63-next-step.pin.mjs`
- Test: `test/content/63-next-step.pin.mjs`

**Interfaces:**
- Consumes: chuỗi `Tiếp theo:` và dòng trỏ `references/ask-user.md` từ Task 1
- Produces: hàng bảng tên `Việc bị chặn bởi điều kiện ngoài` và quy tắc số 6 "Cuối lượt" trong `ask-user.md`

- [ ] **Step 1:** tạo `test/content/63-next-step.pin.mjs` (mẫu `62-minor-triage.pin.mjs`): đọc `ask-user.md`, assert chứa `Tiếp theo:`, chứa tên hàng `Việc bị chặn bởi điều kiện ngoài`, hàng đó nêu ba lựa chọn `Chờ`, `Làm tiếp phần không phụ thuộc`, `Dừng`, và hàng G1 nhắc tin nhắn sau "Duyệt". Chỉ ghim token và tên hàng, không ghim câu văn. Chạy `node test/validate.mjs --only 63-next-step`. Kết quả mong đợi: ĐỎ.
- [ ] **Step 2:** sửa `ask-user.md` theo `design.md` mục "ask-user.md": phần mở đầu thêm "và cho lượt kết thúc không hỏi gì"; quy tắc 6 "Cuối lượt" (dòng cuối `Tiếp theo: <một hành động>`, quyết định của người dùng dùng thẻ theo quy tắc 2, không có công cụ hỏi thì danh sách đánh số theo quy tắc 4, công cụ chốt lượt có trường câu hỏi thì đặt câu hỏi vào đó, kèm nhãn `[Unverified]` cho tên và tham số công cụ của app); hàng bảng mới và câu ở hàng G1. Chạy lại pin. Kết quả mong đợi: XANH.
- [ ] **Step 3:** chạy `node test/validate.mjs --only 48-ask-execution-mode`, `--only 31-workflow-self-sufficient`, `--only 33-request-parts`, `--only references`. Kết quả mong đợi: 0 fail (phản ánh Review Focus 4).
- [ ] **Step 4:** commit qua `core:git-workflow`: `docs(plan-execution): add end-of-turn next-step rule and blocked row to ask-user`.

### Task 3: `next_actions` tới người dùng và dòng cuối của finish.md
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 15 phút
**Phủ AC:** AC3.1, AC3.2
**Files:**
- Modify: `core/principles/workflow-output-contract.md`
- Modify: `core/skills/plan-execution/references/finish.md`
- Test: `test/content/63-next-step.pin.mjs`

**Interfaces:**
- Consumes: pin `test/content/63-next-step.pin.mjs` và token `Tiếp theo:` từ Task 2
- Produces: không có

- [ ] **Step 1:** mở rộng `63-next-step.pin.mjs`: `workflow-output-contract.md` mục "Result contract" chứa `Tiếp theo:` và nêu `next_actions`; `finish.md` mục "Ghi nhận" chứa `Tiếp theo:`. Chạy `node test/validate.mjs --only 63-next-step`. Kết quả mong đợi: ĐỎ ở hai ca mới.
- [ ] **Step 2:** sửa contract: một đoạn sau khối `workflow_result` nêu `next_actions` không rỗng khi `status` khác `completed` hoặc request chưa `merged`, session chính chép phần tử đầu thành dòng `Tiếp theo:` của tin nhắn cuối, agent worker (chế độ nhúng) không bị đòi. Sửa `finish.md` mục "Ghi nhận": tin nhắn cuối sau `Plan: complete` có dòng `Tiếp theo:`, kể cả khi không còn bước nào ("không còn bước nào trong request này"). Chạy lại pin. Kết quả mong đợi: XANH.
- [ ] **Step 3:** chạy `node test/validate.mjs --only 53-reasoning-review`, `--only 56-result-check`, `--only 50-workflows`, `--only references`. Kết quả mong đợi: 0 fail.
- [ ] **Step 4:** commit qua `core:git-workflow`: `docs(core): require next_actions to reach the user as a next-step line`.

### Task 4: Phiên bản, lock và chạy đủ
**Kind:** TOOLING
**TDD:** không — chỉ đổi metadata phiên bản và lock sinh tự động; kiểm bằng `--only versions` và `npm test`, không có logic mới để viết test đỏ trước
**Ước lượng:** 30 phút
**Phủ AC:** AC4.1, AC5.1, AC5.2
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Modify: `plugins/backend/.manifest.json` (thêm khi chạy: `backend-init` ship bản sao `AGENTS.template.md`, xem Ruling trong ledger)
- Modify: `plugins/frontend/.manifest.json` (thêm khi chạy: như trên với `frontend-init`)
- Modify: `test/contract/40-conventions.contract.mjs` (thêm khi chạy: ca `agentsFiles` cấm mọi chuỗi `Tiếp theo`, đỏ vì rule 9)
- Test: `test/validate.mjs`

**Interfaces:**
- Consumes: nội dung đã đổi ở Task 1–3
- Produces: không có

- [ ] **Step 1:** đổi `core/.manifest.json` `version` 1.46.2 → 1.47.0 (thêm rule hành vi mới; patch hay minor là việc builder quyết, ghi vào ledger). Chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock`. Kết quả mong đợi: lock cập nhật, không từ chối.
- [ ] **Step 2:** chạy `node test/validate.mjs --build --only versions`. Kết quả mong đợi: 0 fail; `build/claude/plugins/core/hooks/baseline.json` mang sha256 của khối baseline mới (đối chiếu bằng `node -e` gọi `baselineDigestOf` từ `core/hooks/scripts/session-start.mjs` trên `AGENTS.md`).
- [ ] **Step 3:** kiểm AC4.1: `grep -c "^## Ranh giới aip và app" docs/requests/2026-12-09-next-step-every-turn/design.md` trả 1; bảng nêu cả phần thuộc aip và phần aip không với tới.
- [ ] **Step 4:** chạy `npm test` một lần, so với số mốc ở Task 1 Step 1. Kết quả mong đợi: không test đỏ mới; đỏ có sẵn nêu tên trong ledger.
- [ ] **Step 5:** commit qua `core:git-workflow`: `chore(versions): bump core 1.47.0 after next-step rule`.
