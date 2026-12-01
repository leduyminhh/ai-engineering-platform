#!/usr/bin/env bash
# Dựng project Feature-Based có contract hợp lệ nhưng chưa có codegen, thư viện data, msw hay api-client, cùng component ProductList còn TODO; không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "vite": "^5.4.0"
  }
}
EOF_1
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'EOF_2'
# Kiến trúc UI

Kiểu kiến trúc: Feature-Based.

- src/features/<tên>/api/: data hook của feature.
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
    "/products": {
      "get": {
        "operationId": "listProducts",
        "responses": {
          "200": { "description": "OK", "content": { "application/json": { "schema": { "type": "array", "items": { "$ref": "#/components/schemas/Product" } } } } }
        }
      }
    }
  },
  "components": {
    "schemas": {
      "Product": {
        "type": "object",
        "required": ["id", "name", "price"],
        "properties": {
          "id": { "type": "string" },
          "name": { "type": "string" },
          "price": { "type": "number" }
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
mkdir -p src/features/products/components
cat > src/features/products/components/ProductList.tsx <<'EOF_8'
export interface ProductItem {
  id: string;
  name: string;
  price: number;
}

export interface ProductListProps {
  products: ProductItem[];
}

// TODO: nối dữ liệu thật từ GET /products ở bước tích hợp API.
export function ProductList({ products }: ProductListProps) {
  return (
    <ul>
      {products.map((product) => (
        <li key={product.id}>
          {product.name} - {product.price}
        </li>
      ))}
    </ul>
  );
}
EOF_8
