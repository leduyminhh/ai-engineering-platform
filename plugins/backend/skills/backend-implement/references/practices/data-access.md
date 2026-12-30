# Truy cập dữ liệu: transaction, locking, phân trang

Reference thực hành cho slice ghi/đọc dữ liệu. Đọc cùng [slice-workflow.md](../slice-workflow.md), [checklist.md](../checklist.md) và [resilience-cache.md](resilience-cache.md) khi thiết kế repository/query.

## Mục lục

- Ranh giới transaction
- Optimistic locking
- Pessimistic locking
- Retry xung đột
- Phân trang offset và keyset
- N+1 và batch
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

## Lệnh kiểm

- `mvn test -Dtest='InvoiceRepositoryIT'` (Java) hoặc `pytest -q -m integration` (Python): thêm test **2 luồng** cùng cập nhật một aggregate — một bên thắng, một bên nhận conflict/409, không mất cập nhật; test **size cực đại** vượt max bị `400` và cursor không trả trùng/thiếu dòng.
- `[Unverified]` Lệnh cụ thể phụ thuộc build tool và tên test trong project; chạy lại lệnh thật ở bước verify của slice.

## Checklist nhanh

- [ ] Transaction mở đúng một use case, một aggregate; không có lời gọi mạng/HTTP/broker bên trong.
- [ ] Ghi có version kiểm rowcount hoặc khoá `FOR UPDATE` theo thứ tự cố định; retry xung đột có trần.
- [ ] Danh sách có default + max size, sắp xếp ổn định + tiebreaker, trả `Page<T>`; có test 2 luồng và size cực đại.
- [ ] Không có N+1 trong luồng đọc; test/đếm query nếu danh sách lớn.
