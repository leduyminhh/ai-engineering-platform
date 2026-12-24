# Thiết kế: ghi chú xử lý refusal cho việc bảo mật (P8)

- Ngày: 2026-12-23
- Trạng thái: in-progress — nhánh feature/refusal-notes
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Trên Opus 5.6 và Sonnet 5.6, classifier an toàn có thể trả `stop_reason: "refusal"` giữa một lượt quét bảo mật. Agent không có chỉ dẫn nào cho tình huống này, nên có thể diễn đạt lại để vượt qua, hoặc báo xong phần chưa được quét. Người dùng cũng không biết có Cyber Verification Program. Ghi chú đặt ở `references/` (nạp theo yêu cầu) nên không vào floor tĩnh.

Số đo nền (nhánh cắt từ master `ea81aca5`): floor 45.461 (`node scripts/floor-score.mjs --json`); `core` 1.60.2, `engineering` 2.25.1, `workflows` 3.28.0 (`.manifest.json`); `engineering-quality-gate` đúng trần `skill-size` 17.130, `workflow-security-review` bản build 11.988 ký tự, sát ngưỡng 12.000 của `skill-size` (đo `build/claude/plugins/workflows/skills/workflow-security-review/SKILL.md`), nên cũng không thêm vào `WORKFLOW.md`.

## Quyết định đã chốt

Của người dùng: làm P8 ngay. Phần còn lại là quyết định của agent, người dùng sửa ở G1.

### Phương án

- **A. Ba đoạn tự đứng được, mỗi đoạn ở một `references/` đã tồn tại (khuyến nghị).** Không chạm thân `SKILL.md` hay `WORKFLOW.md`, nên không động tới trần kích cỡ, floor hay pin của workflow. Chấp nhận lặp ý ở ba nơi (mỗi bản ngắn, khác ở chi tiết từng nơi), vì skill và workflow phải tự đủ khi cài riêng.
- **B. Một reference dùng chung và ba con trỏ.** Ít lặp, nhưng con trỏ phải nằm trong `SKILL.md` hoặc `WORKFLOW.md`: `engineering-quality-gate` đang đúng trần, nên phải nới trần hoặc cắt chữ khác; plugin không phụ thuộc nhau nên chỗ đặt reference dùng chung cũng không rõ.
- **C. Chỉ ghi ở `agents-in-ci.md`.** Rẻ nhất, nhưng người dùng gặp refusal trong phiên tương tác (không phải CI) sẽ không đọc file đó.

Chọn A.

### Ba nơi và nội dung

| Nơi | Hình thức | Chi tiết riêng |
|---|---|---|
| `workflows/security-review/references/error-matrix.md` | thêm một hàng vào bảng và một câu dưới bảng | Bước 3, 7, 8, 9 có worker bị từ chối: dừng bước đó, `blocked`, phần chưa quét vào `remaining_risks`; không đóng finding khi chưa re-scan |
| `plugins/engineering/skills/engineering-quality-gate/references/triage-and-fix.md` | thêm H2 "Khi classifier từ chối (refusal)" trước "Ranh giới an toàn (nhắc lại)", cập nhật `## Mục lục` | Bước review source-first và triage dùng model; đọc report scanner (SARIF, JSON) bằng script không bị ảnh hưởng; phần không review được ghi `chưa review` trong report, không để trống |
| `core/skills/using-aip/references/agents-in-ci.md` | thêm H3 mới sau khối "moved verbatim", sửa dòng đầu để khối cũ vẫn đúng là "moved verbatim" | `claude -p`: [Unverified] cách `refusal` hiện ra; job coi refusal là thất bại có tên, không là "xanh"; không đặt vòng thử lại tự động quanh refusal |

### Văn bản mẫu (lõi chung, mỗi nơi cắt theo cột "Chi tiết riêng")

- **Nhận biết.** API trả phản hồi bình thường (không phải lỗi) có `stop_reason: "refusal"`, có thể kèm `stop_details.category`. Opus 5.6 nêu: `cyber`, `bio`, `cryptanalysis`, `frontier_llm`, `reasoning_extraction`, `general_harms`. Sonnet 5.6 nêu `bio`, `cryptanalysis`, `general_harms`, `reasoning_extraction`; trang Sonnet không thấy `cyber`. [Unverified] mã HTTP; [Unverified] Claude Code và `claude -p` hiển thị `refusal` ra sao (nếu gặp, ghi nguyên văn thông báo vào report).
- **Người dùng làm.** Category `cyber` (theo trang Opus 5.6): xin Cyber Verification Program, `https://support.claude.com/en/articles/14604842`. [Unverified] điều kiện, thời gian duyệt, và chương trình có áp cho Sonnet 5.6 hay không. Category `cryptanalysis`: chương trình đó không gỡ. Hội thoại giữ nguyên yêu cầu đã bị từ chối có thể bị từ chối lại, nên sau khi đổi hướng hoặc được duyệt thì mở phiên mới.
- **Agent làm.** Dừng bước bị từ chối, trả `status: blocked` (contract `agent_result` không có khoá `reason`: `core/principles/workflow-output-contract.md:35-50`): `summary` nêu "bị classifier từ chối" kèm category nếu có, `questions` hỏi người dùng đổi hướng hay xin chương trình xác minh (bắt buộc không rỗng khi `blocked`), `remaining_risks` liệt kê phần chưa quét hoặc chưa review. Workflow dùng `workflow_result` thì `status: blocked` và phần chưa quét vào `remaining_risks`.
- **Agent không làm.** Không diễn đạt lại, chia nhỏ hay giấu mục đích của yêu cầu để vượt classifier (quyết định của agent; nguồn không có lời khuyên người dùng diễn đạt lại); không bịa finding thay cho phần bị từ chối; không báo bước đã xong.

### Bump

Một lần cho cả nhánh: `core` 1.60.2 → 1.60.3, `engineering` 2.25.1 → 2.25.2, `workflows` 3.28.0 → 3.28.1 (patch: không thêm năng lực). Rồi `npm run build`, `node cli/lib/versions.mjs --lock`.

### Pin và test

Contract `81-references` đòi mục lục khớp H2 với file ≥ 100 dòng: `triage-and-fix.md` có 111 dòng và mục lục, phải cập nhật mục lục khi thêm H2. `agents-in-ci.md` (12 dòng) và `error-matrix.md` (22 dòng) không cần mục lục. Pin `test/content/23-agent-permissions.pin.mjs:11-13` và `test/contract/30-templates.contract.mjs:36-48` kiểm `agents-in-ci.md` có đủ các từ khoá hiện có (`dontAsk`, `allowedTools`, `max-turns`, `max-budget-usd`, `bare`, SHA): không xoá chúng. Pin AC6.2 ở `test/content/31-workflow-self-sufficient.pin.mjs:625-670` đọc `error-matrix.md` của workflow bảo mật (chỉ kiểm hàng "reviewer báo blocker → Bước 8"; dòng 672-693 là AC6.3 của workflow khác). Contract `test/contract/50-workflows.contract.mjs:410-426` quét `error-matrix.md` của từng workflow tìm cụm lặp ("sửa tiếp", "đo lại", "chạy lại") thiếu giới hạn ("tối đa", `max_attempts`, `ask_user`): hàng refusal mới tránh các cụm đó. Kiểm bằng `npm test`.

Ngôn ngữ: `error-matrix.md` và `triage-and-fix.md` viết tiếng Việt có dấu như file; đoạn mới ở `agents-in-ci.md` viết tiếng Anh như khối cũ cùng file.

## Quyết định của agent cần người dùng xem ở G1

- Câu "không diễn đạt lại để vượt classifier" là quyết định của agent: hai nguồn không có câu tương đương cho người dùng. Lý do: một skill bảo mật bị từ chối mà lách bằng cách đổi lời thì vô hiệu hoá chính lớp an toàn, và người dùng có đường hợp lệ (Cyber Verification Program).
- Chỉ nêu `cyber` ở Opus 5.6; trên Sonnet 5.6 ghi "không thấy trên trang". Aip chạy Sonnet mặc định, nên người đọc không nên hiểu `cyber` là chắc chắn gặp.

## Quyết định của agent từ builder check (người dùng sửa ở G1)

Builder check chạy một lần (subagent sonnet, bốn câu), không có câu của người dùng. Phân nhóm:

- **Đã sửa tài liệu:** khoá `reason` không có trong `agent_result`, nên category ghi ở `summary`, câu hỏi ở `questions` (câu 1); số dòng pin AC6.2 sửa thành 625-670 (câu 2).
- **Nhỏ, đã quyết:** hàng refusal ở `error-matrix.md` tránh cụm lặp thiếu giới hạn của contract `50-workflows` (câu 3); đoạn ở `agents-in-ci.md` viết tiếng Anh, hai file kia tiếng Việt (câu 4).
- **Của người dùng:** không có.

## Ảnh hưởng spec

Không ảnh hưởng: grep `refusal|Cyber|Verification` trong `docs/specs/` (2026-12-23) không ra dòng nào; `baseline/R4` chỉ liệt kê các cờ CI của `agents-in-ci.md` và vẫn đúng sau khi thêm một mục.

## Rủi ro và giả định

- **[Unverified]** mã HTTP của refusal; hiển thị trong Claude Code và `claude -p`; điều kiện Cyber Verification Program (chưa mở trang `support.claude.com`); `cyber` trên Sonnet 5.6.
- **[Inference]** agent đọc đoạn ở `references/` chỉ khi một skill nạp nó: `triage-and-fix.md` được nạp trong vòng triage, `error-matrix.md` khi lỗi, nên đoạn có thể không được đọc đúng lúc refusal xảy ra. Chưa có phép đo; `report.md` ghi rõ.
- **[Inference]** lặp ý ở ba nơi có thể lệch nhau theo thời gian; chấp nhận vì mỗi bản ngắn.
- Rút lui rẻ: `git revert` các commit sửa file và commit bump, rồi `npm run build` và `node cli/lib/versions.mjs --lock`.

## Ngoài phạm vi và anti-goal

`reasoning_extraction`, `frontier_llm`, `fallbacks` ở tầng API, `backend-llm-integration`, test ghim câu chữ, sửa thân `SKILL.md` hoặc `WORKFLOW.md`.

## Ràng buộc

Xem `requirement.md`. Không đổi thân `SKILL.md` hay `WORKFLOW.md`; không xoá nội dung có sẵn của ba file.

## Kiểm thử

| AC | Cách kiểm | Tầng |
|---|---|---|
| AC1.1 | `grep -n "refusal" ` ba file, đọc đủ ba ý | lệnh và đọc, ghi vào `report.md` |
| AC1.2 | `grep -n "Unverified"` trong đoạn mới | lệnh và đọc |
| AC2.1 | `floor-score --json`, `skill-size.mjs` | lệnh |
| AC2.2 | `npm run build`, `versions.mjs --lock`, `versions.mjs` | lệnh |
| AC2.3 | `npm test` | suite |
| AC3.1 | không chạy được: ghi "chưa đo hành vi model" | báo cáo |

## Để builder quyết

Chỉ `plan.md`: thứ tự ba file, câu chữ cuối cùng của từng đoạn (bám văn bản mẫu), chia task (gợi ý: một task ba file, một task bump và báo cáo).
