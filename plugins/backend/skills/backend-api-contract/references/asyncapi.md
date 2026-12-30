# Hợp đồng bất đồng bộ — AsyncAPI, topics và tương thích

API đồng bộ có OpenAPI thì event bất đồng bộ có **AsyncAPI**: mô tả `channels`, `messages` và schema payload để producer/consumer cùng bám. Thực hành outbox/idempotency ở [messaging-outbox.md](../../backend-implement/references/practices/messaging-outbox.md) của skill `backend-implement`; quy tắc versioning đồng bộ xem [versioning.md](versioning.md).

## Mục lục

- AsyncAPI là gì
- Vị trí file trong project
- Versioning và tương thích
- Kiểm drift schema với code
- Envelope message
- Ví dụ AsyncAPI rút gọn
- Checklist nhanh

## AsyncAPI là gì

AsyncAPI mô tả hợp đồng giao tiếp sự kiện: các **channels** (topic/queue), **messages** (tên, envelope, payload schema), producer/consumer và thao tác publish/subscribe. Đây là hợp đồng ở biên, tương đương OpenAPI cho HTTP: consumer không được đoán shape payload từ code producer.

## Vị trí file trong project

- `docs/contracts/asyncapi.yaml` — hợp đồng AsyncAPI chính (channels, messages, tham chiếu schema).
- `docs/contracts/topics.md` — bảng topic: tên, key, producer, consumer, retention, quy tắc tương thích; nguồn tra cứu nhanh khi review/on-call.
- `docs/contracts/events/<topic>.schema.json` (hoặc `docs/contracts/events/*.schema.json`) — JSON Schema payload cho từng event, được AsyncAPI tham chiếu và dùng để validate trong test.
- Với Python đặt ở gốc project `docs/contracts/` ngoài package `src/` (không import vào lõi); với Java, event-contract module (nếu có) và docs cùng tham chiếu các schema này, không chép đôi không kiểm soát.

## Versioning và tương thích

- **Tương thích (MINOR):** thêm field `optional` vào payload, thêm event/topic mới, nới lỏng ràng buộc; consumer cũ vẫn đọc được.
- **Breaking (MAJOR):** đổi/bỏ field, đổi kiểu/ý nghĩa field, đổi `required`, thêm field bắt buộc; cần **phiên bản mới** (topic/message vùng version mới, ví dụ `invoice.issued.v1` → `invoice.issued.v2` hoặc bump `version` theo chiến lược đã ghi trong `topics.md`) và chạy song song tới khi consumer chuyển xong.
- Khi phân vân giữa tương thích và breaking, coi là breaking (an toàn hơn) và ghi `[giả định]` để người duyệt xác nhận; contract không sửa breaking tại chỗ.
- Producer giữ tương thích ngược trong cùng phiên bản; mọi thay đổi contract ghi vào `topics.md` cùng lý do/di trú.

## Kiểm drift schema với code

- Schema `docs/contracts/events/<topic>.schema.json` là nguồn shape; **producer** phải validate payload trước khi publish/ghi outbox và **consumer** validate khi nhận (hoặc trong test contract), lệch schema là fail rõ ràng.
- CI/test so schema ↔ code: validate `asyncapi.yaml` và từng schema JSON, rồi chạy test producer/consumer với fixture message đại diện; thêm bước so sánh tương thích schema (schema registry/checker) nếu hệ có.
- Báo cáo drift dạng cấu trúc (field thừa/thiếu/đổi kiểu) thay vì "khớp hoàn toàn"; ghi phần chưa soát và `[Unverified]` cho hành vi runtime của broker.

## Envelope message

Mọi event dùng chung envelope tối thiểu:

```json
{
  "eventId": "0f5c2b6e-7f3a-4f1b-9d2e-9c1a2b3c4d5e",
  "occurredAt": "2026-12-30T08:00:00Z",
  "aggregateId": "inv-123",
  "version": 1,
  "eventType": "invoice.issued.v1",
  "payload": {"invoiceId": "inv-123", "amount": 100000}
}
```

- `eventId` duy nhất toàn cục → khoá idempotency/inbox phía consumer; `occurredAt` thời điểm nghiệp vụ; `aggregateId` để chọn partition key/thứ tự theo aggregate; `version` cho tiến hoá schema; payload theo schema của event.

## Ví dụ AsyncAPI rút gọn

```yaml
asyncapi: '3.0.0'
info:
  title: Billing events
  version: '1.0.0'
channels:
  invoiceIssued:
    address: invoice.issued.v1
    messages:
      InvoiceIssued:
        payload:
          $ref: './events/invoice-issued.schema.json'
```

`[Unverified]` Cú pháp AsyncAPI 2.x khác 3.x (`publish`/`subscribe` dưới channel) và tool validate (`asyncapi validate`) tuỳ phiên bản; đối chiếu tài liệu phiên bản project chọn trước khi chốt file, chưa chạy trong repo này.

## Checklist nhanh

- [ ] `docs/contracts/asyncapi.yaml`, `topics.md`, `docs/contracts/events/*.schema.json` tồn tại và khớp nhau.
- [ ] Envelope có `eventId`, `occurredAt`, `aggregateId`, `version`; payload validate theo JSON Schema ở producer và consumer.
- [ ] Thay đổi breaking có phiên bản mới + kế hoạch song song; thay đổi tương thích chỉ thêm field optional.
- [ ] Có bước kiểm drift schema ↔ producer/consumer trong CI/test và ghi rõ phần chưa soát.
