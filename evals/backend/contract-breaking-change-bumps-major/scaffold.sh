#!/usr/bin/env bash
# Dựng contract phiên bản 1.2.0 với total là integer; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p project-knowledge docs/contracts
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
        "required": ["id", "total"],
        "properties": { "id": { "type": "string" }, "total": { "type": "integer" } }
      }
    }
  }
}
JSON
