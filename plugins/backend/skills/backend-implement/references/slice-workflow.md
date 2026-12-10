# Slice workflow — sinh vertical slice, DEFER cây/naming/boundary cho blueprint

Sau khi chốt phạm vi ([use-case-intake.md](use-case-intake.md)), sinh slice xuyên mọi tầng. **Nguồn sự thật
cho vị trí file + ranh giới + đặt tên là blueprint kiến trúc đã chọn** — `architecture/<stack>-<kiểu>.template.md`
+ [ARD.md](../architecture/ARD.md). File này **KHÔNG chép lại cây thư mục** — chỉ nêu cách vận dụng blueprint
cho một slice và các điểm dễ sai.

## Mục lục

- Nguyên tắc nền: đọc blueprint, đừng chế
- Luồng một slice (đi qua các tầng)
- Map ở biên (recap — chi tiết ở template mục "Implementation"/"Standards")
- Đặt driven port đúng chỗ theo kiểu
- Ranh giới transaction
- Quy ước cắt ngang khi sinh slice
- Điểm khác Java vs Python (chỉ nêu điểm lệch — chi tiết ở template)
- Ranh giới an toàn khi sinh
- Sau khi sinh

## Nguyên tắc nền: đọc blueprint, đừng chế

- Mở đúng template theo `project-knowledge/architecture.md`: `<stack>` ∈ {`java`, `python`}, `<kiểu>` ∈
  {`onion-ddd`, `hexagonal-ddd`, `hexagonal-cqrs`, `clean`}; kiểu **layered** đơn giản thì theo
  `source-structure.md` của project. `clean` là template riêng (bốn vòng `entity`/`usecase`/`adapter`/`framework`),
  không phải biến thể của Hexagonal.
- Project chưa có slice nào (`backend-init` không sinh example): đây là **example use case xuyên tầng đầu tiên**
  ([ARD.md](../architecture/ARD.md) mục 8), sinh theo domain THẬT, không dùng `billing`/`Invoice` minh hoạ của blueprint.
- Trong template, **annotation cạnh mỗi package/file trong "Cây thư mục" nói rõ vai trò** (AGGREGATE ROOT,
  VALUE OBJECT, driving/driven port, adapter, mapper, controller…). Đặt mỗi file của slice vào đúng folder
  theo annotation đó — **một file cho mỗi folder mà use-case đi qua**, không bỏ tầng, không gộp tầng.
- Đặt tên **đúng danh xưng của template** (đừng mặc định gọi "DTO"): xem mục "Standards"/"Naming" của template
  và [ARD.md](../architecture/ARD.md) mục 8.

## Luồng một slice (đi qua các tầng)

Theo hợp đồng "một use-case xuyên mọi tầng" của [ARD.md](../architecture/ARD.md) mục 8:

1. **Inbound adapter** (controller/route) nhận **kiểu ở biên** (request/params) → **mapper biên** đổi sang
   **command** → gọi use-case qua **driving port** (Hexagonal: `application/port/in`; Clean: Input Boundary ở
   `usecase/port/in`, controller không gọi Interactor trực tiếp; Onion/layered: gọi thẳng application service).
2. **Use-case / application service** (tầng `application`) **điều phối**: dựng/nạp aggregate, gọi quy tắc
   nghiệp vụ, gọi **driven port**. KHÔNG chứa quy tắc nghiệp vụ (ở domain), KHÔNG chi tiết hạ tầng.
3. **Aggregate + quy tắc** (tầng `domain`): invariant/chuyển trạng thái nằm trong aggregate root / value
   object / domain service. Thuần POJO/Python, không import hạ tầng.
4. **Driven port + adapter** (persistence/gateway): adapter hiện thực port, **mapper** đổi aggregate↔row.
5. **Wiring** (bootstrap/DI): nối port → adapter. Đây là nơi duy nhất "thấy" framework.

**Nhánh Query (CQRS):** bỏ qua aggregate — read repository/adapter trả **read model (`*View`) trực tiếp**,
KHÔNG qua command, KHÔNG mapper command. Xem template `<stack>-hexagonal-cqrs`; Clean không có nhánh Query riêng.

## Map ở biên (recap — chi tiết ở template mục "Implementation"/"Standards")

Lõi luôn sạch nhờ **map ở biên bằng mapper RIÊNG cạnh adapter** (khuôn mã: [mapping.md](../architecture/cross-cutting/mapping.md)),
KHÔNG map inline trong adapter, KHÔNG trộn một class cho cả DTO/aggregate/row:

| Ranh giới | Map ở | Java | Python |
|-----------|-------|------|--------|
| DTO biên ↔ command | inbound adapter **delegate** mapper | interface **MapStruct** RIÊNG cạnh controller (`*DtoMapper`) | **module hàm thuần** `web/mapper.py` |
| aggregate ↔ row/entity | persistence adapter **delegate** mapper | **MapStruct** `*EntityMapper` ở `persistence/mapper/` | `persistence/mapper.py` |
| DTO hệ ngoài ↔ VO domain | ACL adapter (gateway) | **map tay** (dịch ngữ nghĩa, không MapStruct) | **map tay** trong adapter |

Entity/row **RIÊNG** khỏi aggregate; aggregate KHÔNG mang annotation ORM (`@Entity`/mapping). DTO của hệ
ngoài **không rời** adapter ACL.

## Đặt driven port đúng chỗ theo kiểu

Điểm phân biệt chắc chắn giữa các kiểu là **vị trí repository/port** (quy ước đóng gói, không phải luật gốc —
xem [ARD.md](../architecture/ARD.md)):

- **Onion + DDD:** repository interface khai ở **`domain/repository`** (Java) / **`domain/repository/`**
  (Python) — để Domain Service cũng gọi được; gateway không thuộc domain ở `application/port(s)`.
- **Hexagonal + DDD / Hexagonal + CQRS:** driven port khai ở **`application/port/out`** (Java) /
  **`application/ports/outbound.py`** (Python); driving port ở `application/port(s)/in(bound)`.
- **Clean:** `*Gateway` khai ở **`usecase/port/out`** (Java) / **`usecase/port/gateway.py`** (Python); driving port là
  Input Boundary ở `usecase/port/in` (Java) / `usecase/port/input_boundary.py` (Python); tên lớp dùng `Gateway`, không `Port`.
- Hiện thực của **mọi** port nằm ở vòng ngoài cùng (`infrastructure` / `adapter` driven).

## Ranh giới transaction

- **Đặt ở use-case, KHÔNG ở adapter.** Rải `@Transactional`/commit lẻ ở từng adapter cho use-case ghi nhiều
  bước → nhiều transaction rời, mất nguyên tử. Java: `TransactionPort`/proxy ở bootstrap; Python: unit-of-work
  ở application.
- Clean Java đặt `@Transactional` ở Gateway implementation thay vì ở Interactor: theo mục Transaction của
  `java-clean.template.md`.
- **Một transaction = một aggregate** (Vernon, dẫn trong [ARD.md](../architecture/ARD.md)): cần đổi nhiều
  aggregate → eventual consistency qua **domain event**, không nới transaction.
- Domain event: aggregate ghi event nội bộ; application service **phát sau khi lưu, trong cùng transaction**;
  ra hệ ngoài đáng tin cậy → transactional outbox (ngoài phạm vi slice tối thiểu, chỉ nêu khi cần).

## Quy ước cắt ngang khi sinh slice

Mỗi chủ đề viết một lần ở `architecture/cross-cutting/`; mở file chủ đề mà slice chạm tới, không chép lại nội dung vào code hay tài liệu của slice:

- **Cấu hình** — [configuration.md](../architecture/cross-cutting/configuration.md): giá trị đi qua lớp `*Properties` (Java) / `Settings` (Python) đặt ở gói `config`; lõi nhận giá trị qua constructor, không đọc `@Value`, `Environment`, `os.environ`.
- **Exception và i18n** — [exceptions-i18n.md](../architecture/cross-cutting/exceptions-i18n.md): exception nghiệp vụ mang key và tham số, không mang câu chữ; key mới phải có ở cả bundle `vi` và `en`.
- **Lombok** — [lombok.md](../architecture/cross-cutting/lombok.md) (chỉ Java/Spring Boot): `@Data` và `@Setter` cấm ở `domain`/`entity`; `@Data` và `@EqualsAndHashCode` cấm ở entity JPA.
- **Test** — [test-layout.md](../architecture/cross-cutting/test-layout.md): đặt test theo module và thư mục của kiểu đã chọn; `*Test` không cần Docker, `*IT` cần container, Python dùng marker `unit`/`integration`.
- **Mapper** — [mapping.md](../architecture/cross-cutting/mapping.md): Java dùng MapStruct (J1), class viết tay cho ACL và dòng SQL thuần (J2); Python dùng module hàm thuần (P1).
- **`shared`** — [shared-module.md](../architecture/cross-cutting/shared-module.md): util tĩnh, hằng số và lớp nền exception, không nghiệp vụ; module mới thuộc nhãn N4, chỉ `backend-init` hoặc người chốt dựng.
- **`feign-client`** — [feign-contract.md](../architecture/cross-cutting/feign-contract.md): module tuỳ chọn `<bc>-feign-client` cho BC publish API qua Feign; thuộc nhãn N4 như `shared`.

## Điểm khác Java vs Python (chỉ nêu điểm lệch — chi tiết ở template)

| Khía cạnh | Java/Spring | Python/FastAPI |
|-----------|-------------|-----------------|
| Ép ranh giới | **ArchUnit** (test) + cô lập Maven multi-module (compiler) | **import-linter** (`lint-imports`), không có compiler cô lập |
| Khai port | `interface` | `typing.Protocol` (structural — adapter không import ngược lõi) |
| Mapper | MapStruct interface RIÊNG (`@Mapper(componentModel = "spring")`) | module hàm thuần |
| Inbound web (Hexagonal) | tách module `<bc>-web-api` (package `webapi`) | giữ trong `infrastructure/inbound/web` |

## Ranh giới an toàn khi sinh

- KHÔNG import framework/ORM/web trong `domain`/`application`; inbound adapter KHÔNG gọi thẳng outbound
  adapter (đi qua use-case/port).
- KHÔNG chạy DB migration thật, KHÔNG externalize config/secret sang Consul/Vault (việc của `backend-migrate-vault-consul`, lớp `*Properties`/`Settings` vẫn đúng), không đụng secret — ngoài phạm vi slice.
- Đánh dấu file là ví dụ/slice mới rõ ràng; giữ **tối giản, không phình** (một aggregate, một use-case).

## Sau khi sinh

Chuyển sang [checklist.md](checklist.md) để verify Definition of Done trước khi báo xong.
