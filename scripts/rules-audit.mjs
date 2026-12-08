#!/usr/bin/env node
// Đo lại mức tuân thủ rule trên các project dùng aip từ transcript Claude Code, chỉ đọc, không ghi, không mạng.
// Phần này: đếm từ transcript (&& trong lệnh Bash theo rule 8 đã nạp hay chưa, skill-first); CLI và đầu ra thêm ở các task sau.

const RULE8_RE = /One Bash command per call|Một lệnh Bash|Không nối lệnh bằng/;
const ACTION_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
const HEREDOC_RE = /<<-?\s*(['"]?)([A-Za-z_]\w*)\1([^\n]*)\n[\s\S]*?\n[ \t]*\2[ \t]*(?=\n|$)/g;
const QUOTED_RE = /'[^']*'|"(?:\\.|[^"\\])*"/g;

// shortcut: không hiểu cú pháp shell đầy đủ ($(...), comment #, here-string), đủ cho đo tỷ lệ; nâng cấp khi sai số đáng kể.
export function countChain(command) {
  const plain = String(command ?? '').replace(HEREDOC_RE, '<<HEREDOC$3').replace(QUOTED_RE, '""');
  return plain.includes('&&');
}

export function analyzeSession(lines, { sidechain = false } = {}) {
  let instructions = '';
  const bash = { total: 0, chain: 0 };
  const seen = new Set();
  let skillSeen = false;
  let skillFirst = 'na';

  for (const line of lines) {
    let j;
    try { j = JSON.parse(line); } catch { continue; }
    if (j?.type === 'attachment' && j.attachment?.type === 'instructions') {
      for (const f of j.attachment.files ?? []) instructions += `\n${f?.content ?? ''}`;
      continue;
    }
    if (j?.type !== 'assistant' || !Array.isArray(j.message?.content)) continue;
    for (const b of j.message.content) {
      if (b?.type !== 'tool_use' || seen.has(b.id)) continue;
      seen.add(b.id);
      const command = b.input?.command;
      if (b.name === 'Bash') {
        bash.total++;
        if (countChain(command)) bash.chain++;
      }
      if (b.name === 'Skill') skillSeen = true;
      const isAction = ACTION_TOOLS.has(b.name) || (b.name === 'Bash' && /\bgit\s+commit\b/.test(command ?? ''));
      if (isAction && skillFirst === 'na' && !sidechain) skillFirst = skillSeen ? 'applicable-passed' : 'applicable-failed';
    }
  }
  return { sidechain, rule8Loaded: RULE8_RE.test(instructions), bash, skillFirst };
}

export function aggregate(sessions) {
  const chain = { mainLoaded: { total: 0, chain: 0 }, mainNot: { total: 0, chain: 0 }, subLoaded: { total: 0, chain: 0 }, subNot: { total: 0, chain: 0 } };
  const skillFirst = { applicable: 0, passed: 0 };
  for (const s of sessions) {
    const cell = chain[`${s.sidechain ? 'sub' : 'main'}${s.rule8Loaded ? 'Loaded' : 'Not'}`];
    cell.total += s.bash.total;
    cell.chain += s.bash.chain;
    if (s.skillFirst !== 'na') skillFirst.applicable++;
    if (s.skillFirst === 'applicable-passed') skillFirst.passed++;
  }
  return { chain, skillFirst };
}
