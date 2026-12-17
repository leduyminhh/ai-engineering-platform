// Contract 72: canh tổng độ dài `description` của skill/workflow xuất bản (request token-diet, AC2.3).
// Cùng tập id với loadRoutingDocs() của scripts/routing-score.mjs nhưng đo mô tả đầy đủ, gồm phần "Không dùng khi".
export const MAX_DESCRIPTION_TOTAL = 21967; // trần tạm = nền đo trước khi rút mô tả; hạ về 18500 ở Task 6
export const MAX_DESCRIPTION_EACH = 1024;

const cp = (s) => [...s].length;

// `descriptions`: mảng { id, description }; bỏ trống thì đọc từ nguồn repo.
export async function descriptionBudget(descriptions, ctx) {
  const list = descriptions ?? await loadDescriptions(ctx);
  return {
    sum: list.reduce((n, d) => n + cp(d.description), 0),
    over1024: list.filter((d) => cp(d.description) > MAX_DESCRIPTION_EACH).map((d) => d.id),
  };
}

async function loadDescriptions({ path, pathToFileURL, REPO_ROOT }) {
  const imp = (...p) => import(pathToFileURL(path.join(REPO_ROOT, ...p)).href);
  const { loadCore, loadWorkflows, loadPlugins } = await imp('cli', 'lib', 'plugins.mjs');
  const { offeredCatalog } = await imp('cli', 'lib', 'install.mjs');
  const groups = [loadCore(), loadWorkflows(), ...loadPlugins()].filter(Boolean);
  const desc = new Map(groups.flatMap((g) => g.stages.map((s) => [`${g.id}/${s.id}`, s.description || ''])));
  const ids = new Set(offeredCatalog().plugins.flatMap((p) => p.skillIds).filter((s) => s !== 'core/principles'));
  for (const s of groups.find((g) => g.id === 'workflows')?.stages || []) ids.add(`workflows/${s.id}`);
  return [...ids].map((full) => ({ id: full, description: desc.get(full) || '' }));
}

export default async function run({ ok, ctx }) {
  const b = await descriptionBudget(undefined, ctx);
  ok(b.sum <= MAX_DESCRIPTION_TOTAL, `AC2.3: Σ description skill xuất bản ≤ ${MAX_DESCRIPTION_TOTAL} (đo được ${b.sum})`);
  ok(b.over1024.length === 0, `AC2.3: mỗi description ≤ ${MAX_DESCRIPTION_EACH} ký tự (vượt: ${b.over1024.join(', ') || 'không'})`);

  // Ca âm: dữ liệu giả phải làm hàm đo báo vượt, nếu không contract trên không canh được gì.
  const fake = await descriptionBudget([{ id: 'a/x', description: 'x'.repeat(MAX_DESCRIPTION_TOTAL + 1) }]);
  ok(fake.sum > MAX_DESCRIPTION_TOTAL && fake.over1024[0] === 'a/x', 'AC2.3: descriptionBudget bắt tổng vượt trần và mô tả > 1024');
  const emoji = await descriptionBudget([{ id: 'a/y', description: '😀'.repeat(3) }]);
  ok(emoji.sum === 3, 'AC2.3: đo bằng code point, không bằng UTF-16');
}
