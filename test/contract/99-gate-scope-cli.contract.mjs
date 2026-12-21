// Contract guard-bash cho lệnh aip ghi scope vào file global (request 2026-12-21-aip-gate-cli, AC4.1):
// `aip mode … --scope`, `aip mode unset`, `aip permissions env on|off` do agent chạy là ghi cấu hình quyền; lệnh chỉ đọc và trợ giúp cho qua.
export default async function run({ ok, ctx }) {
  const { path, pathToFileURL, CORE_DIR } = ctx;
  const bash = await import(pathToFileURL(path.join(CORE_DIR, 'hooks', 'scripts', 'guard-bash.mjs')).href);
  const dec = (command, mode, pm) => bash.decide({ tool_name: 'Bash', tool_input: { command }, cwd: '.', ...(pm ? { permission_mode: pm } : {}) },
    { currentBranch: () => 'feature/x', reader: () => null, allowEnv: () => false, config: { mode } });

  const X = 'E:/Work/DAPS';
  const writes = [`aip mode open --scope ${X}`, `aip mode guarded --scope ${X}`, `aip mode unset --scope ${X}`, `aip -y mode unset --scope ${X}`,
    `aip mode --scope ${X} unset`, `npx aip mode unset --scope ${X}`, `aip permissions env on --scope ${X}`, `aip permissions env off --scope ${X}`,
    `npx aip permissions env on --scope ${X}`, `aip permissions --yes env on --scope ${X}`, `node cli/index.mjs mode unset --scope ${X}`,
    'aip mode un\\set --scope x', 'aip permissions e\\nv on --scope x',
    // Token binary có hậu tố phiên bản (npx/pnpm dlx tải đúng bản) vẫn là lệnh aip.
    `npx ai-engineering-platform@latest mode open --scope ${X}`, `npx -y ai-engineering-platform@1.0 permissions env on --scope ${X}`,
    `pnpm dlx ai-engineering-platform@1 permissions env on --scope ${X}`, `npx aip@next mode unset --scope ${X}`, `npx ai-engineering-platform@1.0.0 permissions sync`];
  const passes = [`aip mode status --scope ${X}`, 'aip mode scopes', 'aip mode help', 'aip mode status', 'aip permissions status', 'aip permissions help',
    'aip permissions env --help', 'aip permissions env', 'aip permissions', 'echo mode unset', 'echo permissions env on',
    'npx ai-engineering-platform@latest mode status', 'npx -y ai-engineering-platform@1.0 permissions status'];

  for (const c of writes) {
    for (const pm of ['bypassPermissions', 'default']) {
      const g = dec(c, 'guarded', pm);
      ok(g?.decision === 'ask' && g.reason.startsWith('Ghi vào file cấu hình quyền'), `AC4.1: guarded/${pm}: \`${c}\` → ask`);
    }
    for (const mode of ['confined', 'open']) ok(dec(c, mode, 'bypassPermissions')?.decision === 'deny', `AC4.1: ${mode}: \`${c}\` → deny`);
  }
  // Lỗi parse (nháy không đóng) ở open: nhánh dự phòng theo chuỗi vẫn phải chặn lệnh ghi scope, và không chặn lệnh thường.
  ok(dec(`aip permissions env on --scope ${X} 'tiếng`, 'open', 'bypassPermissions')?.decision === 'deny', 'AC4.1: open, parse lỗi: permissions env on → deny');
  ok(dec(`aip mode unset --scope ${X} 'tiếng`, 'open', 'bypassPermissions')?.decision === 'deny', 'AC4.1: open, parse lỗi: mode unset → deny');
  ok(dec(`ls 'tiếng`, 'open', 'bypassPermissions') === null, 'AC4.1: open, parse lỗi: lệnh thường → không quyết định');
  for (const c of passes) {
    for (const mode of ['guarded', 'confined', 'open']) ok(dec(c, mode, 'bypassPermissions') === null, `AC4.1: ${mode}: \`${c}\` → không quyết định`);
  }
}
