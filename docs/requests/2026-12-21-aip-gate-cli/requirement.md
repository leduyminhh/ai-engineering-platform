# Requirement: Lệnh `aip` cấu hình quyền cho global/scopes, `aip permissions help` và tài liệu gọn

## Yêu cầu gốc

Hệ thống PHẢI cho người dùng ghi và xem cấu hình quyền tầng global/scope (`<home>/.claude/aip-gate.json`, khoá `scopes`) bằng lệnh `aip`, thay vì sửa tay file JSON; PHẢI có `aip permissions help` in cách cấu hình kèm ví dụ trực quan trong khoảng một màn hình; và `docs/aip-gate_VI.md` (cùng bản EN) PHẢI mở bằng phần "Bắt đầu nhanh" thay vì bắt người đọc đi qua bảng khoá trước.

## Bối cảnh

- Request [2026-12-18-aip-gate-layered](../2026-12-18-aip-gate-layered/requirement.md) đã thêm file global và `scopes` nhưng để ngoài phạm vi lệnh CLI ghi file đó. Hiện `aip mode`, `aip permissions`, `aip autonomy` chỉ áp cho project và từ chối `-g` ([Verified: đọc `cli/index.mjs:401-424`]).
- Người dùng làm việc ở workspace nhiều repo trên Windows, muốn cấp `confined`/`open` ở thư mục gốc bằng một lệnh. Agent không được tự ghi cấu hình nới quyền cho chính nó, nên lệnh ghi là thứ người dùng tự chạy; `guard-bash` hiện chặn `aip mode <tên mode>` và `aip permissions sync` do agent chạy ([Verified: `core/hooks/scripts/guard-bash.mjs:1087-1123`]) nhưng không nhận ra động từ mới.
- `aip mode guarded` ở project chỉ bỏ khoá `mode` ([Verified: `cli/lib/mode.mjs:28-31`]). Khi một scope đặt `open`, project không có khoá `mode` vẫn nhận `open` từ scope, nên lệnh "quay về guarded" không làm gì.
- Bản `docs/aip-gate_VI.md` dài 479 dòng, bắt đầu bằng cơ chế đọc file và mô hình tin cậy; ba chế độ nằm từ dòng 213, không có sơ đồ tầng và mẫu lệnh.
- Người dùng chốt phạm vi (2026-12-21, nguyên văn): "thêm lệnh aip mode cho global scopes. Tôi cần lệnh aip permisison help. Cách cấu hình & ví dụ trực quan. Hiện tại md vi dài dòng quá".

## Ràng buộc

- Zero dependency, chỉ Node built-in.
- Giữ nguyên luật file global của ADR-0011: `mode` không khai ở cấp cao nhất; khoá scope là đường dẫn tuyệt đối đã chuẩn hoá và qua đúng bộ kiểm `scopeKeyError` mà resolver dùng; ghi atomic; giữ mọi khoá khác; có `--dry-run`.
- Không có hành vi nào đổi khi người dùng không dùng cờ mới: test hiện có của `aip mode`, `aip permissions`, `aip autonomy` không phải sửa kỳ vọng, trừ ca ở AC3.1.
- Output nêu rõ `confined`/`open` chỉ có hiệu lực khi phiên chạy `bypassPermissions`.
- Văn bản cho người đọc bằng tiếng Việt có dấu theo skill `engineering-writing-style`; `docs/aip-gate.md` khớp nội dung `docs/aip-gate_VI.md`.
- Đổi nội dung chiếu (`core/`) thì bump `core/.manifest.json` một lần, `node cli/lib/versions.mjs --lock`, `npm test` xanh. Chỉ `npm run build` trong worktree của phiên này.
- Một phiên khác đang sửa `core/hooks/scripts/` (R35/H6) trên nhánh `bugfix/hooks-sibling-env-and-spaced-paths`: giới hạn thay đổi ở `core/hooks/scripts/` trong hàm nhận diện lệnh của `guard-bash.mjs` và việc thêm từ khoá `export` ở `gate-file.mjs`.

## Phạm vi

- Trong phạm vi: `cli/lib/scope-cli.mjs` (mới), `cli/lib/permissions-help.mjs` (mới), `cli/index.mjs`, `cli/lib/mode.mjs` (ca guarded ở AC3.1), `cli/lib/permissions-cli.mjs` (export `layeredLines`, thêm `env` và `help`), `core/hooks/scripts/gate-file.mjs` cùng bản sao ở `plan-execution`, `core/hooks/scripts/guard-bash.mjs`; `docs/aip-gate.md`, `docs/aip-gate_VI.md`, dòng lệnh trong `README.md`/`README_VI.md`; spec `hooks-gates`, `cli-wizard`; ADR-0012.
- Ngoài phạm vi: `-g` cho `aip mode`/`permissions`/`autonomy` (đường vào global là `--scope`); ghi khoá ở cấp cao nhất của file global bằng lệnh (`mcpDeny`, `allowEnvFiles` cấp global vẫn sửa tay); đặt khoá khác ngoài `mode` và `allowEnvFiles` cho scope bằng lệnh (`fullRoots`, `fullPaths`… vẫn sửa tay); ghi file project bằng `--scope`; chặn script do agent tự viết (giới hạn đã có của hook); realpath cho đường dẫn scope.
- Anti-goal: một lệnh ghi được ngoài `<home>/.claude/aip-gate.json`; lệnh ghi nào ngoài `status`/`scopes`/`help` mà agent chạy được không hỏi; lệnh ghi `mode` ở cấp cao nhất của file global.

## Actors

- Người dùng: tự chạy các lệnh ghi và xem.
- Agent trong phiên Claude Code: chạy được lệnh chỉ đọc và `help`; lệnh ghi bị hook hỏi (`guarded`) hoặc từ chối (`confined`, `open`).

## Điểm chạm data / contract

- File `<home>/.claude/aip-gate.json` (`os.userInfo().homedir`, qua `globalGateFile()`), khoá `scopes.<đường dẫn>.mode` và `scopes.<đường dẫn>.allowEnvFiles`.
- Lệnh mới: `aip mode <guarded|confined|open> --scope <dir>`, `aip mode unset --scope <dir>`, `aip mode status --scope <dir>`, `aip mode scopes`, `aip permissions env <on|off> --scope <dir>`, `aip permissions help`, `aip mode help`.
- Spec `docs/specs/hooks-gates/spec.md`, `docs/specs/cli-wizard/spec.md`; ADR-0012.

## Tiêu chí chấp nhận

Quy ước: `<G>` là file global (test truyền qua seam `globalFile`, không đọc home thật); `<D>` là thư mục tạm tồn tại, không thuộc repo git; `<D>/be` là repo git con; `<X>` là thư mục tạm khác không có trong `scopes`.

### R1 — Ghi scope

- [ ] **AC1.1** — Given `<G>` chưa tồn tại When `aip mode open --scope <D>` Then exit 0, `<G>` được tạo và parse ra đúng `{"scopes": {"<D>": {"mode": "open"}}}` (khoá là `<D>` với `/` làm dấu phân cách, không có `/` cuối), stdout nêu đường dẫn `<G>` và câu `chỉ có hiệu lực khi phiên chạy bypassPermissions`; Given thêm `confined` Then mục đổi thành `confined` (cùng một khoá).
- [ ] **AC1.2** — Given `<G>` = `{"mcpDeny": ["a"], "allowEnvFiles": false, "futureKey": 1, "scopes": {"<X>": {"fullRoots": ["r"]}, "<D>": {"stopGate": false}}}` When `aip mode confined --scope <D>`, rồi `aip permissions env on --scope <D>`, rồi `aip mode unset --scope <D>` Then sau mỗi lệnh, mọi khoá ngoài mục `<D>` (kể cả khoá lạ `futureKey`, thứ tự khoá và mục `<X>`) giữ nguyên giá trị và thứ tự; khoá `stopGate` của `<D>` giữ nguyên sau hai lệnh đầu; sau lệnh thứ ba mục `<D>` biến mất.
- [ ] **AC1.3** — Given `<G>` có khoá `"<D viết hoa khác, dùng \ và có \ cuối>"` (win32; trên POSIX dùng `<D>/`) When `aip mode open --scope <D>` Then cập nhật chính mục đó, không tạo mục thứ hai; Given `<G>` có hai khoá trùng nhau sau chuẩn hoá When lệnh ghi bất kỳ Then exit 1, stderr nêu hai khoá, `<G>` không đổi.
- [ ] **AC1.4** — Given các giá trị `--scope` sai: đường dẫn tương đối `be`, `~/x`, `\\host\share`, `$HOME/x`, thư mục không tồn tại, một file thường, gốc ổ đĩa hoặc `/`, thư mục home của tài khoản, và trên win32 thêm `/Work/DAPS` và `/e/Work` When lệnh ghi Then exit 2 (đối số sai) hoặc 1, stderr nêu lý do bằng tiếng Việt và `<G>` giữ nguyên byte (một test tham số; ca gốc ổ đĩa và home chỉ được qua khi thêm `--yes`, ghi `<G>` bình thường).
- [ ] **AC1.5** — Given `<G>` có hoặc chưa có When `--dry-run` Then stdout in nội dung scope sẽ ghi, `<G>` không đổi byte, và thư mục `.claude` không được tạo.
- [ ] **AC1.6** — Given seam làm bước đổi tên tạm → `<G>` ném lỗi When lệnh ghi chạy Then exit 1, `<G>` giữ nguyên byte, không còn file tạm trong `.claude`; Given nội dung `<G>` đổi giữa lúc đọc và lúc đổi tên (seam) Then exit 1, không ghi; Given `<G>` hoặc thư mục `.claude` là symlink/junction Then exit 1, không ghi.
- [ ] **AC1.7** — Given `<G>` hỏng (JSON sai hoặc không phải đối tượng) When lệnh ghi hoặc xem Then exit 1, stderr nêu đường dẫn `<G>`, không ghi; Given `<G>` có `"mode": "open"` ở cấp cao nhất When lệnh ghi thành công Then khoá đó giữ nguyên và stdout có cảnh báo `bị bỏ qua`; lệnh không bao giờ tạo hay đổi `mode` ngoài một mục scope (kiểm bằng `deepEqual` trên mọi ca của AC1.1–AC1.8).
- [ ] **AC1.8** — Given `<G>` có mục `<D>` = `{"mode": "open", "allowEnvFiles": true}` When `aip mode guarded --scope <D>` Then mục thành `{"mode": "guarded", "allowEnvFiles": true}` (ghi tường minh để chặn scope nông hơn); When `aip permissions env off --scope <D>` Then `allowEnvFiles` là `false` (tường minh); When `aip mode unset --scope <D>` Then mục bị gỡ cả, stdout liệt kê các khoá đã gỡ; Given không có mục `<D>` When `unset` Then exit 0 và stdout `Không có scope`, không ghi file.
- [ ] **AC1.9** — Given `aip mode confined|open --scope <D>` hoặc `aip permissions env on --scope <D>` thành công When đọc stdout Then có cảnh báo repo clone dưới `<D>` nhận quyền của scope, và dòng `Gate hiệu lực tại <D>` nêu mode hoặc `allowEnvFiles` cùng nguồn (`[scope <D>]`, hoặc nguồn khác nếu file project của `<D>` ghi đè).

### R2 — Xem

- [ ] **AC2.1** — Given `<G>` = `{"scopes": {"<D>": {"mode": "open"}, "<D>/be": {"allowEnvFiles": true}}}` When `aip mode status --scope <D>/be` Then exit 0, stdout có đường dẫn `<G>`, nội dung mục `<D>/be`, scope `<D>` bao phủ, khối `Gate hiệu lực tại <D>/be` (cùng định dạng `aip permissions status`) và không ghi file nào; Given không có mục khớp chính xác Then stdout có `Không có scope tại` và vẫn in scope bao phủ cùng gate hiệu lực.
- [ ] **AC2.2** — Given `<G>` như AC2.1 cộng một khoá scope sai (`"rel"`) When `aip mode scopes` Then mỗi scope một dòng gồm đường dẫn, mode (hoặc `-`), các khoá khác; mục sai nằm ở dòng `Khoá bị bỏ qua` kèm lý do; không có `<G>` Then `Không có file global (<đường dẫn>)`; exit 0; không ghi.

### R3 — Quay về `guarded` ở project

- [ ] **AC3.1** — Given `<G>` = `{"scopes": {"<D>": {"mode": "open"}}}` và `<D>/be` là repo git, file project không bị theo dõi, không có khoá `mode` When `aip mode guarded` với cwd `<D>/be` Then file project có `"mode": "guarded"` tường minh và `aip mode status` báo `guarded` với nguồn là file project; Given không có scope nào đặt mode khác `guarded` bao phủ project Then hành vi cũ: bỏ khoá `mode`, mọi test hiện có của `test/mode.test.mjs` không đổi kỳ vọng.

### R4 — Agent không tự chạy lệnh ghi

- [ ] **AC4.1** — Given phiên `guarded`, `confined`, `open` When Bash của agent chạy `aip mode open --scope X`, `aip mode guarded --scope X`, `aip mode unset --scope X`, `aip permissions env on --scope X` Then `ask`, `deny`, `deny` cho mỗi lệnh (theo thứ tự mode); When chạy `aip mode status --scope X`, `aip mode scopes`, `aip permissions status`, `aip permissions help`, `aip mode help`, `aip permissions env --help` Then `null`; các ca hiện có của `isModeChange`/`isPermissionsSync` giữ kết quả.

### R5 — `aip permissions help`

- [ ] **AC5.1** — Given bất kỳ cwd When `aip permissions help`, `aip mode help` và `aip help permissions` Then cùng nội dung, exit 0, ≤ 50 dòng, mỗi dòng ≤ 100 ký tự, không ký tự điều khiển; `aip permissions` không đối số in `PERMISSIONS_USAGE` có nhắc `help`, exit 2.
- [ ] **AC5.2** — Given nội dung help Then có (a) ba dòng định nghĩa chế độ trùng nguyên văn `MODE_DEFS` (một pin test so chuỗi), (b) sơ đồ ba tầng global → scope → project (vẽ bằng ký tự văn bản, mũi tên `↓`) nêu khoá đơn tầng nào thắng và khoá danh sách được gộp, (c) đúng 4 ví dụ: workspace nhiều repo full quyền, project `confined` chặn push nhánh gốc, `allowEnvFiles` cho một thư mục, xem gate hiệu lực, (d) lệnh kiểm tra (`aip mode status`, `aip permissions status`) và cách quay về `guarded` (project và scope).
- [ ] **AC5.3** — Given hàm dựng help nhận thư mục mẫu và mỗi dòng lệnh `aip …` trong ví dụ When test thay thư mục mẫu bằng `<D>` rồi chạy từng lệnh qua dispatcher với seam `<G>` và project tạm Then mọi lệnh exit 0 (lệnh ghi chạy ở thư mục tạm, lệnh `status` sau lệnh ghi); không lệnh nào tham chiếu cờ hay lệnh con không tồn tại.
- [ ] **AC5.4** — Given `aip help` Then dòng `mode` không còn chữ `chỉ project`, có `--scope`, `unset`, `scopes`; có `permissions help` và `permissions env`; `-g` với `mode`/`permissions`/`autonomy` vẫn exit 2 và thông báo trỏ tới `--scope` (chỉ `mode`/`permissions`).

### R6 — Tài liệu

- [ ] **AC6.1** — Given `docs/aip-gate_VI.md` Then mục `##` đầu tiên sau tiêu đề là `Bắt đầu nhanh`, dài ≤ 70 dòng, gồm bảng ba chế độ (dùng nguyên văn `MODE_DEFS`), sơ đồ tầng (ký tự văn bản) và ≥ 4 mẫu lệnh trùng help; `docs/aip-gate.md` có `## Quick start` tương ứng ở cùng vị trí; phần chi tiết (bảng khoá, mô hình tin cậy, giới hạn) nằm sau.
- [ ] **AC6.2** — Given hai file Then `wc -l` của `aip-gate_VI.md` ≤ 360 (hiện 479) và `aip-gate.md` ≤ 380 (hiện 500), và hai file có cùng dãy tiêu đề `##`/`###` (dịch tương ứng) và cùng tập khối mã.
- [ ] **AC6.3** — Given bản cũ và bản mới Then không mất thông tin an toàn: mọi mục trong `Giới hạn của file global` và `Giới hạn` (và mục `Mô hình tin cậy`) còn mặt trong bản mới dưới dạng gộp hoặc rút gọn mà không đổi nghĩa; số lần `[Unverified` không giảm (8 ở mỗi file, trừ ca hai ý gộp cùng một câu); danh sách đối chiếu từng mục cũ → vị trí mới nằm trong `docs/requests/2026-12-21-aip-gate-cli/docs-map.md`, reviewer kiểm.
- [ ] **AC6.4** — Given `README.md`/`README_VI.md` Then bảng lệnh `aip mode`, `aip permissions` nêu `--scope`, `help`, `env`, bỏ câu `chỉ phạm vi project` ở các dòng đó; spec `hooks-gates` và `cli-wizard` có R mới cho lệnh và guard; ADR-0012 ghi quyết định CLI ghi file global.

### R7 — Chất lượng

- [ ] **AC7.1** — Given nhánh hoàn tất When `npm test` Then exit 0; `npm run validate` exit 0; `node cli/lib/versions.mjs` khớp lock sau bump core.
- [ ] **AC7.2** — Given diff cuối Then một reviewer bảo mật (`model: opus`) đã kiểm đường ghi file global (đường dẫn đích, validate đầu vào, atomic, symlink, guard-bash) và không còn `blocker`/`major`.
