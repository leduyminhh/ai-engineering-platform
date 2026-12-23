// Ngữ cảnh dùng chung cho các module test/contract và test/content: nạp nguồn một lần, build (nếu --build) trước khi đọc output.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { loadPlugins, loadCore, loadMarketplace, loadWorkflows, loadPublished, splitList, parseFrontmatter, loadSkillsFrom, loadAgents, REPO_ROOT, PLUGINS_DIR, CORE_DIR } from '../cli/lib/plugins.mjs';
import { checkWorkflowBody, parseSteps, stepRefs, parseRegistry, expandWorkflowDeps, missingDeps, RISKS, missingAnchors, registrySignals } from '../cli/lib/workflows.mjs';
import { offeredCatalog } from '../cli/lib/install.mjs';
import claudeAdapter from '../adapters/claude/adapter.mjs';
import codexAdapter from '../adapters/codex/adapter.mjs';
import cursorAdapter from '../adapters/cursor/adapter.mjs';
import { tomlBasic, tomlMultiline, codexAgentToml } from '../adapters/_shared/agents.mjs';
import { agentsFiles, whenToUse, WHEN_TO_USE_MAX, principlesDigest } from '../adapters/_shared/lib.mjs';
import { frontmatter, yamlScalar } from '../cli/lib/write.mjs';
import { checkSkillBody, skillBodyWarning, checkDescription, notForTargets, quotedPhrases, triggerCollisions, checkFrontmatterYaml, checkDescriptionStyle, checkAgentDescription, DESCRIPTION_TARGET, AGENT_DESCRIPTION_MAX, SOURCE_KEYS, checkSourceKeys, checkPassthroughTypes, checkAgentTypes, checkAgentTools, checkAgentModel, checkHooksJson, HOOK_EVENTS, checkEvalCase, EVAL_GRADER_TYPES } from '../cli/lib/conventions.mjs';
import { lineOverlap, stepOverlap, titleOverlap } from './overlap.mjs';
import { hashDir, currentVersions, planLock, lockDecision, diffLock, readLock, readBaseLock } from '../cli/lib/versions.mjs';
import { parseClaudePluginList, parseClaudePluginJson } from '../cli/lib/install.mjs';

const RUN_IN = ['plan', 'execute'];
const INVOKE_IN = ['once', 'per-request'];

/** Đường dẫn tương đối (POSIX) của mọi file dưới `dir`, đệ quy. [] nếu dir không tồn tại. */
function listFilesRec(dir, baseDir = dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listFilesRec(p, baseDir));
    else out.push(path.relative(baseDir, p).split(path.sep).join('/'));
  }
  return out;
}
const hasFiles = (dir) => listFilesRec(dir).length > 0;

const BUILD = path.join(REPO_ROOT, 'build');

/** `fails` là mảng của harness: khối build ghi thẳng vào đó khi một SKILL.md build hỏng frontmatter. */
export async function buildContext({ build = false, fails = [] } = {}) {
  // Build phải xong trước khi bất kỳ module nào đọc build/ (các module chỉ-đọc-nguồn không bị ảnh hưởng).
  if (build) execFileSync('node', ['cli/build.mjs', '--target', 'all'], { cwd: REPO_ROOT, stdio: 'ignore' });

  const core = loadCore();
  const plugins = loadPlugins();
  const workflows = loadWorkflows();
  const catalogSkillIds = new Set([
    'core/principles', ...core.stages.map((s) => `core/${s.id}`),
    ...plugins.flatMap((p) => p.stages.map((s) => `${p.id}/${s.id}`)),
  ]);
  const allAgents = plugins.flatMap((p) => p.agents);
  const claudeDir = path.join(BUILD, 'claude');
  // Skill draft nằm ở drafts/ (không vào marketplace); published nằm ở plugins/.
  const claudeSkillDir = (pid, sid) => {
    const pub = path.join(claudeDir, 'plugins', pid, 'skills', sid);
    return fs.existsSync(pub) ? pub : path.join(claudeDir, 'drafts', pid, 'skills', sid);
  };

  // Fixture adapter thuần (không đọc plugin thật).
  const fxAgent = { id: 'fx-reviewer', plugin: 'fx', description: 'Agent fixture để test adapter', mode: 'read-only',
    skills: ['fx/fx-review'], model: null, effort: 'high', color: null, body: '## Vai trò\nx\n', file: '' };
  const fxPlugin = { id: 'fx', name: 'Fixture', description: 'Plugin fixture', version: '1.0.0',
    shared: { principles: '' }, stages: [], agents: [fxAgent] };
  const fxWorkflows = { id: 'workflows', name: 'Workflows', description: 'Bộ workflow fixture', version: '1.0.0',
    shared: { principles: '' }, agents: [], stages: [{ id: 'workflow-demo', description: 'Workflow fixture để test',
      body: '# Demo\n', agents: ['fx-reviewer'], requires: ['core/git-workflow'],
      assets: [], fileAssets: [], dirAssets: [], assetsDir: '' }] };
  const fxCore = { ...loadCore(), stages: [] };
  const fxMk = { name: 'fx-mkt', owner: { name: 'fx' }, description: '' };
  const byPath = (files) => new Map(files.map((f) => [f.path, f]));
  // Pin đọc cả WORKFLOW.md lẫn references/ vì câu nhánh hiếm được tách sang đó nhưng vẫn là nội dung của workflow.
  const wfText = (slug) => {
    const dir = path.join(REPO_ROOT, 'workflows', slug);
    const refDir = path.join(dir, 'references');
    const refs = fs.existsSync(refDir) ? fs.readdirSync(refDir).filter((f) => f.endsWith('.md')).sort() : [];
    return [path.join(dir, 'WORKFLOW.md'), ...refs.map((f) => path.join(refDir, f))]
      .map((f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')).join('\n');
  };
  // Chi tiết từng trường của bước được tách sang references/<tên>.md (mỗi `## <Trường>` ứng với một trường); ghép lại vào dòng trường cùng tên để pin theo bước đọc đủ nội dung như trước.
  const workflowSteps = (slug, refOf) => {
    const dir = path.join(REPO_ROOT, 'workflows', slug);
    const rd = (f) => fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n');
    return rd('WORKFLOW.md').split(/^### Bước /m).slice(1).map((s, i) => {
      let body = s;
      for (const r of refOf[i] ?? []) {
        for (const sec of rd(`references/${r}.md`).split(/^## /m).slice(1)) {
          const [name, ...rest] = sec.split('\n');
          const txt = rest.join('\n').trim().replace(/^- \*\*[^*]+:\*\*\s*/, '').replace(/\n+/g, ' ');
          const isField = ['Thực hiện', 'Đầu vào', 'Hành động', 'Ràng buộc', 'Đầu ra', 'Gate', 'Khi fail', 'Evidence'].includes(name.trim());
          const re = new RegExp(`^(- \\*\\*${isField ? name.trim() : 'Hành động'}:\\*\\*.*)$`, 'm');
          body = body.replace(re, (m) => `${m} ${txt}`);
        }
      }
      return { head: s.split('\n')[0], body };
    });
  };
  const featureSteps = () => workflowSteps('feature', [['baseline-routing'], ['clarify'], ['documents'], ['plan-step'], ['task-loop', 'ui-check'], ['final-review'], ['finish-branch']]);
  const bugSteps = () => workflowSteps('bugfix', [['baseline-routing'], [], ['reproduce'], ['evidence'], ['root-cause'], ['fix'], [], [], ['commit']]);

  const secSteps = () => workflowSteps('security-review', [['baseline-routing'], [], [], [], [], ['secret-revocation'], ['regression-test'], ['fix'], ['re-scan'], []]);

  return {
    featureSteps, bugSteps, secSteps, workflowSteps,
    fs, path, os, execFileSync, pathToFileURL,
    loadPlugins, loadCore, loadMarketplace, loadWorkflows, loadPublished, splitList, parseFrontmatter, loadSkillsFrom, loadAgents, REPO_ROOT, PLUGINS_DIR, CORE_DIR,
    checkWorkflowBody, parseSteps, stepRefs, parseRegistry, expandWorkflowDeps, missingDeps, RISKS, missingAnchors, registrySignals,
    offeredCatalog, claudeAdapter, codexAdapter, cursorAdapter, tomlBasic, tomlMultiline, codexAgentToml,
    agentsFiles, whenToUse, WHEN_TO_USE_MAX, principlesDigest, frontmatter, yamlScalar,
    checkSkillBody, skillBodyWarning, checkDescription, notForTargets, quotedPhrases, triggerCollisions, checkFrontmatterYaml,
    checkDescriptionStyle, checkAgentDescription, DESCRIPTION_TARGET, AGENT_DESCRIPTION_MAX, SOURCE_KEYS, checkSourceKeys, checkPassthroughTypes, checkAgentTypes, checkAgentTools, checkAgentModel, checkHooksJson, HOOK_EVENTS, checkEvalCase, EVAL_GRADER_TYPES,
    lineOverlap, stepOverlap, titleOverlap,
    hashDir, currentVersions, planLock, lockDecision, diffLock, readLock, readBaseLock, parseClaudePluginList, parseClaudePluginJson,
    RUN_IN, INVOKE_IN, listFilesRec, hasFiles, BUILD, claudeDir, claudeSkillDir,
    core, plugins, workflows, catalogSkillIds, allAgents,
    fxAgent, fxPlugin, fxWorkflows, fxCore, fxMk, byPath, wfText,
    fails,
  };
}
