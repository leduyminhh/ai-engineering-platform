// antigravity adapter — Google Antigravity cũng đọc AGENTS.md làm "hợp đồng".
// Mỗi plugin sinh một bộ riêng: build/antigravity/<id>/AGENTS.md + docs/workflow/<stage>.md.
import { agentsFiles } from '../_shared/lib.mjs';
import { neutralize } from '../_shared/neutral.mjs';

export default {
  name: 'antigravity',
  describe: 'Google Antigravity — build/antigravity/<id>/AGENTS.md + docs/workflow/ cho mỗi plugin',
  transform: neutralize,
  build(plugins, { core }) {
    // Skill dùng chung của core (core/skills/) gộp vào bundle TỪNG plugin —
    // cùng cách core principles được inline per-plugin; chúng nằm chung nhóm "Skill (gọi theo yêu cầu)".
    const bundle = (p, stages) => agentsFiles({ ...p, stages }, { tool: 'Antigravity', base: p.id, core });
    return [
      // Bundle core chỉ dành cho bản cài riêng core.
      ...bundle(core, core.stages || []),
      ...plugins.flatMap((p) => bundle(p, [...p.stages, ...(core.stages || [])])),
    ];
  },
};
