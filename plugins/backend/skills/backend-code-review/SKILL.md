---
name: backend-code-review
description: "Review diff/PR/module backend (Java/Spring, Python) theo correctness, kiến trúc (Dependency Rule), naming, test và hiệu năng (N+1, thiếu index); trả finding có severity + file:line, chỉ đọc mặc định. Dùng khi người dùng muốn \"review code backend\", \"review PR backend\", \"review diff backend\", \"đọc soát PR\". Không dùng khi cần quét bảo mật hoặc tool scan → engineering-quality-gate; review phần frontend của PR → frontend-code-review."
order: 4
title: "Backend Code Review — Review diff/PR backend theo trục, có evidence (recipe on-demand)"
runsIn: execute
invoke: per-request
argument-hint: "[PR | branch | đường dẫn]"
sharedAssets: templates/architecture, templates/robustness
---

# Backend Code Review — Review diff/PR/module backend theo trục (recipe on-demand)

Recipe hướng dẫn agent **review một diff / PR / module BACKEND** (Java/Spring, Python) theo các
**TRỤC review** cố định, phân loại **severity**, kèm **evidence `file:line`** và **đề xuất fix**.
Đây là **docs-only recipe** — hướng dẫn cách agent đọc soát và báo cáo, KHÔNG phải công cụ lint/scan
dựng sẵn, cũng KHÔNG phải công cụ codegen.

**READ-ONLY mặc định:** skill này *đọc và nhận xét*, KHÔNG tự sửa code trừ khi người dùng yêu cầu rõ.
Con người giữ chốt: đọc review rồi **tự quyết** sửa gì. Với thay đổi lớn (tái cấu trúc, siết bảo mật),
skill này **route** sang skill chuyên trách thay vì tự làm — xem bước 4.

Nguyên tắc trục (đối xứng với `backend-implement`/`backend-testing`): kiến trúc hướng miền tách **lõi**
khỏi **hạ tầng**, nên phần lớn lỗi thiết kế lộ ra ở **ranh giới tầng** (import ngược chiều, logic sai
tầng, map rò kiểu ở biên) — review bám `architecture/ARD.md` mục "Dependency Rule" + checklist review PR
(mục 7) và `code-convention` của project, KHÔNG áp gu cá nhân.

## Ranh giới an toàn (CLAUDE.md)
- **READ-ONLY mặc định.** Không sửa code, không commit, không đổi cấu hình. Chỉ khi người dùng yêu cầu
  rõ "sửa luôn" mới áp fix (1 việc = 1 commit) — và con người vẫn **duyệt diff** trước merge/push
  (protected branch: mỗi commit).
- **Scope-bound.** Chỉ review **đúng phạm vi người dùng nêu** (diff / PR / module / thư mục). KHÔNG lan
  sang module anh em hay cả repo; code ngoài scope chỉ nhắc khi ảnh hưởng trực tiếp tới phần đang review,
  và nêu rõ là ngoài scope.
- **Bám nguồn sự thật, không áp gu lạ:** đối chiếu **kiến trúc đã chốt** (ADR / `project-knowledge/architecture.md`
  + blueprint `architecture/<stack>-<kiểu>.template.md`) và `code-convention` của project. Convention của
  project thắng sở thích cá nhân; convention là việc của tài liệu convention, review chỉ **đối chiếu**.
- **Phân biệt lỗi CHẮC vs NGHI NGỜ:** finding nói được kịch bản input→hành vi sai là **proven**; finding
  "có mùi / có thể" là **suspected** — phải ghi rõ nhãn, KHÔNG thổi suspected thành blocker.
- **Không tự ý mở rộng thành refactor.** Thấy cần tái cấu trúc → **đề xuất + route** sang `backend-refactor`,
  không tự viết lại trong lượt review.
- **Ngôn ngữ (bắt buộc):** mọi đầu ra hướng người dùng — bảng finding, tóm tắt, đề xuất fix — viết
  **tiếng Việt CÓ DẤU** (UTF-8).
- **Ngôn ngữ đo được:** báo cáo bằng thứ đếm được (số finding theo severity, `file:line` cụ thể, kịch bản
  tái hiện). KHÔNG dùng "đảm bảo / loại bỏ / chặn triệt để / review hết / không còn bug"; LUÔN nêu **phần
  chưa soát + residual risk**. Review phản ánh thời điểm đọc với ngữ cảnh sẵn có, có thể sót đường đi
  chưa nghĩ tới hoặc hành vi runtime không thấy trong diff tĩnh.

## Quy trình (trung tính stack)

### 0. Nạp context + chốt scope — trước khi review
- **Chốt scope review:** diff làm việc (`git diff`), một PR, hay một module/thư mục? Dò cách lấy diff thật
  từ project (`git diff <base>...<head>`, `git diff --staged`) — KHÔNG đoán nội dung thay đổi, đọc diff thật.
- Đọc `project-knowledge/` (`architecture.md` = **kiến trúc đã chọn**, `source-structure.md`,
  `code-convention.md`, `stack-profile`/`tech-stack`) để biết **kiến trúc, quy ước đặt tên, ranh giới an toàn**.
  Đối chiếu blueprint `architecture/<stack>-<kiểu>.template.md` + [architecture/ARD.md](architecture/ARD.md)
  cho Dependency Rule + checklist review PR (mục 7).
- Đọc [robustness/robustness-checklist.md](robustness/robustness-checklist.md) (5 nhóm: kích thước input, che secret, idempotency, race/CAS, việc mồ côi sau lỗi) và đối chiếu diff với từng nhóm khi review Trục 1.
- **Dò stack thật** từ chính project (`pom.xml`/`build.gradle`/`pyproject.toml`/`requirements.txt`):
  Java/Spring hay Python, ORM, có ArchUnit/import-linter không — để biết luật nào máy đã ép, luật nào phải
  soát tay.
- Thiếu diff/scope rõ hoặc thiếu `project-knowledge` → BÁO (fail-loud), hỏi người dùng thay vì tự bịa
  phạm vi hay tự suy kiến trúc.
- **PR fullstack:** chia file của diff thành backend / frontend / khác. Phần frontend → `frontend-code-review`;
  file CI/IaC/SQL (pipeline CI, Dockerfile/IaC, migration SQL) → `engineering-quality-gate`; docs/config thuần ghi
  "không cần reviewer". Không bỏ sót file nào của diff.
- **Diff đụng `docs/contracts/` hoặc controller/route/DTO:** kiểm drift contract↔code (thiếu/thừa field, kiểu sai,
  endpoint lệch) theo chế độ kiểm drift của `backend-api-contract`; mỗi drift là finding có `file:line`.

### 1. Review theo TRỤC
Đọc soát phần trong scope theo các trục cố định, mỗi trục có dấu hiệu cụ thể cho backend:
[references/review-dimensions.md](references/review-dimensions.md).
- **Diff có lời gọi LLM** — soát thêm trục Lời gọi LLM của `review-dimensions.md` và checklist `references/llm-call-checklist.md` của skill `backend-llm-integration`.
- **Đọc phần liên quan** — symbol công khai mà diff đổi chữ ký hoặc hành vi: đọc caller/callee trực tiếp (tối đa 5 symbol, một bước) theo mục "Đọc phần liên quan" của tài liệu trên; finding ngoài diff ghi "ngoài scope, ảnh hưởng trực tiếp".
- **Correctness** — bug/edge/null, error-handling nuốt lỗi, concurrency-race, resource-leak (không đóng
  connection/stream), ranh giới transaction sai.
- **Thiết kế & bám kiến trúc** — Dependency Rule (domain/application KHÔNG import hạ tầng), inbound KHÔNG gọi
  thẳng outbound, **một transaction một aggregate**, map ở biên bằng **mapper thủ công/riêng** (không rò DTO
  vào lõi), đặt logic đúng tầng (altitude).
- **Vị trí file & mapper (Trục 2):** soát theo bullet "Vị trí và mapper" ở [references/review-dimensions.md](references/review-dimensions.md); quy tắc đặt file và gate vị trí ở [architecture/ARD.md](architecture/ARD.md) mục 9. Project có `project-knowledge/structure.json` thì chạy lại G-A (`node tools/structure-tool.mjs check-placement project-knowledge/structure.json --root . --since <base>`; lệnh chỉ đọc): exit 1 là finding `major` kèm dòng lỗi, exit 2 là sai lệnh và ghi `not_run` kèm lý do; thiếu `structure.json` hoặc tool thì ghi `not_run`, không coi là lỗi.
- **Đơn giản hoá & tái dùng** — trùng lặp, over-engineering, trừu tượng thừa, logic đặt sai tầng.
- **Readability & naming** — theo `code-convention` của project (Ubiquitous Language, hậu tố tầng), không áp gu lạ.
- **Performance** — N+1, query/HTTP trong vòng lặp, thiếu index cho điều kiện lọc/join/sắp xếp mới, tải eager
  hoặc không phân trang. Không có số đo thì nhãn **suspected**, không nêu con số; chỉ đề xuất cách đo.
- **Test coverage** — unit lõi cho nhánh nghiệp vụ mới + case biên; thiếu test cho code có rủi ro là một finding.

- **Spec** (khi được giao brief/AC của một task, vd từ vòng task của `plan-execution`) — trục spec: đối chiếu diff với
  brief + AC, gắn từng mục **Missing** (brief có, diff không làm; task gom nhiều file thì mỗi file phải có hunk),
  **Extra** (diff làm điều brief không yêu cầu hoặc sửa file ngoài danh sách) hoặc **Misunderstood** (có làm nhưng
  hiểu sai ý). Plan/spec im lặng về một điều không có nghĩa là cho phép. Không có brief thì bỏ trục này, không tự suy.

### 2. Phân loại severity + evidence + đề xuất fix
Mỗi finding gồm: **severity** (blocker / major / minor / nit), **`file:line`**, **trục**, **rationale**
(vì sao là vấn đề — kèm kịch bản input→hành vi sai nếu là lỗi correctness), **nhãn proven/suspected**, và
**đề xuất fix** (hướng sửa, không bắt buộc viết code trừ khi được yêu cầu). Thang severity + cách gắn evidence:
[references/review-dimensions.md](references/review-dimensions.md) mục "Severity". Không có `file:line` cụ thể
thì KHÔNG dựng finding (tránh nhận xét chung chung).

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
    `engineering-quality-gate`. Skill này KHÔNG tự làm security scan; chỉ nhắc khi thấy dấu hiệu (vd secret
    hardcode, input chưa validate) và chuyển tiếp.
  - Cần **tái cấu trúc / đổi kiến trúc** vượt một-vài dòng → `backend-refactor` hoặc
    `backend-migrate-architecture` khi là đổi kiểu kiến trúc.
  - Cần **thêm/sửa test** → `backend-testing`.

## Bảng gate
| # | Gate | Bước | Đỏ thì |
|---|------|------|--------|
| R1 | Đã chốt scope + đọc **diff thật** + nạp `project-knowledge` (kiến trúc + convention) | 0 | DỪNG, hỏi người dùng, không tự bịa scope/kiến trúc |
| R2 | Mỗi finding có `file:line` + trục + rationale + nhãn proven/suspected | 1–2 | Bỏ finding chung chung không có evidence |
| R3 | Không thổi suspected thành blocker; severity bám tác động thật | 2 | Hạ severity đúng mức trước khi xuất |
| R4 | READ-ONLY — không sửa/commit khi chưa được yêu cầu; route đúng skill | 4 | Trả về đề xuất, không tự sửa |
| R5 | Nêu phần chưa soát + residual risk, không tuyên bố "hết bug" | 3 | Bổ sung trước khi kết luận |

## Dấu hiệu đang tự biện minh

| Suy nghĩ | Thực tế |
|---|---|
| "Diff nhỏ, đọc lướt là đủ" | Gate R1: phải đọc diff thật và chốt scope ở bước 0 trước khi review; diff nhỏ không miễn bước này. |
| "Chỗ này có mùi, ghi blocker cho chắc" | Gate R3: finding chỉ có mùi là suspected; không thổi thành blocker, severity bám tác động thật. |
| "Finding hơi chung chung nhưng chắc đúng" | Gate R2: thiếu `file:line`, trục và rationale thì bỏ finding, không đưa vào báo cáo. |
| "Sửa luôn cho nhanh, khỏi trả finding" | Gate R4: review READ-ONLY; chỉ sửa khi người dùng nói rõ "sửa luôn", cần tái cấu trúc thì route sang `backend-refactor`. |
| "Soát xong, kết luận hết bug" | Gate R5: nêu phần chưa soát và residual risk, không tuyên bố hết bug. |

## Sau khi xong
Tóm tắt: số finding theo severity, các mục **cần người quyết**, phần **chưa soát + residual risk**. Con người
đọc review và **tự quyết** hướng xử lý (sửa / hoãn / route). Nếu gặp ràng buộc mâu thuẫn (stack ngoài
Java/Python chưa có dấu hiệu trong references, hoặc không lấy được diff rõ để soát), DỪNG và BÁO thay vì tự
đi chệch hay review mò.
