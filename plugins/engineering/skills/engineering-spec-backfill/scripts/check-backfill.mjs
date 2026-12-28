#!/usr/bin/env node
// Kiểm cơ học spec vừa backfill: (a) trích dẫn file:line, (b) W11/W14, (c) Nguồn của từng R, (d) phạm vi file. Zero-dependency.
// Cách dùng: node check-backfill.mjs --root <gốc repo> --tmp <thư mục tạm> --check-request <check-request.mjs> <năng-lực>...
// Exit 0 đạt, 1 có phát hiện (mỗi dòng mở đầu [a]–[d]), 2 sai đầu vào hoặc một phép kiểm không chạy được.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { checkCitations } from './check-citations.mjs';

const USAGE = 'Cách dùng: check-backfill.mjs --root <gốc repo> --tmp <thư mục tạm> --check-request <check-request.mjs> <năng-lực>...';
const CAP_RE = /^[a-z0-9][a-z0-9-]*$/;
const REQ_RE = /^\s*[-*]\s+\*\*[a-z0-9-]+\/R[0-9]+\*\*/;
const DESIGN = String.raw`\[[^\]]+\]\(\.\./\.\./requests/[^)]+/design\.md\)`;
const CITE = '`[^`: ]*[./][^`: ]*:[0-9]+`';
const SOURCE_RE = new RegExp([
  `${DESIGN}$`,
  `${CITE} \\(test .+\\)$`,
  `${CITE} \\[Unverified\\]$`,
  String.raw`\[Unverified\] [^ ].*$`,
  `${CITE} lệch: ${DESIGN}$`,
].map((form) => `Nguồn: ${form}`).join('|'));

class InputError extends Error {}

function parseArgs(argv) {
  const opts = { caps: [] };
  const names = { '--root': 'root', '--tmp': 'tmp', '--check-request': 'checkRequest' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (names[a]) opts[names[a]] = argv[++i];
    else if (a.startsWith('--')) throw new InputError(`Tham số lạ: ${a}`);
    else opts.caps.push(a);
  }
  const values = [opts.root, opts.tmp, opts.checkRequest, ...opts.caps];
  if (values.some((v) => !v) || !opts.caps.length) throw new InputError(USAGE);
  const placeholder = values.find((v) => /[<>]/.test(v));
  if (placeholder) throw new InputError(`Chưa thay chỗ giữ chỗ: ${placeholder}`);
  const bad = opts.caps.find((c) => !CAP_RE.test(c));
  if (bad) throw new InputError(`Tên năng lực không hợp lệ: ${bad}`);
  if (!fs.existsSync(path.join(opts.root, 'docs'))) throw new InputError(`Không có thư mục docs/ trong ${opts.root}`);
  if (!fs.existsSync(opts.checkRequest)) throw new InputError(`Không tìm thấy ${opts.checkRequest}`);
  return opts;
}

// Chép nội dung, không chép link: giữ nguyên link thì request giả sẽ được ghi xuyên vào docs/ thật.
function copyTree(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const name of fs.readdirSync(from)) {
    const source = path.join(from, name);
    let stat;
    try { stat = fs.statSync(source); } catch (e) { if (e.code === 'ENOENT') continue; throw e; }
    if (stat.isDirectory()) copyTree(source, path.join(to, name));
    else fs.copyFileSync(source, path.join(to, name));
  }
}

// check-request chỉ kiểm spec qua một request khai năng lực, nên dựng request giả trên bản copy của docs/.
function checkStructure({ root, tmp, checkRequest, caps }) {
  fs.mkdirSync(tmp, { recursive: true });
  const work = fs.mkdtempSync(path.join(tmp, 'w14-'));
  try {
    copyTree(path.join(root, 'docs'), path.join(work, 'docs'));
    const now = new Date();
    const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    const request = path.join(work, 'docs', 'requests', `${today}-backfill-check`);
    fs.mkdirSync(request, { recursive: true });
    fs.writeFileSync(path.join(request, 'design.md'), ['## Ảnh hưởng spec', ...caps.map((c) => `- ${c}: thêm R1`), ''].join('\n'));
    let out;
    try {
      out = execFileSync(process.execPath, [path.resolve(checkRequest), request], { encoding: 'utf8', stdio: 'pipe' });
    } catch (e) {
      throw new InputError(`check-request lỗi (exit ${e.status}): ${String(e.stderr).trim()}`);
    }
    // Thiếu dòng tổng kết nghĩa là script không kiểm gì; im lặng lúc đó sẽ thành đạt giả.
    if (!/^\d+ cảnh báo\r?$/m.test(out)) throw new InputError(`${checkRequest} không in kết quả của check-request`);
    return out.split(/\r?\n/).filter((l) => /\[(W11|W14)\]/.test(l)).map((l) => `[b] ${l.replace(/^WARN /, '')}`);
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

function checkSources(root, specs) {
  const found = [];
  const designs = new Set();
  for (const { rel, text } of specs) {
    text.split(/\r?\n/).forEach((line, i) => {
      if (REQ_RE.test(line) && !line.includes('Nguồn:')) found.push(`[c] ${rel}:${i + 1} R thiếu Nguồn`);
      if (!line.includes('Nguồn:')) return;
      if (!SOURCE_RE.test(line)) found.push(`[c] ${rel}:${i + 1} Nguồn không đúng dạng`);
      for (const m of line.matchAll(/\.\.\/\.\.\/requests\/[^)]+\/design\.md/g)) designs.add(m[0].replace('../../', 'docs/'));
    });
  }
  for (const design of [...designs].sort()) {
    let text = '';
    try { text = fs.readFileSync(path.join(root, design), 'utf8'); } catch {}
    // Xét từng dòng: `\s` của JS vượt được xuống dòng.
    if (!text.split(/\r?\n/).some((l) => /^-\s+Trạng thái\s*:\s*merged\b/.test(l))) found.push(`[c] ${design}: request chưa merged`);
  }
  return found;
}

function checkScope(root) {
  let out;
  try {
    out = execFileSync('git', ['-C', root, 'status', '--porcelain', '--untracked-files=all'], { encoding: 'utf8', stdio: 'pipe', maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    throw new InputError(`git status lỗi ở ${root}: ${String(e.stderr).trim()}`);
  }
  return out.split('\n').filter((l) => l && !/^.. docs\/specs\//.test(l)).map((l) => `[d] thay đổi ngoài docs/specs: ${l}`);
}

export function main(argv) {
  try {
    const opts = parseArgs(argv);
    const root = path.resolve(opts.root);
    const specs = [];
    for (const cap of opts.caps) {
      const rel = `docs/specs/${cap}/spec.md`;
      // Thiếu file thì (b) báo W11.
      if (fs.existsSync(path.join(root, rel))) specs.push({ rel, text: fs.readFileSync(path.join(root, rel), 'utf8') });
    }
    const found = [
      ...specs.flatMap(({ rel, text }) => checkCitations(text, { root }).map((e) => `[a] ${rel}:${e.line} ${e.ref} — ${e.reason}`)),
      ...checkStructure({ ...opts, root }),
      ...checkSources(root, specs),
      ...checkScope(root),
    ];
    for (const line of found) console.log(line);
    console.log(`${found.length} phát hiện`);
    return found.length ? 1 : 0;
  } catch (e) {
    // Exit 1 dành cho phát hiện; mọi lỗi khác là kiểm chưa chạy xong.
    console.error(e instanceof InputError ? e.message : `Phép kiểm không chạy được: ${e.message}`);
    return 2;
  }
}

// realpath vì trên Windows skill được cài qua junction: argv[1] là đường dẫn junction còn import.meta.url là đường dẫn thật.
const invoked = (() => {
  try { return !!process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href; } catch { return false; }
})();
if (invoked) process.exitCode = main(process.argv.slice(2));
