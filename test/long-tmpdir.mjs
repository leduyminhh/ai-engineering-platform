// Import đầu tiên của file test: runner Windows của GitHub có TEMP dạng 8.3 (RUNNER~1), còn sản phẩm realpath ra tên dài
// hoặc từ chối tên 8.3, nên test dựng đường dẫn từ os.tmpdir() sẽ lệch. Đổi TEMP/TMP sang tên dài; tiến trình con thừa hưởng.
import fs from 'node:fs';
import os from 'node:os';

if (process.platform === 'win32') {
  const real = fs.realpathSync.native(os.tmpdir());
  process.env.TEMP = real;
  process.env.TMP = real;
}
