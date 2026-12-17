#!/usr/bin/env node
// PostToolUse: một lượt chạy tự động hàng trăm lời gọi công cụ không bao giờ tới hook Stop, nên kiểm context ở đây để ghi nháp handoff.md.
// Chặn tần suất bằng mtime của tệp dấu ở os.tmpdir(): chưa đủ 30 giây thì thoát trước khi đọc transcript. Không bao giờ chặn, lỗi bất kỳ thì im lặng.
import { closeSync, openSync, readFileSync, statSync, utimesSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { handoffAuto, makeHandoffDeps } from './handoff-auto.mjs';

export const POST_THROTTLE_MS = 30000;

// deps: { now, tmpdir, mtime(file) → ms | null, touch(file, ms), run(input) }; mọi lỗi trả null.
export function handoffPost(input, deps) {
  try {
    if (input?.hook_event_name !== 'PostToolUse') return null;
    const sid = typeof input.session_id === 'string' ? input.session_id.replace(/[^\w-]/g, '_') : '';
    if (!sid) return null;
    const file = path.join(deps.tmpdir(), `aip-handoff-post-${sid}`);
    const now = deps.now();
    const last = deps.mtime(file);
    if (last !== null && now - last < POST_THROTTLE_MS) return null;
    deps.touch(file, now);
    return deps.run(input);
  } catch { return null; }
}

const realDeps = {
  now: () => Date.now(),
  tmpdir: () => os.tmpdir(),
  mtime: (f) => { try { return statSync(f).mtimeMs; } catch { return null; } },
  // wx khi tạo mới (không đi theo symlink đặt sẵn); đã có thì chỉ cập nhật mtime.
  touch: (f, ms) => {
    try { closeSync(openSync(f, 'wx')); } catch (e) { if (e?.code !== 'EEXIST') throw e; utimesSync(f, new Date(ms), new Date(ms)); }
  },
  run: (input) => handoffAuto(input, makeHandoffDeps(input)),
};

function main() {
  let input;
  // Pipe từ PowerShell 5.1 chèn BOM vào đầu stdin; JSON.parse lỗi sẽ làm hook im lặng cho qua.
  try { input = JSON.parse(readFileSync(0, 'utf8').replace(/^﻿/, '')); } catch { return; }
  const r = handoffPost(input, realDeps);
  if (r?.systemMessage) process.stdout.write(JSON.stringify({ systemMessage: r.systemMessage }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); } catch { /* fail-open: lỗi nội bộ không được chặn phiên làm việc */ }
  // Không process.exit(): để stdout được xả hết khi đầu ra là pipe.
  process.exitCode = 0;
}
