#!/usr/bin/env node
// Test round-trip: install -> check -> uninstall vào thư mục tạm (AIE_INSTALL_ROOT).
// Zero-dependency. Chạy: node test/install.test.mjs
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isLink = (p) => { try { fs.readlinkSync(p); return true; } catch { return false; } };

// Assert fail giữa chừng làm bỏ qua lệnh dọn cuối khối; dọn mọi thư mục tạm khi process thoát (Node rmSync, an toàn với junction).
const TMP_DIRS = [];
const mkTmp = (prefix) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), prefix)); TMP_DIRS.push(d); return d; };
process.on('exit', () => { for (const d of TMP_DIRS) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* đã xoá */ } } });

const TMP = mkTmp('cwf-test-');
process.env.AIE_INSTALL_ROOT = TMP;
// Bản sao plugin dựng từ HEAD (CI checkout không có nhánh master); không đọc đăng ký marketplace thật của máy.
process.env.AIP_SNAPSHOT_REF = 'HEAD';
const CFG = mkTmp('cwf-claude-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;

const { install, uninstall, update, check, linkDisabledForRoot, claudePluginCommands, refreshClaudeSnapshot,
  claudePluginRefreshCommands, claudeCliScope, marketplacesToRemove,
  skillCatalog, allSkillsOf, resolveSelection, effectiveSkills, pluginsFromSelection,
  normFilter, entryMatches, offeredCatalog, publishedPluginIds, stripUnsupportedWorkflows, shouldGitPull,
  draftSkillsIn } =
  await import('../cli/lib/install.mjs');
const { zipBuffer, coworkSkillIds, coworkBuildSet, pack } = await import('../cli/lib/pack.mjs');
const { wizardReportModel, renderWizardReportMd } = await import('../cli/lib/report.mjs');
const { normalizePublished, loadCore } = await import('../cli/lib/plugins.mjs');
const { parse } = await import('../cli/lib/args.mjs');
const { neutralize } = await import('../adapters/_shared/neutral.mjs');

let pass = 0;
const fails = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };
const exists = (rel) => fs.existsSync(path.join(TMP, rel));

// ── unit: shouldGitPull — chỉ pull khi nguồn là git checkout, không phải bản cài từ npm ──
ok(shouldGitPull('/src/ai-engineering-platform', () => true) === true, 'shouldGitPull: có .git → pull');
ok(shouldGitPull('/src/ai-engineering-platform', () => false) === false, 'shouldGitPull: không có .git → bỏ pull');
ok(shouldGitPull('/home/u/lib/node_modules/ai-engineering-platform', () => true) === false,
  'shouldGitPull: nằm trong node_modules → bỏ pull dù có .git (POSIX)');
ok(shouldGitPull('C:\\Users\\u\\AppData\\npm\\node_modules\\ai-engineering-platform', () => true) === false,
  'shouldGitPull: nằm trong node_modules → bỏ pull (Windows)');
ok(shouldGitPull(REPO) === fs.existsSync(path.join(REPO, '.git')), 'shouldGitPull: mặc định dùng fs thật');

// ── unit: phát hiện môi trường npm (node_modules) ──────────────────────────
ok(linkDisabledForRoot('/home/u/app/node_modules/cowork-code-workflow-kit') === true,
  'linkDisabledForRoot: posix node_modules → true');
ok(linkDisabledForRoot('C:\\Users\\u\\AppData\\Roaming\\npm\\node_modules\\cwk') === true,
  'linkDisabledForRoot: windows node_modules → true');
ok(linkDisabledForRoot('E:\\Company\\IOC\\Shared\\cowork-code-workflow-kit') === false,
  'linkDisabledForRoot: repo thường (win) → false');
ok(linkDisabledForRoot('/home/u/dev/cowork-code-workflow-kit') === false,
  'linkDisabledForRoot: repo thường (posix) → false');

// ── unit: claude plugin-mode command builder (PURE — KHÔNG exec `claude`) ────
ok(claudeCliScope('global') === 'user' && claudeCliScope('project') === 'project',
  'claudeCliScope: global→user, project→project');
{
  const c = claudePluginCommands({
    pluginIds: ['backend', 'frontend'], scope: 'global',
    marketplaceName: 'cowork-code-workflow-kit', marketplaceDir: '/x/build/claude',
  });
  ok(c.cliScope === 'user', 'pluginCmds: scope global → --scope user');
  ok(JSON.stringify(c.add) === JSON.stringify(['plugin', 'marketplace', 'add', '/x/build/claude', '--scope', 'user']),
    'pluginCmds: "marketplace add <dir> --scope user" đúng argv');
  ok(c.installs.length === 2
    && JSON.stringify(c.installs[0]) === JSON.stringify(['plugin', 'install', 'backend@cowork-code-workflow-kit', '--scope', 'user']),
    'pluginCmds: "install <id>@<mkt> --scope user" đúng argv');
  ok(!c.installs.some((a) => a.some((t) => t === 'core@cowork-code-workflow-kit')),
    'pluginCmds: KHÔNG install core tường minh (tự kéo qua dependency "core")');
  // FORCE core tươi khi cài: làm mới snapshot + gỡ core cũ để domain kéo lại core tươi (bust version-cache)
  ok(JSON.stringify(c.marketplaceUpdate) === JSON.stringify(['plugin', 'marketplace', 'update', 'cowork-code-workflow-kit']),
    'pluginCmds: có "marketplace update <mkt>" (làm mới snapshot trước khi cài)');
  ok(JSON.stringify(c.coreUninstall) === JSON.stringify(['plugin', 'uninstall', 'core@cowork-code-workflow-kit', '--scope', 'user', '-y']),
    'pluginCmds: có "uninstall core -y" (bust cache core cũ → domain kéo lại core tươi)');
  ok(JSON.stringify(c.uninstalls[1]) === JSON.stringify(['plugin', 'uninstall', 'frontend@cowork-code-workflow-kit', '--scope', 'user', '-y']),
    'pluginCmds: "uninstall …@… --scope user -y" (non-interactive, có -y)');
  ok(JSON.stringify(c.marketplaceRemove) === JSON.stringify(['plugin', 'marketplace', 'remove', 'cowork-code-workflow-kit', '--scope', 'user']),
    'pluginCmds: "marketplace remove <mkt> --scope user" đúng argv');
}

// ── unit: claudePluginRefreshCommands (PURE) — update plugin-mode phải FORCE re-copy ─────────
// Root cause đã xác nhận: cache Claude key theo VERSION; kit không bump version → `plugin install`/
// `plugin update` no-op ("already at latest 1.0.0") dù nội dung đổi. Refresh đúng = marketplace update
// + uninstall + install từng plugin (force re-copy từ build/claude). BẮT BUỘC gồm core (prepend):
// core chỉ được kéo qua dependency lúc install nên KHÔNG bao giờ tự re-copy → skill dùng chung mới
// của core (git-workflow) không tới Claude nếu update bỏ sót core.
{
  const c = claudePluginRefreshCommands({
    pluginIds: ['backend', 'frontend'], scope: 'global', marketplaceName: 'cowork-code-workflow-kit',
  });
  ok(JSON.stringify(c.marketplaceUpdate) === JSON.stringify(['plugin', 'marketplace', 'update', 'cowork-code-workflow-kit']),
    'refreshCmds: "marketplace update <mkt>" đúng argv');
  ok(c.pairs.length === 3 && c.pairs[0].id === 'core',
    'refreshCmds: core được refresh TƯỜNG MINH và ĐỨNG TRƯỚC (dependency trước domain plugin)');
  ok(JSON.stringify(c.pairs[0].uninstall) === JSON.stringify(['plugin', 'uninstall', 'core@cowork-code-workflow-kit', '--scope', 'user', '-y'])
    && JSON.stringify(c.pairs[0].install) === JSON.stringify(['plugin', 'install', 'core@cowork-code-workflow-kit', '--scope', 'user']),
    'refreshCmds: core = cặp uninstall(-y) rồi install (force re-copy, scope user khi global)');
  ok(JSON.stringify(c.pairs[1].uninstall).includes('backend@cowork-code-workflow-kit')
    && JSON.stringify(c.pairs[2].uninstall).includes('frontend@cowork-code-workflow-kit'),
    'refreshCmds: đủ mọi domain plugin trong entry sau core');
}
// dedup: nếu ai đó truyền core sẵn trong pluginIds thì KHÔNG nhân đôi
{
  const c = claudePluginRefreshCommands({
    pluginIds: ['core', 'backend'], scope: 'project', marketplaceName: 'mkt',
  });
  ok(c.pairs.length === 2 && c.pairs.filter((p) => p.id === 'core').length === 1,
    'refreshCmds: core truyền sẵn → dedup, không nhân đôi');
}

// ── unit: marketplacesToRemove (PURE) — chỉ gỡ marketplace khi không còn entry giữ lại dùng ──
{
  const MKT = 'cowork-code-workflow-kit';
  const rem = [{ mode: 'plugin', marketplace: MKT, plugins: ['backend'] }];
  const keepSame = [{ mode: 'plugin', marketplace: MKT, plugins: ['frontend'] }];
  ok(marketplacesToRemove(rem, keepSame).size === 0,
    'mktToRemove: còn entry giữ lại cùng marketplace → KHÔNG gỡ marketplace');
  ok(marketplacesToRemove(rem, []).has(MKT),
    'mktToRemove: gỡ entry cuối, hết plugin → gỡ marketplace');
  ok(marketplacesToRemove([{ provider: 'claude', plugins: ['x'] }], []).size === 0,
    'mktToRemove: entry skills (không mode plugin) → không gỡ marketplace');
  // gỡ 2 entry cùng marketplace, không giữ lại entry nào → marketplace xuất hiện đúng 1 lần
  const rem2 = [{ mode: 'plugin', marketplace: MKT, plugins: ['backend'] }, { mode: 'plugin', marketplace: MKT, plugins: ['frontend'] }];
  ok(marketplacesToRemove(rem2, []).size === 1 && marketplacesToRemove(rem2, []).has(MKT),
    'mktToRemove: nhiều entry cùng marketplace → Set gộp 1 lần');
}

// ── unit: skillCatalog + allSkillsOf (PURE) ──────────────────────────────────
{
  const cat = skillCatalog();
  ok(cat.plugins[0].id === 'core', 'skillCatalog: core đứng đầu');
  ok(cat.plugins.some((p) => p.id === 'backend'), 'skillCatalog: có backend');
  const be = cat.plugins.find((p) => p.id === 'backend');
  ok(be.skillIds.includes('backend/backend-init'), 'skillCatalog: backend gồm backend/backend-init');
  ok(!be.skillIds.some((s) => s.endsWith('/backend-principles')),
    'skillCatalog: KHÔNG liệt kê generated backend-principles');
  ok(allSkillsOf('backend').includes('backend/backend-init')
    && allSkillsOf('backend').every((s) => s.startsWith('backend/')),
    'allSkillsOf: trả plugin/skill của đúng plugin');
  ok(allSkillsOf('core').includes('core/principles'), 'allSkillsOf: core gồm principles');
}

// ── unit: normalizePublished — parse "plugin" (cả plugin) vs "plugin/skill" (skill lẻ) ──
{
  const m = normalizePublished(['backend', 'frontend/frontend-init', 'frontend/frontend-implement']);
  ok(m.backend === '*', 'normalizePublished: "plugin" → cả plugin (*)');
  ok(Array.isArray(m.frontend) && m.frontend.length === 2 && m.frontend.includes('frontend/frontend-init'),
    'normalizePublished: "plugin/skill" → mảng skill lẻ');
  ok(normalizePublished('x') === null, 'normalizePublished: không phải mảng → null');
  const star = normalizePublished(['frontend/frontend-init', 'frontend']);
  ok(star.frontend === '*', 'normalizePublished: có "plugin" thì "*" đè entry lẻ cùng plugin');
}

// ── unit: publishedPluginIds + offeredCatalog (đọc plugins/_published.json) ──
// offeredCatalog = tập plugin wizard được phép offer (published-only); skillCatalog vẫn đầy đủ để
// dev cài draft bằng --plugin và để build/cowork/validate không đổi.
{
  const pub = publishedPluginIds();
  ok(pub.includes('backend') && pub.includes('frontend'),
    'publishedPluginIds: gồm backend, frontend');
  ok(pub.includes('engineering') && pub.includes('ops'), 'publishedPluginIds: gồm engineering, ops');
  ok(pub.includes('data'), 'publishedPluginIds: gồm data (publish một phần: data-db-migration)');
  const offered = offeredCatalog().plugins.map((p) => p.id);
  ok(offered[0] === 'core' && offered[1] === 'workflows', 'offeredCatalog: core rồi workflows');
  ok(offered.includes('backend') && offered.includes('frontend'),
    'offeredCatalog: gồm 2 plugin đã publish');
  ok(offered.includes('engineering') && offered.includes('ops') && offered.includes('data'),
    'offeredCatalog: offer engineering/ops và data (chỉ data-db-migration)');
  ok(offeredCatalog().plugins[1].skillIds.length === 5, 'offeredCatalog: đủ 4 workflow + orchestrator');
  ok(offeredCatalog({ backend: '*', frontend: '*' }).plugins.find((p) => p.id === 'workflows')
    .skillIds.every((s) => !s.endsWith('/workflow-feature')), 'offeredCatalog: ẩn workflow có closure chưa được offer');
  ok(skillCatalog().plugins.some((p) => p.id === 'data'),
    'skillCatalog: vẫn liệt kê plugin chưa publish (gate flag cho dev)');
  // per-skill: publish một phần → chỉ offer skill lẻ trong plugin (map inject để test độc lập file)
  const partial = offeredCatalog({ backend: '*', frontend: ['frontend/frontend-init'] });
  const fe = partial.plugins.find((p) => p.id === 'frontend');
  const bep = partial.plugins.find((p) => p.id === 'backend');
  ok(fe && fe.skillIds.length === 1 && fe.skillIds[0] === 'frontend/frontend-init',
    'offeredCatalog per-skill: frontend chỉ offer đúng skill lẻ đã publish');
  ok(bep && bep.skillIds.length > 1, 'offeredCatalog per-skill: backend "*" vẫn offer mọi skill');
  ok(!partial.plugins.some((p) => p.id === 'engineering'),
    'offeredCatalog per-skill: plugin ngoài map → không offer');
  ok(publishedPluginIds({ frontend: ['frontend/frontend-init'] }).includes('frontend'),
    'publishedPluginIds per-skill: plugin có skill lẻ vẫn tính published');
}

// data-db-migration đã publish (spec 2026-10-01-data-migration-writer-design D-Q1); các skill data-init/implement vẫn draft.
{
  const daAll = skillCatalog().plugins.find((p) => p.id === 'data');
  ok(daAll && daAll.skillIds.includes('data/data-db-migration') && daAll.skillIds.includes('data/data-init'),
    'skillCatalog: có data/data-db-migration và các skill draft (cài được bằng --skill)');
  const daOff = offeredCatalog().plugins.find((p) => p.id === 'data');
  ok(daOff && daOff.skillIds.includes('data/data-db-migration') && !daOff.skillIds.includes('data/data-init'),
    'offeredCatalog: plugin data chỉ offer data-db-migration, ẩn skill draft');
  ok(JSON.stringify(daOff?.skillIds) === JSON.stringify(['data/data-db-migration']),
    'offeredCatalog: plugin data offer đúng một skill data/data-db-migration');
  const beAll = skillCatalog().plugins.find((p) => p.id === 'backend');
  ok(beAll && !beAll.skillIds.some((s) => s.includes('db-migration')),
    'skillCatalog: plugin backend không còn skill db-migration');
  const beOff = offeredCatalog().plugins.find((p) => p.id === 'backend');
  ok(beOff && beOff.skillIds.length === 11, 'offeredCatalog: vẫn offer đủ 11 skill backend đã publish');
}

// frontend-data-integration + frontend-e2e-testing đã publish (spec 2026-09-29 §7.3.7, §7.2; publish không chờ pilot).
{
  const feOff = offeredCatalog().plugins.find((p) => p.id === 'frontend');
  for (const s of ['frontend/frontend-data-integration', 'frontend/frontend-e2e-testing']) {
    ok(feOff && feOff.skillIds.includes(s), `offeredCatalog: offer ${s} (đã publish)`);
  }
  ok(feOff && feOff.skillIds.length === 12, 'AC7.6: offeredCatalog: offer đủ 12 skill frontend đã publish');
}

// ── unit: wizardReportModel — report "phần nào cài được qua wizard" (offered vs draft) ──
{
  const m = wizardReportModel();
  const offeredIds = m.offered.map((e) => e.id);
  ok(offeredIds[0] === 'core', 'report: core đứng đầu offered');
  ok(['backend', 'frontend'].every((id) => offeredIds.includes(id)),
    'report: offered gồm mọi plugin đã publish');
  ok(offeredIds.includes('engineering') && offeredIds.includes('ops') && !m.draft.some((e) => e.id === 'engineering'),
    'report: engineering + ops đã publish → nằm ở offered');
  ok(offeredIds.includes('workflows'), 'report: offered có nhóm workflows');
  ok(offeredIds.includes('data') && m.offered.find((e) => e.id === 'data').partial === true && !m.draft.some((e) => e.id === 'data'),
    'report: data offered một phần (chỉ data-db-migration), không còn ở draft');
  const be = m.offered.find((e) => e.id === 'backend');
  ok(be.published === true && be.skills.includes('backend/backend-init'),
    'report: entry offered có cờ published + danh sách skill');
  // per-skill: publish một phần → offered.partial + chỉ skill lẻ; plugin ngoài map → draft
  const mp = wizardReportModel({ published: { frontend: ['frontend/frontend-init'] } });
  const feR = mp.offered.find((e) => e.id === 'frontend');
  ok(feR && feR.partial === true && feR.skills.length === 1 && feR.skills[0] === 'frontend/frontend-init',
    'report per-skill: frontend offered một phần đúng skill lẻ');
  ok(mp.draft.some((e) => e.id === 'backend'), 'report per-skill: plugin ngoài map → draft');
  // published=null (chưa cấu hình) → mọi plugin offered, draft rỗng (tương thích ngược)
  const mAll = wizardReportModel({ published: null });
  ok(mAll.draft.length === 0 && mAll.offered.some((e) => e.id === 'data'),
    'report: published=null → offer tất cả (không có draft)');
  // Markdown render có tiêu đề + tên plugin
  const md = renderWizardReportMd(m, '2026-01-01T00:00:00.000Z');
  ok(md.includes('# ') && md.includes('backend') && md.includes('data'),
    'report: markdown có tiêu đề + liệt kê plugin offered lẫn draft');
}

// ── unit: resolveSelection (PURE) ────────────────────────────────────────────
{
  // chọn đủ mọi con của một plugin → quy về khối (plugins), skills rỗng phần đó
  const whole = resolveSelection({ skills: allSkillsOf('backend') });
  ok(whole.plugins.includes('backend') && !whole.skills.some((s) => s.startsWith('backend/')),
    'resolveSelection: đủ mọi con → plugins=[backend], skills không lặp lại con backend');
  // chọn một phần → skills lẻ, không vào plugins
  const partial = resolveSelection({ skills: ['backend/backend-init'] });
  ok(!partial.plugins.includes('backend') && partial.skills.includes('backend/backend-init'),
    'resolveSelection: một phần → skills lẻ, không nguyên khối');
  // --plugin nguyên khối
  const byPlugin = resolveSelection({ plugins: ['frontend'] });
  ok(byPlugin.plugins.includes('frontend'), 'resolveSelection: --plugin → plugins');
  // skill trần suy plugin duy nhất
  const bare = resolveSelection({ skills: ['backend-init'] });
  ok(bare.skills.includes('backend/backend-init') || bare.plugins.includes('backend'),
    'resolveSelection: skill trần suy được plugin');
  // dedup: skill nằm trong khối đã chọn → bỏ khỏi skills
  const dd = resolveSelection({ plugins: ['backend'], skills: ['backend/backend-init'] });
  ok(!dd.skills.includes('backend/backend-init'),
    'resolveSelection: skill đã trong khối → dedup khỏi skills');
  // id lạ → ném
  let threw = false;
  try { resolveSelection({ skills: ['backend/khong-ton-tai'] }); } catch { threw = true; }
  ok(threw, 'resolveSelection: skill không tồn tại → ném lỗi');
}

// ── unit: normFilter + entryMatches (PURE) — trục lọc dùng chung uninstall/update ──
{
  ok(normFilter(undefined) === null && normFilter([]) === null,
    'normFilter: undefined/[] → null (không lọc trục này)');
  ok(normFilter('all', true) === null, "normFilter: 'all' (all=true) → null");
  ok(JSON.stringify(normFilter('all')) === '["all"]',
    "normFilter: 'all' khi all=false → giữ nguyên (không coi là bỏ lọc)");
  ok(JSON.stringify(normFilter('cursor')) === '["cursor"]', 'normFilter: string → [string]');
  ok(JSON.stringify(normFilter(['a', 'b'])) === '["a","b"]', 'normFilter: array giữ nguyên');

  const e = { provider: 'cursor', plugins: ['core'], skills: ['backend/backend-init'] };
  ok(entryMatches(e, null, null, null), 'entryMatches: mọi trục null → khớp (không lọc)');
  ok(entryMatches(e, ['cursor'], null, null), 'entryMatches: đúng provider → khớp');
  ok(!entryMatches(e, ['claude'], null, null), 'entryMatches: sai provider → trượt');
  ok(entryMatches(e, null, ['backend'], null),
    'entryMatches: plugin khớp qua prefix skill lẻ (plugins=[core] nhưng có backend/*)');
  ok(!entryMatches(e, null, ['frontend'], null), 'entryMatches: plugin không có → trượt');
  ok(entryMatches(e, null, null, ['backend/backend-init']), 'entryMatches: skill khớp theo tập hiệu lực');
}

// ── plugin-mode: suy tập plugin từ skill lẻ (PURE) ───────────────────────────
{
  const ids = pluginsFromSelection({ plugins: ['frontend'], skills: ['backend/backend-init'] });
  ok(ids.includes('frontend') && ids.includes('backend') && new Set(ids).size === ids.length,
    'pluginsFromSelection: gộp plugin của khối + plugin của skill lẻ, dedup');
}

// ── plugin-mode: nhận diện skill draft sẽ bị rơi khỏi plugin cài (PURE) ──────────
{
  const pub = { data: ['data/data-db-migration'], backend: '*' };
  const d = draftSkillsIn(['data/data-init', 'data/data-db-migration', 'backend/backend-init',
    'core/git-workflow', 'workflows/workflow-feature', 'ops/ops-observability'], pub);
  ok(d.length === 2 && d.includes('data/data-init') && d.includes('ops/ops-observability'),
    'draftSkillsIn: chỉ trả skill chưa published (plugin vắng khỏi published = draft; core/workflows không bao giờ draft)');
  ok(draftSkillsIn(['data/data-init'], null).length === 0, 'draftSkillsIn: published=null → không có draft');
  ok(draftSkillsIn(['backend/backend-x'], pub).length === 0, "draftSkillsIn: plugin published '*' → không draft");
}

// ── unit: effectiveSkills (PURE) — ép core/principles + generated <id>-principles + compat ──
{
  // entry nguyên khối backend
  const eWhole = effectiveSkills({ plugins: ['backend'], skills: [] });
  ok(eWhole.has('core/principles'), 'effective: LUÔN có core/principles (ép bật)');
  ok(eWhole.has('backend/backend-init'), 'effective: gồm skill nguồn của khối backend');
  ok(eWhole.has('backend/backend-principles'),
    'effective: khối backend → kèm generated backend-principles (baseline)');
  // entry skill lẻ: chỉ 1 skill của backend
  const ePartial = effectiveSkills({ plugins: [], skills: ['backend/backend-init'] });
  ok(ePartial.has('backend/backend-init'), 'effective: có skill lẻ đã chọn');
  ok(ePartial.has('backend/backend-principles'),
    'effective: plugin active dù chỉ 1 skill → vẫn kèm backend-principles');
  ok(!ePartial.has('backend/backend-testing'), 'effective: skill lẻ KHÔNG kéo skill anh em');
  ok(ePartial.has('core/principles'), 'effective: vẫn ép core/principles');
  // backward-compat: entry cũ chỉ có plugins, không field skills
  const eCompat = effectiveSkills({ plugins: ['frontend'] });
  ok(eCompat.has('frontend/frontend-init') && eCompat.has('frontend/frontend-principles'),
    'effective: entry cũ (thiếu skills) mở rộng nguyên khối như hôm nay');
}

// ── additive: cài cùng provider 2 lần -> CỘNG DỒN plugin (không thay thế) ─────
{
  const TMP_ADD = mkTmp('cwf-add-');
  process.env.AIE_INSTALL_ROOT = TMP_ADD;
  install({ providers: 'claude', plugins: 'backend', scope: 'project' });
  install({ providers: 'claude', plugins: 'frontend', scope: 'project' });
  const E = (rel) => fs.existsSync(path.join(TMP_ADD, rel));
  ok(!E('.claude/hooks'), 'additive: skills-mode không cài hook của core (chỉ plugin-mode)');
  ok(E('.claude/skills/backend-init/SKILL.md') && E('.claude/skills/frontend-init/SKILL.md'),
    'additive: cài backend rồi frontend → cả hai cùng tồn tại (không thay thế)');
  const mf = JSON.parse(fs.readFileSync(path.join(TMP_ADD, '.ai-engineering/manifest.json'), 'utf8'));
  const claudeEntry = mf.installs.find((e) => e.provider === 'claude');
  ok(claudeEntry && claudeEntry.plugins.includes('backend') && claudeEntry.plugins.includes('frontend'),
    'additive: manifest entry claude gộp [backend, frontend]');
  fs.rmSync(TMP_ADD, { recursive: true, force: true });
  process.env.AIE_INSTALL_ROOT = TMP; // khôi phục cho round-trip
}

// ── regression: cài skills-mode cho claude không được gỡ bản cài plugin-mode (lượt thử 3 gỡ cả 7 plugin) ─────
{
  const TMP_PM = mkTmp('cwf-pm-');
  process.env.AIE_INSTALL_ROOT = TMP_PM;
  const pluginEntry = { provider: 'claude', mode: 'plugin', plugins: ['backend'], scope: 'project',
    marketplace: 'aip-test-fake-mkt', cliScope: 'project', files: [], links: [], managed: [] };
  fs.mkdirSync(path.join(TMP_PM, '.ai-engineering'), { recursive: true });
  fs.writeFileSync(path.join(TMP_PM, '.ai-engineering/manifest.json'), JSON.stringify({ version: 1, installs: [pluginEntry] }));
  // `claude` giả đứng đầu PATH: ghi lại lời gọi thay vì chạm bản cài plugin thật của máy.
  const BIN = mkTmp('cwf-pm-bin-');
  const calls = path.join(BIN, 'calls.log');
  fs.writeFileSync(path.join(BIN, 'claude.cmd'), `@echo %*>>"${calls}"\r\n`);
  fs.writeFileSync(path.join(BIN, 'claude'), `#!/bin/sh\necho "$@" >> "${calls}"\n`, { mode: 0o755 });
  const savedPath = process.env.PATH;
  process.env.PATH = `${BIN}${path.delimiter}${savedPath}`;
  try { install({ providers: 'claude', plugins: 'backend', scope: 'project' }); } finally { process.env.PATH = savedPath; }
  const mf = JSON.parse(fs.readFileSync(path.join(TMP_PM, '.ai-engineering/manifest.json'), 'utf8'));
  const invoked = fs.existsSync(calls) ? fs.readFileSync(calls, 'utf8').trim() : '';
  ok(!invoked && mf.installs.some((e) => e.mode === 'plugin' && e.marketplace === 'aip-test-fake-mkt'),
    `regression: skills-mode giữ nguyên entry plugin-mode của claude, không gọi claude CLI${invoked ? ` (đã gọi: ${invoked})` : ''}`);
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── pinned-plugin-install AC1.1: bản sao marketplace dựng từ cây đã commit của ref, đổi chỗ trọn vẹn ─────
{
  const dest = path.join(mkTmp('cwf-snap-'), 'claude');
  fs.mkdirSync(dest);
  fs.writeFileSync(path.join(dest, 'stale.txt'), 'x');
  const head = spawnSync('git', ['-C', REPO, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim();
  const r1 = refreshClaudeSnapshot({ dest, ref: 'HEAD' });
  const meta = JSON.parse(fs.readFileSync(path.join(dest, '.aip-snapshot.json'), 'utf8'));
  ok(!r1.reused && meta.commit === head && fs.existsSync(path.join(dest, '.claude-plugin/marketplace.json'))
    && !fs.existsSync(path.join(dest, 'stale.txt')) && !fs.existsSync(`${dest}.new`) && !fs.existsSync(`${dest}.old`),
    'pinned AC1.1: bản sao dựng từ commit HEAD, thay trọn bản cũ, không sót .new/.old');
  ok(refreshClaudeSnapshot({ dest, ref: 'HEAD' }).reused === true, 'pinned AC1.1: cùng commit thì giữ bản sao');
  let err = '';
  try { refreshClaudeSnapshot({ dest, ref: 'aip-no-such-ref' }); } catch (e) { err = e.message; }
  ok(/AIP_SNAPSHOT_REF/.test(err) && fs.existsSync(path.join(dest, '.claude-plugin/marketplace.json')),
    `pinned AC1.1: ref không có thì báo lỗi, giữ bản sao cũ (${err})`);
}

// ── pinned-plugin-install AC1.2–1.3: plugin-mode đăng ký bản sao, chuyển đăng ký cũ ở build/ ─────
{
  const { loadMarketplace } = await import('../cli/lib/plugins.mjs');
  const MKT_NAME = loadMarketplace().name;
  const dir = mkTmp('cwf-snapmkt-');
  process.env.AIE_INSTALL_ROOT = dir;
  const snapDir = path.join(dir, '.ai-engineering', 'marketplace', 'claude');
  const BIN = mkTmp('cwf-snapmkt-bin-');
  const calls = path.join(BIN, 'calls.log');
  fs.writeFileSync(path.join(BIN, 'claude.cmd'), `@echo %*>>"${calls}"\r\n`);
  fs.writeFileSync(path.join(BIN, 'claude'), `#!/bin/sh\necho "$@" >> "${calls}"\n`, { mode: 0o755 });
  const registerAt = (p) => {
    fs.mkdirSync(path.join(CFG, 'plugins'), { recursive: true });
    fs.writeFileSync(path.join(CFG, 'plugins', 'known_marketplaces.json'), JSON.stringify({ [MKT_NAME]: { source: { source: 'directory', path: p } } }));
  };
  const run = (fn) => {
    fs.rmSync(calls, { force: true });
    const saved = process.env.PATH;
    process.env.PATH = `${BIN}${path.delimiter}${saved}`;
    try { fn(); } finally { process.env.PATH = saved; }
    return fs.existsSync(calls) ? fs.readFileSync(calls, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean) : [];
  };
  const idx = (lines, re) => lines.findIndex((l) => re.test(l));
  const addSnap = (l) => l.startsWith('plugin marketplace add ') && l.includes(snapDir);

  registerAt(path.join(REPO, 'build', 'claude'));
  const l1 = run(() => install({ providers: 'claude', plugins: 'backend', mode: 'plugin', scope: 'global' }));
  const iRm = idx(l1, /^plugin marketplace remove /);
  ok(fs.existsSync(path.join(snapDir, '.claude-plugin/marketplace.json')) && iRm >= 0 && l1.findIndex(addSnap) > iRm
    && !l1.some((l) => /^plugin marketplace add .*build/.test(l)),
    `pinned AC1.2/1.3: install plugin-mode gỡ đăng ký ở build/ rồi add bản sao (${l1.join(' | ')})`);

  registerAt(snapDir);
  const l2 = run(() => update({ scope: 'global', pull: false }));
  ok(idx(l2, /^plugin marketplace remove /) < 0 && l2.some(addSnap) && idx(l2, /^plugin install backend@/) >= 0,
    `pinned AC1.2/1.3: update plugin-mode giữ đăng ký đúng bản sao, cài lại plugin (${l2.join(' | ')})`);
  fs.rmSync(path.join(CFG, 'plugins'), { recursive: true, force: true });
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── pinned-plugin-install AC2.1–2.2: build từ chối đè thư mục đang là nguồn marketplace ─────
{
  const out = mkTmp('cwf-guard-out-');
  fs.writeFileSync(path.join(out, 'marker.txt'), 'x');
  const cfg = mkTmp('cwf-guard-cfg-');
  fs.mkdirSync(path.join(cfg, 'plugins'));
  fs.writeFileSync(path.join(cfg, 'plugins', 'known_marketplaces.json'), JSON.stringify({ mkt: { source: { source: 'directory', path: out } } }));
  const build = (extra) => spawnSync(process.execPath, [path.join(REPO, 'cli/build.mjs'), '--target', 'claude', '--out', out],
    { cwd: REPO, encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: cfg, AIP_ALLOW_INSTALLED_BUILD: '', ...extra } });
  const refused = build({});
  ok(refused.status !== 0 && /AIP_ALLOW_INSTALLED_BUILD/.test(refused.stderr) && /worktree/.test(refused.stderr)
    && fs.existsSync(path.join(out, 'marker.txt')),
    `pinned AC2.1: build từ chối, giữ nguyên thư mục nguồn (status ${refused.status})`);
  const forced = build({ AIP_ALLOW_INSTALLED_BUILD: '1' });
  ok(forced.status === 0 && fs.existsSync(path.join(out, '.claude-plugin/marketplace.json')),
    `pinned AC2.2: AIP_ALLOW_INSTALLED_BUILD=1 thì build (status ${forced.status})`);
}

// ── skill-granular: cài LẺ 1 skill → chỉ skill đó (+ baseline principles) ─────
{
  const TMP_S = mkTmp('cwf-skill-');
  process.env.AIE_INSTALL_ROOT = TMP_S;
  install({ providers: 'claude', skills: ['backend/backend-init'], scope: 'project' });
  const E = (rel) => fs.existsSync(path.join(TMP_S, rel));
  ok(E('.claude/skills/backend-init/SKILL.md'), 'skill-lẻ: backend-init được cài');
  ok(!E('.claude/skills/backend-testing/SKILL.md'), 'skill-lẻ: backend-testing KHÔNG được cài');
  ok(E('.claude/skills/principles/SKILL.md'), 'skill-lẻ: core principles vẫn ép bật');
  ok(E('.claude/skills/backend-principles/SKILL.md'), 'skill-lẻ: backend-principles baseline vẫn kèm');
  const mf = JSON.parse(fs.readFileSync(path.join(TMP_S, '.ai-engineering/manifest.json'), 'utf8'));
  const ce = mf.installs.find((e) => e.provider === 'claude');
  ok(ce.skills.includes('backend/backend-init') && !ce.plugins.includes('backend'),
    'skill-lẻ: manifest ghi skills=[backend/backend-init], KHÔNG nguyên khối');
  fs.rmSync(TMP_S, { recursive: true, force: true });
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── baseline-init (docs/requests/2026-11-04-project-baseline-init): install không ghi khối, chỉ dọn legacy ở global ─────
{
  const MARK = '<!-- AI-ENGINEERING:BEGIN AGENTS_BASELINE -->';
  const BLOCK = `${MARK}\nbaseline cũ\n<!-- AI-ENGINEERING:END AGENTS_BASELINE -->`;
  const readAt = (root, rel) => (fs.existsSync(path.join(root, rel)) ? fs.readFileSync(path.join(root, rel), 'utf8') : null);
  const manifestOf = (root) => JSON.parse(fs.readFileSync(path.join(root, '.ai-engineering/manifest.json'), 'utf8'));
  const noManaged = (root) => !fs.existsSync(path.join(root, '.ai-engineering/manifest.json')) || manifestOf(root).installs.every((e) => !('managed' in e));
  const withFakeClaude = (fn) => {
    const BIN = mkTmp('cwf-bi-bin-');
    fs.writeFileSync(path.join(BIN, 'claude.cmd'), '@exit /b 0\r\n');
    fs.writeFileSync(path.join(BIN, 'claude'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
    const saved = process.env.PATH;
    process.env.PATH = `${BIN}${path.delimiter}${saved}`;
    try { return fn(); } finally { process.env.PATH = saved; }
  };
  const warnings = (fn) => {
    const seen = [], orig = console.warn;
    console.warn = (...a) => seen.push(a.join(' '));
    try { fn(); } finally { console.warn = orig; }
    return seen;
  };
  // Dựng manifest legacy: entry thật do install tạo, rồi gắn `managed` như bản aip cũ đã ghi.
  const addLegacyManaged = (root, managed) => {
    const mf = manifestOf(root);
    for (const e of mf.installs) e.managed = managed;
    fs.writeFileSync(path.join(root, '.ai-engineering/manifest.json'), JSON.stringify(mf, null, 2));
  };

  // AC3.1: scope project — không provider nào ghi/tạo AGENTS.md hay CLAUDE.md
  for (const [name, opts, plugin] of [
    ['claude skills', { providers: 'claude', skills: ['backend/backend-init'] }, false],
    ['claude plugin', { providers: 'claude', plugins: 'backend', mode: 'plugin' }, true],
    ['codex', { providers: 'codex', plugins: 'core' }, false],
    ['cursor', { providers: 'cursor', plugins: 'core' }, false],
    ['antigravity', { providers: 'antigravity', plugins: 'backend' }, false],
  ]) {
    for (const seeded of [false, true]) {
      // AGENTS.md sinh sẵn của antigravity là artifact skill (symlink vào build/), không phải khối baseline: chỉ kiểm ca đã init.
      if (name === 'antigravity' && !seeded) continue;
      const dir = mkTmp('cwf-bi-31-');
      process.env.AIE_INSTALL_ROOT = dir;
      if (seeded) { fs.writeFileSync(path.join(dir, 'AGENTS.md'), `# Riêng\n\n${BLOCK}\n`); fs.writeFileSync(path.join(dir, 'CLAUDE.md'), '@AGENTS.md\n'); }
      const run = () => install({ ...opts, scope: 'project' });
      plugin ? withFakeClaude(run) : run();
      ok(readAt(dir, 'AGENTS.md') === (seeded ? `# Riêng\n\n${BLOCK}\n` : null) && readAt(dir, 'CLAUDE.md') === (seeded ? '@AGENTS.md\n' : null),
        `baseline-init AC3.1: install ${name}${seeded ? ' (đã init)' : ''} không ghi/tạo AGENTS.md, CLAUDE.md`);
      ok(noManaged(dir), `baseline-init AC3.1: install ${name} — entry không có managed`);
    }
  }

  // AC3.2: scope global — không tạo khối ở ~/.claude/CLAUDE.md, ~/.codex/AGENTS.md
  {
    const dir = mkTmp('cwf-bi-32-');
    process.env.AIE_INSTALL_ROOT = dir;
    install({ providers: ['claude', 'codex'], plugins: 'core', scope: 'global' });
    ok(readAt(dir, '.claude/CLAUDE.md') === null && readAt(dir, '.codex/AGENTS.md') === null,
      'baseline-init AC3.2: install -g claude + codex không tạo file chỉ dẫn global');
    ok(noManaged(dir), 'baseline-init AC3.2: entry global không có managed');
  }

  // AC3.3: global legacy — cài lại (skills) và update (plugin-refresh) gỡ khối, giữ phần ngoài marker
  for (const [name, plugin, act] of [
    ['install -g lại', false, () => install({ providers: 'claude', plugins: 'core', scope: 'global' })],
    ['update -g (skills)', false, () => update({ scope: 'global', pull: false })],
    ['update -g (plugin-refresh)', true, () => update({ scope: 'global', pull: false })],
  ]) {
    for (const userText of ['# Rule của tôi\n', '']) {
      const dir = mkTmp('cwf-bi-33-');
      process.env.AIE_INSTALL_ROOT = dir;
      withFakeClaude(() => {
        install(plugin ? { providers: 'claude', plugins: 'backend', mode: 'plugin', scope: 'global' } : { providers: 'claude', plugins: 'core', scope: 'global' });
        addLegacyManaged(dir, ['.claude/CLAUDE.md']);
        fs.mkdirSync(path.join(dir, '.claude'), { recursive: true });
        fs.writeFileSync(path.join(dir, '.claude/CLAUDE.md'), `${userText}${BLOCK}\n`);
        act();
      });
      const after = readAt(dir, '.claude/CLAUDE.md');
      ok(userText ? (after !== null && !after.includes(MARK) && after.includes('# Rule của tôi')) : after === null,
        `baseline-init AC3.3: ${name} gỡ khối legacy ở global${userText ? ', giữ rule ngoài marker' : ', file chỉ còn khối thì xoá'}`);
      ok(noManaged(dir), `baseline-init AC3.3: ${name} — entry không giữ managed cũ`);
    }
  }

  // AC3.4: project legacy — install/update/uninstall không sửa file, chỉ bỏ managed khỏi manifest
  for (const [name, act] of [
    ['install', () => install({ providers: 'codex', plugins: 'core', scope: 'project' })],
    ['update', () => update({ scope: 'project', pull: false })],
    ['uninstall', () => uninstall({ providers: 'codex', scope: 'project' })],
    ['update (plugin-refresh)', () => update({ scope: 'project', pull: false }), true],
  ]) {
    for (const rel of ['AGENTS.md', 'CLAUDE.md']) {
      const dir = mkTmp('cwf-bi-34-');
      process.env.AIE_INSTALL_ROOT = dir;
      withFakeClaude(() => {
        install(name.includes('plugin') ? { providers: 'claude', plugins: 'backend', mode: 'plugin', scope: 'project' } : { providers: 'codex', plugins: 'core', scope: 'project' });
        addLegacyManaged(dir, [rel]);
        fs.writeFileSync(path.join(dir, rel), `# Riêng\n${BLOCK}\n`);
        act();
      });
      ok(readAt(dir, rel) === `# Riêng\n${BLOCK}\n`, `baseline-init AC3.4: ${name} ở project không sửa ${rel} có khối`);
      ok(noManaged(dir), `baseline-init AC3.4: ${name} ở project bỏ managed khỏi manifest`);
    }
  }

  // AC3.5: uninstall -g legacy — gỡ khối; symlink và marker hỏng thì bỏ qua kèm cảnh báo, không ném
  for (const kind of ['thường', 'symlink', 'marker hỏng']) {
    const dir = mkTmp('cwf-bi-35-');
    process.env.AIE_INSTALL_ROOT = dir;
    install({ providers: 'claude', plugins: 'core', scope: 'global' });
    addLegacyManaged(dir, ['.claude/CLAUDE.md']);
    fs.mkdirSync(path.join(dir, '.claude'), { recursive: true });
    const abs = path.join(dir, '.claude/CLAUDE.md');
    const target = path.join(mkTmp('cwf-bi-35t-'), 'CLAUDE.md');
    const content = kind === 'marker hỏng' ? `# Riêng\n${MARK}\nthiếu END\n` : `# Riêng\n${BLOCK}\n`;
    fs.rmSync(abs, { force: true });
    if (kind === 'symlink') {
      fs.writeFileSync(target, content);
      // Windows không bật Developer Mode thì symlinkSync ném EPERM: bỏ ca, harness ok() không bắt ngoại lệ.
      try { fs.symlinkSync(target, abs, 'file'); } catch (e) { if (e.code !== 'EPERM') throw e; console.log('  (bỏ qua baseline-init AC3.5 symlink: không tạo được symlink)'); continue; }
    } else fs.writeFileSync(abs, content);
    let err = null;
    const warned = warnings(() => { try { uninstall({ providers: 'claude', scope: 'global' }); } catch (e) { err = e; } });
    if (kind === 'thường') ok(!err && readAt(dir, '.claude/CLAUDE.md') === '# Riêng\n\n', 'baseline-init AC3.5: uninstall -g gỡ khối legacy');
    else {
      ok(!err && (kind === 'symlink' ? fs.readFileSync(target, 'utf8') : readAt(dir, '.claude/CLAUDE.md')) === content,
        `baseline-init AC3.5: uninstall -g ${kind} — file không đổi, không ném`);
      ok(warned.some((w) => w.includes('.claude/CLAUDE.md')), `baseline-init AC3.5: uninstall -g ${kind} — có cảnh báo nêu file`);
    }
  }

  // AC3.5: managed[] trong manifest bị sửa tay (đường dẫn ngoài root, không phải chuỗi) → bỏ qua kèm cảnh báo, không đụng file ngoài
  {
    const dir = mkTmp('cwf-bi-35o-');
    process.env.AIE_INSTALL_ROOT = dir;
    install({ providers: 'claude', plugins: 'core', scope: 'global' });
    const victim = path.join(mkTmp('cwf-bi-35v-'), 'victim.md');
    const victimText = `# Của người khác\n${BLOCK}\n`;
    fs.writeFileSync(victim, victimText);
    addLegacyManaged(dir, [path.relative(dir, victim), 42]);
    let err = null;
    const warned = warnings(() => { try { uninstall({ providers: 'claude', scope: 'global' }); } catch (e) { err = e; } });
    ok(!err && fs.readFileSync(victim, 'utf8') === victimText, 'baseline-init AC3.5: uninstall -g không sửa file managed[] ngoài root, không ném');
    ok(warned.some((w) => w.includes('victim.md')) && warned.some((w) => w.includes('42')), 'baseline-init AC3.5: uninstall -g cảnh báo nêu giá trị managed[] ngoài root');
  }

  // AC4.x: aip check (doctor) cảnh báo khối baseline, chỉ đọc
  const END_MARK = '<!-- AI-ENGINEERING:END AGENTS_BASELINE -->';
  const TPL = fs.readFileSync(path.join(REPO, 'core/agents/AGENTS.template.md'), 'utf8');
  const CUR = TPL.slice(TPL.indexOf(MARK), TPL.indexOf(END_MARK) + END_MARK.length);
  const snapshotDir = (root) => {
    const out = {};
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const a = path.join(d, e.name);
        if (e.isDirectory()) walk(a); else out[a] = [fs.readFileSync(a, 'utf8'), fs.statSync(a).mtimeMs];
      }
    };
    walk(root);
    return JSON.stringify(out);
  };
  const checkWarnings = (files, scope = 'project') => {
    const dir = mkTmp('cwf-bi-4-');
    process.env.AIE_INSTALL_ROOT = dir;
    for (const [rel, text] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      fs.writeFileSync(path.join(dir, rel), text);
    }
    const before = snapshotDir(dir);
    let r = null, err = null;
    withFakeClaude(() => { try { r = check({ scope, doctor: true }); } catch (e) { err = e; } });
    return { warnings: (r && r.baseline && r.baseline.warnings) || [], err, untouched: snapshotDir(dir) === before };
  };
  const has = (ws, ...parts) => ws.some((w) => parts.every((x) => (x instanceof RegExp ? x.test(w) : w.includes(x))));

  for (const scope of ['project', 'global']) {
    for (const rel of ['.claude/CLAUDE.md', '.codex/AGENTS.md']) {
      const r = checkWarnings({ [rel]: `# Riêng\n${CUR}\n` }, scope);
      ok(!r.err && has(r.warnings, rel, 'aip update -g'), `baseline-init AC4.1: check ${scope} cảnh báo khối baseline ở ${rel} (gợi ý aip update -g)`);
    }
    const none = checkWarnings({ '.claude/CLAUDE.md': '# Riêng\n' }, scope);
    ok(!none.err && none.warnings.length === 0, `baseline-init AC4.1: check ${scope} không cảnh báo khi file global không có khối`);
  }

  for (const [name, text, stale] of [
    ['khối cũ', `# Riêng\n${BLOCK}\n`, true],
    ['khối bằng template', `# Riêng\n${CUR}\n`, false],
    ['khối bằng template, CRLF', `# Riêng\r\n${CUR.replace(/\n/g, '\r\n')}\r\n`, false],
  ]) {
    const r = checkWarnings({ 'AGENTS.md': text, 'CLAUDE.md': '@AGENTS.md\n' });
    ok(!r.err && has(r.warnings, 'AGENTS.md', 'aip init') === stale && r.warnings.length === (stale ? 1 : 0),
      `baseline-init AC4.2: check project ${name} → ${stale ? 'cảnh báo cũ' : 'không cảnh báo'}`);
  }

  for (const [name, claude, warn] of [
    ['thiếu import', '# Rule\n', true],
    ['còn khối', `@AGENTS.md\n${CUR}\n`, true],
    ['đã import, không khối', '@AGENTS.md\n# Rule\n', false],
  ]) {
    const r = checkWarnings({ 'AGENTS.md': `${CUR}\n`, 'CLAUDE.md': claude });
    ok(!r.err && has(r.warnings, 'CLAUDE.md', 'aip init') === warn && r.warnings.length === (warn ? 1 : 0),
      `baseline-init AC4.3: check project CLAUDE.md ${name} → ${warn ? 'cảnh báo' : 'không cảnh báo'}`);
  }

  for (const [name, files, warn] of [
    ['AGENTS.md marker hỏng', { 'AGENTS.md': `${MARK}\nthiếu END\n`, 'CLAUDE.md': '@AGENTS.md\n' }, 'AGENTS.md'],
    ['CLAUDE.md marker hỏng', { 'AGENTS.md': `${CUR}\n`, 'CLAUDE.md': `@AGENTS.md\n${MARK}\n` }, 'CLAUDE.md'],
    ['chưa có AGENTS.md', {}, null],
    ['chưa có AGENTS.md, CLAUDE.md riêng chưa import', { 'CLAUDE.md': '# Rule riêng\n' }, null],
    ['chưa có AGENTS.md, CLAUDE.md marker hỏng', { 'CLAUDE.md': `${MARK}\nthiếu END\n` }, 'CLAUDE.md'],
    ['AGENTS.md không marker', { 'AGENTS.md': '# Riêng\n', 'CLAUDE.md': '@AGENTS.md\n' }, null],
    ['AGENTS.md không marker, CLAUDE.md riêng chưa import', { 'AGENTS.md': '# Riêng\n', 'CLAUDE.md': '# Rule\n' }, null],
  ]) {
    const r = checkWarnings(files);
    ok(!r.err && (warn ? has(r.warnings, warn, /hỏng/) : r.warnings.length === 0),
      `baseline-init AC4.4: check ${name} → ${warn ? 'cảnh báo marker hỏng' : 'không cảnh báo'}, không ném`);
    ok(r.untouched, `baseline-init AC4.5: check ${name} không tạo/sửa file`);
  }
  // CLAUDE.md còn khối hợp lệ luôn bị nhắc gỡ, kể cả khi AGENTS.md chưa có hoặc chưa có khối; "thiếu @AGENTS.md" thì không.
  for (const [name, files] of [
    ['chưa có AGENTS.md, CLAUDE.md chứa khối', { 'CLAUDE.md': `# Rule\n${CUR}\n` }],
    ['AGENTS.md không marker, CLAUDE.md chứa khối', { 'AGENTS.md': '# Riêng\n', 'CLAUDE.md': `# Rule\n${CUR}\n` }],
  ]) {
    const r = checkWarnings(files);
    ok(!r.err && r.warnings.length === 1 && has(r.warnings, 'CLAUDE.md', 'còn khối', 'aip init') && !has(r.warnings, '@AGENTS.md'),
      `baseline-init AC4.4: check ${name} → cảnh báo còn khối, không báo thiếu @AGENTS.md`);
    ok(r.untouched, `baseline-init AC4.5: check ${name} không tạo/sửa file`);
  }
  // init bỏ qua symlink nên check không được gợi ý `aip init` cho file là link (hoặc cho CLAUDE.md khi AGENTS.md là link).
  for (const rel of ['AGENTS.md', 'CLAUDE.md']) {
    const dir = mkTmp('cwf-bi-4l-');
    process.env.AIE_INSTALL_ROOT = dir;
    const target = path.join(mkTmp('cwf-bi-4lt-'), rel);
    fs.writeFileSync(target, `# đích\n${BLOCK}\n`);
    try { fs.symlinkSync(target, path.join(dir, rel), 'file'); } catch (e) { if (e.code !== 'EPERM') throw e; console.log('  (bỏ qua baseline-init AC4.2 symlink: không tạo được symlink)'); continue; }
    fs.writeFileSync(path.join(dir, rel === 'AGENTS.md' ? 'CLAUDE.md' : 'AGENTS.md'), rel === 'AGENTS.md' ? '# Rule chưa import\n' : `${CUR}\n`);
    let r = null;
    withFakeClaude(() => { r = check({ scope: 'project', doctor: true }); });
    ok(r.baseline.warnings.length === 0, `baseline-init AC4.2: check không gợi ý aip init khi ${rel} là symlink (${r.baseline.warnings.join(' | ')})`);
  }
  {
    const dir = mkTmp('cwf-bi-45-');
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), `# Riêng\n${BLOCK}\n`);
    const BIN = mkTmp('cwf-bi-45bin-');
    fs.writeFileSync(path.join(BIN, 'claude.cmd'), '@exit /b 0\r\n');
    fs.writeFileSync(path.join(BIN, 'claude'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
    const res = spawnSync(process.execPath, [path.join(REPO, 'cli/index.mjs'), 'check'],
      { cwd: dir, encoding: 'utf8', env: { ...process.env, AIE_INSTALL_ROOT: dir, PATH: `${BIN}${path.delimiter}${process.env.PATH}` } });
    ok(res.status === 0 && /AGENTS\.md/.test(res.stdout) && /aip init/.test(res.stdout),
      `baseline-init AC4.5: aip check in cảnh báo và thoát mã 0 (status ${res.status})`);
  }
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── skill draft nằm ở build/claude/drafts/ nhưng skills-mode vẫn cài được (R6) ─────────────
{
  const TMP_D = mkTmp('cwf-draft-');
  process.env.AIE_INSTALL_ROOT = TMP_D;
  try {
    const a = parse(['install', '--provider', 'claude', '--skill', 'data/data-init']);
    const plugins = (a.skill.length && !a.pluginExplicit) ? [] : a.plugin;
    install({ providers: a.provider, plugins, skills: a.skill, scope: 'project', mode: a.mode });
    ok(fs.existsSync(path.join(TMP_D, '.claude', 'skills', 'data-init', 'SKILL.md')),
      'install claude skills-mode: cài được skill draft từ drafts/');
    ok(!fs.existsSync(path.join(TMP_D, '.claude', 'skills', 'data-db-migration', 'SKILL.md')),
      'install claude skills-mode: skill draft không kéo skill published anh em');
  } finally {
    fs.rmSync(TMP_D, { recursive: true, force: true });
    process.env.AIE_INSTALL_ROOT = TMP;
  }
}

// ── partial uninstall: entry nhiều plugin, gỡ 1 plugin -> GIỮ phần còn lại ────
{
  const TMP_P = mkTmp('cwf-partial-');
  process.env.AIE_INSTALL_ROOT = TMP_P;
  install({ providers: 'claude', plugins: ['backend', 'frontend'], scope: 'project' });
  uninstall({ providers: 'claude', plugins: 'backend', scope: 'project' });
  const E = (rel) => fs.existsSync(path.join(TMP_P, rel));
  ok(!E('.claude/skills/backend-init/SKILL.md'), 'partial uninstall: backend đã gỡ');
  ok(E('.claude/skills/frontend-init/SKILL.md'), 'partial uninstall: frontend còn lại');
  const mf = JSON.parse(fs.readFileSync(path.join(TMP_P, '.ai-engineering/manifest.json'), 'utf8'));
  const ce = mf.installs.find((e) => e.provider === 'claude');
  ok(ce && ce.plugins.includes('frontend') && !ce.plugins.includes('backend'),
    'partial uninstall: manifest còn frontend, hết backend');
  fs.rmSync(TMP_P, { recursive: true, force: true });
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── skill-granular: gỡ LẺ 1 skill của một khối → giữ các skill còn lại ────────
// Khối backend "vỡ" thành skills lẻ (8 skill trừ 1); core vẫn whole (default-whole-core) nên
// git-workflow + principles còn nguyên.
{
  const TMP_RU = mkTmp('cwf-skill-rm-');
  process.env.AIE_INSTALL_ROOT = TMP_RU;
  install({ providers: 'claude', plugins: 'backend', scope: 'project' }); // nguyên khối
  uninstall({ providers: 'claude', skills: ['backend/backend-testing'], scope: 'project' });
  const E = (rel) => fs.existsSync(path.join(TMP_RU, rel));
  ok(!E('.claude/skills/backend-testing/SKILL.md'), 'gỡ-lẻ: backend-testing đã gỡ');
  ok(E('.claude/skills/backend-init/SKILL.md'), 'gỡ-lẻ: backend-init còn lại');
  ok(E('.claude/skills/backend-principles/SKILL.md'), 'gỡ-lẻ: baseline backend-principles còn');
  ok(E('.claude/skills/principles/SKILL.md') && E('.claude/skills/git-workflow/SKILL.md'),
    'gỡ-lẻ: core whole vẫn còn (principles + git-workflow)');
  const mf = JSON.parse(fs.readFileSync(path.join(TMP_RU, '.ai-engineering/manifest.json'), 'utf8'));
  const ce = mf.installs.find((e) => e.provider === 'claude');
  ok(!ce.plugins.includes('backend') && ce.skills.includes('backend/backend-init')
    && !ce.skills.includes('backend/backend-testing'),
    'gỡ-lẻ: khối backend "vỡ" thành skills lẻ, hết backend-testing');
  ok(ce.plugins.includes('core'),
    'gỡ-lẻ: core vẫn whole trong manifest (default-whole-core giữ nguyên)');
  ok(mf.installs.length === 1 && mf.installs[0].provider === 'claude',
    'gỡ-lẻ: KHÔNG rò rỉ sang provider khác (chỉ còn entry claude)');
  ok(!E('.cursor/skills/backend-init/SKILL.md') && !E('.codex/skills/backend-init/SKILL.md')
    && !E('.agents/skills/backend-init/SKILL.md'),
    'gỡ-lẻ: không tạo cây .cursor/.codex/.agents ngoài ý muốn');
  fs.rmSync(TMP_RU, { recursive: true, force: true });
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── update: empty manifest + reinstall (tái quét) + regression phát hiện SKILL MỚI ──────────
{
  // empty manifest → update không làm gì (pull=false: không đụng git)
  const TMP_E = mkTmp('cwf-upd-empty-');
  process.env.AIE_INSTALL_ROOT = TMP_E;
  const re = update({ scope: 'project', pull: false });
  ok(re.empty === true && re.entries.length === 0, 'update: manifest trống → empty, không cập nhật gì');
  fs.rmSync(TMP_E, { recursive: true, force: true });

  // integration: cài claude backend rồi update (pull=false) → reinstall (tái quét), skill vẫn còn
  const TMP_UP = mkTmp('cwf-upd-int-');
  process.env.AIE_INSTALL_ROOT = TMP_UP;
  install({ providers: 'claude', plugins: 'backend', scope: 'project' });
  const ru = update({ scope: 'project', pull: false });
  const be = ru.entries.find((e) => e.provider === 'claude');
  ok(be && be.action === 'reinstall', 'update: entry skills-mode → reinstall (tái quét build)');
  ok(fs.existsSync(path.join(TMP_UP, '.claude/skills/backend-init/SKILL.md')), 'update: skill vẫn còn sau update');
  fs.rmSync(TMP_UP, { recursive: true, force: true });

  // REGRESSION (root cause): skill dùng chung MỚI của core (git-workflow) phải xuất hiện sau update
  // dù bản cài trước đó KHÔNG có nó. Mô phỏng "cài trước khi git-workflow tồn tại" = xoá link/skill
  // git-workflow rồi update. Trước fix: symlink-pass giữ nguyên tập link cũ → git-workflow BỎ SÓT.
  const TMP_NEW = mkTmp('cwf-upd-new-');
  process.env.AIE_INSTALL_ROOT = TMP_NEW;
  install({ providers: 'claude', plugins: 'backend', scope: 'project' });
  const gwf = path.join(TMP_NEW, '.claude/skills/git-workflow');
  ok(fs.existsSync(gwf), 'regression precondition: git-workflow (core) được cài từ đầu');
  fs.rmSync(gwf, { recursive: true, force: true }); // giả lập bản cài cũ chưa có git-workflow
  ok(!fs.existsSync(gwf), 'regression: đã xoá git-workflow để mô phỏng bản cài cũ');
  update({ scope: 'project', pull: false });
  ok(fs.existsSync(path.join(gwf, 'SKILL.md')), 'regression: update TÁI TẠO git-workflow (phát hiện skill mới của core)');
  ok(fs.existsSync(path.join(TMP_NEW, '.claude/skills/backend-init/SKILL.md')), 'regression: skill cũ không bị mất');
  fs.rmSync(TMP_NEW, { recursive: true, force: true });

  process.env.AIE_INSTALL_ROOT = TMP; // khôi phục cho round-trip chính
}

// ── update: khối nhận skill MỚI; skill-lẻ KHÔNG kéo anh em; check trả skills ──
{
  const TMP_U2 = mkTmp('cwf-upd-skill-');
  process.env.AIE_INSTALL_ROOT = TMP_U2;
  install({ providers: 'claude', skills: ['backend/backend-init'], scope: 'project' }); // cài LẺ
  const chk = check({ scope: 'project' }).installs.find((e) => e.provider === 'claude');
  ok(Array.isArray(chk.skills) && chk.skills.includes('backend/backend-init'),
    'check: trả danh sách skills hiệu lực');
  // update: skill-lẻ chỉ refresh, KHÔNG kéo backend-testing (skill anh em)
  update({ scope: 'project', pull: false });
  ok(!fs.existsSync(path.join(TMP_U2, '.claude/skills/backend-testing/SKILL.md')),
    'update skill-lẻ: KHÔNG tự kéo skill anh em');
  ok(fs.existsSync(path.join(TMP_U2, '.claude/skills/backend-init/SKILL.md')),
    'update skill-lẻ: skill đã chọn vẫn còn (refresh)');
  fs.rmSync(TMP_U2, { recursive: true, force: true });
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── update: skill lẻ đã gỡ khỏi nguồn (vd workflow bị bỏ) không làm update ném lỗi ──
{
  const TMP_RT = mkTmp('cwf-upd-retired-');
  process.env.AIE_INSTALL_ROOT = TMP_RT;
  install({ providers: 'claude', skills: ['backend/backend-init'], scope: 'project' });
  const mf = path.join(TMP_RT, '.ai-engineering', 'manifest.json');
  const m = JSON.parse(fs.readFileSync(mf, 'utf8'));
  m.installs.find((e) => e.provider === 'claude').skills.push('workflows/workflow-retired');
  fs.writeFileSync(mf, JSON.stringify(m, null, 2));
  let threw = null;
  const warnOrig = console.warn;
  const warned = [];
  console.warn = (...a) => { warned.push(a.join(' ')); };
  try { update({ scope: 'project', pull: false }); } catch (err) { threw = err; } finally { console.warn = warnOrig; }
  ok(threw === null, `update: skill đã gỡ khỏi nguồn không làm update ném lỗi (${threw?.message})`);
  ok(warned.filter((w) => w.includes('workflows/workflow-retired')).length === 1,
    `update: cảnh báo skill đã gỡ in đúng 1 lần (=${warned.filter((w) => w.includes('workflows/workflow-retired')).length})`);
  const after = JSON.parse(fs.readFileSync(mf, 'utf8')).installs.find((e) => e.provider === 'claude');
  ok(after && !after.skills.includes('workflows/workflow-retired'), 'update: manifest bỏ skill đã gỡ khỏi nguồn');
  ok(fs.existsSync(path.join(TMP_RT, '.claude/skills/backend-init/SKILL.md')), 'update: skill còn trong nguồn vẫn được cài lại');
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── uninstall lẻ: manifest còn skill đã gỡ khỏi nguồn → không ném lỗi, không mất skill được giữ ──
{
  const TMP_RU2 = mkTmp('cwf-uninst-retired-');
  process.env.AIE_INSTALL_ROOT = TMP_RU2;
  install({ providers: 'claude', skills: ['backend/backend-init', 'backend/backend-testing'], scope: 'project' });
  const mf = path.join(TMP_RU2, '.ai-engineering', 'manifest.json');
  const m = JSON.parse(fs.readFileSync(mf, 'utf8'));
  m.installs.find((e) => e.provider === 'claude').skills.push('workflows/workflow-retired');
  fs.writeFileSync(mf, JSON.stringify(m, null, 2));
  let threw = null;
  try { uninstall({ skills: ['backend/backend-init'], scope: 'project' }); } catch (err) { threw = err; }
  ok(threw === null, `uninstall lẻ: skill đã gỡ khỏi nguồn trong manifest không làm uninstall ném lỗi (${threw?.message})`);
  ok(fs.existsSync(path.join(TMP_RU2, '.claude/skills/backend-testing/SKILL.md')), 'uninstall lẻ: skill được giữ vẫn còn cài');
  ok(!fs.existsSync(path.join(TMP_RU2, '.claude/skills/backend-init/SKILL.md')), 'uninstall lẻ: skill được chọn đã gỡ');
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── update FILTER: chỉ làm tươi entry khớp --provider/--plugin; không khớp → noMatch ──
{
  const TMP_UF = mkTmp('cwf-upd-filter-');
  process.env.AIE_INSTALL_ROOT = TMP_UF;
  install({ providers: 'claude', plugins: 'backend', scope: 'project' });
  install({ providers: 'cursor', plugins: 'frontend', scope: 'project' });

  // lọc theo provider: chỉ cursor được build + reinstall
  const rProv = update({ scope: 'project', pull: false, providers: 'cursor' });
  ok(JSON.stringify(rProv.built) === '["cursor"]', 'update --provider: chỉ build provider khớp (cursor)');
  ok(rProv.entries.length === 1 && rProv.entries[0].provider === 'cursor',
    'update --provider: chỉ refresh entry cursor, không đụng claude');

  // lọc theo plugin: chỉ entry chứa backend (claude)
  const rPlug = update({ scope: 'project', pull: false, plugins: 'backend' });
  ok(rPlug.entries.length === 1 && rPlug.entries[0].provider === 'claude',
    'update --plugin backend: chỉ refresh entry chứa backend (claude)');

  // lọc không khớp entry nào → noMatch, không build gì
  const rNo = update({ scope: 'project', pull: false, plugins: 'data' });
  ok(rNo.noMatch === true && rNo.entries.length === 0 && rNo.built.length === 0,
    'update --plugin data: không entry khớp → noMatch, không build');

  // không filter (mặc định) → cả hai entry
  const rAll = update({ scope: 'project', pull: false });
  ok(rAll.entries.length === 2 && !rAll.noMatch, 'update không filter: làm tươi mọi entry');
  fs.rmSync(TMP_UF, { recursive: true, force: true });
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── narrowing: chọn LẺ core/principles → KHÔNG kéo git-workflow (Q2) ──────────
{
  const TMP_NW = mkTmp('cwf-narrow-');
  process.env.AIE_INSTALL_ROOT = TMP_NW;
  install({ providers: 'claude', skills: ['core/principles'], scope: 'project' });
  const E = (rel) => fs.existsSync(path.join(TMP_NW, rel));
  ok(E('.claude/skills/principles/SKILL.md'), 'narrow: core/principles có');
  ok(!E('.claude/skills/git-workflow/SKILL.md'), 'narrow: git-workflow KHÔNG cài khi chọn lẻ core/principles');
  fs.rmSync(TMP_NW, { recursive: true, force: true });
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── CLI seam: --skill KHÔNG kèm --plugin → chỉ cài skill đó, KHÔNG cài mọi plugin ──
{
  const TMP_CLI = mkTmp('cwf-cli-');
  process.env.AIE_INSTALL_ROOT = TMP_CLI;
  const a = parse(['install', '--provider', 'claude', '--skill', 'backend/backend-init']);
  const plugins = (a.skill.length && !a.pluginExplicit) ? [] : a.plugin;
  install({ providers: a.provider, plugins, skills: a.skill, scope: 'project', mode: a.mode });
  const E = (rel) => fs.existsSync(path.join(TMP_CLI, rel));
  ok(E('.claude/skills/backend-init/SKILL.md'), 'cli-skill: backend-init được cài');
  ok(!E('.claude/skills/frontend-init/SKILL.md'), 'cli-skill: KHÔNG cài frontend (không lan ra mọi plugin)');
  ok(E('.claude/skills/principles/SKILL.md'), 'cli-skill: core principles vẫn có');
  fs.rmSync(TMP_CLI, { recursive: true, force: true });
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── CLI seam: uninstall --provider/--plugin (KHÔNG --skill) vẫn gỡ thật ────────
// index.mjs truyền skills=args.skill (mặc định []). [] phải được coi là "không lọc theo skill",
// KHÔNG phải "lọc theo tập rỗng" (khiến matched luôn false → gỡ 0 file).
{
  const TMP_UR = mkTmp('cwf-cli-rm-');
  process.env.AIE_INSTALL_ROOT = TMP_UR;
  const E = (rel) => fs.existsSync(path.join(TMP_UR, rel));

  // gỡ theo --plugin: giữ core, xoá backend
  install({ providers: 'cursor', plugins: 'backend', scope: 'project' });
  const ap = parse(['uninstall', '--provider', 'cursor', '--plugin', 'backend']);
  const rp = uninstall({ providers: ap.provider, plugins: ap.plugin, skills: ap.skill, scope: 'project' });
  ok(rp.removed > 0, 'cli-uninstall --plugin: gỡ >0 file (args.skill=[] không làm matched luôn false)');
  ok(!E('.cursor/skills/backend-init/SKILL.md'), 'cli-uninstall --plugin: backend đã gỡ khỏi đĩa');
  ok(E('.cursor/skills/git-workflow/SKILL.md'), 'cli-uninstall --plugin: core còn lại');

  // gỡ theo --provider (plugin=all): xoá sạch provider
  const av = parse(['uninstall', '--provider', 'cursor']);
  const rv = uninstall({ providers: av.provider, plugins: av.plugin, skills: av.skill, scope: 'project' });
  ok(rv.removed > 0, 'cli-uninstall --provider: gỡ >0 file (không kẹt vì skills=[])');
  ok(!E('.cursor/skills/git-workflow/SKILL.md'), 'cli-uninstall --provider: đã gỡ sạch cursor');
  fs.rmSync(TMP_UR, { recursive: true, force: true });
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── antigravity (layout 'agents'): full luồng tường minh + regression managed-block symlink ─────
// antigravity KHÔNG thuộc PROVIDERS (không wizard/--all) nhưng cài được khi gọi tường minh.
// Layout 1 plugin: AGENTS.md + docs/workflow/<skill>/ ở gốc. AGENTS.md là artifact SINH SẴN (đã
// inline baseline) ship qua symlink → install KHÔNG được merge managed block (ghi xuyên vào nguồn build).
{
  const BUILD_AGENTS = path.join(REPO, 'build/antigravity/backend/AGENTS.md');
  const MARK = '<!-- AI-ENGINEERING:BEGIN AGENTS_BASELINE -->';

  // A) vòng đời đầy đủ: install khối → gỡ lẻ → update → gỡ provider (một scope)
  const TA = mkTmp('cwf-agy-');
  process.env.AIE_INSTALL_ROOT = TA;
  const A = (rel) => fs.existsSync(path.join(TA, rel));
  install({ providers: 'antigravity', plugins: 'backend', scope: 'project' });
  ok(A('AGENTS.md'), 'agy: AGENTS.md ở gốc (plugin-level)');
  ok(A('docs/workflow/backend-init/SKILL.md'), 'agy: docs/workflow/backend-init');
  ok(A('docs/workflow/git-workflow/SKILL.md'), 'agy: core git-workflow gộp vào docs/workflow');
  ok(!fs.readFileSync(BUILD_AGENTS, 'utf8').includes(MARK),
    'agy regression: install KHÔNG ghi managed block xuyên symlink vào nguồn build');
  const ce = JSON.parse(fs.readFileSync(path.join(TA, '.ai-engineering/manifest.json'), 'utf8'))
    .installs.find((e) => e.provider === 'antigravity');
  ok(ce && (!ce.managed || ce.managed.length === 0),
    'agy: entry KHÔNG track managed AGENTS.md (governance đã trong artifact sinh sẵn)');
  // gỡ lẻ 1 skill → giữ phần còn lại
  uninstall({ providers: 'antigravity', skills: ['backend/backend-testing'], scope: 'project' });
  ok(!A('docs/workflow/backend-testing/SKILL.md'), 'agy gỡ-lẻ: backend-testing đã gỡ');
  ok(A('docs/workflow/backend-init/SKILL.md'), 'agy gỡ-lẻ: backend-init còn');
  // update --provider antigravity → reinstall, không mất file
  const ru = update({ scope: 'project', pull: false, providers: 'antigravity' });
  ok(ru.entries.some((e) => e.provider === 'antigravity' && e.action === 'reinstall'),
    'agy update: entry reinstall');
  ok(A('docs/workflow/backend-init/SKILL.md'), 'agy update: skill còn sau update');
  // gỡ nguyên provider → sạch
  uninstall({ providers: 'antigravity', scope: 'project' });
  ok(!A('docs/workflow/backend-init/SKILL.md'), 'agy gỡ provider: skills đã gỡ');
  ok(check({ scope: 'project' }).installs.length === 0, 'agy gỡ provider: manifest trống');
  ok(!fs.readFileSync(BUILD_AGENTS, 'utf8').includes(MARK),
    'agy regression: hết vòng đời, nguồn build vẫn không có managed marker');
  fs.rmSync(TA, { recursive: true, force: true });

  // B) install LẺ 1 skill → chỉ skill đó + git-workflow, không kéo anh em
  const TB = mkTmp('cwf-agy-skill-');
  process.env.AIE_INSTALL_ROOT = TB;
  const B = (rel) => fs.existsSync(path.join(TB, rel));
  install({ providers: 'antigravity', skills: ['backend/backend-init'], scope: 'project' });
  ok(B('docs/workflow/backend-init/SKILL.md'), 'agy skill-lẻ: backend-init có');
  ok(B('docs/workflow/git-workflow/SKILL.md'), 'agy skill-lẻ: core git-workflow đi kèm');
  ok(!B('docs/workflow/backend-testing/SKILL.md'), 'agy skill-lẻ: KHÔNG kéo skill anh em');
  fs.rmSync(TB, { recursive: true, force: true });

  // C) Skill không kèm asset build ra file phẳng `docs/workflow/<id>.md`; phải được cài và gỡ như skill dạng thư mục.
  const BUILD_AGY = path.join(REPO, 'build/antigravity');
  const skillNames = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).map((n) => n.replace(/\.md$/, '')).sort() : []);
  const builtSkills = (id) => skillNames(path.join(BUILD_AGY, id, 'docs/workflow'));
  const sameAsBuild = (id, dest, label) => {
    const got = skillNames(path.join(dest, 'docs/workflow'));
    const want = builtSkills(id);
    const miss = want.filter((n) => !got.includes(n));
    const extra = got.filter((n) => !want.includes(n));
    ok(!miss.length && !extra.length, `AC3.1: ${label} lệch tập skill, thiếu: [${miss.join(', ')}], thừa: [${extra.join(', ')}]`);
  };
  const agyCase = (opts, assert) => {
    const dir = mkTmp('cwf-agy-flat-');
    process.env.AIE_INSTALL_ROOT = dir;
    install({ providers: 'antigravity', scope: 'project', ...opts });
    const roots = assert(dir);
    uninstall({ providers: 'antigravity', scope: 'project' });
    for (const r of roots) {
      ok(skillNames(path.join(r, 'docs/workflow')).length === 0, `AC3.1: gỡ xong không còn skill ở ${path.relative(dir, r) || '.'}`);
    }
    fs.rmSync(dir, { recursive: true, force: true });
  };
  for (const id of fs.readdirSync(BUILD_AGY).filter((n) => n !== 'core')) {
    agyCase({ plugins: id }, (dir) => {
      sameAsBuild(id, dir, `cài antigravity ${id}`);
      return [dir];
    });
  }
  agyCase({ plugins: ['data', 'engineering'] }, (dir) => ['data', 'engineering'].map((id) => {
    const dest = path.join(dir, 'cowork-antigravity', id);
    sameAsBuild(id, dest, `cài nhiều plugin, bundle ${id}`);
    return dest;
  }));
  agyCase({ skills: ['data/data-olap-ingest'] }, (dir) => {
    ok(fs.existsSync(path.join(dir, 'docs/workflow/data-olap-ingest.md')), 'AC3.1: chọn lẻ skill phẳng vẫn được cài');
    ok(!fs.existsSync(path.join(dir, 'docs/workflow/data-init')), 'AC3.1: chọn lẻ không kéo skill anh em');
    return [dir];
  });

  // D) Bản core riêng chỉ đặt khi không plugin nào khác được cài: rule/AGENTS.md của plugin đã inline principles core.
  const core = loadCore();
  // Chỉ dùng cho cursor và antigravity: hai bản này đã lọc nội dung riêng Claude.
  const principles = neutralize('AGENTS.md', core.principles).trim();
  const coreSkills = core.stages.map((s) => s.id).sort();
  const textOf = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');
  {
    const dir = mkTmp('cwf-agy-core-');
    process.env.AIE_INSTALL_ROOT = dir;
    const agents = () => textOf(path.join(dir, 'AGENTS.md'));
    const skillsNow = () => skillNames(path.join(dir, 'docs/workflow'));

    install({ providers: 'antigravity', plugins: 'core', scope: 'project' });
    ok(agents().includes(principles), 'AC3.5: chỉ cài core có AGENTS.md mang principles core');
    ok(skillsNow().join() === coreSkills.join(), `AC3.5: chỉ cài core đủ skill core, đang có: ${skillsNow().join(', ')}`);

    install({ providers: 'antigravity', plugins: ['backend', 'data'], scope: 'project' });
    ok(!fs.existsSync(path.join(dir, 'cowork-antigravity/core')), 'AC3.5: có plugin khác thì không đặt bundle core riêng');
    ok(!agents() && !skillsNow().length, 'AC3.5: chuyển sang nhiều plugin không để sót file core ở gốc');
    for (const id of ['backend', 'data']) sameAsBuild(id, path.join(dir, 'cowork-antigravity', id), `core + nhiều plugin, bundle ${id}`);

    uninstall({ providers: 'antigravity', plugins: ['backend', 'data'], scope: 'project' });
    ok(agents().includes(principles) && skillsNow().join() === coreSkills.join(), 'AC3.5: gỡ hết plugin thì bản core có lại');
    uninstall({ providers: 'antigravity', scope: 'project' });
    ok(!agents() && !skillsNow().length, 'AC3.5: gỡ hết không còn file core');

    install({ providers: 'antigravity', skills: ['core/aip-status'], scope: 'project' });
    ok(agents().includes(principles) && skillsNow().join() === 'aip-status', `AC3.5: chọn lẻ skill core, đang có: ${skillsNow().join(', ')}`);
    uninstall({ providers: 'antigravity', scope: 'project' });
    fs.rmSync(dir, { recursive: true, force: true });
  }
  {
    const dir = mkTmp('cwf-cursor-core-');
    process.env.AIE_INSTALL_ROOT = dir;
    const rulesDir = path.join(dir, '.cursor/rules');
    const rules = () => (fs.existsSync(rulesDir) ? fs.readdirSync(rulesDir).sort().join() : '');

    install({ providers: 'cursor', plugins: 'core', scope: 'project' });
    ok(rules() === 'core-00-principles.mdc', `AC3.3: chỉ cài core có đúng rule core, đang có: ${rules()}`);
    const rule = textOf(path.join(rulesDir, 'core-00-principles.mdc'));
    ok(/^---\n[\s\S]*?\nalwaysApply: true\n---\n/.test(rule) && rule.includes(principles), 'AC3.3: rule core alwaysApply và mang principles core');

    install({ providers: 'cursor', plugins: 'frontend', scope: 'project' });
    ok(rules() === 'frontend-00-principles.mdc', `AC3.3: có plugin khác thì chỉ còn rule của plugin, đang có: ${rules()}`);
    uninstall({ providers: 'cursor', plugins: 'frontend', scope: 'project' });
    ok(rules() === 'core-00-principles.mdc', `AC3.3: gỡ plugin thì rule core có lại, đang có: ${rules()}`);
    uninstall({ providers: 'cursor', scope: 'project' });
    ok(!rules(), 'AC3.3: gỡ hết không còn rule');
    fs.rmSync(dir, { recursive: true, force: true });
  }

  // E) Gỡ bản cài không được lấy mất dữ liệu của người dùng.
  const manifestOf = (dir) => path.join(dir, '.ai-engineering/manifest.json');
  const editEntry = (dir, edit) => {
    const m = JSON.parse(fs.readFileSync(manifestOf(dir), 'utf8'));
    edit(m.installs[0]);
    fs.writeFileSync(manifestOf(dir), JSON.stringify(m));
  };
  const warnings = (fn) => {
    const got = [];
    const warn = console.warn;
    console.warn = (...a) => got.push(a.join(' '));
    try { fn(); } finally { console.warn = warn; }
    return got.join('\n');
  };
  // Bản cài copy (node_modules, hoặc không tạo được symlink) ghi AGENTS.md vào files[]; `aip init` ghi được khối vào đó.
  const copiedAgents = (extra) => {
    const dir = mkTmp('cwf-agy-copy-');
    process.env.AIE_INSTALL_ROOT = dir;
    install({ providers: 'antigravity', plugins: 'core', scope: 'project' });
    const file = path.join(dir, 'AGENTS.md');
    if (isLink(file)) {
      fs.rmSync(file);
      fs.copyFileSync(path.join(BUILD_AGY, 'core/AGENTS.md'), file);
      editEntry(dir, (e) => {
        e.links = e.links.filter((f) => f !== 'AGENTS.md');
        e.files.push('AGENTS.md');
      });
    }
    fs.appendFileSync(file, extra);
    return { dir, file, before: textOf(file) };
  };
  const block = '\n<!-- AI-ENGINEERING:BEGIN AGENTS_BASELINE -->\nkhối\n<!-- AI-ENGINEERING:END AGENTS_BASELINE -->\nDÒNG RIÊNG\n';
  for (const [name, act] of [
    ['cài lại', () => install({ providers: 'antigravity', plugins: 'core', scope: 'project' })],
    ['cài thêm plugin', () => install({ providers: 'antigravity', plugins: 'backend', scope: 'project' })],
    ['update', () => update({ scope: 'project', pull: false, providers: 'antigravity' })],
    ['uninstall', () => uninstall({ providers: 'antigravity', scope: 'project' })],
  ]) {
    const { dir, file, before } = copiedAgents(block);
    const out = warnings(act);
    ok(textOf(file) === before, `AC3.6: ${name} giữ nguyên AGENTS.md có khối baseline`);
    ok(/Giữ AGENTS\.md/.test(out), `AC3.6: ${name} cảnh báo nêu file được giữ`);
    fs.rmSync(dir, { recursive: true, force: true });
  }
  {
    const { dir, file } = copiedAgents('\nkhông có khối\n');
    uninstall({ providers: 'antigravity', scope: 'project' });
    ok(!fs.existsSync(file), 'AC3.6: AGENTS.md không có khối baseline vẫn được gỡ');
    fs.rmSync(dir, { recursive: true, force: true });
  }
  {
    // Manifest ghi link nhưng người dùng hoặc editor đã thay link bằng file thường rồi `aip init` ghi khối.
    const dir = mkTmp('cwf-agy-relinked-');
    process.env.AIE_INSTALL_ROOT = dir;
    install({ providers: 'antigravity', plugins: 'core', scope: 'project' });
    const file = path.join(dir, 'AGENTS.md');
    if (isLink(file)) {
      fs.rmSync(file);
      const mine = `${textOf(path.join(BUILD_AGY, 'core/AGENTS.md'))}${block}`;
      fs.writeFileSync(file, mine);
      uninstall({ providers: 'antigravity', scope: 'project' });
      ok(fs.existsSync(file) && textOf(file) === mine, 'AC3.6: link AGENTS.md đã thành file có khối baseline thì gỡ vẫn giữ');
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
  {
    const dir = mkTmp('cwf-escape-');
    const parent = path.join(dir, 'a');
    const proj = path.join(parent, 'proj');
    fs.mkdirSync(path.join(parent, 'target'), { recursive: true });
    fs.mkdirSync(proj);
    fs.writeFileSync(path.join(parent, 'victim.txt'), 'của người dùng');
    fs.symlinkSync(path.join(parent, 'target'), path.join(parent, 'victim-link'), 'junction');
    // Đường dẫn tuyệt đối có '..': resolve ra trong gốc còn join ra ngoài gốc.
    const sneaky = `/../../${proj.slice(path.parse(proj).root.length).split(path.sep).join('/')}/victim.txt`;
    const sneakyTarget = path.join(proj, sneaky);
    fs.mkdirSync(path.dirname(sneakyTarget), { recursive: true });
    fs.writeFileSync(sneakyTarget, 'của người dùng');
    process.env.AIE_INSTALL_ROOT = proj;
    install({ providers: 'antigravity', plugins: 'backend', scope: 'project' });
    editEntry(proj, (e) => {
      e.files.push('../victim.txt', sneaky);
      e.links.push('../victim-link');
    });
    const out = warnings(() => uninstall({ providers: 'antigravity', scope: 'project' }));
    ok(fs.existsSync(path.join(parent, 'victim.txt')), 'AC3.7: file ngoài gốc trong files[] không bị xoá');
    ok(fs.existsSync(sneakyTarget), 'AC3.7: đường dẫn tuyệt đối có ".." không xoá được file ngoài gốc');
    ok(isLink(path.join(parent, 'victim-link')), 'AC3.7: link ngoài gốc trong links[] không bị xoá');
    ok(out.includes('../victim.txt') && out.includes('../victim-link'), 'AC3.7: cảnh báo nêu đường dẫn bị bỏ qua');
    ok(!fs.existsSync(path.join(proj, 'AGENTS.md')), 'AC3.7: mục trong gốc vẫn được gỡ');
    fs.rmSync(dir, { recursive: true, force: true });
  }
  {
    // Giá trị của entry plugin-mode đi vào dòng lệnh `claude` (cmd.exe trên Windows).
    const BIN = mkTmp('cwf-inject-bin-');
    const calls = path.join(BIN, 'calls.log');
    fs.writeFileSync(path.join(BIN, 'claude.cmd'), `@echo %*>>"${calls}"\r\n`);
    fs.writeFileSync(path.join(BIN, 'claude'), `#!/bin/sh\necho "$@" >> "${calls}"\n`, { mode: 0o755 });
    const evil = 'x" & echo INJECTED & "';
    const good = { provider: 'claude', mode: 'plugin', plugins: ['backend'], scope: 'project',
      marketplace: 'aip-test-fake-mkt', cliScope: 'project', files: [], links: [] };
    for (const [field, value] of [['plugins', ['backend', evil]], ['marketplace', evil], ['cliScope', evil]]) {
      for (const [name, act] of [
        ['uninstall', () => uninstall({ providers: 'claude', scope: 'project' })],
        ['update', () => update({ scope: 'project', pull: false, providers: 'claude' })],
      ]) {
        const dir = mkTmp('cwf-inject-');
        process.env.AIE_INSTALL_ROOT = dir;
        fs.mkdirSync(path.dirname(manifestOf(dir)), { recursive: true });
        fs.writeFileSync(manifestOf(dir), JSON.stringify({ version: 1, installs: [{ ...good, [field]: value }] }));
        fs.rmSync(calls, { force: true });
        const saved = process.env.PATH;
        process.env.PATH = `${BIN}${path.delimiter}${saved}`;
        let out = '';
        try { out = warnings(act); } finally { process.env.PATH = saved; }
        ok(!fs.existsSync(calls), `AC3.8: ${name} không gọi claude khi ${field} trong manifest không hợp lệ`);
        ok(out.includes('INJECTED'), `AC3.8: ${name} cảnh báo nêu giá trị ${field} bị bỏ qua`);
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
  }
  process.env.AIE_INSTALL_ROOT = TMP;
}

try {
  // 1. install claude + backend (project)
  const r1 = install({ providers: 'claude', plugins: 'backend', scope: 'project' });
  ok(r1.results[0].count > 0, 'claude: có file được cài');
  ok(exists('.claude/skills/backend-init/SKILL.md'), 'claude: backend-init/SKILL.md');
  ok(exists('.claude/skills/principles/SKILL.md'), 'claude: core principles đi kèm');
  ok(exists('.claude/skills/backend-principles/SKILL.md'), 'claude: backend-principles (shared) đi kèm');
  ok(exists('.ai-engineering/manifest.json'), 'manifest được tạo');
  ok(typeof r1.results[0].linked === 'number' && typeof r1.results[0].copied === 'number',
    'results: có trường linked/copied');
  ok(r1.results[0].count === r1.results[0].linked + r1.results[0].copied,
    'results: count = linked + copied');
  // link mode: skill-dir là symlink/junction trỏ build/ (không phải copy)
  ok(isLink(path.join(TMP, '.claude/skills/backend-init')), 'claude: skill-dir là link (junction/symlink)');
  ok(r1.results[0].linked > 0, 'claude: có link được tạo (linked > 0)');

  // 2. install cursor + frontend (project) — rules (00-principles) + Agent Skills
  install({ providers: 'cursor', plugins: 'frontend', scope: 'project' });
  const rules = fs.existsSync(path.join(TMP, '.cursor/rules'))
    ? fs.readdirSync(path.join(TMP, '.cursor/rules')) : [];
  ok(rules.includes('frontend-00-principles.mdc'), 'cursor: 00-principles có prefix tránh đụng');
  ok(rules.every((f) => !f.endsWith('.mdc') || f === 'frontend-00-principles.mdc'),
    'cursor: không còn per-stage .mdc (chỉ 00-principles)');
  ok(exists('.cursor/skills/frontend-init/SKILL.md'), 'cursor: skill frontend-init');
  ok(exists('.cursor/skills/git-workflow/SKILL.md'), 'cursor: core git-workflow đi kèm');
  ok(isLink(path.join(TMP, '.cursor/skills/frontend-init')), 'cursor: skill-dir là link (junction/symlink)');
  ok(isLink(path.join(TMP, '.cursor/skills/git-workflow')), 'cursor: git-workflow skill-dir là link');

  // 3. install codex -> native skills vào .agents/skills/ (core đi kèm); agent TOML giữ .codex/agents/
  install({ providers: 'codex', plugins: 'data', scope: 'project' });
  ok(exists('.agents/skills/data-init/SKILL.md'), 'codex: skill-dir vào .agents/skills/');
  ok(!exists('.codex/skills'), 'codex: KHÔNG còn tạo .codex/skills');
  ok(exists('.agents/skills/principles/SKILL.md'), 'codex: core principles đi kèm');
  // skill có references -> ship references/ đi kèm SKILL.md (parity) — core git-workflow còn references/
  ok(exists('.agents/skills/git-workflow/references/branch-convention.md'), 'codex: references đi kèm SKILL.md');
  ok(isLink(path.join(TMP, '.agents/skills/data-init')), 'codex: skill-dir là link (junction/symlink)');

  // 4. check
  const c = check({ scope: 'project' });
  ok(c.installs.length === 3, 'check: liệt kê 3 install');
  ok(c.installs.every((e) => e.present === e.files), 'check: mọi file present');

  // 5. uninstall claude -> file claude mất, cursor/codex còn
  uninstall({ providers: 'claude', scope: 'project' });
  ok(!exists('.claude/skills/backend-init/SKILL.md'), 'uninstall claude: file đã xóa');
  ok(fs.existsSync(path.join(REPO, 'build/claude/plugins/backend/skills/backend-init/SKILL.md')),
    'uninstall claude: build/ nguồn KHÔNG bị xóa qua link');
  ok(exists('.agents/skills/data-init/SKILL.md'), 'uninstall claude: KHÔNG đụng codex');
  ok(exists('.cursor/skills/frontend-init/SKILL.md'), 'uninstall claude: KHÔNG đụng cursor skills');
  ok(check({ scope: 'project' }).installs.length === 2, 'check: còn 2 install');

  // 5b. uninstall cursor -> rules + skills sạch
  uninstall({ providers: 'cursor', scope: 'project' });
  ok(!exists('.cursor/rules/frontend-00-principles.mdc'), 'uninstall cursor: rules đã xóa');
  ok(!exists('.cursor/skills/frontend-init/SKILL.md'), 'uninstall cursor: skills đã xóa');
  ok(!exists('.cursor/skills/git-workflow/SKILL.md'), 'uninstall cursor: core skills đã xóa');
  ok(exists('.agents/skills/data-init/SKILL.md'), 'uninstall cursor: KHÔNG đụng codex');
  ok(check({ scope: 'project' }).installs.length === 1, 'check: còn 1 install (codex)');

  // 6. uninstall all -> manifest biến mất
  uninstall({ scope: 'project' });
  ok(!exists('.ai-engineering/manifest.json'), 'uninstall all: manifest đã dọn');
  ok(check({ scope: 'project' }).installs.length === 0, 'check: trống');
} finally {
  fs.rmSync(TMP, { recursive: true, force: true });
}

// ── workflows: catalog + closure + agent + provider chưa hỗ trợ ────────────────
{
  const cat = skillCatalog();
  ok(cat.plugins[1].id === 'workflows', 'skillCatalog: workflows đứng sau core');
  ok(cat.plugins[1].skillIds.includes('workflows/workflow-feature'), 'skillCatalog: có workflows/workflow-feature');
  const eff = effectiveSkills({ plugins: [], skills: ['workflows/workflow-feature'] });
  ok(eff.has('backend/backend-implement') && eff.has('engineering/engineering-quality-gate'),
    'effective: workflow kéo skill của agent (closure)');
  ok(!eff.has('workflows/workflows-principles'), 'effective: không sinh workflows-principles');
  ok(!effectiveSkills({ plugins: [], skills: ['workflows/workflow-feature'] }, { withDeps: false }).has('backend/backend-implement'),
    'effective withDeps=false: không kéo closure');
  const stripped = stripUnsupportedWorkflows('cursor', { provider: 'cursor', plugins: ['workflows', 'backend'], skills: ['workflows/workflow-bugfix'] });
  ok(!stripped.plugins.includes('workflows') && stripped.skills.length === 0 && stripped.plugins.includes('backend'),
    'stripUnsupportedWorkflows: cursor bỏ workflows, giữ plugin khác');

  const TMP_W = mkTmp('cwf-wf-');
  process.env.AIE_INSTALL_ROOT = TMP_W;
  const a = parse(['install', '--provider', 'claude', '--skill', 'workflows/workflow-feature']);
  const plugins = (a.skill.length && !a.pluginExplicit) ? [] : a.plugin;
  const r = install({ providers: a.provider, plugins, skills: a.skill, scope: 'project', mode: a.mode });
  const E = (rel) => fs.existsSync(path.join(TMP_W, rel));
  ok(E('.claude/skills/workflow-feature/SKILL.md'), 'cài workflow: SKILL.md của workflow');
  ok(E('.claude/skills/backend-implement/SKILL.md') && E('.claude/skills/frontend-code-review/SKILL.md'),
    'cài workflow: skill kéo theo được đặt');
  ok(E('.claude/agents/backend-implementer.md') && E('.claude/agents/engineering-quality-auditor.md'),
    'cài workflow: agent trong frontmatter agents được đặt');
  ok(!E('.claude/agents/ops-incident-investigator.md'), 'cài workflow: agent không liên quan KHÔNG đặt');
  ok(r.results[0].pulled.some((p) => p.from === 'workflow-feature'), 'cài workflow: result có danh sách kéo theo');
  const u = parse(['uninstall', '--provider', 'claude', '--skill', 'workflows/workflow-feature']);
  uninstall({ providers: u.provider, plugins: u.pluginExplicit ? u.plugin : [], skills: u.skill, scope: 'project' });
  ok(!E('.claude/skills/workflow-feature') && !E('.claude/skills/backend-implement') && !E('.claude/agents/backend-implementer.md'),
    'gỡ workflow: gỡ luôn phần kéo theo + agent');
  fs.rmSync(TMP_W, { recursive: true, force: true });

  const TMP_X = mkTmp('cwf-wfx-');
  process.env.AIE_INSTALL_ROOT = TMP_X;
  install({ providers: 'codex', skills: ['workflows/workflow-bugfix'], scope: 'project' });
  ok(fs.existsSync(path.join(TMP_X, '.agents/skills/workflow-bugfix/SKILL.md')), 'codex: cài workflow skill');
  ok(fs.existsSync(path.join(TMP_X, '.codex/agents/backend-test-writer.toml')), 'codex: đặt agent .toml');
  fs.rmSync(TMP_X, { recursive: true, force: true });
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── regression: results.push() phải dùng SELECTION ĐÃ STRIP (entry), khớp với manifest ───────
// Trước fix: results.push dùng effPlugins/skillsFinal (TRƯỚC khi stripUnsupportedWorkflows lọc)
// → với provider chưa hỗ trợ workflow (cursor/antigravity), dòng tóm tắt CLI (reportInstall) vẫn
// liệt kê workflows như đã cài dù manifest đã strip — mâu thuẫn với cảnh báo "chưa hỗ trợ workflow".
{
  const TMP_RS = mkTmp('cwf-wf-strip-');
  process.env.AIE_INSTALL_ROOT = TMP_RS;
  const r = install({ providers: 'cursor', skills: ['workflows/workflow-feature'], scope: 'project' });
  const res = r.results[0];
  ok(!res.plugins.includes('workflows') && !res.skills.includes('workflows/workflow-feature'),
    'results (cursor, chưa hỗ trợ workflow): plugins/skills KHÔNG chứa workflows (đã strip)');
  const mf = JSON.parse(fs.readFileSync(path.join(TMP_RS, '.ai-engineering/manifest.json'), 'utf8'));
  const ce = mf.installs.find((e) => e.provider === 'cursor');
  ok(JSON.stringify(res.plugins) === JSON.stringify(ce.plugins) && JSON.stringify(res.skills) === JSON.stringify(ce.skills),
    'results khớp ĐÚNG với manifest entry (cùng selection đã strip, không lệch)');
  fs.rmSync(TMP_RS, { recursive: true, force: true });
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── codex: đường cài .agents/skills, nâng cấp từ .codex/skills, giữ skill lạ ─────────────────
{
  const TMP_CX = mkTmp('cwf-codex-agents-');
  process.env.AIE_INSTALL_ROOT = TMP_CX;
  const P = (...r) => path.join(TMP_CX, ...r);
  const E = (rel) => fs.existsSync(P(rel));

  // Skill lạ do công cụ khác đặt trong ~/.agents/skills — install/uninstall không được đụng tới.
  fs.mkdirSync(P('.agents/skills/foreign-skill'), { recursive: true });
  fs.writeFileSync(P('.agents/skills/foreign-skill/SKILL.md'), '---\nname: foreign-skill\n---\n');

  // Bản cài cũ: manifest ghi link/file dưới .codex/skills (đường trước Phase 3).
  const plantLegacy = (R) => {
    const Q = (...r) => path.join(R, ...r);
    fs.mkdirSync(Q('old-src/old-linked'), { recursive: true });
    fs.writeFileSync(Q('old-src/old-linked/SKILL.md'), 'old');
    fs.mkdirSync(Q('.codex/skills'), { recursive: true });
    fs.symlinkSync(Q('old-src/old-linked'), Q('.codex/skills/old-linked'), process.platform === 'win32' ? 'junction' : 'dir');
    fs.mkdirSync(Q('.codex/skills/old-copied'), { recursive: true });
    fs.writeFileSync(Q('.codex/skills/old-copied/SKILL.md'), 'old');
    fs.mkdirSync(Q('.ai-engineering'), { recursive: true });
    fs.writeFileSync(Q('.ai-engineering/manifest.json'), JSON.stringify({
      version: 1,
      installs: [{
        provider: 'codex', plugins: ['core'], skills: [], scope: 'project',
        files: ['.codex/skills/old-copied/SKILL.md'], links: ['.codex/skills/old-linked'],
        managed: [], installedAt: '2026-01-01T00:00:00.000Z',
      }],
    }, null, 2));
  };
  plantLegacy(TMP_CX);
  const legacyCheck = check({ scope: 'project' }).installs[0];
  ok(legacyCheck.files === 2 && legacyCheck.present === 2, 'codex bản cũ: check() không báo thiếu file của entry cũ');

  const a = parse(['install', '--provider', 'codex', '--plugin', 'core']);
  install({ providers: a.provider, plugins: a.plugin, skills: a.skill, scope: 'project', mode: a.mode });
  ok(!E('.codex/skills'), 'codex nâng cấp: .codex/skills cũ bị gỡ sạch (không còn hai bản)');
  ok(E('old-src/old-linked/SKILL.md'), 'codex nâng cấp: gỡ link cũ không xoá xuyên vào đích');
  ok(E('.agents/skills/principles/SKILL.md') && E('.agents/skills/git-workflow/SKILL.md'),
    'codex nâng cấp: skill nằm ở .agents/skills');
  ok(E('.agents/skills/foreign-skill/SKILL.md'), 'codex: skill lạ trong .agents/skills sống sót sau install');
  const mf = JSON.parse(fs.readFileSync(P('.ai-engineering/manifest.json'), 'utf8'));
  const ce = mf.installs.filter((e) => e.provider === 'codex');
  ok(ce.length === 1 && [...ce[0].files, ...ce[0].links].every((r) => !r.startsWith('.codex/skills/')),
    'codex nâng cấp: manifest chỉ còn đường mới, không còn .codex/skills');

  uninstall({ providers: 'codex', scope: 'project' });
  ok(E('.agents/skills/foreign-skill/SKILL.md'), 'codex: skill lạ sống sót sau uninstall');
  ok(!E('.agents/skills/principles') && !E('.agents/skills/git-workflow'), 'codex: uninstall gỡ skill đã cài');

  // Chỉ uninstall trên manifest cũ: gỡ .codex/skills, giữ đích của link.
  const TMP_LG = mkTmp('cwf-codex-legacy-');
  process.env.AIE_INSTALL_ROOT = TMP_LG;
  plantLegacy(TMP_LG);
  uninstall({ providers: 'codex', scope: 'project' });
  ok(!fs.existsSync(path.join(TMP_LG, '.codex/skills')), 'codex bản cũ: uninstall gỡ .codex/skills');
  ok(fs.existsSync(path.join(TMP_LG, 'old-src/old-linked/SKILL.md')), 'codex bản cũ: uninstall giữ đích của link');
  fs.rmSync(TMP_LG, { recursive: true, force: true });

  // Thư mục lạ trùng tên skill của ta (.agents/skills dùng chung): không đè, không xoá, có cảnh báo.
  const TMP_FG = mkTmp('cwf-codex-foreign-');
  process.env.AIE_INSTALL_ROOT = TMP_FG;
  const sentinel = path.join(TMP_FG, '.agents/skills/git-workflow/SKILL.md');
  fs.mkdirSync(path.dirname(sentinel), { recursive: true });
  fs.writeFileSync(sentinel, 'SENTINEL-FOREIGN');
  const warns = [];
  const origWarn = console.warn;
  console.warn = (...x) => warns.push(x.join(' '));
  try {
    const fa = parse(['install', '--provider', 'codex', '--plugin', 'core']);
    install({ providers: fa.provider, plugins: fa.plugin, skills: fa.skill, scope: 'project', mode: fa.mode });
  } finally { console.warn = origWarn; }
  ok(fs.readFileSync(sentinel, 'utf8') === 'SENTINEL-FOREIGN', 'codex: file lạ trùng đường skill không bị đè');
  ok(warns.some((w) => w.includes('.agents') && w.includes('git-workflow') && w.includes('SKILL.md')),
    'codex: cảnh báo nêu đường dẫn đã bỏ qua');
  const fm = JSON.parse(fs.readFileSync(path.join(TMP_FG, '.ai-engineering/manifest.json'), 'utf8'));
  const fe = fm.installs.find((e) => e.provider === 'codex');
  ok(![...fe.files, ...fe.links].some((r) => r.endsWith('git-workflow/SKILL.md')),
    'codex: đường lạ không được ghi vào manifest');
  ok(fs.existsSync(path.join(TMP_FG, '.agents/skills/principles/SKILL.md')), 'codex: skill khác vẫn được cài');
  uninstall({ providers: 'codex', scope: 'project' });
  ok(fs.readFileSync(sentinel, 'utf8') === 'SENTINEL-FOREIGN', 'codex: uninstall không xoá file lạ');
  fs.rmSync(TMP_FG, { recursive: true, force: true });
  // Symlink/junction lạ trùng tên skill của ta: không thay thế, có cảnh báo (F4).
  {
    const TMP_FL = mkTmp('cwf-codex-foreignlink-');
    process.env.AIE_INSTALL_ROOT = TMP_FL;
    const target = path.join(TMP_FL, 'shared-src', 'git-workflow');
    fs.mkdirSync(target, { recursive: true });
    fs.writeFileSync(path.join(target, 'SKILL.md'), 'SENTINEL-FOREIGN-LINK');
    const linkPath = path.join(TMP_FL, '.agents/skills/git-workflow');
    fs.mkdirSync(path.dirname(linkPath), { recursive: true });
    let linked = false;
    try { fs.symlinkSync(target, linkPath, process.platform === 'win32' ? 'junction' : 'dir'); linked = true; } catch { /* máy không cho tạo symlink → bỏ ca này */ }
    if (linked) {
      const w = [];
      const ow = console.warn;
      console.warn = (...x) => w.push(x.join(' '));
      try {
        const fa = parse(['install', '--provider', 'codex', '--plugin', 'core']);
        install({ providers: fa.provider, plugins: fa.plugin, skills: fa.skill, scope: 'project', mode: fa.mode });
      } finally { console.warn = ow; }
      ok(fs.lstatSync(linkPath).isSymbolicLink() && path.resolve(fs.readlinkSync(linkPath)) === path.resolve(target),
        'codex: symlink/junction lạ trùng đường skill không bị thay thế');
      ok(fs.readFileSync(path.join(target, 'SKILL.md'), 'utf8') === 'SENTINEL-FOREIGN-LINK', 'codex: đích của link lạ không bị đụng');
      ok(w.some((x) => x.includes('.agents') && x.includes('git-workflow')), 'codex: cảnh báo nêu đường link lạ đã bỏ qua');
      const lm = JSON.parse(fs.readFileSync(path.join(TMP_FL, '.ai-engineering/manifest.json'), 'utf8'));
      const le = lm.installs.find((e) => e.provider === 'codex');
      ok(![...le.files, ...le.links].some((r) => r.split('\\').join('/').endsWith('skills/git-workflow')), 'codex: link lạ không được ghi vào manifest');
      uninstall({ providers: 'codex', scope: 'project' });
      ok(fs.lstatSync(linkPath).isSymbolicLink() && fs.existsSync(path.join(target, 'SKILL.md')), 'codex: uninstall không gỡ link lạ');
    }
    fs.rmSync(TMP_FL, { recursive: true, force: true });
  }
  process.env.AIE_INSTALL_ROOT = TMP_CX;

  // Agent TOML vẫn ở .codex/agents (docs: ~/.codex/agents, .codex/agents).
  install({ providers: 'codex', skills: ['workflows/workflow-bugfix'], scope: 'project' });
  ok(E('.codex/agents/backend-test-writer.toml'), 'codex: agent TOML giữ .codex/agents');
  ok(!E('.codex/skills'), 'codex: agent không kéo theo .codex/skills');
  fs.rmSync(TMP_CX, { recursive: true, force: true });
  process.env.AIE_INSTALL_ROOT = TMP;
}

// ── pack Cowork: manifest _cowork.json + ZIP writer zero-dep ─────────────────
{
  const z = zipBuffer([{ name: 'd/a.txt', data: Buffer.from('hello cowork') }]);
  ok(z.slice(0, 4).toString('hex') === '504b0304', 'zip: chữ ký local file header (PK\\x03\\x04)');
  ok(z.includes(Buffer.from('504b0506', 'hex')), 'zip: có End Of Central Directory (PK\\x05\\x06)');

  const ids = coworkSkillIds();
  ok(ids.includes('backend:backend-init') && ids.includes('core:principles'),
    'cowork manifest: gồm backend:backend-init + core:principles');

  // coworkBuildSet: build CHỈ skill trong danh sách cấu hình (không build full claude tree).
  const sub = coworkBuildSet(['backend:backend-init', 'core:git-workflow']);
  const subStages = sub.plugins.flatMap((p) => p.stages.map((s) => `${p.id}:${s.id}`));
  ok(subStages.length === 1 && subStages[0] === 'backend:backend-init',
    'coworkBuildSet: subset → chỉ giữ stage được liệt kê (bỏ mọi skill ngoài danh sách)');
  ok(sub.core.stages.length === 1 && sub.core.stages[0].id === 'git-workflow',
    'coworkBuildSet: core lọc còn đúng git-workflow');
  ok(sub.plugins.every((p) => p.stages.length > 0),
    'coworkBuildSet: loại plugin không có stage cowork nào');

  const TMP_PK = mkTmp('cwf-pack-');
  const r = pack({ outDir: TMP_PK });
  ok(r.packed.some((p) => p.skill === 'backend-init'), 'pack: đóng gói skill backend-init');
  ok(r.packed.length === ids.length && r.missing.length === 0,
    'pack: đóng gói ĐÚNG tập cowork (đủ, không thiếu)');
  const zp = path.join(TMP_PK, 'backend-init.zip');
  ok(fs.existsSync(zp) && fs.readFileSync(zp).slice(0, 4).toString('hex') === '504b0304',
    'pack: tạo backend-init.zip hợp lệ (PK)');
  fs.rmSync(TMP_PK, { recursive: true, force: true });
}

// ── audit 2026-11-03: manifest hỏng, ghi manifest sau từng provider, không ghi xuyên symlink ─────────
{
  const MARK = '<!-- AI-ENGINEERING:BEGIN AGENTS_BASELINE -->';
  const withRoot = (prefix, fn) => {
    const dir = mkTmp(prefix);
    process.env.AIE_INSTALL_ROOT = dir;
    try { return fn(dir); } finally { process.env.AIE_INSTALL_ROOT = TMP; }
  };
  const thrown = (fn) => { try { fn(); return null; } catch (e) { return e; } };

  // AC5.1: manifest JSON hỏng hay sai dạng phải làm lệnh ném, không được coi là trống rồi xoá manifest ở lần gỡ kế
  withRoot('cwf-mf-', (dir) => {
    install({ providers: 'cursor', plugins: 'core', scope: 'project' });
    const mf = path.join(dir, '.ai-engineering', 'manifest.json');
    for (const bad of ['{ không phải json', '{}', 'null', '{"installs":"x"}']) {
      fs.mkdirSync(path.dirname(mf), { recursive: true });
      fs.writeFileSync(mf, bad);
      const eu = thrown(() => uninstall({ providers: 'all', scope: 'project' }));
      ok(eu && /manifest/i.test(eu.message), `AC5.1: uninstall ném lỗi nêu manifest khi manifest = ${bad}`);
      ok(fs.existsSync(mf) && fs.readFileSync(mf, 'utf8') === bad, `AC5.1: manifest = ${bad} còn nguyên sau lệnh lỗi`);
      ok(thrown(() => check({ scope: 'project' })) !== null, `AC5.1: check ném lỗi khi manifest = ${bad}`);
    }
  });

  // AC6.1: --provider nhiều, provider sau lỗi (provider không tồn tại, build ném) → provider đã xong vẫn được ghi vào manifest.
  // Thay ca "managed block hỏng" cũ: install không còn ghi khối (baseline-init AC3.1).
  withRoot('cwf-mb-', (dir) => {
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), `# Dự án\n${MARK}\nthiếu marker END\n`);
    const e2 = thrown(() => install({ providers: ['cursor', 'khong-co-provider'], plugins: 'backend', scope: 'project' }));
    ok(e2 !== null, 'AC6.1: provider thứ hai lỗi → install ném lỗi');
    const m = check({ scope: 'project' });
    ok(m.installs.some((e) => e.provider === 'cursor') && fs.existsSync(path.join(dir, '.cursor', 'skills')), 'AC6.1: provider cursor đã xong được ghi vào manifest');
    uninstall({ providers: 'cursor', scope: 'project' });
    ok(!fs.existsSync(path.join(dir, '.cursor', 'skills', 'git-workflow')), 'AC6.1: gỡ được bản cursor đã ghi manifest sau lần cài lỗi');
    ok(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8') === `# Dự án\n${MARK}\nthiếu marker END\n`, 'baseline-init AC3.1: AGENTS.md marker hỏng không bị install đụng');
  });

  // AC7.1: AGENTS.md là symlink do antigravity cài (trỏ vào build/) → managed block của codex không được ghi xuyên vào build
  withRoot('cwf-lnk-', (dir) => {
    const buildAgents = path.join(REPO, 'build/antigravity/backend/AGENTS.md');
    const before = fs.readFileSync(buildAgents, 'utf8');
    try {
      install({ providers: 'antigravity', plugins: 'backend', scope: 'project' });
      const linked = isLink(path.join(dir, 'AGENTS.md'));
      install({ providers: 'codex', plugins: 'backend', scope: 'project' });
      ok(!fs.readFileSync(buildAgents, 'utf8').includes(MARK), 'AC7.1: managed block của codex không ghi xuyên symlink vào build/antigravity');
      const ce = check({ scope: 'project' }).installs.find((e) => e.provider === 'codex');
      ok(!linked || (ce && !(ce.managed || []).includes('AGENTS.md')), 'AC7.1: entry codex không theo dõi AGENTS.md là symlink');
    } finally { fs.writeFileSync(buildAgents, before); }
  });
}

console.log('');
if (fails.length) { console.log('FAIL:'); for (const f of fails) console.log('  ✗ ' + f); }
console.log(`\nINSTALL TEST: ${pass} pass, ${fails.length} fail`);
process.exit(fails.length ? 1 : 0);
