// Nội dung `aip permissions help`: thuần, trả mảng dòng để test kiểm độ rộng và chạy thử từng ví dụ.
import { MODE_DEFS } from './mode.mjs';

export function permissionsHelp({ dir = 'E:/Work/DAPS' } = {}) {
  return [
    'aip permissions help — cấu hình quyền của aip',
    '',
    '3 CHẾ ĐỘ',
    `  guarded: ${MODE_DEFS.guarded}`,
    `  confined: ${MODE_DEFS.confined}`,
    `  open: ${MODE_DEFS.open}`,
    '  confined/open chỉ có hiệu lực khi phiên chạy bypassPermissions.',
    '',
    '3 TẦNG (khoá đơn: tầng dưới thắng; khoá danh sách: gộp)',
    '  global   ~/.claude/aip-gate.json         mcpDeny, allowEnvFiles… (không có mode)',
    '     ↓',
    `  scope    scopes["${dir}"]   mode, allowEnvFiles… cho cả cây thư mục`,
    '     ↓',
    '  project  <repo>/.claude/aip-gate.json    ghi đè scope (khoá nới quyền: chỉ khi git không theo dõi)',
    '',
    `VÍ DỤ (thay ${dir} bằng thư mục của bạn)`,
    `  1. Cả workspace nhiều repo, full quyền:   aip mode open --scope ${dir}`,
    '  2. Một project confined, chặn push nhánh gốc:  aip mode confined          (chạy ở gốc repo)',
    `  3. Cho đọc .env trong một thư mục:        aip permissions env on --scope ${dir}/be-iam`,
    '  4. Xem gate hiệu lực:                     aip permissions status     aip mode scopes',
    '',
    'KIỂM TRA / QUAY VỀ',
    '  aip mode status [--scope <dir>]    chế độ hiện tại và nguồn của nó',
    '  aip mode guarded [--scope <dir>]   về hỏi như mặc định (scope: ghi guarded tường minh)',
    '  aip mode unset --scope <dir>       gỡ hẳn scope khỏi file global',
    '  --dry-run xem trước thay đổi, không ghi; --yes cần khi scope là thư mục home hoặc gốc ổ đĩa.',
  ];
}
