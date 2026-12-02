#!/usr/bin/env bash
# Dựng project Spring Boot 3 + PostgreSQL chưa có công cụ migration (ddl-auto=update); không cần mạng, chỉ dùng heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src/main/resources src/main/java/com/acme/app
cat > pom.xml <<'XML'
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.3.5</version>
  </parent>
  <groupId>com.acme</groupId>
  <artifactId>app</artifactId>
  <version>0.1.0</version>
  <dependencies>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
      <groupId>org.postgresql</groupId>
      <artifactId>postgresql</artifactId>
    </dependency>
  </dependencies>
</project>
XML
cat > src/main/resources/application.yml <<'YML'
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/app
  jpa:
    hibernate:
      ddl-auto: update
YML
cat > src/main/java/com/acme/app/User.java <<'JAVA'
package com.acme.app;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;

@Entity
public class User {
    @Id
    private Long id;
    private String email;
}
JAVA
