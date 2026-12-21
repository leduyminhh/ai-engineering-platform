# Đối chiếu `docs/aip-gate_VI.md`: bản cũ → bản mới

- Ngày: 2026-12-21
- Request: [design.md](design.md) mục 7, [requirement.md](requirement.md) AC6.1–AC6.3
- Bản cũ: `git show HEAD:docs/aip-gate_VI.md` (479 dòng, 6572 từ theo `wc -w`, tại commit `6e1adc3c`). Bản mới: 321 dòng, 6313 từ. Hai mục mới (`Bắt đầu nhanh` 252 từ, `Cấu hình bằng lệnh` khoảng 370 từ) cộng khoảng 620 từ; phần nội dung cũ còn khoảng 5690 từ (giảm khoảng 13%).
- Cách đọc cột "Ghi chú": **giữ nguyên** = cùng nghĩa (có thể đã đổi từ ngữ cho gọn, xem phần "Vòng 2"); **rút** = bỏ chữ lặp hoặc câu dẫn, không bỏ ý; **gộp** = nhập với đoạn khác; **mới** = không có ở bản cũ.
- Nối dòng: nhiều đoạn cũ bị ngắt dòng ở cột 120 nay nằm trên một dòng (vẫn là một đoạn Markdown). Phần giảm số dòng vì nối dòng và nén JSON không phải mất chữ.

## Vòng 2: rút chữ (không bỏ điều kiện hay cảnh báo)

| Đoạn | Rút gì |
|---|---|
| `File nằm ở đâu` bullet mức tin cậy | định nghĩa `untracked`/`any` còn một câu và trỏ [Mô hình tin cậy]; bullet "ba tầng đọc" nhập với bullet đường dẫn project |
| `Thứ tự tầng` | bỏ khối text 5 dòng ví dụ `Gate hiệu lực`; giữ ba ví dụ dòng trạng thái (`fullRoots`, `mcpDeny`, `mode`) và dòng `Khoá bị bỏ qua` khi git theo dõi file |
| `Mô hình tin cậy` | rút văn dẫn, giữ đủ ba ca (file hỏng, git lỗi, `git ls-files` không xác định) |
| `Cấu hình bằng lệnh` | bảng lệnh chuyển thành một bullet; câu cảnh báo của lệnh ghi trỏ [Giới hạn] thay vì liệt kê lại |
| `Bảng khoá` | năm khoá bool `bootstrapInject`, `handoffInject`, `ledgerInject`, `resumeWarn`, `bashChainWarn` nhập một hàng (đủ tên khoá và tác dụng); câu "Ở `open` không có tác dụng" lặp bốn lần thành một câu dưới bảng; rút từ ngữ ở `fullKeep`, `stopGate`, `autonomy`, `agentModelGuard`, `modelHint`, `handoffAuto` |
| `Ba chế độ` | bỏ liệt kê lệnh lặp (đã ở `Bắt đầu nhanh` và `Cấu hình bằng lệnh`); rút câu dẫn |
| `guarded` | câu "agent chạy lệnh ghi cấu hình thì hook hỏi" còn một câu, chi tiết ở `Cấu hình bằng lệnh` |
| `confined` | ngoại lệ repo lồng rút còn một câu (quy tắc chung ở `Ba chế độ`); đoạn "bản do aip sinh" rút từ ngữ, giữ mọi điều kiện |
| `Chính sách quyền` | rút đoạn bốn khoá native, đoạn `defaultMode`, đoạn `allow`; bullet `sync`, `status` rút từ ngữ; bỏ câu lặp "exit 2" ở đầu mục con |
| `Bản nháp handoff` | rút một câu về `Stop`/`PostToolUse`, giữ 30 giây và "không chặn" |
| `Giới hạn` | ba bullet `writeScope` và `open` nhập một bullet; hai bullet `Lệnh aip` đầu nhập một; mục heuristic rút (trùng với bullet `sync`) |

## Lệch có chủ ý so với design mục 7

| Điểm | Design | Bản mới | Lý do |
|---|---|---|---|
| Mục chế độ | gộp ba mục `guarded`/`confined`/`open` vào `## Ba chế độ` | giữ `## Ba chế độ` (điều kiện chung) và ba mục `## Chế độ \`guarded\``, `## Chế độ \`confined\``, `## Chế độ \`open\``, mỗi mục mở bằng đúng câu `MODE_DEFS` | `test/content/55-permission-mode-defs.pin.mjs` (AC5.3) tìm đúng tiêu đề `## Chế độ \`<mode>\`` và câu định nghĩa là dòng không rỗng đầu tiên; gộp sẽ làm `npm test` đỏ. Mẫu JSON nén còn một dòng; phần lặp "cần đủ ba điều kiện" thành một liên kết. |
| Vị trí `## Cấu hình bằng lệnh` | design không nêu | sau `## File global và scopes`, trước `## Bảng khoá` | đọc sau khi đã định nghĩa scope, trước bảng khoá |

## Bảng đối chiếu theo đoạn

| # | Đoạn cũ (mục, dòng, mô tả) | Vị trí mới (mục) | Ghi chú |
|---|---|---|---|
| 1 | Tiêu đề, liên kết English (1-3) | Đầu file | giữ nguyên |
| 2 | Đoạn mở: hook chỉnh theo project, các khoá (5-6) | Đoạn mở | rút: bỏ câu "Trang này gom mọi khoá vào một chỗ và đưa sẵn JSON mẫu cho từng chế độ" |
| 3 | Đoạn mở: trỏ README mục Hooks (6-7) | Đoạn mở | giữ nguyên |
| 4 | (không có) | `## Bắt đầu nhanh` (38 dòng, ≤ 70) | mới: bảng ba chế độ (nguyên văn `MODE_DEFS`), sơ đồ ba tầng, bốn mẫu lệnh, khối kiểm tra/quay về, đều chép từ `permissionsHelp()` |
| 5 | File nằm ở đâu: ba tầng đọc (11-13) | `## File nằm ở đâu` bullet 1 | rút: câu "Xem … về file global, cách gộp và mô hình tin cậy" thành liên kết |
| 6 | File nằm ở đâu: đường dẫn project, ngoài repo git, không đọc thư mục cha (14-15) | cùng mục, bullet 1 | gộp: nhập với mục 5 |
| 7 | File nằm ở đâu: worktree, file hỏng không rơi về repo chính (16-17) | cùng mục, bullet 2 | giữ nguyên |
| 8 | File nằm ở đâu: mức tin cậy `untracked`/`any` (18-22) | cùng mục, bullet 3 | gộp + rút: hai bullet con thành một; còn đủ điều kiện ở file project (git không theo dõi mới hiệu lực, file đã commit rơi về mặc định) và chi tiết dồn về `Mô hình tin cậy`, nơi `trừ mode cấp cao nhất của global` còn ở bảng |
| 9 | File nằm ở đâu: nên `.gitignore`, `aip mode status` và `aip autonomy status` in `Khoá bị bỏ qua` (23-24) | cùng mục, bullet 4 | giữ nguyên |
| 10 | File nằm ở đâu: không sửa bằng Write/Edit của agent; file global bảo vệ tương tự (25-26) | cùng mục, bullet 5 | giữ nguyên; thêm liên kết tới `## Cấu hình bằng lệnh` cho đường ghi file global |
| 11 | File global và scopes: câu mở (30-31) | `## File global và scopes` | giữ nguyên |
| 12 | File global nằm ở đâu: đường dẫn `os.userInfo().homedir` (35) | `### File global nằm ở đâu` bullet 1 | giữ nguyên |
| 13 | Không đọc `HOME`/`USERPROFILE`/`CLAUDE_CONFIG_DIR`, lý do `env` của settings (36-38), kèm hệ quả `CLAUDE_CONFIG_DIR` (41) | cùng mục, bullet 2 | gộp: bullet "Hệ quả" nhập vào bullet lý do; nhãn Unverified #1 giữ trên dòng riêng |
| 14 | Windows: `USERPROFILE`/`HOME` → `C:\evil`, spike 2026-12-18 (38-40) | cùng mục, bullet 3 | giữ nguyên; nhãn Unverified #2 giữ trên dòng riêng |
| 15 | Thiếu/hỏng file global, mã 1, `guard-mcp` hỏi (42-44) | cùng mục, bullet 4 | giữ nguyên |
| 16 | Định dạng: JSON mẫu `scopes` (48-58) | `### Định dạng` khối JSON | giữ nguyên |
| 17 | `mode` cấp cao nhất bị bỏ qua, `tầng global không nhận mode`; `mode` trong scope có tác dụng (60-61) | `### Định dạng` đoạn sau JSON | giữ nguyên |
| 18 | Quy tắc scope: khoá tuyệt đối, Windows ổ đĩa, MSYS, `~`/UNC/`$`/backtick (65-66) | `### Định dạng` bullet 1 | giữ nguyên |
| 19 | Quy tắc scope: hai khoá trùng, giá trị không phải đối tượng, `scopes` lồng, liệt kê ở `Khoá bị bỏ qua` (67-69) | `### Định dạng` bullet 2 | gộp: ba bullet thành một |
| 20 | Quy tắc scope: so theo đoạn đường dẫn, không realpath (70-71) | `### Định dạng` bullet 3 | rút: "(xem Giới hạn của file global)" thành liên kết `Giới hạn` |
| 21 | Thứ tự tầng và cách gộp: thứ tự, khoá sai kiểu (75-76) | `### Thứ tự tầng và cách gộp` đoạn mở | giữ nguyên |
| 22 | Bảng cách gộp (78-85) | cùng mục, bảng | giữ nguyên |
| 23 | Ví dụ dòng trạng thái và khối `Gate hiệu lực` (87-97) | cùng mục, một đoạn ví dụ | rút: khối text 5 dòng thay bằng ba ví dụ dòng `fullRoots`, `mcpDeny`, `mode` ngay trong câu; nguồn `[scope <D> + project]`, `[global + project]`, `[project …]` còn đủ |
| 24 | Khi file project bị git theo dõi: dòng `Khoá bị bỏ qua` (99-100) | cùng mục, đoạn cuối | giữ nguyên |
| 25 | Mô hình tin cậy: bảng ba tầng (104-108) | `### Mô hình tin cậy` bảng | giữ nguyên |
| 26 | Vì sao tin file global (110-112) | cùng mục, đoạn "Vì sao tin file global" | giữ nguyên |
| 27 | Vì sao tin scope (114-115) | cùng đoạn, câu sau | gộp: nhập vào đoạn 26; "(xem Giới hạn của file global)" thành liên kết `Giới hạn` |
| 28 | File project hỏng, git lỗi, bỏ khoá `untracked` của global và scope; test `99-gate-layered-hooks`; `git ls-files` không xác định; exit 1 (117-121) | `### Mô hình tin cậy` đoạn cuối | giữ nguyên ý (rút từ ngữ; vế "khoá của global và scope vẫn giữ" khi `git ls-files` không xác định được còn nguyên) |
| 29 | allowEnvFiles theo từng file: tra ở thư mục của file, ví dụ `cat DAPS/be-admin-management/.env` (125-127) | `### allowEnvFiles theo từng file` đoạn mở | giữ nguyên |
| 30 | Ở `guarded` hỏi, `confined` rào root quyết, `open` không chạy (129-130) | cùng đoạn mở | gộp: nhập vào đoạn mở |
| 31 | UNC/biến/`~`/không giải được thì hỏi (132) | cùng mục, bảng, hàng 1 | gộp: bảng ngoại lệ |
| 32 | Quá bốn thư mục thì hỏi (133) và `guard-bash` không cache (152-153, Giới hạn của file global) | cùng bảng, hàng 2 | gộp: hai mục nhập vào một hàng; trần 4 thư mục và "không cache" đều còn |
| 33 | Ký tự đại diện quyết theo `allowEnvFiles` ở thư mục làm việc (134) và tìm kiếm đệ quy từ thư mục cha, repo con dưới scope `allowEnvFiles: false` chỉ kiểm đường dẫn tường minh (147-149, Giới hạn của file global) | cùng bảng, hàng 3 | gộp: hai mục nhập vào một hàng |
| 34 | Khoá (key) và `credentials*` vẫn chặn (135) | cùng bảng, hàng 4 | giữ nguyên |
| 35 | Giới hạn của file global: repo clone dưới scope nhận quyền, khai scope hẹp, không chặn `E:/` (139-140) | `## Giới hạn` bullet **Scope** (1) | giữ nguyên; thêm vế "lệnh `aip … --scope` chỉ đòi `--yes` ở gốc ổ đĩa và thư mục home" |
| 36 | Giới hạn của file global: script agent viết vẫn sửa được file global, mọi project bị ảnh hưởng, hook không phải ranh giới (141-142) | `## Giới hạn` bullet **Ranh giới** (thứ hai) | gộp: nhập với mục 72. Giữ cả hai câu: "Script do agent viết cũng sửa được file global, và khi đó mọi project bị ảnh hưởng" (vô điều kiện, không gắn với phiên bypass) và "Hook không phải ranh giới chống agent bị chiếm quyền" |
| 37 | Giới hạn của file global: không realpath, junction/symlink trong scope, tên 8.3 `DAPS~1` rơi về hỏi (143-144) | `## Giới hạn` bullet **Không realpath** (1) | giữ nguyên |
| 38 | Giới hạn của file global: file project untracked không do bạn ghi vẫn qua điều kiện thứ ba (145-146) | `## Giới hạn` bullet **Điều kiện thứ ba** | gộp: trùng ý với mục Giới hạn chung (mục 79), một câu |
| 39 | Giới hạn của file global: wildcard/đệ quy từ thư mục cha (147-149) | bảng `### allowEnvFiles theo từng file` hàng 3; `## Giới hạn` bullet **Scope** (2) trỏ tới bảng | gộp (xem mục 33) |
| 40 | Giới hạn của file global: junction/8.3 `CLAUDE~1` qua kiểm tra file cấu hình ở cả ba chế độ (150-151) | `## Giới hạn` bullet **Không realpath** (2) | gộp: nhập với mục 8.3 và junction tới `.claude` của Giới hạn chung (mục 74, 77) |
| 41 | Giới hạn của file global: `guard-bash` không cache, trần 4 thư mục (152-153) | bảng `### allowEnvFiles theo từng file` hàng 2 | gộp (xem mục 32) |
| 42 | Giới hạn của file global: `aip status` không đọc file global/scope (154) | `## Giới hạn` bullet **Lệnh `aip`** (1, câu đầu) | gộp: hai mục nhập một bullet |
| 43 | Giới hạn của file global: dòng `git:` của `aip mode status` gây hiểu nhầm ngoài repo git (155-156) | `## Giới hạn` bullet **Lệnh `aip`** (1, câu sau) | gộp (xem mục 42) |
| 44 | Giới hạn của file global: `sync`/`init --full` chỉ xét `allowEnvFiles` của project (157-158) | `## Giới hạn` bullet **Lệnh `aip`** (2) | giữ nguyên |
| 45 | Bảng khoá: 26 hàng (162-189) | `## Bảng khoá` (22 hàng) | giữ nguyên + gộp: năm khoá bool nhập một hàng; hàng `mode` đổi "(các mục dưới)" thành liên kết `Ba chế độ`; "Ở `open` không có tác dụng" của bốn khoá `full*` thành một câu dưới bảng; nhãn Unverified #3 giữ ở hàng `modelHint` |
| 46 | Tên server MCP (191) | `## Bảng khoá` dòng cuối | giữ nguyên |
| 47 | Bản nháp handoff (195) | `## Bản nháp handoff và guard model của Agent` | giữ nguyên (nhãn `[Inference: …]` giữ) |
| 48 | Guard model của Agent (197) | cùng mục | giữ nguyên |
| 49 | Cảnh báo `&&` (199-211) | `## Cảnh báo \`&&\` trong Bash` | giữ nguyên; nối dòng; nhãn Unverified #4 giữ; JSON `bashChainWarn` giữ |
| 50 | Ba chế độ: đổi bằng `aip mode …`, bí danh `ask`/`full`, `status` (215-217) | `## Ba chế độ` đoạn mở | rút + mới: thêm `--scope` và ca ghim `guarded` |
| 51 | Ba chế độ: ba điều kiện (219-225) | `## Ba chế độ` danh sách đánh số | giữ nguyên; điều kiện 1 thêm "(hoặc một scope)" |
| 52 | Thiếu điều kiện thì như `guarded`; `guard-bash` tự hỏi `git push`…; dòng `aip: mode hiệu lực` (227-231) | `## Ba chế độ` đoạn sau danh sách | giữ nguyên |
| 53 | Công cụ file lấy mode chặt hơn của cwd và thư mục đích (233-235) | `## Ba chế độ` đoạn cuối | giữ nguyên |
| 54 | `guarded`: câu định nghĩa, mọi cổng, hook hỏi ghi `aip-gate.json`/`settings.json`, quay về (237-245, 257) | `## Chế độ \`guarded\`` | gộp: hai đoạn và dòng "Quay về" thành một đoạn; thêm `unset`, `aip permissions env` vào lệnh agent bị hỏi |
| 55 | `guarded`: mẫu JSON (247-255) | cùng mục | rút: JSON một dòng |
| 56 | `confined`: câu định nghĩa, ngoại lệ repo lồng, "Dành cho project bạn tin", rào, `full` cũ (261-269) | `## Chế độ \`confined\`` hai đoạn đầu | gộp: ba đoạn thành một; "cần đủ ba điều kiện" thành liên kết |
| 57 | `confined` khi hiệu lực: bỏ, giữ, nhốt root, từ chối, không đổi (271-287) | cùng mục, danh sách "Khi hiệu lực" | giữ nguyên; "(xem Giới hạn)" thành liên kết |
| 58 | `confined`: Bật, thay `settings.json`, `aip mode status` (289-291); nhận diện "bản do aip sinh" (293-303) | cùng mục, hai đoạn | giữ nguyên; câu "sửa tay và giữ nguyên byte" giữ cho cả hai ca |
| 59 | `confined`: mẫu tối thiểu và mẫu không người canh (305-338) | cùng mục, hai khối JSON | rút: câu dẫn nhập vào đoạn trước khối; JSON nén (`fullPaths`, `autonomy` mỗi mục một dòng) |
| 60 | `confined`: lưu ý `fullPaths` (340-345) | cùng mục, đoạn "Với `fullPaths`" | gộp: bốn bullet thành một đoạn, đủ bốn ý |
| 61 | `confined`: `aip autonomy high|safe` (347-348) | cùng mục, đoạn cuối | giữ nguyên |
| 62 | `open`: câu định nghĩa, ba điều kiện, chỗ hợp lý (352-355) | `## Chế độ \`open\`` | giữ nguyên; "như `confined`" thành liên kết |
| 63 | `open` khi hiệu lực: bỏ, giữ, từ chối, không đổi (357-369) | cùng mục, danh sách "Khi hiệu lực" | giữ nguyên; nối dòng |
| 64 | `open`: bật, quay về, mẫu tối thiểu (371-379) | cùng mục | gộp: một đoạn và khối JSON một dòng |
| 65 | Chính sách quyền: `policy.json` v2, năm nhóm, bảng (383-393) | `## Chính sách quyền và \`aip permissions\`` | giữ nguyên |
| 66 | Nhóm `allow` 8 lệnh, `checkPolicy`, `echo`/`find`/`git diff` bỏ có chủ ý, 4/7/8 quy tắc (395-399) | cùng mục | giữ nguyên; nhãn Unverified #5 giữ |
| 67 | Bốn khoá native, mặc định không khai (401-410) | cùng mục | giữ nguyên; nhãn Unverified #6 giữ trên dòng riêng |
| 68 | aip không đặt `defaultMode`… (412-414) | cùng mục | giữ nguyên |
| 69 | `aip permissions sync|status`: phạm vi, `sync`, tạo mới, `allowEnvFiles`, độ chặt, lỗi, `status`, dùng sai, agent chạy `sync` (416-448) | `### \`aip permissions sync|status\`` | giữ nguyên; bullet "Dùng sai" tách `--dry-run` thành câu riêng và thêm `aip mode … --scope` vào các lệnh hợp lệ (khớp `cli/index.mjs`) |
| 70 | Cổng commit `core:git-workflow` (450-455) | `## Cổng commit của \`core:git-workflow\`` | giữ nguyên |
| 71 | Giới hạn: hook là cổng regex, Windows native không sandbox, README (459-461) | `## Giới hạn` đoạn mở; bullet **Ranh giới** (1) | giữ nguyên; danh sách "symlink, `sed -i`…" thành bullet |
| 72 | Giới hạn: heuristic nhận diện `aip mode`, script agent viết, agent bypass tự đổi mode (465-467) | `## Giới hạn` bullet **Ranh giới** (thứ hai) | gộp với mục 36: heuristic, script do agent viết, escape của shell, agent bypass tự đổi mode, và câu "Hook không phải ranh giới chống agent bị chiếm quyền" (cũ lặp hai lần, nay một lần ở đây; `Cấu hình bằng lệnh` trỏ về) |
| 73 | Giới hạn: danh sách lệnh ghi cấu hình không nhận diện, `writeTargets` (467-468) | `## Giới hạn` bullet **Ranh giới** (3) | giữ nguyên |
| 74 | Giới hạn: 8.3 `.claude\AIP-GA~1.JSO`, `SETTIN~1.JSO` lọt ở cả ba mode (468) | `## Giới hạn` bullet **Không realpath** (2) | gộp với mục 40 |
| 75 | Giới hạn: `open` ghi được `hooks/hooks.json`, `guard-*.mjs` (468-470) | `## Giới hạn` bullet **`writeScope` và `open`** (vế giữa) | gộp: ba mục nhập một bullet, ngăn bằng dấu `;` |
| 76 | Giới hạn: `writeScope` không chặn Bash, `open` không biết `scope-lock.json` (471-472) | `## Giới hạn` bullet **`writeScope` và `open`** (vế đầu) | gộp (xem mục 75) |
| 77 | Giới hạn: junction/symlink tới `.claude` lọt vì không realpath (472-473) | `## Giới hạn` bullet **Không realpath** (2) | gộp với mục 40 |
| 78 | Giới hạn: ở `open` lỗi nội bộ cho qua, kể cả `mcpDeny` (474) | `## Giới hạn` bullet **`writeScope` và `open`** (vế cuối) | gộp (xem mục 75) |
| 79 | Giới hạn: hai finding security review bỏ lại (475-477) | `## Giới hạn` bullet **Điều kiện thứ ba** | giữ nguyên; nhãn Unverified #7 giữ trên dòng riêng |
| 80 | Giới hạn: Claude Code tự hỏi một số lệnh xoá (478-479) | `## Giới hạn` bullet **Ngoài hook** | giữ nguyên; nhãn Unverified #8 giữ trên dòng riêng |
| 81 | (không có) | `## Cấu hình bằng lệnh` | mới: sáu bullet: bề mặt lệnh (`--scope`, `unset`, `scopes`, `status`, `env`, `help`), `--dry-run`/`--yes` và kiểm đầu vào, đường ghi, kết quả in và cảnh báo, hook chặn agent, ghim `guarded` ở project |

## Nhãn `[Unverified` (8 ở bản cũ, 8 ở bản mới; `grep -c Unverified` = 8)

| # | Nội dung | Dòng cũ | Dòng mới (mục) |
|---|---|---|---|
| 1 | khoá `env` của settings project có tới tiến trình hook không | 37-38 | 61 (`### File global nằm ở đâu`) |
| 2 | POSIX: `os.userInfo()` đọc mục passwd | 40 | 63 (cùng mục) |
| 3 | payload SessionStart có trường `model` hay không | 188 | 159 (`## Bảng khoá`, hàng `modelHint`) |
| 4 | cảnh báo `&&` qua `additionalContext` chưa kiểm phiên thật | 202 | 299 (`## Cảnh báo \`&&\``) |
| 5 | Claude Code khớp `Bash(<lệnh> *)` theo tiền tố (`echo`, `find`, `git diff`) | 397 | 263 (`## Chính sách quyền…`) |
| 6 | bốn khoá native trong `permissions`, `blockWritesOutsideWorkingDirectories` trên Windows | 404 | 266 (cùng mục) |
| 7 | app có buộc duyệt khi agent tự đặt `bypassPermissions` | 476 | 313 (`## Giới hạn`, bullet **Điều kiện thứ ba**) |
| 8 | Claude Code tự hỏi với một số lệnh xoá | 478 | 321 (`## Giới hạn`, bullet **Ngoài hook**) |

Không có ca gộp hai ý vào một câu: tám nhãn nằm trên tám dòng riêng, nên không cần ngoại lệ AC6.3. Nhãn `[Inference: …]` ở bản nháp handoff (cũ dòng 195) cũng còn nguyên.

## Mục `Mô hình tin cậy`, `Giới hạn của file global`, `Giới hạn`: đã phủ

- `Mô hình tin cậy` (cũ 102-121): các dòng 25-28 ở bảng trên; không mục con nào bị bỏ.
- `Giới hạn của file global` (cũ 137-158, 10 mục con): các dòng 35-44 ở bảng trên. Bốn mục (32, 33, 39, 41) nằm trong bảng `### allowEnvFiles theo từng file`, theo design mục 7 ("chuyển phần allowEnvFiles theo từng file vào bảng ngoại lệ"); `## Giới hạn` có một bullet trỏ tới bảng đó.
- `Giới hạn` chung (cũ 457-479, 6 mục): các dòng 71-80 ở bảng trên, nhập vào cùng mục `## Giới hạn` với mười mục con của file global, nhóm theo chủ đề: **Ranh giới**, **Điều kiện thứ ba**, **Không realpath**, **Scope**, **`writeScope` và `open`**, **Lệnh `aip`**, **Ngoài hook**.
