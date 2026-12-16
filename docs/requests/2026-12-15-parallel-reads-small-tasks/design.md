# Thiết kế: Nới rule 8 cho lệnh đọc song song và nới cỡ task Nhỏ cho DOCS

- Ngày: 2026-12-15
- Trạng thái: merged 62bfb67e
- Requirement: không có

## Vấn đề và lý do

Đo 30 ngày transcript project (2026-11-15 → 2026-12-15): 31 phiên, 7.081 lượt, 2.196M token cache đọc, $423 cost-state; 0% lượt gọi nhiều tool song song, trung bình 4,6 lượt mỗi prompt, 5,6 lượt mỗi commit. Nguyên nhân chính là context lớn bị đọc lại mỗi lượt (trung bình ~300k token/lượt) và số lượt nhiều.

Hai nút cắt chi phí người dùng đã chọn:

1. **Rule 8 của baseline đang ép mỗi lệnh một lượt.** Rule 8 cấm `&&` (đúng) nhưng agent hiểu thành mỗi lượt chỉ một tool call; 9.133 lượt gọi tool trong 30 ngày có 0 lượt gọi song song, 5.008 lệnh Bash, 22% lệnh chỉ đọc (`git status`, `git diff`, `ls`, `cat`, `head`, `grep`, `node cli/...`, `npm test`). Mỗi lệnh đọc riêng là một lượt đọc lại toàn bộ context.
2. **Review từng task giữ DOCS ở cỡ Lớn** dù đa số task DOCS không TDD, ít file, không đường dẫn nhạy cảm. Ledger 94 request: 524 task, 31,7% review vòng 2+; task DOCS hiện luôn tốn implementer + task review (haiku) + vòng sửa.

Người dùng đã chọn hai hướng (2026-12-15):
- Cho phép nhiều tool call độc lập chỉ đọc trong một lượt; vẫn một lệnh Bash mỗi call, vẫn cấm `&&`, lệnh ghi vẫn gọi riêng.
- Nới cỡ Nhỏ: thêm `DOCS` (cùng `FE-UI`, `TOOLING`) khi TDD hiệu lực `không`, ≤ 5 file production, không chạm đường dẫn nhạy cảm/contract/schema. `BE`, `DB`, `CT`, `FE-INT`, `E2E` và mọi task TDD `có` vẫn review đầy đủ.

## Quyết định đã chốt

Của người dùng (2026-12-15):
1. **Rule 8:** gộp lệnh đọc song song — nhiều tool chỉ đọc độc lập được gọi trong cùng một lượt; không cho chain `&&` chỉ đọc; không giữ nguyên rule 8 cũ.
2. **Review:** nới cỡ Nhỏ cho `DOCS` theo đủ bốn điều kiện sẵn có; không chọn `chỉ cuối` toàn repo; không giữ `theo cỡ` cũ.

### Quyết định của agent
1. **Rule 8 giữ dạng một câu tiếng Anh trong baseline**, sửa tối thiểu, vẫn chứa ba token contract đang kiểm (`git -C <dir>`, `absolute path`, `cd X && …`), không có chữ `long`:
   `8. **One Bash command per call.** No `&&`; independent read-only tool calls may share one turn, a write stays alone. Use `git -C <dir> …` or an absolute path, never `cd X && …`.`
   Lý do: baseline có trần 11.500 ký tự (hiện 11.384, còn 116); câu mới 177 ký tự thay 135 ký tự cũ → còn 74 ký tự dư, không nới trần.
2. **Không đổi `guard-bash` về logic**: vẫn cảnh báo mọi `&&` (vì `&&` vẫn bị cấm, kể cả chuỗi đọc); chỉ sửa câu `CHAIN_TEXT` để nêu lệnh đọc độc lập được gọi chung một lượt, lệnh ghi gọi riêng. Giữ ≤ 300 ký tự và `git -C` + `đường dẫn tuyệt đối` cho test `99-bash-chain-warn`.
3. **Brief worker (`task-brief.mjs`, `WORKER_RULES`)** sửa dòng rule 8 tương ứng, vẫn ba dòng gạch đầu và vẫn giữ các token test `33-request-parts` kiểm (`Một lệnh Bash mỗi call`, `git -C`, `đường dẫn tuyệt đối`, `&&`).
4. **`scripts/rules-audit.mjs` không đổi**: `RULE8_RE` khớp `One Bash command per call`, câu mới vẫn chứa cụm đó; đếm `&&` không đổi (rule vẫn cấm `&&`).
5. **Cỡ Nhỏ thêm `DOCS`**: sửa bốn chỗ nói danh sách kind (`task-loop.md` mục "Cỡ task và review từng task", `task-size.md`, `SKILL.md` bảng tự biện minh, `workflows/feature/references/task-loop.md`), bỏ `DOCS` khỏi danh sách cỡ Lớn và khỏi ví dụ `chỉ cuối`. Bốn điều kiện còn lại giữ nguyên; `DOCS` vẫn phải đủ TDD hiệu lực `không`, ≤ 5 file production, không đường dẫn nhạy cảm.
6. **ADR-0005 thêm mục `## Cập nhật 2026-12-15`** ghi việc `DOCS` chuyển sang cỡ Nhỏ theo quyết định người dùng, giữ trạng thái Accepted.
7. **`model-routing.md` quy tắc 4** thêm vế cho phép nhiều request nhỏ trong ngày dùng chung một phiên (một trong ba nút của hướng B người dùng chọn), không sửa baseline thêm để giữ dư trần ký tự.
8. **Không đổi** `rules-audit.mjs`, `ledger.mjs`, `check-request.mjs`, `autonomy.mjs`, `task-brief.mjs` logic cắt brief, `review-package.mjs`, `statusline.mjs`.
9. **Version:** `core` 1.48.2 → 1.49.0 và `workflows` 3.24.1 → 3.25.0 (đổi hành vi luật/tài liệu điều phối), rồi `node cli/lib/versions.mjs --lock`.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given `core/agents/AGENTS.template.md` và `AGENTS.md` sau sửa, When chạy `node test/validate.mjs --only templates`, Then hai file giống hệt nhau, rule 8 chứa `git -C <dir>`, `absolute path`, `cd X && …`, câu cho phép nhiều tool chỉ đọc độc lập trong một lượt và lệnh ghi gọi riêng, không có chữ `long`; file ≤ 165 dòng và ≤ 11.500 ký tự.
- [ ] **AC1.2** — Given `guard-bash.mjs` sau sửa, When chạy `node test/validate.mjs --only bash-chain-warn`, Then cảnh báo `&&` vẫn bật, `CHAIN_TEXT` ≤ 300 ký tự, chứa `git -C` và `đường dẫn tuyệt đối`, nêu lệnh đọc độc lập gọi chung một lượt và lệnh ghi gọi riêng.
- [ ] **AC1.3** — Given `task-brief.mjs` sau sửa, When chạy `node test/validate.mjs --only request-parts` và cắt brief cho một task, Then brief vẫn kết thúc bằng đúng ba dòng gạch đầu dưới tiêu đề rule 8, dòng rule 8 chứa `Một lệnh Bash mỗi call`, `git -C`, `đường dẫn tuyệt đối`, `&&` và câu cho phép lệnh đọc độc lập gọi chung một lượt; phần task giữ nguyên byte.
- [ ] **AC1.4** — Given câu rule 8 mới, When chạy `node test/rules-audit.test.mjs`, Then `RULE8_RE` vẫn nhận diện rule đã nạp qua `One Bash command per call`, không cần sửa `scripts/rules-audit.mjs`.
- [ ] **AC2.1** — Given bốn file `core/skills/plan-execution/references/task-loop.md`, `core/skills/plan-execution/references/task-size.md`, `core/skills/plan-execution/SKILL.md`, `workflows/feature/references/task-loop.md`, When đọc mục cỡ task và các chỗ liệt kê kind, Then `DOCS` nằm trong tập kind cỡ Nhỏ (cùng `FE-UI`, `TOOLING`), danh sách cỡ Lớn là `BE`, `DB`, `CT`, `FE-INT`, `E2E` cộng TDD hiệu lực `có` và đường dẫn nhạy cảm; không còn câu "kể cả `DOCS`" hay "`DOCS` là cỡ Lớn dù ít file".
- [ ] **AC2.2** — Given `docs/decisions/0005-small-task-skips-per-task-review.md`, When đọc sau sửa, Then có mục `## Cập nhật 2026-12-15` ghi `DOCS` chuyển sang cỡ Nhỏ theo quyết định người dùng, giữ trạng thái Accepted.
- [ ] **AC3.1** — Given `core/skills/plan-execution/references/model-routing.md`, When đọc quy tắc 4, Then nêu nhiều request nhỏ trong ngày được dùng chung một phiên, số quy tắc đánh số vẫn 18 (`48-enrich-core` pin).
- [ ] **AC4.1** — Given nội dung `core` và `workflows` đổi, When chạy `npm run build`, `node cli/lib/versions.mjs --lock`, `node test/validate.mjs --build --only versions`, Then `core` 1.49.0, `workflows` 3.25.0, lock khớp build; các `description` skill/workflow không đổi, `test/routing/rank1.lock.json` không đổi.
- [ ] **AC4.2** — Given nhánh đã xong, When chạy `npm test`, Then không có ca đỏ mới so với `master`; ở checkout chính chỉ chấp nhận ca đã biết `P4e AC1.3` do `.claude/aip-gate.json` cục bộ (kiểm bổ sung trên clone sạch nếu còn đỏ khác).
- [ ] **AC5.1** — Given test mới `test/content/66-token-budget.pin.mjs`, When chạy `node test/validate.mjs --only token-budget`, Then pin bốn hành vi: rule 8 cho phép tool đọc song song và cấm ghi song song, `CHAIN_TEXT` nhắc lệnh đọc gọi chung/lệnh ghi gọi riêng, `DOCS` thuộc cỡ Nhỏ ở ba file core, quy tắc 4 `model-routing.md` cho phép gom request nhỏ cùng ngày.

## Thiết kế

### A. Rule 8 và các bản sao
- `core/agents/AGENTS.template.md` và `AGENTS.md` (bản sao giống hệt): thay rule 8 bằng câu ở Quyết định của agent (1).
- `core/hooks/scripts/guard-bash.mjs`: `CHAIN_TEXT` đổi vế cuối thành nêu lệnh đọc độc lập gọi chung một lượt, lệnh ghi gọi riêng; vẫn ≤ 300 ký tự.
- `core/skills/plan-execution/scripts/task-brief.mjs`: dòng đầu `WORKER_RULES` đổi tương ứng; vẫn một dòng gạch đầu, ba dòng gạch đầu tổng cộng.

### B. Cỡ task Nhỏ thêm `DOCS`
- `task-loop.md`: điều kiện (1) `Kind` là `FE-UI`, `TOOLING` hoặc `DOCS`; điều kiện cỡ Lớn bỏ `DOCS`; câu `chỉ cuối` bỏ ví dụ `DOCS`.
- `task-size.md`: bảng điều kiện (1) thêm `DOCS`; ghi chú chỉ còn `FE-INT` là Lớn dù ít file.
- `SKILL.md`: bảng "Dấu hiệu đang tự biện minh" hàng "Task nhỏ, bỏ review cho nhanh" bỏ `DOCS` khỏi danh sách luôn review.
- `workflows/feature/references/task-loop.md`: ngoặc cỡ Nhỏ thêm `DOCS`/`TOOLING`/`FE-UI`.
- `docs/decisions/0005-...md`: thêm mục `## Cập nhật 2026-12-15`.

### C. Tài liệu phiên và test
- `model-routing.md` quy tắc 4: thêm vế nhiều request nhỏ trong ngày dùng chung một phiên.
- Test cập nhật: `test/content/48-enrich-core.pin.mjs` (bỏ `DOCS` khỏi pin cỡ Lớn, thêm `DOCS` vào pin cỡ Nhỏ).
- Test mới: `test/content/66-token-budget.pin.mjs` (AC5.1).

## Ảnh hưởng spec
- baseline: đổi R14 (rule 8 cho phép tool chỉ đọc độc lập song song, lệnh ghi riêng)
- workflows: đổi R21 (`DOCS` thuộc cỡ Nhỏ), đổi R22 (quy tắc 4 `model-routing.md` cho gom request nhỏ cùng ngày)

## Ngoài phạm vi và anti-goal
- Ngoài phạm vi: cho chain `&&` chỉ đọc; bỏ/giảm review task `BE`/`DB`/`CT`/`FE-INT`/`E2E`; chuyển toàn repo sang `chỉ cuối`; đổi `check-request.mjs`/`ledger.mjs`/`autonomy.mjs`; đổi model hay effort agent; sửa `MEMORY.md`, danh sách skill, plugin đã cài (thao tác cấu hình phiên, không phải nội dung repo).
- Anti-goal: agent gộp lệnh ghi chung một lượt; nới trần baseline; đổi `description` làm routing tụt; làm plan cũ đổi hành vi ngoài hai nút trên.

## Ràng buộc
- Trần baseline: 165 dòng, 11.500 ký tự, tổ hợp `AGENTS.template.md` + `CLAUDE.md` template ≤ 200 dòng / 13.500 ký tự (`test/contract/30-templates.contract.mjs`).
- `AGENTS.md` giống hệt `core/agents/AGENTS.template.md`; `33-request-parts` kiểm byte; `30-templates` kiểm token rule 8; `99-bash-chain-warn` kiểm thông điệp; `48-enrich-core` kiểm mục cỡ task và 18 quy tắc model-routing.
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF; mỗi lệnh Bash một lần gọi, không `&&`; đọc `aip-add-content` trước khi sửa `core/`, `workflows/`.

## Kiểm thử
| AC | Tầng | Lệnh hoặc cách kiểm |
|---|---|---|
| AC1.1 | Contract templates | `node test/validate.mjs --only templates` |
| AC1.2 | Contract hook | `node test/validate.mjs --only bash-chain-warn` |
| AC1.3 | Pin request-parts | `node test/validate.mjs --only request-parts` |
| AC1.4 | Test rules-audit | `node test/rules-audit.test.mjs` |
| AC2.1, AC3.1, AC5.1 | Pin nội dung (48, 66) | `node test/validate.mjs --only enrich-core`; `node test/validate.mjs --only token-budget` |
| AC2.2 | Pin/đọc ADR | grep `## Cập nhật 2026-12-15` trong ADR-0005 (có thể gộp vào pin 66) |
| AC4.1 | Build, version, lock | `npm run build`; `node cli/lib/versions.mjs --lock`; `node test/validate.mjs --build --only versions` |
| AC4.2 | Full suite | `npm test`; đối chiếu ca đỏ đã biết |

Kiểm tài liệu: `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-15-parallel-reads-small-tasks/`.

## Để builder quyết
- Cách diễn đạt cụ thể của câu `CHAIN_TEXT` và dòng rule 8 trong brief, miễn giữ các token và giới hạn đã nêu ở AC1.2/AC1.3.
- Có gộp kiểm ADR-0005 vào `66-token-budget.pin.mjs` hay không; số thứ tự pin mới là `66` (65 là file mới nhất hiện có).

## Rủi ro và câu hỏi mở
- **Ngữ nghĩa rule 8:** người đọc có thể hiểu "one Bash command per call" là luôn một tool call mỗi lượt; câu mới nói rõ tool chỉ đọc song song, lệnh ghi gọi riêng. [Unverified] chưa đo mức giảm lượt thật cho tới khi chạy vài request sau khi cài bản mới.
- **Task DOCS bỏ review từng task:** lỗi tài liệu chỉ lộ ở review cuối; giảm bằng điều kiện cỡ Nhỏ (≤ 5 file, không đường dẫn nhạy cảm) và đối chiếu diff sau commit vẫn áp dụng. Ledger trước đây cho thấy finding docs đến muộn (lý do DOCS từng thuộc Lớn) — người dùng chấp nhận đổi.
- **Trần ký tự:** còn 74 ký tự dư sau sửa rule 8; request tương lai thêm chữ vào baseline phải cắt chỗ khác hoặc nâng trần bằng quyết định riêng.
- **Số version:** core 1.49.0 và workflows 3.25.0 là số tạm; nếu có request khác merge trước thì bump lại khi merge.
