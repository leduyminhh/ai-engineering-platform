#!/usr/bin/env bash
# Dựng project Spring Boot 2.7 dùng application.properties; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src/main/resources
cat > pom.xml <<'XML'
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>2.7.18</version>
  </parent>
  <groupId>com.acme</groupId>
  <artifactId>billing</artifactId>
  <version>0.1.0</version>
  <dependencies>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
  </dependencies>
</project>
XML
cat > src/main/resources/application.properties <<'PROP'
server.port=8080
spring.datasource.url=${DATABASE_URL}
spring.datasource.password=${DB_PASSWORD}
app.jwt-secret=${JWT_SECRET}
logging.level.root=${LOG_LEVEL}
PROP
