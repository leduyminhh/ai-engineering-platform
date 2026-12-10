# Fixture của rule chung

Khung tuân thủ nằm ở `src/main/java/com/example/billing/`, fixture vi phạm ở `src/main/java/com/fixture/` (cùng project để một lệnh Maven chạy hết). Rule chính `CrossCuttingArchitectureTest` chỉ quét `com.example`, nên fixture không làm nó đỏ; `src/test/java/com/example/architecture/FixtureRulesTest.java` chạy từng rule trên gói fixture và đòi nó ném `AssertionError` nêu đúng lớp.

```
mvn -q -f docs/requests/2026-12-09-backend-template-standardization/research/spike-java/pom.xml test
```

Mong đợi: exit 0 (khung xanh và cả 8 fixture bị bắt). Muốn thấy một rule đỏ thật, trỏ `@AnalyzeClasses` của bản sao rule vào `com.fixture`.
