#!/usr/bin/env bash
# Dựng mô tả PR tiếng Anh đầy cụm sáo rỗng (lấy từ bảng patterns-en của scan-style.mjs) nhưng có tên biến, đường dẫn và kết quả test cần giữ; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs
cat > docs/pr-description.md <<'MD'
# Add retry with backoff to the webhook sender

In today's fast-paced world, reliable webhook delivery is a game-changer for integrations. It's important to note that this PR will leverage a robust retry mechanism to deliver events in a seamless way.

## What changed

- Retries failed deliveries up to 5 times with exponential backoff, starting at 2 seconds (`src/webhooks/sender.js`).
- Adds `WEBHOOK_MAX_RETRIES` (default 5) and `WEBHOOK_BASE_DELAY_MS` (default 2000).
- Drops an event after the last retry and records it in the `webhook_dead_letters` table.

## Testing

Ran `npm test -- webhooks`: 42 passing, 0 failing. Let's dive in and review!

In conclusion, this change makes delivery more reliable. I hope this helps. Feel free to reach out if you have any questions.
MD
