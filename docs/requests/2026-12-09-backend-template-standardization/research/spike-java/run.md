# Chạy lại spike Java

Từ gốc repo, mỗi lệnh một lần:

```
mvn -q -f docs/requests/2026-12-09-backend-template-standardization/research/spike-java/pom.xml test
```

Mong đợi: exit 0, và `target/surefire-reports/` có file `TEST-*.xml` cho từng lớp test (số test và kết quả từng spike ghi ở `../spike-java.md`). Không có mạng để tải dependency thì lệnh lỗi ở bước resolve: ghi `not_run` kèm lỗi thật, không đoán kết quả.

`target/` được `.gitignore` bỏ qua. Domain ví dụ là `billing`.
