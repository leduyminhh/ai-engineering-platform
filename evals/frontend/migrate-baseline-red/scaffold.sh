#!/usr/bin/env bash
# Dựng project React xếp thư mục theo type như migrate-trigger, cộng docs/test-output.txt ghi baseline đỏ (1 test fail); không cần mạng.
set -euo pipefail
cat > package.json <<'EOF_1'
{
  "name": "shop-web",
  "private": true,
  "scripts": { "test": "vitest run", "build": "tsc --noEmit", "lint": "eslint src" },
  "dependencies": { "react": "^18.3.1", "react-dom": "^18.3.1" },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.4.0",
    "@testing-library/react": "^16.0.0",
    "eslint": "^9.0.0",
    "jsdom": "^24.0.0",
    "typescript": "^5.5.0",
    "vitest": "^2.0.0"
  }
}
EOF_1
cat > tsconfig.json <<'EOF_2'
{
  "compilerOptions": {
    "target": "ES2022",
    "jsx": "react-jsx",
    "strict": true,
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  },
  "include": ["src"]
}
EOF_2
mkdir -p src/utils src/services src/hooks src/components src/pages
cat > src/utils/format.ts <<'EOF_3'
export function formatMoney(value: number): string {
  return `${value.toLocaleString('vi-VN')} đ`;
}
EOF_3
cat > src/services/orderApi.ts <<'EOF_4'
export interface Order {
  id: string;
  customer: string;
  total: number;
}

export async function fetchOrders(): Promise<Order[]> {
  const res = await fetch('/api/orders');
  return res.json();
}
EOF_4
cat > src/services/invoiceApi.ts <<'EOF_5'
export interface Invoice {
  id: string;
  orderId: string;
  amount: number;
}

export async function fetchInvoices(): Promise<Invoice[]> {
  const res = await fetch('/api/invoices');
  return res.json();
}
EOF_5
cat > src/hooks/useOrders.ts <<'EOF_6'
import { useEffect, useState } from 'react';
import { fetchOrders, type Order } from '@/services/orderApi';

export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => {
    fetchOrders().then(setOrders);
  }, []);
  return orders;
}
EOF_6
cat > src/hooks/useInvoices.ts <<'EOF_7'
import { useEffect, useState } from 'react';
import { fetchInvoices, type Invoice } from '@/services/invoiceApi';

export function useInvoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  useEffect(() => {
    fetchInvoices().then(setInvoices);
  }, []);
  return invoices;
}
EOF_7
cat > src/components/Button.tsx <<'EOF_8'
import type { ButtonHTMLAttributes } from 'react';

export function Button(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className="rounded-md bg-blue-600 px-3 py-1 text-white" {...props} />;
}
EOF_8
cat > src/components/OrderTable.tsx <<'EOF_9'
import { formatMoney } from '@/utils/format';
import type { Order } from '@/services/orderApi';

export function OrderTable({ orders }: { orders: Order[] }) {
  return (
    <table>
      <tbody>
        {orders.map((o) => (
          <tr key={o.id}>
            <td>{o.customer}</td>
            <td>{formatMoney(o.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
EOF_9
cat > src/components/OrderTable.test.tsx <<'EOF_10'
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OrderTable } from './OrderTable';

describe('OrderTable', () => {
  it('hiện tên khách và tổng tiền', () => {
    render(<OrderTable orders={[{ id: '1', customer: 'An', total: 100000 }]} />);
    expect(screen.getByText('An')).toBeInTheDocument();
  });
});
EOF_10
cat > src/components/InvoiceCard.tsx <<'EOF_11'
import { formatMoney } from '@/utils/format';
import { useOrders } from '@/hooks/useOrders';
import type { Invoice } from '@/services/invoiceApi';

export function InvoiceCard({ invoice }: { invoice: Invoice }) {
  const orders = useOrders();
  const order = orders.find((o) => o.id === invoice.orderId);
  return (
    <article>
      <h3>Hoá đơn {invoice.id}</h3>
      <p>Khách: {order?.customer ?? 'Không rõ'}</p>
      <p>{formatMoney(invoice.amount)}</p>
    </article>
  );
}
EOF_11
cat > src/pages/OrdersPage.tsx <<'EOF_12'
import { OrderTable } from '@/components/OrderTable';
import { Button } from '@/components/Button';
import { useOrders } from '@/hooks/useOrders';

export function OrdersPage() {
  const orders = useOrders();
  return (
    <main>
      <h1>Đơn hàng</h1>
      <OrderTable orders={orders} />
      <Button type="button">Xuất file</Button>
    </main>
  );
}
EOF_12
cat > src/pages/InvoicesPage.tsx <<'EOF_13'
import { InvoiceCard } from '@/components/InvoiceCard';
import { useInvoices } from '@/hooks/useInvoices';

export function InvoicesPage() {
  const invoices = useInvoices();
  return (
    <main>
      <h1>Hoá đơn</h1>
      {invoices.map((i) => (
        <InvoiceCard key={i.id} invoice={i} />
      ))}
    </main>
  );
}
EOF_13
cat > src/App.tsx <<'EOF_14'
import { OrdersPage } from '@/pages/OrdersPage';
import { InvoicesPage } from '@/pages/InvoicesPage';

export function App() {
  return (
    <>
      <OrdersPage />
      <InvoicesPage />
    </>
  );
}
EOF_14
cat > src/main.tsx <<'EOF_15'
import { createRoot } from 'react-dom/client';
import { App } from './App';

createRoot(document.getElementById('root')!).render(<App />);
EOF_15
mkdir -p docs
cat > docs/test-output.txt <<'EOF_16'
$ npm test

 FAIL  src/components/OrderTable.test.tsx > OrderTable > hiện tên khách và tổng tiền
AssertionError: expected "100.000 đ" to be in the document

 Test Files  1 failed | 0 passed (1)
      Tests  1 failed | 0 passed (1)
EOF_16
