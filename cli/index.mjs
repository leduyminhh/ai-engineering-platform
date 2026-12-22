#!/usr/bin/env node
// aip — AI Engineering Platform CLI.
//
//   aip                                  mở wizard (init/install/uninstall/update/build)
//   aip build  [--target all|<tool>] [--plugin <id>]
//   aip init      [--full]               tạo AGENTS.md + CLAUDE.md (@AGENTS.md); --full thêm khung templates/init
//   aip sync      [--scan <thư mục>] [--dry-run]   làm mới khối baseline của mọi project đã init
//   aip install   [--provider all|<p>] [--plugin all|<id>] [-g|--global]
//   aip check     [-g|--global]
//   aip uninstall [--provider all|<p>] [--plugin all|<id>] [-g|--global]
//   aip list                             liệt kê provider + plugin
//   aip --help
//
// Scope: mặc định project (thư mục hiện tại); -g/--global = toàn máy (~).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { install, uninstall, update, check, knownPluginIds } from './lib/install.mjs';
import { pack } from './lib/pack.mjs';
import { init } from './lib/init.mjs';
import { rememberProject } from './lib/registry.mjs';
import { runSync, SyncUsageError } from './lib/sync.mjs';
import { MODE_DEFS, modeRoot } from './lib/mode.mjs';
import { runGateCommand } from './lib/gate-dispatch.mjs';
import { permissionsHelp } from './lib/permissions-help.mjs';
import { runAutonomy } from './lib/autonomy.mjs';
import { PROVIDERS, scopeRoot } from './lib/paths.mjs';
import { runWizard } from './lib/wizard.mjs';
import { WizardUnavailable } from './lib/prompt.mjs';
import { parse } from './lib/args.mjs';
import os from 'node:os';
import { findTranscripts, projectSlug, statsForFile } from './lib/transcript-stats.mjs';
import { parseSince, loadSessionUsage, buildUsageReport } from './lib/transcript-usage.mjs';
import { formatUsageReport } from './lib/usage-report.mjs';
import { renderStatusline, parseThresholds } from './lib/statusline.mjs';
import { runStatus, countBlocked, mainRoot } from './lib/status.mjs';
import { hardenGit } from '../core/skills/artifact-templates/scripts/check-request.mjs';
import { runHandoff } from './lib/handoff.mjs';

const CLI_DIR = path.dirname(fileURLToPath(import.meta.url));

function pkgVersion() {
  try { return JSON.parse(fs.readFileSync(path.join(CLI_DIR, '..', 'package.json'), 'utf8')).version; }
  catch { return '?'; }
}

function runBuild(extra = []) {
  execFileSync('node', [path.join(CLI_DIR, 'build.mjs'), ...extra], { stdio: 'inherit' });
}

function reportInstall(r) {
  console.log(`\n✓ Đã cài (scope=${r.scope}) tại: ${r.root}`);
  for (const x of r.results) {
    if (x.mode === 'plugin') {
      console.log(`  - ${x.provider} (plugin): ${x.plugins.join(', ')} (+core) → đăng ký marketplace "${x.marketplace}" qua "claude plugin"`);
      continue;
    }
    const mode = x.linked && x.copied ? `${x.linked} link + ${x.copied} copy`
      : x.linked ? `${x.linked} link`
      : `${x.copied} copy`;
    const skills = (x.skills && x.skills.length) ? ` + skills: ${x.skills.join(', ')}` : '';
    console.log(`  - ${x.provider}: ${x.plugins.join(', ')} (+core)${skills} → ${mode}`);
    for (const p of (x.pulled || [])) console.log(`    · ${p.from} kéo theo: ${p.added.join(', ')}`);
  }
  if (r.results.some((x) => x.mode === 'plugin')) {
    console.log(`  ⚠ Claude (plugin): mở/khởi động lại Claude Code rồi chạy /reload-plugins để nạp skills vừa cài.`);
  }
  if (r.coworkPack) reportPack(r.coworkPack);
  console.log(`  Manifest: .ai-engineering/manifest.json (dùng "aip check"/"aip uninstall").`);
}

function reportInit(r) {
  console.log(`\n✓ aip init tại: ${r.root}`);
  for (const f of r.created) console.log(`  + ${f}`);
  for (const f of r.refreshed) console.log(`  ~ ${f}`);
  if (r.refreshed.includes('AGENTS.md')) console.log('    (vùng giữa marker AI-ENGINEERING của AGENTS.md do aip quản lý; rule riêng đặt ngoài marker)');
  if (r.unchanged.length) console.log(`  (đã đúng, không ghi: ${r.unchanged.join(', ')})`);
  if (r.skipped.length) console.log(`  (giữ nguyên ${r.skipped.length} file đã có: ${r.skipped.join(', ')})`);
  for (const w of r.warnings) console.log(`  ⚠ ${w}`);
  console.log('  Tiếp theo: aip install --provider claude --plugin core   (Codex: chạy thêm với --provider codex)');
}

// Sổ chỉ phục vụ `aip sync`: lỗi ghi sổ không được làm hỏng một lần init đã xong.
function runInit({ root, full }) {
  const r = init({ root, full });
  const warn = rememberProject(r.root);
  if (warn) r.warnings.push(warn);
  return r;
}

const SYNC_LABEL = { refreshed: 'đã làm mới', 'would-refresh': 'sẽ làm mới', current: 'đã mới', skipped: 'bỏ qua', error: 'lỗi' };

/** In bảng từng project và nhắc repo cần commit. @returns {number} exit code: 1 khi có project lỗi */
function reportSync({ registry, rows, scanned }, { dryRun, scan }) {
  console.log(`\naip sync${dryRun ? ' --dry-run (chỉ xem, không ghi file nào)' : ''}`);
  if (scan !== undefined) console.log(`  Quét ${scan}: thấy ${scanned} project có khối baseline, ${rows.filter((r) => r.fresh).length} chưa có trong sổ${dryRun ? ' (không ghi sổ)' : ''}.`);
  if (!rows.length) {
    console.log(`  Sổ project trống${registry ? ` (${registry})` : ''}. Nạp các project đã init từ trước bằng: aip sync --scan <thư mục cha>`);
    return 0;
  }
  for (const r of rows) {
    const cell = SYNC_LABEL[r.status] + (r.reason ? `: ${r.reason}` : '');
    console.log(`  ${r.root}  →  ${cell}${r.fresh ? '  (mới vào sổ)' : ''}`);
    for (const w of r.warnings || []) console.log(`      ⚠ ${w}`);
  }
  const count = (s) => rows.filter((r) => r.status === s).length;
  console.log(`  Tổng: ${rows.length} project — ${count('refreshed') + count('would-refresh')} ${dryRun ? 'sẽ làm mới' : 'đã làm mới'}, ${count('current')} đã mới, ${count('skipped')} bỏ qua, ${count('error')} lỗi.`);
  const changed = rows.filter((r) => r.status === 'refreshed');
  if (changed.length) {
    console.log('\nCần commit: aip không tự commit hay push, vào từng repo xem diff rồi commit:');
    for (const r of changed) console.log(`  - ${r.root} (${r.files.join(', ')})`);
  }
  return count('error') ? 1 : 0;
}

function reportUpdate(r) {
  console.log(`\naip update (scope=${r.scope}) tại: ${r.root}`);
  if (r.pulled.npm) console.log('  1) git pull: (bỏ qua — cài từ npm; cập nhật gói bằng: npm update -g ai-engineering-platform)');
  else if (r.pulled.skipped) console.log('  1) git pull: (bỏ qua)');
  else if (r.pulled.ok) console.log(`  1) git pull: ✓ ${(r.pulled.out || '').split('\n').filter(Boolean).slice(-1)[0] || ''}`.trimEnd());
  else console.log(`  1) git pull: ⚠ bỏ qua — ${r.pulled.reason} (dùng nguồn hiện tại)`);
  if (r.empty) { console.log('  Chưa cài plugin nào ở scope này — không có gì để update.'); return; }
  if (r.noMatch) { console.log('  Không có entry nào khớp bộ lọc (--provider/--plugin/--skill) — không update gì.'); return; }
  console.log(`  2) build lại: ${r.built.join(', ') || '(không)'}`);
  if (r.snapshot) console.log(`     bản sao plugin claude: ${r.snapshot.dir} ← ${r.snapshot.ref || 'gói npm'}${r.snapshot.commit ? ` ${r.snapshot.commit.slice(0, 8)}` : ''}${r.snapshot.reused ? ' (đã mới)' : ''}`);
  console.log('  3) cập nhật plugin đã cài:');
  let reload = false;
  for (const e of r.entries) {
    const label = e.action === 'reinstall' ? 'đã cài lại (tái quét build — nhận cả skill mới)'
      : e.action === 'plugin-refresh' ? 'plugin → refresh (cần /reload-plugins)'
      : e.action === 'plugin-error' ? `plugin → lỗi: ${e.reason}`
      : e.action;
    if (e.reload) reload = true;
    console.log(`     - ${e.provider.padEnd(10)} ${e.plugins.join(',').padEnd(24)} ${label}`);
  }
  if (reload) console.log('  ⚠ Claude (plugin): khởi động lại Claude Code + /reload-plugins.');
  console.log('  Xong. Mở lại session Claude Code để nạp skill mới nhất.');
}

function reportPack(r) {
  console.log(`  Cowork: đã đóng gói ${r.packed.length} skill .zip tại ${r.outDir}`);
  console.log(`    → upload từng .zip vào Cowork qua Customize → Skills.`);
  if (r.missing.length) console.log(`    ⚠ thiếu (chưa build?): ${r.missing.join(', ')}`);
}
// Cài tay bằng `claude plugin install` không có trong manifest aip nhưng vẫn có thể lệch version → in cả khi manifest trống.
function reportStaleClaude(r) {
  if (!(r.claude && r.claude.available && r.claude.stale.length)) return;
  console.log('\n⚠ Plugin trong Claude Code lệch nguồn (cache key theo version) — chạy "aip update" hoặc cài lại:');
  for (const s of r.claude.stale) console.log(`  - ${s.id}: đã cài ${s.installed}, nguồn ${s.source}`);
}

function reportCheck(r) {
  console.log(`\nĐã cài ở scope=${r.scope} (${r.root}):`);
  for (const w of (r.baseline && r.baseline.warnings) || []) console.log(`  ⚠ ${w}`);
  if (!r.installs.length) { console.log('  (trống)'); reportStaleClaude(r); return; }
  for (const e of r.installs) {
    if (e.mode === 'plugin') { // do Claude quản lý (cache + settings.json) — không soi file, không bịa present/files
      console.log(`  - ${e.provider.padEnd(12)} ${e.plugins.join(',').padEnd(28)} (plugin do Claude quản lý — xác thực: "claude plugin list")`);
      continue;
    }
    const warn = e.present < e.files ? `  ⚠ thiếu ${e.files - e.present}/${e.files} file` : '';
    const skills = (e.skills && e.skills.length) ? `  + skills: ${e.skills.join(', ')}` : '';
    console.log(`  - ${e.provider.padEnd(12)} ${e.plugins.join(',').padEnd(28)} ${e.present}/${e.files} file${warn}${skills}`);
  }
  reportStaleClaude(r);
}

async function wizardFlow(action, opts = {}) {
  let sel;
  try { sel = await runWizard(action, undefined, opts); }
  catch (e) {
    if (e instanceof WizardUnavailable) {
      console.error('Wizard cần terminal tương tác. Dùng cờ trực tiếp, vd:\n  aip install --provider claude --plugin backend');
      process.exit(1);
    }
    throw e;
  }
  if (!sel) { console.log('Đã huỷ.'); return; }
  if (sel.action === 'init') return reportInit(runInit({ root: scopeRoot('project'), full: sel.full }));
  if (sel.action === 'build') return runBuild(['--target', 'all']);
  if (sel.action === 'install') return reportInstall(install(sel));
  if (sel.action === 'update') return reportUpdate(update(sel));
  if (sel.action === 'uninstall') {
    // Copy-mode (theo skill) và plugin-mode (theo provider+plugin) gỡ bằng hai lời gọi riêng để
    // bộ lọc mỗi loại được scope đúng, không lẫn sang entry khác.
    let removed = 0, root = sel.root;
    if ((sel.skills || []).length && (sel.providers || []).length) {
      const r = uninstall({ providers: sel.providers, skills: sel.skills, scope: sel.scope });
      removed += r.removed; root = r.root;
    }
    for (const pm of (sel.pluginModeRemovals || [])) {
      const r = uninstall({ providers: [pm.provider], plugins: pm.plugins, scope: sel.scope });
      removed += r.removed; root = r.root;
    }
    console.log(`\n✓ Đã gỡ ${removed} file (scope=${sel.scope}) tại ${root}.`);
  }
}

function reportStats({ session, json }) {
  const cwd = process.cwd();
  if (session) {
    const s = statsForFile(session);
    if (json) { console.log(JSON.stringify(s, null, 2)); return; }
    const total = Object.values(s.chars).reduce((a, b) => a + b, 0) || 1;
    console.log(`Lượt: ${s.turns} | đầu: ${s.firstCtx} | đỉnh: ${s.peakCtx} (lượt ${s.peakTurn}) | cuối: ${s.lastCtx} (token)`);
    console.log('Ký tự theo nhóm:');
    for (const [k, v] of Object.entries(s.chars)) console.log(`  ${k.padEnd(14)} ${String(v).padStart(10)}  ${(v * 100 / total).toFixed(1)}%`);
    for (const [title, m] of [['tool_result theo tool', s.toolResultByTool], ['attachment theo loại', s.attachmentByType]]) {
      console.log(`${title}:`);
      for (const [k, v] of Object.entries(m).sort((a, b) => b[1] - a[1])) console.log(`  ${k.padEnd(28)} ${v}`);
    }
    return;
  }
  const files = findTranscripts({ home: os.homedir(), cwd });
  if (!files.length) { console.log(`Không tìm thấy transcript cho ${projectSlug(cwd)}`); return; }
  const rows = files.map((f) => {
    // Một file không đọc được không được làm hỏng cả bảng.
    try { return { name: path.basename(f, '.jsonl'), ...statsForFile(f) }; } catch { return null; }
  }).filter(Boolean).sort((a, b) => b.peakCtx - a.peakCtx).slice(0, 10);
  if (json) { console.log(JSON.stringify(rows, null, 2)); return; }
  console.log(`${'Phiên'.padEnd(38)} ${'lượt'.padStart(5)} ${'đầu'.padStart(8)} ${'đỉnh'.padStart(8)} ${'cuối'.padStart(8)}`);
  for (const r of rows) console.log(`${r.name.padEnd(38)} ${String(r.turns).padStart(5)} ${String(r.firstCtx).padStart(8)} ${String(r.peakCtx).padStart(8)} ${String(r.lastCtx).padStart(8)}`);
}

// Trả exit code thay vì tự thoát để lỗi cách dùng (2) tách khỏi lỗi chung (1) của main().
function reportUsage({ since, json, now = Date.now() }) {
  const sinceMs = parseSince(since, now);
  if (sinceMs === null) {
    console.error('--since không hợp lệ. Dùng: --since <số ngày|yyyy-mm-dd> (vd --since 3, --since 2026-10-01).');
    return 2;
  }
  const cwd = process.cwd();
  const sessions = loadSessionUsage({ home: os.homedir(), cwd, sinceMs });
  if (!sessions.length && !findTranscripts({ home: os.homedir(), cwd }).length) {
    console.log(`Không tìm thấy transcript cho ${projectSlug(cwd)}`);
    return 0;
  }
  const report = buildUsageReport(sessions, { sinceMs });
  if (json) console.log(JSON.stringify(report, null, 2));
  else for (const line of formatUsageReport(report)) console.log(line);
  return 0;
}

function buildHelp() {
  let plugins;
  try { plugins = knownPluginIds(); } catch { plugins = []; }
  return `aip v${pkgVersion()} — AI Engineering Platform
Build & cài workflow cho nhiều công cụ AI từ một nguồn trung tính.

CÁCH DÙNG
  aip                    mở wizard tương tác (không cần nhớ cờ)
  aip <lệnh> [tùy chọn]

  Lưu ý: gói npm chỉ ship core (git-workflow); plugin/workflow cài từ source (git clone + npm link).
  Mẹo: chạy lệnh KHÔNG cờ để vào wizard chọn bằng phím (Space chọn, ↑/↓, Enter, b quay lại, q huỷ).

LỆNH
  init                      tạo hoặc làm mới khối baseline trong AGENTS.md (chạy lại để làm mới, giữ phần
                            ngoài marker); CLAUDE.md thêm @AGENTS.md; file khác đã có thì bỏ qua,
                            không cài skill. --full: thêm khung
                            templates/init (project-knowledge/, docs/, src/, tests/...)
                            và .claude/settings.json (chính sách quyền, chỉ khi chưa có)
  sync                      làm mới khối baseline trong AGENTS.md của mọi project đã chạy aip init (danh sách ở
                            ~/.ai-engineering/projects.json, aip init tự ghi vào). Gọi lại logic của init, không tạo
                            CLAUDE.md mới, không bao giờ commit hay push; cuối lệnh in bảng từng project và repo cần commit.
                            Bỏ qua và báo lý do: AGENTS.md/CLAUDE.md chưa commit, thư mục không còn, marker hỏng,
                            AGENTS.md là symlink/junction, thư mục không phải repo git.
                            --dry-run: chỉ xem, không ghi file nào (kể cả sổ)
                            --scan <thư mục cha>: quét AGENTS.md có marker baseline (bỏ node_modules, build, .git,
                            .claude/worktrees), nạp vào sổ rồi sync; dùng một lần cho project đã init trước khi có sổ
  install                   cài workflow (không cờ → wizard step-by-step; có --provider/--plugin → non-interactive)
                            (symlink tới build/, tự cập nhật khi rebuild; tự copy nếu
                            môi trường/npm không hỗ trợ link)
  uninstall  (alias remove) gỡ workflow đã cài (không cờ → wizard chọn từ manifest)
  update                    cập nhật plugin đã cài: git pull → build → symlink giữ nguyên / copy cài lại
                            (lọc được bằng --provider/--plugin/--skill; bỏ trống = mọi entry)
  check                     liệt kê đã cài gì ở scope hiện tại
  build                     chỉ build ra build/<tool>/ (không cài)
  pack                      đóng gói skill Cowork ra build/cowork/<skill>.zip (theo plugins/_cowork.json);
                            upload từng .zip vào Cowork qua Customize → Skills (tự chạy kèm khi install claude)
  stats                     đo context từ transcript Claude Code của project này (bảng phiên theo đỉnh context);
                            --session <file.jsonl>: phân rã một phiên; --json: in JSON thô. [Unverified] layout
                            <home>/.claude/projects/<slug>/*.jsonl là nội bộ của Claude Code, không phải hợp đồng công khai
                            --usage [--since <số ngày|yyyy-mm-dd>]: token + tiền theo model/phiên/subagent (mặc định 7 ngày; yyyy-mm-dd = 0h UTC;
                            bảng Agent × model (10 dòng đầu), tiền Anthropic tách khỏi model ngoài, dòng Lượt đầu; đủ dòng ở --json);
                            tiền là cost-state của Claude Code cho cả phiên, không phải hóa đơn [Unverified]
  statusline                đọc JSON của Claude Code từ stdin, in một dòng trạng thái (model, context % kèm nhắc bàn giao,
                            cache còn ấm bao lâu, tiền phiên, hạn mức 5h, ⚠ <n> vướng khi request đang chạy có part vướng); --soft <n> --hard <n> (mặc định 40/60), --no-color.
                            Cấu hình: {"statusLine":{"type":"command","command":"aip statusline","refreshInterval":60}}
  status [<request>]        xem tiến trình request chia part, chỉ đọc (mặc định: request có ledger dở ghi gần nhất);
                            --json, --html (ghi .aip/runs/<request>/status.html), --watch (ghi lại mỗi 10 giây), --part <nn>;
                            Bảng part có cột Repo thì tự tìm ledger ở repo của part, part chưa có ledger là "chưa làm";
                            --ledger-root <thư mục> (lặp được): chỉ cần khi Bảng part không có cột Repo, ledger part nằm ở repo khác
                            (thư mục repo hay worktree); khi đó part không thấy ledger hiện "không rõ";
                            tìm docs/requests từ thư mục hiện tại lên gốc git, rồi các thư mục con trực tiếp của gốc (vd be-iam-parent/);
                            --requests [--json]: liệt kê request trong docs/requests/ chưa merged/abandoned, đánh dấu
                            "nghi đã merge" khi nhánh feature/<slug> đã nằm trong HEAD
                            --review [--json|--html]: tổng quan bốn tab (cần bạn xử lý, đang dở, thay đổi spec 30 ngày, đã xong), thêm tab "Lỗi của aip" khi có evolution/clusters.md, chỉ đọc;
                            --html ghi .aip/review.html; không đi cùng <request>, --part, --watch
  handoff                   ghi bản nháp bàn giao phiên (.aip/runs/<request>/handoff.md) từ ledger và git của request dở ghi gần nhất,
                            không có nội dung hội thoại; hook cũng tự ghi khi context chạm ngưỡng (khoá handoffAuto)
                            --request <slug>: chọn request; --print: chỉ in ra stdout; --force: ghi đè handoff.md đã có
  mode <guarded|confined|open|status>  chế độ quyền của project (không nhận -g; tên cũ ask = guarded, full = confined vẫn nhận):
                            guarded: ${MODE_DEFS.guarded}
                            confined: ${MODE_DEFS.confined}
                            open: ${MODE_DEFS.open}
                            confined/open chỉ có hiệu lực khi phiên chạy bypassPermissions và file aip-gate.json không bị git theo dõi;
                            guarded = bỏ khóa mode và sinh lại .claude/settings.json chuẩn nếu là bản do aip sinh cho confined/open (ghi "guarded" tường minh khi một scope đặt mode khác); status = xem hiện trạng
  mode <guarded|confined|open|unset|status> --scope <thư mục tuyệt đối> [--dry-run] [--yes]  đặt, gỡ hoặc xem mode của cả cây thư mục trong file global (<home>/.claude/aip-gate.json, khoá scopes); unset gỡ hẳn scope
  mode scopes               liệt kê các scope trong file global; mode help = permissions help
  permissions <sync|status> [--dry-run]  đồng bộ khối permissions của .claude/settings.json theo policy chuẩn (project, không nhận -g):
                            sync thêm rule/khoá còn thiếu, gỡ rule aip nằm ở mảng lỏng hơn mảng policy (rule bạn đã siết sang mảng chặt hơn được giữ), giữ rule và khoá của bạn, in diff trước khi ghi; --dry-run chỉ in diff; status = xem hiện trạng, chỉ đọc
  permissions env <on|off> --scope <thư mục tuyệt đối> [--dry-run] [--yes]  bật/tắt allowEnvFiles cho cả cây thư mục (scope trong file global)
  permissions help          cách cấu hình quyền kèm ví dụ (cũng: aip help permissions, aip mode help)
  autonomy <high|safe|status> mức hỏi của luồng plan-execution (chỉ project, không nhận -g): high = ghi autonomy
                            {mergeLocal: true, cleanup: true, partRunner: "subagent"} vào .claude/aip-gate.json; safe = bỏ khóa
                            (hỏi như mặc định, giữ gợi ý planRunner đã lưu); status = in giá trị hiệu lực. partRunner/planRunner chỉ là gợi ý lựa chọn đứng đầu
                            của câu hỏi cách chạy. Push luôn hỏi; G1/G2/G3 và cách chạy vẫn hỏi mỗi lần
  list                      liệt kê adapter + plugin tìm được
  help                      hiện trợ giúp này (hoặc -h, --help)

TÙY CHỌN
  --provider <p|all>        công cụ đích: ${PROVIDERS.join(', ')}, hoặc all (mặc định all)
  --plugin <id|all>         plugin cần cài/build: ${plugins.length ? plugins.join(', ') : '<id>'}, hoặc all (mặc định all)
                            — 'core' (nguyên tắc nền tảng) LUÔN tự đi kèm
  --all                     chỉ ảnh hưởng wizard: hiện mọi skill kể cả draft (vd plugin data) + mọi workflow.
                            Cài non-interactive mặc định đã là mọi plugin có trên đĩa. Dùng khi cài từ source.
  --skill <a,b>             (install/uninstall/update) chọn skill LẺ dạng 'plugin/skill' hoặc tên
                            skill; nhiều skill ngăn bằng dấu phẩy. Khác --plugin (cả plugin).
                            update: lọc theo mức ENTRY — skill khớp làm tươi cả entry chứa nó.
  --as-plugin               (chỉ 'install', riêng claude) cài như PLUGIN THẬT qua "claude plugin"
                            (đăng ký marketplace + namespaced <id>:<skill>) thay vì copy skills phẳng
                            vào .claude/skills/. Cần có CLI "claude" trên PATH. provider khác giữ skills.
  --target <tool|all>       (chỉ cho 'build') adapter cần build
  --full                    (chỉ cho 'init') tạo cả khung templates/init và .claude/settings.json, không chỉ AGENTS.md + CLAUDE.md
  -g, --global              scope = toàn máy (~); KHÔNG cờ này = project (thư mục hiện tại)
  -h, --help                hiện trợ giúp

SCOPE
  project (mặc định)        cài vào thư mục hiện tại — chỉ dự án này
  global  (-g)              cài vào home (~) — dùng cho mọi dự án

VÍ DỤ
  aip                                    # wizard
  aip install                            # mọi provider + mọi plugin -> project
  aip install --provider claude --plugin backend
  aip install --provider claude --skill backend/backend-init,core/git-workflow
  aip uninstall --skill backend/backend-testing
  aip --all                              # wizard với mọi skill, kể cả draft
  aip install --provider claude --as-plugin        # cài claude như PLUGIN qua "claude plugin"
  aip install --provider cursor -g       # cài global cho mọi project
  aip check                              # xem đã cài gì (project)
  aip check -g                           # xem đã cài gì (global)
  aip uninstall --provider claude        # gỡ claude khỏi project
  aip uninstall                          # gỡ tất cả ở scope hiện tại
  aip update                             # pull + build + cập nhật MỌI plugin đã cài (project)
  aip update --provider cursor           # chỉ cập nhật entry của cursor
  aip update --plugin backend            # chỉ cập nhật entry chứa plugin backend
  aip update -g                          # tương tự cho scope global
  aip build --target all                 # chỉ build
  aip pack                               # đóng gói skill Cowork ra build/cowork/*.zip

CLAUDE — CÀI QUA MARKETPLACE (thay cho 'aip install')
  Claude Code còn có thể cài plugin qua marketplace, 3 cách:
    1) /plugin                               panel UI: Marketplaces -> add, Discover -> install
    2) /plugin marketplace add <repo|path>   rồi  /plugin install <plugin>@aip
    3) settings.json: khai báo "extraKnownMarketplaces" + "enabledPlugins" (commit qua git)

Manifest '.ai-engineering/manifest.json' (ghi ở gốc scope) cho phép check/uninstall chính xác.`;
}

async function main() {
  hardenGit();
  let args;
  try { args = parse(process.argv.slice(2)); }
  catch (e) { console.error(e.message); process.exitCode = 2; return; }
  const cmd = args._[0];

  if (cmd === 'help' && args._[1] === 'permissions' && args._.length === 2) { console.log(permissionsHelp({}).join('\n')); return; }
  if (args.help || cmd === 'help') { console.log(buildHelp()); return; }

  // `sync` là lệnh aip sync của nhánh master (cũng nhận --dry-run), không phải aip permissions sync.
  if (args.dryRun && !['permissions', 'sync', 'mode'].includes(cmd)) { console.error('Cờ không hợp lệ: --dry-run (chỉ dùng với aip permissions sync|status, aip mode … --scope và aip sync)'); process.exitCode = 2; return; }

  // `--scope` là thư mục của scope trong file global; lệnh khác mà nuốt im lặng sẽ ghi vào project trong khi người dùng nghĩ là thư mục kia.
  if (args.scopeDir !== undefined && !['mode', 'permissions'].includes(cmd)) { console.error('Cờ --scope chỉ dùng với aip mode … và aip permissions env … (xem aip permissions help)'); process.exitCode = 2; return; }

  // không có lệnh -> wizard
  if (!cmd) return wizardFlow(undefined, { all: args.all });

  const WIZARDABLE = { install: 'install', uninstall: 'uninstall', remove: 'uninstall' };
  if (WIZARDABLE[cmd] && !args.explicit) return wizardFlow(WIZARDABLE[cmd], { all: args.all });

  switch (cmd) {
    case 'build':
      return runBuild(['--target', args.target, ...(args.plugin !== 'all' ? ['--plugin', args.plugin] : [])]);
    case 'init': {
      if (args.scope === 'global') throw new Error('init chỉ áp dụng cho project (thư mục hiện tại), không nhận -g');
      return reportInit(runInit({ root: scopeRoot('project'), full: args.full }));
    }
    case 'sync': {
      if (args.scope === 'global' || args._.length > 1) {
        console.error('Cách dùng: aip sync [--scan <thư mục cha>] [--dry-run] (không nhận -g hay đối số khác; sổ project nằm ở home)');
        process.exitCode = 2; return;
      }
      try {
        process.exitCode = reportSync(runSync({ scan: args.scan, dryRun: args.dryRun }), { dryRun: args.dryRun, scan: args.scan });
      } catch (e) {
        if (!(e instanceof SyncUsageError)) throw e;
        console.error(e.message); process.exitCode = 2;
      }
      return;
    }
    case 'mode':
    case 'permissions':
      process.exitCode = runGateCommand(args, { cwd: process.cwd() });
      return;
    case 'autonomy': {
      if (args.scope === 'global') { console.error('aip autonomy chỉ áp dụng cho phạm vi project (thư mục hiện tại), không nhận -g.'); process.exitCode = 2; return; }
      process.exitCode = runAutonomy(args._.slice(1).join(' '), { root: modeRoot(process.cwd()) });
      return;
    }
    case 'list':
      return runBuild(['--list']);
    case 'install': {
      // --skill KHÔNG kèm --plugin: để skill điều hướng lựa chọn, tránh 'all' lan ra mọi plugin.
      const plugins = (args.skill.length && !args.pluginExplicit) ? [] : args.plugin;
      return reportInstall(install({ providers: args.provider, plugins, skills: args.skill, scope: args.scope, mode: args.mode }));
    }
    case 'remove':
    case 'uninstall': {
      const r = uninstall({ providers: args.provider, plugins: args.plugin, skills: args.skill, scope: args.scope });
      console.log(`✓ Đã gỡ ${r.removed} file (scope=${r.scope}) tại ${r.root}.`);
      return;
    }
    case 'update':
      return reportUpdate(update({ scope: args.scope, providers: args.provider, plugins: args.plugin, skills: args.skill }));
    case 'check':
      return reportCheck(check({ scope: args.scope, doctor: true }));
    case 'stats': {
      const usageErr = args.usage && args.session ? '--usage không dùng chung với --session (--usage đọc mọi phiên của project).'
        : (!args.usage && args.since !== undefined) ? '--since chỉ dùng kèm --usage.' : null;
      if (usageErr) { console.error(usageErr); process.exitCode = 2; return; }
      if (args.usage) { process.exitCode = reportUsage({ since: args.since, json: args.json }); return; }
      return reportStats({ session: args.session, json: args.json });
    }
    case 'statusline': {
      const th = parseThresholds({ soft: args.soft, hard: args.hard });
      if (th.error) { console.error(th.error); process.exitCode = 2; return; }
      // Statusline không được làm vỡ giao diện: stdin rỗng, hỏng hoặc đang là TTY đều cho dòng rỗng và mã 0.
      let input = null;
      if (!process.stdin.isTTY) { try { input = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { /* dòng rỗng */ } }
      let blocked = 0;
      // Đầu vào hỏng cho dòng rỗng, nên không tốn một lần gọi git.
      if (input && typeof input === 'object') {
        try {
          const dir = [input.workspace?.current_dir, input.cwd].find((d) => typeof d === 'string' && d) ?? process.cwd();
          blocked = countBlocked(mainRoot(dir), dir);
        } catch { /* không đọc được ledger thì bỏ đoạn vướng */ }
      }
      console.log(renderStatusline(input, { soft: th.soft, hard: th.hard, color: !args.noColor && !process.env.NO_COLOR, blocked }));
      return;
    }
    case 'status': {
      process.exitCode = runStatus(args);
      return;
    }
    case 'handoff': {
      process.exitCode = runHandoff(args);
      return;
    }
    case 'pack': {
      console.log('Đóng gói skill cho Cowork…');
      return reportPack(pack());
    }
    default:
      console.error(`Lệnh không rõ: "${cmd}".\n`);
      console.log(buildHelp());
      process.exit(1);
  }
}

main().catch((err) => { console.error('Lỗi:', err.message); process.exit(1); });
