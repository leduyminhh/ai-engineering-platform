// Đo lượt mở đầu bằng `claude -p`. Cách dùng: node opening-measure.mjs <repo> <out> <case,...> <runs> <trần USD>
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const [repo, out, caseList, runs, cap] = process.argv.slice(2);
const pluginRoot = path.join(repo, 'build', 'claude', 'plugins');
const plugins = fs.readdirSync(pluginRoot).map((p) => path.join(pluginRoot, p));
const front = (text) => {
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text.replace(/\r/g, ''));
  const meta = Object.fromEntries(m[1].split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]));
  return { meta, body: m[2].trim() };
};
let spent = 0;
const summary = [];

for (const name of caseList.split(',')) {
  const caseDir = path.join(repo, 'evals', 'core', name);
  const prompt = front(fs.readFileSync(path.join(caseDir, 'prompt.md'), 'utf8'));
  const graders = fs.readdirSync(path.join(caseDir, 'graders')).map((f) => ({ id: f.replace(/\.md$/, ''), ...front(fs.readFileSync(path.join(caseDir, 'graders', f), 'utf8')) }));
  for (let i = 1; i <= Number(runs); i++) {
    if (spent >= Number(cap)) { console.log(`dừng: đã tới trần ${cap} USD`); break; }
    const runDir = path.join(out, name, `run-${i}`);
    const work = path.join(runDir, 'work');
    fs.mkdirSync(work, { recursive: true });
    const sh = spawnSync('bash', [path.join(caseDir, 'scaffold.sh').replaceAll('\\', '/')], { cwd: work, encoding: 'utf8' });
    if (sh.status !== 0) throw new Error(`scaffold ${name}: ${sh.stderr}`);
    const args = ['-p', '--output-format', 'stream-json', '--verbose', '--model', 'sonnet', '--max-turns', prompt.meta.max_turns,
      '--max-budget-usd', '0.8', '--permission-mode', 'acceptEdits', '--permission-prompts', 'none', '--strict-mcp-config',
      '--no-session-persistence', '--tools', 'Read,Write,Edit,Glob,Grep,Skill', '--allowedTools', 'Read,Glob,Grep,Skill',
      ...plugins.flatMap((p) => ['--plugin-dir', p])];
    const r = spawnSync('claude', args, { cwd: work, input: prompt.body, shell: true, encoding: 'utf8', timeout: 420000, maxBuffer: 64 * 1024 * 1024 });
    fs.writeFileSync(path.join(runDir, 'trace.jsonl'), r.stdout ?? '');
    fs.writeFileSync(path.join(runDir, 'stderr.txt'), r.stderr ?? '');
    const events = (r.stdout ?? '').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l));
    const init = events.find((e) => e.type === 'system' && e.subtype === 'init');
    const result = events.find((e) => e.type === 'result');
    const uses = events.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content.filter((c) => c.type === 'tool_use'));
    const grades = {};
    for (const g of graders.filter((x) => x.meta.type === 'tool_used')) {
      const re = g.meta.input_match ? new RegExp(g.meta.input_match.replace(/^'|'$/g, '')) : null;
      const n = uses.filter((u) => u.name === g.meta.tool && (!re || re.test(JSON.stringify(u.input)))).length;
      const min = Number(g.meta.min ?? 1);
      const max = Number(g.meta.max ?? Infinity);
      grades[g.id] = n >= min && n <= max;
    }
    spent += result?.total_cost_usd ?? 0;
    const row = {
      case: name, run: i, exit: r.status, subtype: result?.subtype ?? null, isError: result?.is_error ?? true,
      model: init?.model ?? null, turns: result?.num_turns ?? null, cost: result?.total_cost_usd ?? null,
      corePluginPath: init?.plugins?.filter((p) => p.name === 'core').map((p) => p.path) ?? null,
      tools: uses.map((u) => `${u.name}:${u.input.skill ?? path.basename(u.input.file_path ?? u.input.pattern ?? '')}`),
      grades, final: result?.result ?? null,
    };
    summary.push(row);
    fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(summary, null, 2));
    console.log(`${name} #${i}: ${row.subtype} turns=${row.turns} cost=${row.cost} ${JSON.stringify(grades)}`);
  }
}
console.log(`tổng chi phí: ${spent.toFixed(4)} USD`);
