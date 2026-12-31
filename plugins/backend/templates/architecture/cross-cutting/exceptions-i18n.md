# Exception theo key và ngôn ngữ

Mọi exception nghiệp vụ mang một key và tham số, không mang câu chữ người đọc. Câu chữ chỉ sinh ở một chỗ, `ApiExceptionHandler`, theo locale của request. Ví dụ Java đã chạy trong spike Maven (JDK 21, target Java 17, Spring Boot 3.3.4; spike nằm trong repo aip, không đi kèm plugin): `ErrorMessageTest` 5 ca xanh qua MockMvc, `MessageKeysTest` 2 ca xanh (đọc bundle trực tiếp). Khối mã là bản rút gọn: bỏ import và comment; `HANDLER` gộp `statusOf` thành một dòng và bỏ handler của lỗi feign.

## Lỗi validation và body hỏng

- Cùng khuôn `{code, message, traceId}`: `code` là `common.request.invalid` (sai ràng buộc) hoặc `common.request.unreadable` (không đọc được body); lỗi theo trường nằm ở `errors[] {field, code, message}`.
- Status giữ mặc định của framework (Spring 400, [FastAPI](https://fastapi.tiangolo.com/tutorial/handling-errors/) 422) trừ khi contract nói khác.
- Java: chính `ApiExceptionHandler` kế thừa [`ResponseEntityExceptionHandler`](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/web/servlet/mvc/method/annotation/ResponseEntityExceptionHandler.html) và override cho `MethodArgumentNotValidException`, `HandlerMethodValidationException`, `HttpMessageNotReadableException`; Python: handler cho `RequestValidationError`, `StarletteHTTPException`. `[Unverified]` Mẫu chưa chạy trong spike, xem `references/practices/error-responses.md` của skill `backend-implement`.

## Java

### Luồng ném, bắt, dịch

Lõi ném exception kế thừa `KeyedException` kèm key và tham số (`new InvoiceNotDraftException("INV-9")`). `ApiExceptionHandler` (`@RestControllerAdvice` ở module web) bắt, gọi `MessageSource` với locale của request và trả body lỗi `{code, message, traceId}`: `code` là key, `message` là câu đã dịch. Handler là nơi duy nhất gọi `MessageSource`; lõi không biết locale. Key có dạng `<bc>.<aggregate>.<lý-do>`, chữ thường, lý do viết kebab (`billing.invoice.not-draft`). Key cũng là `code` trong body nên là một phần contract với client: đổi key là đổi contract.

### KeyedException và enum key

`ErrorKey` và `KeyedException` ở `shared` (`shared-module.md`); enum key của BC ở `domain/exception`. `KeyedException` không có constructor nhận chuỗi thông báo. Exception cụ thể gọi `super(BillingErrorKey.INVOICE_NOT_DRAFT, invoiceId)`.

`[Unverified]` Exception tầng application (`application/exception/`; Clean: `usecase/exception/`) cũng kế thừa `KeyedException` và dùng key của BC. Key nằm trong enum ở `domain/exception` (Clean: `entity/exception`), không khai lại ở tầng application.

<!-- block:KEYED -->
```java
public interface ErrorKey { String key(); }

public abstract class KeyedException extends RuntimeException {
  private final transient ErrorKey errorKey;
  private final transient Object[] args;
  protected KeyedException(ErrorKey errorKey, Object... args) {
    super(errorKey.key());
    this.errorKey = errorKey;
    this.args = args == null ? new Object[0] : args.clone();
  }
  public ErrorKey errorKey() { return errorKey; }
  public Object[] args() { return args.clone(); }
}

public enum BillingErrorKey implements ErrorKey {
  INVOICE_NOT_DRAFT("billing.invoice.not-draft"),
  INVOICE_NOT_FOUND("billing.invoice.not-found");
  private final String key;
  BillingErrorKey(String key) { this.key = key; }
  @Override public String key() { return key; }
}
```

### ApiExceptionHandler

<!-- block:HANDLER -->
```java
@RestControllerAdvice
public class ApiExceptionHandler {
  private final MessageSource messages;
  public ApiExceptionHandler(MessageSource messages) { this.messages = messages; }

  @ExceptionHandler(KeyedException.class)
  ResponseEntity<Map<String, String>> onKeyed(KeyedException e) {
    String code = e.errorKey().key();
    Map<String, String> body = new LinkedHashMap<>();
    body.put("code", code);
    body.put("message", messages.getMessage(code, e.args(), LocaleContextHolder.getLocale()));
    if (MDC.get("traceId") != null) {
      body.put("traceId", MDC.get("traceId"));
    }
    HttpStatus status = e instanceof InvoiceNotFoundException ? HttpStatus.NOT_FOUND : HttpStatus.CONFLICT;
    return ResponseEntity.status(status).body(body);
  }
}
```

- Trạng thái HTTP theo loại exception, không theo chuỗi key. 409 cho mọi `KeyedException` là mặc định của spike; 404 chỉ cho `InvoiceNotFoundException`. Spike chỉ kiểm hai ca này; project thật nên ánh xạ tường minh từng loại.
- `traceId` chỉ có khi MDC có giá trị; rỗng thì bỏ khoá, tránh trả chuỗi "null" (spike kiểm ca rỗng). `[Unverified]` Chưa chạy với MDC thật: spike không có bộ điền MDC.
- Lỗi từ `feign-client` dịch ở handler riêng của consumer: `RemoteBillingException` mang key dạng chuỗi vì `feign-client` không phụ thuộc `shared` (`feign-contract.md`). Spike trả 502, `code` là `billing.remote.not-found`; hai khoá `billing.remote.*` phải có trong cả hai bundle.

### Locale mặc định vi và bundle

Thiếu `Accept-Language` hoặc locale không hỗ trợ (spike thử `fr`) thì dùng `vi`; `en` cho tiếng Anh. Spike chưa thử `vi-VN`.

<!-- block:LOCALE -->
```java
@Configuration
public class LocaleConfig {
  @Bean
  LocaleResolver localeResolver() {
    AcceptHeaderLocaleResolver resolver = new AcceptHeaderLocaleResolver();
    resolver.setSupportedLocales(List.of(Locale.forLanguageTag("vi"), Locale.ENGLISH));
    resolver.setDefaultLocale(Locale.forLanguageTag("vi"));
    return resolver;
  }
}
```

`application.yml` đặt `spring.messages.basename: i18n/messages`, `spring.messages.fallback-to-system-locale: false` (`[Inference]` không rơi về locale hệ điều hành của máy chủ; spike chưa thử) và `spring.messages.encoding: UTF-8`. `[Unverified]` `encoding: UTF-8` bắt buộc: spike giữ bundle UTF-8 và test so chuỗi có dấu xanh, chưa chạy bản bỏ khoá này. Bundle nằm ở `i18n/` trong resources của module web (`webapi`; Onion: `infrastructure`; Clean: `adapter`) (biến thể nhiều deployable: module web); `ApiExceptionHandler`, `LocaleConfig` và `MessageKeysTest` (Java), `error_handler.py` + catalog `i18n/vi.json`/`en.json` (Python) do `backend-implement` lượt slice đầu dựng/ghi theo key nghiệp vụ thật; `backend-init` không tạo các lớp này và đặt cùng module web.

<!-- block:BUNDLE -->
```properties
# i18n/messages.properties: file gốc, chỉ comment
# i18n/messages_vi.properties
billing.invoice.not-draft=Hóa đơn {0} không còn ở trạng thái nháp.
# i18n/messages_en.properties
billing.invoice.not-draft=Invoice {0} is no longer a draft.
```

- Key thiếu ở bundle `en` không rơi về `vi`: xoá `billing.invoice.not-draft` khỏi `messages_en` rồi gọi với `Accept-Language: en` thì handler ném `NoSuchMessageException` (đã chạy). Mọi bundle phải đủ key.
- `[Inference]` Spring Boot chỉ tạo `MessageSource` khi có `i18n/messages.properties` gốc; chưa đọc mã Spring Boot, chỉ có hai lần chạy: thiếu file thì 4 test đỏ (`Servlet Request processing failed`), thêm file gốc chỉ chứa comment thì xanh.

### Test và rule chống thiếu key

Mọi giá trị enum phải có ở từng bundle nên test kiểm cả `vi` lẫn `en`. Spike chạy tay: xoá `billing.invoice.not-found` khỏi `messages_vi` thì đỏ, thông báo nêu `thiếu key billing.invoice.not-found trong messages_vi`; trả lại thì xanh. Test chỉ kiểm enum: khoá chuỗi của `RemoteBillingException` chưa được kiểm.

<!-- block:KEYS-TEST -->
```java
@ParameterizedTest
@ValueSource(strings = {"vi", "en"})
void moiKeyCoTrongBundle(String lang) throws Exception {
  Properties bundle = new Properties();
  try (InputStream in = getClass().getResourceAsStream("/i18n/messages_" + lang + ".properties")) {
    bundle.load(new InputStreamReader(in, StandardCharsets.UTF_8));
  }
  for (BillingErrorKey k : BillingErrorKey.values()) {
    assertThat(bundle.getProperty(k.key())).as("thiếu key %s trong messages_%s", k.key(), lang).isNotBlank();
  }
}
```

`exceptionPhaiCoKey` (`structure/rules/java-spring/CrossCuttingArchitectureTest.java`) bắt lớp `RuntimeException` trong `..domain..`, `..application..`, `..entity..`, `..usecase..` không kế thừa lớp tên đơn `KeyedException`. Spike: fixture `PlainBusinessException` bị bắt, khung tuân thủ xanh. Rule không bắt exception kiểm tra (`extends Exception`) và exception ở `infrastructure`, `webapi`, `adapter`, `framework`; nó cũng không so gói của `KeyedException`.

`[Unverified]` Profile eGov của template Java dùng `platform-exception` (base exception và error code); thư viện không có trong repo nên chưa đọc. Giả định cần người dùng xác nhận: profile đó dùng base của platform thay `KeyedException`.

## Python

`[Unverified]` Mọi đoạn dưới đây chưa chạy: spike không có test Python (`not_run`).

`[Inference]` Tương đương Java: `DomainError(key, **params)` ở package `shared`, key khai bằng một `Enum` của BC ở `domain/exceptions`, catalog `i18n/vi.json` và `i18n/en.json` ánh xạ key sang câu có tham số tên `{id}`, `error_handler.py` ở web adapter (handler FastAPI) đọc `Accept-Language`, mặc định `vi` — do `backend-implement` lượt slice đầu dựng/ghi, `backend-init` không tạo. `CATALOG` là dict `{"vi": …, "en": …}` nạp từ hai file JSON lúc khởi động. Parse header chỉ lấy hai ký tự đầu, không xét `q`. Status 409 trong khối dưới chỉ là mặc định minh hoạ, cần ánh xạ theo từng loại `DomainError`. Test chống thiếu key bản Python tham số hoá theo `vi` và `en`, đọc từng file JSON và đòi mọi `value` của enum có trong đó.

<!-- block:PY-ERROR -->
```python
class DomainError(Exception):
    def __init__(self, key: str, **params: str):
        super().__init__(key)
        self.key, self.params = key, params

@app.exception_handler(DomainError)
async def on_domain_error(request: Request, exc: DomainError) -> JSONResponse:
    lang = request.headers.get("Accept-Language", "vi")[:2]
    catalog = CATALOG.get(lang, CATALOG["vi"])
    message = catalog[exc.key].format(**exc.params)
    return JSONResponse(status_code=409, content={"code": exc.key, "message": message})
```
