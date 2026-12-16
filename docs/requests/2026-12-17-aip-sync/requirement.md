# Requirement: `aip sync` làm mới khối baseline của mọi project đã init

- Ngày: 2026-12-17
- Trạng thái: in-progress — nhánh claude/aip-sync-7039c8

## Yêu cầu gốc

Hệ thống PHẢI có lệnh `aip sync` làm mới khối baseline trong `AGENTS.md` của mọi project đã chạy `aip init`, để người dùng không phải vào từng project chạy lại `aip init` mỗi khi `core/agents/AGENTS.template.md` đổi.

## Bối cảnh

Khối baseline nằm giữa hai marker `AI-ENGINEERING:BEGIN/END AGENTS_BASELINE` và chỉ được làm mới khi chạy `aip init` ở đúng project đó (spec `cli-wizard/R8`). Kiểm ngày 2026-12-16 dưới `E:\Mine`: 12 file `AGENTS.md` có khối baseline, chỉ repo aip mới, 11 file còn lại cũ. Chưa có nơi nào lưu danh sách project đã init, nên `aip sync` cần một sổ ở home và một cách nạp các project đã init từ trước.

Đã loại: đưa baseline vào `~/.claude/CLAUDE.md` dùng chung (Codex, CI và người clone repo không có baseline); hook SessionStart tự ghi `AGENTS.md` (hook của repo không ghi vào cây làm việc).

## Quyết định đã chốt

Của người dùng: đồng ý hướng ở chat; duyệt ở G1 (2026-12-17) tên cờ, việc bỏ qua thư mục không phải git và việc không tạo `CLAUDE.md`, đều theo khuyến nghị. Hướng: sổ riêng ở home; sync dùng lại logic `init`; không bao giờ commit hay push; có chế độ chỉ xem; có cờ quét thư mục cha.

## Ràng buộc

- ESM thuần, không thêm dependency; không viết lại logic merge khối: `aip sync` gọi `init()` của `cli/lib/init.mjs`.
- Sổ là file riêng `<home>/.ai-engineering/projects.json`, không trộn vào `manifest.json`. `$AIP_REGISTRY_FILE` đổi đường dẫn sổ (dùng cho test). Khi `$AIE_INSTALL_ROOT` đặt (cô lập test) mà không có `$AIP_REGISTRY_FILE` thì không đọc, không ghi sổ ở home thật.
- Cờ: `--dry-run` (chỉ xem, không ghi file nào), `--scan <thư mục>` (quét thư mục cha, nạp vào sổ rồi sync).
- `aip sync` không tạo `CLAUDE.md` khi project chưa có; `CLAUDE.md` có sẵn được xử lý như `init` (thêm `@AGENTS.md`, gỡ khối baseline lặp).
- Thư mục không phải repo git bị bỏ qua: không có cách xem diff hay hoàn tác.

## Tiêu chí chấp nhận

**Sổ**

- [x] **AC1.1** — Given project P chưa có trong sổ When `aip init` ở P thành công Then `projects.json` có đúng một mục là đường dẫn của P và `manifest.json` không bị tạo hay đổi.
- [x] **AC1.2** — Given P đã có trong sổ When `aip init` lại ở P (trên win32: viết khác hoa/thường) Then sổ vẫn có đúng một mục cho P.
- [x] **AC1.3** — Given sổ không ghi được (đường dẫn sổ là một thư mục) When `aip init` ở P Then exit 0, `AGENTS.md` của P vẫn được ghi và đầu ra có một cảnh báo nêu sổ.
- [x] **AC1.4** — Given `AGENTS.md` của P có marker hỏng When `aip init` ở P Then init lỗi như cũ (exit 1) và P không được thêm vào sổ.
- [x] **AC1.5** — Given `$AIE_INSTALL_ROOT` đặt, không có `$AIP_REGISTRY_FILE` When `aip init` Then không tạo file sổ nào ở home và không ghi gì ngoài file của init.

**Làm mới**

- [x] **AC2.1** — Given project trong sổ có khối baseline cũ, `AGENTS.md` và `CLAUDE.md` đã commit When `aip sync` Then vùng giữa marker bằng khối của template, mọi byte ngoài marker giữ nguyên, dòng bảng của project là `đã làm mới`.
- [x] **AC2.2** — Given project có khối đã bằng template (kể cả CRLF) When `aip sync` Then không ghi file nào (mtime `AGENTS.md` không đổi), dòng bảng là `đã mới`.
- [x] **AC2.3** — Given project có khối cũ và chưa có `CLAUDE.md` When `aip sync` Then `AGENTS.md` được làm mới và `CLAUDE.md` vẫn không tồn tại.
- [x] **AC2.4** — Given project có khối cũ và `CLAUDE.md` đã commit nhưng thiếu `@AGENTS.md` When `aip sync` Then `CLAUDE.md` có `@AGENTS.md` ở dòng đầu (cùng kết quả `init`).

**Bỏ qua, báo lý do**

- [x] **AC3.1** — Given `AGENTS.md` hoặc `CLAUDE.md` của project có thay đổi chưa commit (sửa hoặc chưa theo dõi) When `aip sync` Then không ghi file nào của project, dòng bảng `bỏ qua` nêu tên file chưa commit.
- [x] **AC3.2** — Given thư mục project trong sổ không còn When `aip sync` Then dòng bảng `bỏ qua: thư mục không còn`, sổ không bị sửa.
- [x] **AC3.3** — Given `AGENTS.md` có marker hỏng (thiếu END, hoặc END trước BEGIN) When `aip sync` Then dòng bảng `bỏ qua: marker hỏng`, file giữ nguyên byte.
- [x] **AC3.4** — Given `AGENTS.md` là symlink/junction When `aip sync` Then dòng bảng `bỏ qua: symlink/junction`, file đích không đổi.
- [x] **AC3.5** — Given thư mục project không nằm trong repo git When `aip sync` Then dòng bảng `bỏ qua: không phải repo git`, file giữ nguyên.
- [x] **AC3.6** — Given `AGENTS.md` không còn marker nào hoặc không tồn tại When `aip sync` Then dòng bảng `bỏ qua` nêu lý do tương ứng, không nối khối mới.
- [x] **AC3.7** — Given sổ có ba project, project giữa có `CLAUDE.md` không phải UTF-8 (nên init ném) When `aip sync` Then hai project còn lại vẫn được xử lý, dòng bảng của project giữa là `lỗi: …` và exit 1.

**An toàn và báo cáo**

- [x] **AC4.1** — Given project là repo git When `aip sync` làm mới nó Then HEAD, nhánh và index không đổi (`AGENTS.md` ở trạng thái sửa chưa stage) và không có commit hay push nào.
- [x] **AC4.2** — Given sync làm mới ít nhất một project When lệnh kết thúc Then stdout có bảng mỗi project một dòng (đường dẫn, trạng thái, lý do) và dòng `Cần commit:` liệt kê đúng các project đã làm mới; không project nào làm mới thì không có dòng đó.

**Chỉ xem**

- [x] **AC5.1** — Given sổ có project cũ và project bị bỏ qua When `aip sync --dry-run` Then không ghi file nào (kể cả sổ), bảng có cùng phân loại như chạy thật nhưng `sẽ làm mới` thay cho `đã làm mới`, exit 0.

**Nạp project có sẵn**

- [x] **AC6.1** — Given cây thư mục có `AGENTS.md` mang marker ở nhiều cấp, một bản trong `node_modules`, `build` và `.claude/worktrees` When `aip sync --scan <gốc cây>` Then chỉ các project ngoài ba thư mục đó vào sổ (không trùng), rồi được sync như AC2.x.
- [x] **AC6.2** — Given như AC6.1 When `aip sync --scan <gốc cây> --dry-run` Then sổ không đổi và bảng liệt kê các project tìm thấy.
- [x] **AC6.3** — Given thư mục quét không tồn tại When `aip sync --scan <đường dẫn>` Then stderr nêu đường dẫn, exit 2, không ghi gì.

**Dòng lệnh**

- [x] **AC7.1** — Given sổ rỗng hoặc chưa có, không `--scan` When `aip sync` Then in dòng hướng dẫn `aip sync --scan <thư mục>`, exit 0; sổ là JSON hỏng thì stderr nêu file, exit 1 và không ghi đè sổ.
- [x] **AC7.2** — Given `-g`, hoặc `--scan` thiếu giá trị, hoặc đối số thừa When `aip sync` Then stderr nêu lỗi và exit 2.
- [x] **AC7.3** — Given `aip --help` Then có lệnh `sync` cùng `--scan`, `--dry-run`; `README.md`, `README_VI.md`, `CLAUDE.md` (mục lệnh) và `CHANGELOG.md` nêu `aip sync`; spec `cli-wizard` có R12 cho `aip sync`.
