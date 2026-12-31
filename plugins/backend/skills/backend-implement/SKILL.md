---
name: backend-implement
description: "Hiện thực phần backend của use-case/feature hoặc contract OpenAPI đã chốt thành một vertical slice tối thiểu đúng kiến trúc project đang dùng. Dùng khi người dùng muốn \"code API mới\", \"sinh endpoint/use-case\", \"viết vertical slice\", \"làm API theo contract\". Không dùng khi contract API chưa chốt → backend-api-contract."
order: 2
title: "Backend Implement — Sinh vertical slice từ use-case/contract"
runsIn: execute
invoke: per-request
argument-hint: "[use case | đường dẫn contract]"
sharedAssets: templates/architecture, templates/robustness, templates/structure
---

# Backend Implement — Sinh vertical slice từ use-case (recipe on-demand)

Biến một **use-case / feature / contract** thành **MỘT vertical slice tối thiểu** (một aggregate + một
use-case + một driven port + một adapter) bám kiến trúc backend + quy ước đặt tên của project. Skill này là
**hướng dẫn cách agent sinh code** (docs-only recipe), KHÔNG phải công cụ codegen. Recipe on-demand,
gọi khi cần.

## Tiền đề

- Project **đã chạy `backend-init`** (có `project-knowledge/`: `architecture.md` = kiến trúc đã chọn,
  `source-structure.md`, `data-model.md`, `code-convention.md`, `tech-stack`). Chưa có → đề nghị chạy
  `backend-init` trước; hoặc chạy với **giả định an toàn + ghi rõ giả định** (fail-loud), không âm thầm bịa
  kiến trúc/naming.
- Mọi bối cảnh nằm trong FILE. Con người giữ chốt: **duyệt diff trước merge/push** (protected branch: mỗi commit).

## Quy trình

### 0. Nạp context (đọc TRƯỚC khi sinh)
- Đọc `project-knowledge/`: **kiến trúc đã chọn** (`architecture.md` — stack **java/python** + kiểu
  **onion-ddd / hexagonal-ddd / hexagonal-cqrs / clean / layered**), `source-structure.md` (cây `src/` thật),
  `data-model.md` (ERD/aggregate), `code-convention.md`, `tech-stack`.
- Có `project-knowledge/structure.json` thì đọc: đó là cây thư mục đã chốt, nguồn sự thật về vị
  trí file mới. Node chưa khai trong cây → tra [ARD.md](architecture/ARD.md) mục 9 (thuật toán đặt file và điều kiện tạo package) trước khi tạo thư mục; package mới mà không hỏi được → xem bước 5.
- Đối chiếu **blueprint kiến trúc** ship kèm ở `architecture/<stack>-<kiểu>.template.md` + [ARD.md](architecture/ARD.md)
  để biết **cây thư mục, Dependency Rule, quy ước đặt tên**. Đây là nguồn quyết định "đặt file ở đâu" và
  "gọi tên tầng/port thế nào" — KHÔNG tự chế.
- Dò **stack thật** từ `pom.xml` / `build.gradle` / `pyproject.toml` / `requirements.txt`: framework, ORM,
  test runner, công cụ kiểm ranh giới (ArchUnit / import-linter) + **lệnh build/test** thật để chạy ở bước 3 và 5.
- Kiểm API thư viện theo phiên bản thật trước khi gọi: theo mục "Kiểm nguồn" của skill `principles` (bản cài plugin: `core:principles`).
- Đọc [robustness/robustness-checklist.md](robustness/robustness-checklist.md) (5 nhóm: kích thước input, che secret, idempotency, race/CAS, việc mồ côi sau lỗi) để thiết kế slice không lọt các lỗi này; dùng lại nó khi tự soát ở bước 5.
- Đọc [cross-cutting/README.md](architecture/cross-cutting/README.md): mục lục quy ước cắt ngang (mapper, Lombok, `shared`, Feign, cấu hình, exception + i18n, bố trí test) và chỗ đặt từng loại file theo kiểu; chỉ mở file chủ đề mà slice chạm tới.
- **Thực hành nền theo chủ đề:** `authz`, `concurrency`, `data-access`, `error-responses`, `messaging-outbox`, `resilience-cache` trong `references/practices/`; hợp đồng event xem `backend-api-contract/references/asyncapi.md` — mở khi slice chạm quyền, việc bất đồng bộ, dữ liệu, input từ client, messaging hoặc cache.

### 1. Chốt use-case
Từ nguồn đầu vào (mô tả người dùng · `docs/requests/<...>/requirement.md` · contract
`docs/contracts/openapi.json` nếu có · task `BE` trong `tasks.md`), xác định phạm vi TRƯỚC khi sinh — chi tiết:
[references/use-case-intake.md](references/use-case-intake.md).
- **Aggregate root + invariant** liên quan; use-case là **command** (đổi trạng thái) hay **query** (đọc);
  **driven port** cần (repository/gateway); **input/output DTO**.
- Nguyên tắc "**một use-case, một aggregate, tối giản**". Thiếu thông tin (chưa rõ aggregate/nghiệp vụ) →
  **hỏi hoặc nêu giả định**, KHÔNG bịa.

### 2. Thiết kế slice tối thiểu
Một aggregate · một use-case · một driven port + một adapter — theo ARD "**tối giản, không phình**"
([ARD.md](architecture/ARD.md) mục 8: "Tối giản, không phình"). KHÔNG sinh nhiều feature trong một
lần; feature khác là slice khác, gọi lại skill.
- Project chưa có slice nào (`backend-init` không sinh example): slice này là **example use case xuyên tầng đầu tiên** ([ARD.md](architecture/ARD.md) mục 8), sinh theo domain THẬT, không dùng `billing`/`Invoice` minh hoạ của blueprint.
- Slice có lời gọi LLM thì áp thêm skill `backend-llm-integration` (bản cài plugin `backend:backend-llm-integration`) cho lớp riêng của lời gọi đó.

### 3. Test đỏ trước (khi được giao task TDD `có` trong vòng task)
Viết test lõi của use-case (unit mock/fake port, KHÔNG DB) TRƯỚC khi có code production, chạy và xác nhận **đỏ đúng
lý do** (thất bại vì chưa có hành vi cần test, không phải lỗi setup). Ghi lệnh + exit code + vì sao đỏ là đúng →
`tdd.red`. Sau bước 4 chạy lại đúng lệnh đó, xanh → `tdd.green`; báo `tdd: { red, green }` trong `agent_result`.
Trong vòng task (plan-execution, kể cả cỡ thay đổi nhỏ không có plan.md), task không có dòng `**TDD:**` thì theo mặc
định của kind: BE là `có`; chỉ `**TDD:** không — <lý do>` mới bỏ bước này. Gọi ngoài vòng task (workflow không dùng
plan-execution) thì không ép — test lõi vẫn phải xanh ở bước 5.
Kỷ luật đỏ → xanh, bảng biện minh và anti-pattern nằm ở skill `engineering-tdd` (khi skill đã cài; thiếu thì theo các bước trên).

### 4. Sinh code ĐÚNG kiến trúc
Theo [references/slice-workflow.md](references/slice-workflow.md) — **DEFER cây/naming/boundary cho blueprint**:
- **Đặt file đúng tầng/module** theo blueprint `<stack>-<kiểu>` đã chọn (không chép cây ở đây — đọc template).
- **Tôn trọng Dependency Rule:** `domain`/`application` thuần, **không import** framework/ORM/web; inbound
  adapter **không gọi thẳng** outbound adapter (đi qua use-case/port).
- **Chuyển đổi ở biên chỉ qua mapper** (định nghĩa: [ARD.md](architecture/ARD.md) mục 5; khuôn mã: [mapping.md](architecture/cross-cutting/mapping.md)): DTO↔command ở inbound adapter/mapper; aggregate↔row ở persistence
  mapper (Java: MapStruct riêng cạnh adapter; Python: module hàm thuần). KHÔNG map inline, KHÔNG "thư viện ma
  thuật" trộn model.
- **Đặt driven port đúng chỗ theo kiểu:** Onion → `domain/repository`; Hexagonal (DDD, CQRS) → `application/port(s)/out(bound)`; Clean → `usecase/port/out`, tên `*Gateway`.
- **Ranh giới transaction ở use-case**, không ở adapter; **một transaction = một aggregate** (ARD).
- **Cắt ngang:** cấu hình chỉ qua `*Properties`/`Settings` ([configuration.md](architecture/cross-cutting/configuration.md)); exception mang key ([exceptions-i18n.md](architecture/cross-cutting/exceptions-i18n.md));
  Lombok theo [lombok.md](architecture/cross-cutting/lombok.md) (chỉ Java/Spring Boot); đặt test theo [test-layout.md](architecture/cross-cutting/test-layout.md).
- **Lớp nền hạ tầng của lượt slice đầu:** `backend-implement` lượt slice đầu dựng/ghi `ApiExceptionHandler`, `LocaleConfig`, `MessageKeysTest` (Java) và `error_handler.py` + catalog `i18n/vi.json`, `en.json` (Python) — cần key nghiệp vụ thật và `spring-boot-starter-web`; `backend-init` không dựng các lớp này.
- Tuân thủ `code-convention.md` + quy ước đặt tên của template **tuyệt đối**.

### 5. Verify (Definition of Done)
Chạy ba lệnh, mỗi lệnh ghi `command`, `exit_code`, `status` vào `validation` của `agent_result`
(chi tiết trong [references/checklist.md](references/checklist.md)):
1. **Build + test use-case:** lệnh build/test thật của stack (đã dò ở bước 0). Unit lõi mock/fake port, KHÔNG cần DB; adapter chạm hạ tầng thì thêm integration test.
2. **Ranh giới (G-B):** `mvn test -Dtest='*ArchitectureTest' "-Dsurefire.failIfNoSpecifiedTests=false"` (Java) hoặc `lint-imports` (Python); mỗi công cụ chỉ ép những gì rule của nó khai, phần còn lại giữ bằng review (câu chính xác: checklist).
3. **Vị trí file (G-A):** `node tools/structure-tool.mjs check-placement project-knowledge/structure.json --root . --since <base của task>`. `<base của task>` là `<hash>` trong dòng ledger `Task <n>: start (base <hash>)` (`.aip/runs/<request>/<part>/progress.md`). Ngoài vòng task không có base thì bỏ `--since`.

Trạng thái: exit 0 → `passed`; exit 1 (lỗi kiểm) hoặc 2 (sai đối số, thiếu thư mục nguồn, ref sai) → `failed`, sửa rồi chạy lại. Cảnh báo PL3/PL4 không đổi mã thoát, ghi trong `summary`.

Thiếu điều kiện tiên quyết: kiểm file tồn tại TRƯỚC khi chạy lệnh 3 (thiếu `structure.json` thì công cụ thoát 2, không phải "chưa chạy"):
- thiếu `project-knowledge/structure.json` → `status: not_run`, `reason: no_structure_json`;
- thiếu `tools/structure-tool.mjs` → `status: not_run`, `reason: no_tool`;
- cả hai ghi thêm mục vào `remaining_risks`. Không `blocked`, không tính là lệnh đỏ; `status` tổng của `agent_result` vẫn là `completed` (ngoại lệ có chủ ý so với quy tắc "mục bắt buộc `not_run` thì `blocked`" của contract đầu ra).
- `mvn` hoặc `lint-imports` không có trên PATH → lệnh 2 cũng `not_run`, `reason` nêu lệnh thiếu.
- Chạy toàn cây (không `--since`): lỗi nằm ngoài file của task thì ghi vào `remaining_risks`, không tính `failed`.

Cần package mới mà không hỏi được (chế độ nhúng) → `status: blocked` + `questions[]`, không tự tạo package (ARD mục 9). Phiên tương tác thì hỏi người dùng khi cần tách package vì lớn hoặc thêm tầng/module mới.
Module `shared` ([shared-module.md](architecture/cross-cutting/shared-module.md)) và `feign-client` ([feign-contract.md](architecture/cross-cutting/feign-contract.md)) thuộc nhãn N4: chỉ `backend-init` dựng hoặc người chốt; slice cần mà project chưa có thì hỏi, không tự tạo.

- **Đúng một aggregate/use-case** (không phình); chuyển đổi ở biên chỉ qua mapper; đặt tên theo convention.
- Nêu rõ phần **bỏ qua / giả định** (fail-loud). Con người **duyệt diff** trước merge/push
  (protected branch: mỗi commit).

## Ranh giới an toàn

- Một use-case/aggregate mỗi lần; **KHÔNG chạy DB migration thật** (thuộc skill `data-db-migration` của plugin
  `data`); **KHÔNG externalize config/secret** sang Consul/Vault (thuộc `backend-migrate-vault-consul`, lớp `*Properties`/`Settings` vẫn dùng bình thường); không đụng secret.
- Defer `code-convention.md` + **blueprint kiến trúc tuyệt đối**; **KHÔNG chép lại cây/naming** của template —
  chỉ TRỎ tới `architecture/<stack>-<kiểu>.template.md` + `ARD.md`.
- Đổi kiến trúc là việc của `backend-migrate-architecture`, không phải skill này.
- Chỉ chạm plugin `backend`. Con người duyệt diff trước merge/push (protected branch: mỗi commit).

## Ghi chú

- Chưa chạy `backend-init` → thiếu `project-knowledge/`; đề nghị chạy `backend-init` trước để có kiến trúc +
  data-model làm chuẩn, rồi mới gọi skill này.
- Nối hạ tầng thật là recipe khác, ngoài phạm vi slice này: DB migration → `data-db-migration` (plugin
  `data`); externalize config/secret sang Consul/Vault → `backend-migrate-vault-consul`.
