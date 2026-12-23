# Thiết kế: hạ chữ "KHÔNG" in hoa trong sáu skill (P7)

- Ngày: 2026-12-23
- Trạng thái: approved — G1 duyệt 2026-12-23 (trần 3 chỗ mỗi file)
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Trong nội dung chiếu có 866 lần "KHÔNG" in hoa (`requirement.md`, mục Bối cảnh). Ở sáu skill đầu bảng, phần lớn là phủ định thường hoặc luật không có lý do kèm theo, viết hoa như một lệnh quát.
Hai nguồn đã đọc khuyên nêu lý do thay vì lệnh trơn và hạ ngôn ngữ gay gắt (nguyên văn, về ngôn ngữ kích hoạt tool trên Opus 4.5/4.6). Nguồn chưa nói riêng về chữ "KHÔNG" trong skill trên Opus 5.6 hay Sonnet 5.6,
nên lợi ích là [Inference] và nhỏ. Rủi ro là một luật bị yếu đi [Inference]; hook không đỡ nhiều: H3 chỉ chặn công cụ file trên `.env*` ở plugin-mode, còn lệnh phá huỷ và production không có hook (xem `requirement.md`, mục Bối cảnh). Vì vậy chữ hoa bỏ ở chỗ nhắc lại và giữ ở chỗ phát biểu chính; riêng luật vượt trần 3 chỗ mỗi file (vd `vault-consul:234`) cũng bị hạ dù không phải chỗ nhắc lại, và bảng dưới liệt kê từng chỗ.

### Số đo nền (nhánh cắt từ master `e2029d55`)

| Đại lượng | Giá trị | Nguồn đo |
|---|---|---|
| "KHÔNG" in hoa trong sáu file | 109 (`calc: 28 + 20 + 17 + 16 + 15 + 13 = 109`) | script đếm trong scratchpad, chỉ đọc |
| Phần nằm ở mục "Ranh giới an toàn" của sáu file | 1 + 6 + 8 + 4 + 3 + 3 = 25 (`vault-consul` 1, `api-contract` 6, `data-olap-implement` 8, `backend-refactor` 4, `frontend-code-review` 3, `backend-code-review` 3) | cùng script |
| Floor tĩnh | 45.461 ký tự | `node scripts/floor-score.mjs --json` |
| Phiên bản khi cắt nhánh | `backend` 1.22.2, `data` 1.9.1, `frontend` 1.19.8; sau khi master nhận P6 (merge `481d7ce9`) là 1.22.3, 1.9.2, 1.19.9 | `.manifest.json` |

## Quyết định đã chốt

Của người dùng: làm P7 ngay. Phần còn lại là quyết định của agent, người dùng sửa ở G1.

### Phương án

- **A. Đổi hoa thường bằng cơ giới, giữ chữ hoa ở ≤ 3 chỗ mỗi file cho secret, phá huỷ/ghi đè, production (khuyến nghị).** Nghĩa giữ nguyên chứng minh được bằng chuẩn hoá và so sánh (AC2.1); không có rủi ro viết lại sai.
- **B. Viết lại từng luật theo kiểu "nêu lý do".** Hợp ý nguồn hơn nhưng phải suy ra lý do cho 100 chỗ, dễ đổi nghĩa, không chứng minh được bằng cơ giới, và không có phép đo để biết có tốt hơn.
- **C. Không làm.** Giữ nguyên; lợi ích chưa đo được.

Chọn A: đổi nhỏ, đảo ngược được bằng `git revert`, kiểm chứng được. B để làm sau khi có eval chạy được (P1).

### Quy tắc giữ chữ hoa

Chỉ giữ `KHÔNG` ở luật thuộc một trong ba nhóm của baseline (`AGENTS.md`, mục Safety) mà skill đó có: đọc hoặc ghi secret; thao tác phá huỷ hoặc ghi đè dữ liệu; chạy lên production.
- Mỗi luật giữ chữ hoa **một lần**, ở chỗ phát biểu chính; chỗ nhắc lại cùng luật hạ chữ thường. Nhắc lại chính là chỗ chữ hoa thành lệnh quát; luật chính vẫn còn chữ hoa ngay trong cùng skill.
- Trần 3 chỗ mỗi file thắng nếu một skill có nhiều hơn 3 luật như vậy; chỉ `backend-migrate-vault-consul` chạm trần (xem bảng "Luật thuộc ba nhóm bị hạ").
- Luật docs-only, chỉ đọc, "không sinh code", "không bịa", "không dùng đảm bảo/loại bỏ" là ranh giới phạm vi của skill nhưng không thuộc ba nhóm này: hạ chữ thường, câu và vị trí giữ nguyên. Gồm "không chạy DB migration" ở `backend-api-contract/SKILL.md:132`: skill đó chỉ chạm `docs/contracts/` và không có công cụ chạy migration, nên đó là ranh giới phạm vi, không phải ngăn một thao tác phá huỷ có thật; dòng "Docs-only" cùng mục vẫn giữ nguyên nội dung.
- Nhãn phân loại `KHÔNG DÙNG` (`backend-migrate-vault-consul/SKILL.md:130`, cặp với `ĐANG DÙNG` ở `:129` và `:162`) để nguyên, không tính vào trần: hạ thành "không DÙNG" làm nhãn lệch kiểu chữ so với nhãn đối ứng.
- Mỗi chỗ giữ phải có lý do trong cùng câu hoặc cùng đoạn; thiếu thì thêm một mệnh đề ngắn (xem bảng dưới, chỉ hai chỗ). Với `data-olap-implement:28`, lý do là chốt duyệt của người dùng ở mục Tiền đề (`:23-24`: "con người giữ 2 chốt ... duyệt diff/chạy lên nguồn/đích thật"); phần sau dấu hai chấm là cách làm thay thế, không phải lý do thêm.

### Chỗ giữ chữ hoa (sáu chỗ, `file:dòng` theo nguồn trước khi sửa)

| File | Dòng | Luật (rút gọn) | Lý do đang có |
|---|---|---|---|
| `backend-migrate-vault-consul/SKILL.md` | 28 | agent không dùng Read/Edit/Write/Grep trên `.env*` và `vault-secrets*.yml` | cùng đoạn: ở plugin-mode hook chặn công cụ file trên `.env*` (skills-mode không có hook), agent chỉ làm việc với tên biến, lệnh cần giá trị do người dùng chạy |
| `backend-migrate-vault-consul/SKILL.md` | 170 | thêm toàn bộ `configs/` vào `.gitignore` trước khi commit task nào, không commit file này | cùng câu: file gen ra từ `.env`, chứa secret thật (xem `:175`) |
| `backend-migrate-vault-consul/SKILL.md` | 187 | khi seed global phải merge, tuyệt đối không ghi đè cả blob | cùng câu: làm mất key của app khác |
| `data-olap-implement/SKILL.md` | 28 | không tự kết nối hay chạy transform lên nguồn/đích production khi chưa duyệt | chốt duyệt ở `:23-24` (xem trên) |
| `data-olap-implement/SKILL.md` | 30 | không chạy lệnh phá huỷ/ghi đè (DROP, TRUNCATE, overwrite partition, full-refresh) khi chưa duyệt | **thiếu**; thêm ", vì có thể không khôi phục được" (giọng dè dặt: time-travel hoặc backup có thể cứu, chưa kiểm) |
| `data-olap-implement/SKILL.md` | 35 | secret kết nối qua biến môi trường/vault; không hardcode hay commit | **thiếu**; viết thành "KHÔNG hardcode hay commit, vì giá trị còn lại trong lịch sử git" (gộp hai chữ hoa thành một) |

Nhãn `KHÔNG DÙNG` (`backend-migrate-vault-consul/SKILL.md:130`) giữ nguyên, không tính vào sáu chỗ.

Bốn skill còn lại (`backend-api-contract`, `backend-refactor`, `frontend-code-review`, `backend-code-review`) không có luật thuộc ba nhóm trên; giữ 0 chỗ.

Tổng sau khi sửa: 6 chỗ giữ và 1 nhãn, tức còn 7, giảm 102 (`calc: 109 - 7 = 102`).

### Luật thuộc ba nhóm bị hạ chữ thường (để reviewer thấy rõ, không để lọt âm thầm)

| File | Dòng | Luật | Vì sao hạ |
|---|---|---|---|
| `backend-migrate-vault-consul/SKILL.md` | 77 | không mở `.env` để xem giá trị | nhắc lại luật chính ở `:28` |
| `backend-migrate-vault-consul/SKILL.md` | 162 | agent không đọc `.env.bak` | nhắc lại `:28`; ở plugin-mode hook H3 còn chặn công cụ file trên `.env*` |
| `backend-migrate-vault-consul/SKILL.md` | 197 | agent không đọc `.env` mới hay `.env.bak` để lấy danh sách | nhắc lại `:28` |
| `backend-migrate-vault-consul/SKILL.md` | 234 | profile staging/prod không để `optional:` cho Vault | mục kiểm cuối quy trình (cấu hình đúng), không phải ngăn một thao tác của agent; vượt trần |
| `backend-migrate-vault-consul/SKILL.md` | 84 | biến dạng URL/DSN có cờ `-` thì không tự xếp CONFIG mà hỏi người dùng | luật phân loại để credential không vào Consul; cận biên, vượt trần |
| `backend-migrate-vault-consul/SKILL.md` | 122 | không rút gọn `.env` ở bước này | thứ tự bước (bảo vệ nguồn giá trị khỏi mất), không phải cấm đọc hay ghi secret; cận biên |
| `backend-migrate-vault-consul/SKILL.md` | 144, 171 | khối cấu hình `consul-config.yml` không chứa giá trị secret | mô tả nội dung file sinh ra, không phải lệnh cấm agent |
| `data-olap-implement/SKILL.md` | 18 | không chạy pipeline lên dữ liệu prod khi chưa duyệt | nhắc lại luật chính ở `:28` (đoạn mở đầu của skill) |
| `data-olap-implement/SKILL.md` | 27 | không sở hữu/ghi lại giao dịch vận hành | luật phạm vi (chỉ đọc từ nguồn), câu đã nói "CHỈ ĐỌC" ngay trước |

### Hai chỗ thêm nội dung (danh sách cho phép của AC2.1)

1. `data-olap-implement/SKILL.md:30-31`: thêm ", vì có thể không khôi phục được" sau "khi chưa duyệt".
2. `data-olap-implement/SKILL.md:35`: ", KHÔNG commit" thành " hay commit, vì giá trị còn lại trong lịch sử git" (đúng vì commit nằm lại trong lịch sử git cho tới khi viết lại lịch sử).

Mọi khác biệt còn lại phải biến mất sau chuẩn hoá hoa thường.

### Cách chuyển và kiểm

- Đầu câu hoặc đầu mục dòng: `KHÔNG` thành `Không`; giữa câu: `không`. Các từ in hoa khác không đổi (`LUÔN`, `CHỈ`, `TUYỆT ĐỐI`, `DỪNG`, `CẦN XÁC NHẬN`).
- Script đối chiếu (scratchpad, không commit): với mỗi file, lấy bản `master`, chuẩn hoá mọi `KHÔNG|Không|không` thành `không` ở cả hai bản, so sánh từng dòng; in các dòng lệch; kỳ vọng đúng hai chỗ ở trên.
- Đếm bằng `grep -o "KHÔNG" <file> | wc -l` cho AC1.1.
- Một reviewer độc lập (opus, ở review cuối) đọc diff từng hunk theo script và theo câu hỏi "luật nào bị yếu đi khi mất chữ hoa".

### Bump

Một lần cho cả nhánh: `backend` 1.22.3 → 1.22.4, `data` 1.9.2 → 1.9.3, `frontend` 1.19.9 → 1.19.10 (patch: không thêm năng lực). Rồi `npm run build`, `node cli/lib/versions.mjs --lock`. Nhánh P6 cũng bump đúng ba plugin này; P6 đã merge vào master giữa chừng nên nhánh này merge master vào trước (commit `chore(merge)`) rồi mới bump, tránh xung đột `.manifest.json` và `_versions.lock.json`.

### Pin và test

Tìm trong `test/content/` và `test/contract/` các pin nhắc `KHÔNG` kèm tên sáu skill: không có (grep 2026-12-23: các pin `KHÔNG` ở `backend-cross-cutting.pin.mjs:612-1313` nhắm `backend-implement`, init và template, `14-task-breakdown`, `11-db-change`, `15-workflow-pruning`, `17-legacy-templates`, `31-workflow-self-sufficient`). Chạy `npm test` sau khi sửa để xác nhận; không thêm test mới (AGENTS.md mục Testing: văn bản tài liệu không ghim; AC1.1 và AC2.1 kiểm bằng lệnh, nên `check-request` sẽ báo W7 cho chúng).

## Quyết định của agent từ builder check (người dùng sửa ở G1)

Builder check chạy một lần (subagent sonnet, năm câu). Phân nhóm:

- **Đã sửa tài liệu:** nhãn `KHÔNG DÙNG` ở `vault-consul:130` giữ nguyên, không tính vào trần (câu 4); `api-contract:132` hạ chữ thường là chủ ý, nêu lý do ở mục Quy tắc giữ chữ hoa (câu 5); chuẩn lý do "cùng câu hoặc cùng đoạn", dòng `data-olap-implement:28` dựa vào chốt duyệt ở `:23-24` (câu 2); mệnh đề thêm ở `:30` hạ giọng thành "có thể không khôi phục được" vì chưa kiểm time-travel hay backup (câu 3).
- **Nhỏ, đã quyết:** trần 3 chỗ thắng khi một skill có nhiều luật thuộc ba nhóm; mỗi luật giữ chữ hoa một lần ở chỗ phát biểu chính; các luật thuộc nhóm bị hạ được liệt kê đủ ở bảng trên (bản đầu bảng thiếu bốn dòng, bổ sung sau review cuối). Đổi `:77` thành `:170` trong bảng giữ vì `:170` là luật mới (không commit file chứa secret), còn `:77` nhắc lại `:28` (câu 1).
- **Của người dùng (hỏi ở G1):** chấp nhận trần 3 chỗ mỗi file kèm danh sách bị hạ ở trên, hay giữ mọi luật thuộc ba nhóm (`vault-consul` thêm 4 chỗ, tổng khoảng 11). Người dùng chọn trần 3 chỗ mỗi file.

## Ảnh hưởng spec

Không ảnh hưởng: grep `KHÔNG|in hoa` trong `docs/specs/` (2026-12-23) chỉ khớp `baseline/R13` (template `CLAUDE.md` tối đa 3 dòng nhấn mạnh, không phải skill) và `hooks-gates/R30` (policy quyền); không R nào về chữ hoa trong `SKILL.md`.

## Rủi ro và giả định

- **[Inference]** lợi ích: ít áp dụng quá tay trên 5.6. Chưa có số đo trên nội dung aip; nguồn nói về ngôn ngữ kích hoạt tool, trên Opus 4.5/4.6.
- **[Inference]** rủi ro: model coi luật chữ thường nhẹ hơn. Giảm bằng cách giữ chữ hoa ở chỗ phát biểu chính của luật secret, phá huỷ, production. Hook không đỡ cho luật phá huỷ và production (không có hook), và skills-mode không có hook nào, nên rủi ro lớn nhất ở `data-olap-implement` (không có cả eval lẫn hook).
- **[Unverified]** trang Claude Code best practices có ý "nhấn mạnh làm áp dụng quá tay" hay không: chỉ có trong bản tóm tắt; nguyên văn chỉ có "adding IMPORTANT probably won't fix it".
- Chưa đo hành vi model: eval chạy model đang bị chặn đăng nhập ở P1; AC4.1 chấp nhận ghi "chưa đo" và `report.md` không được viết "không giảm tuân thủ".
- Rút lui rẻ: `git revert` các commit sửa file, hoặc đổi từng chỗ về `KHÔNG`.

## Ngoài phạm vi và anti-goal

`references/`, template kiến trúc, agent, và 32 `SKILL.md` còn lại (còn khoảng 244 lần: `calc: 353 - 109 = 244`); các từ in hoa khác; viết lại luật theo kiểu nêu lý do cho từng chỗ (phương án B); thêm test ghim số lần `KHÔNG`; đổi `AGENTS.md` hay baseline.

## Ràng buộc

Xem `requirement.md`. Không đổi nghĩa luật; mọi thêm nội dung ngoài hai chỗ ở trên là lỗi của nhánh.

## Kiểm thử

| AC | Cách kiểm | Tầng |
|---|---|---|
| AC1.1 | `grep -o "KHÔNG" <file> | wc -l` cho sáu file | lệnh, ghi vào `report.md` |
| AC1.2 | đối chiếu bảng "Chỗ giữ chữ hoa" với `grep -n "KHÔNG"` | lệnh và đọc |
| AC2.1 | script đối chiếu chuẩn hoá | lệnh, ghi đầu ra vào `report.md` |
| AC3.1 | `npm test`, `floor-score --json`, `skill-size.mjs` | suite |
| AC3.2 | `npm run build`, `versions.mjs` | lệnh |
| AC4.1 | không chạy được: ghi "chưa đo hành vi model" | báo cáo |

## Để builder quyết

Chỉ `plan.md`: thứ tự file, chia task (gợi ý: backend bốn file, data và frontend hai file, bump và báo cáo), cách chuyển đầu câu.
