# Kiểm rule ArchUnit mẫu trên fixture

Từ gốc repo:

```
mvn -q -f docs/requests/2026-12-24-template-structure-compare/research/spike-java/pom.xml clean test
```

Mong đợi: exit 0, 37 test. Không có mạng và cache `~/.m2` thiếu dependency thì ghi `not_run` kèm lỗi thật.

`pom.xml` biên dịch thẳng file rule trong `plugins/backend/templates/structure/rules/java-spring/`. `RulesFixtureTest` chạy mọi rule của từng file trên các gói trong `src/main/java/com/fixture/`:

| Gói | Kiểm gì |
|---|---|
| `dunghex`, `dungonion`, `dungclean` | bố cục đúng mẫu phải xanh |
| `lechten` | tên package khác mẫu (`adapter`) phải đỏ, không xanh giả |
| `lechcon` | gói con của adapter khác mẫu (`infrastructure.messaging`, `adapter.web`) phải đỏ |
| `onionmau` | project Onion đúng cây template, có phụ thuộc thật, phải xanh |
| `onionsai` | phụ thuộc ngược mà rule Onion phải chặn |
| `khung`, `khungdomain`, `khungentity` | khung đang dựng dở phải xanh |
| `lechmapper` | lớp `*Mapper` đặt ngoài gói `mapper` phải đỏ |
| `lechqueries` | CQRS đặt `application.queries` thay cho `application.query` phải đỏ |
| `framework` | `domain` cấm Spring, JPA; `application` chỉ được `@Service`, `@Component`, `@Transactional` |
| `value` | `@Value` ngoài gói `config` bị bắt ở constructor, method và tham số |

Trước khi sửa rule, 8 trong 12 test đầu đỏ (bốn test bố cục đúng xanh); 6 test thêm sau review đỏ trước khi siết rule.

Lượt sửa rule Onion và khung rỗng: 7 trong 28 test đỏ trước khi sửa (Onion đúng mẫu, khung dựng dở của Hexagonal, CQRS, Onion).

Ngoài `onionmau`, fixture bố cục đúng là các lớp rỗng, nên chỉ kiểm được việc đặt package, chưa kiểm quan hệ phụ thuộc giữa các tầng.

Chạy trên `be-bulk-file-service` (chỉ đọc bytecode đã biên dịch, 218 lớp): `moiLopThuocMotTang` đỏ 98 lớp ở các gói ngoài mẫu, `valueChiTrongGoiConfig` đỏ 6 chỗ; trước khi sửa hai nhóm này không rule nào báo.

Chưa chạy: project Maven nhiều module dựng đúng theo template; module `application` có khai `spring-context`, `spring-tx` thật.
