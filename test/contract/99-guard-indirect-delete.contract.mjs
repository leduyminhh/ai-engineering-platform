// Ba đường gián tiếp của hook: Grep glob nhiều mẫu, find xoá/ghi ngoài rào, xargs nhận đường dẫn qua ống.
// Test chỉ đưa chuỗi vào decide(), không thực thi lệnh nào.
export default async function run({ ok, ctx }) {
  const { fs, path, os, pathToFileURL, CORE_DIR } = ctx;
  const load = (n) => import(pathToFileURL(path.join(CORE_DIR, 'hooks', 'scripts', n)).href);
  const bash = await load('guard-bash.mjs');
  const files = await load('guard-files.mjs');

  const tb = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'aip-gid-')));
  try {
    const u = (p) => p.replace(/\\/g, '/');
    const P = u(path.join(tb, 'proj'));
    const OUT = u(path.join(tb, 'out'));
    for (const d of [`${P}/sub`, `${P}/src`, OUT]) fs.mkdirSync(d, { recursive: true });
    const short = (s) => s.replaceAll(u(tb), '~').replaceAll('\t', '\\t');
    const CONFINED = { mode: 'confined' };
    const GUARDED = { mode: 'guarded' };

    const run = (cmd, { cfg = CONFINED, pm = 'bypassPermissions' } = {}) => {
      try {
        return bash.decide({ tool_name: 'Bash', tool_input: { command: cmd }, cwd: P, permission_mode: pm },
          { repoRoot: P, config: cfg, allowEnv: () => false, currentBranch: () => 'feature/x' })?.decision ?? null;
      } catch (e) { return `throw ${e.message}`; }
    };
    const want = (label, rows, opt) => {
      for (const [cmd, w] of rows) { const got = run(cmd, opt); ok(got === w, `${label}: \`${short(cmd)}\` → ${w} (got ${got})`); }
    };
    const denied = (cmds) => cmds.map((c) => [c, 'deny']);
    const passed = (cmds) => cmds.map((c) => [c, null]);

    // AC1: công cụ Grep tách glob theo khoảng trắng và theo dấu phẩy ngoài `{}`, nên mỗi mẫu phải được xét riêng.
    const grep = (label, rows, { dir, cfg = GUARDED, pm = 'default', allowEnv = false } = {}) => {
      for (const [glob, w] of rows) {
        const got = files.decide({ tool_name: 'Grep', tool_input: { pattern: 'x', glob, ...(dir ? { path: dir } : {}) }, cwd: P, permission_mode: pm },
          { scopes: {}, repoRoot: P, allowEnv: () => allowEnv, config: cfg })?.decision ?? null;
        ok(got === w, `${label}: Grep glob \`${short(glob)}\` → ${w} (got ${got})`);
      }
    };
    // Mốc: đường trực tiếp đã bị chặn với cùng cách dựng input, nên ca đỏ là do đường gián tiếp chứ không do dựng sai.
    grep('AC1 mốc', [['.env', 'deny']]);

    grep('AC1 guarded', denied(['.env *.md', '*.md .env', '.env,*.md', '*.md,.env', 'id_rsa *.txt', 'src/*.ts .env src/*.js', '*.ts\t.env', '{*.md, .env}']));
    grep('AC1 guarded mẫu thường', passed(['*.md *.ts', '*.md,*.ts', '*.{ts,js} *.md', '.env.example *.md']));
    grep('AC1 guarded allowEnvFiles', [['.env *.md', null], ['id_rsa *.txt', 'deny']], { allowEnv: true });
    grep('AC1 confined thư mục chỉ-đọc', [['.env *.md', 'deny']],
      { dir: OUT, cfg: { mode: 'confined', fullPaths: [{ path: OUT, allow: ['read'] }] }, pm: 'bypassPermissions' });
    grep('AC1 guarded brace', denied(['{.env,.npmrc} *.md', '.env{,.local} *.md', '*.{pem,md} *.ts', 'id_{rsa,dsa} *.md', '{.env,src/*.ts}', '{src/**/*.ts,.env}', '{id_rsa,.ssh/*}']));
    grep('AC1 guarded loại trừ và brace thường', passed(['!*.pem *.ts', '!.env *.ts', '{src,lib}/**/*.{ts,tsx} *.md']));
    // Brace nhân tổ hợp theo cấp số mũ, và hook quá hạn thì Grep chạy không qua cổng.
    const timedGrep = (label, glob) => {
      const t0 = performance.now();
      let got;
      try {
        got = files.decide({ tool_name: 'Grep', tool_input: { pattern: 'x', glob }, cwd: P, permission_mode: 'default' },
          { scopes: {}, repoRoot: P, allowEnv: () => false, config: GUARDED })?.decision ?? null;
      } catch (e) { got = `throw ${e.message}`; }
      const ms = performance.now() - t0;
      ok([null, 'deny'].includes(got) && ms < 500, `${label} → null|deny dưới 500 ms (got ${got}, ${Math.round(ms)} ms)`);
    };
    timedGrep('AC1 guarded: Grep glob {a,b} lặp 17 lần', '{a,b}'.repeat(17));
    timedGrep('AC1 guarded: Grep glob {a} lặp 3000 lần', '{a} '.repeat(3000));

    // AC2: gốc của find là nơi -delete/-exec tác động, nên gốc ngoài root phải chịu rào như rm/cp/mv.
    want('AC2/AC3 mốc', [[`rm -rf ${OUT}/x`, 'deny'], [`cp x ${OUT}/y`, 'deny']]);

    want('AC2 confined', denied([
      `find ${OUT} -name "*.log" -delete`,
      `find ${OUT} -delete`,
      `find -L ${OUT} -type f -delete`,
      `find . ${OUT} -delete`,
      `sudo find ${OUT} -delete`,
      `find ${OUT} -name x -exec rm {} \\;`,
      `find ${OUT} -name x -exec rm -f {} +`,
      `find ${OUT} -exec sh -c "rm {}" \\;`,
      `find . -name x -exec cp {} ${OUT} \\;`,
      `find . -name x -exec mv {} ${OUT}/ \\;`,
      `find ${OUT} -execdir rm {} \\;`,
      `cd ${OUT}; find . -delete`,
      'find $UNKNOWN -delete',
    ]));
    want('AC2 confined hợp lệ', passed([
      'find . -name "*.log" -delete',
      'find -name "*.log" -delete',
      `find ${P}/sub -delete`,
      `find ${OUT} -name "*.log"`,
      `find ${OUT} -exec grep -l foo {} +`,
      'find . -name x -exec rm {} \\;',
      'find . -name x -exec cp {} sub/ \\;',
      'find . -name "*.js" -exec node --check {} \\;',
    ]));
    want('AC2 confined cờ đầu và đích thoát gốc', denied([
      `find -O3 ${OUT} -delete`,
      `find -L -O2 ${OUT} -delete`,
      `find -D exec ${OUT} -delete`,
      `find -- ${OUT} -delete`,
      `find -E ${OUT} -regex x -delete`,
      'find sub/deep . -exec rm {}/../y \\;',
    ]));
    want('AC2 confined biểu thức hợp lệ', passed([
      'find . -type f \\( -name "*.tmp" -o -name "*.bak" \\) -delete',
      'find -O3 . -name x -delete',
      'find . -name node_modules -prune -exec rm -rf {} +',
    ]));
    const onOut = (allow) =>({ cfg: { mode: 'confined', fullPaths: [{ path: OUT, allow }] } });
    want('AC2 fullPaths read+write', [[`rm -rf ${OUT}/x`, 'deny'], [`find ${OUT} -delete`, 'deny']], onOut(['read', 'write']));
    want('AC2 fullPaths đủ quyền', [[`find ${OUT} -delete`, null]], onOut(['read', 'write', 'delete']));
    want('AC2 guarded', [[`find ${OUT} -delete`, null]], { cfg: GUARDED });

    // AC3: đích của lệnh sau xargs đến từ đoạn trước; nguồn không đọc được đường dẫn thì phải coi là chưa rõ.
    want('AC3 confined', denied([
      `find ${OUT} -name "*.log" | xargs rm`,
      `find ${OUT} -type f -print0 | xargs -0 rm -f`,
      `ls ${OUT} | xargs rm`,
      `echo ${OUT}/a | xargs rm`,
      `find ${OUT} -type f | grep log | xargs rm`,
      `find ${OUT} | xargs -I{} rm {}`,
      `find ${OUT} | xargs -n 1 -P 4 rm`,
      `find ${OUT} | sudo xargs rm`,
      `find . -name x | xargs -I{} mv {} ${OUT}/`,
      `find . | xargs cp -t ${OUT}`,
      `grep -rl foo ${OUT} | xargs rm`,
      'cat list.txt | xargs rm',
      'xargs -a list.txt rm',
    ]));
    want('AC3 confined hợp lệ', passed([
      'find . -name "*.orig" | xargs rm',
      'find . -type f -print0 | xargs -0 rm -f',
      'ls sub | xargs rm',
      'git ls-files "*.orig" | xargs rm',
      'git diff --name-only | xargs rm',
      'grep -rl foo src | xargs rm',
      'rg -l "a|b" src | xargs rm',
      'rg -l foo -g "*.ts" | xargs rm',
      'find . -name x | sort | head -5 | xargs rm',
      `find ${OUT} -name x | xargs grep foo`,
      `find ${OUT} | xargs ls -la`,
      'cat list.txt | xargs echo',
      'find . -name x | xargs -I{} cp {} sub/',
      'echo a b | xargs mkdir -p',
    ]));
    // Lệnh dọn dẹp thường gặp: nguồn vẫn chỉ in tên file, hoặc '..' không làm đường dẫn phụ thuộc gốc.
    want('AC3 confined không chặn oan', passed([
      'find . -name "*.py" -exec grep -l foo {} + | xargs rm',
      'find . -name "*.py" -exec grep -l foo {} \\; | xargs rm',
      'find . -name x -printf "%p\\0" | xargs -0 rm',
      'find . | tr "\\n" " " | xargs rm',
      'find . | tr -d "\\r" | xargs rm',
      'find . | head --lines 5 | xargs rm',
      'cd sub && find . -name x -exec mv {} ../{} \\;',
      'ls sub | xargs -I{} mv sub/{} sub/../src/{}',
    ]));
    want('AC3 confined nguồn chưa rõ', denied([
      'cat l | xargs chmod',
      `find ${OUT} -name x -exec grep -l foo {} + | xargs rm`,
      'find . -name x -exec grep foo {} + | xargs rm',
    ]));
    want('AC3 guarded', [[`find ${OUT} | xargs rm`, null]], { cfg: GUARDED });
    // Nội dung file, diff hay log có thể chứa đường dẫn bất kỳ, và đoạn giữa ống có thể tự mở file khác thay cho stdin.
    want('AC3 confined nguồn không đọc được', denied([
      'grep foo list.txt | xargs rm',
      'grep -v "^#" list.txt | xargs rm',
      'rg -N . list.txt | xargs rm',
      'git grep -h foo | xargs rm',
      'git diff | xargs rm',
      'git log --format=%s | xargs rm',
      `echo ${OUT} | xargs -I{} find {} -delete`,
      `find ${OUT} -type d | xargs -I{} find {} -empty -delete`,
      'cat dirs.txt | xargs -I{} find {} -name x -delete',
      `echo ${OUT}/a | xargs -I{} sort -o {} f`,
      `find -O3 ${OUT} -name x | xargs rm`,
      'find . -name "*.list" -exec cat {} + | xargs rm',
      'find . -type l -printf "%l\\n" | xargs rm',
      `fd --glob "*.log" ${OUT} | xargs rm`,
      `echo "a,${OUT}/b" | tr "," "\\n" | xargs rm`,
      `echo "a,${OUT}/b" | xargs -d, rm`,
      `ls | sort ${OUT}/list | xargs rm`,
      'ls | tail -n 5 list.txt | xargs rm',
      'find . | grep -o x | xargs rm',
      'xargs rm < list.txt',
      `echo "a ${OUT}/b" | xargs rm`,
      `cd ${OUT} && find . -name x | xargs rm`,
    ]));
    want('AC3 confined cd trong root và bộ lọc hợp lệ', passed([
      'cd sub && find . -name "*.orig" | xargs rm',
      `cd ${P} && git ls-files "*.orig" | xargs rm`,
      'cd sub && ls | xargs -I{} mv {} old/',
      `cd ${P} && echo "a b" | xargs mkdir -p`,
      'grep -rl "a\\|b" src | xargs rm',
      'find . -type f | grep -vE "node_modules|\\.git" | xargs rm',
      'rg --files src | xargs rm',
      'git grep -l foo | xargs rm',
      'find . -type f | tr "\\n" "\\0" | xargs -0 rm',
      'find . -name x | sort -k 2 | tail -n +5 | xargs rm',
      `find ${OUT} -name x -exec cat {} + | xargs echo`,
    ]));

    // AC4: hook quá hạn bị huỷ và lệnh chạy không qua cổng, nên lệnh find rất dài vẫn phải ra phán quyết kịp.
    const timed = (label, cmd, accept) => {
      const t0 = performance.now();
      const got = run(cmd);
      const ms = performance.now() - t0;
      ok(accept.includes(got) && ms < 3000, `${label} → ${accept.map(String).join('|')} dưới 3000 ms (got ${got}, ${Math.round(ms)} ms)`);
    };
    // Gốc và lệnh -exec đều khác nhau để việc gộp trùng không che chi phí gốc × lệnh.
    const seq = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join(' ');
    timed('AC4a confined: find 3000 gốc khác nhau -delete', `find ${seq(3000, (i) => `a${i}`)} -delete`, [null]);
    timed('AC4b confined: find 400 gốc × 400 -exec khác nhau', `find ${seq(400, (i) => `a${i}`)} ${seq(400, (i) => `-exec rm b${i} {} \\;`)}`, [null]);
    // Thay placeholder vào gốc/đầu vào dài làm chuỗi phình theo tích hai độ dài.
    timed('AC4c confined: find gốc dài và 3500 {}', `find ${'a/'.repeat(3500)} -exec rm ${'{} '.repeat(3500)}\\;`, [null, 'deny']);
    timed('AC4d confined: xargs -I phình rồi ghi ngoài root', `echo ${'a/'.repeat(3500)} | xargs -I Z touch ${'Z'.repeat(7000)}; touch ${OUT}/x`, ['deny']);
  } finally { fs.rmSync(tb, { recursive: true, force: true }); }
}
