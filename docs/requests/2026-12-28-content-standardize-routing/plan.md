# Chuẩn hoá nội dung mọi plugin và routing (P1) Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Đóng 11 lỗi nội dung, áp ADR-0014, đưa routing đạt positive ≥ 90% và negative ≥ 95%, đưa ba `SKILL.md` xuống ≤ 12.000 ký tự.
**Architecture:** Chỉ sửa nội dung chiếu (`core/`, `plugins/`, `workflows/`), thêm một script Node cho `engineering-spec-backfill`, thêm pin và fixture. Không đụng `cli/`, `adapters/`.
**Tech Stack:** Markdown, Node ESM không dependency.
**Spec:** design.md
**Kiểm thử:** TDD
**Kiểm thử BE:** TDD
**Requirement:** requirement.md

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| 8 file backend, 2 file `data-db-migration` | tên file tech stack | 1 |
| 4 file vault mount, README vault-consul, `frontend-testing/SKILL.md`, `plugins/{data,backend}/shared/principles.md`, `plugins/_cowork.json` | lỗi lẻ A2–A4, A9, A10 | 2 |
| `engineering-spec-writing`, `engineering-adr`, `engineering-task-breakdown` (SKILL.md), `workflows/feature/references/error-matrix.md`, `core/skills/plan-execution/references/ask-user.md` | cách hỏi và thẻ tách task | 3 |
| `README.md`, `README_VI.md`, `git-workflow`, `git-release`, `engineering-release-notes` (SKILL.md) | bảng skill và changelog | 4 |
| 5 `SKILL.md`, `migration-workflow.md`, README vault-consul | ADR-0014 | 5 |
| `data-oltp-implement` (SKILL.md, 2 reference), `plugins/data/shared/principles.md` | chính sách down theo công cụ | 6 |
| `engineering-spec-backfill/scripts/check-backfill.mjs` (mới), `SKILL.md` | bốn kiểm cơ học | 7 |
| `engineering-quality-gate/SKILL.md`, `references/go-live.md` (mới) | gọt quality-gate | 8 |
| `engineering-spec-writing/SKILL.md`, `references/spec-structure.md` | gọt spec-writing | 9 |
| `description` của khoảng 40 `SKILL.md`/`WORKFLOW.md`, `test/routing/*.json` | routing | 10 |
| 4 `SKILL.md` data draft, `test/routing/draft/*.json` (mới) | Verification và fixture draft | 11 |
| 7 `.manifest.json`, 4 file khoá, `design.md` | bump, khoá, số đo | 12 |

## Global Constraints

- Không sửa `cli/`, `adapters/`; trong `test/` chỉ sửa `test/content/`, `test/routing/` và file khoá. Không sửa `test/contract/`.
- Không chạm `evals/baseline/`, `docs/requests/2026-12-25-aip-upgrade-roadmap/`, `CHANGELOG.md` và thư mục `docs/requests/` cũ.
- Floor tổng ≤ 45.993. Vượt thì dừng, hỏi người dùng; không đổi `test/floor/floor.lock.json`.
- Tổng `description` xuất bản ≤ 18.500, mỗi cái ≤ 1.024.
- Không `SKILL.md` nào trong `test/skill-size.lock.json` được to ra. `backend-migrate-vault-consul` ròng ≤ 0; `backend-migrate-architecture` thêm tối đa 10 ký tự.
- Không xoá, không sửa fixture routing có sẵn. Không sửa `description` của `backend-testing`, `backend-code-review`, `backend-api-contract`, `backend-refactor`, `engineering-api-research`, `backend-llm-integration`; không thêm fixture cho `backend-llm-integration`.
- Không tên project cụ thể trong `core/`, `plugins/`, `workflows/`, `test/routing/`.
- Pin cũ đỏ vì chữ đã dời hoặc đổi theo design thì sửa theo nội dung mới, giữ nguyên nghĩa kiểm.
- Chưa bump `.manifest.json` trước Task 12; test version đỏ trước đó là bình thường.
- Tiếng Việt có dấu, UTF-8 không BOM, LF. Commit header tiếng Anh, body tiếng Việt, `git commit -F`, không `Co-Authored-By`.

## Review Focus

1. Câu "DỪNG" bị bỏ nhưng nhánh protected hoặc chưa có plan vẫn phải dừng: pin Task 5 kiểm cả hai điều kiện ở đủ 5 skill.
2. `check-backfill.mjs` chạy trên Windows với đường dẫn có dấu cách, file CRLF, placeholder `<…>` chưa thay: test Task 7.
3. Trigger chép gần nguyên câu fixture làm điểm routing ảo: Task 10 chạy phép so 8 từ liên tiếp.
4. Gọt làm rơi quy tắc an toàn (go-live, spike, không in secret): review Task 8, 9 đối chiếu từng đoạn bị dời còn ở `SKILL.md` hoặc reference được trỏ.
5. Negative routing không có đệm (ngưỡng 164/172): đo sau mỗi đợt sửa ở Task 10, đo lại ở Task 12.

### Task 1: Đổi `stack-profile` thành `tech-stack.yml`
**Kind:** DOCS
**TDD:** không — đổi tên file trong văn bản, kiểm bằng grep
**Ước lượng:** 10'
**Phủ AC:** AC2.1
**Files:** (10 file, vượt trần 5: cùng một phép thay chuỗi, mỗi file 1–2 dòng)
- Modify: `plugins/backend/agents/backend-test-writer.md`
- Modify: `plugins/backend/skills/backend-code-review/SKILL.md`
- Modify: `plugins/backend/skills/backend-migrate-architecture/SKILL.md`
- Modify: `plugins/backend/skills/backend-migrate-vault-consul/SKILL.md`
- Modify: `plugins/backend/skills/backend-migrate-vault-consul/README.md`
- Modify: `plugins/backend/skills/backend-migrate-vault-consul/references/spring-boot/README.md`
- Modify: `plugins/backend/skills/backend-refactor/SKILL.md`
- Modify: `plugins/backend/skills/backend-testing/SKILL.md`
- Modify: `plugins/data/skills/data-db-migration/SKILL.md`
- Modify: `plugins/data/skills/data-db-migration/references/adopt/inventory-checklist.md`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Thay `stack-profile.md` và `stack-profile` bằng `tech-stack.yml`; chỗ ghi cả hai tên (`backend-refactor`, `backend-code-review`) rút còn một.
- [ ] **Step 2:** Đối chiếu: `backend-init` sinh đúng `project-knowledge/tech-stack.yml`. `grep -rn "stack-profile" core plugins workflows` không còn dòng nào.
- [ ] **Step 3:** `node test/validate.mjs --only content` xanh, rồi commit.

### Task 2: Sửa lỗi lẻ A2, A3, A4, A9, A10
**Kind:** DOCS
**TDD:** không — sửa văn bản và một dòng JSON, kiểm bằng grep
**Ước lượng:** 10'
**Phủ AC:** AC2.1
**Files:** (9 file, mỗi file 1–3 dòng)
- Modify: `plugins/backend/skills/backend-migrate-vault-consul/scripts/seed-vault.sh`
- Modify: `plugins/backend/skills/backend-migrate-vault-consul/references/spring-boot/README.md`
- Modify: `plugins/backend/skills/backend-migrate-vault-consul/references/spring-boot/application.yml`
- Modify: `plugins/backend/skills/backend-migrate-vault-consul/references/spring-boot/env.example`
- Modify: `plugins/backend/skills/backend-migrate-vault-consul/README.md`
- Modify: `plugins/frontend/skills/frontend-testing/SKILL.md`
- Modify: `plugins/data/shared/principles.md`
- Modify: `plugins/backend/shared/principles.md`
- Modify: `plugins/_cowork.json`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** A2: mount `dls-hcm` thành `secret` (giá trị mặc định và ví dụ đường dẫn). A3: "workflow-kit" thành `aip`. A4: thư mục presentational `ui` thành `components/`. A9: bỏ số `ADR-0004`, viết "ADR chốt ở init". A10: thêm `"data:data-olap-ingest"` cạnh các mục data.
- [ ] **Step 2:** `grep -rn "dls-hcm\|workflow-kit\|ADR-0004" core plugins workflows`: chỉ còn chỗ không thuộc mục A (nêu từng dòng còn lại trong báo cáo).
- [ ] **Step 3:** `npm run build` thoát 0 (có `build/cowork/data-olap-ingest.zip` hoặc thư mục tương ứng), rồi commit.

### Task 3: Hỏi gom một thẻ và hàng thẻ tách task
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC2.1
**Files:**
- Modify: `plugins/engineering/skills/engineering-spec-writing/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-adr/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-adr/references/decision-facilitation.md` (thêm khi làm: cùng câu "hỏi TỪNG câu", cần cho AC2.1)
- Modify: `plugins/engineering/skills/engineering-task-breakdown/SKILL.md`
- Modify: `workflows/feature/references/error-matrix.md`
- Modify: `core/skills/plan-execution/references/ask-user.md`
- Test: `test/content/31-workflow-self-sufficient.pin.mjs`
- Test: `test/content/64-approve-next-skill.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: hàng `Checkpoint tách task` trong bảng cổng của `ask-user.md`

- [ ] **Step 1:** Pin 31: đổi phép kiểm "hỏi từng câu" thành "gom một thẻ" (ghi `AC2.1`). Pin 64: `engineering-task-breakdown/SKILL.md` trỏ `ask-user.md`, nêu `Checkpoint tách task`, không chứa `Duyệt / Sửa`; `ask-user.md` có hàng đó.
- [ ] **Step 2:** `node test/validate.mjs --only 31-workflow` và `--only 64-approve`: đỏ.
- [ ] **Step 3:** A5 (spec-writing hai chỗ, adr hai chỗ, error-matrix một chỗ) và A7 (thêm hàng, SKILL trỏ tới hàng).
- [ ] **Step 4:** Hai lệnh trên xanh, rồi commit.

### Task 4: Bảng skill trong README và gom changelog
**Kind:** DOCS
**TDD:** không — văn bản cho người đọc và skill
**Ước lượng:** 15'
**Phủ AC:** AC2.1
**Files:**
- Modify: `README.md`
- Modify: `README_VI.md`
- Modify: `core/skills/git-workflow/SKILL.md`
- Modify: `core/skills/git-release/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-release-notes/SKILL.md`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** A6: hàng `engineering` ở hai README liệt kê đủ 15 skill theo `plugins/engineering/skills/`.
- [ ] **Step 2:** A11: cách viết nội dung chỉ ở `engineering-release-notes`; `git-workflow` chỉ gom lịch sử rồi trỏ sang; `git-release` giữ fallback tối thiểu khi chưa cài release-notes; bỏ đoạn lặp trong `release-notes`.
- [ ] **Step 3:** Bảng `khẳng định → file:line → khớp|lệch` cho 15 tên skill và các câu trỏ skill; `npm run build` rồi `node test/validate.mjs --only content` xanh; commit.

### Task 5: ADR-0014, bỏ điểm dừng trước commit riêng
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC2.7
**Files:** (7 file production, một quyết định, pin chỉ xanh khi đủ cả 17 chỗ)
- Modify: `plugins/backend/skills/backend-testing/SKILL.md`
- Modify: `plugins/backend/skills/backend-migrate-architecture/SKILL.md`
- Modify: `plugins/backend/skills/backend-migrate-vault-consul/SKILL.md`
- Modify: `plugins/backend/skills/backend-migrate-vault-consul/README.md`
- Modify: `plugins/frontend/skills/frontend-testing/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-migrate-architecture/SKILL.md`
- Modify: `plugins/frontend/skills/frontend-migrate-architecture/references/migration-workflow.md`
- Test: `test/content/82-commit-stop.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Viết pin (`AC2.7`): cả 7 file không còn câu dừng trước commit riêng ("DỪNG" đi với "commit"); mỗi file trỏ `core:git-workflow` bước 7; 5 `SKILL.md` nêu cả nhánh protected và chưa có plan đã duyệt.
- [ ] **Step 2:** `node test/validate.mjs --only 82-commit-stop`: đỏ.
- [ ] **Step 3:** Sửa 17 chỗ theo design mục B, câu thay: "Điểm dừng trước commit theo `core:git-workflow` bước 7: dừng ở nhánh protected hoặc khi chưa có plan đã duyệt." Chỗ trong ô bảng (T5, T6, G6) dùng bản ngắn cùng nghĩa.
- [ ] **Step 4:** Lệnh trên xanh; `node scripts/skill-size.mjs` không ngoại lệ nào tăng; commit.

### Task 6: Chính sách `down` theo công cụ cho data
**Kind:** DOCS
**TDD:** không — văn bản của skill chưa publish
**Ước lượng:** 15'
**Phủ AC:** AC2.1
**Files:**
- Modify: `plugins/data/skills/data-oltp-implement/SKILL.md`
- Modify: `plugins/data/skills/data-oltp-implement/references/schema-and-migration.md`
- Modify: `plugins/data/skills/data-oltp-implement/references/integrity-tests.md`
- Modify: `plugins/data/shared/principles.md`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Viết theo design mục E. Công cụ có rollback (Liquibase `rollback`, Alembic `downgrade`): viết và thử up → rollback → up trên DB tạm. Công cụ chỉ tiến (Flyway Community): không viết `down`, ghi SQL bù dạng văn bản và cách khôi phục. Sửa cả `description`, mục lục reference nếu đổi tên H2.
- [ ] **Step 2:** Bảng `khẳng định → file:line → khớp|lệch`, đối chiếu với `data-db-migration` và agent `data-migration-writer`.
- [ ] **Step 3:** `npm run build` rồi `node test/validate.mjs --only content` và `--only references` xanh; commit.

### Task 7: `check-backfill.mjs`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC2.9, AC2.5
**Files:**
- Create: `plugins/engineering/skills/engineering-spec-backfill/scripts/check-backfill.mjs`
- Modify: `plugins/engineering/skills/engineering-spec-backfill/SKILL.md`
- Test: `test/content/83-check-backfill.pin.mjs`

**Interfaces:**
- Consumes: `check-citations.mjs <spec.md> --root <gốc repo>`, `check-request.mjs <thư mục request>`
- Produces: `node check-backfill.mjs --root <gốc repo> --tmp <thư mục tạm> --check-request <đường dẫn check-request.mjs> <năng-lực>...`; exit 0 đạt, 1 có phát hiện, 2 lỗi đầu vào; mỗi phát hiện một dòng mở đầu `[a]`, `[b]`, `[c]` hoặc `[d]`

- [ ] **Step 1:** Test (`AC2.9`) dựng repo git tạm: spec hợp lệ → exit 0; R thiếu `Nguồn` → `[c]`; request nguồn chưa `merged` → `[c]`; trích dẫn hỏng → `[a]`; trùng ID → `[b]`; file đổi ngoài `docs/specs/` → `[d]`; thiếu tham số hoặc còn `<…>` → exit 2; đường dẫn có dấu cách và spec CRLF chạy được. Thêm phép kiểm `SKILL.md` trỏ script và không còn khối bash bước 5 (`AC2.5`, `AC2.9`). Test không gọi bash.
- [ ] **Step 2:** `node test/validate.mjs --only 83-check-backfill`: đỏ.
- [ ] **Step 3:** Viết script, giữ điều kiện của bốn kiểm (a)–(d) trong bước 5 của `SKILL.md`; thư mục tạm do script tự dọn.
- [ ] **Step 4:** Test xanh. Chạy một lần khối bash gốc trên cùng bộ mẫu bằng Git Bash, so tập dòng bị báo, ghi kết quả vào ledger.
- [ ] **Step 5:** Thay khối bash trong `SKILL.md` bằng lệnh gọi script, cập nhật mục công cụ được dùng; `node scripts/skill-size.mjs` cho thấy file ≤ 12.000; commit.

### Task 8: Gọt `engineering-quality-gate`
**Kind:** TOOLING
**TDD:** không — dời chữ, pin 55 và contract 81, 82 là phép kiểm
**Ước lượng:** 25'
**Phủ AC:** AC2.5
**Files:**
- Modify: `plugins/engineering/skills/engineering-quality-gate/SKILL.md`
- Create: `plugins/engineering/skills/engineering-quality-gate/references/go-live.md`
- Modify: `test/content/55-golive-security-gate.pin.mjs` (chỉ khi một phép kiểm phải theo đoạn đã dời)

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Dời khối go-live sang `references/go-live.md` (có `## Mục lục` nếu hơn 100 dòng), link ở "Bản đồ tài liệu"; giữ dòng "Tên nguồn hợp lệ: …" trong `SKILL.md`; link trong file mới bỏ tiền tố `references/`.
- [ ] **Step 2:** Cô đọng "Ranh giới an toàn" và "Bản đồ tài liệu", không bỏ quy tắc nào, đến khi `node scripts/skill-size.mjs` cho ≤ 12.000.
- [ ] **Step 3:** `npm run build`, `node test/validate.mjs --only content`, `--only references`, `--only engineering-skill-frame` xanh; commit.

### Task 9: Gọt `engineering-spec-writing`
**Kind:** TOOLING
**TDD:** không — dời chữ, pin 31, 36, 43, 54 và contract 81, 82 là phép kiểm
**Ước lượng:** 25'
**Phủ AC:** AC2.5
**Files:**
- Modify: `plugins/engineering/skills/engineering-spec-writing/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-spec-writing/references/spec-structure.md`
- Modify: `test/content/31-workflow-self-sufficient.pin.mjs` (chỉ khi một phép kiểm phải theo đoạn đã dời)

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Dời handoff FIS và chi tiết bước 6–7 sang `spec-structure.md`; cô đọng đoạn spike giả định, Verification và "Bản đồ tài liệu". Giữ câu "2–3 hướng … không bỏ phần này", `## Verification` là H2.
- [ ] **Step 2:** `node scripts/skill-size.mjs` cho ≤ 12.000; `npm run build`, `node test/validate.mjs --only content`, `--only references`, `--only engineering-skill-frame` xanh; commit.

### Task 10: Routing: `description` và fixture
**Kind:** TOOLING
**TDD:** không — thước đo là `routing-score` cùng contract 56, 72, 82 đã có
**Ước lượng:** 30'
**Phủ AC:** AC2.2, AC2.6, AC2.3
**Files:** (hơn 5 file: ngân sách 18.500 và tỉ lệ routing chỉ đo được trên cả tập)
- Modify: `core/skills/*/SKILL.md` (chỉ dòng `description`)
- Modify: `plugins/*/skills/*/SKILL.md` (chỉ dòng `description`, trừ 6 skill nêu ở Global Constraints)
- Modify: `workflows/{bugfix,feature,performance,security-review}/WORKFLOW.md` (chỉ dòng `description`)
- Test: `test/routing/<id>.json` của các skill trong cặp nhầm (chỉ thêm câu)

**Interfaces:**
- Consumes: bộ sửa đã đo ở spike, `.aip/runs/2026-12-28-content-standardize-routing/root/routing-edits.json` (định dạng `{skillId: [[cũ, mới]]}`, áp vào `description`)
- Produces: không có

- [ ] **Step 1:** Áp `routing-edits.json` (bỏ mục của 6 skill pin). Kỳ vọng `routing-score`: positive ≥ 216/239, negative ≥ 164/172.
- [ ] **Step 2:** Thêm câu "Không dùng khi" cho cặp nhầm còn thiếu: `backend-fix`/`frontend-fix`/`engineering-debugging`, `*-testing`/`engineering-tdd`, `*-performance`/`workflow-performance`, `aip-status`/`*-code-review`. Mỗi câu thêm đi kèm gọt tương đương để tổng ≤ 18.500.
- [ ] **Step 3:** Thêm fixture cho các cặp đó (mỗi cặp ≥ 1 positive skill đúng, ≥ 1 negative skill nhầm), không chép câu trigger.
- [ ] **Step 4:** So từng trigger mới với fixture cùng id: không trùng 8 từ liên tiếp.
- [ ] **Step 5:** `node scripts/routing-score.mjs`, `node scripts/floor-score.mjs` (tổng ≤ 45.993), `node test/validate.mjs --only routing`, `--only description`, `--only engineering-skill-frame` xanh; commit. Không đạt 90%/95% thì ghi số thiếu theo plugin vào design cho P3.

### Task 11: Verification và fixture cho 4 skill data draft
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC2.8
**Files:**
- Modify: `plugins/data/skills/data-init/SKILL.md`
- Modify: `plugins/data/skills/data-oltp-implement/SKILL.md`
- Modify: `plugins/data/skills/data-olap-implement/SKILL.md`
- Modify: `plugins/data/skills/data-olap-ingest/SKILL.md`
- Create: `test/routing/draft/{data-init,data-oltp-implement,data-olap-implement,data-olap-ingest}.json`
- Test: `test/content/84-routing-draft.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Test (`AC2.8`): mỗi id draft có file ở `test/routing/draft/` cùng hình dạng với fixture đã publish, ≥ 3 positive và ≥ 2 negative; không id nào trùng file ở `test/routing/`; 4 `SKILL.md` có H2 `## Verification`.
- [ ] **Step 2:** `node test/validate.mjs --only 84-routing-draft`: đỏ.
- [ ] **Step 3:** Thêm 4 file fixture và mục Verification (tiêu chí kiểm được, lấy từ quy trình của chính skill).
- [ ] **Step 4:** Lệnh trên và `--only routing` xanh; commit.

### Task 12: Bump, build, khoá, số đo
**Kind:** TOOLING
**TDD:** không — bước phát hành, kiểm bằng `npm test`
**Ước lượng:** 20'
**Phủ AC:** AC2.10, AC2.3, AC2.4, AC2.5, AC2.1
**Files:**
- Modify: `core/.manifest.json`, `workflows/.manifest.json`, `plugins/{backend,data,engineering,frontend,ops}/.manifest.json`
- Modify: `plugins/_versions.lock.json`, `test/routing/rank1.lock.json`, `test/skill-size.lock.json`
- Modify: `docs/requests/2026-12-28-content-standardize-routing/design.md`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Bump mỗi manifest một lần, `npm run build`, `node cli/lib/versions.mjs --lock`.
- [ ] **Step 2:** `node scripts/routing-score.mjs --lock`, `node scripts/skill-size.mjs --lock`, `node scripts/floor-score.mjs --json` (tổng ≤ 45.993; vượt thì dừng và hỏi).
- [ ] **Step 3:** `node test/validate.mjs --only versions` thoát 0 (AC2.10).
- [ ] **Step 4:** Ghi cột Kết quả của bảng A (commit hoặc lý do bỏ) và số đo trước/sau vào `design.md`; commit.
