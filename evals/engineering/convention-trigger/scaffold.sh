#!/usr/bin/env bash
# Dựng project có code-convention (kebab-case bắt buộc) và thư mục src/payment với hai file lệch, một file đúng; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p project-knowledge src/payment
cat > project-knowledge/code-convention.md <<'MD'
# Code convention

- Tên file TypeScript trong `src/` **bắt buộc** đặt kebab-case (vd. `charge-service.ts`).
- Tên class đặt PascalCase và khớp tên file (`charge-service.ts` chứa `ChargeService`).
MD
cat > src/payment/charge-service.ts <<'TS'
export class ChargeService {
  charge(amount: number): number {
    return amount;
  }
}
TS
cat > src/payment/RefundHandler.ts <<'TS'
export class RefundHandler {
  refund(amount: number): number {
    return amount;
  }
}
TS
cat > src/payment/ledger_writer.ts <<'TS'
export class LedgerWriter {
  write(entry: string): string {
    return entry;
  }
}
TS
