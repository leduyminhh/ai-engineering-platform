// aip status --review — trang tổng quan request cho người duyệt, chỉ đọc: docs/requests, docs/decisions, docs/specs, .aip/runs và git đọc.
// Không import status.mjs (status.mjs import module này): buildStatus và git do runStatus truyền vào.
import fs from 'node:fs';
import path from 'node:path';
import { requestStatusToken, STATUSES, inProgressMergedInto, strayRequestFiles, isProposedAdr, linesOf } from '../../core/skills/artifact-templates/scripts/check-request.mjs';

const readText = (f) => { try { return fs.readFileSync(f, 'utf8').replace(/\r/g, ''); } catch { return null; } };
const listDir = (dir, opts) => { try { return fs.readdirSync(dir, opts); } catch { return []; } };
const tryGit = (git, args, cwd) => { try { return git(args, cwd); } catch { return null; } };
const STATUS_PREFIX_RE = /^-\s+Trạng thái\s*:\s*/;
const ADR_LINK_RE = /decisions\/(\d{4}-[^)#\s]+\.md)/g;
const DAY_MS = 86_400_000;
const SPEC_WINDOW_DAYS = 30;
// Nội dung một mục H2 mà tiêu đề khớp `re`, đến H2 kế tiếp.
const sectionOf = (text, re) => ((text ?? '').split(re)[1] ?? '').split(/^## /m)[0];
const listItems = (section) => section.split('\n').filter((l) => /^\s*- /.test(l));
// Hàng bảng Lịch sử của spec sống: | <ngày> | [<request>](…) | <ids> | <hành động> |; dòng không khớp bị bỏ.
const HISTORY_ROW_RE = /^\| (\d{4}-\d{2}-\d{2}) \| \[([^\]]+)\][^|]*\| ([^|]+) \| ([^|]+) \|$/gm;

function specChangesOf(docsRoot, now) {
  const since = new Date(now - SPEC_WINDOW_DAYS * DAY_MS).toISOString().slice(0, 10);
  const specs = path.join(docsRoot, 'docs', 'specs');
  return listDir(specs).flatMap((cap) => [...(readText(path.join(specs, cap, 'spec.md')) ?? '').matchAll(HISTORY_ROW_RE)]
    .map((m) => ({ date: m[1], cap, ids: m[3].trim(), act: m[4].trim(), request: m[2] })))
    .filter((c) => c.date >= since).sort((a, b) => b.date.localeCompare(a.date));
}

function readRequest(docsRoot, runsRoot, name) {
  const dir = path.join(docsRoot, 'docs', 'requests', name);
  const texts = ['design.md', 'requirement.md', 'brief.md'].map((f) => readText(path.join(dir, f)));
  const [design] = texts;
  const line = texts.flatMap((t) => linesOf(t ?? '')).find((l) => requestStatusToken(l) !== null);
  let strays = [];
  try { strays = strayRequestFiles(dir); } catch { /* thư mục không đọc được thì không có gì để báo sót */ }
  const anyDoc = texts.find((x) => x !== null) ?? '';
  const statusLine = line ? line.replace(STATUS_PREFIX_RE, '').trim() : null;
  const ledger = readText(path.join(runsRoot, '.aip', 'runs', name, 'root', 'progress.md')) ?? '';
  return {
    name, dir, date: name.slice(0, 10), token: line ? requestStatusToken(line) : null, statusLine,
    title: (anyDoc.match(/^# (.+)$/m)?.[1] ?? name).replace(/^(Thiết kế|Requirement|Brief|Yêu cầu)\s*:\s*/i, ''),
    hash: statusLine?.match(/^merged\b.*?\b([0-9a-f]{7,40})\b/)?.[1] ?? null,
    hasPlan: listDir(dir).includes('plan.md'), strays,
    tasks: { done: new Set([...ledger.matchAll(/^Task (\d+): complete/gm)].map((m) => m[1])).size, total: (readText(path.join(dir, 'plan.md')) ?? '').match(/^### Task \d+/gm)?.length ?? 0 },
    risks: listItems(sectionOf(design, /^## Rủi ro[^\n]*$/m)).length,
    minors: listItems(sectionOf(design, /^## Minor còn mở\s*$/m)).filter((l) => !/đã sửa/.test(l)),
    adrs: [...new Set(texts.flatMap((t) => [...(t ?? '').matchAll(ADR_LINK_RE)].map((m) => m[1])))],
  };
}

export function buildReview({ docsRoot, runsRoot, git, buildStatus, now = Date.now() }) {
  const reqRoot = path.join(docsRoot, 'docs', 'requests');
  const requests = listDir(reqRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_'))
    .map((d) => readRequest(docsRoot, runsRoot, d.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  const head = tryGit(git, ['rev-parse', '--abbrev-ref', 'HEAD'], docsRoot);

  const item = (kind, it, request, todo) => ({ kind, item: it, request, todo });
  const unclosed = requests.map((r) => ({ r, hit: r.token === 'in-progress' ? inProgressMergedInto({ designPath: path.join(r.dir, 'design.md'), git }) : null })).filter((x) => x.hit);
  const proposed = listDir(path.join(docsRoot, 'docs', 'decisions')).filter((f) => /^\d{4}-.+\.md$/.test(f) && isProposedAdr(readText(path.join(docsRoot, 'docs', 'decisions', f)) ?? ''));
  const blocked = requests.flatMap((r) => {
    const ledgerDir = path.join(runsRoot, '.aip', 'runs', r.name);
    if (!fs.existsSync(ledgerDir) || /^Plan: complete\s*$/m.test(readText(path.join(ledgerDir, 'root', 'progress.md')) ?? '')) return [];
    let needs = [];
    try { needs = buildStatus({ docsRoot, runsRoot, request: r.name, now, git }).needs; } catch { /* buildStatus hỏng thì bỏ request này, không làm sập cả trang */ }
    return needs.map((n) => item('Part vướng', `part ${n.part}`, r.name, n.reason));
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
  const newestFirst = (a, b) => b.name.localeCompare(a.name);
  const open = requests.filter((r) => ['draft', 'approved', 'in-progress'].includes(r.token) && !unclosed.some((u) => u.r === r)).sort(newestFirst)
    .map((r) => ({ date: r.date, name: r.name, title: r.title, status: r.token, statusLine: r.statusLine, tasks: r.tasks, risks: r.risks }));
  const done = requests.filter((r) => r.token === 'merged').sort(newestFirst).map((r) => ({ date: r.date, name: r.name, title: r.title, hash: r.hash }));
  return { head, action, open, specChanges: specChangesOf(docsRoot, now), done };
}
