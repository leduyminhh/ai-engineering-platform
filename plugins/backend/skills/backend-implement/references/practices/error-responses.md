# Lỗi validation và body hỏng: một khuôn trả lỗi

Reference cho slice có input từ client. Đọc cùng [slice-workflow.md](../slice-workflow.md), [checklist.md](../checklist.md) và `exceptions-i18n.md` (quy ước exception theo key). `[Unverified]` Mọi mẫu mã và test dưới đây chưa chạy; chữ ký method đối chiếu với tài liệu được link, phải biên dịch và test lại theo phiên bản thật của project.

## Mục lục

- Quy tắc
- Key và bundle
- Java: một handler
- Python: FastAPI
- Test

## Quy tắc

- Body lỗi là `{code, message, traceId}`; lỗi theo trường thêm `errors[] {field, code, message}`. `code` trong `errors[]` là tên constraint (Java) hoặc `type` của Pydantic (Python).
- Sai ràng buộc: `common.request.invalid`. Không đọc được body: `common.request.unreadable`.
- Status giữ mặc định của framework (Spring 400, FastAPI 422) trừ khi contract nói khác.
- Không trả giá trị bị từ chối (`rejectedValue`, `input`) hay message của parser: chúng có thể chứa secret hoặc tên lớp nội bộ.
- Mẫu chỉ gộp hai loại lỗi này. Java: 405, 415, thiếu tham số và sai kiểu tham số (type mismatch) giữ body mặc định của lớp cha ([Error Responses](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-rest-exceptions.html)).
- FastAPI: thiếu hoặc sai kiểu tham số cũng là `RequestValidationError` ([Handling errors](https://fastapi.tiangolo.com/tutorial/handling-errors/)) nên thành `common.request.invalid`; 401, 404, 405 từ `HTTPException` giữ body mặc định.
- Project theo `openapi-first.md` của skill `backend-api-contract` (mọi 4xx `$ref` `ApiError`) phải gộp các mã còn lại: Java override `handleExceptionInternal`, Python đổi nhánh cuối của `on_http_error`. `[Unverified]` 401/403 của Spring Security trả từ filter nên không qua handler này.

## Key và bundle

Hai key nằm trong một enum ở `shared` để test thiếu key phủ được. Python khai cùng hai key trong `Enum` ở `shared` và trong `i18n/vi.json`, `i18n/en.json`.

```java
public enum RequestErrorKey implements ErrorKey {
  INVALID("common.request.invalid"),
  UNREADABLE("common.request.unreadable");
  private final String key;
  RequestErrorKey(String key) { this.key = key; }
  @Override public String key() { return key; }
}
```

```properties
# i18n/messages_vi.properties
common.request.invalid=Dữ liệu gửi lên không hợp lệ.
common.request.unreadable=Không đọc được nội dung yêu cầu.
NotBlank=Trường này không được để trống.
# i18n/messages_en.properties
common.request.invalid=The request is invalid.
common.request.unreadable=The request body could not be read.
NotBlank=This field must not be blank.
```

`errors[].message` dịch theo key riêng của từng lỗi:

- Java: `MessageSource` thử `NotBlank.<object>.<field>`, `NotBlank.<field>`, `NotBlank.<kiểu>` rồi `NotBlank` ([DefaultMessageCodesResolver](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/validation/DefaultMessageCodesResolver.html)). `[Unverified]` Không có key nào thì ra message mặc định của validator; lỗi trên tham số sinh dãy mã khác nhưng vẫn kết thúc bằng tên constraint, nên key `NotBlank` phủ cả hai.
- Python: `error_body` tra `validation.<type>` trong catalog, không có thì giữ `msg` của Pydantic ([danh sách type](https://pydantic.dev/docs/validation/latest/errors/validation_errors/)). Ví dụ `i18n/vi.json`: `"validation.missing": "Trường này là bắt buộc."`

## Java: một handler

Chính `ApiExceptionHandler` kế thừa [`ResponseEntityExceptionHandler`](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/web/servlet/mvc/method/annotation/ResponseEntityExceptionHandler.html); không thêm lớp advice thứ hai. Override method của lớp cha, không khai `@ExceptionHandler` riêng cho ba exception này.

```java
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {
  private final MessageSource messages;
  public ApiExceptionHandler(MessageSource messages) { this.messages = messages; }

  // onKeyed giữ nguyên như khối HANDLER của exceptions-i18n.md.

  @Override
  protected ResponseEntity<Object> handleMethodArgumentNotValid(
      MethodArgumentNotValidException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
    var errors = ex.getBindingResult().getAllErrors().stream().map(this::fieldItem).toList();
    return reply(status, RequestErrorKey.INVALID, errors);
  }

  @Override
  protected ResponseEntity<Object> handleHandlerMethodValidationException(
      HandlerMethodValidationException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
    if (ex.isForReturnValue()) { // lỗi của server, không phải của request
      return super.handleHandlerMethodValidationException(ex, headers, status, request);
    }
    var errors = new ArrayList<Map<String, String>>();
    ex.getBeanResults().forEach(r -> r.getAllErrors().forEach(e -> errors.add(fieldItem(e))));
    ex.getValueResults().forEach(r -> r.getResolvableErrors()
        .forEach(e -> errors.add(item(r.getMethodParameter().getParameterName(), e))));
    return reply(status, RequestErrorKey.INVALID, errors);
  }

  @Override
  protected ResponseEntity<Object> handleHttpMessageNotReadable(
      HttpMessageNotReadableException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
    return reply(status, RequestErrorKey.UNREADABLE, List.of());
  }

  private Map<String, String> fieldItem(ObjectError e) {
    return item(e instanceof FieldError f ? f.getField() : e.getObjectName(), e);
  }

  private Map<String, String> item(String field, MessageSourceResolvable e) {
    String[] codes = e.getCodes(); // mã cuối là tên constraint, vd NotBlank
    return Map.of("field", field, "code", codes[codes.length - 1],
        "message", messages.getMessage(e, LocaleContextHolder.getLocale()));
  }

  private ResponseEntity<Object> reply(HttpStatusCode status, ErrorKey key, List<Map<String, String>> errors) {
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("code", key.key());
    body.put("message", messages.getMessage(key.key(), null, LocaleContextHolder.getLocale()));
    if (MDC.get("traceId") != null) body.put("traceId", MDC.get("traceId"));
    if (!errors.isEmpty()) body.put("errors", errors);
    return ResponseEntity.status(status).body(body);
  }
}
```

- `HandlerMethodValidationException` xuất hiện khi constraint đặt thẳng trên tham số; `@Validated` ở mức lớp controller chuyển sang proxy AOP và handler trên không bắt, nên bỏ nó ([Spring MVC validation](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-validation.html)).
- `handleHandlerMethodValidationException` có từ Spring Framework 6.1 (javadoc ở trên), tức [Spring Boot 3.2](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-3.2-Release-Notes) trở lên; project cũ hơn thì bỏ override này.
- `@Valid` cần một bản cài Bean Validation trên classpath, thường qua `spring-boot-starter-validation` ([Spring Boot Validation](https://docs.spring.io/spring-boot/reference/io/validation.html)); project chưa có thì báo người dùng trước khi thêm.

## Python: FastAPI

Đăng ký handler cho `RequestValidationError` và `StarletteHTTPException` ([Handling errors](https://fastapi.tiangolo.com/tutorial/handling-errors/)) trong `error_handler.py`. FastAPI chỉ chuyển lỗi giải mã JSON thành `RequestValidationError` (`type` là `json_invalid`); lỗi đọc body khác thành `HTTPException` 400 ([mã nguồn routing](https://github.com/fastapi/fastapi/blob/master/fastapi/routing.py)).

```python
def error_body(request: Request, status: int, key: str, errors: list | None = None) -> JSONResponse:
    catalog = CATALOG.get(request.headers.get("Accept-Language", "vi")[:2], CATALOG["vi"])
    body = {"code": key, "message": catalog[key]}
    if trace_id := getattr(request.state, "trace_id", None):
        body["traceId"] = trace_id
    if errors:
        body["errors"] = [{**e, "message": catalog.get(f"validation.{e['code']}", e["message"])} for e in errors]
    return JSONResponse(status_code=status, content=body)

@app.exception_handler(RequestValidationError)
async def on_validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    if any(e["type"] == "json_invalid" for e in exc.errors()):
        return error_body(request, 422, "common.request.unreadable")
    errors = [{"field": ".".join(map(str, e["loc"][1:])), "code": e["type"], "message": e["msg"]}
              for e in exc.errors()]
    return error_body(request, 422, "common.request.invalid", errors)

@app.exception_handler(StarletteHTTPException)
async def on_http_error(request: Request, exc: StarletteHTTPException):
    if exc.status_code == 400 and exc.detail == "There was an error parsing the body":
        return error_body(request, 400, "common.request.unreadable")
    return await http_exception_handler(request, exc)  # từ fastapi.exception_handlers
```

`[Unverified]` Chuỗi `detail` là chi tiết nội bộ của FastAPI, có thể đổi theo phiên bản; test một body không giải mã được (ví dụ byte không phải UTF-8) để bắt thay đổi này. `HTTPException` 400 khác đi handler mặc định.

## Test

Test thiếu key (khối `KEYS-TEST` và bản Python) thêm vòng lặp qua `RequestErrorKey`.

```java
@WebMvcTest(InvoiceController.class) // use case của controller khai bằng @MockBean
@Import(LocaleConfig.class)
class RequestErrorTest {
  @Autowired MockMvc mvc;

  @Test
  void saiRangBuocCoErrorsTheoTruong() throws Exception {
    mvc.perform(post("/invoices").contentType(MediaType.APPLICATION_JSON).content("{\"customerId\":\"\"}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("common.request.invalid"))
        .andExpect(jsonPath("$.errors[0].field").value("customerId"));
  }

  @Test
  void thamSoSaiCungKhuon() throws Exception { // GET có @Min(1) trên size
    mvc.perform(get("/invoices").param("size", "0"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.errors[0].field").value("size"));
  }

  @Test
  void jsonHongCungKhuon() throws Exception {
    mvc.perform(post("/invoices").contentType(MediaType.APPLICATION_JSON).content("{\"customerId\":"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("common.request.unreadable"));
  }
}
```

```python
@pytest.mark.parametrize(("body", "code"), [
    ('{"customer_id": ""}', "common.request.invalid"),
    ('{"customer_id":', "common.request.unreadable"),
])
def test_loi_bien_cung_khuon(client: TestClient, body: str, code: str) -> None:
    res = client.post("/invoices", content=body, headers={"Content-Type": "application/json"})
    assert res.status_code == 422
    assert res.json()["code"] == code
```
