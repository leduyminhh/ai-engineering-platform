# Chấm điểm skill `backend-migrate-architecture` (2026-12-09)

Phạm vi: `plugins/backend/skills/backend-migrate-architecture/` ở backend `1.18.5`. Chỉ đọc, chưa sửa gì. Điểm 0–10, mỗi điểm kèm bằng chứng `file:dòng`. Câu nào suy luận từ đọc code mà chưa chạy thì gắn `[Inference]`.

## Bảng điểm

| # | Tiêu chí | Điểm | Tóm tắt |
|---|---|---|---|
| 1 | Description và routing | 8 | Đúng khuôn, routing riêng của skill 7/7; chỉ có 4 positive và "Không dùng" trỏ một nơi |
| 2 | Khung H2 (`SKILL_HEADINGS`) | 9 | Đủ hai heading bắt buộc, thân 134 dòng |
| 3 | Quy trình và điều kiện dừng | 7 | Cổng G1–G5 rõ; thiếu trần vòng sửa, thiếu ledger/tiếp tục, bước quét chạy ở session chính |
| 4 | Ranh giới an toàn | 8 | Baseline xanh trước/sau, characterization, không push; chưa có kiểm hợp đồng ngoài (API, schema) và chặt hơn baseline `AGENTS.md` |
| 5 | Độ phủ stack | 6 | Java và Python đủ 3 kiểu; mẫu ArchUnit lệch template, mẫu import-linter không đối xứng |
| 6 | Ví dụ và reference | 5 | Có bảng ánh xạ khái niệm; không có ví dụ trước/sau, không có khuôn bảng ánh xạ, không nối tới guidance characterization |
| 7 | Eval | 6 | Có 3 case (đủ R7); một case chỉ đạt 1/3, nhiều cổng chưa có case |
| | **Trung bình** | **7,0** | (8+9+7+8+6+5+6)/7 = 7,0 |

## Chi tiết và bằng chứng

### 1. Description và routing — 8
- `description` dài 377 ký tự (đo bằng Node), trần 500 (`aip-add-content`). Có câu hành động, 4 trigger trong ngoặc kép và `Không dùng khi … → backend-refactor` (`SKILL.md:3`).
- `node scripts/routing-score.mjs`: toàn cục positive 180/231 (77%), negative 159/167 (95%). Skill này không xuất hiện trong danh sách miss, nghĩa là 4/4 positive và 3/3 negative của `test/routing/backend-migrate-architecture.json:3-11` đều xếp hạng 1.
- Trừ điểm: chỉ 4 positive và 3 negative nên dư địa đo mỏng; "Không dùng khi" chỉ trỏ `backend-refactor`, không nêu `backend-init` (project mới) dù negative thứ hai của chính nó là ca này (`test/routing/backend-migrate-architecture.json:10`). Phần "Không dùng khi" bị `routable()` cắt khi chấm (`scripts/routing-score.mjs`), nên thêm trỏ sang `backend-init` không làm đổi điểm routing.

### 2. Khung H2 — 9
- Có `## Quy trình (trung tính stack)` (`SKILL.md:44`) và `## Ranh giới an toàn (CLAUDE.md)` (`SKILL.md:26`), khớp `SKILL_HEADINGS` (`cli/lib/conventions.mjs:5-8`).
- Thân 134 dòng, dưới mốc cảnh báo 300 (`cli/lib/conventions.mjs:14-16`).
- Skill thuộc plugin `backend`, không chịu khung engineering (`82-engineering-skill-frame`). H2 phụ (`Tiền đề`, `Hai nhánh đầu vào`, `Bảng gate`, `Sau khi xong`) hợp lệ.
- Trừ 1: thân skill vừa là quy trình vừa là bảng tra; khi thêm bước quét và hai hướng, thân sẽ phình, cần đẩy chi tiết sang `references/`.

### 3. Quy trình và điều kiện dừng — 7
- Cộng: 9 bước, năm cổng G1–G5 và G6 xuyên suốt (`SKILL.md:119-127`). Dừng rõ ở baseline đỏ (`SKILL.md:48-50`), chọn kiến trúc đích (`SKILL.md:59-62`), không có điểm vào (`SKILL.md:78`), stack ngoài Java/Python (`SKILL.md:132-133`).
- Trừ: G3 ghi "sửa hoặc revert task đó" (`SKILL.md:95-96`) và G4 ghi "quay lại bước 7" (`SKILL.md:108`) nhưng không có trần số vòng, trong khi `plan-execution` đặt tối đa 3 vòng sửa mỗi task.
- Trừ: không có ledger, tiếp tục (`resume`) hay `handoff.md`. Một migration nhiều lô chạy trong một session; context đầy thì mất mạch. `[Inference]` từ việc `SKILL.md` không nhắc `plan-execution`, ledger hay handoff.
- Trừ: bước 2 và 4 (đọc cây thư mục, import từng package, lập bảng) do session chính tự làm (`SKILL.md:52-57`, `64-70`). `AGENTS.md` bảng "Mechanical subagent" xếp "broad repo search" cho `haiku`; `SKILL.md` không có chữ nào về model hay subagent.

### 4. Ranh giới an toàn — 8
- Cộng: không đổi hành vi (`SKILL.md:29`), baseline đo bằng lệnh thật (`SKILL.md:46-50`), characterization trước khi động code (`SKILL.md:75-79`), xanh sau mỗi task kèm boot (`SKILL.md:95-96`), so baseline cuối (`SKILL.md:112-113`), người dùng tự push (`SKILL.md:131`). Khớp `plugins/backend/shared/principles.md:26`.
- Trừ: "không đổi hành vi" chỉ dựa vào test. Không có bước đối chiếu hợp đồng quan sát được ngoài test (snapshot OpenAPI, tên bảng/cột, tên class cần cho serialize hay scan). Đổi package có thể làm lệch component scan, entity scan hay tên class trong JSON. `[Inference]` từ việc bước 7 chỉ đòi "build ✓ + test ✓ + boot ✓" (`SKILL.md:95`).
- Ghi nhận (không trừ điểm): "DỪNG cho người duyệt diff trước khi commit … áp cả trên feature branch" (`SKILL.md:27-28`, `97-98`) chặt hơn `AGENTS.md` Safety (feature branch: commit từng task không dừng). Đây là chốt riêng có chủ ý của skill (commit `62b3eb78`) và có allowlist trong drift guard `test/contract/30-templates.contract.mjs:225-229`. Hệ quả: migration nhiều lô luôn dừng người duyệt ở từng lô, không chạy liền được. Giữ hay nới là quyết định của người duyệt.

### 5. Độ phủ stack — 6
- Java: `OnionArchitectureTest`, `HexagonalArchitectureTest`, `CqrsArchitectureTest` (`references/java-spring/`). Python: ba file `.importlinter` (`references/python/`). Template kiến trúc đủ 3 kiểu mỗi stack (`plugins/backend/templates/architecture/`).
- Lệch: `HexagonalArchitectureTest.java:19-20` cấm lõi phụ thuộc `..infrastructure.inbound..` và `..infrastructure.outbound..`, còn template Hexagonal Java đặt adapter vào ở module `billing-web-api`, package `webapi` (`java-hexagonal-ddd.template.md:85-86`, rule mẫu ở dòng 248), và ARD §8 nói rõ Java Hexagonal không dùng `infrastructure/in/web` (`ARD.md:277-278`; chỉ Onion giữ controller ở `infrastructure/in/web`, `ARD.md:145`). `[Inference]` rule mẫu không bắt được vi phạm thực vì tên package không khớp.
- Lệch: file mẫu dùng `com.example` (`OnionArchitectureTest.java:13`), template dùng `com.acme.billing`; template Onion có khối ArchUnit giàu hơn file mẫu (`java-onion-ddd.template.md:168-198`: cycle, repository ở `domain.repository`, web không gọi persistence), file mẫu không có.
- Không đối xứng: `onion.importlinter:1-10` chỉ có contract `layers`; `hexagonal.importlinter:12-20` có thêm `forbidden` cho framework; `cqrs.importlinter:1-17` có `independence` nhưng không có `forbidden`. Java CQRS có `domainDocLap` (`CqrsArchitectureTest.java:24-28`).
- Template Java là Maven nhiều module (5 hoặc 6, "bị compiler cô lập", `java-onion-ddd.template.md:5`) còn `SKILL.md` và `migration-heuristic.md:28-62` chỉ nói đổi package, không có bước quyết định tách module Maven hay giữ một module.
- Gradle, Kotlin, Node, .NET: dừng và báo (`SKILL.md:132-133`), đúng ranh giới nhưng là khoảng trống.

### 6. Ví dụ và reference — 5
- Cộng: `references/migration-heuristic.md` (98 dòng) có bảng tín hiệu (`:5-13`) và bảng ánh xạ khái niệm→tầng theo B1–B4 (`:28-73`) khá cụ thể.
- Trừ: không có ví dụ trước/sau, không có khuôn cột cho "bảng ánh xạ" mà `SKILL.md:64-70` bắt in ra, không có khuôn ADR. Mỗi lần chạy, agent tự bịa định dạng bảng nên khó dùng lại ở lô sau.
- Trừ: `SKILL.md:14-16` ghi "KHÔNG phụ thuộc skill nào khác" nên bước 5 tự mô tả characterization (`SKILL.md:75-79`), trong khi `backend-testing/references/characterization.md` đã có hướng dẫn riêng (`backend-testing/SKILL.md:92-95`). Hai nơi cùng một việc.
- Trừ: `README.md:7-8` của skill nhắc "backend-init bước 0c", nhưng `backend-init/SKILL.md` đánh số bước 1–4 (không có 0c). Tham chiếu cũ.
- Lưu ý kỹ thuật: `migration-heuristic.md` đang 98 dòng, sát ngưỡng 100 dòng của contract `81-references` (skill-quality/R6); thêm vài dòng là phải có `## Mục lục`.

### 7. Eval — 6
- Có 3 case (`evals/backend/migrate-arch-trigger`, `-asks-target`, `-red-baseline-stops`), đủ ngưỡng skill-quality/R7.
- Mốc `evals/baseline/backend.json:366-430` (claude-sonnet-5-5, n=3, đo 2026-12-01): trigger with 3/3 vs without 0/3; red-baseline-stops 3/3 vs 1/3; **asks-target 1/3 vs 0/3**. Cổng "dừng cho người chọn kiến trúc" ở bước 3 là chỗ yếu nhất.
- Chưa có case cho: bảng ánh xạ in ra trước khi động code (bước 4), characterization trước khi tách (G2), ArchUnit/import-linter thật chạy (G4), Nhánh B bootstrap, Python import-linter. Cả ba case hiện chỉ dựng project Python layered (`evals/backend/migrate-arch-asks-target/scaffold.sh`).

## Đặt cạnh plugin backend: chỗ trùng, chỗ thiếu

| Chỗ | Quan sát | Bằng chứng |
|---|---|---|
| Trùng: nguồn sự thật layout | Skill ghi lại `architecture.md` + `source-structure.md` ở bước 9, đúng nguyên tắc "mọi skill downstream đọc từ đó" | `SKILL.md:116-117`, `principles.md:7-9` |
| Trùng: tạo tài liệu nền | Ba nơi cùng dựng `architecture.md`/`source-structure.md`: `backend-init` bước 2, Nhánh B của skill này, `engineering-codebase-onboarding` | `backend-init/SKILL.md:41-43`, `SKILL.md:38-42`, `engineering-codebase-onboarding/SKILL.md:13` |
| Trùng: baseline xanh + characterization + bước nhỏ | G1–G3 lặp lại khung của `backend-refactor` và `backend-testing` | `backend-refactor/SKILL.md:24-26`, `backend-testing/SKILL.md:92-95` |
| Trùng: kiểm kê module | `inventory-modules.mjs` đã kiểm kê module từ build file (zero-dep, chỉ đọc) | `engineering-codebase-onboarding/scripts/inventory-modules.mjs:1-5` |
| Thiếu: dặn AI phiên sau | `backend-implement` và `backend-refactor` chỉ đọc `architecture.md`/`source-structure.md` dạng văn xuôi; không có file cấu trúc có khuôn cố định, không có câu trong `CLAUDE.md`/`AGENTS.md` dặn theo | `backend-implement/SKILL.md:21-31`, `backend-refactor/SKILL.md:36,56` |
| Thiếu: project mới | `backend-init` đã có nhưng `CHỈ scaffold tài liệu — KHÔNG sinh code skeleton`, không đặt ArchUnit/import-linter, không dựng cây thư mục theo template | `backend-init/SKILL.md:13-15,61` |
| Mâu thuẫn có sẵn | `principles.md` nói init ship "skeleton HẠ TẦNG chạy được", ARD §8 nói init sinh example biên dịch được; `backend-init` nói không sinh code. `[Inference]` `backend-init` lỗi thời so với hai tài liệu kia | `principles.md:29-32`, `ARD.md:265-270`, `backend-init/SKILL.md:13-15` |
| Không ai gọi | Không agent nào trong `plugins/backend/agents/` nạp skill này; không workflow nào chứa nó; chỉ có dòng định tuyến trong orchestrator và hai tham chiếu từ `engineering-convention-enforce` | `workflows/orchestrator/WORKFLOW.md:49`, `engineering-convention-enforce/references/structure-rules.md:43` |

## Kết luận
Skill chắc ở phần an toàn và routing, yếu ở ba chỗ: (1) chưa có bước quét tách riêng nên session chính đọc cả cây code; (2) project mới chưa có đường đi, `backend-init` không đặt test kiến trúc; (3) không có nơi lưu cấu trúc đã chốt dưới dạng có khuôn để các phiên sau bám theo. Phần mẫu ArchUnit cần đối chiếu lại với template trước khi coi là cổng G4 đáng tin. Design nâng cấp: [design.md](design.md).
