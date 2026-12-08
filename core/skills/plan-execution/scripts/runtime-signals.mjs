#!/usr/bin/env node
// Tách tín hiệu lỗi runtime (người dùng ngắt, từ chối tool, câu sửa, agent tự nhận sai) từ transcript Claude Code.
// Chỉ đọc transcript, không mạng; mọi đoạn trích qua scrub rồi cắt 300 ký tự trước khi ra khỏi script.
import fs from 'node:fs';
import { scrub } from './secret-scrub.mjs';

const MAX_CHARS = 300;
// Giới hạn đầu vào của scrub: lookahead của long-alnum là bậc hai trên chuỗi gạch nối rất dài.
const SCRUB_CAP = 4000;
const INTERRUPT = '[Request interrupted by user';
const INTERRUPT_TOOL = '[Request interrupted by user for tool use]';

// So trên chữ thường sau NFC; \b của regex không dùng được với chữ có dấu nên câu tiếng Việt so chuỗi con.
const CORRECTION_VI = ['sai rồi', 'làm lại', 'sửa lại', 'không phải', 'không đúng', 'hiểu sai', 'đã bảo', 'đã nói là',
  'nhầm rồi', 'hoàn tác', 'đừng làm', 'dừng lại'];
const CORRECTION_EN = [/\bwrong\b/, /\bredo\b/, /\bundo\b/, /\brevert\b/, /\bnot what i\b/, /misunderst/, /\bnot right\b/,
  /\bi (?:told|said) you\b/, /\bdon'?t do that\b/];
const SELF_ADMIT_VI = ['tôi nhầm', 'tôi đã sai', 'xin lỗi'];
const SELF_ADMIT_EN = [/\bmy mistake\b/, /\bi was wrong\b/, /\bi made an error\b/];

export function readJsonl(file) {
  const entries = [];
  let skippedLines = 0;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    let obj;
    try { obj = JSON.parse(line); } catch { skippedLines++; continue; }
    if (!obj || typeof obj !== 'object' || typeof obj.type !== 'string') { skippedLines++; continue; }
    entries.push(obj);
  }
  return { entries, skippedLines };
}

export function clip(text) {
  if (text == null) return null;
  const s = String(text);
  let out = scrub(s.slice(0, SCRUB_CAP));
  // Token có thể bị cắt đôi ở ranh SCRUB_CAP và không còn khớp mẫu: bỏ cụm cuối.
  if (s.length > SCRUB_CAP) out = out.replace(/\S*$/, '');
  const chars = Array.from(out);
  return chars.length > MAX_CHARS || s.length > SCRUB_CAP ? `${chars.slice(0, MAX_CHARS - 1).join('')}…` : out;
}

function textOf(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return null;
  const parts = content.filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text);
  return parts.length ? parts.join('\n') : null;
}

function resultText(content) {
  const block = Array.isArray(content) ? content.find((b) => b && b.type === 'tool_result') : null;
  if (!block) return null;
  return typeof block.content === 'string' ? block.content : textOf(block.content);
}

const norm = (t) => t.normalize('NFC').toLowerCase();
const matches = (t, vi, en) => { const s = norm(t); return vi.some((p) => s.includes(p)) || en.some((re) => re.test(s)); };

export function extractSignals(entries, { sidechain = false, keep = () => true } = {}) {
  const rows = entries.filter((e) => (e.type === 'user' || e.type === 'assistant') && e.isMeta !== true);
  const isSide = (e) => sidechain || e.isSidechain === true;
  const userText = (e) => (e.type === 'user' && !isSide(e) ? textOf(e.message?.content) : null);
  const isPrompt = (e) => { const t = userText(e); return t != null && !t.startsWith('<') && !t.startsWith(INTERRUPT); };
  const byUuid = new Map(rows.map((e) => [e.uuid, e]));
  const used = new Set();
  const nextPrompt = (i) => {
    for (let j = i + 1; j < rows.length; j++) {
      if (isPrompt(rows[j])) { used.add(j); return clip(userText(rows[j])); }
    }
    return null;
  };
  const signal = (kind, e, extra) => ({
    kind, timestamp: e.timestamp ?? null, sessionId: e.sessionId ?? null, sidechain: isSide(e), tool: null, nextPrompt: null, ...extra,
  });

  const out = [];
  const pending = [];
  let prevRejected = false;
  rows.forEach((e, i) => {
    const wasRejected = prevRejected;
    prevRejected = false;
    if (e.type === 'assistant') {
      const t = textOf(e.message?.content);
      if (t && keep(e) && matches(t, SELF_ADMIT_VI, SELF_ADMIT_EN)) out.push(signal('self-admit', e, { excerpt: clip(t) }));
      return;
    }
    if (isSide(e)) return;
    if (e.toolDenialKind === 'user-rejected') {
      prevRejected = true;
      if (!keep(e)) return;
      const src = byUuid.get(e.sourceToolAssistantUUID);
      const toolUseId = Array.isArray(e.message?.content) ? e.message.content.find((b) => b?.type === 'tool_result')?.tool_use_id : undefined;
      const uses = Array.isArray(src?.message?.content) ? src.message.content.filter((b) => b?.type === 'tool_use') : [];
      const use = uses.find((b) => b.id === toolUseId) ?? uses[0];
      out.push(signal('user-rejected', e, { tool: use?.name ?? null, excerpt: clip(resultText(e.message?.content)), nextPrompt: nextPrompt(i) }));
      return;
    }
    const t = userText(e);
    if (t == null) return;
    if (t.startsWith(INTERRUPT)) {
      if (wasRejected && t.startsWith(INTERRUPT_TOOL)) return;
      if (keep(e)) out.push(signal('interrupt', e, { excerpt: clip(t), nextPrompt: nextPrompt(i) }));
      return;
    }
    if (!t.startsWith('<') && keep(e) && matches(t, CORRECTION_VI, CORRECTION_EN)) pending.push([i, signal('correction', e, { excerpt: clip(t) })]);
  });
  // Câu sửa xét sau cùng vì một dòng đã làm nextPrompt của ngắt/từ chối không được tính lại.
  for (const [i, s] of pending) if (!used.has(i)) out.push(s);
  return out;
}
