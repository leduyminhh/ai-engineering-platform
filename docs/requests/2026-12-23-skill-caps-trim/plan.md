# Hạ chữ KHÔNG in hoa trong sáu skill Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Đổi `KHÔNG` in hoa thành chữ thường ở sáu `SKILL.md`, giữ chữ hoa ở sáu chỗ thuộc secret, phá huỷ/ghi đè, production, chứng minh nghĩa không đổi bằng script chuẩn hoá.
**Architecture:** Một script đổi hoa thường (scratchpad, không commit) áp lên từng file theo danh sách dòng giữ; một script đối chiếu chuẩn hoá so với `master`; bump patch ba plugin một lần.
**Tech Stack:** Node ESM, `npm test`, `node cli/lib/versions.mjs`.
**Spec:** design.md
**Kiểm thử:** không viết test — đổi chữ hoa thường trong tài liệu skill; AC kiểm bằng lệnh đếm và script đối chiếu, suite hiện có chạy làm kiểm hồi quy (AGENTS.md, mục Testing: không ghim văn bản tài liệu)
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `plugins/backend/skills/backend-migrate-vault-consul/SKILL.md` | hạ 24 chỗ, giữ `:28`, `:170`, `:187`, nhãn `:130` | Task 1 |
| `plugins/backend/skills/backend-api-contract/SKILL.md` | hạ 20 chỗ | Task 1 |
| `plugins/backend/skills/backend-refactor/SKILL.md` | hạ 16 chỗ | Task 1 |
| `plugins/backend/skills/backend-code-review/SKILL.md` | hạ 13 chỗ | Task 1 |
| `plugins/data/skills/data-olap-implement/SKILL.md` | hạ các chỗ còn lại, giữ `:28`, `:30`, `:35`, thêm hai mệnh đề lý do | Task 2 |
| `plugins/frontend/skills/frontend-code-review/SKILL.md` | hạ 15 chỗ | Task 2 |
| `plugins/{backend,data,frontend}/.manifest.json`, `plugins/_versions.lock.json` | bump patch một lần, khoá version | Task 3 |
| `docs/requests/2026-12-23-skill-caps-trim/report.md` | số đo, đầu ra script, điều chưa đo | Task 3 |
| `docs/requests/2026-12-22-claude56-instructions/assessment.md` | ghi kết quả P7 | Task 3 |

## Global Constraints
- Chỉ đổi chữ `KHÔNG`; không viết lại câu; mọi thêm nội dung ngoài hai mệnh đề ở `design.md` là lỗi của nhánh.
- Giữ nguyên chữ hoa ở: `vault-consul` `:28`, `:170`, `:187` và nhãn `KHÔNG DÙNG` `:130`; `data-olap-implement` `:28`, `:30`, `:35` (số dòng theo nguồn trước khi sửa, lấy từ `master`).
- Hai mệnh đề thêm, nguyên văn: sau "khi chưa duyệt" ở `data-olap-implement:30-31` thêm ", vì có thể không khôi phục được"; ở `:35` đổi ", KHÔNG commit" thành " hay commit, vì giá trị còn lại trong lịch sử git".
- Đầu câu hoặc đầu mục dòng: `Không`; giữa câu: `không`. Các từ in hoa khác (`LUÔN`, `CHỈ`, `DỪNG`, `TUYỆT ĐỐI`...) không đổi.
- Không đổi `AGENTS.md`, `CLAUDE.md`, `core/`, test, adapter. Không chạy `node scripts/floor-score.mjs --lock`.
- Bump `.manifest.json` đúng một lần, ở Task 3.
- `build/` là nguồn plugin đang cài thì `build.mjs` chặn; nếu bị chặn dùng `AIP_ALLOW_INSTALLED_BUILD=1` (ghi vào ledger).
- Đường cơ sở test: master sau khi nhận P6 (`747624b0`) cho `npm test` exit 0, 14.364 pass, 0 fail (đo ở request P6 trước khi merge, cùng nội dung code; chưa chạy lại trên master mới); không chạy lại ở đầu.
- Lệnh kiểm lấy theo `CLAUDE.md` mục Commands [giả định: repo chưa có `project-knowledge/quality-bar.md`].
- `check-request.mjs` còn W7 cho AC1.1, AC1.2, AC2.1, AC3.1, AC3.2, AC4.1: các AC này kiểm bằng lệnh, không có test đáng viết; không thêm test chỉ để tắt cảnh báo.

## Review Focus
- Luật nào bị yếu đi khi mất chữ hoa (đặc biệt `vault-consul`: bốn luật thuộc ba nhóm bị hạ, bảng ở `design.md`).
- Chữ hoa đầu câu sai (`không` đầu câu, hoặc `Không` giữa câu) vì chuẩn hoá của AC2.1 không kiểm phần này.
- Nhãn `KHÔNG DÙNG` và `ĐANG DÙNG` còn đối ứng; câu bị hỏng nghĩa khi `KHÔNG` nằm trong cụm in đậm hay cặp ngoặc.

### Task 1: Hạ chữ hoa ở bốn skill backend
**Kind:** DOCS
**TDD:** không — đổi hoa thường trong tài liệu, kiểm bằng script đối chiếu
**Phủ AC:** AC1.1, AC1.2, AC2.1
**Ước lượng:** 25 phút
**Files:**
- Modify: `plugins/backend/skills/backend-migrate-vault-consul/SKILL.md`
- Modify: `plugins/backend/skills/backend-api-contract/SKILL.md`
- Modify: `plugins/backend/skills/backend-refactor/SKILL.md`
- Modify: `plugins/backend/skills/backend-code-review/SKILL.md`

**Interfaces:**
- Consumes: không có
- Produces: bốn file với chữ hoa như `design.md`

- [ ] **Step 1:** Ghi số đếm đầu (`grep -c` không dùng được cho lần xuất hiện; dùng script đếm lần xuất hiện): `vault-consul` 28, `api-contract` 20, `backend-refactor` 16, `backend-code-review` 13. Kết quả mong đợi: khớp `requirement.md`.
- [ ] **Step 2:** Chạy script đổi hoa thường (scratchpad) trên bốn file với danh sách giữ: `vault-consul` dòng 28, 130 (nhãn), 170, 187; ba file còn lại không giữ dòng nào. Script in từng chỗ đã đổi kèm ngữ cảnh để rà bằng mắt.
- [ ] **Step 3:** Rà từng chỗ đã đổi: chữ hoa đầu câu đúng (`Không` sau dấu chấm hoặc đầu mục, `không` giữa câu hoặc dòng nối tiếp); sửa tay các chỗ script đoán sai.
- [ ] **Step 4:** Chạy script đối chiếu chuẩn hoá với `master` cho bốn file; kết quả mong đợi: 0 dòng khác. Đếm lại: `vault-consul` 4 (ba chỗ giữ và nhãn), ba file còn lại 0.
- [ ] **Step 5:** Commit qua `core:git-workflow`, header `docs(backend): lower KHÔNG emphasis in four skills`.

### Task 2: Hạ chữ hoa ở data-olap-implement và frontend-code-review
**Kind:** DOCS
**TDD:** không — đổi hoa thường trong tài liệu, kiểm bằng script đối chiếu
**Phủ AC:** AC1.1, AC1.2, AC2.1
**Ước lượng:** 20 phút
**Files:**
- Modify: `plugins/data/skills/data-olap-implement/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-code-review/SKILL.md`

**Interfaces:**
- Consumes: không có
- Produces: hai file với chữ hoa như `design.md`; script đối chiếu khai đúng hai dòng khác ở `data-olap-implement`

- [ ] **Step 1:** Đếm đầu: `data-olap-implement` 17, `frontend-code-review` 15.
- [ ] **Step 2:** Chạy script đổi hoa thường: `data-olap-implement` giữ dòng 28, 30, 35 (riêng dòng 35 đổi ", KHÔNG commit" thành " hay commit, vì giá trị còn lại trong lịch sử git"), `frontend-code-review` không giữ dòng nào. Thêm tay ", vì có thể không khôi phục được" sau "khi chưa duyệt" ở dòng 30-31.
- [ ] **Step 3:** Rà từng chỗ đã đổi như Task 1 Step 3.
- [ ] **Step 4:** Chạy script đối chiếu cho hai file; kết quả mong đợi: `frontend-code-review` 0 dòng khác, `data-olap-implement` đúng hai dòng khác (dòng 30-31 và 35, đúng nguyên văn Global Constraints). Đếm lại: `data-olap-implement` 3, `frontend-code-review` 0.
- [ ] **Step 5:** Commit qua `core:git-workflow`, header `docs(data): lower KHÔNG emphasis in data-olap-implement and frontend-code-review`.

### Task 3: Bump, khoá version, kiểm toàn bộ và báo cáo
**Kind:** TOOLING
**TDD:** không — chạy lệnh bump/lock có sẵn và ghi tài liệu
**Phủ AC:** AC1.1, AC1.2, AC2.1, AC3.1, AC3.2, AC4.1
**Ước lượng:** 30 phút
**Files:**
- Modify: `plugins/backend/.manifest.json`, `plugins/data/.manifest.json`, `plugins/frontend/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Create: `docs/requests/2026-12-23-skill-caps-trim/report.md`
- Modify: `docs/requests/2026-12-22-claude56-instructions/assessment.md`

**Interfaces:**
- Consumes: sáu file đã sửa của Task 1 và 2
- Produces: không có

- [ ] **Step 1:** Bump patch `version`: `backend` 1.22.3 → 1.22.4, `data` 1.9.2 → 1.9.3, `frontend` 1.19.9 → 1.19.10 (master đã nhận P6 và nhánh này đã merge master vào); `npm run build`; `node cli/lib/versions.mjs --lock`; kết quả mong đợi: `node cli/lib/versions.mjs` báo "versions lock khớp build".
- [ ] **Step 2:** Chạy `node scripts/floor-score.mjs --json` (không `--lock`) và `node scripts/skill-size.mjs`; kết quả mong đợi: tổng floor 45.461 như trước, skill-size exit 0. Chạy `npm test`; kết quả mong đợi: exit 0, không ca đỏ (cơ sở 14.364 pass, 0 fail).
- [ ] **Step 3:** Chạy lại script đối chiếu cho cả sáu file và đếm cuối; ghi đầu ra vào báo cáo (AC1.1, AC1.2, AC2.1).
- [ ] **Step 4:** Tìm eval an toàn của ba plugin (`evals/backend`, `evals/data`, `evals/frontend`) có chạy được không bằng lệnh đọc (`ls`, đọc README của eval); không chạy eval gọi model nếu cần đăng nhập. Ghi vào báo cáo: "chưa đo hành vi model" nếu không chạy được (AC4.1).
- [ ] **Step 5:** Viết `report.md` (tiếng Việt có dấu): bảng AC → bằng chứng; đầu ra script; bảng "Luật thuộc ba nhóm bị hạ" (nhắc lại cho G3); điều chưa đo (hành vi model trên 5.6, chữ thường có làm model coi nhẹ luật không), ghi `[Inference]` hay `[Unverified]` đúng chỗ; ghi chú rằng P6 merge vào master giữa chừng nên nhánh đã merge master trước khi bump.
- [ ] **Step 6:** Thêm vào mục P7 của `assessment.md` một ghi chú ngắn: kết quả, và rằng "phần lớn nằm ở Ranh giới an toàn" không đúng cho `vault-consul` (1 trên 28); không sửa phần khác.
- [ ] **Step 7:** Commit qua `core:git-workflow`, header `chore(skills): bump plugin versions for KHÔNG caps trim; docs: report for skill-caps-trim`.
