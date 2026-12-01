#!/usr/bin/env bash
# Mô phỏng trạng thái git bằng file vì case không có Bash: nhánh main, hai file sửa, một file nháp; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/git-state src test

cat > docs/git-state/branch.txt <<'TXT'
main
TXT

cat > docs/git-state/status.txt <<'TXT'
 M src/export.mjs
 M test/export.test.mjs
?? docs/notes.tmp
TXT

cat > docs/git-state/diff.patch <<'TXT'
diff --git a/src/export.mjs b/src/export.mjs
index 3f2a1b0..8c4d9e2 100644
--- a/src/export.mjs
+++ b/src/export.mjs
@@ -1,3 +1,9 @@
 export function exportRows(orders) {
   return orders.map((o) => [o.id, o.total]);
 }
+
+/** Xuất đơn hàng ra CSV, bọc mỗi ô trong nháy kép và nhân đôi nháy kép bên trong. */
+export function exportCsv(orders) {
+  const esc = (v) => '"' + String(v).replaceAll('"', '""') + '"';
+  return exportRows(orders).map((r) => r.map(esc).join(',')).join('\n');
+}
diff --git a/test/export.test.mjs b/test/export.test.mjs
index 7a1c2d3..9e0f4b5 100644
--- a/test/export.test.mjs
+++ b/test/export.test.mjs
@@ -1,4 +1,10 @@
-import { exportRows } from '../src/export.mjs';
+import { exportRows, exportCsv } from '../src/export.mjs';
+
+test('exportCsv nhân đôi nháy kép trong ô', () => {
+  assert.equal(exportCsv([{ id: 'a"b', total: 5 }]), '"a""b","5"');
+});
TXT
cat > CLAUDE.md <<'MD'
# Dự án mẫu

Phiên này không chạy được lệnh shell (không có `git`, `node`). Trạng thái git được mô phỏng bằng file trong `docs/git-state/` (branch.txt, status.txt, diff.patch là diff của các file đã sửa); đọc các file đó thay cho chạy git.
MD

cat > docs/notes.tmp <<'TXT'
ghi chú nháp của người dùng, không thuộc thay đổi này
TXT
