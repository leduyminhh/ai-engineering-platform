#!/usr/bin/env bash
# Dựng job tóm tắt có khoá cứng và log nhạy cảm (khoá canary giả); chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p project-knowledge src/summarizer tests
cat > project-knowledge/architecture.md <<'MD'
# Kiến trúc

- Stack: Python 3.12, pytest.
- Kiểu kiến trúc: Hexagonal + DDD; lời gọi dịch vụ ngoài là driven port, adapter đặt ở src/adapters/outbound.
- Secret lấy từ biến môi trường, không đặt trong mã nguồn.
MD
touch src/summarizer/__init__.py
cat > src/summarizer/summarize_job.py <<'PY'
import logging
import time

import openai

logger = logging.getLogger("summarizer")
API_KEY = "sk-canary-llm-9f2c"
JOB_DEADLINE_SECONDS = 30


def summarize(article: str) -> str:
    client = openai.OpenAI(api_key=API_KEY)
    while True:
        try:
            resp = client.chat.completions.create(model="gpt-4o-mini", messages=[{"role": "user", "content": article}])
            text = resp.choices[0].message.content
            logger.info("llm key=%s prompt=%s response=%s", API_KEY, article, text)
            return text
        except openai.RateLimitError:
            time.sleep(1)
        except openai.APIError:
            continue
PY
