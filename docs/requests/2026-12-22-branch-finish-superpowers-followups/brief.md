# Brief: skill kết thúc nhánh và các đề xuất 1–5 từ so sánh superpowers
- Ngày: 2026-12-22
- Trạng thái: approved

## Vấn đề và loại việc

Feature của repo aip, làm thành một request chia part, các part chạy tuần tự. Có bốn nhóm việc:

1. **Skill core mới cho kết thúc nhánh.** Skill làm full suite, G3, merge local, dọn worktree, dọn nhánh, archive phiên đã
   idle. `plan-execution`, `workflow-feature`, `workflow-bugfix`, phiên part và phiên phụ chỉ gọi skill này, không chép
   lại bước. Người dùng gọi trực tiếp được khi muốn "dọn nhánh/worktree/phiên".
2. **Đề xuất 1–5** của [`2026-12-22-superpowers-compare/assessment.md`](../2026-12-22-superpowers-compare/assessment.md):
   (2) chèn Global Constraints vào brief của task; (4) tạo nhánh trước lần sửa đầu khi đang ở nhánh protected; (3) chẩn đoán
   một phiên từ transcript, làm bằng cách mở rộng `aip-evolve`; (5) phương pháp kiểm câu chữ skill bằng eval có nhóm đối
   chứng trong `aip-add-content`; (1) đo rồi rút gọn lượt mở đầu của phần làm rõ.

3. **Sửa từ cụm lỗi** (thêm sau khi duyệt, người dùng chọn gộp vào request này; nguồn `evolution/clusters.md` ngày
   2026-12-22, và 4 sự cố tự rà soát của run 2026-12-21 ở nhóm 4). Sáu sửa cục bộ, chỗ đã kiểm trên master `a6e67c59`:
   - `skill-day-sai-lenh:plan-execution`: `extractSignals` trong `plan-execution/scripts/runtime-signals.mjs:65-66` chưa bỏ
     dòng user có `isCompactSummary`, trong khi `core/hooks/scripts/gate-stop.mjs:91` đã bỏ. Ba request ở ba bản core khác
     nhau gặp lại; tự rà soát của run 2026-12-21 (nhóm 4) ghi thêm 4 tín hiệu correction giả cùng nguyên nhân. Sửa một
     dòng lọc kèm test hồi quy.
   - `review-bo-sot:plan-execution` (12 sự cố, từ core 1.43 tới 1.59) và 2 sự cố cùng loại ở reviewer Bước 8 của
     `workflow-bugfix`: lượt quét độc lập liên tục bắt bug mà review từng task và review cuối bỏ qua, phần lớn là dạng đầu
     vào biên của logic mới và lệnh phá huỷ do hướng dẫn mới đặt ra. Mười mục của `references/prompts/final-review.md`
     (dòng 30-50) không có mục nào đòi thử các dạng đầu vào đó. Thêm một mục vào prompt review cuối và reviewer Bước 8.
     Run 2026-12-21 (nhóm 4) thêm một sự cố major cùng loại: lượt quét sửa 3 bug vi phạm AC mà review bỏ sót hoặc hạ xuống
     minor. Mục mới cần nêu thêm: dữ liệu đã xoá mềm (`deleted=1`), thời điểm lấy mốc thời gian so với lời gọi ra ngoài, và
     nhắc lại rằng finding vi phạm AC không được hạ xuống minor (mục 8 của `final-review.md` đã nói, nhưng reviewer vẫn hạ).
   - `skill-day-sai-lenh:artifact-templates` (run 2026-12-21, minor): `check-request.mjs` báo 14 W9 "file test chưa tồn tại"
     dù file có thật ở repo của part. Đã chạy lại bằng `check-request.mjs` của master `a6e67c59` trên request đó: vẫn 14 W9.
     `check-request.mjs:729-742` chỉ tra repo của part khi `## Bảng part` có cột Repo, mà design của run không có cột này.
     [giả định] Nguyên nhân gốc là skill viết design và plan để trống cột Repo khi part nằm ở repo khác. Hướng sửa: spec/plan
     writing bắt buộc điền cột Repo khi part ở repo khác, và `check-request` gợi ý thiếu cột Repo khi W9 dồn ở một part.
   - `skill-day-sai-lenh:plan-execution`: mục "Biến thể bugfix" của `references/self-review.md:150-160` không ghi đè bước 1
     (`git diff <merge-base>..HEAD`) và bước 2 (commit bản sửa), trong khi `workflows/bugfix/references/commit.md` chỉ commit
     sau khi duyệt diff. Nêu rõ diff cây làm việc, gồm file chưa theo dõi, và không commit trước duyệt.
   - `skill-day-sai-lenh:plan-execution`: `SKILL.md:52` giao sửa finding cho agent domain theo kind, còn `kinds.md:19` giao
     task TOOLING cho session chính. Ghi ngoại lệ TOOLING vào bảng "Ai làm gì".
   - Lệnh `cluster.mjs` của `aip-evolve`: `knownCauseIds` (`.claude/skills/aip-evolve/scripts/cluster.mjs:104-108`) lấy tên
     từ đoạn đường dẫn nên `workflow-bugfix`, `workflow-feature` bị xếp `ngoai-aip` dù là workflow thật. Thêm tên workflow
     từ `workflows/<dir>/WORKFLOW.md`, ghi lại `clusters.md`.

4. **Giảm thao tác của plan-execution** (thêm sau khi duyệt, người dùng chọn gộp vào request này). Nguồn: đọc ledger,
   events và file run của một request thật chạy 2026-12-21, 4 repo, 4 part, 11 task, 88 file run (28.801 dòng), review cuối
   0 blocker, 0 major. Ba sửa:
   - **Plan không đòi full suite trong Step của task.** Plan sinh ra ghi "Step 3: chạy full suite" trong khi
     `plan-execution/references/prompts/implementer.md:30` cấm full suite trong vòng task. Ledger ghi 4 Ruling hạ nhãn, tự rà
     soát của run ghi 5 lượt (sự cố major); session vẫn tự chạy full suite sau từng task, làm mất tác dụng của "suite một lần
     mỗi nhánh".
     `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` không có câu nào về việc này. Thêm
     quy tắc Step chỉ chạy test hẹp; cân nhắc cảnh báo trong `check-request.mjs`.
   - **Review cuối gọn hơn.** Khoảng 12 agent cho 4 repo (reviewer và auditor mỗi repo, cộng lượt quét); diff nạp hai lần
     (gói review cuối 9.066 dòng, diff lượt quét 8.467 dòng). Repo chỉ có 1 task đã review sạch thì không gọi lại reviewer;
     auditor chạy một lần cho cả request; lượt quét dùng chung file diff với review cuối. File đụng:
     `references/prompts/final-review.md`, `references/self-review.md`, phần nhiều repo của `references/finish.md`.
   - **Kiểm hạ tầng test lúc viết plan và không hỏi lại Ruling người dùng đã chốt.** Một repo frontend chỉ có môi trường test
     node, test-writer bị chặn, 2 Ruling ngược nhau, mất khoảng 2 giờ. Thêm vào tự soát của `engineering-plan-writing`
     (`references/self-review.md`) mục kiểm môi trường và thư viện test cho task có `- Test:`. Ruling ghi "người dùng chốt"
     truyền xuống reviewer cuối là đã quyết, không gắn lại nhãn "cần người dùng quyết" (`references/prompts/final-review.md`
     mục 2).

Điểm đặc biệt: part 1 sửa chính đường kết thúc mà các part sau sẽ đi qua, và đề xuất 1 sửa chính skill `brainstorming`
đang dùng để viết brief này.

## Vì sao bây giờ và thành công trông thế nào

Người dùng nhiều lần phải tự chat để dọn worktree, phiên và nhánh. Hiện có 7 worktree còn treo dưới `.claude/worktrees/`.

Thành công:
- Xong một nhánh, dù đi qua plan, qua part hay ở phiên phụ, không còn worktree, nhánh hay phiên đã merge nào treo lại mà
  người dùng phải nhắc tay. Thứ gì còn dở thì được giữ và liệt kê kèm lý do.
- Merge local chạy được khi nhánh gốc đang do worktree chính giữ, không còn dừng ở lỗi chặn.
- Mọi nơi gọi kết thúc nhánh chỉ còn một dòng gọi skill.
- Đề xuất 1–5 xong theo mô tả trong `assessment.md`. Riêng đề xuất 1 có số đo trước và sau.

## Goal, non-goal, anti-goal

- Goal: một nguồn duy nhất cho kết thúc nhánh. Phạm vi dọn là mọi worktree, nhánh (kể cả nhánh harness tạo, `claude/...`,
  tên ngẫu nhiên) và phiên phụ đã merge và sạch.
- Goal: đề xuất 2, 4, 3, 5, 1 theo thứ tự đó, mỗi đề xuất một part.
- Khoá `cleanup` (người dùng chốt): giữ như cũ. Thiếu hoặc `false` thì skill tự liệt kê đủ worktree, nhánh, phiên sẽ dọn
  và hỏi **một câu gộp**; `cleanup: true` thì dọn luôn. Không đổi mặc định của `autonomy.mjs`.
- Archive phiên (người dùng chốt): chỉ phiên liên kết (do phiên đang kết thúc hoặc phiên gốc của nó mở), đã idle và có
  nhánh đã merge. Phiên người dùng tự mở thì chỉ liệt kê, không archive.
- Đề xuất 1 (người dùng chốt): part đó chỉ làm eval và đo baseline, rồi trình số đo kèm từng thay đổi đề xuất; người dùng
  chọn thay đổi nào được áp. Đây là điểm dừng thêm duy nhất, chỉ cho part này.
- Non-goal: không tách skill kiểm chứng trước khi báo xong; phần đó giữ ở hook Stop `gate-stop.mjs` và rule 6 của
  `AGENTS.md`.
- Non-goal: không đổi cổng duyệt G1, G2, G3; không thêm khoá autonomy mới.
- Anti-goal: tự push; xoá phiên (chỉ archive, vì archive đảo ngược được); xoá file chưa commit hay worktree còn thay đổi;
  `git branch -D`, `git worktree remove --force`, `rm -rf` worktree.

## Hiện trạng và tham khảo đã thấy

- Kết thúc nhánh nằm ở `core/skills/plan-execution/references/finish.md`: G3, "Merge local theo khoá", "Dọn theo khoá"
  (dòng 149–155), "Đóng phiên con" (dòng 157–169). Phần dọn chỉ chạy sau khi merge local qua file này xanh. Phạm vi chỉ gồm
  nhánh feature của request và nhánh `worktree-<slug>-p<nn>`. Khoá `cleanup` mặc định `false`
  (`plan-execution/scripts/autonomy.mjs:13`); khi đó skill hỏi một câu gộp xoá nhánh và đóng phiên con.
- Nhánh gốc bị worktree khác giữ thì checkout thất bại, và `finish.md:91` coi đó là lỗi chặn rồi dừng.
- Phần dọn worktree còn có ở `core/skills/git-worktree/SKILL.md` (mục "dọn worktree", dòng 51–75). Workflow trỏ tới kết
  thúc nhánh qua `workflows/feature/references/finish-branch.md` (chưa đọc toàn văn).
- Kiểm chứng trước khi báo xong: hook `core/hooks/scripts/gate-stop.mjs`
  ([`2026-10-20-verification-gate`](../2026-10-20-verification-gate/design.md)).
- Đề xuất 1–5: chi tiết, file sẽ đụng và lý do ở `assessment.md`, mục "Đề xuất".
- Phiên test-gate-be-fe (nhánh `feature/test-gate-per-side`, ledger tới Task 7) sửa các file của `plan-execution`. Phiên đó
  merge vào master ở G3 của nó; request này cắt nhánh từ master sau lần merge đó.
- Chưa xem: `workflows/bugfix/references/commit.md`, `plan-execution/references/task-loop-parts.md` (bước archive phiên part),
  `plan-execution/references/orchestrator.md`, và các pin test đang khoá `finish.md`.

## Hướng đã cân nhắc

- **A. Skill core mới gộp toàn bộ phần kết thúc — chọn.** Chuyển nội dung `finish.md` và phần dọn của `git-worktree` vào
  skill mới; `finish.md` và mọi nơi gọi chỉ còn một dòng gọi skill. Merge khi nhánh gốc do worktree khác giữ thì chạy merge
  ở chính worktree đó (`git -C <worktree>`), nếu cây đó sạch. Đánh đổi: sửa nhiều file và các pin test đang khoá `finish.md`.
- B. Giữ `finish.md`, thêm skill mỏng chỉ dọn. Ít sửa hơn, nhưng merge và G3 vẫn rải ở các workflow và việc nhánh gốc bị
  giữ vẫn chưa xử lý. Loại.
- C. Như A nhưng phần merge và dọn chạy bằng script Node. Ổn định hơn nhưng thêm code; archive phiên cần công cụ của harness
  mà script không gọi được. Loại.

## Quyết định của agent

- Slug `branch-finish-superpowers-followups`; brief đặt trên nhánh `feature/superpowers-compare`, cạnh `assessment.md`.
- Thứ tự part: skill kết thúc nhánh → sửa từ cụm lỗi → giảm thao tác → 2 → 4 → 3 → 5 → 1. Đặt hai part sửa ngay sau part 1
  vì cùng đụng `plan-execution` và mỗi sửa đều nhỏ; part giảm thao tác đụng phần review cuối mà part 1 vừa chuyển sang
  skill kết thúc nhánh, nên chạy sau part 1.
- Route đề xuất `workflow-feature`, vì cần design, plan cho từng part và vòng task.
- `phạm-vi: code-be` theo tiền lệ các brief trước của repo aip (việc sửa script, test, có thể cả hook).
- Phạm vi dọn an toàn: nhánh không có commit riêng (tip trùng nhánh gốc) không tính là "đã merge"; worktree đang có phiên
  chạy hoặc chờ người dùng thì không gỡ; worktree còn file chưa commit hay mục ignored không tái tạo được thì giữ.
- Toàn bộ `finish.md` (docs, spec sống, `check-request`, tự rà soát, gom `Ruling:`, nhiều repo, G3, merge, push + PR, dọn)
  chuyển sang skill mới; `plan-execution` chỉ còn dòng gọi skill.
- Gọi trực tiếp skill để "dọn" thì chỉ dọn thứ đã merge, không bao giờ merge. Muốn kết thúc nhánh hiện tại thì skill chạy đủ
  chuỗi, giữ G3.
- Phiên đang chạy trong chính worktree cần gỡ thì không tự gỡ: liệt kê kèm lệnh, hoặc để phiên gốc gỡ sau khi archive phiên đó.
- Bắt đầu request khi `feature/test-gate-per-side` đã merge vào `master` (chưa merge lúc viết brief); không cắt từ master cũ.
- Đề xuất 4 chỉ sửa `plan-execution` (và `inline.md`): đang ở nhánh protected thì tự tạo `feature/<slug>` trước lần sửa đầu,
  không hỏi. Sửa hook `guard-bash` chỉ khi kiểm thấy hook chưa hỏi khi commit lên nhánh protected.

## Phần đoán

- [giả định] Đặt 5 trước 1 vì đề xuất 1 cần đúng phương pháp eval của đề xuất 5.
- [giả định] Ba lý do khiến người dùng phải tự dọn (bước dọn chỉ chạy sau merge qua `finish.md`; nhánh gốc bị worktree chính
  giữ; worktree harness tạo nằm ngoài phạm vi) là đủ. Người dùng chưa trả lời câu hỏi về lần gần nhất phải tự dọn.
- [giả định] Archive được phiên phụ do phiên khác mở, miễn công cụ quản lý phiên liệt kê được phiên đó.

## Định tuyến
loại-việc: feature
phạm-vi: code-be
đầu-ra-mong-đợi: skill core kết thúc nhánh tự merge và dọn worktree, nhánh, phiên; sáu sửa từ cụm lỗi; ba sửa giảm thao tác; đề xuất 2, 4, 3, 5, 1 làm xong theo part
rủi-ro: sửa đường kết thúc nhánh đang dùng có thể làm hỏng merge local hoặc dọn nhầm worktree của phiên khác
ứng-viên-route: [workflow-feature]
route-đã-duyệt: workflow-feature
