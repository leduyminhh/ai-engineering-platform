# Module Feign client

`<bc>-feign-client` là module Maven tuỳ chọn, chỉ thêm khi BC publish API cho service khác gọi bằng Feign. Mặc định của project mới là không có. `backend-init` hỏi việc này lúc khởi tạo project.

Module này thuộc nhãn N4 của `ARD.md` mục 9: AI không tự tạo khi implement, cần người chốt; ngoại lệ là `backend-init` dựng module lúc khởi tạo project (ARD mục 9 đã nêu ngoại lệ này).

Mã mẫu đã chạy trong spike Maven (JDK 21, target Java 17, Spring Boot 3.3.4, Spring Cloud 2023.0.3 qua BOM; spike nằm trong repo aip, không đi kèm plugin): `BillingFeignClientTest` 4 ca xanh trên server giả của JDK, không gọi mạng ngoài. Spike là một module Maven nên không ép được ranh giới giữa các module; mọi khẳng định về chiều phụ thuộc dưới đây là thiết kế, chưa có build nhiều module nào chạy. Cặp Spring Boot và Spring Cloud này `[Unverified]` theo bảng tương thích chính thức.

## Java

### Cấu trúc module

```
billing-api-contract/   DTO (và interface @HttpExchange nếu provider publish)
billing-feign-client/   interface @FeignClient, ErrorDecoder, RemoteBillingException
ordering-service/       consumer: chỉ infrastructure khai billing-feign-client
```

`feign-client` chỉ phụ thuộc `api-contract` và `spring-cloud-starter-openfeign`; không phụ thuộc `domain`, `application`, `infrastructure`, `shared`. Consumer khai `feign-client` chỉ ở `infrastructure` của mình, nơi adapter ACL gọi client rồi map DTO sang value object của domain (`ARD.md` mục 6.2 bước 1 đến 4).

`[Inference]` Đoạn pom của module (chưa chạy; spike có một pom duy nhất, version của openfeign lấy từ BOM `spring-cloud-dependencies`):

<!-- block:FEIGN-POM -->
```xml
<dependencies>
  <dependency>
    <groupId>com.acme.billing</groupId>
    <artifactId>billing-api-contract</artifactId>
    <!-- version qua dependencyManagement ở pom cha -->
  </dependency>
  <dependency>
    <groupId>org.springframework.cloud</groupId>
    <artifactId>spring-cloud-starter-openfeign</artifactId>
  </dependency>
</dependencies>
```

### Toạ độ và semver

Toạ độ `com.acme.<bc>:<bc>-feign-client:<version>`, publish và semver theo góc nhìn consumer theo `ARD.md` mục 6.1: provider phát hành từ CI của mình, đổi hay bỏ field là MAJOR, thêm field optional là MINOR. `[Inference]` `ARD.md` mục 6.1 viết cho `<bc>-api-contract`; áp sang `feign-client` là suy ra. `[Inference]` Client phụ thuộc contract, nên đổi MAJOR của contract kéo theo MAJOR của client.

### Khai interface

Interface `@FeignClient` luôn khai riêng trong `feign-client`, kèm `@GetMapping`; DTO là kiểu của `api-contract`, không khai lại.

<!-- block:FEIGN-CLIENT -->
```java
import com.acme.billing.contract.InvoiceResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(
    name = "billing",
    url = "${billing.client.url:http://localhost:8080}",
    configuration = BillingFeignConfig.class)
public interface BillingFeignClient {

  @GetMapping("/invoices/{id}")
  InvoiceResponse get(@PathVariable("id") String id);
}
```

`BillingFeignConfig` chỉ khai bean `ErrorDecoder` và để trần, không gắn `@Configuration`: `[Inference]` nếu component scan quét được thì decoder áp cho mọi Feign client; chưa thử quét thật.

### Consumer bật client

`@EnableFeignClients` chỉ ở consumer: `[Inference]` khuyến nghị thiết kế: đặt ở lớp cấu hình trong `infrastructure` của consumer (spike đặt ở lớp cấu hình của test), chỉ vào gói của client bằng `basePackageClasses = BillingFeignClient.class`; module `feign-client` không mang annotation này. Bean wiring ở `bootstrap` theo `ARD.md` mục 6.2 bước 4. Test dùng `@SpringBootTest(classes = …)` giới hạn phải có thêm `@EnableAutoConfiguration`; thiếu thì lỗi `No qualifying bean of type 'FeignClientFactory'` (lần chạy đầu của spike: 4 test đỏ).

### Base-url và timeout

Giá trị đến từ lớp `*Properties` của consumer (record `@Validated`; khuôn ở `configuration.md`), không hardcode. Spike chỉ dùng placeholder `${billing.client.url:…}` trong annotation và đặt khoá bằng `@DynamicPropertySource`; chưa dùng lớp `*Properties`.

- `[Inference]` `BillingClientProperties` ở `infrastructure.config` của consumer khai prefix `app.billing-client` (url, `connectTimeout`, `readTimeout`) theo quy ước `app.<nhóm>.<khoá>` của `configuration.md`, để kiểm giá trị lúc khởi động; placeholder trong annotation đọc cùng khoá (`${app.billing-client.url}`). Spike dùng khoá `billing.client.url` không có tiền tố `app.`.
- Mặc định `localhost` trong placeholder là của spike cho tiện test; `[Inference]` consumer thật nên bỏ mặc định để thiếu cấu hình thì lỗi sớm.
- `[Unverified]` Timeout: `connectTimeout` và `readTimeout` mặc định (2s/5s) khai trong `*Properties` của consumer rồi truyền vào `Request.Options`/`RequestConfig` của client; spike chưa chạy.

### ErrorDecoder

`ErrorDecoder` dịch trạng thái HTTP thành exception có key: 404 thành `billing.remote.not-found`, trạng thái khác thành `billing.remote.failed`, tham số là đoạn cuối của path lấy bằng `URI.create(response.request().url()).getPath()` — không đưa URL hay query vào message. `BillingFeignClientTest` kiểm cả hai nhánh. Khối dưới rút gọn từ `FeignErrorDecoder.java` (bỏ import và comment).

<!-- block:FEIGN-DECODER -->
```java
public class FeignErrorDecoder implements ErrorDecoder {

  @Override
  public Exception decode(String methodKey, Response response) {
    String path = URI.create(response.request().url()).getPath();
    String resource = path.substring(path.lastIndexOf('/') + 1);
    String key = response.status() == 404
        ? RemoteBillingException.NOT_FOUND
        : RemoteBillingException.FAILED;
    return new RemoteBillingException(key, resource);
  }
}
```

`RemoteBillingException` kế thừa `RuntimeException` và mang key dạng chuỗi cùng tham số. Decoder không ném `KeyedException`: `KeyedException` nằm ở `shared`, mà `feign-client` không được phụ thuộc `shared`. Consumer dịch lỗi này ở một `@ExceptionHandler(RemoteBillingException.class)` riêng, trả 502 với message theo locale (spike: `ApiExceptionHandler`, `ErrorMessageTest`). Bundle `messages_vi`/`messages_en` của consumer phải khai hai khoá `billing.remote.*`; test chống thiếu khoá của spike chưa kiểm hai khoá này. Quy tắc đặt key và luồng dịch nằm ở `exceptions-i18n.md`.

`[Unverified]` Phương án chưa thử: chuyển `ErrorKey` và `KeyedException` sang `api-contract` để decoder ném `KeyedException` được. Phương án này đổi nội dung `shared` và cho `api-contract` thêm kiểu không phải DTO, nên mẫu này không chọn.

### So với HttpServiceProxyFactory

So với `HttpServiceProxyFactory`: cách đó dùng lại interface `@HttpExchange` của `api-contract` mà không cần module client, còn `@FeignClient` cần `feign-client` khai interface riêng. Chọn cách nào ở consumer: `ARD.md` mục 6.2 bước 3; `ARD.md` mục 6 ghi Spring Cloud OpenFeign đang ở chế độ bảo trì.

Kết quả spike về `@HttpExchange` (`BillingFeignClientTest.java:90-95`): với `Feign.builder().contract(new SpringMvcContract())`, interface dùng `@GetMapping` build được, interface cùng chữ ký dùng `@GetExchange` ném `IllegalStateException` (test chỉ kiểm kiểu exception, không kiểm thông điệp). `[Inference]` Feign không đọc `@GetExchange`.

- `[Inference]` Một interface chỉ có `@HttpExchange` không dùng lại được cho Feign, nên `feign-client` khai `@FeignClient` + `@GetMapping` riêng.
- `[Unverified]` Chưa thử interface mang cả hai annotation, chưa thử `HttpServiceProxyFactory`, chưa thử contract riêng cho `@HttpExchange`.

Chưa kiểm ở spike: retry, Resilience4j hay circuit breaker, truyền `Accept-Language` và `traceId` sang provider, đóng body trong decoder, build nhiều module Maven thật.

## Python

Không áp dụng: Python không có Feign và template Python không thêm package client. HTTP client viết tay hay thư viện bất kỳ nằm ở `infrastructure`, hiện thực port do lõi khai báo (`ARD.md` mục 6).
