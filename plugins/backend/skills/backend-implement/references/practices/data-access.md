# Truy cập dữ liệu: transaction, locking, phân trang

Reference thực hành cho slice ghi/đọc dữ liệu. Đọc cùng [slice-workflow.md](../slice-workflow.md), [checklist.md](../checklist.md) và [resilience-cache.md](resilience-cache.md) khi thiết kế repository/query.

## Mục lục

- Ranh giới transaction
- Optimistic locking
- Pessimistic locking
- Retry xung đột
- Phân trang offset và keyset
- N+1 và batch
- Idempotency-Key
- Mặc định ORM và connection pool
- Lệnh kiểm
- Checklist nhanh

## Ranh giới transaction

- Một transaction bao **một use case** và một aggregate; command chạm nhiều aggregate thì dùng eventual consistency qua domain event, không mở transaction ôm nhiều aggregate.
- **Không gọi mạng trong transaction**: không gọi HTTP, broker, email, cache mạng hay dịch vụ ngoài khi transaction đang mở. Gọi ra ngoài trước/sau transaction hoặc dùng transactional outbox (xem `messaging-outbox.md` của skill này).
- Java: `@Transactional` ở boundary use case/service hoặc `TransactionTemplate`; Python: session/Unit of Work mở ở use case (dependency của router hoặc context manager), adapter ghi không tự commit khi nằm trong UoW.
- `[Unverified]` Mẫu transaction/commit dưới đây minh hoạ API phổ biến; chọn theo stack thật của project và kiểm bằng integration test.

```java
@Transactional
public String issue(IssueInvoiceCommand cmd) {
  Invoice invoice = repo.findById(cmd.id()).orElseThrow(InvoiceNotFound::new);
  invoice.issue();                 // invariant trong aggregate
  repo.save(invoice);              // một aggregate, một transaction
  return invoice.id();
}
```

```python
def issue_invoice(cmd: IssueInvoiceCommand, uow: UnitOfWork) -> str:
    with uow:                    # mở transaction ở use case, không mở trong adapter
        invoice = uow.invoices.get(cmd.id)
        invoice.issue()
        uow.commit()             # gọi mạng/event sau commit hoặc qua outbox
        return invoice.id
```

## Optimistic locking

- Dùng khi xung đột ghi ít: thêm cột `version`, JPA `@Version` hoặc SQL `UPDATE ... SET version = version + 1 WHERE id = ? AND version = ?`. Phải kiểm **rowcount/affected rows = 1**; bằng 0 nghĩa là conflict, không im lặng bỏ qua.
- Conflict trả lỗi nghiệp vụ rõ (409/retry có trần), không ghi đè bản cũ; test hai luồng cập nhật cùng bản ghi.

```sql
UPDATE invoice
   SET status = ?, version = version + 1
 WHERE id = ? AND version = ?;
-- rowcount = 0: bản ghi đã đổi giữa đọc và ghi -> conflict
```

## Pessimistic locking

- Dùng cho nghiệp vụ cần giữ khoá ngắn (trừ số dư, giữ chỗ tồn kho): `SELECT ... FOR UPDATE` trong transaction, đọc lại dữ liệu sau khi có khoá.
- **Thứ tự khoá** cố định (theo bảng/id đã sắp xếp) để tránh deadlock khi hai luồng khoá nhiều bản ghi theo thứ tự khác nhau; giữ khoá trong thời gian ngắn, không gọi mạng khi đang giữ khoá. Deadlock/timeout phải retry có trần.

```python
rows = session.execute(
    text("SELECT id, balance FROM account WHERE id IN :ids ORDER BY id FOR UPDATE"),
    {"ids": sorted(ids)},
).all()  # khoá theo thứ tự id cố định, tránh deadlock
```

## Retry xung đột

- Chỉ retry lỗi **xung đột/transient** (optimistic conflict, deadlock, serialization failure); không retry lỗi nghiệp vụ hay validation.
- Retry có **trần** (ví dụ tối đa 3 lần) + backoff/jitter nhỏ; sau trần trả lỗi rõ cho caller, không vòng vô hạn. Với luồng ghi có idempotency key để retry không tạo bản ghi trùng.

## Phân trang offset và keyset

- `offset/limit` đơn giản nhưng chậm khi offset lớn và có thể nhảy dòng khi dữ liệu đổi; phù hợp màn hình nhỏ/trang quản trị.
- **Keyset/cursor** cho danh sách lớn: sắp xếp ổn định có **tiebreaker** duy nhất, ví dụ `ORDER BY created_at DESC, id DESC`; cursor mang cả `(created_at, id)` để không mất/lặp dòng khi bằng timestamp.
- Luôn có **default size** (ví dụ 20) và **max size** (ví dụ 100); vượt max thì từ chối `400` (hoặc kẹp có ghi rõ — chọn một chính sách). Trả kiểu `Page<T>` gồm items + con trỏ/hasNext, không trả mảng trần không giới hạn.
- `[Unverified]` Tên kiểu `Page<T>`/`Slice` khác nhau theo framework; giữ tên `Page` trong template để nhất quán port/API.

```java
public record Page<T>(List<T> items, String nextCursor, boolean hasNext) {}

@Query("""
    select i from Invoice i
    where (i.createdAt, i.id) < (:createdAt, :id)
    order by i.createdAt desc, i.id desc
    """)
List<InvoiceEntity> pageBefore(@Param("createdAt") Instant createdAt, @Param("id") String id, Pageable pageable);
```

## N+1 và batch

- Không lazy-load quan hệ trong vòng lặp; dùng `JOIN FETCH`/projection DTO cho đọc, hoặc nạp batch theo `IN (...)` và map trong bộ nhớ. Giới hạn kích thước batch (ví dụ 500 id/lần).
- Bật đếm query ở test integration cho endpoint list để bắt N+1 (số query không tăng theo số dòng); với write nhiều dòng dùng `saveAll`/`bulk insert` có kiểm batch size.

## Idempotency-Key

Theo [draft IETF `-09`](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/), chưa phải RFC; các mã lỗi dưới ở mức SHOULD. Contract đã chốt khác thì theo contract.

- **Nơi lưu:** bảng có ràng buộc duy nhất theo chủ thể (kèm tenant nếu có) + thao tác + khoá; chủ thể lấy từ principal đã xác thực. Kiểm định dạng và độ dài khoá.
- **Fingerprint:** băm tham số đường dẫn và body đã chuẩn hoá, lưu cùng khoá. Draft để tuỳ chọn, nhưng thiếu nó thì không phát hiện được khoá dùng lại cho nội dung khác.
- **Giữ khoá:** `INSERT` dòng `PROCESSING` kèm token sở hữu trong transaction ngắn riêng, để ràng buộc duy nhất chọn bên thắng; không `SELECT` rồi mới `INSERT`.
- **Lưu kết quả:** ghi nghiệp vụ và response (status, body) trong **cùng transaction**; rollback thì xoá dòng giữ khoá, chỉ khi nó còn `PROCESSING` và đúng token của mình.
- **Gọi lại:** thiếu khoá bắt buộc → `400`; cùng khoá khác fingerprint → `422`; request đầu chưa xong → `409`; đã xong → trả kết quả đã lưu, không chạy lại nghiệp vụ.
- **Hạn giữ:** dài hơn cửa sổ retry của client, công bố trong contract, có job dọn. Dòng `PROCESSING` cần hạn riêng để chiếm lại khi process chết (thao tác có thể đã gọi dịch vụ ngoài thì đối soát trước khi chạy lại): update có điều kiện đổi token sở hữu; bên cũ lưu kết quả theo token, rowcount 0 thì rollback.
- **Gọi dịch vụ ngoài** (thanh toán): rollback không hoàn tác được. Gọi thẳng hay qua outbox đều không gửi nguyên khoá client, vì nó chỉ duy nhất theo chủ thể và thao tác: gửi khoá suy ra ổn định (ví dụ hash) từ (tenant, chủ thể, thao tác, khoá client). Không dùng id của dòng idempotency, vì dòng bị xoá khi rollback. Chưa đối soát thì giữ dòng, không chạy lại.

## Mặc định ORM và connection pool

- Spring Boot 3.5, ứng dụng web servlet dùng JPA, [bật sẵn](https://github.com/spring-projects/spring-boot/blob/v3.5.0/spring-boot-project/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/orm/jpa/JpaBaseConfiguration.java) Open EntityManager in View để lazy load được ở tầng web. Đặt `spring.jpa.open-in-view=false` ([Spring Boot](https://docs.spring.io/spring-boot/reference/data/sql.html)) để truy vấn không phát sinh lúc render response. Project đang chạy: rà các đường đọc còn lazy load ở tầng web và chạy test trước khi tắt, làm thành thay đổi riêng.
- `LazyInitializationException` là chạm dữ liệu chưa nạp khi session đã đóng ([Javadoc](https://docs.hibernate.org/orm/current/javadocs/org/hibernate/LazyInitializationException.html)): nạp đủ trong transaction (`JOIN FETCH`, `@EntityGraph`, projection) rồi map sang DTO. Không đổi sang `EAGER`, vì mọi nơi nạp entity đó đều phải gánh.
- [`@ManyToOne`](https://github.com/jakartaee/persistence/blob/3.1-3.1.0-RELEASE/api/src/main/java/jakarta/persistence/ManyToOne.java) và [`@OneToOne`](https://github.com/jakartaee/persistence/blob/3.1-3.1.0-RELEASE/api/src/main/java/jakarta/persistence/OneToOne.java) mặc định `EAGER` (JPA 3.1): khai `fetch = FetchType.LAZY`.
- SQLAlchemy asyncio: lazy load ngầm sẽ lỗi. Nạp bằng `selectinload`, đặt `expire_on_commit=False`, cân nhắc `lazy="raise"` ([asyncio ORM](https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html)).
- Pool mặc định: HikariCP `maximumPoolSize` 10, `connectionTimeout` 30000 ms ([HikariCP](https://github.com/brettwooldridge/HikariCP)); SQLAlchemy `QueuePool` `pool_size` 5, `max_overflow` 10, chờ 30 giây ([pooling](https://docs.sqlalchemy.org/en/20/core/pooling.html)).
- **Dấu hiệu cạn pool:** request đứng chờ rồi lỗi (`SQLException` sau `connectionTimeout`; `QueuePool limit of size 5 overflow 10 reached`). Trước khi tăng pool, tìm kết nối không trả, transaction dài, lời gọi mạng trong transaction ([SQLAlchemy errors](https://docs.sqlalchemy.org/en/20/errors.html#error-3o7r)). Tổng kết nối tối đa (kể cả overflow) của mọi instance phải dưới giới hạn của DB.

## Lệnh kiểm

- `mvn test -Dtest='InvoiceRepositoryIT'` (Java) hoặc `pytest -q -m integration` (Python): thêm test **2 luồng** cùng cập nhật một aggregate — một bên thắng, một bên nhận conflict/409, không mất cập nhật; test **size cực đại** vượt max bị `400` và cursor không trả trùng/thiếu dòng.
- `[Unverified]` Lệnh cụ thể phụ thuộc build tool và tên test trong project; chạy lại lệnh thật ở bước verify của slice.

## Checklist nhanh

- [ ] Transaction mở đúng một use case, một aggregate; không có lời gọi mạng/HTTP/broker bên trong.
- [ ] Ghi có version kiểm rowcount hoặc khoá `FOR UPDATE` theo thứ tự cố định; retry xung đột có trần.
- [ ] Danh sách có default + max size, sắp xếp ổn định + tiebreaker, trả `Page<T>`; có test 2 luồng và size cực đại.
- [ ] Không có N+1 trong luồng đọc; test/đếm query nếu danh sách lớn.
