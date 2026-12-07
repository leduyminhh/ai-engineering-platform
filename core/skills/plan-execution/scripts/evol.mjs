#!/usr/bin/env node
// Bản ghi tiến hoá của aip: kiểm (validate) và ghi (append) docs/requests/<request>/evol.jsonl; measure thêm ở Task 2.
// Cách dùng: evol.mjs validate <file> | evol.mjs append <requestDir> <file> --confirmed. Thoát: validate 0/1, append 0/2 (thiếu --confirmed, đường dẫn sai), 1 khi nội dung lỗi.
// Chỉ dùng built-in của Node để chạy được ở project đích mà không cài thêm gì.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export class UsageError extends Error {}

const TAXONOMY_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'references', 'evol-taxonomy.json');
const SEVERITY = ['critical', 'major', 'minor'];
const CONFIRM = ['đồng ý', 'sửa', 'bác'];
const ORIGIN = ['grader', 'sweep', 'eval'];
const CAUSE_KIND = ['skill', 'hook', 'workflow', 'template'];
const CAUSE_ID_RE = /^[a-z0-9][a-z0-9._-]*$/;
const EVIDENCE_MAX = 200;
// Sự cố từ lượt quét hoặc eval luôn là một loại cố định: bug bị review bỏ sót, hoặc eval tụt.
const ORIGIN_CATEGORY = { sweep: 'review-bo-sot', eval: 'eval-tut' };

export function loadTaxonomy(file = TAXONOMY_FILE) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function checkMeasure(o, taxonomy) {
  if (o.schema !== 1) return 'measure: schema phải là 1';
  if (o.taxonomy !== taxonomy.version) return `measure: taxonomy phải là ${taxonomy.version}`;
  if (!['feature', 'bugfix'].includes(o.workflow)) return 'measure: workflow phải là feature hoặc bugfix';
  if (!['ledger', 'diff'].includes(o.source)) return 'measure: source phải là ledger hoặc diff';
  if (!['plugin-json', 'installed', 'none'].includes(o.versionSource)) return 'measure: versionSource sai';
  if (typeof o.skipped !== 'boolean') return 'measure: skipped phải là boolean';
  return null;
}

// Trả về đúng một thông điệp cho mỗi sự cố sai để lỗi không nhân lên khi một khoá sai kéo theo khoá khác.
function checkIncident(o, taxonomy) {
  const cat = taxonomy.categories.find((c) => c.id === o.category);
  if (!cat) return `incident: category "${o.category}" không có trong bảng phân loại`;
  if (o.group !== cat.group) return `incident: group phải là ${cat.group} cho loại ${cat.id}`;
  if (typeof o.id !== 'string' || !o.id) return 'incident: id phải là chuỗi không rỗng';
  if (!SEVERITY.includes(o.severity)) return `incident: severity phải thuộc ${SEVERITY.join('|')}`;
  if (!CONFIRM.includes(o.confirm)) return `incident: confirm phải thuộc ${CONFIRM.join('|')}`;
  if (typeof o.safety !== 'boolean') return 'incident: safety phải là boolean';
  if (!ORIGIN.includes(o.origin)) return `incident: origin phải thuộc ${ORIGIN.join('|')}`;
  if (ORIGIN_CATEGORY[o.origin] && o.category !== ORIGIN_CATEGORY[o.origin]) return `incident: origin ${o.origin} chỉ đi với loại ${ORIGIN_CATEGORY[o.origin]}`;
  if (!isObj(o.cause) || !CAUSE_KIND.includes(o.cause.kind)) return `incident: cause.kind phải thuộc ${CAUSE_KIND.join('|')}`;
  if (typeof o.cause.id !== 'string' || !CAUSE_ID_RE.test(o.cause.id)) return 'incident: cause.id không khớp mẫu';
  if (typeof o.evidence !== 'string' || !o.evidence) return 'incident: evidence phải là chuỗi không rỗng';
  if (o.evidence.length > EVIDENCE_MAX) return `incident: evidence dài hơn ${EVIDENCE_MAX} ký tự`;
  if (/[`\r\n]/.test(o.evidence)) return 'incident: evidence không được có backtick hay xuống dòng';
  if (typeof o.proposal !== 'string' || !o.proposal) return 'incident: proposal phải là chuỗi không rỗng';
  return null;
}

export function validateLines(lines, taxonomy) {
  const errors = [];
  let seenIncident = false;
  lines.forEach((text, i) => {
    const line = i + 1;
    const err = (msg) => errors.push({ line, msg });
    let o;
    try { o = JSON.parse(text); } catch { return err('không phải JSON'); }
    if (!isObj(o)) return err('dòng phải là một đối tượng JSON');
    if (i === 0 && o.type !== 'measure') err('dòng đầu phải là measure');
    if (o.type === 'measure') {
      if (seenIncident) return err('measure đứng sau sự cố');
      const m = checkMeasure(o, taxonomy);
      if (m) err(m);
    } else if (o.type === 'incident') {
      // Sự cố ở dòng 1 đã bị báo "dòng đầu phải là measure"; không tính nó để measure ngay sau không bị báo lần hai.
      if (i > 0) seenIncident = true;
      const m = checkIncident(o, taxonomy);
      if (m) err(m);
    } else if (i > 0) err(`type "${o.type}" không hợp lệ`);
  });
  return { errors };
}

class EvolValidationError extends Error {}

// Chỉ ghi vào docs/requests/<request>/: evol.jsonl đi cùng git của project, còn .aip/ bị git-ignore nên mất khi đổi máy.
export function appendEvol({ requestDir, lines, confirmed }, taxonomy = loadTaxonomy()) {
  if (confirmed !== true) throw new UsageError('thiếu --confirmed: chỉ ghi sau khi người dùng xác nhận sự cố');
  const dir = path.resolve(requestDir);
  const norm = dir.replace(/\\/g, '/');
  if (!/\/docs\/requests\/[^/]+$/.test(norm) || norm.toLowerCase().split('/').includes('.aip')) {
    throw new UsageError(`đường dẫn phải là docs/requests/<request>, không dưới .aip: ${requestDir}`);
  }
  const { errors } = validateLines(lines, taxonomy);
  if (errors.length) throw new EvolValidationError(errors.map((e) => `dòng ${e.line}: ${e.msg}`).join('\n'));
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, 'evol.jsonl');
  try {
    // wx: ghi lần hai sẽ nhân đôi dòng measure, nên từ chối thay vì nối thêm.
    fs.writeFileSync(target, `${lines.join('\n')}\n`, { flag: 'wx' });
  } catch (e) {
    if (e?.code === 'EEXIST') throw new UsageError(`${target} đã có, không ghi đè`);
    throw e;
  }
  return { path: target };
}

const readLines = (file) => fs.readFileSync(file, 'utf8').split(/\r\n|\r|\n/).filter((l) => l.trim() !== '');

function main(argv) {
  const [cmd, ...rest] = argv;
  const flags = rest.filter((a) => a.startsWith('--'));
  const args = rest.filter((a) => !a.startsWith('--'));
  try {
    if (cmd === 'validate' && args.length === 1) {
      const { errors } = validateLines(readLines(args[0]), loadTaxonomy());
      for (const e of errors) console.error(`dòng ${e.line}: ${e.msg}`);
      return errors.length ? 1 : 0;
    }
    if (cmd === 'append' && args.length === 2) {
      const res = appendEvol({ requestDir: args[0], lines: readLines(args[1]), confirmed: flags.includes('--confirmed') });
      console.log(res.path);
      return 0;
    }
    throw new UsageError('cách dùng: evol.mjs validate <file> | evol.mjs append <requestDir> <file> --confirmed');
  } catch (e) {
    console.error(`evol: ${e.message}`);
    return e instanceof UsageError ? 2 : 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(main(process.argv.slice(2)));
