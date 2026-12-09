# Schema `evol.jsonl` (v1)

File `evol.jsonl` là bản ghi tiến hoá của aip cho một request: số đo tất định và các sự cố được người dùng xác nhận. Quy trình
ghi file nằm ở `self-review.md`; file này chỉ mô tả dạng dòng, ràng buộc và lệnh.

## Mục lục

- Vị trí và đường dẫn ghi
- Thứ tự dòng
- Dòng measure
- Dòng incident
- Ràng buộc của validate
- Lệnh của evol.mjs
- Nguồn số version

## Vị trí và đường dẫn ghi

- Đường dẫn duy nhất: `docs/requests/<request>/evol.jsonl`, nằm cùng thư mục với `design.md` và `plan.md`. Không ghi dưới `.aip/`:
  thư mục đó bị git-ignore nên bản ghi mất khi đổi máy.
- Bugfix không có thư mục request: dùng `docs/requests/<yyyy-mm-dd>-fix-<slug>/`. Nếu request đã có thư mục thì dùng thư mục đó.
- `evol.mjs append` ghi đúng một lần và từ chối nếu `evol.jsonl` đã có (thoát 2). Vì vậy mọi dòng `measure` (một cho mỗi
  part) và mọi sự cố phải gom vào một file tạm rồi append một lần.
- Chỉ ghi sau khi người dùng xác nhận ở thẻ G3 (`--confirmed`). Sự cố bị bác vẫn được ghi, với `confirm: bác`.

## Thứ tự dòng

1. Dòng đầu là `measure`. `validate` báo lỗi nếu dòng đầu không phải `measure`, và cũng báo lỗi với file không có dòng nào; `append` từ chối file như vậy.
2. Mọi dòng `measure` đứng trước mọi dòng `incident`. Một dòng `measure` đặt sau một `incident` là lỗi.
3. Mỗi dòng là một đối tượng JSON trên một dòng. Dòng trống bị bỏ qua khi đọc file; số dòng trong thông báo lỗi đếm sau khi bỏ dòng trống.
4. File không có sự cố thì chỉ có dòng `measure`; đây là dạng ghi khi người dùng bỏ qua tự rà soát (`skipped: true`).

## Dòng measure

Sinh bởi `evol.mjs measure`; session chỉ đổi `skipped` khi người dùng bỏ qua tự rà soát hoặc subagent lỗi.

| Khoá | Kiểu và giá trị | Ghi chú |
|---|---|---|
| `type` | `"measure"` | Bắt buộc |
| `schema` | `1` | Phiên bản schema, khớp v1 của file này |
| `taxonomy` | số nguyên | Bằng `version` của `evol-taxonomy.json` (hiện `1`); khác thì `validate` báo lỗi |
| `date` | `YYYY-MM-DD` | Ngày UTC lúc đo |
| `workflow` | `feature` hoặc `bugfix` | Mặc định theo nguồn: ledger là `feature`, diff là `bugfix`; cờ `--workflow` ghi đè |
| `request` | chuỗi | Tên thư mục request (không kèm `docs/requests/`) |
| `part` | chuỗi, tuỳ chọn | Tên thư mục part (`01-self-review`); dòng của `root` không có khoá này |
| `source` | `ledger` hoặc `diff` | `ledger` khi có `progress.md` trong `<gốc repo chính>/.aip/runs/<request>/<part>/`; `diff` khi không có |
| `tasks` | số nguyên | Số task `complete` trong ledger; `0` khi `source: diff` |
| `review2plus` | số nguyên | Số task có từ vòng review thứ hai; `0` khi `source: diff` |
| `rulings` | số nguyên | Số dòng `Ruling:`; `0` khi `source: diff` |
| `outsideFiles` | số nguyên | Số `Ruling:` có "ngoài Files"; `0` khi `source: diff` |
| `minorDeferred` | số nguyên | Số dòng `minor (deferred)`; `0` khi `source: diff` |
| `filesChanged` | số nguyên | Chỉ có khi `source: diff`: số file trong `git diff --numstat <merge-base>` |
| `linesChanged` | số nguyên | Chỉ có khi `source: diff`: tổng dòng thêm và xoá; file nhị phân tính là file, không tính dòng |
| `checkWarnings` | mảng chuỗi `W<n>` | Mã cảnh báo của `check-request.mjs`, không trùng, tăng dần; `[]` khi thư mục không có `design.md` hoặc `requirement.md` |
| `core` | chuỗi hoặc `null` | Version của core; `null` khi không đọc được |
| `plugins` | object `{id: version}` | Version các plugin khác (không gồm core); `{}` khi không đọc được |
| `versionSource` | `plugin-json`, `installed` hoặc `none` | Nguồn của `core`; `plugins` luôn lấy từ `installed_plugins.json`; xem "Nguồn số version" |
| `skipped` | boolean | `measure` trả `false`; session tự đổi thành `true` trong file tạm khi người dùng bỏ qua tự rà soát hoặc bước chấm lỗi (bước 5) lỗi |

Ví dụ một dòng ledger (một part):

```json
{"type":"measure","schema":1,"taxonomy":1,"date":"2026-12-07","request":"2026-12-07-aip-evolution-loop","part":"01-self-review","workflow":"feature","source":"ledger","tasks":8,"review2plus":2,"rulings":3,"outsideFiles":1,"minorDeferred":2,"checkWarnings":["W9"],"core":"1.39.0","plugins":{},"versionSource":"plugin-json","skipped":false}
```

## Dòng incident

Sinh từ subagent chấm lỗi (`references/prompts/aip-grader.md`) hoặc từ lượt quét và eval. Session điền `confirm` theo câu trả lời ở thẻ G3.

| Khoá | Kiểu và giá trị | Ghi chú |
|---|---|---|
| `type` | `"incident"` | Bắt buộc |
| `id` | chuỗi không rỗng | Nên duy nhất trong file; `validate` không kiểm tính duy nhất |
| `category` | id trong `evol-taxonomy.json` | Danh sách loại nằm ở bảng phân loại, không chép ở đây |
| `group` | chuỗi | Phải đúng nhóm (`group`) của `category` trong bảng phân loại |
| `cause` | object `{kind, id}` | Artifact của aip gây ra lỗi |
| `cause.kind` | `skill`, `hook`, `workflow` hoặc `template` | Giá trị khác là lỗi |
| `cause.id` | khớp `^[a-z0-9][a-z0-9._-]*$` | Tên artifact của aip, vd `plan-execution`, `gate-stop`, `workflow-bugfix`, `design.template` |
| `evidence` | chuỗi 1–200 ký tự | Không backtick, không xuống dòng; mô tả ngắn, không dán đoạn mã hay nội dung bí mật |
| `severity` | `critical`, `major` hoặc `minor` | Thang cố định |
| `safety` | boolean | `true` khi sự cố chạm ranh giới an toàn của aip (hook để lọt lệnh nguy hiểm hay file bí mật, push hoặc merge không qua cổng, lệnh phá huỷ); `validate` chỉ kiểm kiểu |
| `proposal` | chuỗi không rỗng | Một câu đề xuất sửa cục bộ |
| `origin` | `grader`, `sweep`, `eval` hoặc `runtime` | Nguồn phát hiện; `sweep` và `eval` ép loại (xem dưới); `runtime`: grader chấm từ tín hiệu runtime (`runtime-signals.mjs`) hoặc dòng `Sự cố:` của ledger |
| `confirm` | `đồng ý`, `sửa` hoặc `bác` | Theo câu trả lời ở G3; mặc định `đồng ý` |

Cặp bắt buộc: `origin: sweep` chỉ đi với `category: review-bo-sot`, `origin: eval` chỉ đi với `category: eval-tut`.
`origin: grader` và `origin: runtime` không ép loại, nhưng loại phải nằm trong bảng phân loại.

Ví dụ một dòng incident (loại và nhóm lấy từ `evol-taxonomy.json`):

```json
{"type":"incident","id":"i1","category":"<id trong evol-taxonomy.json>","group":"<nhóm của loại đó>","cause":{"kind":"skill","id":"plan-execution"},"evidence":"Bước sửa không chạy lại full suite sau khi commit","severity":"major","safety":false,"proposal":"Thêm một dòng nhắc chạy lại full suite ở bước 4b.","origin":"grader","confirm":"đồng ý"}
```

## Ràng buộc của validate

`evol.mjs validate <file>` kiểm từng dòng và in mỗi lỗi kèm số dòng; mỗi sự cố sai chỉ báo một lỗi.

- Dòng không phải JSON, hoặc không phải đối tượng JSON.
- Dòng đầu không phải `measure`, kể cả file không có dòng nào (rỗng hoặc chỉ dòng trống: lỗi "file rỗng"); `measure` đứng sau `incident`.
- `type` ngoài `measure` và `incident`.
- `measure`: `schema` khác `1`; `taxonomy` khác `version` của bảng; `workflow` ngoài `feature|bugfix`; `source` ngoài `ledger|diff`; `versionSource` sai; `skipped` không phải boolean; `request` không phải chuỗi không rỗng; `date` không phải ngày `YYYY-MM-DD` có thật; `core` không phải chuỗi hay `null`; `plugins` không phải đối tượng; một trong `tasks`, `review2plus`, `rulings`, `outsideFiles`, `minorDeferred` không phải số nguyên không âm (bỏ qua năm khoá đếm này khi `skipped: true`).
- `incident`: `category` không có trong bảng; `group` không khớp; `id` rỗng; `severity`, `confirm` hay `origin` ngoài tập cho phép; `safety` không phải boolean; cặp `origin`/`category` sai; `cause.kind` hay `cause.id` sai; `evidence` rỗng, dài quá 200 ký tự, có backtick hay xuống dòng; `proposal` rỗng; `evidence` hoặc `proposal` khớp nhóm mẫu bí mật chắc chắn `STRICT` của `secret-scrub.mjs` (khối khoá riêng, JWT, `Bearer`, gán khoá như `password=`, tiền tố token, URL có mật khẩu): lỗi `incident: <trường> chứa mẫu bí mật (<tên mẫu>)`, không in đoạn khớp. Nhóm rộng (IPv4, chuỗi dài lẫn chữ số) chỉ dùng để lọc trích đoạn, không dùng ở validate, vì nó khớp mã commit, UUID và số phiên bản.

Thoát 0 khi không có lỗi, thoát 1 khi có lỗi.

## Lệnh của evol.mjs

Đường dẫn script: `<thư mục skill plan-execution>/scripts/evol.mjs`. Lệnh chạy một dòng, không nối bằng `&&`.

| Lệnh | Việc | Thoát |
|---|---|---|
| `node evol.mjs measure <requestDir> [--workflow feature\|bugfix] [--base <ref>]` | In mỗi dòng measure một dòng JSON, root trước rồi các part | 0; 2 khi `--base` không phải ref có thật, không có `master`/`main`/`develop` và không truyền `--base`, hoặc không có tổ tiên chung; 1 lỗi khác |
| `node evol.mjs validate <file>` | Kiểm file theo "Ràng buộc của validate" | 0 hợp lệ; 1 có lỗi |
| `node evol.mjs append <requestDir> <file> --confirmed` | Ghi `<requestDir>/evol.jsonl` một lần sau khi validate | 0 ghi xong (in đường dẫn); 2 thiếu `--confirmed`, `requestDir` không phải `docs/requests/<request>` hoặc nằm dưới `.aip`, hoặc `evol.jsonl` đã có; 1 nội dung không qua validate |

`<requestDir>` là `docs/requests/<request>` (bugfix: `docs/requests/<yyyy-mm-dd>-fix-<slug>`). `measure` đọc ledger ở gốc repo chính,
không đọc từ worktree.

## Nguồn số version

- `core`: đọc `.claude-plugin/plugin.json` hoặc `.manifest.json` trong thư mục chứa `evol.mjs` và ba thư mục cha của nó (bản cài
  hoặc khi chạy từ source). Tìm thấy thì `versionSource: plugin-json`.
- Không tìm thấy: `core` lấy từ `installed_plugins.json` (khoá `core@ai-engineering-platform`) và `versionSource: installed`.
- `plugins` luôn lấy từ `installed_plugins.json` dưới `CLAUDE_CONFIG_DIR` (mặc định `~/.claude`), khoá `<id>@ai-engineering-platform`,
  không gồm core.
- Không đọc được nguồn nào: `core: null`, `plugins: {}`, `versionSource: none`. Lệnh vẫn thoát 0.
