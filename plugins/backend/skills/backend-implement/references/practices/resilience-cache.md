# Chịu lỗi (resilience) và cache

Reference thực hành cho lời gọi ra ngoài và cache. Dùng cùng [data-access.md](data-access.md), [checklist.md](../checklist.md) khi thiết kế adapter HTTP/broker/cache.

## Mục lục

- Timeout
- Retry và backoff
- Circuit breaker và bulkhead
- Fallback có đánh dấu
- Cache-aside, TTL và invalidation
- Không cache quyết định nhạy cảm
- Ghi chú Java và Python
- Checklist nhanh

## Timeout

- **Mọi lời gọi ra ngoài** (HTTP client, DB, broker, cache) phải có timeout; không dựa vào mặc định vô hạn của thư viện.
- Đặt riêng `connectTimeout`/`connect` cho bước kết nối và `readTimeout`/`read` cho bước chờ phản hồi; timeout tổng phải nhỏ hơn hạn chót xử lý request của bạn.
- `[Unverified]` Giá trị cụ thể tuỳ SLA dịch vụ (ví dụ connect 1s, read 2s, tổng ≤ 5s); đo lại với tải thật trước khi chốt.

## Retry và backoff

- Chỉ retry **lỗi tạm thời** (timeout, mất kết nối, 5xx/429 có tôn trọng `Retry-After`); không retry 4xx logic.
- **Không retry thao tác không idempotent** (POST tạo đơn không có idempotency key) vì có thể tạo bản ghi trùng; nếu buộc retry thì phải có idempotency key được lưu và kiểm.
- Retry có **trần** số lần (ví dụ 3), **backoff** tăng dần + **jitter** tránh đồng loạt, và tổng thời gian chờ không vượt timeout tổng của request. Hết trần thì trả lỗi rõ.

## Circuit breaker và bulkhead

- **Circuit breaker** mở khi dịch vụ đích lỗi liên tiếp để fail fast thay vì chờ timeout; half-open thử vài request rồi đóng nếu hồi. Đặt ngưỡng theo lỗi tạm thời, không tính lỗi 4xx nghiệp vụ.
- **Bulkhead** giới hạn số lời gọi đồng thời/hàng đợi cho từng phụ thuộc để một dịch vụ chậm không chiếm hết thread/resource của cả app.

## Fallback có đánh dấu

- Fallback chỉ dùng cho chức năng chấp nhận dữ liệu cũ/giản lược; kết quả fallback phải **đánh dấu** `degraded` (trường response/header/metric) và ghi log/metric để vận hành biết.
- **Không che lỗi**: không trả fallback như thành công bình thường, không nuốt exception im lặng; nghiệp vụ tiền/quyết định quan trọng thì fail loud thay vì đoán.

## Cache-aside, TTL và invalidation

- Cache-aside: đọc cache trước, miss thì đọc nguồn và ghi cache với TTL; ghi dữ liệu thì **invalidation** (xoá/ghi đè key liên quan) ngay sau commit, không để dữ liệu cũ vô hạn.
- TTL có **jitter** nhẹ để tránh hết hạn đồng loạt; key cache mang **tenant** (ví dụ `tenant:{tenantId}:invoice:{id}`) để không rò dữ liệu giữa tenant và invalidation đúng phạm vi.
- Chống **stampede**: khi key hết hạn, dùng lock/single-flight hoặc stale-while-revalidate cho phép trả bản cũ ngắn hạn kèm đánh dấu; không để N request cùng đập vào DB/dịch vụ đích.
- Không cache lỗi/quyền truy cập lâu; negative cache (không tìm thấy) chỉ TTL rất ngắn.

## Không cache quyết định nhạy cảm

- **Không cache** quyết định authz (quyền của user trên tài nguyên) lâu: kiểm lại từ nguồn tin cậy mỗi request hoặc TTL rất ngắn kèm invalidation khi đổi quyền.
- Không cache số tiền/số dư/quyết định giá thanh toán trong thời gian dài; nếu cần cache để đọc, TTL ngắn + invalidation theo giao dịch và ghi rõ nguồn sự thật vẫn là DB.

## Ghi chú Java và Python

- **Java:** dùng Resilience4j (`@Retry`, `@CircuitBreaker`, `@Bulkhead`, `TimeLimiter`) và cấu hình timeout trên HTTP client (connect/read); đăng ký metric cho breaker/retry.
- **Python:** `httpx.Timeout(connect=..., read=...)` cho mọi client; `tenacity` cho retry có backoff/jitter/trần; `redis` cho cache với TTL và khoá theo tenant.
- `[Unverified]` Tên annotation/hàm dưới đây theo phiên bản thư viện phổ biến, chưa chạy trên project thật; đối chiếu phiên bản trong `pom.xml`/`pyproject.toml` trước khi dùng.

```java
@Retry(name = "payment", maxAttempts = 3)
@CircuitBreaker(name = "payment", fallbackMethod = "degraded")
PaymentResult charge(PaymentRequest req) { return client.charge(req); }
```

```python
timeout = httpx.Timeout(connect=1.0, read=2.0, write=2.0, pool=1.0)
@retry(stop=stop_after_attempt(3), wait=wait_random_exponential(multiplier=0.2, max=2))
def charge(req: PaymentRequest) -> PaymentResult:
    return httpx.post(url, json=req.model_dump(), timeout=timeout).raise_for_status().json()
```

## Checklist nhanh

- [ ] Mọi client ra ngoài có timeout connect/read rõ ràng; không còn mặc định vô hạn.
- [ ] Retry chỉ cho lỗi tạm thời, có idempotency cho thao tác ghi, backoff+jitter+trần.
- [ ] Breaker/bulkhead cho phụ thuộc dễ chậm; fallback đánh dấu `degraded`, không che lỗi.
- [ ] Cache key có tenant, TTL+jitter, invalidation khi ghi, chống stampede; không cache authz/số tiền dài.
