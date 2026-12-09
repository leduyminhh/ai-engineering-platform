# Fixture của rule Clean

Dự án Maven tự chứa (pom riêng, Spring Boot 3.3.4, ArchUnit 1.3.0). Pom biên dịch thẳng `plugins/backend/templates/structure/rules/java-spring/CleanArchitectureTest.java` vào test (build-helper `add-test-source`), không có bản sao. Máy chạy: JDK 21.0.6, Maven 3.9.9, Windows; chạy từ gốc repo.

- Khung tuân thủ: `src/main/java/com/example/billing/` (`entity`, `usecase.{command,port.in,port.out,interactor}`, `adapter.in.{web,presenter}`, `adapter.out.persistence`, `framework.config`). Rule chính chỉ quét `com.example`.
- Fixture vi phạm: `src/main/java/com/fixture/clean/<tên>/`, mỗi gói là một ca độc lập.
- `src/test/java/com/example/architecture/CleanFixtureTest.java`: `ruleBatDuocFixture` (10 ca: rule đòi `AssertionError` nêu đúng lớp), `khungRongXanh` (mọi rule xanh trên tập lớp rỗng), `chayMoiRuleTrenFixture` (chỉ chạy khi có `-Dclean.fixture=<tên>`, chạy mọi rule trên một fixture, không bắt lỗi nên Maven exit khác 0).

## Chưa có rule: fixture biên dịch được

Lúc này `CleanArchitectureTest.java` chưa tồn tại.

```
mvn -q -f <đường dẫn>/fixtures-clean/pom.xml test-compile
```

Exit 0 (khung + 10 fixture đều biên dịch; lần chạy sau đó không `-q` đếm `Compiling 32 source files`).

## Có rule: khung tuân thủ và bắt fixture

```
mvn -q -f <đường dẫn>/fixtures-clean/pom.xml test
```

Exit 0. Đọc ở `target/surefire-reports`: `CleanArchitectureTest` 9 test (9 rule, trên khung tuân thủ), 0 lỗi, 0 skip; `CleanFixtureTest` 12 test (10 ca bắt fixture + `khungRongXanh` + `chayMoiRuleTrenFixture` bị bỏ qua vì không có property), 0 lỗi. Tổng 21, 1 skip.

## Từng fixture: rule đỏ thật

```
mvn -q -f <đường dẫn>/fixtures-clean/pom.xml test -Dtest='CleanFixtureTest#chayMoiRuleTrenFixture' -Dclean.fixture=<tên>
```

| Fixture (`com.fixture.clean.<tên>`) | Vi phạm | Rule đỏ | Lớp nêu trong thông báo | Exit |
|---|---|---|---|---|
| `entitytousecase` | `entity` có field kiểu `usecase` | `dependencyRule` | `entitytousecase.entity.Order.placeOrder` kiểu `…usecase.PlaceOrder` | 1 |
| `usecasetoadapter` | `usecase` có field kiểu `adapter.out` | `dependencyRule` | `usecasetoadapter.usecase.PlaceOrderInteractor.gateway` kiểu `…OrderJpaGateway` | 1 |
| `webtopersistence` | controller có field kiểu gateway implementation | `adapterVaoKhongGoiAdapterRa` | `webtopersistence.adapter.in.web.OrderController.gateway` kiểu `…OrderGatewayImpl` | 1 |
| `newresponse` | controller `new OrderResponse(...)` | `kieuBienChiKhoiTaoTuMapper` (M1) | `newresponse.adapter.in.web.OrderController.get()` gọi constructor `…dto.OrderResponse` | 1 |
| `corespring` | `usecase` gắn `@Service` | `loiKhongPhuThuocFramework` | `corespring.usecase.PlaceOrderService` gắn `org.springframework.stereotype.Service` | 1 |
| `lombokentity` | `entity` lõi có `@Setter` | `lombokSetterKhongOVongLoi` | `lombokentity.entity.OrderAggregate.setId(String)` gắn `@Generated` | 1 |
| `mapperlech` | `OrderMapper` nằm ở `usecase` | `mapperChiONgoai` | `mapperlech.usecase.OrderMapper` | 1 |
| `mapperdepends` | mapper có field kiểu `usecase.port.out` | `mapperChiDichDuLieu` (M3) | `mapperdepends.adapter.in.web.mapper.OrderMapper.gateway` kiểu `…port.out.OrderGateway` | 1 |
| `persistencetoweb` | gateway implementation có field kiểu controller | `adapterRaKhongGoiAdapterVao` | `persistencetoweb.adapter.out.persistence.OrderGatewayImpl.controller` | 1 |
| `usecasecycle` | `usecase.port` và `usecase.interactor` trỏ vào nhau | `usecaseKhongVongTron` | `usecasecycle.usecase.interactor.OrderInteractor.port` kiểu `…usecase.port.OrderPort` | 1 |

Bốn fixture đầu là bốn ca của AC9.2 (`entity` → `usecase`, `usecase` → `adapter`, controller → gateway implementation, controller `new XResponse`); sáu fixture sau chứng minh các rule còn lại.

## Một lỗi gặp khi viết rule

Lần chạy đầu, `dependencyRule` không có `withOptionalLayers(true)` và không có `allowEmptyShould(true)` (review sau đó chạy lại từng cờ riêng: mỗi cờ đủ một mình, `[Inference]` ArchUnit 1.3.0): cả 10 fixture đều đỏ ở rule này (kể cả fixture không liên quan tới tầng, ví dụ `newresponse`). `[Inference]` nguyên nhân là layer rỗng (fixture không có đủ bốn tầng); chưa đọc mã ArchUnit, chỉ có hai lần chạy (không có cờ: 10 fixture đều đỏ ở `dependencyRule`; có cờ: fixture chỉ đỏ ở rule thuộc về nó, và `khungRongXanh` xanh). Với cờ này, một dự án mới chưa có tầng nào cũng xanh.
