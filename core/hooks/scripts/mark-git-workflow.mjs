#!/usr/bin/env node
// PreToolUse (Skill) và UserPromptExpansion: ghi dấu "phiên/subagent đã gọi skill git-workflow" để guard-bash mở cổng commit.
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import os from 'node:os';
import path from 'node:path';

const sha256 = (s) => createHash('sha256').update(String(s)).digest('hex');
const SKILL = /^(?:[^:]+:)?git-workflow$/;

// Dấu nằm ngoài cây làm việc; băm id để tên file không lộ giá trị thô.
export const markDir = (sessionId) => path.join(os.tmpdir(), 'aip-git-workflow', sha256(sessionId));
export const markFile = (sessionId, agentId) => path.join(markDir(sessionId), agentId ? sha256(agentId) : 'main');
// Chỉ ENOENT nghĩa là "chưa có dấu"; throwIfNoEntry:false có thể nuốt cả ENOTDIR nên không dùng, lỗi khác ném ra để guard-bash fail-open.
export const hasMark = (sessionId, agentId) => {
  try { statSync(markFile(sessionId, agentId)); return true; } catch (e) { if (e.code === 'ENOENT') return false; throw e; }
};

function main() {
  let input;
  try { input = JSON.parse(readFileSync(0, 'utf8').replace(/^﻿/, '')); } catch { return; }
  const sid = input?.session_id;
  if (typeof sid !== 'string' || !sid) return;
  // Matcher của UserPromptExpansion đã lọc đúng lệnh, nên khớp sự kiện là đủ.
  const hit = input.hook_event_name === 'UserPromptExpansion'
    || (input.tool_name === 'Skill' && SKILL.test(String(input.tool_input?.skill ?? '')));
  if (!hit) return;
  const agent = input.hook_event_name === 'UserPromptExpansion' ? undefined : input.agent_id;
  mkdirSync(markDir(sid), { recursive: true });
  writeFileSync(markFile(sid, agent), '');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); } catch { /* fail-open: hook ghi dấu không bao giờ chặn phiên */ }
  process.exitCode = 0;
}
