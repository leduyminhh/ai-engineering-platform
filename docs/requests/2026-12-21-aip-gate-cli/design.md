# Thiết kế: Lệnh `aip` cho global/scopes, `aip permissions help` và tài liệu gọn
- Ngày: 2026-12-21
- Trạng thái: draft
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Request aip-gate-layered cho hook đọc file global, nhưng không có lệnh nào ghi nó. Người dùng phải sửa tay JSON, khai đúng dạng đường dẫn tuyệt đối trên Windows và tự đoán gate hiệu lực. Tài liệu VI dài 479 dòng, và ba chế độ nằm sau cơ chế đọc file. Request này thêm đường ghi/xem bằng lệnh, một lệnh `help` ngắn và đảo thứ tự tài liệu.

Điểm khó là bảo mật. Lệnh mới ghi cấu hình nới quyền vào một file mà mọi project dưới scope tin. Ba việc giữ nó an toàn: lệnh chỉ ghi đúng một file (`globalGateFile()`), mọi đầu vào đi qua bộ kiểm mà resolver dùng, và `guard-bash` coi mọi động từ ghi mới như `aip mode <tên mode>` hiện nay.

## Quyết định cần bạn duyệt

Mỗi dòng là một chọn lựa tôi đã chốt tạm; đổi ý thì nói ở G1.

| # | Quyết định | Lý do | Phương án khác |
|---|---|---|---|
| D1 | Cờ là `--scope <thư mục tuyệt đối>`; trong mã lưu ở `args.scopeDir` vì `args.scope` đang là `project\|global` của `-g` | Tài liệu và file gọi nó là scope | `--dir` (không trùng nghĩa với `-g`, nhưng lệch tên khoá `scopes`) |
| D2 | `aip mode guarded --scope D` ghi `"mode": "guarded"` **tường minh**; `aip mode unset --scope D` gỡ cả mục | Cho phép khoét một thư mục ra khỏi scope nông hơn đang `open`; "gỡ" và "đặt guarded" là hai ý khác nhau | `guarded` bỏ khoá mode như ở project (không khoét được) |
| D3 | `aip permissions env on\|off --scope D` ghi `allowEnvFiles` true/false trong scope | Ví dụ "bật allowEnvFiles cho một thư mục" cần lệnh chạy được; chỉ `mode` và `allowEnvFiles` được ghi bằng lệnh | Help chỉ cho đoạn JSON dán tay (không đủ "copy chạy được") |
| D4 | Từ chối `--scope` là gốc ổ đĩa, `/`, hoặc thư mục home, trừ khi thêm `--yes` | ADR-0011 để scope rộng không bị chặn bằng code; gõ nhầm `E:/` là mở cả ổ | Không chặn, chỉ cảnh báo |
| D5 | `aip mode guarded` ở project ghi `"mode": "guarded"` tường minh **chỉ khi** một scope bao phủ đặt mode khác `guarded` | Nếu không, lệnh quay về guarded không có tác dụng khi scope là `open` | Giữ nguyên hành vi cũ và chỉ in cảnh báo |
| D6 | Sửa `guard-bash.mjs` (hàm `isModeChange`, `isPermissionsSync`) để nhận `unset`, `env` và cờ `--scope` | Không sửa thì agent chạy được `aip permissions env on --scope /` mà không bị hỏi | Đặt động từ ghi vào danh sách đã có (`MODE_NAMES`) mà không thêm hàm mới |

## Thiết kế

### 1. Bề mặt lệnh

```
aip mode <guarded|confined|open> --scope <dir> [--dry-run] [--yes]   ghi scopes[<dir>].mode
aip mode unset --scope <dir> [--dry-run]                              gỡ cả mục
aip mode status --scope <dir>                                         mục + scope bao phủ + gate hiệu lực
aip mode scopes                                                       liệt kê mọi scope trong file global
aip permissions env <on|off> --scope <dir> [--dry-run] [--yes]        ghi scopes[<dir>].allowEnvFiles
aip permissions help | aip mode help | aip help permissions           cùng một nội dung
```

`aip mode status`, `guarded|confined|open` không có `--scope` giữ nguyên hành vi hiện nay (project). `-g` với `mode`/`permissions` vẫn từ chối, câu thông báo đổi thành chỉ tới `--scope`.

`parse()` (`cli/lib/args.mjs`) thêm `--scope`/`--scope=` (dùng `need()` như `--ledger-root`) và `--yes` đã có. `index.mjs` kiểm: `--scope` chỉ hợp với `mode <guarded|confined|open|unset|status>` và `permissions env`; chỗ khác exit 2.

### 2. Module ghi scope: `cli/lib/scope-cli.mjs`

Tách phần thuần khỏi I/O, như `mode.mjs`:

- `scopeKeyOf(dir, { platform, home })` trả `{ key }` hoặc `{ error }`. Đầu vào phải tuyệt đối (`path.isAbsolute`); gọi `scopeKeyError(key, {})` của `gate-file.mjs` (export mới, xem mục 5) để chặn `~`, UNC, `$`, backtick, thiếu ổ đĩa; kiểm `statSync(dir).isDirectory()` (thư mục phải tồn tại, chống gõ nhầm; `unset` không cần); áp D4. Khoá lưu: `path.resolve(dir)` đổi `\` thành `/`, bỏ `/` cuối, giữ hoa thường người dùng gõ.
- `applyScope(globalConfig, { key, patch | remove })` trả đối tượng mới. Tìm mục hiện có bằng cùng phép chuẩn hoá của resolver (`normDir`, export mới); trùng đúng một khoá thì cập nhật chính khoá đó (giữ cách viết cũ), không có thì thêm cuối `scopes`; trùng hai khoá thì ném lỗi. Không đụng khoá nào khác của file: dựng bằng `{ ...config, scopes: { ...scopes, [k]: { ...entry, ...patch } } }` nên thứ tự khoá giữ nguyên.
- `runScope(op, { dir, dryRun, yes, globalFile, out, err, fsApi })` đọc file bằng cùng `readJsonFile` (xuất qua một hàm đọc nhỏ), dừng nếu hỏng (AC1.7), tính nội dung mới, in diff, rồi ghi.

Ghi atomic: `assertNotLinked([globalFile])`; tạo `.claude` nếu thiếu; ghi `aip-gate.json.<pid>.tmp` cùng thư mục bằng `wx`; đọc lại `globalFile` và so với nội dung lúc đầu, khác thì xoá file tạm và exit 1 (không khoá file; chống ghi đè thay đổi tay giữa chừng, không chống hai tiến trình đua trong cùng một mili giây); `renameSync` ghi đè; lỗi ở bước nào cũng `unlinkSync` file tạm. [Unverified] Chưa đo `renameSync` ghi đè khi một tiến trình khác đang mở `aip-gate.json` trên Windows (hook chỉ đọc thoáng qua); lỗi `EPERM` thì báo và để file cũ nguyên vẹn. Nội dung ghi: `JSON.stringify(obj, null, 2) + '\n'`, không BOM.

Output mỗi lệnh ghi: dòng `✓`, đường dẫn file global, mục scope sau khi ghi, khối cảnh báo (confined/open: chỉ hiệu lực khi phiên `bypassPermissions`; repo clone dưới scope nhận quyền; hook không phải ranh giới chống agent bị chiếm quyền; Windows native không có sandbox), rồi `Hiệu lực tại <dir>` lấy từ `resolveLayered(dir, { globalFile })` (dùng lại `layeredLines`). Cảnh báo `mode` cấp cao nhất của file global bị bỏ qua nếu có.

### 3. Xem

`aip mode status --scope D`: in đường dẫn file global, mục khớp chính xác (hoặc `Không có scope tại D`), các scope bao phủ D (nông tới sâu), rồi `layeredLines`. `aip mode scopes`: một dòng mỗi scope hợp lệ (`<khoá>  mode=<m|->  khoá khác: …`), mục sai ở dòng `Khoá bị bỏ qua`. Cả hai chỉ đọc, qua hook không hỏi.

### 4. `aip mode guarded` ở project (D5)

Trong `runModeUnsafe`, nhánh `guarded`: nếu `info.layered?.sources.mode?.[0]` bắt đầu bằng `scope ` và mode đó khác `guarded` thì `r.gate.mode = 'guarded'` thay vì xoá khoá, và in `Giữ "mode": "guarded" tường minh vì scope <dir> đặt <mode>`. Mọi ca khác không đổi. Lưu ý: nếu file project bị git theo dõi thì khoá `mode` bị bỏ qua; dòng kết quả `Hiệu lực` báo `mode` vẫn từ scope kèm lý do.

### 5. Sửa hook (hẹp)

- `gate-file.mjs` (và bản sao byte-giống ở `plan-execution`): thêm `export` cho `scopeKeyError` và `normDir`. Không đổi logic. Contract `98-gate-file` đã kiểm hai bản giống nhau.
- `guard-bash.mjs`: `isModeChange` nhận thêm động từ `unset` làm "tên mode" (một phần tử vào tập), nên mọi `aip mode unset …` bị hỏi/từ chối; `isPermissionsSync` nhận `env` cạnh `sync`. `status`, `scopes`, `help`, `--help` và thiếu đối số vẫn qua. Giữ shortcut đã ghi trong mã (chỉ lệnh gọi trực tiếp, `s\ync`).
- Tách thay đổi này thành một commit riêng, đặt cuối nhánh, để rebase lên phiên R35/H6 dễ nếu hai nhánh chạm cùng vùng.

### 6. Help: `cli/lib/permissions-help.mjs`

`permissionsHelp({ dir = 'E:/Work/DAPS' })` trả mảng dòng (thuần, test không cần I/O). Bố cục (≈ 40 dòng):

```
aip permissions help — cấu hình quyền của aip

3 CHẾ ĐỘ
  guarded    <MODE_DEFS.guarded>
  confined   <MODE_DEFS.confined>
  open       <MODE_DEFS.open>
  confined/open chỉ có hiệu lực khi phiên chạy bypassPermissions.

3 TẦNG (tầng dưới thắng khi cùng khoá)
  global   ~/.claude/aip-gate.json   mcpDeny, allowEnvFiles… (không có mode)
     ↓
  scope    scopes["E:/Work/DAPS"]    mode, allowEnvFiles… cho cả cây thư mục
     ↓
  project  <repo>/.claude/aip-gate.json   ghi đè scope (chỉ khi git không theo dõi file)

VÍ DỤ (thay E:/Work/DAPS bằng thư mục của bạn)
  1. Cả workspace nhiều repo, full quyền:   aip mode open --scope E:/Work/DAPS
  2. Một project confined, chặn push:       aip mode confined          (chạy ở gốc repo)
  3. Cho đọc .env trong một thư mục:        aip permissions env on --scope E:/Work/DAPS/be-iam
  4. Xem gate hiệu lực:                     aip permissions status     aip mode scopes

KIỂM TRA / QUAY VỀ
  aip mode status [--scope <dir>]   chế độ + nguồn của nó
  aip mode guarded [--scope <dir>]  về hỏi như mặc định (scope: ghi guarded tường minh)
  aip mode unset --scope <dir>      gỡ hẳn scope
```

Ví dụ 4 dòng lệnh, mỗi ví dụ một dòng lệnh để test chạy từng dòng. Bản `<MODE_DEFS.*>` lấy từ hằng số, không chép tay. Ký tự `↓` là Unicode; test kiểm độ rộng ≤ 100 theo `[...line].length`.

`aip help` gọi `buildHelp()` hiện có: sửa dòng `mode`, `permissions` và thêm `help`. `PERMISSIONS_USAGE` thêm `help`/`env`.

### 7. Tài liệu

Cấu trúc mới của `docs/aip-gate_VI.md` (EN song song):

1. `# Cấu hình …` + một đoạn mở (3 câu).
2. `## Bắt đầu nhanh`: bảng 3 chế độ; sơ đồ tầng; 4 mẫu lệnh như help; khối "kiểm tra, quay về guarded". ≤ 70 dòng.
3. `## File nằm ở đâu, được đọc thế nào` (rút gọn từ hai mục đầu hiện nay).
4. `## File global và scopes` (định dạng, quy tắc scope, thứ tự tầng/bảng gộp, mô hình tin cậy), rút câu lặp; chuyển phần "allowEnvFiles theo từng file" vào bảng ngoại lệ.
5. `## Bảng khoá` giữ.
6. `## Ba chế độ` (gộp `guarded`/`confined`/`open` với mẫu JSON), rút các câu lặp "cần đủ ba điều kiện".
7. `## Chính sách quyền và aip permissions`, `## Cổng commit`, `## Bản nháp handoff…`, `## Cảnh báo &&`: giữ, rút gọn văn.
8. `## Giới hạn`: **gộp** hai danh sách giới hạn (của file global và chung) thành một, nhóm theo chủ đề; không bỏ mục nào.

Cách rút: bỏ câu nhắc lại điều bảng đã nói, ví dụ "xem Giới hạn ở cuối" lặp lại ở nhiều chỗ, và câu dẫn ("Trang này gom…"). Giữ nguyên số liệu, tên khoá, thuật ngữ, nhãn `[Unverified]`. `docs-map.md` đối chiếu từng đoạn cũ → vị trí mới để reviewer kiểm AC6.3.

## Rủi ro và đánh đổi

- **Scope rộng, quyền cao:** `open --scope E:/Work` cấp quyền cho mọi repo clone về dưới đó; lệnh cảnh báo nhưng chỉ chặn gốc ổ đĩa/home (D4). Chấp nhận (ADR-0011).
- **Agent chạy script tự viết** vẫn sửa được file global: giới hạn đã có của hook, lệnh mới không làm nặng thêm.
- **Hook không bắt được lệnh `aip` gọi qua alias/biến:** giữ shortcut của `isModeChange`. Lệnh mới thêm đường ghi nên review bảo mật tập trung vào `guard-bash` và `scope-cli.mjs`.
- **Đụng phiên R35/H6:** chỉ hai hàm nhận diện và hai chữ `export`; commit riêng.
- **Ghi atomic không chống đua nhiều tiến trình:** không khoá file; chấp nhận vì người dùng là người duy nhất chạy lệnh này.
- **Rút gọn tài liệu có thể làm mất ý an toàn:** đối chiếu bằng `docs-map.md` và reviewer, không bằng test (văn xuôi không đưa vào bộ test).

## Ảnh hưởng spec

- `hooks-gates`: thêm R cho việc `guard-bash` nhận `aip mode unset` và `aip permissions env` như lệnh ghi cấu hình.
- `cli-wizard`: thêm R cho `--scope`, `aip mode scopes`, `aip permissions env|help`, và R sửa quy tắc `aip mode guarded` ở project.

## Ngoài phạm vi / follow-up

- Ghi `fullRoots`, `fullPaths`, `mcpDeny`… bằng lệnh; `aip mode -g`; cấp global `allowEnvFiles` bằng lệnh.
- Cursor/Codex/Antigravity.

Câu hỏi đổi hành vi còn chờ người dùng quyết, nêu ở G3 (2026-12-21, review cuối và review bảo mật). Mỗi câu đổi D4, AC hoặc API đã duyệt nên chưa làm trong nhánh:

- **F1 — thư mục cha của home:** có đòi `--yes` khi scope là thư mục cha của home (`C:/Users`, `/home`) không? Hiện chỉ gốc ổ đĩa và chính home bị đòi. Làm thì đổi D4 và AC1.4.
- **F2 — `-y`:** `-y` đang hoạt động như `--yes`, nên vượt được lớp chặn gốc ổ đĩa và home (đã ghi trong help và docs). Có bỏ việc này không? Làm thì đổi cờ dùng chung của CLI.
- **F3 — scope qua alias:** scope ghi qua junction hoặc `C:\Documents and Settings` không khớp thư mục thật nên không có hiệu lực, nhưng CLI vẫn báo đã áp. Có để CLI từ chối dựa trên `realpath` không? Cách này cũng bao luôn tên 8.3. Rủi ro chỉ có ở scope siết quyền.
- **F4 — cắt chữ tài liệu:** AC6.2 chỉ đạt về số dòng. `docs/aip-gate_VI.md` giảm 0,9% ký tự, `docs/aip-gate.md` tăng 3,9%. Có làm một vòng cắt thật khoảng 20–30% chữ, đối chiếu lại `docs-map.md`, không?
- **F5 — câu popup:** có đổi câu popup của hook để nói rõ "áp cho mọi project" khi lệnh có `--scope` không? Chỉ là câu chữ, không đổi quyền.

Minor đã hoãn (ledger Task 11): file tạm sót lại khi ghi lỗi giữa chừng (file global không đổi); regex nhận nhầm `git log aip@v1 -- mode open`.
