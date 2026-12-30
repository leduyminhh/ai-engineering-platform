# Checklist — Definition of Done cho một slice

Chạy checklist này trước khi báo "xong". Ưu tiên kiểm định **tất định** (build/test/lint ranh giới) + nêu
thành thật phần bỏ qua/giả định. Ngôn ngữ đo được — mỗi mục hoặc XANH có bằng chứng, hoặc ghi rõ vì sao bỏ qua.

## Kiểm định tất định (phải xanh, kèm lệnh + kết quả THẬT)

- [ ] **Build xanh** bằng lệnh thật của stack (Maven `mvn -q -DskipTests=false test` / `mvn verify`; Gradle
      `./gradlew build`; Python `pytest` + build nếu có). Dán lệnh + số pass/fail. Ngoại lệ vòng task: khi slice chạy trong vòng task của `plan-execution`, chỉ compile và test hẹp; full build và full suite dồn về `finish.md` bước 4 của `branch-finish`.
- [ ] **Test use-case xanh:**
  - **Unit lõi** cho use-case chạy được **KHÔNG cần DB/framework** — mock/fake **driven port** (Java: Mockito
    mock; Python: fake/`Protocol` stub). Kiểm invariant + luồng command/query.
  - **Adapter chạm hạ tầng** (persistence/gateway) có **integration test** riêng (Testcontainers/H2 cho JPA;
    fixture DB cho SQLAlchemy) — chỉ khi slice thực sự thêm adapter mới chạm hạ tầng.
- [ ] **Ranh giới xanh:** chạy công cụ kiểm chiều phụ thuộc của stack; mỗi công cụ chỉ ép những gì rule của nó khai, phần còn lại giữ bằng review —
  - **Java:** **ArchUnit** test (`*ArchitectureTest`) — lõi KHÔNG phụ thuộc adapter; web ↮ persistence (Clean: `..adapter.in..` ↮ `..adapter.out..`);
    framework/ORM không lọt vào lõi nhờ pom module lõi không khai dependency (trình biên dịch ép; riêng Clean còn có rule `loiKhongPhuThuocFramework`); [Inference] phần pom chưa chạy trên project thật.
  - **Python:** **import-linter** (`lint-imports`; Windows đặt `PYTHONUTF8=1`) — contract `*-layers` chặn lõi import `infrastructure`.
    `domain-independent` chặn `domain` (Clean: `entity`, `usecase`) import `fastapi`/`sqlalchemy`; ở Onion, Hexagonal và CQRS contract này không có `application` làm nguồn nên `application` import chúng không bị chặn, chỉ giữ bằng review.
    `web-khong-goi-persistence` chỉ chặn web ↔ persistence, không phải mọi cặp inbound/outbound.
    Ca `application` import `sqlalchemy` vẫn exit 0 đã chạy trên khung dựng ngoài repo (không đi kèm plugin); [Unverified] chưa chạy trên project thật.
  - Kiểu **layered** không có công cụ ép → nêu rõ đã kiểm bằng mắt/review (fail-loud).
- [ ] **Vị trí file xanh (G-A):** `node tools/structure-tool.mjs check-placement project-knowledge/structure.json --root . --since <base>` exit 0 (`<base>` = hash trong dòng ledger `Task <n>: start (base <hash>)`). Thiếu `structure.json` hoặc `tools/structure-tool.mjs` → `not_run` + `reason` (`no_structure_json` / `no_tool`), xem SKILL.md bước 5; không tính là đỏ.

## Đúng phạm vi slice (không phình)

- [ ] **Đúng MỘT aggregate + MỘT use-case** (command hoặc query) + **một** driven port + **một** adapter.
      Không sinh thêm feature/port/adapter chưa dùng.
- [ ] **Một transaction = một aggregate**; transaction bao quanh use-case, không rải ở adapter; liên aggregate
      dùng domain event (không nới transaction).
- [ ] Nhánh **Query (CQRS)** trả read model (`*View`) trực tiếp, KHÔNG qua aggregate/command/mapper command: với Java, read model `InvoiceView` ở `application/query` (không ở `api-contract`), controller web map sang DTO published `InvoiceResponse` bằng `InvoiceQueryDtoMapper` (mapper DTO phía đọc); Python read model ở `application/query`, web dùng schema Pydantic.

## Đúng kiến trúc + convention

- [ ] File đặt **đúng tầng/module** theo blueprint `<stack>-<kiểu>.template.md` (không tự chế cây/naming).
- [ ] **Chuyển đổi ở biên chỉ qua mapper** (định nghĩa: [ARD.md](../architecture/ARD.md)
      mục 5): DTO↔command (inbound), aggregate↔row (persistence)
      qua mapper RIÊNG cạnh adapter (Java: MapStruct; Python: module hàm; khuôn mã: [mapping.md](../architecture/cross-cutting/mapping.md)); ACL map tay. Rule M1 (G-B) bắt
      chỗ khởi tạo kiểu biên ngoài mapper; M3 bắt mapper chứa logic nghiệp vụ (Java; Python chỉ có P-M1 và M2); G-A xác nhận file mapper nằm
      đúng package đã khai trong `structure.json`. KHÔNG map inline, KHÔNG trộn một class cho DTO/aggregate/row.
- [ ] Entity/row RIÊNG khỏi aggregate; aggregate KHÔNG mang annotation ORM.
- [ ] **Đặt tên** theo `code-convention.md` + danh xưng của template (`*Repository`/`*Port`/`*Gateway`/
      `*Adapter`/`*Command`/`*View`… ; Clean: `*Gateway`, `*InputBoundary`, `*OutputBoundary`); dùng Ubiquitous Language, không thuật ngữ kỹ thuật.
- [ ] **Cấu hình chỉ qua lớp `*Properties`/`Settings`** ([configuration.md](../architecture/cross-cutting/configuration.md)): giá trị đổi theo môi trường đi từ
      `application.yml`/`.env.example` vào `*Properties` (Java) hoặc `BaseSettings` (Python); lõi (`domain`/`application`, `entity`/`usecase`) KHÔNG đọc `@Value`,
      `Environment`, `System.getenv`, `os.environ`, chỉ nhận giá trị qua constructor.
- [ ] **Lombok theo [lombok.md](../architecture/cross-cutting/lombok.md)** (chỉ Java/Spring Boot): KHÔNG `@Data`, `@Setter` ở `domain` (Clean: `entity`, vòng lõi); KHÔNG `@Data`,
      `@EqualsAndHashCode` ở entity JPA.
- [ ] **Exception mang key** ([exceptions-i18n.md](../architecture/cross-cutting/exceptions-i18n.md)): exception nghiệp vụ kế thừa `KeyedException` (Java) /
      `DomainError` (Python), mang key và tham số, KHÔNG mang câu chữ; enum key của BC ở Java `domain/exception/`, Python `domain/exceptions.py` (Clean: `entity/exception/`); chỉ handler dịch theo locale; key mới có ở cả bundle `vi` và `en`.
- [ ] **Chủ sở hữu lớp nền:** lượt slice đầu của `backend-implement` dựng/ghi `ApiExceptionHandler`, `LocaleConfig`, `MessageKeysTest` (Java) và `error_handler.py` + catalog `i18n/vi.json`, `en.json` (Python); `backend-init` không tạo các lớp này.
- [ ] **Test đặt theo [test-layout.md](../architecture/cross-cutting/test-layout.md)**: module và thư mục theo kiểu đã chọn; `*Test` không cần Docker, `*IT` cần
      container; Python dùng marker `unit`/`integration`.

## Ranh giới an toàn (không vượt phạm vi)

- [ ] KHÔNG chạy DB migration thật; KHÔNG externalize config/secret sang Consul/Vault (việc của `backend-migrate-vault-consul`, lớp `*Properties`/`Settings` vẫn dùng bình thường); không đụng secret.
- [ ] `domain`/`application` không import framework/ORM/web; inbound không gọi thẳng outbound.
- [ ] Chỉ chạm plugin `backend`; không đụng CLI/adapter/engine.

## Thành thật (bắt buộc báo — fail-loud)

- [ ] Nêu rõ **giả định** đã dùng (aggregate/invariant/loại use-case khi input thiếu; stack/lib suy đoán).
- [ ] Nêu rõ phần **bỏ qua verify** và lý do (vd CI không đủ hạ tầng boot → chạy phần chạy được + báo scope
      skip; không im lặng coi như đã phủ).
- [ ] KHÔNG tuyên bố hoàn tất khi build/test/ranh giới chưa xanh.
- [ ] **Con người duyệt diff** trước merge/push (protected branch: mỗi commit) — ranh giới an toàn của khung.
