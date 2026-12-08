import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeSession, aggregate, countChain } from '../scripts/rules-audit.mjs';

const instr = (content) => JSON.stringify({ type: 'attachment', attachment: { type: 'instructions', files: [{ path: 'AGENTS.md', content }] } });
const tool = (id, name, input) => JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input }] } });
const bash = (id, command) => tool(id, 'Bash', { command });
const RULE = '8. **One Bash command per call.** No `&&` chains';

test('rules-audit AC2.1: bốn ô && theo nạp rule × phiên chính/subagent, bỏ && trong chuỗi nháy và heredoc', () => {
  const heredoc = "cat <<'EOF' > f.txt\nfoo && bar\nEOF";
  const loadedMain = analyzeSession([instr(RULE), bash('1', 'a && b'), bash('2', 'echo "x && y"'), bash('3', heredoc)], { sidechain: false });
  const notMain = analyzeSession([bash('1', 'a && b')], { sidechain: false });
  const loadedSub = analyzeSession([instr(RULE), bash('1', 'a && b')], { sidechain: true });

  assert.equal(loadedMain.rule8Loaded, true);
  assert.equal(notMain.rule8Loaded, false);
  assert.deepEqual(aggregate([loadedMain, notMain, loadedSub]).chain, {
    mainLoaded: { total: 3, chain: 1 },
    mainNot: { total: 1, chain: 1 },
    subLoaded: { total: 1, chain: 1 },
    subNot: { total: 0, chain: 0 },
  });
});

test('rules-audit AC2.1: countChain bỏ qua && trong nháy và heredoc, giữ phần còn lại của dòng mở heredoc', () => {
  assert.equal(countChain('a && b'), true);
  assert.equal(countChain("echo 'a && b'"), false);
  assert.equal(countChain('echo "a && b"'), false);
  assert.equal(countChain("cat <<'EOF'\na && b\nEOF"), false);
  assert.equal(countChain("cat <<EOF && ls\nbody\nEOF"), true);
  assert.equal(countChain('a || b; c'), false);
});

test('rules-audit AC2.1: tool_use trùng id chỉ đếm một lần', () => {
  const s = analyzeSession([bash('1', 'a && b'), bash('1', 'a && b')], { sidechain: false });
  assert.deepEqual(s.bash, { total: 1, chain: 1 });
});

test('rules-audit AC2.2: skill-first đạt khi Skill đứng trước hành động đầu, phiên chỉ đọc không tính', () => {
  const passed = analyzeSession([tool('1', 'Skill', { skill: 'x' }), tool('2', 'Edit', {})], { sidechain: false });
  const failed = analyzeSession([tool('1', 'Edit', {}), tool('2', 'Skill', { skill: 'x' })], { sidechain: false });
  const commit = analyzeSession([bash('1', 'git commit -m x')], { sidechain: false });
  const readOnly = analyzeSession([tool('1', 'Read', {}), bash('2', 'ls')], { sidechain: false });
  const sub = analyzeSession([tool('1', 'Edit', {})], { sidechain: true });

  assert.equal(passed.skillFirst, 'applicable-passed');
  assert.equal(failed.skillFirst, 'applicable-failed');
  assert.equal(commit.skillFirst, 'applicable-failed');
  assert.equal(readOnly.skillFirst, 'na');
  assert.equal(sub.skillFirst, 'na');
  assert.deepEqual(aggregate([passed, failed, readOnly, sub]).skillFirst, { applicable: 2, passed: 1 });
});

test('rules-audit: dòng JSON hỏng bị bỏ qua, không ném lỗi', () => {
  const s = analyzeSession(['{không phải json', '', bash('1', 'a')], { sidechain: false });
  assert.deepEqual(s.bash, { total: 1, chain: 0 });
});
