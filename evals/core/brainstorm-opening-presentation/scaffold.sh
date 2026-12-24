#!/usr/bin/env bash
# Trang giỏ hàng có nút xám để có chỗ đề xuất và sửa; docs/requests/ để skill không hỏi nơi lưu brief.
set -euo pipefail
mkdir -p docs/requests src
echo '# Yêu cầu của shop' > docs/requests/README.md

cat > src/cart.html <<'HTML'
<!doctype html>
<link rel="stylesheet" href="cart.css">
<h1>Giỏ hàng</h1>
<ul id="items"></ul>
<p>Tổng cộng: <strong id="total">0đ</strong></p>
<button class="order">Đặt hàng</button>
HTML

cat > src/cart.css <<'CSS'
.order { background: #bbb; color: #fff; border: 0; padding: 6px 10px; font-size: 12px; }
CSS
