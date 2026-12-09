# Duyệt spec hoặc plan xong thì bấm được skill kế tiếp Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Hàng G1 và G2 của bảng cổng trong `ask-user.md` có dạng 4 lựa chọn nối sang skill kế khi skill chạy độc lập; hai `SKILL.md` trỏ tới hàng đó; một file pin giữ tham chiếu không chết.
**Architecture:** Một nguồn: hai ô "Lựa chọn" trong `core/skills/plan-execution/references/ask-user.md`. Hai `SKILL.md` của plugin `engineering` chỉ trỏ tới hàng. Một file pin `test/content/` kiểm token, số lựa chọn và id skill.
**Tech Stack:** Markdown, Node ESM (module pin của `test/validate.mjs`), `node cli/lib/versions.mjs --lock`.
**Spec:** design.md
**Requirement:** không có

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `test/content/64-approve-next-skill.pin.mjs` | Pin AC1.1, AC1.2, AC3.1: token, 4 lựa chọn, số cột, id skill có thật, hai `SKILL.md` trỏ `ask-user.md` | Task 1, Task 2 |
| `core/skills/plan-execution/references/ask-user.md` | Nguồn duy nhất của lựa chọn ở hàng G1 và G2 | Task 1 |
| `plugins/engineering/skills/engineering-spec-writing/SKILL.md` | Dòng checkpoint (dòng 41) trỏ hàng G1 thay vì chép danh sách | Task 2 |
| `plugins/engineering/skills/engineering-plan-writing/SKILL.md` | Bước 7 trỏ hàng G2 thay vì chép danh sách | Task 2 |
| `core/.manifest.json`, `plugins/engineering/.manifest.json` | Bump version vì nội dung chiếu đổi | Task 3 |
| `plugins/_versions.lock.json` | Khoá version sinh bằng `versions.mjs --lock` | Task 3 |

Không sửa: `test/content/63-next-step.pin.mjs`, `test/content/63-tdd-gate.pin.mjs`, `test/content/36-brainstorming-routing.pin.mjs` (chỉ chạy lại làm lưới). Đã grep `evals/` và `test/` chuỗi `Duyệt / Sửa`: không có chỗ nào dựa vào dạng 3 lựa chọn của hai skill này.

## Global Constraints

- Dạng chạy độc lập của hàng G1, nguyên văn: `Duyệt và chạy <skill kế> ngay / Duyệt, chưa chạy / Sửa design / Dừng`, skill kế là `engineering-plan-writing` (cỡ dự án) hoặc `plan-execution` (cỡ thay đổi nhỏ). Dạng do workflow điều phối: `Duyệt / Sửa design / Dừng`.
- Dạng chạy độc lập của hàng G2, nguyên văn: `Duyệt và chạy plan-execution ngay / Duyệt, chưa chạy / Sửa plan / Dừng`. Dạng do workflow điều phối: `Duyệt (chạy liền tới G3) / Sửa plan / Dừng`.
- "Duyệt và chạy ngay" đứng đầu và kèm "(Recommended)" ở cả hai hàng (Q3 đã duyệt).
- Thứ tự hàng bảng giữ nguyên: G1, Gate Kiểm thử, G2. Hàng G1 vẫn chứa `Tiếp theo:`. Hàng G2 vẫn chứa `cột TDD` và `**Kiểm thử:**`. Cột "Liệt kê" và "Mở ở pane" của hai hàng không đổi.
- Mỗi hàng bảng vẫn đúng 4 ô; không dùng ký tự `|` trong nội dung ô.
- `ask-user.md` giữ dưới 100 dòng (ngưỡng mục lục của contract `81-references`).
- Không thêm quy tắc đánh số vào `ask-user.md`; "Duyệt, chưa chạy" dùng quy tắc 6 sẵn có (kết thúc bằng `Tiếp theo: <skill kế>`).
- Hai `SKILL.md` không còn chép chuỗi `Duyệt / Sửa`, không đổi `description`, không thêm mục mới.
- Trước khi sửa `core/` hoặc `plugins/`: gọi skill `aip-add-content`.
- Commit qua skill `core:git-workflow`: header tiếng Anh, body tiếng Việt có dấu, `git commit -F`, không `Co-Authored-By`. Mỗi lệnh Bash một lệnh, không `&&`.
- File UTF-8 không BOM, LF.
- Spec sống `docs/specs/workflows/spec.md` (R40, "thêm") được ghi ở bước gộp của `finish.md`, không phải task của plan này.

## Review Focus

- Hàng G1 hoặc G2 dài làm lệch số ô của bảng markdown: pin 64 ở Task 1 đếm 4 ô cho hai hàng.
- Đổi chữ ở hàng G1 hoặc G2 làm đỏ pin cũ: Task 1 chạy lại `63-next-step`, `63-tdd-gate`, `36-brainstorming-routing`.
- Id skill sai chính tả hoặc skill bị đổi tên về sau: pin 64 (b) ở Task 1 kiểm thư mục skill tồn tại.
- Hàng G1 thiếu một trong hai skill kế (cỡ dự án và cỡ thay đổi nhỏ): pin 64 (a) ở Task 1 kiểm hàng G1 chứa cả `engineering-plan-writing` và `plan-execution`.
- `SKILL.md` còn sót danh sách `Duyệt / Sửa` hoặc mất dòng trỏ `ask-user.md`: pin 64 (c) ở Task 2.

AC1.3 không có test riêng: nó dùng lại quy tắc 6 đã có token pin ở `63-next-step`; Task 1 chỉ kiểm bằng đọc diff rằng hàng nêu "Duyệt, chưa chạy" kết thúc bằng dòng `Tiếp theo:`. AC4.1 và AC4.2 cũng không có test nhắc ID: chúng được đo bằng `--only versions` và `npm test`, nên `check-request.mjs` còn W7 cho ba AC này ở G3 (và W9 tới khi Task 1 tạo pin); pin 64 đặt ID AC1.1, AC1.2, AC2.1, AC3.1 trong thông điệp assert để tắt W7 của bốn AC còn lại.

### Task 1: Pin 64 và hai hàng G1, G2 của ask-user.md
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC3.1
**Files:**
- Create: `test/content/64-approve-next-skill.pin.mjs`
- Modify: `core/skills/plan-execution/references/ask-user.md`
- Test: `test/content/64-approve-next-skill.pin.mjs`

**Interfaces:**
- Consumes: hàng `| G1 duyệt design` và `| G2 duyệt plan` của `ask-user.md`; khuôn pin `export default async function run({ ok, ctx })` như `test/content/63-next-step.pin.mjs`; hàm sẵn có `ctx.fs`, `ctx.path`, `ctx.REPO_ROOT`.
- Produces: module pin `test/content/64-approve-next-skill.pin.mjs` (hàm `run`) kiểm hai hàng G1, G2 (AC1.1, AC1.2, AC3.1 a và b); hai ô "Lựa chọn" mới ở G1 và G2 theo Global Constraints.

- [ ] **Step 1: Baseline.** `npm run build`, rồi `npm test`. Ghi số pass/fail vào ledger làm mốc cho AC4.2. Mốc có sẵn đỏ: `P4e AC1.3`, lệnh chạy lại `node test/validate.mjs --build --only 94-permission-modes`; ca khác đỏ thì ghi nguyên văn, không sửa.
- [ ] **Step 2: Viết pin đỏ.** Tạo `64-approve-next-skill.pin.mjs`. Đọc `ask-user.md`, lấy hai hàng bắt đầu bằng `| G1 duyệt design` và `| G2 duyệt plan`. Assert: (a1) mỗi hàng tách theo `|` ra đúng 4 ô dữ liệu; (a2) ô "Lựa chọn" của G1 chứa chuỗi `Duyệt và chạy`, `Duyệt, chưa chạy`, `Sửa design`, `Dừng` và cả hai id `engineering-plan-writing`, `plan-execution`; ô của G2 chứa `Duyệt và chạy plan-execution ngay`, `Duyệt, chưa chạy`, `Sửa plan`, `Dừng`; (a3) bốn lựa chọn của dạng chạy độc lập tách bằng ` / ` (đếm đúng 4, giới hạn 4 lựa chọn của công cụ hỏi, như pin 36 dòng 17–19); (b) mọi id trong backtick của hai hàng khớp `^[a-z]+(-[a-z]+)*$` và là thư mục `core/skills/<id>` hoặc `plugins/*/skills/<id>` (bỏ qua token có `<`, `>`, khoảng trắng, `.`, `/`). Chạy `node test/validate.mjs --build --only 64-approve-next-skill`; kỳ vọng đỏ ở (a2), (a3). Ghi `tdd.red`.
- [ ] **Step 3: Sửa hai ô "Lựa chọn".** Sửa ô thứ tư của hàng G1 và G2 trong `ask-user.md` theo Global Constraints, theo khuôn câu của hàng "Thẻ duyệt brief" (câu nêu dạng chạy độc lập và điều kiện áp, rồi câu nêu dạng do workflow điều phối). G1 nêu thêm bảng "skill kế" của design: cỡ dự án → `engineering-plan-writing`, cỡ thay đổi nhỏ → `plan-execution`. Nêu "Duyệt, chưa chạy" kết thúc bằng dòng `Tiếp theo: <skill kế>` (AC1.3). Giữ nguyên chữ còn lại của hai hàng. Chạy lại pin 64; kỳ vọng xanh. Ghi `tdd.green`.
- [ ] **Step 4: Chạy lưới pin cũ.** `node test/validate.mjs --build --only 63-next-step`, `--only 63-tdd-gate`, `--only 36-brainstorming-routing`, `--only 81-references`; kỳ vọng 0 fail ở cả bốn.
- [ ] **Step 5: Commit** qua `core:git-workflow`, ví dụ `feat(core): offer next-skill choices at spec and plan approval`.

### Task 2: Hai SKILL.md trỏ tới hàng G1 và G2
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 15'
**Phủ AC:** AC2.1, AC3.1
**Files:**
- Modify: `plugins/engineering/skills/engineering-spec-writing/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-plan-writing/SKILL.md`
- Modify: `test/content/64-approve-next-skill.pin.mjs`
- Test: `test/content/64-approve-next-skill.pin.mjs`

**Interfaces:**
- Consumes: module pin `test/content/64-approve-next-skill.pin.mjs` (hàm `run`) và hai hàng G1, G2 từ Task 1.
- Produces: assert (c) trong cùng pin: hai `SKILL.md` chứa `ask-user.md` và không chứa `Duyệt / Sửa`; dòng checkpoint của mỗi skill nêu hàng `G1` (spec-writing) hoặc `G2` (plan-writing).

- [ ] **Step 1: Thêm assert (c) đỏ.** Trong pin 64 đọc hai `SKILL.md`; assert mỗi file chứa `ask-user.md`, không chứa `Duyệt / Sửa`; `engineering-spec-writing` chứa `hàng G1`, `engineering-plan-writing` chứa `hàng G2`. Chạy `node test/validate.mjs --build --only 64-approve-next-skill`; kỳ vọng đỏ ở (c). Ghi `tdd.red`.
- [ ] **Step 2: Sửa dòng 41 của `engineering-spec-writing/SKILL.md`.** Thay phần ngoặc "hỏi bằng lựa chọn Duyệt / Sửa / Dừng" bằng cụm trỏ tới hàng G1 của bảng cổng trong `ask-user.md` (chạy độc lập thì có thêm lựa chọn chạy skill kế). Giữ "mở `requirement.md`/`design.md` ở pane" và câu "mỗi file ... một gate duyệt riêng" nguyên văn.
- [ ] **Step 3: Sửa bước 7 của `engineering-plan-writing/SKILL.md`.** Thay "(Duyệt / Sửa plan / Dừng)" bằng cụm trỏ tới hàng G2; giữ "Câu hỏi còn lại gom vào một tin nhắn."
- [ ] **Step 4: Chạy lại pin 64** và `node test/validate.mjs --build --only 40-conventions`; kỳ vọng 0 fail. Ghi `tdd.green`.
- [ ] **Step 5: Commit** qua `core:git-workflow`, ví dụ `docs(engineering): point spec and plan checkpoints at the gate table`.

### Task 3: Bump version, build, khoá, chạy đủ bộ test
**Kind:** TOOLING
**TDD:** không — chỉ bump version và chạy kiểm; test của AC4.1 (`--only versions`) và AC4.2 (`npm test`) đã có sẵn
**Ước lượng:** 15'
**Phủ AC:** AC4.1, AC4.2
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/engineering/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/validate.mjs`

**Interfaces:**
- Consumes: nội dung đã đổi ở Task 1 và Task 2.
- Produces: `core` 1.47.3 và `engineering` 2.21.2 (patch; builder đổi nếu `--only versions` đòi khác), lock khớp build.

- [ ] **Step 1: Bump.** Tăng `version` trong `core/.manifest.json` (1.47.2 → 1.47.3) và `plugins/engineering/.manifest.json` (2.21.1 → 2.21.2).
- [ ] **Step 2: Build và khoá.** `npm run build`, rồi `node cli/lib/versions.mjs --lock`. Lock từ chối thì đọc thông báo: thường là plugin khác ship bản sao `ask-user.md` cần bump (request trước phải bump `backend`, `frontend` vì bản sao baseline); bump đúng plugin được nêu rồi chạy lại.
- [ ] **Step 3: Kiểm.** `node test/validate.mjs --build --only versions`; kỳ vọng 0 fail.
- [ ] **Step 4: Chạy đủ.** `npm test` một lần; so với mốc Task 1 Step 1: không có test đỏ mới. Suite đầu đỏ làm `npm test` dừng sớm thì chạy riêng các suite sau, đúng như ghi chú ở request trước.
- [ ] **Step 5: Commit** qua `core:git-workflow`, ví dụ `chore(core): bump core and engineering for next-skill approval card`.
