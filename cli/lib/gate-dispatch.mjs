// Điều phối `aip mode` và `aip permissions`: kiểm cờ và lệnh con rồi chuyển tới lớp xử lý; tách khỏi index.mjs để test qua seam `globalFile`.
import { runMode, modeRoot, MODE_ARGS } from './mode.mjs';
import { runPermissions, PERMISSIONS_USAGE } from './permissions-cli.mjs';
import { runScopeSet, runScopeUnset, runScopeStatus, runScopes } from './scope-cli.mjs';
import { permissionsHelp } from './permissions-help.mjs';
import { globalGateFile } from '../../core/hooks/scripts/gate-file.mjs';

// Tên cũ ask/full chỉ còn nhận ở project; scope luôn ghi tên mới.
const SCOPE_MODES = ['guarded', 'confined', 'open'];
const MODE_USAGE = 'Cách dùng: aip mode guarded|confined|open|status (project) | aip mode guarded|confined|open|unset|status --scope <thư mục tuyệt đối> [--dry-run] [--yes] | aip mode scopes | aip mode help';

const usage = (err, msg) => { err(msg); return 2; };
const printHelp = (out) => { for (const l of permissionsHelp({})) out(l); return 0; };

export function runGateCommand(args, { cwd = process.cwd(), globalFile = globalGateFile(), out = console.log, err = console.error, run } = {}) {
  const ctx = { cwd, globalFile, out, err, run };
  return args._[0] === 'mode' ? modeCommand(args, ctx) : permissionsCommand(args, ctx);
}

function modeCommand(args, { cwd, globalFile, out, err, run }) {
  const sub = args._[1];
  const dir = args.scopeDir;
  const base = { globalFile, out, err };
  if (args.scope === 'global') return usage(err, 'aip mode chỉ áp dụng cho phạm vi project (thư mục hiện tại), không nhận -g. Cách dùng: aip mode guarded|confined|open|status; cấu hình thư mục gốc: aip mode … --scope <thư mục> (xem aip permissions help).');
  if (sub === 'help' && dir === undefined && args._.length === 2) return printHelp(out);
  if (dir !== undefined) {
    if (args._.length !== 2 || ![...SCOPE_MODES, 'unset', 'status'].includes(sub)) return usage(err, `${MODE_USAGE}${sub ? ` (không hợp lệ với --scope: "${args._.slice(1).join(' ')}")` : ''}`);
    if (sub === 'status') return runScopeStatus({ dir, ...base });
    if (sub === 'unset') return runScopeUnset({ dir, dryRun: args.dryRun === true, ...base });
    return runScopeSet({ mode: sub }, { dir, dryRun: args.dryRun === true, yes: args.yes === true, ...base });
  }
  if (args.dryRun) return usage(err, 'Cờ --dry-run của aip mode chỉ dùng cùng --scope.');
  if (sub === 'scopes' && args._.length === 2) return runScopes(base);
  if (![...MODE_ARGS, 'status'].includes(sub) || args._.length > 2) return usage(err, MODE_USAGE + (sub ? ` (giá trị không hợp lệ: "${args._.slice(1).join(' ')}")` : ''));
  return runMode(sub, { root: modeRoot(cwd), globalFile, out, err, run });
}

function permissionsCommand(args, { cwd, globalFile, out, err, run }) {
  const sub = args._[1];
  if (args.scope === 'global') return usage(err, `${PERMISSIONS_USAGE} (chỉ áp dụng cho phạm vi project, không nhận -g; cấu hình thư mục gốc: aip permissions env on|off --scope <thư mục>)`);
  if (sub === 'help' && args.scopeDir === undefined && args._.length === 2) return printHelp(out);
  if (sub === 'env') {
    const value = args._[2];
    if (args.scopeDir === undefined || !['on', 'off'].includes(value) || args._.length !== 3) return usage(err, 'Cách dùng: aip permissions env on|off --scope <thư mục tuyệt đối> [--dry-run] [--yes]');
    return runScopeSet({ allowEnvFiles: value === 'on' }, { dir: args.scopeDir, dryRun: args.dryRun === true, yes: args.yes === true, globalFile, out, err });
  }
  if (args.scopeDir !== undefined || !['sync', 'status'].includes(sub) || args._.length > 2) return usage(err, PERMISSIONS_USAGE);
  return runPermissions(sub, { root: modeRoot(cwd), dryRun: args.dryRun === true, globalFile, out, err, run });
}
