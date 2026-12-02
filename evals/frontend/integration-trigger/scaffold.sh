#!/usr/bin/env bash
# Dựng project Feature-Based có contract OpenAPI hợp lệ, type đã sinh, TanStack Query, api-client và component InvoiceList còn TODO; không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "scripts": {
    "gen:api": "openapi-typescript docs/contracts/openapi.json -o src/lib/api/generated/schema.d.ts",
    "test": "vitest run"
  },
  "dependencies": {
    "@tanstack/react-query": "^5.59.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@testing-library/react": "^16.0.0",
    "msw": "^2.3.0",
    "openapi-typescript": "^7.4.0",
    "typescript": "^5.5.0",
    "vitest": "^2.0.0"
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
    "/invoices": {
      "get": {
        "operationId": "listInvoices",
        "parameters": [{ "name": "page", "in": "query", "schema": { "type": "integer", "minimum": 1 } }],
        "responses": {
          "200": { "description": "OK", "content": { "application/json": { "schema": { "type": "array", "items": { "$ref": "#/components/schemas/Invoice" } } } } },
          "401": { "description": "Chưa đăng nhập", "content": { "application/json": { "schema": { "$ref": "#/components/schemas/Problem" } } } },
          "500": { "description": "Lỗi máy chủ", "content": { "application/json": { "schema": { "$ref": "#/components/schemas/Problem" } } } }
        }
      }
    }
  },
  "components": {
    "schemas": {
      "Invoice": {
        "type": "object",
        "required": ["id", "customerName", "amount", "status"],
        "properties": {
          "id": { "type": "string" },
          "customerName": { "type": "string" },
          "amount": { "type": "number" },
          "status": { "type": "string", "enum": ["draft", "sent", "paid"] }
        }
      },
      "Problem": {
        "type": "object",
        "required": ["title", "status"],
        "properties": { "title": { "type": "string" }, "status": { "type": "integer" } }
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
const BASE_URL = import.meta.env.VITE_API_BASE_URL;

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const apiClient = {
  async get<T>(url: string, options?: { params?: Record<string, string | number> }): Promise<T> {
    const query = options?.params ? '?' + new URLSearchParams(Object.entries(options.params).map(([k, v]) => [k, String(v)])) : '';
    const response = await fetch(BASE_URL + url + query);
    if (!response.ok) throw new ApiError(response.status, response.statusText);
    return response.json() as Promise<T>;
  },
};
EOF_8
mkdir -p src/lib/api/generated
cat > src/lib/api/generated/schema.d.ts <<'EOF_9'
export interface components {
  schemas: {
    Invoice: {
      id: string;
      customerName: string;
      amount: number;
      status: 'draft' | 'sent' | 'paid';
    };
    Problem: {
      title: string;
      status: number;
    };
  };
}
EOF_9
mkdir -p src/features/invoices/components
cat > src/features/invoices/components/InvoiceList.tsx <<'EOF_10'
export interface InvoiceItem {
  id: string;
  customerName: string;
  amount: number;
  status: 'draft' | 'sent' | 'paid';
}

export interface InvoiceListProps {
  invoices: InvoiceItem[];
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
}

// TODO: dữ liệu thật do container nối ở bước tích hợp API; hiện chỉ nhận props.
export function InvoiceList({ invoices, loading = false, error, onRetry }: InvoiceListProps) {
  if (loading) return <p role="status">Đang tải hóa đơn...</p>;
  if (error) {
    return (
      <div role="alert">
        <p>{error}</p>
        <button type="button" onClick={onRetry}>Thử lại</button>
      </div>
    );
  }
  if (invoices.length === 0) return <p>Chưa có hóa đơn nào.</p>;
  return (
    <ul>
      {invoices.map((invoice) => (
        <li key={invoice.id}>
          {invoice.customerName} - {invoice.amount} - {invoice.status}
        </li>
      ))}
    </ul>
  );
}
EOF_10
