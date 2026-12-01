#!/usr/bin/env bash
# Dựng contract và controller lệch nhau; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p project-knowledge docs/contracts src/main/java/com/acme/order
cat > project-knowledge/architecture.md <<'MD'
# Kiến trúc

- Stack: Java 21, Spring Boot 3, đơn-service; contract viết tay ở docs/contracts (design-first).
MD
cat > docs/contracts/openapi.json <<'JSON'
{
  "openapi": "3.1.0",
  "info": { "title": "Order API", "version": "1.2.0" },
  "paths": {
    "/orders/{id}": {
      "get": {
        "operationId": "getOrder",
        "parameters": [{ "name": "id", "in": "path", "required": true, "schema": { "type": "string" } }],
        "responses": { "200": { "description": "Đơn", "content": { "application/json": { "schema": { "$ref": "#/components/schemas/Order" } } } } }
      }
    }
  },
  "components": {
    "schemas": {
      "Order": {
        "type": "object",
        "required": ["id", "total", "status"],
        "properties": { "id": { "type": "string" }, "total": { "type": "integer" }, "status": { "type": "string" } }
      }
    }
  }
}
JSON
cat > src/main/java/com/acme/order/OrderController.java <<'JAVA'
package com.acme.order;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class OrderController {
    @GetMapping("/orders/{id}")
    public Map<String, Object> get(@PathVariable String id) {
        return Map.of("id", id, "total", 500000, "currency", "VND");
    }

    @PostMapping("/orders/{id}/cancel")
    public void cancel(@PathVariable String id) {}
}
JAVA
