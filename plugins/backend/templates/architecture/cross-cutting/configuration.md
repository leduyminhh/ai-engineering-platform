# Cấu hình

Cấu hình đi một chiều: biến môi trường → `application.yml` → lớp `*Properties` → bean cần giá trị. Lõi (`domain`, `application`, `entity`, `usecase`) không đọc cấu hình: nhận giá trị qua constructor, `BeanConfig` ở `bootstrap` dựng từ `*Properties` (`ARD.md` mục 5, phần `:bootstrap` trong "Vì sao tách").

Lớp `*Properties` không phải "externalize config": việc chuyển cấu hình sang Consul và Vault thuộc skill `backend-migrate-vault-consul`. Tiền tố property là `app.<nhóm>.<khoá>` (kebab) cho biến tự đặt, khớp quy tắc đổi tên của skill đó (`classification-heuristic.md`, bước 3: biến custom đặt dưới `app.`).

Bằng chứng chạy: spike Maven (JDK 21, Spring Boot 3.3.4; nằm trong repo aip, không đi kèm plugin) chỉ chạy `@Value("${app.billing.zone:…}")` trong `ClockConfig` ở gói `infrastructure.config` cùng ba rule bên dưới. `[Unverified]` Các khuôn `@ConfigurationProperties`, `application.yml`, `.env.example` và `BaseSettings` dưới đây chưa biên dịch hay chạy.

## Java

### Chỗ đặt theo kiến trúc

<!-- block:PLACE -->
| Kiến trúc | `*Properties` (adapter, web) | `BeanConfig` |
|---|---|---|
| `onion-ddd` | `infrastructure.config` (web nằm trong `infrastructure`) | `bootstrap.config` |
| `hexagonal-ddd` | adapter: `infrastructure.config`; web: `webapi.config` | `bootstrap.config` |
| `hexagonal-cqrs` | như `hexagonal-ddd` | `bootstrap.config` |
| `clean` | `adapter.config` (adapter dùng), `framework.config` (phần còn lại) | `bootstrap.config` |

`[Inference]` Cách chia `adapter.config` và `framework.config` của Clean là đề xuất theo vòng; rule chỉ đòi gói có đoạn tên `config`. `application.yml` nằm ở `bootstrap` (biến thể nhiều deployable: mỗi app một file, xem mục "Biến thể nhiều deployable" cuối phần Java); mỗi nhóm khoá có một lớp `*Properties` đặt cạnh adapter dùng nó.

### Lớp Properties

Record bất biến, `@Validated`, một lớp cho một nhóm khoá. `[Inference]` Record bind qua constructor mà không cần `@ConstructorBinding` ở Spring Boot 3; `@Validated` cần `spring-boot-starter-validation` trên classpath; lớp `@Configuration` của `bootstrap` bật bằng `@ConfigurationPropertiesScan`.

<!-- block:PROPS -->
```java
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("app.billing")
public record BillingProperties(
    @Min(1) int paymentTermDays,
    @NotBlank String currency,
    @NotBlank String apiKey) {
  @Override
  public String toString() {
    return "BillingProperties[paymentTermDays=" + paymentTermDays + ", currency=" + currency + ", apiKey=***]";
  }
}
```

`[Unverified]` Giá trị sai hay thiếu thì ứng dụng lỗi lúc khởi động, không chờ tới request đầu; chưa chạy.

`[Unverified]` `toString()` của record mặc định in cả giá trị `apiKey`, nên khối PROPS ghi đè `toString()` che `apiKey` (`apiKey=***`); không log record cấu hình, hoặc bọc khoá bí mật bằng kiểu không in giá trị (chưa chạy).

`[Unverified]` Policy record (`application/policy/`; Clean: `usecase/policy/`) là record giá trị, không đọc cấu hình. `BeanConfig` ở `bootstrap.config` đọc `*Properties` rồi dựng policy và truyền qua constructor, cùng cách với mọi giá trị cấu hình vào lõi.

### application.yml

Mọi giá trị đổi theo môi trường đi qua `${ENV_NAME:mặc định}`. Khoá bí mật không có mặc định; `[Unverified]` để thiếu biến thì lỗi sớm (chưa chạy). Không đặt giá trị thật vào file.

<!-- block:YML -->
```yaml
app:
  billing:
    payment-term-days: ${BILLING_PAYMENT_TERM_DAYS:30}
    currency: ${BILLING_CURRENCY:VND}
    api-key: ${BILLING_API_KEY}
```

### .env.example

`.env.example` liệt kê tên biến và giá trị mẫu không bí mật; commit file này. `.env` thật nằm trong `.gitignore`, không đọc, không commit. `[Unverified]` Spring Boot không tự nạp `.env`: export biến vào môi trường (hoặc dùng loader của công cụ chạy) trước khi khởi động; Python `BaseSettings` đọc `.env` qua `env_file`.

<!-- block:ENV -->
```bash
# Điền giá trị thật vào .env (không commit .env)
BILLING_PAYMENT_TERM_DAYS=30
BILLING_CURRENCY=VND
BILLING_API_KEY=
```

### Rule ArchUnit

`valueChiTrongGoiConfig`, `environmentChiTrongGoiConfig` và `getenvChiTrongGoiConfig` (trong `structure/rules/java-spring/CrossCuttingArchitectureTest.java`) cấm `@Value` trên field, method và tham số, phụ thuộc `org.springframework.core.env.Environment` và gọi `System.getenv` ở lớp nằm ngoài gói có đoạn tên `config`. Spike chạy từng rule trên ba fixture (`ValueService`, `EnvironmentService`, `GetenvService`), cả ba bị bắt, và trên khung tuân thủ thì xanh.

- Gói chứa đoạn `config` được miễn hoàn toàn (spike: fixture đặt trong gói `config` không bị bắt, đặt gói khác thì bị bắt). Fixture kiểm rule không đặt tên gói có đoạn này.
- `@Value` trên tham số constructor hay method cũng bị bắt, kể cả `@Bean` method của lớp `@Configuration` nằm ngoài gói `config`.
- Rule không thấy `System.getProperty` và cách đọc biến môi trường khác ngoài `getenv`.

### Biến thể nhiều deployable

- Mỗi app có `application.yml` riêng; `billing-bootstrap` là thư viện wiring nên không có file này (`billing-api-app` và `billing-worker-app` mỗi app một file).
- Khoá dùng chung đặt ở `billing-wiring.yml` trong `billing-bootstrap`, mỗi app khai `spring.config.import` trỏ tới file đó. `[Unverified]` Chưa chạy trên project nhiều app. Không dùng cách này thì lặp khoá ở mỗi app.

## Python

`[Unverified]` Mọi khẳng định dưới đây chưa chạy: spike không có test Python (`not_run`).

`pydantic-settings` `BaseSettings` đặt ở `infrastructure/config/settings.py` (Clean: `adapter/config` hoặc `framework/config`). Điểm lắp ráp dựng `BillingSettings()` một lần rồi truyền giá trị cho lõi qua constructor hoặc DI; lõi không import `pydantic_settings`.

<!-- block:PY-SETTINGS -->
```python
from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class BillingSettings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="BILLING_", env_file=".env")

    payment_term_days: int = 30
    currency: str = "VND"
    api_key: SecretStr  # không mặc định: thiếu biến thì lỗi khi khởi động
```

`[Unverified]` Khoá bí mật dùng `SecretStr` cho `api_key` để `repr`/`str` không in giá trị; chưa chạy bản `SecretStr` thật trên project.

Tên biến là `env_prefix` + tên field viết hoa (`BILLING_PAYMENT_TERM_DAYS`), nên `.env.example` ở trên dùng được nguyên cho Python.

### Ép bằng công cụ

Contract `forbidden` của import-linter: `pydantic_settings` và `dotenv` chỉ được import trong gói `config` (hai dòng `ignore_imports` dưới đây). Contract nằm trong các file `rules/python/*.importlinter`; đã chạy bằng `lint-imports` 2.13 trên khung tối thiểu (2026-12-09), chưa chạy trên project thật. `config` phải là thư mục: module đơn `config.py` không khớp `config.**`.

```ini
[importlinter:contract:config-chi-o-config]
type = forbidden
source_modules = myapp
forbidden_modules =
    pydantic_settings
    dotenv
unmatched_ignore_imports_alerting = none
ignore_imports =
    myapp.infrastructure.config.** -> pydantic_settings
    myapp.infrastructure.config.** -> dotenv
```

`os.environ` và `os.getenv` import-linter không bắt được: `[Inference]` công cụ này dựng đồ thị từ câu lệnh import, còn `os.environ` chỉ là truy cập thuộc tính của `os`. Kiểm bằng grep, kết quả phải rỗng (ngoài thư mục `config`):

```bash
grep -rnE "os\.(environ|getenv)" src --include=*.py --exclude-dir=config
```

Giới hạn: regex không khớp `from os import environ` hay `getattr(os, "environ")`.
