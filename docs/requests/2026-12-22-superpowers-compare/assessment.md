# Đánh giá: so sánh skill của superpowers với aip

Ngày 2026-12-22. Chỉ đánh giá và đề xuất, chưa sửa skill, agent hay workflow nào.

## Nguồn đã đọc

- **superpowers**: nhánh `main` của `obra/superpowers`, commit `522986dabe61efd8bee711a6ffe30df679cf6195` (2026-12-12,
  "Release v7.1.0"). Đọc qua GitHub API và `raw.githubusercontent.com` (máy không có `gh`), không clone vào repo. Đọc toàn
  văn 15 `SKILL.md` dưới `skills/`, các file `references/` của `subagent-driven-development`, `builder-check-prompt.md`,
  và phần v7.0.0–v7.1.0 của `RELEASE-NOTES.md`. Các file còn lại chỉ đọc tiêu đề (xem "Phần chưa soát").
- **aip**: `master` tại `a6e67c59`. Đọc toàn văn `core/skills/{using-aip,brainstorming,plan-execution,git-worktree}/SKILL.md`,
  `plugins/engineering/skills/{engineering-tdd,engineering-debugging,engineering-plan-writing}/SKILL.md`; đọc đoạn liên
  quan của `plan-execution/references/{finish,inline,task-loop-review}.md`, `prompts/implementer.md`,
  `scripts/task-brief.mjs`, `brainstorming/references/clarify-core.md`, `workflows/feature/WORKFLOW.md`,
  `core/hooks/scripts/guard-bash.mjs`, `.claude/skills/{aip-add-content,aip-evolve}/SKILL.md`, `AGENTS.md`.
- **Lần đóng gap trước**: [ADR-0004](../../decisions/0004-aip-workflows-replace-superpowers.md),
  [`2026-10-23-workflow-self-sufficient`](../2026-10-23-workflow-self-sufficient/design.md) (so với superpowers 7.0.0),
  [`2026-10-29-superpowers-gap-closure`](../2026-10-29-superpowers-gap-closure/design.md),
  [`2026-10-20-verification-gate`](../2026-10-20-verification-gate/design.md),
  [`2026-10-31-brainstorming-routing`](../2026-10-31-brainstorming-routing/design.md),
  mục "Đối chiếu bên ngoài" của [`2026-11-12-skill-coverage-audit`](../2026-11-12-skill-coverage-audit/research/backlog.md).

## Kết luận

- Khung quy trình của superpowers đã vào aip qua hai đợt (ADR-0004 và gap-closure 2026-10-29). Trong 15 skill: 7 phủ
  đủ, 7 phủ một phần, 1 phủ một phần theo hướng khác (chẩn đoán phiên). Không có skill nào aip thiếu hoàn toàn.
- Lần so trước dùng superpowers **7.0.0**. Phần đáng xem lại nằm ở thay đổi của **7.0.1 → 7.1.0**: brainstorming bỏ
  đúng mẫu mở đầu mà aip còn giữ (dòng "có thể bỏ qua phần hỏi" kèm câu hỏi mở), brief của task chứa sẵn Global
  Constraints, executor tự tạo nhánh khi đang ở `main`, dọn worktree không xoá file chưa commit.
- aip rộng hơn hẳn ở phần domain (backend, frontend, data, ops), agent có `writeScope`, workflow pipeline có
  `graph.json`, hook chặn, cấu trúc request và chế độ part. superpowers không có phần nào tương đương.
- Đề xuất đầu bảng: (1) đo rồi rút gọn lượt mở đầu của làm rõ, (2) đưa Global Constraints vào brief, (3) công cụ chẩn
  đoán một phiên từ transcript. Chi tiết ở mục "Đề xuất".

## Bảng đối chiếu skill × skill

Mức phủ: **đủ** = cùng mục đích, các bước chính có mặt; **một phần** = có nhưng thiếu ý quan trọng hoặc chỉ áp trong
một ngữ cảnh hẹp hơn.

| superpowers | aip tương ứng | Mức phủ | Khác chính (quy trình, trigger, cổng duyệt) |
|---|---|---|---|
| `using-superpowers` | `core/skills/using-aip/SKILL.md` + hook `session-start` | đủ | Cùng luật "có khả năng thì gọi skill trước", cùng dòng SUBAGENT-STOP, bảng biện minh viết lại theo tình huống aip. aip nạp bootstrap bằng hook (plugin mode), superpowers nạp bằng hook và tham chiếu công cụ theo từng harness. superpowers có thêm "trước plan mode thì brainstorm". |
| `brainstorming` | `core/skills/brainstorming/` + `references/clarify-core.md` + `engineering-spec-writing` + `workflow-feature` bước 2 | một phần | Xem "Khác biệt 1". superpowers hỏi một câu mỗi lượt, không chào bỏ qua khi người dùng gọi rõ, có đường "thay đổi trình bày trọn trong một tin nhắn" duyệt ngay ở chat. aip gom thẻ tối đa 4 câu và luôn có dòng bỏ qua ở lượt đầu (`brainstorming/SKILL.md:44`, `clarify-core.md:11-13`). aip thêm `brief.md` + định tuyến bằng `route.mjs`; superpowers đi thẳng sang `writing-plans`. Cả hai có builder check và cổng duyệt design. |
| `writing-plans` | `plugins/engineering/skills/engineering-plan-writing/` | đủ | aip có đủ Global Constraints, Review Focus, Interfaces, tỉ lệ độ dài, tự soát (`references/self-review.md` mục 1–6), thêm `**Kind:**`, `**Phủ AC:**`, `check-request.mjs`. superpowers hỏi cách thực thi ngay khi giao plan; aip hỏi ở thẻ Cách thực thi đầu `plan-execution`. |
| `executing-plans` | `core/skills/plan-execution/references/inline.md` | đủ | Cùng ledger, `Ruling:`, review cuối bằng subagent mới. Khác: `task-done` của superpowers tự chạy test và chỉ ghi ledger khi xanh; `ledger.mjs` của aip chỉ kiểm dòng có `tests: … exit 0` (gap-closure chốt không viết script chạy test thay agent). superpowers tự tạo nhánh khi đang ở `main`; aip dừng hỏi trước mỗi commit trên nhánh protected (`plan-execution/SKILL.md:61`). |
| `subagent-driven-development` | `core/skills/plan-execution/` (vòng task, `references/task-loop*.md`, `prompts/`) | đủ | aip thêm agent domain theo `kind`, chế độ part, `agent_result`. Khác: vòng sửa 3 (aip, vòng 3 chạy opus) so với 5 (superpowers, vòng 4–5 agent mới mạnh hơn); brief của superpowers chèn sẵn goal + Global Constraints, brief aip chỉ có nguyên văn task (`task-brief.mjs:10,121`) và implementer tự đọc plan (`prompts/implementer.md:15`); superpowers có mục "⚠️ Cannot verify from diff" cho reviewer [Unverified: chưa thấy mục tương đương trong prompt aip]. Cách chấm finding khác nhau: xem "Khác biệt 3". |
| `test-driven-development` | `plugins/engineering/skills/engineering-tdd/` | đủ | Cùng luật đỏ trước, kiểm đỏ lại khi tạm vô hiệu bản sửa. aip mềm hơn ở "code viết trước test": superpowers bắt xoá, aip cho giữ phần còn đúng sau khi có test đỏ (`engineering-tdd/SKILL.md:52`). superpowers đòi chạy cả suite trước khi báo xong; aip chạy test hẹp mỗi bước, full suite một lần cuối (khớp `AGENTS.md` mục Testing). |
| `systematic-debugging` | `plugins/engineering/skills/engineering-debugging/` + `workflow-bugfix` | đủ | Cùng bốn pha, cùng trần 3 lần sửa. aip thêm `polluter-bisect.md`, `llm-failures.md`, mốc `git status --porcelain` để hoàn tác thử nghiệm. |
| `verification-before-completion` | `AGENTS.md` rule 6 + hook `gate-stop.mjs` + `plan-execution` "Không tuyên bố xong khi chưa có evidence" | đủ (khác dạng) | aip chặn bằng hook Stop (có sửa code mà chưa chạy lệnh kiểm sau đó thì chặn một lần). superpowers là skill có bảng "lời khẳng định → bằng chứng cần có". Hook chỉ kiểm "có chạy", không kiểm "đối chiếu báo cáo agent với diff"; phần đó nằm ở `plan-execution`. |
| `requesting-code-review` | `backend-code-review`, `frontend-code-review`, agent `*-reviewer`, `plan-execution/references/prompts/final-review.md` | một phần | Trong vòng task: đủ. Ngoài vòng task: aip chỉ có review theo stack (Java/Spring, Python, React). Không có review chung cho stack khác, script, tài liệu. |
| `receiving-code-review` | `plan-execution/references/task-loop-review.md` mục "Nhận review" | một phần | aip xử lý finding của reviewer nội bộ (xếp nhóm theo AC, implementer xác minh trước khi sửa). Không có hướng dẫn cho review của người hoặc comment PR: hỏi hết mục chưa rõ trước khi sửa, grep xem tính năng có ai dùng (YAGNI), trả lời trong thread. Gap-closure 2026-10-29 đã xếp skill này vào ngoài phạm vi. |
| `dispatching-parallel-agents` | `core/skills/git-worktree/` + `references/parallel-agents.md` + `AGENTS.md:135` | một phần (khác chủ ý) | aip chỉ song song giữa part của plan ("never inside a part"). Không có hướng dẫn chạy nhiều subagent chỉ đọc để điều tra các lỗi độc lập cùng lúc. |
| `using-git-worktrees` | `core/skills/git-worktree/` | một phần | Cùng: hỏi đồng ý, `git check-ignore`, baseline trong worktree mới, kiểm worktree do công cụ tạo có chứa commit local (aip mục `isolation: worktree`, superpowers v7.1 bước kiểm `START_HEAD`). Thiếu: bước phát hiện "đã ở trong worktree" trước khi tạo, ưu tiên công cụ worktree gốc của harness (vd `EnterWorktree`). |
| `finishing-a-development-branch` | `plan-execution/references/finish.md` + `workflows/feature/references/finish-branch.md` + `git-worktree` mục dọn | đủ | Cùng 3 lựa chọn, test trên cây đã merge rồi mới commit (`finish.md:94`), không xoá nhánh khi chưa xác nhận. Dọn worktree của aip kiểm `status --short --ignored` và chép `.aip/runs/` trước khi xoá (`git-worktree/SKILL.md:53-64`), tương đương bản sửa v7.1. superpowers chép minor hoãn vào mô tả PR; aip chép vào `design.md` (được commit). |
| `writing-skills` | `.claude/skills/aip-add-content/` (không ship) + `test/routing/` + `scripts/eval-run.mjs` + `scripts/skill-size.mjs` | một phần | aip mạnh ở kiểm tĩnh (frontmatter, mẫu description, khung H2, trần 12.000 ký tự) và điểm routing. Thiếu phương pháp kiểm câu chữ: chạy baseline không có skill để thấy lỗi, viết skill nhắm đúng lỗi đó, chạy lại; micro-test với nhóm đối chứng; chọn dạng chỉ dẫn theo loại lỗi (cấm đoán cho lỗi kỷ luật, công thức đầu ra cho lỗi hình dạng). |
| `diagnosing-superpowers` | `.claude/skills/aip-evolve/` (không ship) + `evol.jsonl` + `plan-execution/references/self-review.md` | một phần (khác hướng) | aip gom sự cố có cấu trúc ghi lúc chạy, từ nhiều project. superpowers đọc transcript của một phiên để trả lời một câu hỏi cụ thể ("vì sao chậm", "vì sao bỏ plan"), 7 analyst song song, mọi finding có `path:line`, lọc dữ liệu riêng trước khi lập issue. aip không có công cụ đọc transcript một phiên. |

## Khác biệt đáng chú ý

### 1. Lượt mở đầu khi làm rõ

- aip: lượt đầu luôn gồm dòng "có thể bỏ qua phần hỏi" và một thẻ gom tối đa 4 câu, mỗi câu có đáp án khuyến nghị
  (`brainstorming/SKILL.md:44-47`; `clarify-core.md:9-13` cho `engineering-spec-writing`). Lý do gom thẻ được ghi ở
  `2026-10-31-brainstorming-routing/design.md:66`.
- superpowers 7.0.1 bỏ lời chào bỏ qua khi người dùng gọi brainstorming rõ ràng, sau phản hồi rằng câu hỏi mở đầu "rập
  khuôn". 7.1.0 thêm: yêu cầu đã rõ thì nhắc lại cách hiểu kèm phát hiện trong code rồi hỏi đúng một câu; skill tự kích
  hoạt thì kèm luôn thiết kế đề xuất ("If I were designing this myself…") để duyệt trong lượt đầu; thay đổi trình bày
  trọn được trong một tin nhắn thì duyệt tại chat, không design doc, không plan.
- Số liệu của superpowers (theo `RELEASE-NOTES.md` v7.1.0): câu hỏi "vì sao" ở lượt mở giảm từ 15/35 xuống 6/35 trong
  test của họ trên Claude Code. [Unverified] Tôi không chạy lại các test đó, và chưa có số tương tự cho aip.
- aip có cổng "đủ rõ và nhỏ thì làm thẳng" (`clarify-core.md:9`), nhưng cỡ "thay đổi nhỏ" của `workflow-feature` vẫn
  ghi `requirement.md`. Không có mức giữa "làm thẳng" và "ghi requirement".

### 2. Global Constraints không nằm trong brief

`task-brief.mjs` chỉ cắt nguyên văn từ `### Task <n>` tới heading kế tiếp rồi nối quy tắc worker
(`task-brief.mjs:10,121`). Implementer được dặn tự đọc mục Global Constraints và Review Focus trong plan
(`prompts/implementer.md:15`). superpowers 7.1.0 chuyển sang chèn goal và Global Constraints vào brief vì implementer bỏ
sót yêu cầu nằm trên Task 1 (issue #2493 theo release notes). [Inference] aip có cùng rủi ro, vì việc đọc thêm một mục
plan phụ thuộc vào việc agent làm theo một dòng chỉ dẫn; chưa có dữ liệu ledger nào cho thấy lỗi này đã xảy ra.

### 3. Cách chấm finding

- superpowers: chấm theo tác động lên người dùng hợp lý; spec im lặng về một đầu vào không có nghĩa đầu vào đó được phép
  làm hỏng chương trình (`executing-plans`, mục Final Review; `writing-plans`, Review Focus).
- aip: "đầu vào hợp lệ là đầu vào đúng kiểu và đúng miền mà design mô tả" và finding ngoài AC đổi hành vi đi thẻ G3,
  không tự sửa (`task-loop-review.md` mục "Nhận review").
- Đây là lựa chọn có chủ đích của aip (request scope-discipline). [Inference] Hai cách dẫn tới kết quả khác nhau ở đầu
  vào biên mà design không nêu: superpowers sửa trong nhánh, aip đẩy thành follow-up. Không đề xuất đổi khi chưa có dữ liệu.

### 4. Nhánh khi đang ở `main`/`master`

superpowers 7.1.0 tự tạo nhánh trước lần sửa đầu nếu đang ở `main`, không hỏi; số liệu của họ: trước bản sửa agent
commit lên `main` 21/21 lần. aip đòi nhánh `feature/<slug>` và dừng hỏi trước mỗi commit trên nhánh protected
(`plan-execution/SKILL.md:61`). Hook `guard-bash.mjs` chặn push lên nhánh protected (`guard-bash.mjs:11,459`).
[Unverified] Tôi không kiểm hook có hỏi khi **commit** lên nhánh protected hay không; nếu không, luật này chỉ là chỉ dẫn.

### 5. Kiểm câu chữ của skill

superpowers coi viết skill là TDD cho tài liệu: chạy kịch bản áp lực không có skill, ghi nguyên văn cách agent tự biện
minh, rồi mới viết. aip có `eval-run.mjs` và điểm routing, nhưng nhiều con số trong aip vẫn mang nhãn chưa đo: 3 vòng
sửa/task và trần 3 lần sửa (ADR-0004, mục Hệ quả), tác dụng của bootstrap (backlog của skill-coverage-audit ghi "chưa có
số kích hoạt sau đó").

## Chiều ngược lại: aip có, superpowers không có

- **Skill domain**: `backend` (10), `frontend` (12), `data`, `ops` (3); trong `engineering`: spec có AC đo được, ADR theo
  MADR, diagram PlantUML, quality/security gate (Sonar, OWASP, CWE), release notes, repo audit, task breakdown cho người,
  codebase onboarding, spec backfill, kiểm convention, văn phong, nghiên cứu API.
- **Agent domain có `writeScope`**, hook `guard-files` chặn ghi ngoài phạm vi; agent reviewer chỉ đọc theo stack.
- **Workflow pipeline** `feature`, `bugfix`, `security-review`, `performance` và `orchestrator`, mỗi cái có `graph.json`
  với `max_attempts`, cổng người duyệt.
- **Git**: `git-workflow` (Conventional Commits, `commit -F`, cấm attribution) và `git-release` (Gitflow, semver, tag).
- **Hook chặn cứng**: push lên nhánh protected, đọc file bí mật, attribution trong commit, Stop gate, chế độ quyền
  `guarded`/`confined`/`open` qua `aip-gate.json`.
- **Cấu trúc request**: `docs/requests/<ngày>-<slug>/` với requirement/design/plan, ID AC, `check-request.mjs` (luật W),
  spec sống ở `docs/specs/`.
- **Chạy nhiều phiên**: request chia part, `dispatch.mjs`, phiên part, `aip status` hiển thị tiến độ.
- **Contract đầu ra** `agent_result`, `spec_verdict`, `tdd`, `rulings`, kiểm bằng `result-check.mjs`.
- **Định tuyến model và phiên** theo tầng (`AGENTS.md` mục Model and session routing), handoff khi context đầy.
- **Vòng tiến hoá** `evol.jsonl` → `aip-evolve`.
- **Chiếu đa provider có version gate** (`versions.mjs --lock`). superpowers cũng chạy trên nhiều harness nhưng bằng
  manifest riêng cho từng nơi, không qua bước build.

## Đề xuất, xếp theo mức ảnh hưởng

Mỗi đề xuất là một request riêng nếu được chọn. Đổi nội dung chiếu thì bump `.manifest.json` của plugin sở hữu và chạy
`node cli/lib/versions.mjs --lock`.

### 1. Đo rồi rút gọn lượt mở đầu của làm rõ

- **Làm gì**: trước hết thêm eval cho lượt mở đầu (đếm câu hỏi thừa, số lần hỏi điều code đã trả lời, số lần build
  trước khi duyệt). Sau đó cân nhắc: bỏ dòng "bỏ qua phần hỏi" khi người dùng gọi skill rõ ràng; yêu cầu đã rõ thì nhắc
  lại cách hiểu + một câu thay vì thẻ 4 câu; skill tự kích hoạt thì kèm thiết kế đề xuất để duyệt ngay; thêm mức "thay
  đổi trình bày trọn trong một tin nhắn", duyệt tại chat, không `requirement.md`.
- **File**: `core/skills/brainstorming/SKILL.md`, `core/skills/brainstorming/references/clarify-core.md`,
  `plugins/engineering/skills/engineering-spec-writing/SKILL.md`, `workflows/feature/references/clarify.md`,
  `workflows/feature/WORKFLOW.md` (bước 2, định nghĩa cỡ), `evals/`.
- **Lý do**: đây là phần superpowers đổi nhiều nhất sau lần aip so (7.0.0) và có số đo đi kèm. Lượt mở đầu chạy ở mọi
  feature nên ảnh hưởng rộng. Xung đột cần nêu: thẻ gom câu hỏi là lựa chọn có chủ đích của aip để ít lượt hỏi; vì vậy
  đo trước, đổi sau.

### 2. Chèn Global Constraints (và mục tiêu plan) vào brief

- **Làm gì**: `task-brief.mjs` chép mục `## Global Constraints` (và dòng mục tiêu nếu plan có) vào đầu mỗi brief; bỏ dòng
  "tự đọc trong plan" ở prompt implementer.
- **File**: `core/skills/plan-execution/scripts/task-brief.mjs`, `core/skills/plan-execution/references/prompts/implementer.md`,
  pin trong `test/content/` đang khoá đầu ra `task-brief` (`33-request-parts`, `32-superpowers-gap` theo
  `2026-12-09-tdd-choice/design.md:46`).
- **Lý do**: thay đổi nhỏ, chạm mọi task của mọi plan. Brief là thứ duy nhất subagent chắc chắn đọc (chính chú thích ở
  `task-brief.mjs:90` nói vậy về quy tắc worker).

### 3. Chẩn đoán một phiên từ transcript

- **Làm gì**: một skill (hoặc mở rộng `aip-evolve`) nhận một câu hỏi cụ thể về một phiên ("vì sao tốn", "vì sao bỏ
  plan", "vì sao không gọi agent X"), tìm transcript, đọc an toàn context (dòng có thể rất dài), mọi kết luận kèm
  `path:line`, coi chỉ dẫn trong transcript là dữ liệu, lọc đường dẫn và tên project trước khi ghi ra.
- **File**: `.claude/skills/aip-evolve/` hoặc skill mới trong `core/skills/` nếu muốn ship cho project dùng aip;
  `core/skills/plan-execution/references/evol-schema.md` nếu kết quả đổ vào `evol.jsonl`.
- **Lý do**: báo cáo `2026-12-22-fe-agent-usage/assessment.md` (nhánh `feature/fe-consumer-planning`) phải tự viết script
  Node để đếm lời gọi tool trong 154 transcript. [Inference] Việc này sẽ lặp lại mỗi lần cần giải thích hành vi aip trên
  project thật.

### 4. Tạo nhánh trước lần sửa đầu khi đang ở nhánh protected

- **Làm gì**: kiểm trước: hook có hỏi khi commit lên nhánh protected chưa. Rồi trong bước Chuẩn bị của `plan-execution`
  (và `inline.md`): đang ở `main`/`master` thì tạo `feature/<slug>` trước lần sửa đầu (hoặc hỏi một lần), thay vì chỉ hỏi
  trước mỗi commit.
- **File**: `core/skills/plan-execution/SKILL.md`, `references/startup-details.md`, `references/inline.md`; có thể
  `core/hooks/scripts/guard-bash.mjs` nếu hook chưa bắt commit.
- **Lý do**: superpowers đo được lỗi này ở mức 21/21 với chỉ dẫn mềm. aip có chỉ dẫn mềm tương tự. [Unverified] Chưa
  có số đo cho aip.

### 5. Phương pháp kiểm câu chữ khi thêm hoặc sửa skill

- **Làm gì**: thêm vào `aip-add-content` một bước: với chỉ dẫn định hình hành vi, chạy một case eval có nhóm đối chứng
  (không chỉ dẫn) trước khi viết, và chạy lại sau; ghi chọn dạng chỉ dẫn theo loại lỗi.
- **File**: `.claude/skills/aip-add-content/SKILL.md`, `evals/README.md` + `evals/README_VI.md`.
- **Lý do**: biến các nhận định "[Inference] chưa đo" thành số. Chỉ chạm skill dự án nên không cần bump version.

### 6. Song song điều tra chỉ đọc cho lỗi độc lập

- **Làm gì**: cho phép `engineering-debugging` và `workflow-bugfix` giao nhiều subagent chỉ đọc cùng lúc khi có nhiều lỗi
  độc lập (khác file test, khác subsystem); sửa vẫn tuần tự.
- **File**: `plugins/engineering/skills/engineering-debugging/SKILL.md`, `workflows/bugfix/WORKFLOW.md`, và câu
  "Parallelize only between parts" ở `core/agents/AGENTS.template.md` (giữ `AGENTS.md` trùng byte).
- **Lý do**: hiện baseline cấm mọi song song trong một part, kể cả việc chỉ đọc. Ảnh hưởng thấp hơn các mục trên; đổi
  baseline tốn ngân sách floor.

### 7. Nhận review từ người hoặc comment PR

- **Làm gì**: một reference (không phải skill mới) trong `git-workflow` hoặc `plan-execution`: hỏi hết mục chưa rõ trước
  khi sửa, kiểm finding với code thật, grep xem tính năng có ai dùng, trả lời trong thread của comment.
- **File**: `core/skills/git-workflow/references/` (file mới) hoặc `core/skills/plan-execution/references/task-loop-review.md`.
- **Lý do**: lấp chỗ trống ngoài vòng task. Ưu tiên thấp vì gap-closure 2026-10-29 đã xếp mục này ngoài phạm vi và
  skill-coverage-audit chưa thấy bằng chứng dùng thật; chỉ làm nếu người dùng xác nhận có nhu cầu.

### 8. Worktree: phát hiện trước, ưu tiên công cụ gốc

- **Làm gì**: thêm bước 0 "đã ở trong worktree chưa" (so `git rev-parse --git-dir` với `--git-common-dir`) và nói khi
  nào dùng công cụ worktree của harness thay cho `git worktree add`.
- **File**: `core/skills/git-worktree/SKILL.md`.
- **Lý do**: nhỏ, tránh worktree lồng nhau và trạng thái harness không thấy.

### Không đề xuất lại

- Script chạy test thay agent rồi ghi ledger (như `task-done`): gap-closure 2026-10-29 chốt "Không tạo script chạy lệnh
  test thay agent".
- Visual companion dạng server: D8 của `2026-10-23-workflow-self-sufficient` đã bỏ; aip dùng widget/HTML cục bộ.
- Nâng vòng sửa từ 3 lên 5, hay bắt xoá code viết trước test: aip đã chọn khác, chưa có dữ liệu cho thấy lựa chọn đó sai.
- Bootstrap, TDD, debug, worktree, thực thi inline: đã làm ở gap-closure 2026-10-29.

## Phần chưa soát

- superpowers, chỉ đọc tiêu đề hoặc không đọc: `writing-skills/references/*` (gồm `anthropic-best-practices.md` 46 KB,
  `testing-skills-with-subagents.md`, `discovery.md`), `brainstorming/visual-companion.md` và `scripts/`,
  `diagnosing-superpowers/{prompts,templates,references}/*`, toàn văn `implementer-prompt.md`, `task-reviewer-prompt.md`,
  `re-review-prompt.md`, `code-reviewer.md`, `writing-good-tests.md`, các script `task-brief`/`sdd-workspace`/`task-done`,
  `using-superpowers/references/*`, toàn bộ `tests/`.
- aip, chưa đọc toàn văn: `task-loop.md`, `inline.md`, `startup-details.md`, `kinds.md`, `prompts/task-review.md`,
  `workflows/feature/references/*`, `workflows/bugfix/WORKFLOW.md`, các file agent.
- Không chạy eval hay test nào; mọi so sánh hành vi là so tài liệu. Số liệu của superpowers lấy từ release notes của họ,
  chưa kiểm lại.
- Chưa kiểm hook có hỏi khi commit lên nhánh protected (đề xuất 4).
- Chưa kiểm prompt task review của aip có mục tương đương "Cannot verify from diff" hay không.
