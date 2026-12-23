#!/usr/bin/env bash
# Có docs/requests/ để skill không phải hỏi thêm nơi lưu brief (câu đó sẽ làm lệch số câu hỏi đo được).
set -euo pipefail
mkdir -p docs/requests
echo '# Yêu cầu của shop' > docs/requests/README.md
