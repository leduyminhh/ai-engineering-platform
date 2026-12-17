# Requirement: Chuẩn hoá cấu hình permission của aip

## Yêu cầu gốc
Hệ thống PHẢI sửa cấu hình quyền của aip để bám cơ chế native của [CC] mà không mất lớp bảo vệ hiện có: `core/permissions/policy.json` diễn đạt được nhóm `allow` (chỉ lệnh đọc cụ thể), các khoá `additionalDirectories`, `blockWritesOutsideWorkingDirectories`, `blockReadsOutsideWorkingDirectories`, và cú pháp `WebFetch(domain:…)`; `aip init --full` sinh `.claude/settings.json` theo policy mới, không có `defaultMode`; có lệnh `aip permissions sync` và `aip permissions status` cập nhật tập rule do aip sinh mà giữ nguyên mọi rule và khoá người dùng tự viết; `aip mode` nhận ra bản `settings.json` do aip sinh ở hình dạng policy mới bằng so theo tập hợp; H6 và mọi hành vi hook hiện có giữ nguyên.

## Bối cảnh
- Cấu hình quyền của aip đang chạy ở bốn tầng rời nhau: rule trong `.claude/settings.json` (`deny`/`ask`, 4 nhóm bắt buộc action), policy nguồn `core/permissions/policy.json` (`version: 1`, `groups` có `secrets`/`git_push`/`network`/`production_deploy`), hook `.claude/aip-gate.json` (20 khoá) và chế độ `guarded`/`confined`/`open` ([brief.md](brief.md)).
- Tra cứu docs [CC] ngày 2026-12-16 cho thấy aip bỏ sót các cơ chế native: `permissions.allow` rỗng nên mọi lệnh vẫn hỏi; `blockWritesOutsideWorkingDirectories` (v2.1.314+) và `blockReadsOutsideWorkingDirectories` (v2.1.257+) làm việc H6 làm bằng regex và có hiệu lực cả trong bypass; `additionalDirectories` chưa có; `WebFetch(domain:…)` là cú pháp hợp lệ nhưng `RULE_PATTERNS` của aip từ chối ([brief.md](brief.md)).
- `cli/lib/init.mjs:121` là điểm duy nhất sinh `.claude/settings.json`, và chỉ khi file chưa tồn tại; `cli/lib/mode.mjs:28-29,65,82` so byte với bản aip sinh để nhận ra file của aip, nên đổi hình dạng policy sẽ làm mọi project cũ rơi vào `custom-with-aip-rules` và `aip mode` không còn nhận ra bản aip sinh ([Verified: đọc mã]).
- `cli/lib/permissions.mjs:8` ghim action cho từng nhóm (`REQUIRED_GROUPS`), `cli/lib/permissions.mjs:11-16` là các mẫu rule được nhận; `test/contract/92-permissions.contract.mjs:35-36,70-73` ghim `allow` là action lạ và test `94-permission-modes.contract.mjs` ghim tiền tố Bash trong `policy.json` khớp `ASK_COMMANDS` của `guard-bash` ([Verified: đọc mã]).
- Hook `guard-bash` coi `.claude/settings*.json` và `aip-gate.json` là file cấu hình quyền (hỏi ở `guarded`, chặn ở `confined`/`open`), nên agent không tự chạy `aip permissions sync` được mà cần người dùng chạy hoặc cấu hình vẫn bị hỏi/chặn đúng như `aip mode` ([Verified: đọc mã `core/hooks/scripts/guard-bash.mjs:1008,1129,1139,1142`]).
- Người dùng đã chốt hướng A trong [brief.md](brief.md): bám API native, hook giữ nguyên; không bật `sandbox` mặc định; không thêm `defaultMode`; không thêm `denyInsteadOfPrompting` hay `disableBypassPermissionsMode`.

## Ràng buộc
- Zero dependency, chỉ Node built-in; CLI và validator hiện có chạy trực tiếp từ source, không build step.
- Mọi đường dẫn ghi `settings.json` phải đi qua `assertNotLinked` hiện có của `cli/lib/mode.mjs:125-130` (không ghi xuyên symlink/junction) và giữ quy ước UTF-8 không BOM, LF, `JSON.stringify(..., null, 2) + '\n'`.
- `core/permissions/policy.json` phải là dữ liệu thuần (không logic); `buildClaudePermissions` phải xây khối `permissions` gồm `deny`, `ask`, `allow` và các khoá native theo schema của [CC]; thứ tự trong JSON giữ mảng riêng `deny`, `ask`, `allow` (docs [CC] chỉ nói thứ tự ưu tiên khi áp rule `deny → ask → allow`).
- Không đổi hành vi của `guard-bash`, `guard-files`, `guard-mcp`, `gate-stop`, `session-start` ngoài phần buộc phải đổi do hình dạng policy; `ASK_COMMANDS` của `guard-bash` vẫn phải khớp tiền tố Bash trong `policy.json` (`test/contract/94-permission-modes.contract.mjs:284-290`).
- Không đổi H6 (nhốt trong root, heuristic) và không xoá bất kỳ R1–R25 nào của `docs/specs/hooks-gates/spec.md`; chỉ thêm R mới hoặc sửa chữ của R7/R8/R23/R24 khi hình dạng policy đổi.
- `aip permissions` và `aip mode` chỉ làm việc ở phạm vi project, không nhận `-g`; giá trị lạ hoặc đối số thừa trả exit 2 như `aip mode`.
- Ngôn ngữ cho người đọc là tiếng Việt có dấu; identifier, tên khoá JSON và tên lệnh bằng tiếng Anh.
- Không xoá test bảo mật hiện có; được cập nhật pin theo hình dạng policy mới trong ngân sách nêu ở brief: `test/contract/92-permissions.contract.mjs`, `94-permission-modes.contract.mjs`, `99-path-permissions.contract.mjs` và các pin test nêu trong Goal.

## Phạm vi
- Trong phạm vi: `core/permissions/policy.json`, `cli/lib/permissions.mjs`, module dùng chung cho nhận diện rule của aip, `cli/lib/mode.mjs`, `cli/lib/init.mjs`, `cli/lib/args.mjs`, `cli/index.mjs`, lệnh mới `aip permissions sync|status`, `core/hooks/scripts/guard-bash.mjs` (nhận diện `aip permissions sync` như thay đổi cấu hình quyền, AC7.3), `package.json` (thêm `test/permissions.test.mjs` vào script `npm test`), tài liệu `docs/aip-gate.md`, `docs/aip-gate_VI.md`, `README.md`, `README_VI.md`, spec `docs/specs/hooks-gates/spec.md`, `docs/specs/cli-wizard/spec.md` (cập nhật ở bước gộp).
- Ngoài phạm vi: bật `sandbox` mặc định (chỉ đưa khoá vào policy như tuỳ chọn có tài liệu); `aip autonomy`; adapter Cursor/Codex/Antigravity; port `confined`/`open` sang `defaultMode`; gỡ H6; `denyInsteadOfPrompting`; `disableBypassPermissionsMode`; trial native trên Windows (request riêng).
- Anti-goal: mất lớp bảo vệ hiện có (rule `deny`/`ask` vẫn chạy độc lập với hook); ghi đè phần người dùng tự viết trong `settings.json`; thêm `Bash(*)` hay `"Bash"` trần vào `allow`; đưa `defaultMode` vào policy.

## Mục tiêu & tiêu chí thành công
- `aip permissions sync` chạy trên project đã cài, in diff, cập nhật đúng tập rule do aip sinh, giữ nguyên mọi rule và khoá người dùng tự thêm.
- `policy.json` diễn đạt được `WebFetch(domain:<host>)` và nhóm `allow`; `npm test` xanh.
- `aip init --full` sinh `settings.json` có nhóm `allow` và hai khoá chặn ngoài thư mục làm việc; không có `defaultMode`.
- `aip mode status` nhận đúng chế độ hiện tại trên project đã cài từ trước khi đổi hình dạng policy.

## Actors
- Người dùng chạy `aip` trên máy (chạy `aip permissions sync|status`, `aip init --full`, `aip mode`).
- Agent trong phiên [CC] (đọc `settings.json` do aip sinh, bị rule `deny`/`ask` và hook ràng buộc; không tự chạy lệnh ghi cấu hình vì hook hỏi/chặn).

## Điểm chạm data / contract
- `core/permissions/policy.json` — schema đổi (xem design mục 1): nguồn duy nhất của rule và khoá native.
- `.claude/settings.json` (project) — file aip đọc/ghi; aip chỉ sở hữu các phần tử rule trong `permissions.allow`/`deny`/`ask`, khoá vô hướng là của người dùng.
- `cli/lib/permissions.mjs` — API công khai hiện có: `POLICY_PATH`, `loadPolicy`, `checkPolicy`, `isValidRule`, `buildClaudePermissions`; request này mở rộng hành vi theo schema mới.
- `docs/specs/hooks-gates/spec.md` R7/R8/R23/R24 và `docs/specs/cli-wizard/spec.md` R4 (link ở mục Ảnh hưởng spec của design).

## Tiêu chí chấp nhận

### R1 — Lệnh `aip permissions sync`

- [ ] **AC1.1** — Given project có `.claude/settings.json` (không được git theo dõi) chứa 3 rule của aip ở hình dạng policy v1 (`Read(.env)`, `Bash(git push *)`, `WebFetch`) và 2 rule người dùng tự thêm (`Read(secret.txt)`, `Bash(rm -rf tmp *)`), cùng `permissions.deny`/`ask` theo file When người dùng chạy `aip permissions sync` Then exit 0, stdout in phần thêm/xoá/chưa đổi cho từng mảng (`allow`, `deny`, `ask`) TRƯỚC khi ghi, file sau ghi có mọi rule của policy mới ở 3 mảng, 3 rule aip cũ bị gỡ nếu không còn trong policy mới, 2 rule người dùng còn nguyên, không mất trường nào khác của JSON, chạy lại lần hai không đổi file và in "không có thay đổi". Quy tắc sở hữu: chỉ rule thuộc **policy hiện tại** mới bị sync gỡ; rule không còn trong policy hiện tại (kể cả trùng cú pháp với rule aip cũ) được coi là rule người dùng và giữ lại. Thứ tự chặt: `deny` > `ask` > `allow`. Rule của policy hiện tại nằm ở mảng **chặt hơn** mảng policy khai (vd `Bash(git push *)` hay `Bash(cat *)` do người dùng đưa vào `deny`) là rule người dùng siết chặt: giữ nguyên, không gỡ và không thêm vào mảng policy; chỉ gỡ khi mảng hiện tại lỏng hơn mảng policy khai (vd `Bash(git push *)` nằm trong `allow`).
- [ ] **AC1.2** — Given `settings.json` có `permissions.deny`/`ask` là bản aip sinh hình dạng cũ (cùng bộ rule nhưng khác thứ tự phần tử hoặc có rule thừa của aip cũ) When chạy `aip permissions sync` Then tập rule của mảng được so theo tập hợp (không so byte), file kết quả chứa đúng bộ rule theo policy hiện tại, giữ thứ tự phần tử của aip theo thứ tự nhóm trong policy và các rule người dùng theo thứ tự cũ; stdout nêu số rule thêm/xoá/chưa đổi theo từng mảng.
- [ ] **AC1.3** — Given một policy khai các khoá native (policy mặc định không khai, test dùng policy mẫu) và `settings.json` có các khoá policy khai `additionalDirectories` = `["/x"]`, `sandbox` = `{"enabled": true}` khác giá trị policy When chạy `aip permissions sync` Then các khoá đó giữ nguyên trong file, stdout có cảnh báo nêu tên khoá kèm giá trị của file và giá trị policy, exit 0; Given cùng file với khoá khớp giá trị policy Then không có cảnh báo lệch cho khoá đó. Khoá **không có trong policy** (ví dụ `permissions.defaultMode`) cũng giữ nguyên nhưng **không** cảnh báo, vì không có giá trị policy để so.
- [ ] **AC1.4** — Given `settings.json` không tồn tại When chạy `aip permissions sync` Then tạo file mới giống hệt nội dung `aip init --full` sinh (cùng thứ tự khoá, 2 khoảng thích, xuống dòng cuối), exit 0; Given `.claude` hoặc `settings.json` là symlink/junction When chạy lệnh Then stderr nêu symlink/junction, exit 1, không ghi file nào.
- [ ] **AC1.5** — Given `aip-gate.json` có `"mode": "confined"` (hoặc `"open"`) và `.claude/settings.json` là bản rỗng do `aip mode` sinh When chạy `aip permissions sync` Then lệnh bỏ qua việc chèn rule, file giữ nguyên, stdout nói đang ở trạng thái rỗng dành cho `confined`/`open` và gợi ý dùng `aip mode guarded` để sinh lại; Given `settings.json` chưa tồn tại và mode đang `confined`/`open` Then tạo bản rỗng (`EMPTY_PERMISSIONS`), không tạo bản policy đầy đủ; Given `settings.json` có nội dung tuỳ chỉnh khác bản rỗng Then vẫn sync bình thường.
- [ ] **AC1.6** — Given `settings.json` không phải JSON hợp lệ hoặc không phải đối tượng When chạy `aip permissions sync` Then stderr nêu đường dẫn file, exit 1, file không đổi; Given `aip-gate.json` hỏng Then hành xử như `aip mode` (stderr nêu file, exit 1, không ghi gì).
- [ ] **AC1.7** — Given chạy `aip permissions sync --dry-run` trên file sẽ đổi When lệnh chạy Then in cùng diff như AC1.1 nhưng không ghi file, exit 0; Given `-g`/`--global` hoặc subcommand lạ hoặc đối số thừa Then exit 2 kèm cách dùng như `aip mode`.
- [ ] **AC1.8** — Given policy v2 và `settings.json` đã sync ở `guarded` When áp `applyMode`/`runMode` của `aip mode` đổi sang `confined`, rồi `open`, rồi `guarded` Then `settings` không rơi sang `custom-with-aip-rules`, `settings.json` rỗng ở `confined`/`open` và sinh lại policy v2 ở `guarded`; test AC1.1–AC1.7 đạt và `node test/mode.test.mjs` hiện có đạt sau khi cập nhật pin `gen()`/`EMPTY`.

### R2 — Policy nguồn đầy đủ

- [ ] **AC2.1** — Given `core/permissions/policy.json` sau sửa When đọc JSON Then có `groups.allow` (`action: "allow"`) chỉ gồm các rule cụ thể `Bash(ls *)`, `Bash(cat *)`, `Bash(pwd *)`, `Bash(head *)`, `Bash(tail *)`, `Bash(grep *)`, `Bash(wc *)`, `Bash(git status *)` (8 rule: `calc: 1 + 1 + 4 + 2 = 8`; đếm: ls 1, git status 1, cat/pwd/head/tail 4, grep/wc 2; không có `echo`, `find`, `git diff` vì khớp tiền tố nên còn khớp cả dạng ghi như `echo > file`, `find -delete`, `git diff --output`); không có `"Bash"` trần hay `Bash(*)`; mỗi nhóm còn lại giữ action như cũ; `checkPolicy(loadPolicy())` trả mảng rỗng.
- [ ] **AC2.2** — Given `policy.json` When đọc Then KHÔNG khai mặc định các khoá native `additionalDirectories`, `blockWritesOutsideWorkingDirectories`, `blockReadsOutsideWorkingDirectories`, `sandbox` (người dùng chốt 2026-12-17: chưa kiểm với Claude Code thật nên không phát tán ra project); không có `defaultMode`, `denyInsteadOfPrompting`, `disableBypassPermissionsMode`; `checkPolicy`, `buildClaudePermissions`, `syncSettings` vẫn nhận bốn khoá này khi một policy khác khai chúng (kiểu: `additionalDirectories` mảng chuỗi tuyệt đối, hai khoá `block…` boolean, `sandbox` object có `enabled` boolean), nên test dùng policy mẫu có khai.
- [ ] **AC2.3** — Given `checkPolicy` nhận policy v2 hợp lệ và các policy sai (nhóm lạ, phần tử rule chứa ký tự điều khiển `\x00`..`\x1f`, `groups.allow` rỗng, `allow` chứa `"Bash"` trần hoặc `Bash(*)`, `additionalDirectories` không phải mảng chuỗi tuyệt đối, `blockWritesOutsideWorkingDirectories` không phải boolean, `sandbox.enabled` không phải boolean, `version` khác 2) When gọi `checkPolicy` Then policy hợp lệ trả `[]` và mỗi policy sai trả ít nhất một lỗi nêu nhóm/khoá tương ứng.
- [ ] **AC2.4** — Given `buildClaudePermissions(loadPolicy(), { allowEnvFiles })` với `allowEnvFiles` là `true` và `false` When gọi Then kết quả `permissions` có đủ `allow` (đúng 8 rule của nhóm `allow` trong policy, schema cố định 5 nhóm không nhận nhóm `allow` thứ hai), `deny` (nhóm `secrets`, trừ khi bị `omitWhen`), `ask` (3 nhóm còn lại), `additionalDirectories` (mảng, nếu policy khai), `blockWritesOutsideWorkingDirectories`, `blockReadsOutsideWorkingDirectories`, `sandbox` (nếu policy khai); không có `defaultMode`; không trùng rule giữa các mảng; `allow` không rỗng.

### R3 — `RULE_PATTERNS` nhận `WebFetch(domain:…)`

- [ ] **AC3.1** — Given `isValidRule` When gọi với `WebFetch(domain:example.com)`, `WebFetch(domain:*.example.com)` và `WebFetch` Then trả `true`; với `WebFetch(domain:)`, `WebFetch(domain:x\n)`, `WebFetch()`, `Read()`, `Bash(git push*)`, `Read(./.env)\nBash(ls *)`, `Bash( *)` Then trả `false`; không chấp nhận ký tự điều khiển `\x00`–`\x1f`/`\x7f` ở mọi vị trí.
- [ ] **AC3.2** — Given `test/contract/92-permissions.contract.mjs` sau sửa When chạy `node test/validate.mjs --only 92-permissions` Then đạt, gồm `['WebFetch(domain:x)', true]` (thay pin `false` ở dòng 25) và các ca policy v2 mới (nhóm `allow` hợp lệ, `version: 1` bị từ chối, `additionalDirectories` sai kiểu, ...).

### R4 — `aip init --full` sinh settings theo policy mới

- [ ] **AC4.1** — Given thư mục project trống When chạy `aip init --full` Then `.claude/settings.json` có `permissions.allow` (8 rule chỉ đọc cụ thể), `permissions.deny` (nhóm `secrets`), `permissions.ask` (3 nhóm); không có `permissions.defaultMode` và không có bốn khoá native (policy mặc định không khai); file giống hệt kết quả `buildClaudePermissions(loadPolicy(), { allowEnvFiles: ... })`; các test AC1.2/AC1.4/AC4.4 trong `test/init.test.mjs` cập nhật theo schema mới và đạt.
- [ ] **AC4.2** — Given `.claude/settings.json` đã tồn tại (bất kỳ nội dung) When chạy `aip init --full` Then file không đổi, `init` báo bỏ qua kèm cảnh báo nêu `core/permissions/policy.json` và `aip permissions sync` như hiện tại; Given `aip-gate.json` có `allowEnvFiles: true` không theo dõi và `settings.json` chưa có Then `permissions.deny` rỗng và phần còn lại theo policy mới.

### R5 — `aip mode` nhận diện theo tập hợp

- [ ] **AC5.1** — Given `settings.json` chứa đúng bộ rule của policy v2 ở 3 mảng (bất kể thứ tự phần tử và khoảng trắng) và không có rule người dùng When gọi `statusOf(gate, text)` Then `settings` là `'aip-ask'` (hoặc nhãn tương đương được test mới khẳng định) và `leftoverRules` rỗng; Given text chứa bộ rule aip v2 cộng thêm một rule người dùng Then `settings` là `'custom-with-aip-rules'` và `leftoverRules` liệt kê đúng các rule aip còn đó; Given text có cùng bộ rule ở `allow`/`deny`/`ask` nhưng sai một phần tử When gọi Then không coi là bản aip sinh.
- [ ] **AC5.2** — Given project cũ có `settings.json` hình dạng v1 (như AC1.1) When chạy `aip mode status` TRƯỚC sync Then báo `custom-with-aip-rules` (hoặc nhãn "đã sửa tay, còn quy tắc của aip") và liệt kê các rule aip; When chạy `aip permissions sync` rồi `aip mode confined` Then nhận ra bản aip sinh và chuyển chế độ đúng như AC1.8.
- [ ] **AC5.3** — Given `aip mode` chạy trên project đang `guarded` (mặc định hoặc `"mode": "guarded"`) When lệnh gọi sync trước khi đổi chế độ Then sync không ghi đè hay xoá khoá người dùng (như AC1.3), nếu sinh lại `settings.json` thì dùng policy v2; Given file đang trạng thái rỗng của `confined`/`open` Then `aip mode` không gọi sync ghi rule vào file đó.
- [ ] **AC5.4** — Given `test/mode.test.mjs` hiện có (P4e AC2.x, AC4.x, gate-config-flow) When chạy `node test/mode.test.mjs` Then tất cả đạt sau khi cập nhật pin `gen()`/`EMPTY` theo schema v2, và test mới cho AC5.1–AC5.3 đạt.

### R6 — Lệnh `aip permissions status`

- [ ] **AC6.1** — Given project có `settings.json` không đồng bộ với policy hiện tại When chạy `aip permissions status` Then exit 0, stdout in tên nguồn policy (`core/permissions/policy.json`, `version`), số rule hiện có theo từng mảng, các khoá lệch (khoá user vs policy) và các rule aip cò thiếu/thừa; lệnh chỉ đọc (không đổi file, không tạo file).
- [ ] **AC6.2** — Given `settings.json` không tồn tại hoặc hỏng JSON When chạy `aip permissions status` Then in trạng thái "không có file" hoặc lỗi JSON rõ ràng với exit 0 (chỉ đọc như `aip mode status`), trừ lỗi hệ thống đọc file (EACCES...) thì stderr và exit 1 như `aip mode`.
- [ ] **AC6.3** — Given `aip permissions` không có subcommand hoặc subcommand lạ When chạy Then stderr in cách dùng (`aip permissions sync|status [--dry-run]`) và exit 2.

### R7 — Không đổi H6 và spec hooks-gates

- [ ] **AC7.1** — Given `docs/specs/hooks-gates/spec.md` sau cập nhật When đọc Then mọi R1–R25 hiện có còn nguyên ID và ý nghĩa (R7/R8/R23/R24 được sửa chữ khi hình dạng policy đổi), không R nào bị xoá; có R mới cho policy v2, `aip permissions sync/status`, `aip mode` so theo tập hợp; số R sau thêm: `calc: 29 + 2 = 31`.
- [ ] **AC7.2** — Given hook `guard-bash`/`guard-files`/`guard-mcp`/`gate-stop`/`session-start` sau thay đổi When chạy `node test/validate.mjs --only 90-hooks --only 94-permission-modes --only 99-permission-modes-standard --only 99-path-permissions` Then đạt, đặc biệt `ASK_COMMANDS` của `guard-bash` vẫn bằng tiền tố Bash của ba nhóm `git_push`/`network`/`production_deploy` (AC1.9 của contract 94) và không có rule `allow` nào bị hook coi là `ask`.
- [ ] **AC7.3** — Given agent trong phiên chạy `aip permissions sync` hoặc `aip permissions status` When `guard-bash` xử lý Then `aip permissions status` cho qua như `aip mode status` và `aip permissions sync` bị bắt như thay đổi cấu hình quyền: `ask` ở `guarded`/`deny` ở `confined`/`open` (kể cả `--dry-run` vì hook không đoán được cờ, trừ khi `--dry-run` có thể nhận diện rõ ràng); `core/hooks/scripts/guard-bash.mjs` cập nhật để nhận `aip permissions sync` như `aip mode` (mở rộng `MODE_NAMES`/`isModeChange` hoặc thêm nhánh nhận diện `permissions sync`); test mới ở contract 90 hoặc 94 xác nhận cả `sync` bị bắt và `status` cho qua.

### R8 — Tài liệu, phiên bản, toàn bộ test

- [ ] **AC8.1** — Given `docs/aip-gate.md`, `docs/aip-gate_VI.md`, `README.md`, `README_VI.md` sau cập nhật When đọc Then mỗi file nêu `aip permissions sync|status`, nhóm `allow` gồm 8 lệnh chỉ đọc cụ thể, khoá `blockWritesOutsideWorkingDirectories`/`blockReadsOutsideWorkingDirectories`/`additionalDirectories`, việc `defaultMode`/`sandbox`/`denyInsteadOfPrompting`/`disableBypassPermissionsMode` không được đặt, và `aip mode` nhận diện theo tập hợp; các pin `23-agent-permissions.pin.mjs`, `29/30/55-permission-modes*.pin.mjs` cập nhật (nếu chạm) vẫn đạt.
- [ ] **AC8.2** — Given nội dung `core` (policy, hook nếu đổi) và plugin ship `templates/init` thay đổi When chạy `npm run build`, `node cli/lib/versions.mjs --lock`, `node test/validate.mjs --build --only versions` Then version các plugin đổi cao hơn bản trước và lock khớp build.
- [ ] **AC8.3** — Given nhánh đã xong When chạy `npm test` trong clone sạch (không có `.claude/aip-gate.json` cục bộ) Then exit 0; ở checkout chính chỉ chấp nhận ca đỏ đã biết do `.claude/aip-gate.json` cục bộ (nếu còn) và ghi rõ ca đó.
- [ ] **AC8.4** — Given thư mục request sau khi ghi When chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-16-permissions-standardization/` Then 0 cảnh báo.

## Không đổi (bugfix)
Không áp dụng — request là feature; phần hành vi phải giữ nguyên đã nêu ở Ràng buộc (H6, hook, `aip autonomy`, bốn tầng hiện có).

## Rủi ro / giả định / câu hỏi mở
- **[giả định]** `blockWritesOutsideWorkingDirectories` không khiến phiên bình thường bị từ chối oan trên Windows native; nếu khiến thì khoá đó phải thành tuỳ chọn phải bật tay, không bật mặc định (brief; H6 giữ nguyên nên giả định chỉ ảnh hưởng lớp native). [Unverified]
- **[giả định]** [CC] đọc `settings.json` có thêm khoá lạ ở cấp `permissions` mà không lỗi; chưa kiểm — nếu lỗi thì `sync` phải bỏ qua khoá đó và cảnh báo (brief). [Unverified]
- **[giả định của agent]** Nhóm `allow` gồm lệnh đọc trong `settings.json` (phiên không bypass) không bị rule `allow` vô hiệu hoá `ask` của `guard-bash` ở `confined`/`open` (hook không bypass vẫn tự hỏi); nếu [CC] cho rule `allow` thắng hook `ask`, đây là hành vi cần trial và báo lại. [Unverified]
- **Giả định của agent (design)**: `aip permissions` không nằm trong `MODE_NAMES` của `guard-bash:1081`; agent chạy `aip permissions sync` vẫn bị `guard-bash` coi là ghi file cấu hình quyền qua `GUARD_CONFIG`/`settings*.json` nên `ask`/`deny` theo mode, không cần sửa hook; `aip permissions status` cho qua vì không có pattern `settings*.json` trong lệnh.
- **Câu hỏi mở**: ADR cho hướng A (bám API native, hook giữ nguyên, policy v2) chưa viết; nên ghi `docs/decisions/0009-<slug>.md` với `Status: Proposed` sau khi duyệt G1 (tiền lệ `2026-12-10-commit-via-git-workflow`).
- **Rủi ro**: project cũ đã cài có `settings.json` v1 sẽ rơi vào `custom-with-aip-rules` cho tới khi chạy `aip permissions sync`; thông điệp `aip mode status` và `aip init --full` cần nêu cách sync.
- **Rủi ro**: `sandbox` là tuỳ chọn có tài liệu nhưng không có hành vi test trên Windows native (cần WSL2) — chỉ test dữ liệu policy, không test hành vi [CC].
