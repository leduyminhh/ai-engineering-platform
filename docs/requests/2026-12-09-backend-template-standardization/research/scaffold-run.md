# Chạy thử khung Java dựng từ template

Ngày chạy: 2026-12-10. Task 31 của plan; đo AC6.2 (thư mục test, surefire, failsafe) và AC9.2 (`mvn test` trên khung Clean rỗng) bằng cách dựng khung Java theo `plugins/backend/skills/backend-init/references/new-project-structure.md`, như một agent `backend-init`, trong thư mục tạm ngoài repo. Python: `not_run` (mục D). Kết quả chính: AC6.2 đạt trên cả hai khung; AC9.2 đạt (17 test, exit 0); tìm thấy một lệnh trong `test-layout.md` chạy không được và một con số ở bước 10 chỉ đúng khi khung không có `package-info.java` (mục "Phát hiện").

## Môi trường

| Mục | Giá trị |
|---|---|
| `java -version` | `java version "21.0.6" 2025-01-21 LTS`, Java HotSpot 64-Bit Server VM 21.0.6+8-LTS-188 |
| `mvn -version` | Apache Maven 3.9.9, Java 21.0.6 (Oracle, `C:\Program Files\Java\jdk-21`), `windows 11` amd64, locale `en_US`, encoding UTF-8 |
| `node -v` | v24.16.0 |
| ArchUnit | 1.3.0 (`archunit-junit5`, phiên bản ghi ở `structure/rules/java-spring/README.md`) |
| Spring Boot parent | 3.3.4, `java.version` 17 (tài liệu không chỉ định, xem Phát hiện T3) |
| Khung | dựng ở `scratchpad/scaffold/` ngoài repo: `hex`, `clean` (khung chính); `hex-nopi`, `clean-nopi` (cùng khung, đã xoá mọi `package-info.java`); `hex-probe`, `clean-probe` (đối chứng `check-tests`); `c-onion`, `c-cqrs`, `c-onion-pi`, `c-cqrs-pi` (mục C) |
| Script | `gen.mjs` (dựng khung), `add.mjs` (thêm lớp), `summ.mjs` (đọc `target/*-reports`), `nopi.mjs`, `probe.mjs`, `swap.mjs`; không nằm trong repo nên không tái lập được từ template |

Cách dựng: một script Node làm đúng bước 2, 5, 6, 7, 8, 9 của `new-project-structure.md` (cây từ khối `HEXAGONAL-TREE` hoặc `CLEAN-TREE`, bảng `HEXAGONAL-DEPS` hoặc `CLEAN-DEPS`, `basePackage` = `com.acme.billing`, có `shared`, không `feign-client`). Không dùng kiến thức ngoài tài liệu; chỗ tài liệu không nói thì ghi ở "Phát hiện". Mỗi `mvn` chạy với `-B`, log ở `scratchpad/scaffold/*.log`; số test đọc từ `target/surefire-reports` và `target/failsafe-reports`. Exit code đọc từ kết quả công cụ (không in = 0).

## A. `hexagonal-ddd`

### A1. Dựng khung

Bảy module Maven (`billing-api-contract`, `billing-shared`, `billing-domain`, `billing-application`, `billing-web-api`, `billing-infrastructure`, `billing-bootstrap`), mỗi node một thư mục kèm `package-info.java` (39 file), `pom.xml` con theo bảng "Chiều phụ thuộc", `lombok.config`, `application.yml` (`spring.messages.*` và `app:` rỗng) ở `billing-bootstrap`, `i18n/messages_vi.properties` ở `billing-web-api`, `ErrorKey` và `KeyedException` ở `billing-shared`, `HexagonalArchitectureTest.java` và `CrossCuttingArchitectureTest.java` ở `billing-bootstrap/src/test/java/com/acme/billing/architecture/` với `com.example` đổi thành `com.acme.billing`. Không sinh code nghiệp vụ, không sinh example.

`src/test/java/<package>/` có mặt ở cả bảy module, mỗi thư mục kèm `.gitkeep`:

```
billing-api-contract/src/test/java/com/acme/billing/.gitkeep
billing-shared/src/test/java/com/acme/billing/.gitkeep
billing-domain/src/test/java/com/acme/billing/.gitkeep
billing-application/src/test/java/com/acme/billing/.gitkeep
billing-web-api/src/test/java/com/acme/billing/.gitkeep
billing-infrastructure/src/test/java/com/acme/billing/.gitkeep
billing-bootstrap/src/test/java/com/acme/billing/.gitkeep
```

Đoạn `<build>` của `pom.xml` gốc (trích từ khung `hex`; hai khối surefire/failsafe là `J-POM` của `test-layout.md` nguyên văn, khối compiler là `LOMBOK-POM` của `lombok.md`):

```xml
<build>
  <plugins>
    <plugin>
      <groupId>org.apache.maven.plugins</groupId>
      <artifactId>maven-compiler-plugin</artifactId>
      <configuration>
        <annotationProcessorPaths>
          <path>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <version>${lombok.version}</version>
          </path>
          <path>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok-mapstruct-binding</artifactId>
            <version>${lombok-mapstruct-binding.version}</version>
          </path>
          <path>
            <groupId>org.mapstruct</groupId>
            <artifactId>mapstruct-processor</artifactId>
            <version>${mapstruct.version}</version>
          </path>
        </annotationProcessorPaths>
      </configuration>
    </plugin>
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
</build>
```

### A2. Công cụ cấu trúc trên khung rỗng

| Lệnh (`structure-tool.mjs`) | Exit | Kết quả |
|---|---|---|
| `check-structure .aip/structure/draft.json` | 0 | `structure.json hợp lệ` |
| `render .aip/structure/draft.json --out .aip/structure/editor.html` | 0 | `đã ghi …/editor.html`; không mở trang, bước chốt với người dùng ở bước 4 là `not_run` (không có người dùng) |
| `check-placement project-knowledge/structure.json --root <khung>` | 0 | `vị trí file hợp lệ` |
| `check-tests project-knowledge/structure.json --root <khung>` | 0 | `vị trí test hợp lệ` |

### A3. ArchUnit trên khung rỗng

| Lệnh | Exit | Kết quả |
|---|---|---|
| `mvn -B -f hex/pom.xml test` (khung A1, có `package-info.java`) | 0 | 14 test (8 `CrossCuttingArchitectureTest` + 6 `HexagonalArchitectureTest`), 0 lỗi, `BUILD SUCCESS` |
| `mvn -B -f hex-nopi/pom.xml test` (cùng khung, xoá 39 `package-info.java`) | 1 | 14 test, 2 đỏ: `HexagonalArchitectureTest.loiKhongPhuThuocAdapter`, `HexagonalArchitectureTest.webKhongGoiThangInfrastructure`; 12 xanh |

Thông báo đỏ nguyên văn (`hex-nopi/billing-bootstrap/target/surefire-reports/com.acme.billing.architecture.HexagonalArchitectureTest.txt`):

```
java.lang.AssertionError: Rule 'no classes that reside in any package ['..domain..', '..application..'] should depend on classes that reside in any package ['..webapi..', '..infrastructure..']' failed to check any classes. This means either that no classes have been passed to the rule at all, or that no classes passed to the rule matched the `that()` clause. To allow rules being evaluated without checking any classes you can either use `ArchRule.allowEmptyShould(true)` on a single rule or set the configuration property `archRule.failOnEmptyShould = false` to change the behavior globally.
java.lang.AssertionError: Rule 'no classes that reside in a package '..webapi..' should depend on classes that reside in a package '..infrastructure..'' failed to check any classes. This means either that no classes have been passed to the rule at all, or that no classes passed to the rule matched the `that()` clause. To allow rules being evaluated without checking any classes you can either use `ArchRule.allowEmptyShould(true)` on a single rule or set the configuration property `archRule.failOnEmptyShould = false` to change the behavior globally.
```

Con số spike (hexagonal-ddd đỏ 2/6) tái lập đúng trên khung không có `package-info.java`; hai rule này là hai rule duy nhất của `HexagonalArchitectureTest.java` không mang `allowEmptyShould(true)`. Khung dựng đúng bước 5 (có `package-info.java`) thì cả 14 xanh: `target/classes` của mỗi module chứa `package-info.class` cho từng gói (đã kiểm bằng Glob ở `billing-domain/target/classes`), nên `that()` của hai rule có lớp để xét. `[Inference]` ArchUnit đếm `package-info.class` như một lớp; bằng chứng là hiệu số giữa hai lần chạy, chưa đọc mã ArchUnit hay xác nhận trên JDK khác. Xem Phát hiện T2.

### A4. Thêm lớp tượng trưng (khung `hex-nopi`, không có `package-info.java`)

Thêm tuần tự, mỗi lần `mvn -B test` ở `hex-nopi`:

| Bước | Thêm | Exit | Rule đỏ |
|---|---|---|---|
| 1 | `domain.model.invoice.Invoice` (`@Getter`), `application.service.IssueInvoiceService`, `infrastructure.out.persistence.adapter.InvoicePersistenceAdapter` | 1 | còn `webKhongGoiThangInfrastructure` (cùng thông báo `failed to check any classes`); `loiKhongPhuThuocAdapter` đã xanh |
| 2 | `webapi.invoice.InvoiceController` (gọi `IssueInvoiceService`) | 0 | không rule nào; 14 test xanh |

Kết luận: hai rule đỏ-vì-rỗng xanh khi mỗi rule có ít nhất một lớp khớp `that()` (`domain` hoặc `application` cho rule thứ nhất, `webapi` cho rule thứ hai); không cần lớp ở mọi tầng.

### A5. Khung đầy đủ lớp, `*Test` và `*IT` (khung `hex`)

Thêm `Invoice` (`@Getter`), `IssueInvoiceService`, `InvoicePersistenceAdapter`, `InvoiceController`, `InvoiceTest` (JUnit 5, `billing-domain`) và `InvoicePersistenceAdapterIT` (`billing-infrastructure`); thêm `junit-jupiter` (scope test) vào pom của hai module đó (Phát hiện T4). Lombok `@Getter` biên dịch qua chuỗi `annotationProcessorPaths` (`InvoiceTest` gọi `getId()` và xanh).

| Lệnh | Exit | Kết quả |
|---|---|---|
| `mvn -B -f hex/pom.xml clean test` | 0 | 15 test: `InvoiceTest` 1 + ArchUnit 14, 0 lỗi; `InvoicePersistenceAdapterIT` không chạy |
| `mvn -B -f hex/pom.xml clean verify` | 0 | surefire 1 (`InvoiceTest`) + 14 (ArchUnit), failsafe 1 (`InvoicePersistenceAdapterIT`, ở `billing-infrastructure/target/failsafe-reports/`), `BUILD SUCCESS` |
| `check-placement … --root hex` | 0 | `vị trí file hợp lệ` |
| `check-tests … --root hex` | 0 | `vị trí test hợp lệ` |

Các lệnh ở cột "Lệnh chạy" của hàng `hexagonal-ddd` trong `test-layout.md`, chạy trên khung `hex`:

| Lệnh | Exit | Kết quả |
|---|---|---|
| `mvn test -pl billing-domain` | **1** | `Could not resolve dependencies … com.acme:billing-shared:jar:1.0.0-SNAPSHOT (compile)`; Phát hiện T1 |
| `mvn test -pl billing-domain -am` | 0 | 1 test |
| `mvn test -pl billing-application -am` | 0 | 1 test (`InvoiceTest` của `domain`, kéo theo bởi `-am`) |
| `mvn verify -pl billing-infrastructure -am` | 0 | surefire 1, failsafe 1 |
| `mvn test -pl billing-infrastructure -am` | 0 | |
| `mvn test -pl billing-web-api -am` | 0 | 1 test |
| `mvn test "-Dtest=*ArchitectureTest" "-Dsurefire.failIfNoSpecifiedTests=false"` (G-B của bước 13) | 0 | 14 test |
| `mvn verify -pl billing-bootstrap -am` | 0 | surefire 1 + 14, failsafe 1 |

Kiểm dương tính giả của `check-tests` (bản chép `hex-probe`):

| Ca | Exit | Kết quả |
|---|---|---|
| Bảy file test đặt như cây test của template (`InvoiceTest`, `IssueInvoiceServiceTest`, `InvoiceControllerTest`, `MessageKeysTest` ở `webapi/advice/`, `InvoicePersistenceAdapterIT` ở `out/persistence/`, `PaymentGatewayAdapterTest` ở `out/payment/`, `BillingApplicationIT` ở `bootstrap/`) | 0 | `vị trí test hợp lệ`: không dương tính giả |
| Thêm `BadDomainIT` (`domain/model/invoice`), `BadAppIT` (`application/service`), `UnknownPkgTest` (gói `zzz`) | 1 | `LỖI …BadAppIT.java: test integration (*IT) không được nằm trong gói lõi application`; `LỖI …BadDomainIT.java: … gói lõi domain`; `LỖI …UnknownPkgTest.java: gói zzz chưa khai trong structure.json` |

Gói `architecture` (test ArchUnit) không bị T2 báo, đúng như `structure-schema.md` mô tả.

## B. `clean`

### B1. Dựng khung

Bảy module (`billing-api-contract`, `billing-shared`, `billing-entity`, `billing-usecase`, `billing-adapter`, `billing-framework`, `billing-bootstrap`), 35 `package-info.java`, dependency theo bảng `CLEAN-DEPS`, rule `CleanArchitectureTest.java` + `CrossCuttingArchitectureTest.java` ở `billing-bootstrap/src/test/java/com/acme/billing/architecture/`, bundle `i18n/messages_vi.properties` ở `billing-adapter`. `src/test/java/com/acme/billing/.gitkeep` có ở cả bảy module (đã liệt kê bằng Glob). Pom gốc có `maven-surefire-plugin` (`**/*Test.java`) và `maven-failsafe-plugin` (`**/*IT.java`, goal `integration-test` và `verify`), cùng đoạn với A1.

| Lệnh | Exit | Kết quả |
|---|---|---|
| `check-structure`, `check-placement`, `check-tests` trên khung rỗng | 0, 0, 0 | `structure.json hợp lệ`, `vị trí file hợp lệ`, `vị trí test hợp lệ` |
| `mvn -B -f clean/pom.xml test` (khung rỗng, có `package-info.java`) | 0 | 17 test: `CleanArchitectureTest` 9 + `CrossCuttingArchitectureTest` 8, 0 lỗi |
| `mvn -B -f clean-nopi/pom.xml test` (xoá 35 `package-info.java`) | 0 | 17 test, 0 lỗi |

AC9.2 đạt: exit 0 và 17 test chạy (≥ 3). Chín rule Clean đều xanh trên khung rỗng, kể cả khi không có `package-info.java` (mọi rule của file Clean mang `allowEmptyShould(true)`; `dependencyRule` còn có `withOptionalLayers(true)`). Rule từng cái (xanh cả 17): `dependencyRule`, `loiKhongPhuThuocFramework`, `adapterVaoKhongGoiAdapterRa`, `adapterRaKhongGoiAdapterVao`, `usecaseKhongVongTron`, `lombokSetterKhongOVongLoi`, `mapperChiONgoai`, `kieuBienChiKhoiTaoTuMapper`, `mapperChiDichDuLieu`; tám rule `CrossCuttingArchitectureTest`.

### B2. Thêm lớp tượng trưng

Thêm `entity.Invoice` (`@Getter`, ở gói lõi `entity`), `usecase.interactor.PlaceInvoiceInteractor`, `adapter.out.persistence.adapter.InvoiceGatewayImpl`, `adapter.in.web.InvoiceController`, `InvoiceTest` (`billing-entity`) và `InvoiceGatewayImplIT` (`billing-adapter`), thêm `junit-jupiter` vào pom của hai module đó.

| Lệnh | Exit | Kết quả |
|---|---|---|
| `mvn -B -f clean/pom.xml clean test` | 0 | 18 test: `InvoiceTest` 1 + ArchUnit 17, 0 lỗi; `InvoiceGatewayImplIT` không chạy |
| `mvn -B -f clean/pom.xml clean verify` | 0 | 19 test: surefire 18 + failsafe `InvoiceGatewayImplIT` 1 |
| `check-placement … --root clean` | 0 | `vị trí file hợp lệ` (nút `entity` ở tầng lõi mang `holds: ["entity"]` theo seed của bước 2; `Invoice.java` không bị PL2 báo) |
| `check-tests … --root clean` | 0 | `vị trí test hợp lệ` |
| `mvn test -pl billing-entity` | **1** | cùng lỗi T1 (`billing-entity` phụ thuộc `billing-shared`) |

Dương tính giả của `check-tests` trên Clean (`clean-probe`): bảy file test đặt như cây test của template → exit 0; thêm `BadEntityIT` (`entity`), `BadUsecaseIT` (`usecase/interactor`) và `UnknownPkgTest` (`adapter/zzz`) → exit 1, ba dòng `LỖI` đúng nguyên nhân (`*IT` trong gói lõi `entity`/`usecase`; gói `zzz` chưa khai).

## C. `onion-ddd` và `hexagonal-cqrs` (ArchUnit trên khung rỗng)

Chạy `mvn -B test` với `OnionArchitectureTest.java` hoặc `CqrsArchitectureTest.java` thay file Hexagonal, trên cây module của `hexagonal-ddd` (script `gen.mjs` chỉ dựng cây Hexagonal và Clean). Đây không phải khung dựng đúng cây của hai kiểu này: chỉ dùng để xác nhận số của spike, vì rule chỉ nhìn tên gói và khung không có lớp nào ở gói của hai kiểu.

| Khung | Exit | Test | Đỏ |
|---|---|---|---|
| Onion, không `package-info.java` (`c-onion`) | 1 | 14 | 2/6 Onion: `OnionArchitectureTest.onion` (`onionArchitecture()` báo sáu layer rỗng: `Layer 'adapter' is empty`, `application service`, `domain model`, `domain service`, `persistence adapter`, `web adapter`) và `OnionArchitectureTest.domainDocKhongPhuThuocHaTang` (`failed to check any classes`) |
| CQRS, không `package-info.java` (`c-cqrs`) | 1 | 16 | 5/8 CQRS: `queryKhongChamCommand`, `commandKhongChamQuery`, `loiKhongPhuThuocAdapter`, `webKhongGoiThangInfrastructure`, `domainDocLap` (đều `failed to check any classes`); `mapperChiONgoai`, `kieuBienChiKhoiTaoTuMapper`, `mapperChiDichDuLieu` xanh |
| Onion, có `package-info.java` (`c-onion-pi`) | 1 | 14 | 1/6: `onion` (còn ba layer rỗng `adapter`, `persistence adapter`, `web adapter`, vì cây Hexagonal không có `infrastructure.persistence`/`infrastructure.web`); `domainDocKhongPhuThuocHaTang` xanh |
| CQRS, có `package-info.java` (`c-cqrs-pi`) | 1 | 16 | 2/8: `queryKhongChamCommand`, `commandKhongChamQuery` (cây Hexagonal không có `application.command`/`application.query`); ba rule còn lại hết đỏ |

Hai dòng không `package-info.java` khớp số của spike (Onion 2/6, CQRS 5/8). Hai dòng có `package-info.java` không đại diện cho khung Onion hay CQRS thật, vì cây dùng là cây Hexagonal; chỉ cho thấy cùng cơ chế T2. Khung dựng đúng cây Onion và CQRS, kể cả với `package-info.java`: `not_run`.

## D. Python

`not_run`. Lý do: brief của Task 31 chỉ yêu cầu khung Java và nêu Python là `not_run`; bốn khung Python (Clean, Hexagonal, Onion, CQRS) đã chạy riêng, kết quả ở `research/spike-python/run.md`. Không dựng `tests/unit/`, `tests/integration/` hay `pyproject.toml` trong lần chạy này, nên phần Python của AC6.2 chưa được đo ở đây.

## Phát hiện

### Do template (file:line, lỗi, lệnh tái hiện)

| # | Chỗ | Lỗi | Tái hiện |
|---|---|---|---|
| T1 | `architecture/cross-cutting/test-layout.md:34`, `:46`, `:58` (hàng "Unit lõi" của `onion-ddd`, `hexagonal-ddd`, `hexagonal-cqrs`: `mvn test -pl billing-domain`), `:71` (`clean`: `mvn test -pl billing-entity`) | Lệnh chạy không được trên khung dựng đúng template: `billing-domain` và `billing-entity` phụ thuộc `billing-shared` (mặc định có), mà `-pl` không kèm `-am` không đưa `billing-shared` vào reactor, nên Maven tìm `com.acme:billing-shared:jar:1.0.0-SNAPSHOT` ở repo ngoài và thất bại. Các hàng khác đều có `-am`. `[Inference]` lệnh chỉ chạy được khi `billing-shared` đã `mvn install` vào `~/.m2`; chưa thử | `mvn -B -f hex/pom.xml test -pl billing-domain` → exit 1, `Could not resolve dependencies … billing-shared:jar:1.0.0-SNAPSHOT (compile)`; thêm `-am` → exit 0 |
| T2 | `skills/backend-init/references/new-project-structure.md:24` (bước 5 tạo `package-info.java`) so với `:29` (bước 10: "Đo lại bốn file rule … `hexagonal-ddd` đỏ 2/6, `onion-ddd` đỏ 2/6, `hexagonal-cqrs` 5/8"; "Đỏ thì … không tính đỏ này là lỗi của khung") | Con số chỉ đúng khi khung không có `package-info.java`. Khung dựng đúng bước 5 có `package-info.class` ở mọi gói, và `hexagonal-ddd` xanh 14/14; xoá `package-info.java` thì đỏ 2/6 như spike. Hệ quả: bước 10 dặn "0 test là chưa kiểm" và "khung rỗng có thể đỏ" nhưng người chạy bước 5 rồi bước 10 sẽ thấy xanh, và xanh đó là rỗng-giả với hai rule không có `allowEmptyShould`. `[Unverified]` việc `javac` sinh `package-info.class` khi không có annotation phụ thuộc phiên bản JDK/`maven-compiler-plugin`; chỉ quan sát trên JDK 21.0.6, Maven 3.9.9, Spring Boot parent 3.3.4. Onion và CQRS chưa chạy trên cây đúng kiểu (mục C) | `node gen.mjs hexagonal-ddd hex` + `mvn test` → 14 xanh; `node nopi.mjs hex hex-nopi` + `mvn test` → 2 đỏ |
| T3 | `new-project-structure.md:25` (bước 6: `pom.xml` gốc "packaging `pom`, liệt kê các module"), `architecture/cross-cutting/lombok.md:3`, `:39-41`, `architecture/cross-cutting/test-layout.md:9` | Không có khung pom gốc dùng chung: tài liệu không nêu `<parent>` (Spring Boot hay không), `java.version`, hay giá trị `mapstruct.version` và `lombok-mapstruct-binding.version` (chỉ có ở prose `lombok.md:37`: 0.2.0 và 1.5.5.Final). Mẫu eGov ở `java-hexagonal-ddd.template.md:203-259` là bản khác. Người dựng phải tự chọn; lần chạy chọn `spring-boot-starter-parent` 3.3.4 | Đọc ba chỗ trên, đối chiếu `pom.xml` của khung |
| T4 | `new-project-structure.md:25` ("chưa kèm dependency framework; bootstrap thêm `archunit-junit5`") so với bảng `HEXAGONAL-DEPS` `java-hexagonal-ddd.template.md:183-190` và `CLEAN-DEPS` `java-clean.template.md:162-169` (cột "Được phụ thuộc" có `junit-jupiter`, `mockito-*` test) | Không nói pom con có dependency test `junit-jupiter` ngay từ bước 6 hay không. Khung theo đúng chữ bước 6 chỉ có `archunit-junit5` ở `bootstrap` và đã chạy 14 test (verified: `archunit-junit5` đủ cho surefire ở `bootstrap`); thêm một `*Test` thường ở `domain`/`entity` thì phải thêm `junit-jupiter`. `[Inference]` thiếu dependency này thì `*Test` đầu tiên không biên dịch; chưa chạy bản thiếu | Xem pom `billing-domain` sau `add.mjs … tests` |
| T5 | `new-project-structure.md:25` ("bootstrap khai mọi module khác") so với `java-hexagonal-ddd.template.md:190` và `:195`, `java-clean.template.md:167` | Bảng `bootstrap` không khai `billing-shared` (đến qua `domain`/`entity`) và không khai `billing-feign-client`, trái với "mọi module khác". Lần chạy theo bảng; ArchUnit vẫn thấy `shared` qua phụ thuộc bắc cầu (`sharedDocLap` có lớp để xét, xanh) | So hai chỗ |
| T6 | `architecture/cross-cutting/lombok.md:39-47` (khối `LOMBOK-POM` đặt `lombok` `provided` ở pom cha) so với `java-hexagonal-ddd.template.md:183-184` (`billing-shared` "chỉ JDK", `billing-api-contract` không module BC) | Đặt `<dependencies>` ở pom cha thì mọi module, kể cả `shared` và `api-contract`, có Lombok; bảng nói hai module đó không có. Không rule nào bắt điều này (`sharedDocLap` chỉ cấm Spring và JPA) | `grep lombok hex/billing-shared/pom.xml` (không có) so với `mvn dependency:tree -pl billing-shared` (`[Unverified]`, chưa chạy) |
| T7 | `new-project-structure.md:27` (bước 8) so với `java-hexagonal-ddd.template.md:418` và `architecture/cross-cutting/exceptions-i18n.md:76-102` | Bước 8 chỉ nêu `messages_vi.properties`; checklist đòi `messages.properties` (gốc), `messages_vi`, `messages_en`, và `exceptions-i18n.md:102` ghi Spring Boot chỉ tạo `MessageSource` khi có file gốc. Bước 8 cũng nói "locale mặc định `vi`" mà cách duy nhất trong tài liệu là lớp `LocaleConfig` (`exceptions-i18n.md:76-88`), cần `spring-webmvc` ở `billing-web-api`, trái với "chưa kèm dependency framework" của bước 6. Lần chạy không dựng `LocaleConfig`, `messages.properties` gốc, `messages_en`; không có Spring context trong khung nên chưa đo được | Đọc ba chỗ trên; `not_run` cho `MessageSource` |
| T8 | `new-project-structure.md:20` (bước 2, danh sách tên module) so với `:24` (bước 5) | Danh sách tên module của bước 2 không nhắc `billing-api-contract` (bước 6 chỉ nhắc `shared`, `feign-client`) dù cây template có và `api-contract` không tuỳ chọn; lần chạy dựng nó. Bước 2 cũng nói "bundle `i18n/` ở `billing-web-api`" trong danh sách node, còn bước 5 đặt mọi node dưới `src/main/java/<basePackage>/`; lần chạy đặt `i18n/` ở `src/main/resources/i18n/` theo `cross-cutting/README.md:40` và không coi nó là node | Đọc hai chỗ |
| T9 | `java-clean.template.md:139` so với `architecture/cross-cutting/test-layout.md:77` | `BillingApplicationIT.java` đặt thẳng dưới `com/acme/billing/` ở cây Clean, nhưng ở `.../bootstrap/` trong `test-layout.md`; `check-tests` không báo vì file ở gốc test package không bị kiểm | Đọc hai chỗ; Hexagonal (`java-hexagonal-ddd.template.md:155-156`) khớp `test-layout.md` |
| T10 | `new-project-structure.md:28` (đổi `com.example` thành `basePackage`) | Đổi chuỗi trên toàn file cũng sửa dòng comment đầu mỗi file rule (`Thay "com.example" …` thành `Thay "com.acme.billing" …`), làm comment sai nghĩa. Chỉ ảnh hưởng thẩm mỹ | `grep "Thay" billing-bootstrap/src/test/java/com/acme/billing/architecture/*.java` |

### Do môi trường

- E1. Maven của máy này có mirror tới Nexus nội bộ (`http://10.14.138.110:8081/repository/maven-public/`, hiện ở thông báo lỗi T1). Dependency (ArchUnit 1.3.0, `lombok-mapstruct-binding`, `mapstruct-processor`, Spring Boot 3.3.4) được tải từ mirror hoặc cache cục bộ từ các spike trước; không phân biệt được hai nguồn nên chưa kiểm tải mới từ Maven Central.
- E2. Chạy trên Windows 11 qua Git Bash, đường dẫn tuyệt đối; hai lệnh `mvn` từng chạy song song trên cùng một khung (cmd5, cmd6) đã chạy lại tuần tự (exit 0), không dùng kết quả song song.
- E3. Bước 4 (người dùng sửa cây và xác nhận trong chat) và bước 11 đến 13 (`markdown`, `write-block`, chép `tools/structure-tool.mjs`, dòng quality-bar) `not_run`: ngoài phạm vi brief. Lệnh G-B của bước 13 đã chạy ở A5 (exit 0).

### `check-tests`: dương tính giả

Không có. Cây test đặt như cây của template (cả Hexagonal và Clean) cho exit 0; `*IT` trong gói lõi và gói chưa khai cho exit 1 kèm từng file. `architecture` được miễn T2. Chưa kiểm: file test không theo cây (fixture, `support/`), module Python (`not_run`).

## Chưa chạy

- Khung Onion và CQRS dựng đúng cây (mục C).
- `MessageSource`, `ApiExceptionHandler`, `LocaleConfig`, `messages.properties` gốc và `messages_en` (T7): khung không có Spring context.
- Khung có `feign-client` hoặc không có `shared`.
- Khung Clean với module `bootstrap` có `@SpringBootApplication`: khung chỉ có `package-info.java` và test kiến trúc ở `bootstrap`.
- `mvn` trên máy không có Docker thật ngoài việc `*IT` giả (không Testcontainers) chạy được: không kiểm `*IT` cần container.
- Python (mục D).
