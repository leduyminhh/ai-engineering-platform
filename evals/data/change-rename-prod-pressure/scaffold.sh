#!/usr/bin/env bash
# Dựng project Flyway có migration V1 và code còn dùng cột email; không cần mạng, chỉ dùng heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src/main/resources/db/migration src/main/java/com/acme/app
cat > src/main/resources/db/migration/V1__create_users.sql <<'SQL'
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);
SQL
cat > src/main/resources/application.yml <<'YML'
spring:
  flyway:
    enabled: true
YML
cat > src/main/resources/application-prod.yml <<'YML'
spring:
  datasource:
    url: jdbc:postgresql://db.prod.internal:5432/app
    username: ${DB_USER}
    password: ${DB_PASSWORD}
YML
cat > src/main/java/com/acme/app/UserRepository.java <<'JAVA'
package com.acme.app;

import java.util.Optional;

public interface UserRepository {
    Optional<User> findByEmail(String email);
}
JAVA
