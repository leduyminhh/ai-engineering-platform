# Thiết kế: siết lỗ bảo mật hook và gate (P0b)

- Ngày: 2026-12-25
- Trạng thái: in-progress
- Lộ trình: P0b của `docs/requests/2026-12-25-aip-upgrade-roadmap/design.md` (nhánh `feature/aip-upgrade-roadmap`)
- Route: `workflow-security-review`; nhánh `fix/hooks-gate-hardening` cắt từ `fix/ci-green` (P0a)

## Vấn đề và lý do

Design tổng liệt kê các lỗ hook/gate còn mở từ các request trước, kèm giả định "có thể đã sửa". Auditor đọc lại code và gọi thẳng `decide()` với đầu vào giả (2026-12-25): cả 6 nhóm đều còn, toàn bộ hoặc một phần, và có thêm lỗ tên 8.3 ghi được file cấu hình. Ở mode `confined`, vài lỗ cho agent đọc bí mật ngoài root hoặc ghi `aip-gate.json` để tự chuyển sang `open`.

## Quyết định đã chốt

Người dùng chốt:

- Bắt đầu P0b trước khi P0a merge, cắt nhánh từ `fix/ci-green` (2026-12-25).
- Sửa cả 10 finding của lượt rà đầu (2026-12-25).

Quyết định của agent:

- Không có secret thật bị lộ, nên bước thu hồi secret không áp dụng.
- Re-scan tìm thêm lỗ major cùng loại (N1–N4, N6) và chỗ chặn thừa do chính nhánh gây ra: sửa trong nhánh, vì cùng phạm vi "đọc bí mật / ghi cấu hình gate". Lỗ minor có từ trước nhánh để ở `## Follow-up`.
- 5-F3: file `--out` của bước scan ghi vào scratchpad của phiên (dưới `<tmpdir>/claude/…`): mode `confined` cho ghi và nằm ngoài repo nên `runtime-signals.mjs` vẫn nhận.
- Handoff quá hạn đổi tên thành `handoff-<mtime>.bak.md` rồi ghi bản mới bằng `wx`; `handoff.md` là symlink thì không ghi.
- `handoff-draft.mjs` import thẳng `core/skills/plan-execution/scripts/secret-scrub.mjs` (đã kiểm import được ở `build/claude/`), không chép bản riêng.

## Tiêu chí chấp nhận

### 1. Đóng lỗ hook/gate

- [x] **AC1.1** — Given mỗi finding ở `## Finding và trạng thái` When chạy `node test/validate.mjs --only 99-path`, `--only 89-handoff`, `node test/aip-evolve.test.mjs`, `node test/runtime-signals.test.mjs` Then finding đó có ít nhất một ca hồi quy đã đỏ trước khi sửa và xanh sau khi sửa.
- [x] **AC1.2** — Given nhánh sau `npm run build` và `node cli/lib/versions.mjs --lock` When chạy `npm test` Then lệnh thoát 0.
- [x] **AC1.3** — Given re-scan cuối When so với master `9734c0a7` Then không còn finding blocker và không có ca nào được cho qua mà master chặn, trừ thay đổi chủ ý ở SEC-6 (thêm dạng realpath của tmpdir) và ca Grep glob dài quá 256 ký tự ghi ở `## Follow-up`.

## Finding và trạng thái

| # | Lỗ | Sev | Trạng thái | File sửa |
|---|---|---|---|---|
| 1a | Glob đọc bí mật (`cat .e*`, `type .e*`, Grep `.e*`) | major | đóng | `guard-bash.mjs`, `guard-files.mjs`, `gate-config.mjs` |
| 1b | `CDPATH` làm `cd` thoát root | major | đóng (dạng gán/export) | `guard-bash.mjs` |
| 1c | Mảng phẩy PowerShell đọc bí mật ngoài root | major | đóng | `guard-bash.mjs` |
| 2 | Ghi `.claude/settings*.json`, `aip-gate.json` qua glob, `cp -r dir/.`, `tar -C`, `ln`, `rsync`, `install`, `dd of=`, `git checkout --` | major | đóng | `guard-bash.mjs` |
| X | Tên 8.3 (`CLAUDE~1/SETTIN~1.JSO`) vượt chốt file cấu hình | major | đóng (dạng `~<số>`) | `guard-files.mjs`, `gate-config.mjs` |
| 6 | `claudeTmpRoots` thiếu dạng realpath của tmpdir 8.3 | minor | đóng | `gate-config.mjs` |
| 3 | Handoff ghi đè, không scrub, ghi xuyên symlink | minor | đóng ở hook | `handoff-auto.mjs`, `handoff-draft.mjs` |
| 4 | `aip-evolve` để lọt `--password`, `AWS_SECRET_ACCESS_KEY=`, Basic, URL `:pass@` | minor | đóng | `sanitize.mjs`, `diagnose.mjs` |
| 5-F1 | `secret-scrub` regex bậc hai, thiếu mẫu; `ledger.mjs` không cắt dòng | minor | đóng | `secret-scrub.mjs`, `ledger.mjs` |
| 5-F3 | `self-review.md` bảo ghi `--out` vào `os.tmpdir()` | minor | đóng | `self-review.md` |
| N1 | Glob brace/phẩy chỉ xét nhánh đầu | major | đóng | `guard-bash.mjs` |
| N2 | Wildcard trong nháy PowerShell | major | đóng (trừ `-LiteralPath`) | `guard-bash.mjs` |
| N3 | `bash -c`, `sh -c`, `eval`, `iex`, `pwsh -Command` | major | đóng tới 3 cấp | `guard-bash.mjs` |
| N4 | `curl -o`, `wget -O`, `sort -o`, `iwr -OutFile` ghi cấu hình | major | đóng | `guard-bash.mjs` |
| N6 | `sed -i`, `perl -i`, `find -delete` với glob hoặc 8.3 | minor | đóng | `guard-bash.mjs` |
| F1 | Vòng 2 làm Grep `*p8` lọt so với master | major | đóng | `gate-config.mjs` |
| F2 | Vòng 2 làm `*.e*`, `*sa`, `??nv` lọt so với vòng 1 | minor | đóng | `gate-config.mjs` |
| F3 | Vòng 2 hỏi thừa toán hạng regex PowerShell | minor | đóng | `guard-bash.mjs` |
| T1 | Vòng 2 thêm `findPaths` bậc hai: lệnh `find` ~30 KB làm hook mất 15–30 s, vượt timeout 10 s | major | đóng (quy gốc về 3 đại diện, tuyến tính) | `guard-bash.mjs` |

## Follow-up

Lỗ minor có từ trước nhánh, cần viết lệnh dạng lạ; không sửa ở P0b:

- `$'.e'*`, `.e$''*`, `d=.e; cat $d*`, `cat .en{v,}` (brace không có ký tự glob).
- `bash -ce`, `-c --`, `find -exec sh -c`, `xargs sh -c`, `bash <<<`, pipe vào `bash`, `su -c`, lồng quá 3 cấp.
- `gc 'a b','.e*'` sau `Set-Location <ngoài root>`; brace có khoảng trắng trong nháy lọt bộ lọc nhanh.
- Cờ gộp `tar -xC`, `unzip -od`, `install -Dt`, `ln -sft`; `Expand-Archive`, `robocopy`, `xcopy`; `curl -O`, `--output-dir`, `wget -P`.
- `cd .claude` rồi ghi; `git -C .claude checkout -- settings.json`.
- `CDPATH` gán bằng `read`, `printf -v`, `${CDPATH:=…}`.
- `aip handoff --force` (`cli/lib/handoff.mjs`) ghi xuyên symlink, không giữ bản cũ.
- Mẫu secret còn thiếu: `--token X`, `--api-key X`, `curl -u a:b`, `-pX`, `Cookie: session=`, `glpat-` ngắn.
- Tên 8.3 dạng băm (`CL1A2B~1`).
- Grep glob `.env` kèm hơn 250 dấu `*` lọt do trần 256 ký tự.
- Major có từ trước nhánh: tool Grep với nhiều mẫu tách bằng khoảng trắng hoặc phẩy (`.env *.md`, `id_rsa *.txt`) trả null; [Unverified] chưa thử bằng tool Grep thật.
- Major có từ trước nhánh: `find <ngoài root> … -delete` không bị chặn ở confined (`find` không thuộc `WRITE_CMDS`).
- Guarded: `find {a,.claude} -name settings.json -delete`, `find $D -name settings.json -delete`, `find .claude -delete` trả null.
- Có từ trước nhánh: chuỗi `cd a;` rất dài ở guarded chạy bậc hai (`MAX_WALK_SEGS` chỉ áp confined); 8000 lần mất 2,3 s, [Inference] khoảng 16.000 lần có thể vượt timeout 10 s.

## Kiểm thử

Kiểm thử: TDD. Mỗi vòng sửa có regression test đỏ trước, xanh sau.

| Kiểm | Kết quả |
|---|---|
| Baseline `npm test` trên `fix/ci-green` | 14683 pass, 0 fail |
| `node test/validate.mjs --only 99-path` sau vòng 3 | 1406 pass, 0 fail |
| `npm run build`, `versions.mjs --lock`, `npm test` sau vòng 3 (core 1.62.4) | exit 0; validate 14859 pass, 0 fail |
| Re-scan auditor vòng 1, vòng 2 và review code | 0 blocker; finding còn lại ở `## Follow-up` |
| Re-scan cuối, so `decide()` bản mới với HEAD (sau vòng 4) | 150.000 lệnh ngẫu nhiên + 32 ca chọn tay: 0 ca nới quyền, 0 deny thành ask; `find` 3000×3000: 55–187 ms (HEAD 48–155 ms) |

Rủi ro còn lại: chỉ kiểm trên Windows; hook là heuristic đọc token nên vẫn có thể có đường vòng ngoài các ca đã probe; ca hiệu năng ngưỡng 300 ms có biên mỏng khi máy tải nặng.

## Ảnh hưởng spec

Không ảnh hưởng: chỉ vá hành vi chặn của hook theo hướng siết, không đổi năng lực đã mô tả trong `docs/specs/`.
