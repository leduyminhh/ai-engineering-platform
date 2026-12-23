# Requirement: ghi chú xử lý refusal cho việc bảo mật (P8)

- Ngày: 2026-12-23
- Trạng thái: in-progress — nhánh feature/refusal-notes
- Nguồn: đề xuất P8 của [assessment.md](../2026-12-22-claude56-instructions/assessment.md) (R27, N10)

## Yêu cầu gốc

Workflow `workflow-security-review`, skill `engineering-quality-gate` và hướng dẫn chạy agent trong CI PHẢI có đoạn nói cách nhận biết khi classifier an toàn từ chối (`refusal`), việc người dùng làm, và việc agent không làm.

## Bối cảnh

- Hiện trạng (grep 2026-12-23 trong `core/`, `plugins/`, `workflows/`, `*.md`): `refusal`, `Cyber Verification` và `reasoning_extraction` chỉ xuất hiện một lần, ở `backend-llm-integration/SKILL.md:32`. Workflow bảo mật, `engineering-quality-gate` và `agents-in-ci.md` không có.
- Nguồn đã đọc ngày 2026-12-23 qua web-fetch, báo cáo cho biết đọc đủ trang, chưa mở các trang liên kết:
  - Opus 5.6 ([what's new](https://platform.claude.com/docs/en/models/opus-5-6/whats-new-opus-5-6), [prompting](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6)):
    - refusal là phản hồi thường có `stop_reason: "refusal"`, có thể kèm `stop_details.category`; category được nêu: `bio`, `cyber`, `cryptanalysis`, `frontier_llm`, `reasoning_extraction`, `general_harms`.
    - Nguyên văn về cyber: "If legitimate security work is refused, apply to the Cyber Verification Program" (link `https://support.claude.com/en/articles/14604842`).
    - Chương trình đó không gỡ refusal `cryptanalysis` (nguyên văn: "doesn't lift these refusals").
    - Opus 5.6 từ chối nhiều hơn 5.5 ở sinh học, mật mã và một số phát triển LLM; trang không nêu cyber là điểm khác so với 5.5.
  - Sonnet 5.6 ([what's new](https://platform.claude.com/docs/en/models/sonnet-5-6/whats-new-sonnet-5-6), [prompting](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-6)):
    - có `stop_reason: "refusal"` và `stop_details.category`; category nêu trên trang: `bio`, `cryptanalysis`, `general_harms`, `reasoning_extraction`.
    - **Không thấy** `cyber` và Cyber Verification Program trên hai trang Sonnet. Chương trình duy nhất được nhắc là Life Sciences Verification Program (cho `bio`).
    - Sonnet 5.5 không chạy một số classifier này, nên yêu cầu chạy được trên 5.5 vẫn có thể bị từ chối trên 5.6.
  - Cả hai model: không có câu nào hướng dẫn người dùng diễn đạt lại để vượt refusal. Trang Opus có đoạn ghi chú gửi lại sau refusal ("Do not produce that content again, even reworded") nhắm vào model, không phải lời khuyên cho người dùng; trang cũng nói hội thoại giữ nguyên yêu cầu đã bị từ chối có thể bị từ chối lại cho tới khi reset context.
- Chưa kiểm được (ghi [Unverified] trong tài liệu): mã HTTP của refusal (trang chỉ nói "normal response"); Claude Code và `claude -p` hiển thị `refusal` ra sao; điều kiện và thời gian duyệt Cyber Verification Program (chưa mở trang `support.claude.com`); `cyber` có áp cho Sonnet 5.6 hay không.
- Model mặc định của aip cho subagent là Sonnet (`AGENTS.md`, mục Model and session routing), nên đoạn ghi chú không được viết như thể `cyber` chắc chắn xảy ra trên Sonnet.
- Ràng buộc kích cỡ: `engineering-quality-gate/SKILL.md` đang đúng trần `skill-size` (17.130, `test/skill-size.lock.json`) nên không thêm chữ vào `SKILL.md`; đặt đoạn vào `references/` và đối chiếu mục lục (`test/contract/81-references.contract.mjs`).

## Quyết định đã chốt

Của người dùng: làm P8 ngay. Phần còn lại là quyết định của agent, người dùng sửa ở G1 (xem `design.md`).

## Yêu cầu

- Ba nơi, mỗi nơi một đoạn ngắn tự đứng được (không trỏ sang nơi khác để hiểu):
  - `workflows/security-review/references/error-matrix.md` (bảng tình huống lỗi của workflow);
  - `plugins/engineering/skills/engineering-quality-gate/references/triage-and-fix.md` (thêm mục mới);
  - `core/skills/using-aip/references/agents-in-ci.md` (thêm mục mới, ngoài khối "moved verbatim").
- Mỗi đoạn nêu: cách nhận biết (`stop_reason: "refusal"`, `stop_details.category`); việc người dùng làm khi category là `cyber` (Cyber Verification Program, kèm nguồn); việc agent làm và không làm.
- Điều chưa kiểm được ghi [Unverified]; không viết "chắc chắn xảy ra" hay "đã xử lý được".

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given ba file ở trên When đọc Then mỗi file có đoạn nêu đủ ba ý: cách nhận biết (có `stop_reason: "refusal"` và `stop_details.category`), việc người dùng làm với category `cyber` (Cyber Verification Program, link `https://support.claude.com/en/articles/14604842`), việc agent làm và không làm (dừng bước bị từ chối, trả `status: blocked` với category nêu ở `summary` và câu hỏi cho người dùng ở `questions`, không diễn đạt lại hay chia nhỏ yêu cầu để lách, không bịa finding thay cho phần bị từ chối).
- [ ] **AC1.2** — Given các đoạn mới When rà từng câu Then điều chưa kiểm được (mã HTTP, cách Claude Code và `claude -p` hiển thị `refusal`, điều kiện Cyber Verification Program, `cyber` trên Sonnet 5.6) mang nhãn [Unverified], và đoạn nêu rõ `cyber` chỉ được nêu trên trang Opus 5.6.
- [ ] **AC2.1** — Given thay đổi chỉ ở `references/` và bump version When `node scripts/floor-score.mjs --json` Then tổng floor bằng giá trị trước khi sửa (45.461; `calc: 11436 + 4854 + 3173 + 20252 + 4578 + 1168 = 45461`), `node scripts/skill-size.mjs` thoát 0.
- [ ] **AC2.2** — Given bump patch `core` 1.60.2 → 1.60.3, `engineering` 2.25.1 → 2.25.2, `workflows` 3.28.0 → 3.28.1 When `npm run build` rồi `node cli/lib/versions.mjs --lock` rồi `node cli/lib/versions.mjs` Then báo "versions lock khớp build".
- [ ] **AC2.3** — Given nhánh xong When `npm test` Then thoát 0 và không ca đỏ, gồm contract mục lục `81-references` và các pin của `error-matrix` và `agents-in-ci`.
- [ ] **AC3.1** — Hành vi của agent khi gặp `refusal` thật (có dừng đúng, có không lách) không đo được vì eval chạy model đang bị chặn đăng nhập (P1) và việc bảo mật thật không thử trên mục tiêu thật; `report.md` ghi "chưa đo hành vi model" thay vì tuyên bố đạt.

## Ngoài phạm vi

- `reasoning_extraction` (N9: soát skill đòi "ghi suy luận") và `frontier_llm`: không chạm hướng dẫn nào.
- Cấu hình `fallbacks` phía API: Claude Code không cho skill aip đặt tham số request.
- Sửa `backend-llm-integration/SKILL.md` (đã có một dòng về refusal fallback cho ứng dụng của người dùng; khác đối tượng).
- Test nội dung ghim câu chữ của ghi chú (AGENTS.md, mục Testing: bỏ qua prose tài liệu).

## Kiểm thử

Không viết test — thay đổi chỉ là văn bản trong `references/`; kiểm bằng `grep` ba file, `npm test` (contract mục lục và pin hiện có), `floor-score`, `skill-size`, `versions.mjs`.
