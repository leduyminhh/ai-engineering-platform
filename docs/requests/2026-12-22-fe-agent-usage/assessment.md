# Đánh giá: vì sao agent frontend ít được gọi

Ngày 2026-12-22. Phạm vi: các project dưới `E:\Company` (người dùng chỉ định). Chỉ đánh giá và đề xuất, chưa sửa skill,
agent hay workflow.

## Kết luận

Plugin `frontend` đã cài và agent của nó được chọn đúng khi việc đi qua `plan-execution`. Agent frontend ít được gọi vì
**phần lớn việc frontend không đi qua `plan-execution`**, và phần đi qua thì gần như toàn task `FE-INT`.

- 75% lượt sửa file frontend (954/1271) nằm ngoài phiên có gọi `plan-execution`; agent frontend làm 0 lượt trong số đó.
- Trong phiên có `plan-execution`, agent frontend làm 76% lượt sửa file frontend (241/317).
- Riêng một phiên chiếm 53% lượt sửa (673/1271): chuyển 5 repo frontend theo một đợt viết lại backend mà plan không có
  task frontend nào.

## Cách đo

- 154 phiên có transcript trong `~/.claude/projects/E--Company*`, từ 2026-10-02 đến 2026-12-22, gồm cả worktree. Đếm
  bằng script Node, khử trùng theo id của lời gọi tool vì phiên fork và resume chép lại lịch sử.
- 238 file `plan*.md` (bỏ `_TEMPLATE`), 41 ledger, 39 `events.jsonl`, 7 `evol.jsonl`.
- "Lượt sửa" là một lời gọi `Edit`/`Write`/`MultiEdit`, không phải số dòng hay số file. File frontend được nhận theo đuôi
  (`tsx`, `jsx`, `vue`, `css`, `scss`, `less`, và `ts`/`js`/`html` nằm trong thư mục kiểu `*-web`, `*-ui`, `fe`). Đây là
  phép gần đúng.
- "Phiên có `plan-execution`" nghĩa là chính phiên đó có lời gọi Skill `core:plan-execution`. Phiên nối tiếp từ phiên khác
  mà không gọi lại skill bị tính là ngoài.

## Số lần gọi agent theo project

| Project (dưới `E:\Company`) | FE impl | FE test | FE data | FE review | FE fix | BE impl | BE review | BE test | BE fix | general-purpose |
|---|---|---|---|---|---|---|---|---|---|---|
| `IOC\GIALAI_IOC\Dashboard\dashboard-web` | 0 | 1 | 4 | 4 | 0 | 0 | 0 | 0 | 0 | 1 |
| `IOC\GIALAI_IOC\IAM\platform-ui` | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| `IOC\GIALAI_IOC\IOT\fe-iot-web` | 1 | 0 | 4 | 4 | 0 | 0 | 0 | 0 | 0 | 0 |
| `IOC\HCM_IOC\IAM\iam-web` | 1 | 0 | 6 | 7 | 0 | 0 | 0 | 0 | 0 | 22 |
| `IOC\KH_IOC\V2\IAM` | 0 | 0 | 4 | 4 | 0 | 17 | 12 | 0 | 1 | 24 |
| `KHO\HCM_TTCDS\qlvb-fe` | 1 | 0 | 0 | 0 | 0 | 7 | 13 | 0 | 0 | 3 |
| `KHO\HCM_TTCDS\qlvb-be` | 0 | 0 | 0 | 0 | 0 | 1 | 2 | 0 | 0 | 0 |
| `IOC\GIALAI_IOC\IAM\be-iam` | 0 | 0 | 0 | 0 | 0 | 119 | 158 | 1 | 3 | 90 |
| Thư mục không có `.aip` | 2 | 0 | 2 | 12 | 3 | 100 | 161 | 18 | 16 | 159 |
| **Tổng** | **5** | **1** | **21** | **32** | **3** | **244** | **346** | **19** | **20** | **299** |

`frontend-e2e-test-writer`, `frontend-performance-analyst` và `backend-performance-analyst`: 0 ở mọi project. `jenkins-platform`
chỉ có 2 lời gọi bỏ trống `subagent_type` nên không nằm trong bảng.

### Ai sửa file

| Phía | Phiên chính | Agent domain | general-purpose | Không rõ | Tổng |
|---|---|---|---|---|---|
| Frontend | 756 | 241 (19%) | 274 | 0 | 1271 |
| Backend | 727 | 1155 (57%) | 3 | 136 | 2021 |

Bỏ phiên lớn nói ở nguyên nhân 1 thì tỷ lệ agent frontend là 40% (241/598).

### 27 phiên có sửa file frontend

| Quy trình của phiên | Số phiên | Phiên chính sửa | Agent FE sửa | general-purpose sửa |
|---|---|---|---|---|
| Có `plan-execution` | 10 | 76 | 241 | 0 |
| superpowers thực thi plan | 1 | 10 | 0 | 0 |
| Workflow, không `plan-execution` | 1 | 4 | 0 | 0 |
| Gọi skill `frontend:*` ở phiên chính | 2 | 14 | 0 | 0 |
| Chỉ skill khác (debug, brainstorming...) | 5 | 125 | 0 | 0 |
| Không skill quy trình hay frontend | 8 | 527 | 0 | 274 |

## Nguyên nhân, theo mức ảnh hưởng

### 1. Việc frontend phát sinh từ request backend không nằm trong plan

Ảnh hưởng lớn nhất: 673/1271 lượt sửa (399 của phiên chính, 274 của `general-purpose`).

- Phiên `caa648da` (project `be-iam`, 2026-12-09 đến 12-14) sửa worktree `*-wt-fe-migrate-a` của `iam-web`, `portal-web`,
  `dashboard-web`, `fe-iot-web`, `platform-ui`. Phiên gọi 17 `general-purpose` với mô tả dạng "Part 04 auth migrate" cho
  từng repo, không gọi agent frontend nào và không gọi Skill nào ngoài `git-workflow`.
- Plan của request `2026-12-09-viet-lai-iam-5-dau-moi` chỉ có kind `BE`, `DB`, `DOCS`, `TOOLING`; không task nào chứa file
  `tsx`/`jsx`/`vue`/`css`.
- Bảng agent chỉ áp cho task có `**Kind:**` (`core/skills/plan-execution/SKILL.md:51-52`). Quy tắc tách task hai phía chỉ
  nói về task trộn (`core/skills/plan-execution/references/kinds.md:26`). Tìm trong plan-writing, spec-writing,
  api-contract, plan-execution và workflow-feature không thấy quy tắc nào bắt plan phải có task cho repo frontend gọi API
  khi contract đổi.
- [Unverified] Vì sao phiên đó chọn `general-purpose`: tôi không đọc nội dung chỉ dẫn mà phiên được giao.

### 2. Sửa giao diện ngoài `plan-execution` do phiên chính tự làm

281 lượt còn lại ngoài `plan-execution`, rải trên 16 phiên.

- 8 phiên không gọi skill quy trình hay frontend nào (gồm phiên ở nguyên nhân 1); 5 phiên chỉ gọi skill khác.
- Mô tả cả 7 agent frontend đều giới hạn "Dùng khi workflow..." (dòng 3 của từng file trong `plugins/frontend/agents/`).
  [Inference] Vì vậy phiên chính không tự giao việc lẻ cho chúng. Agent backend cũng viết như vậy, và phiên chính cũng tự
  sửa 727 lượt backend, nên đây không phải lỗi riêng của frontend.
- Gọi skill `frontend:*` ở phiên chính thì phiên chính tự làm theo skill, không sinh subagent.

### 3. Plan có rất ít task frontend và hầu hết là `FE-INT`

Đây là lý do trực tiếp khiến `frontend-implementer` và `frontend-test-writer` hiếm hơn `frontend-data-integrator`.

- Plan từ 2026-10-26 (khi `**Kind:**` bắt đầu được kiểm): 357 task, trong đó `BE` 265, `FE-INT` 18, `FE-UI` 1, `E2E` 0.
- Chuỗi `FE-INT` là `frontend-data-integrator` → `frontend-reviewer` (`kinds.md:14`). `frontend-implementer` và
  `frontend-test-writer` chỉ có trong `FE-UI` (`kinds.md:13`), `frontend-e2e-test-writer` chỉ có trong `E2E`
  (`kinds.md:15`).
- `FE-INT` gồm cả hook, store, util, container (`plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md:60`),
  trong khi mô tả integrator nói về nối API (`frontend-data-integrator.md:3`).
- Phân bổ này phù hợp với loại request đã chạy (chuẩn hoá API, thêm log xem tab). Số liệu không cho thấy plan gán nhầm
  `FE-UI` thành `FE-INT`.

### 4. `fixer`, `e2e`, `performance` chỉ vào qua đường hẹp

- `frontend-fixer` vào qua workflow bugfix, security-review, performance và vòng sửa của `plan-execution`. Bugfix cỡ nhỏ
  để phiên chính tự sửa (`workflows/bugfix/references/small.md:24`). Ghi nhận 3 lời gọi.
- `frontend-performance-analyst` chỉ thuộc workflow-performance; bên backend cũng 0, nên đây không phải lỗi riêng.

### 5. Plan cũ không có `**Kind:**` (đã qua)

98 task trong plan trước 2026-10-26 không có kind, trong đó 52 task có file giao diện (nhóm
`2026-09-24-chuan-hoa-entity-iam` và `2026-09-29-chuan-hoa-router`). Plan từ 10-26 không còn task thiếu kind trong số đã
đếm. `check-request.mjs` chỉ cảnh báo W17 khi thiếu (`kinds.md:7-8`).

## Giả thuyết ban đầu

| Giả thuyết | Kết quả | Bằng chứng |
|---|---|---|
| Project không cài plugin `frontend` | Bác bỏ | Cài ở scope user; 27/27 phiên sửa file frontend có agent `frontend:*` trong danh sách agent (152/154 toàn bộ phiên) |
| Bảng kind → agent thiếu kind frontend hoặc rơi về `general-purpose` | Bác bỏ | `kinds.md:13-15`; không có mặc định `general-purpose` cho kind frontend |
| Plan-writing không gán kind frontend cho task UI | Bác bỏ với plan từ 10-26, đúng với plan cũ | Plan từ 10-26 có file giao diện đều mang `FE-INT` hoặc `FE-UI` |
| Description agent yếu nên không được chọn | Không phải trong `plan-execution` (agent chọn theo kind). Ngoài đó [Unverified] | Nguyên nhân 2 |
| Task frontend bị gộp vào task backend | Đúng một nửa | Không task `BE` nào chứa file giao diện; nhưng việc frontend kéo theo bị bỏ khỏi plan (nguyên nhân 1) |

## Đề xuất, theo thứ tự nên làm

Chưa đề xuất nào được thử, nên hiệu quả đều là [Unverified].

1. **Plan phải tính phía gọi API.** Khi thiết kế đổi contract, route, quyền hoặc hình dạng response mà frontend đang dùng,
   design liệt kê repo bị ảnh hưởng; plan có task `FE-INT`/`FE-UI` (hoặc một part cho mỗi repo), hoặc ghi rõ ngoài phạm vi.
   Nhắm nguyên nhân 1.
   File: `plugins/engineering/skills/engineering-spec-writing/SKILL.md`,
   `plugins/engineering/skills/engineering-plan-writing/SKILL.md`, `references/plan-structure.md`,
   `references/self-review.md` của plan-writing.
2. **Việc phát sinh ngoài plan vẫn đi theo kind.** Phiên đang chạy một request mà phải sửa frontend ngoài plan thì thêm
   task có `**Kind:**` vào plan rồi chạy vòng task, không giao `general-purpose`. Nhắm nguyên nhân 1.
   File: `core/skills/plan-execution/SKILL.md`, `references/task-loop.md`, `references/orchestrator.md`.
3. **Ghi loại agent vào run log.** `events.jsonl` hiện chỉ có `ts` và `line`, nên phải đào transcript mới đếm được. Có số
   này thì đo được đề xuất 1 và 2 có tác dụng không.
   File: `core/skills/plan-execution/scripts/ledger.mjs` (hoặc hook tương ứng).
4. **Nói rõ phạm vi `FE-INT` trong mô tả integrator** (gồm hook, store, util, container), hoặc thu hẹp `FE-INT`. Chỉ nên làm
   nếu có thấy task `FE-INT` không nối API bị làm kém; đánh giá này chưa soát chất lượng.
   File: `plugins/frontend/agents/frontend-data-integrator.md`, `core/skills/plan-execution/references/kinds.md`,
   `plan-structure.md`.
5. **Chưa nên làm: ép giao agent cho mọi sửa giao diện lẻ.** Mỗi subagent tốn thêm token, ngược hướng cắt token gần đây,
   và phía backend cũng để phiên chính sửa. Nếu vẫn muốn, file đụng là `core/skills/using-aip/SKILL.md` và mô tả các agent.

`frontend-test-writer` hiếm ở `FE-INT` là theo thiết kế: kind này TDD ngay trong integrator
(`core/skills/plan-execution/scripts/task-brief.mjs:31`), nên không cần sửa.

## Phần chưa soát

- Không đọc nội dung hội thoại để biết người dùng đã yêu cầu gì ở các phiên ngoài `plan-execution`.
- Không đánh giá chất lượng code do `general-purpose` hay phiên chính viết so với agent frontend.
- Lượt sửa file qua lệnh shell (`sed`, script codemod) không được đếm.
- 136 lượt sửa backend của subagent không xác định được loại.
- `evol.jsonl` có 9 sự cố, không sự cố nào nhắc tới frontend, agent hay kind.
- Project ngoài `E:\Company` và phiên đã bị xoá transcript không nằm trong số đo.
