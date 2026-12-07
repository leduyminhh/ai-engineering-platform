// aip status --review — trang tổng quan request cho người duyệt, chỉ đọc: docs/requests, docs/decisions, docs/specs, .aip/runs và git đọc.
// Không import status.mjs (status.mjs import module này): buildStatus và git do runStatus truyền vào.
import fs from 'node:fs';
import path from 'node:path';
import { requestStatusToken, STATUSES, inProgressMergedInto, strayRequestFiles, isProposedAdr, linesOf } from '../../core/skills/artifact-templates/scripts/check-request.mjs';

const readText = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const listDir = (dir, opts) => { try { return fs.readdirSync(dir, opts); } catch { return []; } };
const tryGit = (git, args, cwd) => { try { return git(args, cwd); } catch { return null; } };
const STATUS_PREFIX_RE = /^-\s+Trạng thái\s*:\s*/;
const ADR_LINK_RE = /decisions\/(\d{4}-[^)#\s]+\.md)/g;

// Dòng Trạng thái lấy từ design.md; không có design thì requirement.md rồi brief.md.
function readRequest(docsRoot, name) {
  const dir = path.join(docsRoot, 'docs', 'requests', name);
  const texts = ['design.md', 'requirement.md', 'brief.md'].map((f) => readText(path.join(dir, f)));
  const [design] = texts;
  const line = texts.flatMap((t) => linesOf(t ?? '')).find((l) => requestStatusToken(l) !== null);
  let strays = [];
  try { strays = strayRequestFiles(dir); } catch { /* thư mục đọc không được: coi như không có file sót */ }
  const minorSection = (design?.split(/^## Minor còn mở\s*$/m)[1] ?? '').split(/^## /m)[0];
  return {
    name, dir, token: line ? requestStatusToken(line) : null, statusLine: line ? line.replace(STATUS_PREFIX_RE, '').trim() : null,
    hasPlan: listDir(dir).includes('plan.md'), strays,
    minors: minorSection.split('\n').filter((l) => /^\s*- /.test(l) && !/đã sửa/.test(l)),
    adrs: [...new Set(texts.flatMap((t) => [...(t ?? '').matchAll(ADR_LINK_RE)].map((m) => m[1])))],
  };
}

export function buildReview({ docsRoot, runsRoot, git, buildStatus, now = Date.now() }) {
  const reqRoot = path.join(docsRoot, 'docs', 'requests');
  const requests = listDir(reqRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_'))
    .map((d) => readRequest(docsRoot, d.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  const head = tryGit(git, ['rev-parse', '--abbrev-ref', 'HEAD'], docsRoot);

  const item = (kind, it, request, todo) => ({ kind, item: it, request, todo });
  const unclosed = requests.map((r) => ({ r, hit: r.token === 'in-progress' ? inProgressMergedInto({ designPath: path.join(r.dir, 'design.md'), git }) : null })).filter((x) => x.hit);
  const proposed = listDir(path.join(docsRoot, 'docs', 'decisions')).filter((f) => /^\d{4}-.+\.md$/.test(f) && isProposedAdr(readText(path.join(docsRoot, 'docs', 'decisions', f)) ?? ''));
  const blocked = requests.flatMap((r) => {
    const ledgerDir = path.join(runsRoot, '.aip', 'runs', r.name);
    if (!fs.existsSync(ledgerDir) || /^Plan: complete\s*$/m.test(readText(path.join(ledgerDir, 'root', 'progress.md')) ?? '')) return [];
    let needs = [];
    try { needs = buildStatus({ docsRoot, runsRoot, request: r.name, now, git }).needs; } catch { /* không dựng được trạng thái: bỏ qua request này */ }
    return needs.filter((n) => n.state === 'blocked').map((n) => item('Part vướng', `part ${n.part}`, r.name, n.reason));
  });

  const action = [
    ...unclosed.map(({ r, hit }) => item('Chưa đóng', r.name, r.name, `Trạng thái còn "${r.statusLine}" nhưng design.md đã có trong ${hit.head}. Đặt merged <hash> và xoá plan.md.`)),
    ...proposed.map((f) => {
      const by = requests.filter((r) => r.adrs.includes(f)).map((r) => r.name);
      return item('ADR chờ chốt', f, null, by.length ? `Link từ ${by.join(', ')}` : 'Không request nào link tới');
    }),
    ...requests.filter((r) => r.minors.length).map((r) => item('Minor còn mở', r.name, r.name, `${r.minors.length} minor chưa xử lý`)),
    ...blocked,
    ...requests.filter((r) => r.token === 'merged' && r.hasPlan).map((r) => item('Plan sót', r.name, r.name, 'Request đã merged nhưng còn plan.md (W16)')),
    ...requests.filter((r) => r.strays.length).map((r) => item('File làm việc sót', r.name, r.name, r.strays.slice(0, 6).join(', ') + (r.strays.length > 6 ? ` +${r.strays.length - 6}` : ''))),
    ...requests.filter((r) => !STATUSES.includes(r.token)).map((r) => item('Thiếu trạng thái', r.name, r.name, r.token ? `Token lạ "${r.token}"` : 'Không có dòng "- Trạng thái:" trong design.md, requirement.md hay brief.md')),
  ];
  return { head, action, open: [], specChanges: [], done: [] };
}
