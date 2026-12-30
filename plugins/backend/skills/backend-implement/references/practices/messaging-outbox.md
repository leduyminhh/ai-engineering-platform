# Messaging: transactional outbox, consumer idempotency và DLQ

Reference cho slice có publish/consume event bất đồng bộ. Dùng cùng [data-access.md](data-access.md), [checklist.md](../checklist.md); hợp đồng sự kiện nằm ở [asyncapi.md](../../../backend-api-contract/references/asyncapi.md) của skill `backend-api-contract`.

## Mục lục

- Transactional outbox
- Consumer idempotency và inbox
- Retry, backoff và DLQ
- Ánh xạ message ở biên
- OutboxRelay khác scheduler inbound
- Checklist nhanh

## Transactional outbox

- Ghi **outbox** cùng transaction lệnh ghi: lưu aggregate và dòng outbox trong cùng DB transaction; không publish thẳng ra broker trong transaction và không dual-write (lưu DB xong mới publish dễ mất event nếu publish lỗi).
- **Relay** đọc outbox chưa gửi, publish, rồi đánh dấu đã gửi; dùng lease/khoá (`FOR UPDATE SKIP LOCKED` hoặc trạng thái `SENDING` + lease hết hạn) để nhiều instance không gửi trùng song song; nếu crash sau publish thì lần sau gửi lại → **at-least-once**.
- **Thứ tự theo key:** partition/message key là aggregate id để các event của cùng aggregate đi đúng thứ tự; không hứa thứ tự toàn cục giữa các key.
- **Dọn bảng outbox:** sau khi gửi thành công, dọn dòng cũ theo retention (hoặc job archival); có index trên trạng thái + thời gian tạo; bảng không phình vô hạn.
- Hợp đồng/topic và schema event theo [asyncapi.md](../../../backend-api-contract/references/asyncapi.md); payload chuẩn hoá trước khi ghi outbox.

```java
@Transactional
void issue(IssueInvoiceCommand cmd) {
  Invoice invoice = repo.findById(cmd.id()).orElseThrow();
  invoice.issue();
  repo.save(invoice);
  outboxRepo.save(OutboxRow.of("invoice.issued.v1", invoice.id(), eventMapper.toPayload(invoice)));
} // relay @Scheduled đọc outbox, publish, đánh dấu sent
```

```python
with uow:  # cùng transaction với aggregate
    invoice = uow.invoices.get(cmd.id)
    invoice.issue()
    uow.outbox.add(OutboxRow.of("invoice.issued.v1", invoice.id, mapper.to_payload(invoice)))
    uow.commit()  # relay đọc outbox sau commit
```

## Consumer idempotency và inbox

- Consumer duy nhất xử lý trùng: ghi **inbox** với `event_id` là **khoá duy nhất** (primary key/unique) trong cùng transaction với side effect; event đến lần hai bị bỏ qua hoặc trả ack mà không chạy lại nghiệp vụ.
- **Ack sau commit:** chỉ ack message sau khi transaction xử lý + ghi inbox commit thành công; crash trước commit thì message được giao lại (at-least-once).
- Xử lý message hỏng không retry được (schema lỗi, payload thiếu) → gửi **DLQ** kèm metadata, không kẹt consumer; message không idempotent được phải có khoá nghiệp vụ riêng ngoài `event_id`.

```python
def handle(msg: Message, uow: UnitOfWork) -> None:
    with uow:
        inserted = uow.inbox.insert_if_absent(msg.event_id)  # UNIQUE(event_id)
        if not inserted:
            return  # đã xử lý trước đó; ack sau commit
        service.apply(mapper.to_command(msg))
        uow.commit()
    broker.ack(msg)  # ack SAU commit
```

## Retry, backoff và DLQ

- **Retry** chỉ lỗi tạm thời (DB/broker timeout, lỗi mạng); dùng **backoff** + jitter, giới hạn số lần; không retry vô hạn trong vòng xử lý.
- Hết số lần retry (hoặc lỗi schema/permanent) → **DLQ** kèm lý do, topic gốc, event id, thời điểm; có cách replay có kiểm soát và metric cảnh báo DLQ.
- `[Unverified]` Cách cấu hình retry/DLQ khác nhau theo broker (Kafka retry topic, RabbitMQ DLX, SQS redrive); chọn đúng cơ chế của broker project và đo lại.

## Ánh xạ message ở biên

- Mapper message → command đặt **ở biên inbound** (Java: `inbound/messaging/mapper/` hoặc MapStruct; Python: `inbound/messaging/mapper.py` hoặc `adapter/messaging/mapper.py`), không đưa DTO event vào `domain`/`application`.
- Consumer chỉ map rồi gọi use case/handler; không gọi thẳng repository/adapter ra; mapper không chứa nghiệp vụ.

## OutboxRelay khác scheduler inbound

- **OutboxRelay** là scheduler **kỹ thuật của adapter ra**: đọc bảng outbox, publish lên broker, đánh dấu đã gửi; **không gọi use case** nghiệp vụ.
- **Scheduler inbound** (vd `OverdueInvoiceScheduler`) là driving adapter gọi use case theo lịch (qua Input Boundary/command handler), không đọc/ghi outbox trực tiếp.
- Không gộp hai vai trò vào một lớp; đặt tên và thư mục khác nhau để test/review phân biệt rõ.

## Checklist nhanh

- [ ] Aggregate và dòng outbox ghi cùng transaction; relay idempotent với lease/khoá, at-least-once, dọn bảng có retention.
- [ ] Consumer có inbox `event_id` unique + side effect cùng transaction; ack sau commit; retry/backoff/DLQ rõ ràng.
- [ ] Message map sang command bằng mapper ở biên; không rò schema event vào lõi.
- [ ] `OutboxRelay` chỉ publish outbox; scheduler inbound chỉ gọi use case.
