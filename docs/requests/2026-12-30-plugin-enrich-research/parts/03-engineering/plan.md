# Part 03-engineering Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** E1–E6: tìm biến thể, debug, xác minh và review bảo mật theo diff, khai ảnh hưởng spec khi sửa lỗi, câu chữ quy tắc lúc duyệt design.
**Architecture:** quy tắc ở reference của skill và workflow; thân `SKILL.md`, `WORKFLOW.md` chỉ trỏ.
**Tech Stack:** Markdown, Node ESM (pin test).
**Spec:** ../../design.md
**Kiểm thử:** TDD
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `plugins/engineering/skills/engineering-debugging/references/variant-search.md` | tìm biến thể cùng gốc | Task 1 |
| `plugins/engineering/skills/engineering-debugging/SKILL.md` | pha 1, 3 và dòng trỏ | Task 1 |
| `workflows/bugfix/references/root-cause.md` | biến thể ở bước root cause | Task 1 |
| `plugins/engineering/skills/engineering-quality-gate/references/finding-verification.md` | xác minh finding | Task 2 |
| `plugins/engineering/skills/engineering-quality-gate/references/diff-security-review.md` | review theo diff | Task 2 |
| `plugins/engineering/skills/engineering-quality-gate/SKILL.md` | dòng trỏ | Task 2 |
| `workflows/security-review/references/validate.md` | Bước 4: kết luận và biến thể | Task 2 |
| `workflows/security-review/WORKFLOW.md` | Bước 4, Bước 10 | Task 2, Task 3 |
| `core/skills/branch-finish/references/spec-impact.md` | quy tắc khai ảnh hưởng spec khi sửa lỗi | Task 3 |
| `core/skills/branch-finish/SKILL.md` | dòng trỏ | Task 3 |
| `workflows/bugfix/references/commit.md` | dòng ở thẻ duyệt | Task 3 |
| `workflows/performance/WORKFLOW.md` | dòng ở thẻ duyệt | Task 3 |
| `core/skills/artifact-templates/references/design.template.md` | dòng `>` câu chữ quy tắc | Task 4 |
| `core/skills/branch-finish/references/finish.md` | bước gộp lấy câu chữ | Task 4 |
| `core/skills/artifact-templates/references/docs-conventions.md` | quy ước dòng `>` | Task 4 |
| `test/content/90-gaps-engineering.pin.mjs` | pin AC3.1–AC3.6 | Task 1–4 |

## Global Constraints
- Như mục Global Constraints của [plan gốc](../../plan.md): không chép repo ngoài (đặc biệt `trailofbits`, CC BY-SA 4.0), không sửa `description`, không nới trần, không chạy `versions.mjs --lock`.
- `workflow-security-review` `SKILL.md` đang 11.999/12.000, `workflow-performance` 11.989: mỗi ký tự thêm vào phải đi kèm gọn chữ trong cùng file, không đụng câu pin cũ đang giữ. `finish.md` 17.280/17.500: thêm dưới 200 ký tự.
- Hai workflow sửa lỗi không bắt buộc plugin `engineering`: quy tắc tối thiểu ghi trong reference của workflow, dòng trỏ sang skill `engineering` ghi "khi skill đã cài", viết tên skill dạng chữ, không link chéo plugin.
- Ba kết luận đúng chữ: `xác nhận`, `bác bỏ`, `chưa kiểm được`. Dòng ở thẻ duyệt đúng chữ: `Ảnh hưởng spec: <năng-lực> R<n>` hoặc `Không ảnh hưởng: <lý do>`.
- Câu chữ quy tắc ở design dạng `> <năng-lực>/R<n> (thêm|đổi): <câu chữ>`, không mở đầu bằng `-` hay `*`.

## Review Focus
1. Câu bị gọn trong `WORKFLOW.md` làm đỏ pin cũ: chạy toàn bộ `node test/validate.mjs` ở Task 3.
2. `chưa kiểm được` bị loại cùng `bác bỏ`: pin Task 2 đòi `validate.md` nêu `remaining_risks` cho `chưa kiểm được`.
3. Dòng trỏ chéo plugin làm hỏng link sau build: `20-build`, `81-references` ở Task 4.
4. Sửa lỗi ở repo chưa có spec sống: `spec-impact.md` nêu dạng `Không ảnh hưởng`; pin Task 3.

### Task 1: Tìm biến thể và kỷ luật debug (E1, E2)
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 8'
**Phủ AC:** AC3.1, AC3.2
**Files:**
- Create: `plugins/engineering/skills/engineering-debugging/references/variant-search.md`
- Modify: `plugins/engineering/skills/engineering-debugging/SKILL.md`
- Modify: `workflows/bugfix/references/root-cause.md`
- Test: `test/content/90-gaps-engineering.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `90-gaps-engineering.pin.mjs`, `variant-search.md`

- [ ] **Step 1:** Tạo pin (mỗi assert mở đầu bằng ID AC): (AC3.1) `variant-search.md` nêu "nguyên nhân gốc", "biến thể", "follow-up"; `bugfix/references/root-cause.md` nêu "biến thể", "follow-up", `variant-search.md`, "khi skill đã cài"; `SKILL.md` của debugging trỏ `references/variant-search.md`. (AC3.2) thân `SKILL.md` nêu "thu nhỏ", "3–5 giả thuyết", "tỉ lệ tái hiện".
- [ ] **Step 2:** `node test/validate.mjs --only 90-gaps-engineering` → đỏ.
- [ ] **Step 3:** Viết nội dung. Pha 3 giữ "một biến mỗi lần": xếp hạng 3–5 giả thuyết rồi kiểm từng cái. Tăng tỉ lệ tái hiện bằng lặp, chạy song song, cố định seed và thời gian, không `sleep`, không nới timeout.
- [ ] **Step 4:** `node test/validate.mjs --only 90-gaps-engineering --only 82-engineering --only 49-enrich --only 32-superpowers --only 81-references` → xanh.
- [ ] **Step 5:** Commit `docs(engineering): add variant search and tighter debugging steps`.

### Task 2: Xác minh finding và review bảo mật theo diff (E3, E4)
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 12'
**Phủ AC:** AC3.3, AC3.4, AC3.1
**Files:**
- Create: `plugins/engineering/skills/engineering-quality-gate/references/finding-verification.md`
- Create: `plugins/engineering/skills/engineering-quality-gate/references/diff-security-review.md`
- Modify: `plugins/engineering/skills/engineering-quality-gate/SKILL.md`
- Create: `workflows/security-review/references/validate.md`
- Modify: `workflows/security-review/WORKFLOW.md`
- Test: `test/content/90-gaps-engineering.pin.mjs`

**Interfaces:**
- Consumes: `90-gaps-engineering.pin.mjs`, `variant-search.md`
- Produces: `validate.md`

- [ ] **Step 1:** Thêm assert: (AC3.3) `finding-verification.md` nêu ba kết luận, "nguồn", `sink`, "lớp chặn", "tới được"; `validate.md` nêu ba kết luận, `remaining_risks`, "biến thể", "khi skill đã cài"; đoạn Bước 4 của `security-review/WORKFLOW.md` trỏ `references/validate.md`; `SKILL.md` quality-gate trỏ hai reference mới. (AC3.4) `diff-security-review.md` nêu `git log -S`, `git blame`, "nơi gọi", "bị gỡ". (AC3.1) `validate.md` nêu "follow-up".
- [ ] **Step 2:** `node test/validate.mjs --only 90-gaps-engineering` → đỏ.
- [ ] **Step 3:** Viết nội dung. Bước 4 mới: Hành động "đọc lại `file:line`, kết luận từng finding và tìm biến thể theo `references/validate.md`."; Khi fail giữ ý "không đọc lại được thì bác bỏ, ghi lý do". Lệnh git kiểm bằng `git log -h`, `git blame -h`. Hai reference mới phải có link `](references/…)` trong `## Bản đồ tài liệu` của `SKILL.md` (`55-golive` đòi); `validate.md` không chứa cụm "retest pentest".
- [ ] **Step 4:** `npm run build` rồi `node test/validate.mjs --only 90-gaps-engineering --only 71-skill-size --only 50-workflows --only 31-workflow --only 55-golive --only 81-references` → xanh.
- [ ] **Step 5:** Commit `docs(engineering): add finding verification and diff security review`.

### Task 3: Khai ảnh hưởng spec khi sửa lỗi (E5)
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 12'
**Phủ AC:** AC3.5
**Files:**
- Create: `core/skills/branch-finish/references/spec-impact.md`
- Modify: `core/skills/branch-finish/SKILL.md`
- Modify: `workflows/bugfix/references/commit.md`
- Modify: `workflows/performance/WORKFLOW.md`
- Modify: `workflows/security-review/WORKFLOW.md`
- Test: `test/content/90-gaps-engineering.pin.mjs`

**Interfaces:**
- Consumes: `90-gaps-engineering.pin.mjs`
- Produces: `spec-impact.md`

- [ ] **Step 1:** Thêm assert AC3.5: `spec-impact.md` nêu `Ảnh hưởng spec:`, `Không ảnh hưởng:`, `fix-<slug>`, "commit sửa", "không thêm" (file, commit, cổng); `branch-finish/SKILL.md` trỏ `references/spec-impact.md`; `bugfix/references/commit.md`, đoạn Bước 8 của performance và Bước 10 của security-review nêu `Ảnh hưởng spec` và `branch-finish`.
- [ ] **Step 2:** `node test/validate.mjs --only 90-gaps-engineering` → đỏ.
- [ ] **Step 3:** Viết nội dung. `spec-impact.md`: trước thẻ duyệt diff, đối chiếu thay đổi với `docs/specs/`; có ảnh hưởng thì sửa `R<n>`, thêm hàng lịch sử ghi `fix-<slug>` dạng chữ, gộp vào commit sửa; repo chưa có spec thì `Không ảnh hưởng: chưa có spec sống`. Hai `WORKFLOW.md`: thêm vế "kèm dòng `Ảnh hưởng spec` (`branch-finish`)" và gọn chữ không bị pin để không vượt 12.000.
- [ ] **Step 4:** `npm run build` rồi `node test/validate.mjs` → chỉ còn đỏ ở `60-versions` (chưa bump/lock).
- [ ] **Step 5:** Commit `docs(workflows): declare living spec impact in fix workflows`.

### Task 4: Câu chữ quy tắc lúc duyệt design (E6)
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 7'
**Phủ AC:** AC3.6, AC4.1, AC4.2
**Files:**
- Modify: `core/skills/artifact-templates/references/design.template.md`
- Modify: `core/skills/branch-finish/references/finish.md`
- Modify: `core/skills/artifact-templates/references/docs-conventions.md`
- Test: `test/content/90-gaps-engineering.pin.mjs`

**Interfaces:**
- Consumes: `90-gaps-engineering.pin.mjs`
- Produces: không có

- [ ] **Step 1:** Thêm assert AC3.6: mục "Ảnh hưởng spec" của `design.template.md` có dòng `> <năng-lực>/R<n> (thêm|đổi)`; `parseImpact` (import từ `check-request.mjs`) trên mẫu `- x: thêm R1` + dòng `  > x/R1 (thêm): câu` trả đúng 1 mục; `finish.md` và `docs-conventions.md` nêu dòng `>`. Comment đầu file: AC4.1, AC4.2 kiểm ở bước kết thúc của plan gốc.
- [ ] **Step 2:** `node test/validate.mjs --only 90-gaps-engineering` → đỏ.
- [ ] **Step 3:** Viết nội dung.
- [ ] **Step 4:** `npm run build` rồi `node test/validate.mjs --only 90-gaps-engineering --only 85-core --only 35-artifact --only 36-living --only 81-references --only 20-build --only 71-skill-size` → xanh.
- [ ] **Step 5:** Commit `docs(core): require spec rule wording in design`.
