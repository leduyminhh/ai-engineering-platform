#!/usr/bin/env bash
# Dựng project Feature-Based có contract OpenAPI thiếu endpoint chi tiết đơn hàng và component OrderDetail còn TODO; không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "scripts": {
    "gen:api": "openapi-typescript docs/contracts/openapi.json -o src/lib/api/generated/schema.d.ts"
  },
  "dependencies": {
    "@tanstack/react-query": "^5.59.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "msw": "^2.3.0",
    "openapi-typescript": "^7.4.0",
    "typescript": "^5.5.0"
  }
}
EOF_1
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'EOF_2'
# Kiến trúc UI

Kiểu kiến trúc: Feature-Based.

- src/lib/api-client.ts: client HTTP gốc, mọi request đi qua đây.
- src/lib/api/generated/: type sinh từ contract OpenAPI.
- src/features/<tên>/api/: data hook (query, mutation) của feature.
- src/features/<tên>/components/: presentational và container (*-container.tsx).
- Presentational chỉ nhận props, không import hook, không gọi HTTP.
EOF_2
mkdir -p project-knowledge
cat > project-knowledge/code-convention.md <<'EOF_3'
# Code convention

- File component: PascalCase.tsx, một component một file.
- File test đặt cạnh file nguồn, tên <Tên>.test.tsx.
- Comment viết tiếng Việt có dấu, chỉ giải thích lý do.
EOF_3
mkdir -p project-knowledge
cat > project-knowledge/tech-stack.yml <<'EOF_4'
framework: react
language: typescript
architecture: feature-based
EOF_4
mkdir -p project-knowledge
cat > project-knowledge/ui-inventory.md <<'EOF_5'
# UI inventory

> Máy sinh bởi skill frontend-ui-inventory. Mục Ghi chú của team là của người viết; khi quét lại phải giữ nguyên.

- **Import gốc:** src/components/ui
- **Lib nền:** react
- **Ngày quét:** 2026-12-01
- **Commit quét:** a1b2c3d

## Component dùng chung

| Component | Import | Dùng khi | Variant/props chính | Thay cho | Số chỗ dùng |
|---|---|---|---|---|---|

## Token

- chưa có

## Pattern trạng thái

- Loading: chưa có
- Empty: chưa có
- Error: chưa có

## Cấm

- chưa có

## Rule lint đề xuất

- chưa có

## Ghi chú của team

<!-- Người viết ghi quy ước, ngoại lệ, lý do. Skill không sửa mục này. -->
EOF_5
mkdir -p docs/contracts
cat > docs/contracts/openapi.json <<'EOF_6'
{
  "openapi": "3.0.3",
  "info": { "title": "Shop API", "version": "1.0.0" },
  "paths": {
    "/orders": {
      "get": {
        "operationId": "listOrders",
        "responses": {
          "200": { "description": "OK", "content": { "application/json": { "schema": { "type": "array", "items": { "$ref": "#/components/schemas/OrderSummary" } } } } }
        }
      }
    }
  },
  "components": {
    "schemas": {
      "OrderSummary": {
        "type": "object",
        "required": ["id", "customerName", "total"],
        "properties": {
          "id": { "type": "string" },
          "customerName": { "type": "string" },
          "total": { "type": "number" }
        }
      }
    }
  }
}
EOF_6
mkdir -p docs/contracts
cat > docs/contracts/drift-report.md <<'EOF_7'
# Drift check contract

Lần kiểm gần nhất: 2026-11-30 bởi backend-api-contract.
Kết quả: không drift giữa docs/contracts/openapi.json và code backend.
EOF_7
mkdir -p src/lib
cat > src/lib/api-client.ts <<'EOF_8'
export const apiClient = {
  async get<T>(url: string): Promise<T> {
    const response = await fetch(import.meta.env.VITE_API_BASE_URL + url);
    return response.json() as Promise<T>;
  },
};
EOF_8
mkdir -p src/features/orders/components
cat > src/features/orders/components/OrderDetail.tsx <<'EOF_9'
export interface OrderLine {
  sku: string;
  quantity: number;
}

export interface OrderDetailProps {
  customerName: string;
  shippingAddress: string;
  lines: OrderLine[];
}

// TODO: nối GET /orders/{id} để lấy customerName, shippingAddress và lines.
export function OrderDetail({ customerName, shippingAddress, lines }: OrderDetailProps) {
  return (
    <section>
      <h2>{customerName}</h2>
      <p>{shippingAddress}</p>
      <ul>
        {lines.map((line) => (
          <li key={line.sku}>
            {line.sku} x {line.quantity}
          </li>
        ))}
      </ul>
    </section>
  );
}
EOF_9
