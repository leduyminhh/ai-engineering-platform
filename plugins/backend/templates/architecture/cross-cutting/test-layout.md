# Bố trí test

Mỗi bảng chốt test nằm ở module và thư mục nào, đặt tên ra sao, chạy bằng lệnh gì. Chọn loại test cho một hành vi thì theo skill `backend-testing`; file này chỉ chốt chỗ đặt.

Test chạy được không cần Docker đặt `*Test` (Java) hay marker `unit` (Python). Test cần container (Testcontainers, DB hay broker thật) đặt `*IT` hay marker `integration`. `[Unverified]` Thiết kế kỳ vọng `mvn test` và `pytest -m unit` xanh trên máy không có Docker; chưa chạy trên máy như vậy.

## Java

`[Unverified]` failsafe chưa chạy trong spike Maven của aip; spike là một module và không có failsafe. Đoạn pom dưới đây chỉ chạy thử trên một reactor hai module tạm ngoài repo (Spring Boot 3.3.4, không kèm Testcontainers); người đọc không tái lập được từ spike. Đặt trong `<build>` của pom cha; Spring Boot parent đã quản version, project không kế thừa nó thì thêm `<version>`.

<!-- block:J-POM -->
```xml
<plugins>
  <plugin>
    <artifactId>maven-surefire-plugin</artifactId>
    <configuration><includes><include>**/*Test.java</include></includes></configuration>
  </plugin>
  <plugin>
    <artifactId>maven-failsafe-plugin</artifactId>
    <configuration><includes><include>**/*IT.java</include></includes></configuration>
    <executions><execution>
      <goals><goal>integration-test</goal><goal>verify</goal></goals>
    </execution></executions>
  </plugin>
</plugins>
```

`mvn test` chạy surefire (`*Test`); `mvn verify` chạy surefire rồi failsafe (`*IT`). `-pl <module> -am` build cả module phụ thuộc và chạy luôn test của chúng; hàng "Unit lõi" cũng cần `-am` vì `domain`/`entity` phụ thuộc `billing-shared`, thiếu thì reactor báo lỗi. Rule ArchUnit chạy ở surefire; lệnh ở hàng "Kiến trúc" đã chạy trên spike (`CrossCuttingArchitectureTest`, 8 test xanh). `<includes>` thay danh sách mặc định của surefire nên chỉ `*Test.java` được chạy. Đổi `package` và `packages` của rule thành base package của project (`structure/rules/java-spring/README.md`).

### `onion-ddd`
<!-- block:J-ONION -->
| Loại test | Module / thư mục | Hậu tố | Lệnh chạy |
|---|---|---|---|
| Unit lõi | `billing-domain/src/test/java/com/acme/billing/domain/` | `*Test` | `mvn test -pl billing-domain -am` |
| Use case mock port | `billing-application/src/test/java/com/acme/billing/application/` | `*Test` | `mvn test -pl billing-application -am` |
| Adapter persistence | `billing-infrastructure/src/test/java/com/acme/billing/infrastructure/` | `*IT` | `mvn verify -pl billing-infrastructure -am` |
| Adapter client ra | `billing-infrastructure/src/test/java/com/acme/billing/infrastructure/` | `*Test` | `mvn test -pl billing-infrastructure -am` |
| Web slice | `billing-infrastructure/src/test/java/com/acme/billing/infrastructure/` | `*Test` | `mvn test -pl billing-infrastructure -am` |
| Kiến trúc | `billing-bootstrap/src/test/java/com/acme/billing/architecture/` (`OnionArchitectureTest`, `CrossCuttingArchitectureTest`) | `*Test` | `mvn test -Dtest='*ArchitectureTest' "-Dsurefire.failIfNoSpecifiedTests=false"` |
| Context toàn app | `billing-bootstrap/src/test/java/com/acme/billing/bootstrap/` | `*IT` | `mvn verify -pl billing-bootstrap -am` |

### `hexagonal-ddd`
<!-- block:J-HEXAGONAL -->
| Loại test | Module / thư mục | Hậu tố | Lệnh chạy |
|---|---|---|---|
| Unit lõi | `billing-domain/src/test/java/com/acme/billing/domain/` | `*Test` | `mvn test -pl billing-domain -am` |
| Use case mock port | `billing-application/src/test/java/com/acme/billing/application/` | `*Test` | `mvn test -pl billing-application -am` |
| Adapter persistence | `billing-infrastructure/src/test/java/com/acme/billing/infrastructure/` | `*IT` | `mvn verify -pl billing-infrastructure -am` |
| Adapter client ra | `billing-infrastructure/src/test/java/com/acme/billing/infrastructure/` | `*Test` | `mvn test -pl billing-infrastructure -am` |
| Web slice | `billing-web-api/src/test/java/com/acme/billing/webapi/` | `*Test` | `mvn test -pl billing-web-api -am` |
| Kiến trúc | `billing-bootstrap/src/test/java/com/acme/billing/architecture/` (`HexagonalArchitectureTest`, `CrossCuttingArchitectureTest`) | `*Test` | `mvn test -Dtest='*ArchitectureTest' "-Dsurefire.failIfNoSpecifiedTests=false"` |
| Context toàn app | `billing-bootstrap/src/test/java/com/acme/billing/bootstrap/` | `*IT` | `mvn verify -pl billing-bootstrap -am` |

### `hexagonal-cqrs`
<!-- block:J-CQRS -->
| Loại test | Module / thư mục | Hậu tố | Lệnh chạy |
|---|---|---|---|
| Unit lõi | `billing-domain/src/test/java/com/acme/billing/domain/` | `*Test` | `mvn test -pl billing-domain -am` |
| Use case mock port | `billing-application/src/test/java/com/acme/billing/application/` | `*Test` | `mvn test -pl billing-application -am` |
| Adapter persistence | `billing-infrastructure/src/test/java/com/acme/billing/infrastructure/` | `*IT` | `mvn verify -pl billing-infrastructure -am` |
| Adapter client ra | `billing-infrastructure/src/test/java/com/acme/billing/infrastructure/` | `*Test` | `mvn test -pl billing-infrastructure -am` |
| Web slice | `billing-web-api/src/test/java/com/acme/billing/webapi/` | `*Test` | `mvn test -pl billing-web-api -am` |
| Kiến trúc | `billing-bootstrap/src/test/java/com/acme/billing/architecture/` (`CqrsArchitectureTest`, `CrossCuttingArchitectureTest`) | `*Test` | `mvn test -Dtest='*ArchitectureTest' "-Dsurefire.failIfNoSpecifiedTests=false"` |
| Context toàn app | `billing-bootstrap/src/test/java/com/acme/billing/bootstrap/` | `*IT` | `mvn verify -pl billing-bootstrap -am` |

### `clean`
Tên module Clean theo `java-clean.template.md` (bốn vòng), web và persistence cùng nằm trong `billing-adapter`.
<!-- block:J-CLEAN -->
| Loại test | Module / thư mục | Hậu tố | Lệnh chạy |
|---|---|---|---|
| Unit lõi | `billing-entity/src/test/java/com/acme/billing/entity/` | `*Test` | `mvn test -pl billing-entity -am` |
| Use case mock port | `billing-usecase/src/test/java/com/acme/billing/usecase/` | `*Test` | `mvn test -pl billing-usecase -am` |
| Adapter persistence | `billing-adapter/src/test/java/com/acme/billing/adapter/` | `*IT` | `mvn verify -pl billing-adapter -am` |
| Adapter client ra | `billing-adapter/src/test/java/com/acme/billing/adapter/` | `*Test` | `mvn test -pl billing-adapter -am` |
| Web slice | `billing-adapter/src/test/java/com/acme/billing/adapter/` | `*Test` | `mvn test -pl billing-adapter -am` |
| Kiến trúc | `billing-bootstrap/src/test/java/com/acme/billing/architecture/` (`CrossCuttingArchitectureTest` và `CleanArchitectureTest`) | `*Test` | `mvn test -Dtest='*ArchitectureTest' "-Dsurefire.failIfNoSpecifiedTests=false"` |
| Context toàn app | `billing-bootstrap/src/test/java/com/acme/billing/bootstrap/` | `*IT` | `mvn verify -pl billing-bootstrap -am` |

- Web slice: Onion đặt ở `billing-infrastructure` vì controller nằm ở đó; Hexagonal và CQRS có module riêng `billing-web-api` (package `webapi`); Clean đặt ở `billing-adapter`.
- Adapter client ra: dựng server HTTP giả ngay trong JVM thì đặt `*Test` (spike chạy `BillingFeignClientTest` bằng `com.sun.net.httpserver.HttpServer`); cần container thì đổi sang `*IT`.
- `[Inference]` Module web không có `@SpringBootApplication` (nằm ở `bootstrap`), nên `@WebMvcTest` cần một lớp `@SpringBootConfiguration` riêng trong thư mục test của module.
- Biến thể nhiều deployable: test kiến trúc và `*IT` toàn app nằm ở từng app, mỗi app chép đủ file rule; biến thể adapter theo công nghệ: `*IT` persistence nằm ở module persistence (`billing-adapter-persistence-jpa`). `[Unverified]` Chưa chạy trên project nhiều module.
- Test consumer/scheduler/outbox/migration/contract schema (P5–P8): consumer và scheduler đặt `*Test` (mock use case, không cần broker) trong module inbound (`billing-inbound` với Hexagonal/CQRS, `billing-infrastructure` với Onion, `billing-adapter` với Clean) và `*IT` với broker thật ở module đó; `OutboxRelay` (scheduler kỹ thuật của adapter ra) đặt `*Test` cạnh `outbox/` ở module infrastructure/adapter và `*IT` với DB + broker; migration Flyway kiểm bằng `*IT` ở module persistence (Testcontainers, chạy `db/migration/V1__init.sql`); contract test schema event (`resources/schema/invoice-issued.schema.json`) là `*Test` thuần trong `billing-event-contract` (hoặc module sở hữu schema), không cần Spring.

## Python

Khối `P-PYTEST` và các lệnh `pytest -m unit`, `-m integration` đã chạy trên khung Python dựng đúng cây của template (exit 0, `--strict-markers` bật); chưa chạy trên project thật `[Unverified]`. `tests/` phản chiếu `src/billing/`; đầu mỗi module test gán `pytestmark = pytest.mark.unit` (hay `integration`). `payment` là ví dụ adapter client ra, đổi theo adapter thật. Skill `backend-testing` chạy unit bằng `pytest -m "not integration"`; marker `unit` ở đây chọn cùng tập khi mọi test không phải integration đều gắn `unit`. Python dùng `test_*.py` và marker thay cho hậu tố `*Test`/`*IT`.

<!-- block:P-PYTEST -->
```toml
[tool.pytest.ini_options]
addopts = "--strict-markers"
testpaths = ["tests"]
markers = [
  "unit: không cần Docker hay mạng",
  "integration: cần DB hay broker thật",
]
```

### `onion-ddd`
<!-- block:P-ONION -->
| Loại test | Module / thư mục | Hậu tố | Lệnh chạy |
|---|---|---|---|
| Unit lõi | `tests/unit/billing/domain/` | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/domain` |
| Use case mock port | `tests/unit/billing/application/` | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/application` |
| Adapter persistence | `tests/integration/billing/infrastructure/outbound/persistence/` | `test_*.py`, marker `integration` | `pytest -m integration tests/integration/billing/infrastructure/outbound/persistence` |
| Adapter client ra | `tests/unit/billing/infrastructure/outbound/payment/` | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/infrastructure/outbound/payment` |
| Web slice | `tests/unit/billing/infrastructure/inbound/web/` | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/infrastructure/inbound/web` |
| Kiến trúc | `onion.importlinter`, chép vào `.importlinter` hoặc `pyproject.toml` | không áp dụng | `lint-imports` |
| Context toàn app | `tests/integration/billing/bootstrap/` (`TestClient(app)` với wiring thật) | `test_*.py`, marker `integration` | `pytest -m integration tests/integration/billing/bootstrap` |

### `hexagonal-ddd`
<!-- block:P-HEXAGONAL -->
| Loại test | Module / thư mục | Hậu tố | Lệnh chạy |
|---|---|---|---|
| Unit lõi | `tests/unit/billing/domain/` | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/domain` |
| Use case mock port | `tests/unit/billing/application/` | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/application` |
| Adapter persistence | `tests/integration/billing/infrastructure/outbound/persistence/` | `test_*.py`, marker `integration` | `pytest -m integration tests/integration/billing/infrastructure/outbound/persistence` |
| Adapter client ra | `tests/unit/billing/infrastructure/outbound/payment/` | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/infrastructure/outbound/payment` |
| Web slice | `tests/unit/billing/infrastructure/inbound/web/` | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/infrastructure/inbound/web` |
| Kiến trúc | `hexagonal.importlinter`, chép vào `.importlinter` hoặc `pyproject.toml` | không áp dụng | `lint-imports` |
| Context toàn app | `tests/integration/billing/bootstrap/` (`TestClient(app)` với wiring thật) | `test_*.py`, marker `integration` | `pytest -m integration tests/integration/billing/bootstrap` |

### `hexagonal-cqrs`
<!-- block:P-CQRS -->
| Loại test | Module / thư mục | Hậu tố | Lệnh chạy |
|---|---|---|---|
| Unit lõi | `tests/unit/billing/domain/` | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/domain` |
| Use case mock port | `tests/unit/billing/application/` | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/application` |
| Adapter persistence | `tests/integration/billing/infrastructure/outbound/persistence/` (cả `write/` và `read/`) | `test_*.py`, marker `integration` | `pytest -m integration tests/integration/billing/infrastructure/outbound/persistence` |
| Adapter client ra | `tests/unit/billing/infrastructure/outbound/payment/` | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/infrastructure/outbound/payment` |
| Web slice | `tests/unit/billing/infrastructure/inbound/web/` | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/infrastructure/inbound/web` |
| Kiến trúc | `cqrs.importlinter`, chép vào `.importlinter` hoặc `pyproject.toml` | không áp dụng | `lint-imports` |
| Context toàn app | `tests/integration/billing/bootstrap/` (`TestClient(app)` với wiring thật) | `test_*.py`, marker `integration` | `pytest -m integration tests/integration/billing/bootstrap` |

### `clean`
Cây `src/billing/{entity,usecase,adapter,framework}` theo `python-clean.template.md`, wiring đặt ở `framework`. Adapter client ra và Web slice cùng thư mục `adapter/`, phân biệt bằng tên file.
<!-- block:P-CLEAN -->
| Loại test | Module / thư mục | Hậu tố | Lệnh chạy |
|---|---|---|---|
| Unit lõi | `tests/unit/billing/entity/` | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/entity` |
| Use case mock port | `tests/unit/billing/usecase/` | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/usecase` |
| Adapter persistence | `tests/integration/billing/adapter/` | `test_*.py`, marker `integration` | `pytest -m integration tests/integration/billing/adapter` |
| Adapter client ra | `tests/unit/billing/adapter/` (file `test_http_adapter.py`) | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/adapter` |
| Web slice | `tests/unit/billing/adapter/` (file `test_presenter.py`, `test_error_handler.py`) | `test_*.py`, marker `unit` | `pytest -m unit tests/unit/billing/adapter` |
| Kiến trúc | `clean.importlinter` cho Clean; `onion.importlinter`, `hexagonal.importlinter`, `cqrs.importlinter` cho ba kiểu còn lại | không áp dụng | `lint-imports` |
| Context toàn app | `tests/integration/billing/framework/` (`TestClient(app)` với wiring thật) | `test_*.py`, marker `integration` | `pytest -m integration tests/integration/billing/framework` |

- Test P5–P8 (Python): consumer/scheduler là unit test `test_*.py` marker `unit` (mock use case, không broker) trong `tests/unit/billing/.../inbound/messaging|scheduler/` (Clean: `tests/unit/billing/adapter/test_payment_received_consumer.py`, `test_overdue_invoice_scheduler.py`); integration với broker/DB thật dùng marker `integration` ở `tests/integration/billing/.../inbound/messaging/`; `outbox_relay.py` (scheduler kỹ thuật của adapter ra) test ở `tests/integration/billing/.../outbound/messaging/test_outbox_relay.py` (Clean: `tests/integration/billing/adapter/test_outbox_relay.py`) marker `integration`; migration kiểm bằng `tests/integration/billing/.../persistence/test_migrations.py` (Clean: `tests/integration/billing/adapter/test_migrations.py`) chạy `alembic upgrade head` marker `integration`; contract test schema event ở `tests/unit/billing/contract/test_invoice_issued_schema.py` marker `unit` đọc `docs/contracts/events/invoice-issued.schema.json`; trên Windows đặt `PYTHONUTF8=1` khi chạy `pytest`/`lint-imports` đọc file tiếng Việt.
