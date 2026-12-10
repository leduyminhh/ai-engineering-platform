// Chạy lint-imports thật trên khung Python tối thiểu cho từng file .importlinter (onion|hexagonal|cqrs|clean).
// Dùng: node run-importlinter.mjs <kind> [case]. Cần py (Python 3) và import-linter; PYTHONUTF8=0 (biến NOUTF8) tái hiện lỗi charmap trên Windows.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
const OUT = path.join(os.tmpdir(), 'aip-spike-python');
const rules = (k) => `${REPO}/plugins/backend/templates/structure/rules/python/${k}.importlinter`;

// Cây tuân thủ theo từng kiểu: file -> nội dung. Mỗi package có __init__.py.
const trees = {
  clean: {
    'entity/order.py': 'from myapp.shared import util\n',
    'usecase/place.py': 'from myapp.entity import order\n',
    'adapter/web/ctl.py': 'from myapp.usecase import place\n',
    'adapter/persistence/repo.py': 'from myapp.usecase import place\nimport sqlalchemy\n',
    'adapter/config/settings.py': 'import pydantic_settings\n',
    'framework/main.py': 'from myapp.adapter.web import ctl\nfrom myapp.adapter.persistence import repo\n',
    'shared/util.py': '',
  },
  hexagonal: {
    'domain/order.py': 'from myapp.shared import util\n',
    'application/place.py': 'from myapp.domain import order\n',
    'infrastructure/inbound/web/ctl.py': 'from myapp.application import place\n',
    'infrastructure/outbound/persistence/repo.py': 'from myapp.application import place\nimport sqlalchemy\n',
    'infrastructure/config/settings.py': 'import pydantic_settings\n',
    'shared/util.py': '',
  },
};
trees.onion = trees.hexagonal;
trees.cqrs = { ...trees.hexagonal }; delete trees.cqrs['application/place.py'];
trees.cqrs['application/command/place.py'] = 'from myapp.domain import order\n';
trees.cqrs['application/query/get.py'] = 'from myapp.domain import order\n';

// Ca vi phạm: file -> nội dung thêm vào (ghi đè).
const bad = {
  clean: {
    'entity-usecase': { 'entity/order.py': 'from myapp.usecase import place\n' },
    'usecase-adapter': { 'usecase/place.py': 'from myapp.adapter.persistence import repo\n' },
    'usecase-sqlalchemy': { 'usecase/place.py': 'import sqlalchemy\n' },
    'web-persistence': { 'adapter/web/ctl.py': 'from myapp.adapter.persistence import repo\n' },
    'config-leak': { 'usecase/place.py': 'import pydantic_settings\n' },
    'shared-entity': { 'shared/util.py': 'from myapp.entity import order\n' },
    'config-file': { 'adapter/config/settings.py': null, 'adapter/config.py': 'import pydantic_settings\n' },
    'config-dotenv': { 'adapter/config/settings.py': 'import pydantic_settings\nimport dotenv\n' },
    'no-shared': { 'shared/util.py': null, 'entity/order.py': '' },
  },
  hexagonal: {
    'domain-app': { 'domain/order.py': 'from myapp.application import place\n' },
    'app-infra': { 'application/place.py': 'from myapp.infrastructure.outbound.persistence import repo\n' },
    'web-persistence': { 'infrastructure/inbound/web/ctl.py': 'from myapp.infrastructure.outbound.persistence import repo\n' },
    'domain-sqlalchemy': { 'domain/order.py': 'import sqlalchemy\n' },
    'config-leak': { 'application/place.py': 'import pydantic_settings\n' },
    'shared-domain': { 'shared/util.py': 'from myapp.domain import order\n' },
    'config-file': { 'infrastructure/config/settings.py': null, 'infrastructure/config.py': 'import pydantic_settings\n' },
    'no-shared': { 'shared/util.py': null, 'domain/order.py': '' },
  },
};
bad.onion = bad.hexagonal;
bad.cqrs = JSON.parse(JSON.stringify(bad.hexagonal).replaceAll('application/place.py', 'application/command/place.py'));
bad.cqrs['command-query'] = { 'application/command/place.py': 'from myapp.application.query import get\n' };

function build(kind, name, patch) {
  const root = path.join(OUT, kind, name);
  fs.rmSync(root, { recursive: true, force: true });
  const files = { ...trees[kind] };
  for (const [f, c] of Object.entries(patch || {})) { if (c === null) delete files[f]; else files[f] = c; }
  const pkgs = new Set(['myapp']);
  for (const f of Object.keys(files)) {
    const parts = f.split('/'); parts.pop();
    for (let i = 1; i <= parts.length; i++) pkgs.add('myapp/' + parts.slice(0, i).join('/'));
  }
  for (const p of pkgs) { fs.mkdirSync(path.join(root, 'src', p), { recursive: true }); fs.writeFileSync(path.join(root, 'src', p, '__init__.py'), ''); }
  for (const [f, c] of Object.entries(files)) {
    // shared/util.py bị xoá: bỏ cả gói shared nếu rỗng
    fs.mkdirSync(path.dirname(path.join(root, 'src/myapp', f)), { recursive: true });
    fs.writeFileSync(path.join(root, 'src/myapp', f), c);
  }
  if (patch && patch['shared/util.py'] === null) fs.rmSync(path.join(root, 'src/myapp/shared'), { recursive: true, force: true });
  fs.copyFileSync(rules(kind), path.join(root, '.importlinter'));
  return root;
}

function run(root) {
  const r = spawnSync('py', ['-c', 'from importlinter.cli import lint_imports_command as m; m()', '--config', '.importlinter'], {
    cwd: root, encoding: 'utf8', env: { ...process.env, PYTHONUTF8: process.env.NOUTF8 ? '0' : '1', PYTHONPATH: path.join(root, 'src') },
  });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

const [kind, only] = process.argv.slice(2);
const cases = [['ok', null], ...Object.entries(bad[kind])];
for (const [name, patch] of cases) {
  if (only && only !== name) continue;
  const root = build(kind, name, patch);
  const { code, out } = run(root);
  const broken = [...out.matchAll(/^(.*) (BROKEN|KEPT)\s*$/gm)].map((m) => `${m[2]}:${m[1].trim()}`).join(' | ');
  console.log(`${kind}/${name}: exit ${code}${broken ? ' -> ' + broken : ''}`);
  if (only) console.log(out);
  else if (code !== 0 && !broken) console.log(out.split('\n').slice(0, 12).join('\n'));
}
