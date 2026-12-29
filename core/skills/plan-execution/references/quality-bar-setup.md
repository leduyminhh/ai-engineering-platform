# Quality bar: dò lệnh, hỏi một thẻ, ghi file

Thủ tục dùng chung cho mọi điểm cần `project-knowledge/quality-bar.md` của project đích: workflow, `plan-execution`,
`engineering-plan-writing`. File đã có thì chỉ đọc. Hỏi người dùng theo [ask-user.md](ask-user.md).

## Mục lục

- Khi nào kiểm file
- Dò lệnh và ngưỡng
- Hỏi một thẻ
- Ghi file và commit
- Bỏ qua phần hỏi và đường nhanh
- Ai đọc file

## Khi nào kiểm file

Kiểm `project-knowledge/quality-bar.md` ở gốc repo trước mọi bước khác.

- **Có file, có mục `## Lệnh kiểm`:** đọc lệnh, ngưỡng, phạm vi và mục `## Review`. Không hỏi, không ghi.
  **Đã có file thì không hỏi** ở bất kỳ điểm đọc nào, kể cả khi request mới khác request trước.
- **Có file nhưng thiếu `## Lệnh kiểm`:** ghi vào evidence rằng file thiếu mục, dò lệnh theo mục dưới để dùng ngay.
  Không ghi đè file.
- **Không có file:** dò theo mục dưới. Điểm đọc hỏi được (cột "Hỏi thẻ" của bảng "Ai đọc file" là "Có"): hỏi một thẻ rồi ghi file.
  Điểm đọc không hỏi:
  - Bước 1 baseline (feature và bugfix): dò, không ghi file, ghi lệnh dò vào evidence.
  - `engineering-plan-writing`: dò, không ghi file, ghi `[giả định]` vào step.
  - Subagent: không dò, không ghi file, dùng lệnh đã có trong plan và brief.

## Dò lệnh và ngưỡng

Nguồn dò theo thứ tự. Nguồn đứng trước thắng khi hai nguồn khai cùng một loại lệnh:

1. `project-knowledge/quality-bar.md`, mục `## Lệnh kiểm`. Thắng mọi nguồn khác.
2. `project-knowledge/tech-stack.yml`, mục `tooling` (`test`, `lint`, `build`). Giá trị dạng `<...>` là chỗ trống
   của khung, không coi là lệnh.
3. File CI: `.github/workflows/*.yml`, `.gitlab-ci.yml`, `Jenkinsfile`. Lấy bước chạy test, lint, build thật.
4. File build: `package.json` (mục `scripts`), `pom.xml`, `build.gradle` hoặc `build.gradle.kts`, `pyproject.toml`, `Makefile`.

Hai nguồn khác nhau cho cùng một loại lệnh (ví dụ test trong CI và test trong `package.json`): nếu đang hỏi thì đưa
cả hai vào câu Q1 để người dùng chọn; nếu không hỏi được thì lấy nguồn đứng trước và ghi nguồn còn lại vào evidence.

**Ngưỡng** chỉ lấy từ cấu hình có sẵn của project. Các khoá dưới đây là tên khoá trong tài liệu của từng công cụ, không phải
nội dung của repo này; chỉ dùng khi file cấu hình của project đích thật sự khai chúng:
- `coverageThreshold` (jest), `check-coverage` (nyc), `fail_under` (coverage.py), `minimum` (jacoco);
- lint: `--max-warnings` (ESLint) hoặc tham số giới hạn cảnh báo tương đương của công cụ lint project đang dùng.

Project không khai ngưỡng coverage thì ngưỡng để trống; agent không tự đặt ngưỡng. Không có số mặc định nào trong skill này.

**Phạm vi** lấy theo thư mục chứa file build (monorepo: `be`, `fe` hoặc tên module). Không chắc thì ghi `toàn project`.
`Phạm vi` là tên tự do; `engineering-plan-writing` đọc lại file và chọn lệnh theo cột này, không dò lại.

**Lệnh khớp 0 file không tính là xanh.** Lệnh thoát 0 nhưng chạy 0 test hoặc không khớp file nào (sai glob, thư mục hay
bộ lọc) là chưa kiểm: sửa lệnh hoặc phạm vi rồi chạy lại; không sửa được thì ghi `not_run` kèm lý do.

### Mục Review và công cụ quét

- `Công cụ quét ở review cuối` có tên công cụ (ví dụ `sonar`, `blackduck`): lệnh chạy công cụ phải nằm ở `## Lệnh kiểm`
  với `Phạm vi` `toàn project`. Tìm dòng có tên công cụ trong cột Lệnh, so không phân biệt hoa thường.
- Không có dòng nào khớp: ghi `chưa quét` vào `remaining_risks` của review cuối. Không tự đoán lệnh.
- Nhiều dòng khớp: chạy tất cả.
- Lint và build không tính là lệnh quét.

## Hỏi một thẻ

Thẻ là một lần hỏi có tối đa 3 câu, gửi trong một lần gọi công cụ hỏi. Mỗi câu có 2 đến 4 lựa chọn, lựa chọn
khuyến nghị đứng đầu, nhãn kết thúc `(Recommended)`, và luôn có `Other`.

- **Q1 (lệnh và ngưỡng):** liệt kê lệnh test, lint, build và ngưỡng đã dò, kèm nguồn của từng dòng. Lựa chọn đầu:
  dùng lệnh đã dò. Q1 có mặt, trừ khi bị bỏ sau cùng theo thứ tự ưu tiên ở đoạn "vượt giới hạn" bên dưới.
- **Q2 (Review từng task):** `theo cỡ (Recommended)` (mặc định), `mọi task`, `chỉ cuối`.
- **Q3 (auditor và công cụ quét ở review cuối):** `auditor bật, không công cụ (Recommended)` (mặc định); `auditor tắt`;
  tên công cụ quét (`Other`).

Người duyệt G3 không nằm trong thẻ. Mặc định là `người dùng`; người dùng sửa file tay nếu cần thêm người phụ.

Khi số câu vượt giới hạn của một lần gọi công cụ hỏi (tối đa 4 câu, kể cả câu đã có của workflow): thứ tự ưu tiên là Q1 > câu `Review`. Trước hết gộp Q2 và Q3 thành
một câu `Review`, lựa chọn đầu `giữ mặc định (Recommended)`. Nếu vẫn không đủ chỗ, câu `Review` thành **quyết định của agent**
theo `ask-user.md` quy tắc 2: lấy mặc định của mục Review, ghi quyết định đó và nêu ở checkpoint. Còn thiếu chỗ nữa thì Q1 mới bị bỏ: dò lệnh rồi dùng lệnh dò được, ghi vào evidence. Không gọi công cụ hỏi hai lần trong một lượt.

Vị trí thẻ theo điểm đọc:
- `workflow-feature` (luồng đầy đủ): khối thẻ nằm trong cùng tin nhắn gom của Bước 2, không có lượt hỏi riêng.
- `workflow-bugfix` (cỡ đủ): khối thẻ nằm trong lượt hỏi xác nhận root cause.
- `plan-execution` chạy độc lập (đã có `plan.md`): thẻ hỏi trước thẻ Cách thực thi.

## Ghi file và commit

- Khung lấy từ `quality-bar.template.md` của skill `artifact-templates`. Bỏ khối comment đầu, các câu hướng dẫn trong
  template và các hàng placeholder. Mục `## Ngoại lệ` chỉ giữ khi có dòng thật. Tạo `project-knowledge/` nếu thiếu.
- Chỉ ghi dòng dò được hoặc đã được người dùng trả lời; không ghi dòng placeholder, tức là không để `<...>` hay ô trống.
- Mục `## Review` luôn được ghi, với giá trị người dùng chọn hoặc giá trị mặc định. Mục này không phải placeholder.
- Không dò được lệnh nào: không ghi file. Nếu chỉ ghi mục Review, các lần sau sẽ coi là đã có file và không bao giờ
  dò hay hỏi lại lệnh.
- Commit qua `git-workflow`, một commit riêng với header `docs(quality-bar): ...`, body tiếng Việt. Đây là commit đầu của
  nhánh request, trước commit của task 1, không gộp vào commit của task nào.
- Khi đang ở nhánh protected (`main`, `master`, `dev`, `develop`) thì dừng trước commit và báo người dùng. File vẫn nằm ở cây làm việc. Chưa commit vì đang ở nhánh protected thì commit `docs(quality-bar)` ngay khi đã ở nhánh `feature/<slug>` (`workflow-feature`: đầu Bước 3, như `ui-inventory` ở `workflows/feature/references/clarify.md`), trước mọi commit khác của nhánh.

## Bỏ qua phần hỏi và đường nhanh

- **Người dùng bỏ qua thẻ:** ghi file với các giá trị dò được và mục Review mặc định. Dòng không dò được bị bỏ khỏi file.
  Plan ghi `[giả định]` cạnh lệnh thiếu ở step đó.
- **Đường nhanh, không hỏi và không ghi file:** `workflow-feature` với việc rõ và nhỏ; `workflow-bugfix` cỡ nhỏ.
  Dùng lệnh dò được và ghi lệnh đó vào evidence.
- **Subagent không hỏi.** Implementer, reviewer và fixer không gọi công cụ hỏi và không ghi file. Chúng dùng lệnh
  đã có trong plan và brief.
- Tắt auditor hoặc tắt công cụ quét không tính là bỏ review cuối. Review cuối toàn nhánh luôn chạy.
  Sàn: task đụng đường dẫn nhạy cảm hoặc task có TDD hiệu lực `có` luôn được review từng task, xem `task-loop.md`, mục "Cỡ task và review từng task".

## Ai đọc file

| Điểm đọc | Đọc file | Hỏi thẻ | Ghi file | Ghi chú |
|---|---|---|---|---|
| `workflow-feature` Bước 1 (baseline) | Có: dùng; thiếu: dò | Không | Không | Ghi lệnh dò vào evidence; chạy baseline trước |
| `workflow-feature` Bước 2 | Có: bỏ qua thẻ | Có, khi luồng đầy đủ và thiếu file, trong tin nhắn gom | Sau trả lời, trước Bước 3 | "Rõ và nhỏ" không hỏi, không ghi |
| `workflow-bugfix` Bước 1 (baseline) | Có: dùng; thiếu: dò | Không | Không | Như feature |
| `workflow-bugfix` Bước 5 | Như trên | Có, khi cỡ đủ và thiếu file, trong lượt hỏi root cause | Sau xác nhận, trước mốc Bước 6 | Cỡ nhỏ: không hỏi, không ghi |
| `plan-execution` chạy độc lập | Có: dùng; thiếu: dò | Có, khi đã có `plan.md` và thiếu file, trước thẻ Cách thực thi | Sau trả lời | Không chạy trong workflow |
| `engineering-plan-writing` | Chỉ đọc | Không | Không | Thiếu file: dò, ghi `[giả định]` vào step |
| Subagent (implementer, reviewer, fixer) | Không | Không | Không | Dùng lệnh đã có trong plan và brief |
