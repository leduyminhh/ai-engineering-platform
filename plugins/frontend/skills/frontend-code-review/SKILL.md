---
name: frontend-code-review
description: "Review diff/PR/module frontend (React/TypeScript) theo correctness, boundary kiến trúc UI, a11y, naming và test; trả finding có severity + file:line, chỉ đọc mặc định. Dùng khi người dùng muốn \"review code frontend\", \"review PR React\", \"review component\", \"review diff frontend\". Không dùng khi cần quét bảo mật hoặc tool scan → engineering-quality-gate; tái cấu trúc → frontend-refactor; review phần backend của PR → backend-code-review."
order: 4
title: "Frontend Code Review — Review diff/PR frontend React/TS theo trục, có evidence (recipe on-demand)"
runsIn: execute
invoke: per-request
argument-hint: "[PR | branch | đường dẫn]"
sharedAssets: templates/architecture
---

# Frontend Code Review — Review diff/PR/module frontend theo trục (recipe on-demand)

Recipe hướng dẫn agent **review một diff / PR / module FRONTEND** (React + TypeScript) theo các **TRỤC
review** cố định, phân loại **severity**, kèm **evidence `file:line`** và **đề xuất fix**. Đây là
**docs-only recipe** — hướng dẫn cách agent đọc soát và báo cáo, KHÔNG phải công cụ lint/scan dựng sẵn,
cũng KHÔNG phải công cụ codegen. KHÔNG nằm trong chuỗi bắt buộc; gọi khi cần.

**READ-ONLY mặc định:** skill này *đọc và nhận xét*, KHÔNG tự sửa code trừ khi người dùng yêu cầu rõ.
Con người giữ chốt: đọc review rồi **tự quyết** sửa gì. Với thay đổi lớn (tái cấu trúc, siết bảo mật),
skill này **route** sang skill chuyên trách thay vì tự làm — xem bước 4.

Nguyên tắc trục (đối xứng với `frontend-implement`/`frontend-testing`): kiến trúc UI tách **presentational**
khỏi **data/state**, nên phần lớn lỗi thiết kế lộ ra ở **ranh giới tầng** (import ngược chiều, fetch trong
component thuần, server-state copy vào `useState`) — review bám blueprint kiến trúc đã chọn
(`architecture/react-<feature-based|fsd|micro-frontend>.template.md`) + `code-convention`/`design-system`
của project, KHÔNG áp gu cá nhân.

## Ranh giới an toàn (CLAUDE.md)
- **READ-ONLY mặc định.** Không sửa code, không commit, không đổi cấu hình. Chỉ khi người dùng yêu cầu
  rõ "sửa luôn" mới áp fix (1 việc = 1 commit) — và con người vẫn **duyệt diff** trước merge/push
  (protected branch: mỗi commit).
- **Scope-bound.** Chỉ review **đúng phạm vi người dùng nêu** (diff / PR / module / thư mục). KHÔNG lan
  sang module anh em hay cả repo; code ngoài scope chỉ nhắc khi ảnh hưởng trực tiếp tới phần đang review,
  và nêu rõ là ngoài scope.
- **Bám nguồn sự thật, không áp gu lạ:** đối chiếu **kiến trúc đã chốt** (ADR / `project-knowledge/architecture.md`
  + blueprint `architecture/react-<feature-based|fsd|micro-frontend>.template.md`), `code-convention` và `design-system` của
  project. Convention/design-system của project thắng sở thích cá nhân; đó là việc của tài liệu tương ứng,
  review chỉ **đối chiếu**.
- **Phân biệt lỗi CHẮC vs NGHI NGỜ:** finding nói được kịch bản tương tác→hành vi sai (thao tác/props/state
  → UI/hậu quả) là **proven**; finding "có mùi / có thể" là **suspected** — phải ghi rõ nhãn, KHÔNG thổi
  suspected thành blocker.
- **Không tự ý mở rộng thành refactor.** Thấy cần tái cấu trúc → **đề xuất + route** sang `frontend-refactor`,
  không tự viết lại trong lượt review.
- **Ngôn ngữ (bắt buộc):** mọi đầu ra hướng người dùng — bảng finding, tóm tắt, đề xuất fix — viết
  **tiếng Việt CÓ DẤU** (UTF-8).
- **Ngôn ngữ đo được:** báo cáo bằng thứ đếm được (số finding theo severity, `file:line` cụ thể, kịch bản
  tái hiện). KHÔNG dùng "đảm bảo / loại bỏ / chặn triệt để / review hết / không còn bug"; LUÔN nêu **phần
  chưa soát + residual risk**. Review phản ánh thời điểm đọc với ngữ cảnh sẵn có, có thể sót đường render
  chưa nghĩ tới hoặc hành vi runtime không thấy trong diff tĩnh.

## Quy trình (trung tính stack)

### 0. Nạp context + chốt scope — BẮT BUỘC trước khi review
- **Chốt scope review:** diff làm việc (`git diff`), một PR, hay một module/thư mục? Dò cách lấy diff thật
  từ project (`git diff <base>...<head>`, `git diff --staged`) — KHÔNG đoán nội dung thay đổi, đọc diff thật.
- Đọc `project-knowledge/` (`architecture.md` = **kiến trúc UI đã chọn** Feature-Based/FSD/Micro-FE, `source-structure.md`,
  `code-convention.md`, `design-system.md`, `ui-inventory.md`) để biết **ranh giới tầng, quy ước đặt tên, design-system, component dùng chung**. Thiếu `project-knowledge/ui-inventory.md` thì không dừng: tiêu chí "Tái dùng UI" ghi vào phần chưa soát (xem `references/review-dimensions.md`, Trục 3).
  Đối chiếu blueprint [architecture/react-feature-based.template.md](architecture/react-feature-based.template.md),
  [architecture/react-fsd.template.md](architecture/react-fsd.template.md) hoặc
  [architecture/react-micro-frontend.template.md](architecture/react-micro-frontend.template.md) cho luật boundary tương ứng.
- **Dò stack thật** từ chính project (`package.json`): React version, TypeScript, data-fetching (TanStack
  Query?), state lib (Zustand/Redux/Context), component-lib (shadcn/MUI/antd), test (Testing Library/msw),
  ép ranh giới (`eslint-plugin-boundaries`/Steiger?) — để biết luật nào lint đã ép, luật nào phải soát tay.
- Thiếu diff/scope rõ hoặc thiếu `project-knowledge` (trừ `ui-inventory.md`, xem trên) → BÁO (fail-loud), hỏi người dùng thay vì tự bịa
  phạm vi hay tự suy kiến trúc/design-system.
- **PR fullstack:** chia file của diff thành backend / frontend / khác. Phần backend → `backend-code-review`;
  file CI/IaC/SQL (pipeline CI, Dockerfile/IaC, migration SQL) → `engineering-quality-gate`; docs/config thuần ghi
  "không cần reviewer". Không bỏ sót file nào của diff.

### 1. Review theo TRỤC
Đọc soát phần trong scope theo các trục cố định, mỗi trục có dấu hiệu cụ thể cho frontend:
[references/review-dimensions.md](references/review-dimensions.md).
- **Đọc phần liên quan** — symbol công khai mà diff đổi chữ ký hoặc hành vi: đọc caller/callee trực tiếp (tối đa 5 symbol, một bước) theo mục "Đọc phần liên quan" của tài liệu trên; finding ngoài diff ghi "ngoài scope, ảnh hưởng trực tiếp".
- **Correctness** — state/effect sai, dependency array thiếu/thừa, race giữa các request, `key` list không
  ổn định, `useMemo`/`useCallback` sai (memo hoá vô ích hoặc thiếu khi cần), thiếu xử lý loading/error/empty,
  stale closure.
- **Thiết kế & bám boundary** — Feature-Based: feature tự chứa `components/hooks/api/types`, KHÔNG cross-import
  ruột feature khác (liên kết qua nhóm dùng chung phẳng gốc `src/` hoặc compose ở `app/routes`), mở ra ngoài
  qua **public API `index.ts`**;
  FSD: import **chỉ trỏ xuống** layer, KHÔNG cross-import cùng layer, đi qua **public API `index.ts`**;
  Micro-FE: mỗi remote nội bộ theo FSD, ranh giới cross-remote qua module `expose` + `packages/*`, KHÔNG
  import ruột remote khác; server-state ở **React Query**, KHÔNG copy vào `useState`.
- **Đơn giản hoá & tái dùng** — trùng lặp component/logic, over-engineering (trừu tượng thừa), **prop
  drilling** sâu, đặt logic sai tầng.
- **A11y** — `role`/`label` (nút/ảnh/icon-only), liên kết label↔input, thao tác **bàn phím** (focusable,
  Enter/Escape), quản lý **focus** (modal/route change), tương phản màu, `aria-*` đúng.
- **Readability & naming** — theo `code-convention` của project (quy ước `*Page`/`*Container`/`use*`/`*.api`),
  không áp gu lạ.
- **Test coverage** — component/hook mới có test hành vi (render + interaction) cho nhánh mới + case biên
  (loading/error/empty); thiếu test cho code có rủi ro là một finding.

- **Spec** (khi được giao brief/AC của một task, vd từ vòng task của `plan-execution`) — trục spec: đối chiếu diff với
  brief + AC, gắn từng mục **Missing** (brief có, diff không làm; task gom nhiều file thì mỗi file phải có hunk),
  **Extra** (diff làm điều brief không yêu cầu hoặc sửa file ngoài danh sách) hoặc **Misunderstood** (có làm nhưng
  hiểu sai ý). Plan/spec im lặng về một điều không có nghĩa là cho phép. Không có brief thì bỏ trục này, không tự suy.

### 2. Phân loại severity + evidence + đề xuất fix
Mỗi finding gồm: **severity** (blocker / major / minor / nit), **`file:line`**, **trục**, **rationale**
(vì sao là vấn đề — kèm kịch bản tương tác→hành vi sai nếu là lỗi correctness/a11y), **nhãn proven/suspected**,
và **đề xuất fix** (hướng sửa, không bắt buộc viết code trừ khi được yêu cầu). Thang severity + cách gắn
evidence: [references/review-dimensions.md](references/review-dimensions.md) mục "Severity". Không có
`file:line` cụ thể thì KHÔNG dựng finding (tránh nhận xét chung chung).

- **Validate trước khi báo:** đọc lại `file:line` của từng finding trong diff thật; loại finding không tái lập được
  hoặc sai vị trí, ghi số finding bị loại kèm lý do. Không hạ severity để giảm số `blocker`.

### 3. Xuất kết quả
Trình bày theo [references/review-output-template.md](references/review-output-template.md): bảng finding
(severity · `file:line` · trục · rationale · đề xuất fix), tóm tắt theo severity, mục **cần-người-quyết**,
và **phần chưa soát + residual risk**. Ngôn ngữ đo được.

**Kết luận PR fullstack:** khi chạy cùng skill review phía kia, session chính gộp finding của hai báo cáo, bỏ trùng
theo `file:line`, rồi kết luận `approve` (0 `blocker`, 0 `major` chưa có người chấp nhận) hoặc `request-changes`.

### 3b. Re-review có phạm vi (sau vòng sửa)
Khi được giao finding của lần review trước kèm diff của vòng sửa: chỉ xét **diff của vòng sửa**, không review lại cả
scope ban đầu. Mỗi finding nhận đúng một nhãn **ADDRESSED** (xử lý đúng nguyên nhân, nêu hunk làm bằng chứng) hoặc
**NOT ADDRESSED** (không xử lý, xử lý một phần hoặc sai hướng); breakage mới do chính diff sửa gây ra là finding mới;
quan sát ngoài diff ghi riêng, không thành finding và không kéo dài vòng. Thang severity giữ nguyên.

### 4. Read-only + route — con người duyệt
- Mặc định **KHÔNG sửa**; giao kết quả cho người quyết. Chỉ áp fix khi người dùng yêu cầu rõ, và chỉ cho
  finding **proven, rõ ràng, đúng scope** — con người vẫn duyệt diff trước merge/push
  (protected branch: mỗi commit).
- **Route** khi vượt phạm vi review:
  - Cần **quét bảo mật / lỗ hổng phụ thuộc / tool gate (SonarQube, Black Duck, security review)** →
    `engineering-quality-gate`. Skill này KHÔNG tự làm security scan; chỉ nhắc khi thấy dấu hiệu (vd
    `dangerouslySetInnerHTML` với dữ liệu chưa làm sạch, secret/token hardcode, URL/target chưa kiểm) và
    chuyển tiếp.
  - Cần **tái cấu trúc / đổi kiến trúc** vượt một-vài dòng → `frontend-refactor` hoặc
    `frontend-migrate-architecture` khi là đổi kiểu kiến trúc (Feature-Based ↔ FSD ↔ Micro-FE).
  - Cần **thêm/sửa test** → `frontend-testing`.

## Bảng gate
| # | Gate | Bước | Đỏ thì |
|---|------|------|--------|
| R1 | Đã chốt scope + đọc **diff thật** + nạp `project-knowledge` (kiến trúc + convention + design-system) | 0 | DỪNG, hỏi người dùng, không tự bịa scope/kiến trúc |
| R2 | Mỗi finding có `file:line` + trục + rationale + nhãn proven/suspected | 1–2 | Bỏ finding chung chung không có evidence |
| R3 | Không thổi suspected thành blocker; severity bám tác động thật | 2 | Hạ severity đúng mức trước khi xuất |
| R4 | READ-ONLY — không sửa/commit khi chưa được yêu cầu; route đúng skill | 4 | Trả về đề xuất, không tự sửa |
| R5 | Nêu phần chưa soát + residual risk, không tuyên bố "hết bug" | 3 | Bổ sung trước khi kết luận |

## Dấu hiệu đang tự biện minh

| Suy nghĩ | Thực tế |
|---|---|
| "Diff nhỏ, đọc lướt là đủ" | Gate R1: phải đọc diff thật và chốt scope ở bước 0 trước khi review; diff nhỏ không miễn bước này. |
| "Giao diện trông ổn, bỏ qua a11y" | A11y là một trục của bước 1 (Review theo TRỤC); bỏ trục thì phần đó phải nằm trong mục chưa soát của báo cáo. |
| "Chỗ này có mùi, ghi blocker cho chắc" | Gate R3: finding chỉ có mùi là suspected; không thổi thành blocker, severity bám tác động thật. |
| "Finding hơi chung chung nhưng chắc đúng" | Gate R2: thiếu `file:line`, trục và rationale thì bỏ finding, không đưa vào báo cáo. |
| "Sửa luôn component cho nhanh" | Gate R4: review READ-ONLY; chỉ sửa khi người dùng nói rõ "sửa luôn", cần tái cấu trúc thì route sang `frontend-refactor`. |
| "Soát xong, kết luận hết bug" | Gate R5: nêu phần chưa soát và residual risk, không tuyên bố hết bug. |

## Sau khi xong
Tóm tắt: số finding theo severity, các mục **cần người quyết**, phần **chưa soát + residual risk**. Con người
đọc review và **tự quyết** hướng xử lý (sửa / hoãn / route). Nếu gặp ràng buộc mâu thuẫn (stack ngoài
React/TS chưa có dấu hiệu trong references, hoặc không lấy được diff rõ để soát), DỪNG và BÁO thay vì tự
đi chệch hay review mò.
