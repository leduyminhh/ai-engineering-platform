# Thiết kế: Vòng tiến hoá aip từ lỗi thật của các project
- Ngày: 2026-12-07
- Trạng thái: merged 900d4250
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do
aip chạy trên nhiều project và nhiều máy nhưng không ghi lại chính nó sai ở đâu: bỏ cổng, gọi sai skill, review bỏ sót bug, hook chặn nhầm, docs lệch, request không được đóng. Lỗi chỉ lộ khi người dùng tình cờ chấm một project (lần chấm backend Java ngày 2026-12-07 thành request `2026-12-07-request-closure-hygiene`). Không có dữ liệu để biết lỗi nào lặp lại, ở skill nào, và bản sửa có làm lỗi giảm không. Request `2026-11-11-skill-enrichment-from-usage` đã làm đúng vòng này một lần bằng tay (23 ledger, 229 `Ruling:`); `scripts/ledger-metrics.mjs` ra đời từ đó. Thành quy trình thì mỗi request tự đóng góp dữ liệu. Chi tiết: [brief.md](brief.md), [research/standards.md](research/standards.md).

## Quyết định đã chốt
Từ brief đã duyệt, không mở lại:
- **Hướng A:** bước tự rà soát cuối workflow, `evol.jsonl` trong thư mục request (commit cùng nhánh), skill `aip-evolve` đọc thẳng từ bản clone của các project. Repo aip chỉ giữ `evolution/clusters.md` tổng hợp.
- **Hai part tuần tự, MVP trước.** Tab "Lỗi của aip" chỉ làm khi part 02 của closure-hygiene đã merge; chưa merge thì chuyển sang request sau, không sửa chung trang. Tách thành request riêng, không thành part 03 của closure-hygiene.
- **Năm bước:** (1) lượt quét độc lập bằng subagent context sạch, đúng một lượt; (2) sửa bug thật kèm test hồi quy; (3) review chỉ diff sửa, tối đa một vòng; (4) eval tất định, eval model chỉ khi người dùng chọn kèm `--max-cost-usd`; (5) agent context sạch chấm lỗi của aip theo bảng phân loại.
- **Vị trí:** `plan-execution` trong `finish.md` sau review cuối sạch, trước G3; `workflow-bugfix` sau Bước 8 Review, trước Bước 9 Commit.
- **Xác nhận ở G3:** một thẻ, mặc định "đồng ý"; sửa hoặc bác theo số; "bỏ qua tự rà soát" không chặn merge. Chỉ ghi sau xác nhận; sự cố bị bác vẫn ghi.
- **Bảng phân loại có phiên bản, ba nhóm MAST:** quy trình và đặc tả; phối hợp agent; kiểm chứng và kết thúc. Mỗi loại một câu định nghĩa và một ví dụ.
- **`evol.jsonl`:** dòng đầu là số đo tất định (một dòng cho mỗi part), các dòng sau là sự cố. Mốc "đã xong" là `Plan: complete` hoặc `Part: complete`. Hook Stop chỉ nhắc, một lần mỗi phiên; `check-request` cảnh báo request `merged` thiếu `evol.jsonl`.
- **`aip-evolve`:** skill dự án, không ship; ba bước theo ACE (gom cụm, tìm nguyên nhân, đề xuất sửa cục bộ); ghi duy nhất `evolution/clusters.md`, không tên project, không đường dẫn, không tên file, không đoạn backtick; cụm đóng như action item của postmortem.

### Hướng đã cân nhắc (từ brief)
| Hướng | Kết luận | Lý do |
|---|---|---|
| A: tự rà soát + `evol.jsonl` trong request + `aip-evolve` đọc thẳng project | **Chọn** | Bản ghi đi theo git của project nên có trên mọi máy. Đánh đổi: mỗi request thêm một lượt quét, một lượt chấm và một câu xác nhận ở G3; `aip-evolve` cần bản clone. |
| A': ghi `.aip/evol/` rồi `aip evol export` về repo aip | Loại | `.aip/` git-ignore nên mất khi đổi máy; aip cài trên nhiều máy nên không có một chỗ gom. |
| B: chỉ mở rộng `ledger-metrics`, không agent chấm | Loại | Chỉ thấy triệu chứng, không biết skill hay bước nào gây ra. |
| C: ghi sự cố ngay trong lúc chạy | Loại | Phải sửa hook và `task-loop` ở nhiều chỗ, dữ liệu nhiễu, chưa ai xác nhận. |

### Quyết định của agent
Người dùng đã chốt brief nên không có thẻ hỏi; các điểm dưới đây là lựa chọn của agent trong phạm vi brief, nêu để người dùng sửa khi duyệt.
1. **Một capability spec mới `evolution`** (R1–R5), không thêm R vào `workflows`, `hooks-gates` hay `artifact-templates`. Lý do: hai request song song cùng có thể thêm R vào ba capability đó; capability mới tránh va số R khi gộp.
2. **Tự rà soát là bước `4b` của `finish.md`**, không đánh số lại. Lý do: nhiều chỗ trong `finish.md`, `task-loop.md` và spec nhắc "bước 7 = G3", "bước 6", nên đánh số lại gây lệch tham chiếu. Nó chạy sau full suite (bước 4); nếu bước sửa có commit thì bước 4 của tự rà soát chạy lại full suite, nếu không thì dùng kết quả của bước 4.
3. **`workflow-bugfix` không thêm bước thứ 10.** Tự rà soát là phần đầu `Hành động` của Bước 9, trước khi trình diff. Lý do: `graph.json` đối chiếu số bước và tiêu đề với `WORKFLOW.md` (spec `workflows/R5`); thêm bước làm đổi graph và test hợp đồng.
4. **Bugfix ghi vào `docs/requests/<yyyy-mm-dd>-fix-<slug>/evol.jsonl`.** Bugfix hiện không có thư mục request; thư mục này chỉ chứa `evol.jsonl` (và request đã có thì dùng thư mục đó). Số đo lấy từ diff và `check-request` vì không có ledger (đúng theo brief).
5. **Sự cố xác nhận cùng thẻ G3, ba commit.** Duyệt G3 là đồng ý mọi sự cố mặc định. Thứ tự sau duyệt: (a) ghi `evol.jsonl` và commit `docs(evolution)` trên nhánh feature; (b) commit merge; (c) commit docs `merged <hash>`. Thẻ G3 nêu ba commit. Với `giữ nguyên` hoặc `push + PR`, chỉ commit (a) và commit docs trạng thái.
6. **Bảng phân loại ở `references/evol-taxonomy.json`** (một nguồn, 13 loại). `evol.mjs` và các prompt đọc cùng file; `evol-schema.md` mô tả schema bằng chữ, không chép lại danh sách loại. Lý do: tránh hai bản lệch nhau.
7. **Script `core/skills/plan-execution/scripts/evol.mjs`** (Node thuần, ba lệnh `measure`, `validate`, `append`). Không import `scripts/ledger-metrics.mjs` vì repo-level script không ship trong core; `evol.mjs` đếm lại bằng bản chép nhỏ của `parseLedger` và test so với `parseLedger` thật trên cùng ledger mẫu (AC2.2). Cùng cách `session-start.mjs` chép nhỏ thay vì import.
8. **`evidence` tối đa 200 ký tự, không backtick, không xuống dòng** (kiểm ở `validate`). Mục đích: ép sự cố là mô tả chứ không phải đoạn mã hay nội dung bí mật, và làm bước lọc của `aip-evolve` đơn giản.
9. **Lời nhắc của hook là `systemMessage` của JSON hook Stop**, không `decision: block`. Một lần mỗi phiên theo dấu phiên là file rỗng `aip-evol-remind-<session_id>` trong `os.tmpdir()`; đây là chỗ duy nhất hook ghi file, đặt ngoài project, lỗi ghi thì không nhắc. Lý do: hook hiện "không ghi file" (CLAUDE.md), nên dấu phiên đặt ngoài repo để không đụng cây làm việc.
10. **`EVOL_SINCE = 2026-12-08`** ở `check-request.mjs` và ở hook (hai bản chép, test AC3.6 giữ khớp). Lý do: request ngày 2026-12-07 như `closure-hygiene` được lên kế hoạch trước khi tính năng tồn tại nên không được báo W28 oan. Nếu ngày merge thật muộn hơn, plan part 01 chỉnh hằng số này trước khi gộp.
11. **Phân biệt loại hoàn tất trong hook:** `Plan: complete` ở ledger `root` hoặc `Part: complete` ở ledger part đều tính (đúng brief); thư mục request kiểm theo tên request chứ không theo tên part.
12. **Trọng số xếp hạng** `critical` 9, `major` 3, `minor` 1 và ngưỡng bác (từ 4 sự cố, trên 50%) là mặc định của agent, đổi được ở part 02 mà không đổi schema.
13. **Khoá schema ASCII.** Khoá JSON của `incident` là `severity` và `confirm` (giá trị `đồng ý|sửa|bác` giữ tiếng Việt), không dùng khoá có dấu. `safety` là boolean: `true` khi sự cố chạm ranh giới an toàn của aip (hook để lọt lệnh nguy hiểm hay file bí mật, push hoặc merge không qua cổng, lệnh phá huỷ); `validate` chỉ kiểm kiểu, `aip-evolve` hiển thị cờ này cạnh cụm chứ không đổi thứ hạng. `cause.kind` thuộc `skill|hook|workflow|template`; `cause.id` là tên artifact của aip (vd `plan-execution`, `gate-stop`, `workflow-bugfix`, `design.template`) khớp `^[a-z0-9][a-z0-9._-]*$`; sự cố `origin: sweep` hoặc `eval` trỏ `cause` vào skill hay bước lẽ ra phải bắt lỗi đó (vd review bỏ sót → `plan-execution`).
14. **Thẻ G3 có hai câu hỏi trong một thẻ** (`ask-user.md` cho tối đa 4 câu mỗi thẻ): câu một là Duyệt / Sửa thêm / Giữ nguyên như hiện nay; câu hai về tự rà soát: Đồng ý mọi sự cố (mặc định) / Sửa hoặc bác (người dùng nêu số và hành động ở ô văn bản) / Bỏ qua tự rà soát. Duyệt ở câu một và để mặc định câu hai nghĩa là mọi sự cố `confirm: đồng ý`.
15. **Hook chọn request theo tên, không theo mtime.** Tên thư mục chứa ngày nên hook sắp tên giảm dần, lấy 5 request từ `EVOL_SINCE`, rồi mới `stat` và đọc ledger của chúng (số thao tác bị chặn ở AC3.3). Ledger quá `handoffMaxAgeHours` bị bỏ qua sau `stat`.
16. **Thư mục chỉ chứa `evol.jsonl` không phải request.** `check-request.mjs` trả không cảnh báo khi thư mục chỉ có `evol.jsonl` (hiện báo W1), và `listOpenRequests` trong `cli/lib/status.mjs` bỏ qua thư mục đó (hiện coi là request mở vì token trạng thái `null` không nằm trong `CLOSED`). Cả hai đã kiểm bằng chạy thử trên thư mục mẫu. Lý do: bugfix chỉ có `evol.jsonl` trong `docs/requests/<ngày>-fix-<slug>/`.
17. **Bugfix: thứ tự ở Bước 9.** Tự rà soát chạy trước khi trình diff; thẻ trình diff có câu hỏi thứ hai như quyết định 14; sau khi người dùng duyệt: commit sửa (như cũ), rồi `evol.mjs append --confirmed` và commit `docs(evolution)`. Không có merge nên là hai commit; base ref của `measure` mặc định như AC2.3. Tự rà soát chạy `check-request.mjs` chỉ khi thư mục request có `design.md` hoặc `requirement.md`.
18. **Bộ lọc của `aip-evolve` (part 02)** coi tên file là an toàn chỉ khi trùng một đường dẫn có thật trong repo aip (skill, hook, workflow, template của chính aip); mọi tên file có đuôi khác bị bỏ cùng đường dẫn và đoạn backtick.
19. **Phiên bản.** Mỗi part bump một lần (core, workflows khi đổi `workflow-bugfix`), đọc số thật từ `core/.manifest.json` và `plugins/workflows/` lúc làm (hiện core `1.38.5`). `closure-hygiene` cũng bump core nên nhánh gộp sau phải bump lại và chạy `node cli/lib/versions.mjs --lock`.

## Thiết kế

### Luồng một request
1. Review cuối sạch → `finish.md` bước 1–4 (docs, spec sống, `check-request`, full suite).
2. **Bước 4b tự rà soát** (`references/self-review.md`):
   1. Lượt quét: một subagent mới (`references/prompts/sweep.md`) nhận diff `MERGE_BASE..HEAD`, AC từ `design.md`, danh sách file đổi. Không nhận kết luận review cuối. Trả bug nghi ngờ (`file:line`, cách tái hiện).
   2. Sửa: session chính tái hiện từng bug bằng một lệnh hoặc test; tái hiện được thì giao `backend-fixer`/`frontend-fixer` sửa kèm test hồi quy, session chính commit qua `git-workflow`; không tái hiện được thì ghi `nghi ngờ`.
   3. Review diff sửa: reviewer theo kind, chỉ diff của bước 2, một vòng; finding còn lại đi vào thẻ G3.
   4. Eval tất định: test của project, `check-request.mjs`, `eval-baseline compare` (khi có `evals/`). Hỏi người dùng có chạy eval model không (kèm `--max-cost-usd`); mặc định không.
   5. Chấm: một subagent mới (`references/prompts/aip-grader.md`) nhận diff, ledger, cảnh báo `check-request`, kết quả bước 1–4 và `evol-taxonomy.json`; trả sự cố theo schema. Bug thật ở bước 1 tự thành `review-bo-sot`, eval tụt ở bước 4 tự thành `eval-tut`.
3. **G3** (bước 7): thẻ gồm diff, `rulings`, `remaining_risks` và danh sách sự cố mặc định đồng ý. Người dùng nêu số để sửa hoặc bác, hoặc chọn bỏ qua.
4. Sau xác nhận: `evol.mjs measure` (một dòng cho mỗi part) rồi `evol.mjs append --confirmed`; commit `docs(evolution)`; tiếp tục theo lựa chọn G3.

Bước 5 của tự rà soát không chặn: lỗi subagent hoặc người dùng bỏ qua thì `evol.jsonl` chỉ có dòng số đo kèm `skipped: true`.

### File và nơi chứa (part 01)
| File | Việc |
|---|---|
| `core/skills/plan-execution/references/self-review.md` | Quy trình năm bước, thẻ G3, biến thể bugfix, giới hạn từng bước |
| `core/skills/plan-execution/references/evol-schema.md` | Schema dòng `measure` và `incident`, ràng buộc `validate`, đường dẫn ghi |
| `core/skills/plan-execution/references/evol-taxonomy.json` | Bảng phân loại: `version`, 3 nhóm, 13 loại, `definition`, `example` |
| `core/skills/plan-execution/references/prompts/sweep.md`, `aip-grader.md` | Hai mẫu prompt cho subagent context sạch |
| `core/skills/plan-execution/scripts/evol.mjs` | `measure`, `validate`, `append --confirmed`; Node thuần |
| `core/skills/plan-execution/references/finish.md` | Chèn bước 4b, sửa G3 (ba commit), mục Ghi nhận; cập nhật Mục lục nếu thêm H2 (hợp đồng 81) |
| `core/skills/plan-execution/SKILL.md` | Một dòng trỏ tới `self-review.md` ở bước 4 của Quy trình |
| `workflows/bugfix/WORKFLOW.md` | Đầu `Hành động` Bước 9 chạy tự rà soát (biến thể bugfix), nêu thư mục `…-fix-<slug>/` |
| `core/hooks/scripts/gate-stop.mjs` (+ hàm nhắc) | Nhánh nhắc sau nhánh chặn; chỉ ở `Stop` |
| `cli/lib/status.mjs` (`listOpenRequests`) | Bỏ qua thư mục chỉ chứa `evol.jsonl` (quyết định 16) |
| `core/skills/artifact-templates/scripts/check-request.mjs` | `W28`, hằng `EVOL_SINCE`, trả không cảnh báo cho thư mục chỉ có `evol.jsonl` (quyết định 16), cập nhật dòng đầu file |
| `cli/lib/pack-guard.mjs`, `pack.config.json` | `^evolution/` trong `deny` |
| `CLAUDE.md` | "W1–W24" thành W1–W28 theo thứ tự gộp thật; nêu `evol.jsonl`; mục Hooks nêu nhắc của Stop |
| `test/evol.test.mjs`, `test/content/60-aip-evolution-loop.pin.mjs`, test hook, test `check-request`, `test/pack-guard.test.mjs`, `package.json` | Test (chỗ đặt test hook và `check-request` theo mẫu có sẵn, plan chốt) |

Chia task part 01 theo thứ tự phụ thuộc: (1) taxonomy + schema + `evol.mjs`; (2) `self-review.md`, hai prompt, `finish.md`, `SKILL.md`; (3) `WORKFLOW.md` bugfix; (4) hook nhắc; (5) `W28`; (6) `pack-guard`; (7) docs (`CLAUDE.md`), spec sống, version và lock.

### Schema `evol.jsonl` (v1)
Dòng `measure`:
`{"type":"measure","schema":1,"taxonomy":1,"date":"2026-12-07","workflow":"feature|bugfix","request":"<tên>","part":"<nn-slug>"?,"source":"ledger|diff","tasks":0,"review2plus":0,"rulings":0,"outsideFiles":0,"minorDeferred":0,"checkWarnings":["W9"],"core":"1.39.0"|null,"plugins":{"backend":"1.18.0"},"versionSource":"plugin-json|installed|none","skipped":false}`

Dòng `incident`:
`{"type":"incident","id":"i1","category":"review-bo-sot","group":"phoi-hop-agent","cause":{"kind":"skill|hook|workflow|template","id":"plan-execution"},"evidence":"mô tả ngắn, ≤ 200 ký tự","severity":"critical|major|minor","safety":false,"proposal":"một câu","origin":"grader|sweep|eval","confirm":"đồng ý|sửa|bác"}`

Nguồn version: `core` đọc `.claude-plugin/plugin.json` đi ngược lên từ đường dẫn của `evol.mjs`, hoặc `core/.manifest.json` khi chạy từ source; các plugin khác đọc `installed_plugins.json` dưới thư mục cấu hình Claude (khoá `<id>@ai-engineering-platform`). Không đọc được thì `null`/`{}` (AC2.4).

Bảng loại (id → nhóm), nội dung định nghĩa và ví dụ nằm ở `evol-taxonomy.json`:
- **Quy trình và đặc tả** (`quy-trinh-dac-ta`): `bo-cong`, `sai-route-skill`, `ac-phai-noi`, `tran-pham-vi`, `request-chua-dong`, `docs-lech-code`, `skill-day-sai-lenh`.
- **Phối hợp agent** (`phoi-hop-agent`): `vong-sua-nhieu` (≥ 3 vòng), `review-bo-sot`.
- **Kiểm chứng và kết thúc** (`kiem-chung-ket-thuc`): `test-do-sau-merge`, `eval-tut`, `hook-chan-nham`, `hook-de-lot`.

### Hook nhắc (R3)
Trong `gate-stop.mjs`, sau khi nhánh chặn trả `null`: nếu `hook_event_name` là `Stop`, `stop_hook_active` không bật và `AIP_STOP_GATE` khác `off`, gọi `evolRemind(cwd, deps)`:
1. Liệt `<gốc repo chính>/.aip/runs/` một lần (`readdir`), lọc tên request từ `EVOL_SINCE` trở đi, sắp tên giảm dần, giữ 5 tên đầu (quyết định 15).
2. Với mỗi request đó liệt thư mục chạy của nó một lần và lấy `progress.md` của `root` và các part (tối đa 10 file; `stat` để bỏ ledger quá `handoffMaxAgeHours`, mặc định 24 giờ), đọc mỗi file một lần; có `Plan: complete` hoặc `Part: complete` (cùng biểu thức `LEDGER_DONE_RE` của `session-start`) mà `docs/requests/<request>/evol.jsonl` không tồn tại ở worktree hiện tại hoặc gốc repo chính, thì lời nhắc.
3. Kiểm dấu phiên trong `os.tmpdir()`; chưa có thì tạo rồi in `{"systemMessage":"Request <tên> đã xong nhưng chưa có evol.jsonl: chạy bước tự rà soát (plan-execution/references/self-review.md) hoặc chọn bỏ qua ở G3."}`.
4. Mọi lỗi (đọc, ghi dấu phiên) → `null`.

Số thao tác bị chặn (≤ 6 `readdir`, ≤ 10 `stat`, ≤ 10 đọc, ≤ 5 `existsSync`) là cách giữ hook trong `timeout` 10 giây mà không phụ thuộc máy chậm hay nhanh (AC3.3); phép đo thời gian thật (5000 ms) chỉ là kiểm khói.

### `W28` (R3)
Trong `check-request.mjs`, cạnh khối W15/W16 đã dùng `requestStatusToken`: nếu token là `merged`, tên thư mục khớp `^(\d{4}-\d{2}-\d{2})-` với ngày ≥ `EVOL_SINCE` và `evol.jsonl` không tồn tại trong thư mục request, `warn('design.md', <dòng Trạng thái>, 'W28', …)`. Không có `design.md` hoặc không có dòng Trạng thái thì không kiểm (cùng cách W15). Cập nhật dòng chú thích đầu file.

### Part 02 (tóm tắt, plan lập sau khi part 01 chạy xong)
- `.claude/skills/aip-evolve/SKILL.md` + `scripts/cluster.mjs`: đọc `--project <dir>` (≥ 2) trong bộ nhớ, gom theo (loại, `cause.id`), xếp theo tần suất × trọng số, tỉ lệ bác theo loại, tần suất theo `core`.
- Bước lọc riêng trước khi ghi (quyết định 18): bỏ tên project, đường dẫn (tuyệt đối và tương đối), đoạn backtick, và tên file có đuôi trừ khi trùng một đường dẫn có thật trong repo aip; in bản xem trước; chỉ ghi `evolution/clusters.md`.
- Lệnh đóng cụm kiểm "có ca `evals/` hoặc check tất định" và `eval-baseline compare` thoát 0.
- Tab "Lỗi của aip" trong `cli/lib/review.mjs` chỉ khi file đó có mặt (AC5.1, AC5.2).
- Trạng thái (2026-12-08): tab đã làm ở Task 5 vì `cli/lib/review.mjs` có mặt khi part chạy; AC5.1 đạt, AC5.2 không áp theo quyết định của người dùng ngày 2026-12-08.

## Bảng part
| Part | Phụ thuộc | Song song | Trạng thái |
|---|---|---|---|
| 01-self-review | — | — | merged 07ac162d |
| 02-aip-evolve | 01-self-review | — | merged 7c54bffc |

Part 02 nên chạy sau khi đã có vài `evol.jsonl` thật từ part 01 (brief); thứ tự tuần tự vì cả hai part ghi `plugins/_versions.lock.json` và part 02 đọc schema của part 01.

## Quyết định khi thực thi part 01
Chép từ ledger (`.aip/` không vào nhánh); mỗi dòng là quyết định của session chính, chờ người dùng xác nhận ở G3:
- Ngoài AC, đổi hành vi: `validate`/`append` nhận file `evol.jsonl` chỉ có dòng trống; thêm lỗi "file rỗng" đổi hành vi `validate`. File rỗng làm W28 và hook im lặng mà không có số đo.
- Người dùng chốt: file `evol.jsonl` không có dòng nào bị từ chối (`validate` thoát 1 với "file rỗng: thiếu dòng measure", `append` không tạo thư mục hay file).
- Người dùng chốt: `checkMeasure` kiểm các khoá measure schema v1 (`request`, `date`, `tasks`, `review2plus`, `rulings`, `outsideFiles`, `minorDeferred`, `core`, `plugins`); năm khoá đếm bỏ qua khi `skipped: true`.
- `append` kiểm đường dẫn theo hậu tố `docs/requests/<request>` và từ chối đường dẫn chứa `.aip` (không phân biệt hoa thường), không neo vào gốc project: AC2.6 chỉ đòi nằm trong `docs/requests/<request>/`, worktree dưới `.claude/worktrees/` phải được nhận; gọi sai `requestDir` chỉ tạo thư mục rác.
- Task 4: bugfix viết test hồi quy trước làm oracle đỏ, fixer chỉ sửa code (`backend-fixer`/`frontend-fixer` cấm đụng test); AC1.3 vẫn đạt vì commit gồm test hồi quy và bản sửa.
- Task 4 sửa thêm `workflows/feature/references/finish-branch.md` (ngoài `**Files:**`): dòng đó còn nói G3 nêu hai commit, mâu thuẫn AC2.7.
- AC3.6 (`EVOL_SINCE` của hook bằng `check-request.mjs`) chuyển từ task 5 sang task 6, vì hằng số chỉ có ở task 6; test contract khối 7b so hai giá trị.
- Review cuối: thư mục request bugfix chỉ được dùng lại khi không có ledger `.aip/runs/<request>/` và chưa có `evol.jsonl`, nếu không thì tạo `<ngày>-fix-<slug>/`; câu hỏi chạy eval có model không có thẻ riêng (chỉ chạy khi người dùng nói rõ trong chat).
- Bản `core` 1.39.2 / `workflows` 3.21.1 (khoá versions đã cập nhật). Kiểm lại số bản khi gộp với closure-hygiene.
- Chưa làm: kiểm hiển thị thật của `systemMessage` (kế hoạch part 01 không có bước này) và tự rà soát cho chính request này (`EVOL_SINCE` là 2026-12-08, request này tạo 2026-12-07).

## Quyết định khi thực thi part 02
Chép từ ledger; chờ người dùng xác nhận ở G3:
- Part 02 chạy tuần tự trên `feature/aip-evolution-loop`, subagent và review từng task. Người dùng chọn thêm Task 5 (tab "Lỗi của aip") vì `cli/lib/review.mjs` đã có, nên AC5.1 đạt và AC5.2 không áp dụng.
- Fixture đặt ở `test/fixtures/aip-evolve/alpha-shop/` và `beta-bank/`, không dùng `a/` và `b/`: tên một chữ cái không kiểm được bộ lọc tên project của AC4.4.
- `readProjects` chỉ bỏ dòng lỗi theo `validateLines` và giữ dòng hợp lệ của cùng file; `skippedFiles` đếm file có ít nhất một dòng bị bỏ, kèm `skippedLines`.
- Sự cố người dùng đã bác không vào cụm, chỉ vào `rejectByCategory`. Điểm cụm là tổng trọng số từng sự cố, bằng số sự cố × trọng số khi cùng mức.
- Task 6: câu về `aip-evolve` trong `CLAUDE.md` viết tiếng Anh, đặt cạnh `evol.jsonl`. R4 của spec `evolution` nói lọc trước khi ghi `clusters.md`, còn `report` in thô ra terminal (khớp quyết định 18).
- Review cuối, sửa ở `bb8b58cd`: bộ lọc dùng lớp chữ Unicode, bắt đường dẫn sau nháy, sau `=` và đường dẫn có dấu (AC4.4). `close` chuẩn hoá ref và từ chối ref thoát khỏi repo (`test/../core/x.mjs`). `main` bỏ `--project` trùng và thoát 1 khi còn dưới hai project. Brief chỉ lấy chữ từ `clusters.md` hoặc bản xem trước khi ghi.
- Review cuối, sửa ở `300b4a3a`: R11 của spec `cli-wizard` và README nêu tab thứ năm; trả lại dòng trống trước mục Hooks của `CLAUDE.md`.
- Review cuối, bác có bằng chứng: `readClusters` đọc qua `readText`, hàm này đã bỏ `\r`, nên file CRLF vẫn đọc đúng.
- Chuyển G3, ngoài design: lọc thêm bí mật (token, JWT, `password=`, IP) và giới hạn độ dài `proposal`/`evidence`; biến thể tên project (`alpha_shop`, tên khác); cách hiểu AC4.5 (ref không lưu và không gắn với cụm hay `--plugin`).
- Người dùng chốt ở G3 (2026-12-08): giữ cách hiểu hiện tại, ba mục trên là follow-up cho request sau. Tự rà soát: 0 sự cố của aip; bốn nghi vấn của lượt quét không tái hiện thành bug (CRLF thử bằng test, xanh trên code cũ vì `$` cờ `m` khớp trước `\r`).

## Follow-up
- Lọc bí mật trong `evidence`/`proposal` (token, JWT, `password=`, IP) và giới hạn độ dài trước khi lọc.
- Biến thể tên project (`alpha_shop`, chữ hoa/thường) và băm của các biến thể đó.
- AC4.5: lưu ref theo từng cụm và gắn `--plugin` với ref (đổi định dạng bảng `clusters.md` và giao diện `cluster.mjs`↔`review.mjs`).

## Minor còn mở
Part 01:
- `measure` ngoài repo git báo thiếu nhánh gốc thay vì thiếu ledger (task 2) (đã sửa ffe64dbb)
- `self-review.md` mục Sự cố tự động viết rút gọn `compare --rerun <report>` thiếu `--plugin <id>`; chưa nêu `latest.json` là report gốc khi không có `--from` (task 3) (đã sửa ffe64dbb)
- `remind()` gọi `resolveGate` trước khi loại ca Stop không liên quan; chưa có test tiến trình thật trong worktree phụ; remind không im theo `stopGate:false` (task 5). Câu "no file writes" trong `CLAUDE.md` (đã sửa af726459).
- Comment ca 12 part trong `90-hooks.contract.mjs` lệch code (task 5) (đã sửa ffe64dbb)
- Ca CLI W28 ở contract 35 chưa kiểm mã thoát 0 và nhánh evol-only với `--strict`; `check-request.mjs` mất dấu cách sau `changedSpecs:`; AC3.6 đọc `EVOL_SINCE` bằng regex (task 6). W28 trong SKILL.md, `docs-conventions.md`, README (đã sửa 0a565285).
- Dòng hook trong `CLAUDE.md` chưa nêu điều kiện ngày `EVOL_SINCE` và tuổi ledger; dòng `npm test` chưa liệt kê `evol.test` (task 8) (đã sửa ffe64dbb)

Part 02:
- `sanitizeText` bỏ sót phần sau khoảng trắng trong đường dẫn và đường dẫn sau `~`; giữ tên file trùng tiền tố basename (task 2). Đường dẫn sau nháy (đã sửa bb8b58cd).
- `report` in `cause.id` thô, nhãn `ngoai-aip` chỉ có ở `clusters.md`; pin AC4.7 chỉ kiểm có mặt bốn chuỗi; ca AC4.1 xanh giả khi thiếu `build/`; chú thích pin còn ghi part 01; văn phong description (task 4). `CLOSE_REF_RE` nhận `test/../cli/x.mjs` (đã sửa bb8b58cd).
- Auditor: `byCore` nên dùng `Object.create(null)`; hằng `MIN_HASH` và comment trong `sanitize.mjs` (nit) (đã sửa ffe64dbb)

## Minor đã phân loại (2026-12-08)
- `append` chỉ kiểm hậu tố `docs/requests/<request>`, không neo gốc project (task 1) [Part 01] — gộp follow-up F1 (evol và aip-evolve: neo gốc, dò version core, scrub/close/readClusters)
- Dò version core đi ngược 4 cấp có thể lấy nhầm `.manifest.json` của project đích ở skills-mode; chưa có ca kiểm (task 2) [Part 01] — gộp follow-up F1 (evol và aip-evolve: neo gốc, dò version core, scrub/close/readClusters)
- Bugfix khi HEAD đã nằm trên nhánh gốc chỉ đếm thay đổi chưa commit, có thể ra 0/0 hợp lệ (task 2) [Part 01] — bỏ: 0/0 là kết quả hợp lệ, brief đã ghi
- `sweep.md`/`aip-grader.md` trả khối findings riêng, không phải `agent_result`; pin 60 AC1.5/AC1.6 kiểm chuỗi ngắn; `self-review.md` ép `cause.kind` là skill cho `review-bo-sot` và nhắc `workflows/` không ship (task 3) [Part 01] — bỏ: lựa chọn thiết kế, không có lỗi cụ thể
- `commit.md:18` và `self-review.md:139` mô tả sai `source`/`workflow` khi thư mục request đã có ledger; hàng G3 của `ask-user.md` chưa nhắc `docs(evolution)` và câu hỏi thứ hai (task 4) [Part 01] — bỏ: đã khớp với `measure()` ở bản hiện tại, kiểm lại 2026-12-08
- Pin `finish-branch.md` chưa kiểm thứ tự `docs(evolution)` → merge → merged (task 4) [Part 01] — bỏ: bổ sung độ phủ, không có lỗi cụ thể
- `pack-guard.test.mjs` ca chặn `evolution/clusters.md` xanh sẵn vì `evolution` ngoài `allowTop`; hai khẳng định `deny.includes` chung một test (task 7) [Part 01] — bỏ: `evolution` đã bị chặn bởi `allowTop`, ca chỉ thừa
- Test chưa kiểm vế "không chép file vào repo aip" khi `report`; `clusterIncidents` có hai nguồn core (`i.core`, `measures[0].core`) (task 1) [Part 02] — bỏ: bổ sung độ phủ
- `scrubClusters` giữ `cause.id` trùng tên artifact aip kể cả khi trùng tên project; `renderClusters` mặc định `repoFiles` rỗng nên gom mọi id vào `ngoai-aip` mà không báo (task 2) [Part 02] — gộp follow-up F1 (evol và aip-evolve: neo gốc, dò version core, scrub/close/readClusters)
- `closeCluster` trả `closed: true` mà không kiểm phép thay có khớp; ref, plugin và cụm không ràng nhau; chưa có ca ref tuyệt đối (task 3) [Part 02] — gộp follow-up F1 (evol và aip-evolve: neo gốc, dò version core, scrub/close/readClusters)
- `readClusters` trả `[]` không báo khi tiêu đề bảng bị sửa tay; thẻ cụm mở dùng class `w` ngoài brief (task 5) [Part 02] — gộp follow-up F1 (evol và aip-evolve: neo gốc, dò version core, scrub/close/readClusters)
- `sanitizeText` lọc thừa cụm chữ nối bằng một dấu `/` (và/hoặc); project có `docs/requests` nhưng chưa có `evol.jsonl` vẫn được tính; dedupe `--project` không chuẩn hoá hoa/thường ổ đĩa (review cuối) [Part 02] — bỏ: nit, tác động thấp

## Ảnh hưởng spec
- evolution: thêm R1, thêm R2, thêm R3, thêm R4, thêm R5
- cli-wizard: đổi R11

Capability `evolution` chưa có `docs/specs/evolution/spec.md`; bước gộp của part 01 tạo nó từ `spec.template.md` với R1–R3 và thêm dòng vào `docs/specs/README.md`; part 02 thêm R4–R5. Gợi ý nội dung R: R1 bước tự rà soát cuối workflow (AC1.x); R2 bảng phân loại và `evol.jsonl` (AC2.x); R3 nhắc và W28 (AC3.x); R4 `aip-evolve` (AC4.x); R5 tab (AC5.x). Gói ranh giới (R6 của request: pack-guard, version) ghi vào R3 hoặc spec `projection`, plan chốt khi gộp.

## Ngoài phạm vi và anti-goal
- Không tự sửa skill không qua người duyệt; không dashboard xu hướng phức tạp; không chạy eval model mặc định; không gửi dữ liệu ra dịch vụ ngoài; không chép dữ liệu thô của project vào repo aip.
- Không đưa mã nguồn hay nội dung bí mật của project vào repo aip; không ghi `evol.jsonl` khi người dùng chưa xác nhận; không để bước tự rà soát chặn merge khi người dùng chọn bỏ qua.
- Không sửa danh sách file được giữ (R6/W27) của closure-hygiene: nhánh đó thêm `evol.jsonl` vào danh sách; khi gộp kiểm AC3.7.
- Không đánh số lại các bước của `finish.md` hay `workflow-bugfix`.
- Hook nhắc không bao phủ bugfix (không có ledger nên không có mốc "đã xong"); bugfix chỉ có quy trình ở Bước 9.

## Ràng buộc
- Core ship trong gói npm; `evolution/`, `.claude/skills/aip-evolve/` và `workflows/` không ship (`pack-guard`).
- Mọi nội dung chiếu ra đổi thì bump version và chạy `node cli/lib/versions.mjs --lock`; `npm test` đỏ nếu khoá lệch build.
- Mỗi lần gọi Bash một lệnh; commit qua `git-workflow`, không `Co-Authored-By`; không merge, không push khi người dùng chưa xác nhận.
- Hook zero-dep, fail-open.
- Giữ nguyên: nhánh chặn của `gate-stop.mjs` (sửa code mà chưa chạy test), nội dung `SessionStart`, cảnh báo W1–W24 của `check-request.mjs`, 9 bước của `workflow-bugfix` và `graph.json`, cách merge local của `finish.md` khi người dùng bỏ qua tự rà soát.

## Kiểm thử
| AC | Tầng |
|---|---|
| AC1.1–AC1.5 | pin nội dung (`test/content/60-aip-evolution-loop.pin.mjs`): chuỗi bắt buộc trong `finish.md`, `WORKFLOW.md` bugfix, hai prompt; contract hiện có của graph giữ 9 bước |
| AC1.6, AC2.5–AC2.6, AC1.7 | `test/evol.test.mjs` (tham số hoá theo trường hợp lỗi của `validate`, `append`) |
| AC2.1 | pin + `evol.mjs` đọc JSON |
| AC2.2–AC2.4 | `test/evol.test.mjs` với ledger mẫu và so với `parseLedger` thật; ca không có version |
| AC2.7 | pin nội dung `finish.md` (số commit trong thẻ G3) và `WORKFLOW.md` bugfix (hai commit) |
| AC2.8 | test `check-request` và `status.test.mjs` với thư mục chỉ có `evol.jsonl` |
| AC3.1–AC3.4 | test `decide` của `gate-stop.mjs` với `deps` tiêm, cộng một lần chạy tiến trình thật |
| AC3.5–AC3.6 | test `check-request` (tham số hoá), contract đọc hai hằng |
| AC3.7 | lúc gộp, ở closure-hygiene |
| AC4.x, AC5.x | part 02: `cluster.mjs` test với hai project mẫu |
| AC6.1 | `test/pack-guard.test.mjs` |
| AC6.2–AC6.3 | `npm test` và `node cli/lib/versions.mjs --lock` |

## Để builder quyết
- Tên và vị trí test hook và `check-request` theo mẫu đang có (xem `test/contract/90-hooks.contract.mjs`, `test/contract/35-artifact-templates.contract.mjs`).
- Chọn tên khoá JSON cuối cùng của `measure` nếu trùng chữ với `ledger-metrics`.
- Cách chia `finish.md` (chèn đoạn vào bước hay thêm mục H2 "Tự rà soát") sao cho Mục lục (hợp đồng 81) còn đúng.
- Dòng `Ruling:` ghi vào ledger khi người dùng chọn eval model hay bỏ qua tự rà soát.

## Rủi ro và câu hỏi mở
- **Giả định đã spike (đạt).** Version aip đọc được: lệnh chạy lại `ls ~/.claude/plugins/cache/ai-engineering-platform/core` cho nhiều thư mục version (nên không đoán theo thư mục kề), còn `~/.claude/plugins/installed_plugins.json` có khoá `<id>@ai-engineering-platform` kèm `version`, và `build/claude/plugins/core/.claude-plugin/plugin.json` có `version`. Vì vậy chọn hai nguồn này; thiếu cả hai thì `null`.
- **Giả định pack-guard (đã kiểm bằng đọc code).** `allowTop` của `pack.config.json` chỉ gồm `adapters`, `cli`, `core`, `plugins`, `templates`, nên `evolution/` đã bị chặn như thư mục lạ; thêm `^evolution/` vào `deny` làm lý do chặn rõ ràng và có test (AC6.1).
- **Giả định hook trong giới hạn thời gian (đã thành AC3.3).** Chưa đo trên máy thật ngoài bộ test; số thao tác bị chặn nên rủi ro thấp.
- **[Unverified] `systemMessage` hiển thị.** Tài liệu hook Stop mô tả `systemMessage` là cảnh báo cho người dùng; chưa kiểm hiển thị thật trong cả bản CLI và desktop. Nếu không hiển thị thì lời nhắc vô hình; plan part 01 có bước kiểm bằng `claude -p` hoặc ghi thành rủi ro còn lại.
- **[giả định]** Agent chấm theo bảng cố định cho kết quả đủ ổn để gom cụm; chưa đo độ lệch giữa hai lần chấm cùng một request (part 02 báo tỉ lệ bác để theo dõi).
- **[giả định]** Lượt quét độc lập tìm được bug mà review cuối bỏ sót với tần suất đủ để đáng chi phí; chưa có số. Chi phí mỗi request: hai subagent (quét, chấm) cộng một reviewer và một fixer khi có bug thật.
- **[giả định]** Người dùng có bản clone của các project cần đánh giá trên máy chạy `aip-evolve`.
- **Nhắc sớm sau `Part: complete`.** [Câu hỏi mở cho người dùng khi duyệt] Theo brief, ledger part xong cũng kích hoạt nhắc, nhưng bước tự rà soát chạy ở cuối cả request; trong request chia part, phiên part có thể nhắc sớm một lần (chỉ là thông điệp, một lần mỗi phiên). Câu hỏi cho người dùng khi duyệt: giữ đúng brief, hay chỉ nhắc sau `Plan: complete`?
- **Va chạm với closure-hygiene.** Hai nhánh cùng bump `core/.manifest.json`, `plugins/_versions.lock.json` và sửa `check-request.mjs`, `CLAUDE.md`, `finish.md`; nhánh gộp sau bump lại, chạy `--lock`, kiểm trùng số cảnh báo (W25–W27 so với W28) và số pin test (59 so với 60).
- **Builder check (một lần, subagent mới).** Trả 10 câu; đã xử lý: khoá `incident` (quyết định 13), hook chọn request theo tên (15), thư mục bugfix chỉ có `evol.jsonl` bị W1 và bị liệt kê như request mở (16), thứ tự commit bugfix (17), cách người dùng sửa hoặc bác ở G3 (14), bộ lọc tên file của part 02 (18), hai chỗ thiếu `calc:` (AC2.1, AC3.3); `safety` và `cause` định nghĩa ở quyết định 13; câu về `Part: complete` còn lại cho người dùng.
- **Baseline.** `npm test` ở worktree này đỏ một ca (`P4e AC1.3: Grep glob bí mật phụ thuộc full hiệu lực`, 11558 pass, 1 fail) vì file `.claude/aip-gate.json` cục bộ (git-ignore, `allowEnvFiles: true`) của người dùng; trên clone sạch cùng nhánh `node test/validate.mjs --build` cho 11559 pass, 0 fail. Chạy full suite trên clone sạch khi cần kết quả không bị file đó làm lệch.
