# OpenTelemetry cho Spring Boot và Python: chuẩn tracing + logging

Mục tiêu: hai service (Java/Spring Boot, Python) phát tracing, log và metrics cùng một quy ước, qua OTLP
tới một Collector, để một `trace_id` đi từ log sang trace ở cả hai phía. Cấu hình dưới đây là **mẫu đề
xuất**; người áp dụng vào hạ tầng thật. [Unverified] Tên khoá, biến môi trường và mặc định lấy từ kiến thức
đã học, chưa chạy thử trong repo này: đối chiếu tài liệu OpenTelemetry/Spring Boot của đúng phiên bản đang dùng.

## Mục lục

- Chuẩn chung
- Collector
- Spring Boot
- Python
- Kiểm tra sau khi áp dụng
- Lỗi hay gặp

## Chuẩn chung

- **Một giao thức:** app gửi **OTLP** tới Collector (gRPC `4317` hoặc HTTP `4318`); app không gọi thẳng
  backend (Jaeger/Tempo/Loki/Prometheus), để đổi backend không phải đổi code.
- **Resource attribute bắt buộc:** `service.name` (một giá trị ổn định mỗi deployable, chữ thường, gạch
  ngang), `service.version`, `deployment.environment.name` [Unverified: bản semconv cũ dùng
  `deployment.environment`]. Đặt bằng env, không hard-code trong code.
- **Propagation:** W3C Trace Context (`traceparent`) + `baggage`; mọi service trong chuỗi dùng cùng
  `OTEL_PROPAGATORS=tracecontext,baggage`, nếu không trace đứt giữa Java và Python.
- **Sampling:** `parentbased_traceidratio`, tỉ lệ nêu rõ theo môi trường (vd dev `1.0`, prod `0.1`); service
  con luôn theo quyết định của service cha. Muốn giữ 100% trace lỗi thì dùng tail sampling ở Collector.
- **Tên span có cardinality thấp:** `GET /orders/{id}`, không phải `GET /orders/12345`. Id định danh cao
  đặt trong span attribute hoặc log, không đặt trong tên span và nhãn metric.
- **Log có cấu trúc (JSON):** trường tối thiểu `timestamp`, `level`, `service`, `message`, `trace_id`,
  `span_id`. Một tên trường duy nhất trên cả hai ngôn ngữ (`trace_id`, `span_id`), nếu không truy vấn log
  phải viết hai lần.
- **Không lộ secret/PII:** không log token, mật khẩu, connection string, email, SĐT. Không bật capture
  header/body request trừ khi có danh sách header cho phép; xoá thuộc tính nhạy cảm ở Collector (bên dưới).

## Collector

Mẫu tối thiểu: nhận OTLP, giới hạn bộ nhớ, gom batch, xoá thuộc tính nhạy cảm, xuất tới backend.

```yaml
receivers:
  otlp:
    protocols:
      grpc: { endpoint: 0.0.0.0:4317 }
      http: { endpoint: 0.0.0.0:4318 }

processors:
  memory_limiter: { check_interval: 1s, limit_percentage: 80, spike_limit_percentage: 20 }
  attributes/redact:
    actions:
      - { key: http.request.header.authorization, action: delete }
      - { key: http.request.header.cookie, action: delete }
      - { key: user.email, action: delete }
  batch: {}

exporters:
  otlphttp/backend:
    endpoint: ${env:BACKEND_OTLP_ENDPOINT}   # tên biến; giá trị do người cấp, không ghi vào repo

service:
  pipelines:
    traces:  { receivers: [otlp], processors: [memory_limiter, attributes/redact, batch], exporters: [otlphttp/backend] }
    metrics: { receivers: [otlp], processors: [memory_limiter, batch], exporters: [otlphttp/backend] }
    logs:    { receivers: [otlp], processors: [memory_limiter, attributes/redact, batch], exporters: [otlphttp/backend] }
```

`memory_limiter` đứng đầu danh sách processor. Muốn giữ trace lỗi/chậm: thêm processor `tail_sampling` ở
Collector gateway (cần mọi span của một trace về cùng một instance).

## Spring Boot

Hai cách; chọn **một**, không chạy chồng cả hai (sinh span trùng).

| Cách | Khi nào | Đánh đổi |
|---|---|---|
| **Java agent** (khuyến nghị mặc định) | Muốn phủ HTTP, JDBC, Kafka, HTTP client mà không sửa code | Thêm một `-javaagent`; phiên bản agent cần tương thích JVM/Boot |
| **Micrometer Tracing + bridge OTel** | Muốn kiểm soát trong code, hoặc build native image | Phủ ít hơn agent, tự thêm dependency từng thư viện |

### Cách 1: Java agent

```dockerfile
ENV JAVA_TOOL_OPTIONS="-javaagent:/opt/otel/opentelemetry-javaagent.jar"
```

```properties
OTEL_SERVICE_NAME=orders-service
OTEL_RESOURCE_ATTRIBUTES=service.version=1.4.2,deployment.environment.name=prod
OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4318
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
OTEL_PROPAGATORS=tracecontext,baggage
OTEL_TRACES_SAMPLER=parentbased_traceidratio
OTEL_TRACES_SAMPLER_ARG=0.1
OTEL_METRICS_EXPORTER=otlp
OTEL_LOGS_EXPORTER=otlp
```

Agent đưa `trace_id`, `span_id`, `trace_flags` vào MDC của Logback/Log4j2 [Unverified: kiểm tên khoá MDC
theo phiên bản agent]. Log ra stdout dạng JSON, dùng đúng các khoá đó:

```xml
<!-- logback-spring.xml; cần dependency net.logstash.logback:logstash-logback-encoder -->
<configuration>
  <appender name="JSON" class="ch.qos.logback.core.ConsoleAppender">
    <encoder class="net.logstash.logback.encoder.LogstashEncoder">
      <customFields>{"service":"${OTEL_SERVICE_NAME:-unknown}"}</customFields>
    </encoder>
  </appender>
  <root level="INFO"><appender-ref ref="JSON"/></root>
</configuration>
```

Gửi log qua OTLP (thay vì Collector đọc stdout) cần agent hoặc `opentelemetry-logback-appender`; chọn một
đường, tránh log đi hai lần.

### Cách 2: Micrometer Tracing + OTel bridge (Boot 3.x)

```xml
<dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-actuator</artifactId></dependency>
<dependency><groupId>io.micrometer</groupId><artifactId>micrometer-tracing-bridge-otel</artifactId></dependency>
<dependency><groupId>io.opentelemetry</groupId><artifactId>opentelemetry-exporter-otlp</artifactId></dependency>
```

```yaml
spring:
  application:
    name: orders-service
management:
  tracing:
    sampling:
      probability: 0.1
  otlp:
    tracing:
      endpoint: ${OTEL_EXPORTER_OTLP_TRACES_ENDPOINT}   # vd http://otel-collector:4318/v1/traces
logging:
  structured:
    format:
      console: ecs        # [Unverified] cần Boot 3.4+; bản cũ dùng logstash-logback-encoder như trên
```

Micrometer đặt `traceId`/`spanId` (camelCase) vào MDC. Nếu muốn khớp `trace_id` với service Python, ánh xạ ở
encoder hoặc ở pipeline log; đừng để hai quy ước cùng tồn tại trong một backend.

Quan sát code thủ công: `Observation`/`@Observed` (Micrometer) hoặc `Tracer` của OTel, chỉ cho nghiệp vụ mà
auto-instrumentation không thấy (vd một bước tính phí). Đừng bọc từng method.

## Python

Auto-instrumentation phủ Flask/Django/FastAPI, `requests`/`httpx`, SQLAlchemy, psycopg, Celery, ...

```bash
pip install opentelemetry-distro opentelemetry-exporter-otlp
opentelemetry-bootstrap -a install     # cài instrumentation khớp thư viện đang có trong môi trường
```

```bash
export OTEL_SERVICE_NAME=billing-service
export OTEL_RESOURCE_ATTRIBUTES=service.version=0.9.0,deployment.environment.name=prod
export OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4318
export OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
export OTEL_PROPAGATORS=tracecontext,baggage
export OTEL_TRACES_SAMPLER=parentbased_traceidratio
export OTEL_TRACES_SAMPLER_ARG=0.1
export OTEL_PYTHON_LOG_CORRELATION=true    # chèn trace id/span id vào LogRecord
opentelemetry-instrument uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Log JSON có `trace_id` (structlog; đúng tên trường với phía Java):

```python
import structlog
from opentelemetry import trace

def add_trace_ids(_, __, event):
    ctx = trace.get_current_span().get_span_context()
    if ctx.is_valid:
        event["trace_id"] = format(ctx.trace_id, "032x")  # cùng định dạng hex với traceparent
        event["span_id"] = format(ctx.span_id, "016x")
    return event

structlog.configure(processors=[
    structlog.processors.TimeStamper(fmt="iso", key="timestamp"),
    structlog.processors.add_log_level,
    add_trace_ids,
    structlog.processors.EventRenamer("message"),
    structlog.processors.JSONRenderer(),
])
```

Span thủ công cho nghiệp vụ mà auto-instrumentation không thấy:

```python
tracer = trace.get_tracer("billing")

def charge(order_id: str, amount: int):
    with tracer.start_as_current_span("billing.charge") as span:
        span.set_attribute("order.id", order_id)       # id ở span attribute, không ở tên span
        try:
            ...
        except Exception as exc:
            span.record_exception(exc)
            span.set_status(trace.Status(trace.StatusCode.ERROR))
            raise
```

Với worker prefork (gunicorn `--preload`, Celery) [Unverified: kiểm hành vi theo phiên bản] khởi tạo SDK
trong từng process con (hook `post_fork`), không ở process cha, nếu không exporter có thể không chạy sau fork.

## Kiểm tra sau khi áp dụng

- [ ] Gọi một request đi qua Java → Python: Collector/backend hiện **một trace** có span của cả hai
      `service.name`.
- [ ] Một dòng log lỗi ở mỗi service có `trace_id` trùng trace trên; tìm theo `trace_id` ra log cả hai bên.
- [ ] Không có span trùng (agent và Micrometer cùng bật) và không có log đi hai đường.
- [ ] Tìm trong log/trace mẫu: không có token, mật khẩu, email nguyên văn (mask khi trích).
- [ ] Tắt Collector: app vẫn phục vụ bình thường (exporter không chặn request); ghi lại độ trễ khi bật lại.
- [ ] Bản ghi `service.name`, `service.version`, môi trường đúng trên cả ba tín hiệu.

## Lỗi hay gặp

| Triệu chứng | Nguyên nhân thường gặp |
|---|---|
| Trace đứt giữa Java và Python | Khác `OTEL_PROPAGATORS`, hoặc gateway/proxy bỏ header `traceparent` |
| Log không có `trace_id` | Log ghi ngoài span đang chạy, hoặc encoder không lấy MDC/LogRecord |
| Span trùng lặp | Agent và Micrometer bridge cùng bật |
| Hai tên trường (`traceId` vs `trace_id`) | Chưa ánh xạ về một quy ước chung |
| Chi phí tăng vọt | Sampling `1.0` ở prod, hoặc nhãn metric chứa id định danh cao |
| Không có dữ liệu sau fork | SDK khởi tạo ở process cha của worker prefork |

Residual risk: sampling bỏ sót request hiếm; overhead của agent chưa đo trên tải thật của service này;
phiên bản thư viện/semconv thay đổi theo thời gian, cần đối chiếu lại khi nâng cấp.
