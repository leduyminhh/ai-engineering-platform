// Pin request 2026-12-09-backend-template-standardization: tài liệu chéo và research của template backend; request 2026-12-30-backend-enrich (P3a) mở rộng pin này.
// Khối mã/bảng được pin đặt ngay sau một dòng `<!-- block:<ID> -->`; mỗi task thêm assertion của AC mình ở cuối hàm.

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8');
  const exists = (...p) => fs.existsSync(path.join(REPO_ROOT, ...p));

  // Tên kiểu cũ dựng lúc chạy để chính pin không chứa chuỗi mà quét AC10.2 tìm.
  const OLD_TAIL = ['clean', 'cqrs'].join('-');
  const OLD_ID = ['hexagonal', OLD_TAIL].join('-');
  const OLD_TPL = `${OLD_TAIL}.template.md`;
  const oldRe = (extra, flags) => new RegExp(`${OLD_ID}|${extra}`, flags);

  // Trả phần văn bản từ dòng sau marker tới dòng trống đầu tiên sau khối mã/bảng; '' khi thiếu marker.
  const block = (text, id) => {
    const at = text.indexOf(`<!-- block:${id} -->`);
    if (at < 0) return '';
    const rest = text.slice(text.indexOf('\n', at) + 1);
    const fence = rest.startsWith('```') ? rest.indexOf('\n```', 3) : -1;
    if (fence >= 0) return rest.slice(0, fence + 4);
    const blank = rest.search(/\n\s*\n/);
    return blank < 0 ? rest : rest.slice(0, blank);
  };

  const codeLines = (b) => b.split('\n').filter((l) => l.trim() !== '' && !l.startsWith('```')).length;
  const CC = ['plugins', 'backend', 'templates', 'architecture', 'cross-cutting'];

  // Helper thuần cho bảng FILE-PLACEMENT (F4): so theo đoạn nguyên vẹn (không prefix) và kiểm ngược ô `—`.
  const normSegs = (p) => p.split('/').filter(Boolean);
  const segPattern = (s) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/<[^>/]+>/g, '[^/]+')}$`);
  const pathSegEqual = (cell, node) => {
    const c = normSegs(cell);
    const n = normSegs(node);
    return c.length === n.length && c.every((s, i) => segPattern(s).test(n[i]));
  };
  const ROW_MATCHERS = [
    [/^Aggregate$/i, /(^|\/)domain\/model\/[^/]+\/|^entity\//],
    [/^Value object$/i, /(^|\/)domain\/model\/[^/]+\/vo\/|^entity\/vo\/|^entity\/money\.py$/],
    [/^Domain exception$/i, /(^|\/)domain\/exception\/|domain\/exceptions\.py$|^entity\/exception\//],
    [/^Exception tầng application$/i, /(^|\/)application\/exception\/|application\/exceptions\.py$|^usecase\/exception\//],
    [/^Lớp nền exception theo key$/i, /^shared\/exception(\/|\.py$)/],
    [/^Use case \/ handler$/i, /(^|\/)application\/(service|services|command\/handler|query\/handler)\/|usecase\/interactor\//],
    [/^Port vào$/i, /(^|\/)application\/port\/in\/|application\/ports\/inbound\.py$|usecase\/port\/in\/|usecase\/port\/input_boundary\.py$/],
    [/^Port ra$/i, /(^|\/)domain\/repository\/|(^|\/)application\/ports?(\/out)?\/|usecase\/port\/out\/|usecase\/port\/gateway\.py$/],
    [/^Controller$/i, /^webapi\/|(^|\/)infrastructure\/(.+\/)?web\/|(^|\/)adapter\/(in\/)?web\/?/],
    [/^Request DTO$/i, /(^|\/)contract\/dto\/|webapi\/.+\/dto\/|schemas\.py$|adapter\/in\/web\/dto\/|adapter\/web\/schemas\.py$/],
    [/^Response DTO$/i, /(^|\/)contract\/dto\/|schemas\.py$|adapter\/in\/web\/view\/|adapter\/web\/view_model\.py$/],
    [/^Read model \(CQRS\)$/i, /(^|\/)application\/query\/(InvoiceView|.*(invoice_view|read_model)\.)/i],
    [/^Mapper web$/i, /webapi\/.+\/mapper\/|infrastructure\/web\/mapper\/|(^|\/)web\/mapper\.py$|adapter\/in\/web\/mapper\/|adapter\/web\/mapper\.py$/],
    [/^Mapper persistence$/i, /persistence\/(.+\/)?mapper(\/|\.py$)/],
    [/^Mapper inbound \(consumer\)$/i, /inbound\/messaging\/mapper\/|adapter\/in\/messaging\/mapper\/|(adapter|messaging)\/mapper\.py$/],
    [/^Mapper ACL của client ra ngoài$/i, /adapter\/out\/payment\/mapper\//],
    [/^Entity JPA$/i, /(^|\/)persistence\/((write\/)?entity\/|(write\/)?models\.py$)/],
    [/^Adapter persistence$/i, /persistence\/((.+\/)?adapter\/|(.+\/)?(adapter|gateway)\.py$)/],
    [/^Client ra ngoài$/i, /(^|\/)infrastructure\/(.+\/)?payment\/|adapter\/out\/payment\//],
    [/^Inbound consumer \(messaging\)$/i, /(^|\/)(infrastructure\/)?(inbound\/messaging|adapter\/messaging)\//],
    [/^Inbound scheduler$/i, /(^|\/)(infrastructure\/)?(inbound\/scheduler|adapter\/scheduler)\//],
    [/^Outbound messaging \/ outbox$/i, /(^|\/)out(bound)?\/messaging\/|adapter\/(out\/messaging|publisher)\//],
    [/^Migration$/i, /db\/migration\/|^migrations\/|^alembic\.ini$/],
    [/^Event contract$/i, /docs\/contracts\/topics\.md$|^billing-event-contract\//],
    [/^Policy$/i, /(^|\/)application\/policy\/|usecase\/policy\//],
    [/^Page$/i, /Page(\.java)?$|(^|\/)ports?\/(outbound|gateway|invoice_repository)\.py$|invoice_repository\.py$/],
    [/^Lớp .*Properties$/i, /(^|\/)config\/|(^|\/)(settings|payment_settings)\.py$/],
    [/^Lớp cấu hình bean$/i, /(^|\/)config\/|bootstrap\/container\.py$|framework\/app\.py$/],
    [/^Bundle message$/i, /(^|\/)i18n\//],
    [/^Util dùng chung$/i, /^shared\//],
  ];
  const rowMatcher = (label) => (ROW_MATCHERS.find(([re]) => re.test(label.trim())) ?? [])[1] ?? null;
  const cellPairMismatches = (cells, nodes, file) => cells
    .filter(({ p }) => !nodes.some((n) => pathSegEqual(p, n)))
    .map(({ row, p }) => `${file}: ô "${row}" nêu \`${p}\` không có trong cây`);
  const reverseDashMismatches = (rows, nodes, file, col) => {
    const out = [];
    for (const r of rows) {
      if (r[col + 1] !== '—') continue;
      const re = rowMatcher(r[0]);
      if (!re) continue;
      const hit = nodes.find((n) => re.test(n));
      if (hit) out.push(`${file}: ô "${r[0]}" là — nhưng cây có \`${hit}\` khớp mẫu hàng`);
    }
    return out;
  };
  const placementPairs = (rows, trees) => {
    const out = [];
    for (const t of trees) {
      const cells = rows
        .filter((r) => r.length === 9 && r[t.col + 1] !== '—')
        .flatMap((r) => [...r[t.col + 1].matchAll(/`([^`]+)`/g)].map((m) => ({ row: r[0], p: m[1] })));
      out.push(...cellPairMismatches(cells, t.nodes, t.file));
      out.push(...reverseDashMismatches(rows, t.nodes, t.file, t.col));
    }
    return out;
  };

  const mappingPath = [...CC, 'mapping.md'];
  ok(exists(...mappingPath), 'AC1.1: cross-cutting/mapping.md tồn tại');
  if (exists(...mappingPath)) {
    const mapping = read(...mappingPath);
    const ids = [...mapping.matchAll(/<!-- block:([A-Z0-9-]+) -->/g)].map((m) => m[1]);
    ok(ids.join(',') === 'J1,J2,P1', `AC1.1: mapping.md có đúng ba khối J1,J2,P1 (đếm được ${ids.join(',')})`);
    for (const id of ['J1', 'J2', 'P1']) {
      const n = codeLines(block(mapping, id));
      ok(n > 0 && n <= 30, `AC1.1: khối ${id} có 1–30 dòng không rỗng (đếm được ${n})`);
    }
    const j1 = block(mapping, 'J1');
    ok(j1.includes('componentModel = "spring"') && j1.includes('unmappedTargetPolicy'), 'AC1.1: J1 khai componentModel = "spring" và unmappedTargetPolicy');
    const j2 = block(mapping, 'J2');
    ok(j2 !== '' && !/org\.springframework|org\.mapstruct/.test(j2), 'AC1.1: J2 không import org.springframework/org.mapstruct');
    ok((mapping.match(/^Dùng khi:/gm) || []).length === 3, 'AC1.1: mỗi khuôn có một dòng "Dùng khi:"');
    ok(mapping.trimEnd().split('\n').length <= 150, 'AC1.1: mapping.md không quá 150 dòng');
  }

  const lombokPath = [...CC, 'lombok.md'];
  ok(exists(...lombokPath), 'AC3.1: cross-cutting/lombok.md tồn tại');
  if (exists(...lombokPath)) {
    const lombok = read(...lombokPath);
    const table = block(lombok, 'LOMBOK-TABLE');
    for (const layer of ['domain', 'application', 'webapi', 'infrastructure', 'bootstrap', 'api-contract']) {
      ok(table.includes(`| \`${layer}\` |`), `AC3.1: bảng annotation có tầng ${layer}`);
    }
    const rowOf = (layer) => table.split('\n').find((l) => l.startsWith(`| \`${layer}\` |`)) ?? '';
    const forbidden = (layer) => rowOf(layer).split('|')[3] ?? '';
    ok(['@Data', '@Setter'].every((a) => forbidden('domain').includes(a)), 'AC3.1: ô Cấm của domain nêu @Data và @Setter');
    ok(['@Data', '@EqualsAndHashCode'].every((a) => forbidden('infrastructure').includes(a)), 'AC3.1: ô Cấm của infrastructure nêu @Data và @EqualsAndHashCode');
    const cfg = block(lombok, 'LOMBOK-CONFIG');
    ok(cfg.includes('lombok.addLombokGeneratedAnnotation = true'), 'AC3.1: khối LOMBOK-CONFIG có addLombokGeneratedAnnotation');
    const pom = block(lombok, 'LOMBOK-POM');
    ok(pom.includes('<scope>provided</scope>'), 'AC3.1: đoạn pom đặt lombok scope provided');
    const pathsAt = pom.indexOf('annotationProcessorPaths');
    const order = ['<artifactId>lombok</artifactId>', 'lombok-mapstruct-binding', 'mapstruct-processor'].map((s) => pom.indexOf(s, pathsAt));
    ok(pathsAt >= 0 && order.every((i) => i >= 0) && order[0] < order[1] && order[1] < order[2], 'AC3.1: annotationProcessorPaths theo thứ tự lombok, lombok-mapstruct-binding, mapstruct-processor');
    ok(/Chỉ áp dụng khi[^\n]*Spring Boot/.test(lombok), 'AC3.1: nêu chỉ áp dụng khi dùng Spring Boot');
    ok(lombok.trimEnd().split('\n').length <= 150, 'AC3.1: lombok.md không quá 150 dòng');
  }

  const researchPath = ['docs', 'requests', '2026-12-09-backend-template-standardization', 'research', 'clean-architecture.md'];
  ok(exists(...researchPath), 'AC9.4: research/clean-architecture.md tồn tại');
  if (exists(...researchPath)) {
    const research = read(...researchPath);
    // Chỉ đếm nguồn có trạng thái đã đọc; nguồn ghi [Unverified]/chưa đọc/không đọc được không tính là nguồn đã đối chiếu.
    const statusCell = (l) => (l.split('|').at(-2) ?? '').trim();
    const sourceRows = research.split('\n').filter((l) => /^\| S\d+ \|/.test(l) && /https?:\/\/|sách/.test(l) && /^Đã đọc/i.test(statusCell(l)));
    ok(sourceRows.length >= 3, `AC9.4: research nêu ≥ 3 nguồn có trạng thái đã đọc (đếm được ${sourceRows.length})`);
    ok(research.trimEnd().split('\n').length <= 120, 'AC9.4: research không quá 120 dòng');
  }

  // Trả nội dung mục (H2–H4) có tiêu đề bắt đầu bằng `title`, tới tiêu đề kế tiếp; '' khi thiếu mục.
  const section = (text, title) => {
    const m = text.match(new RegExp(`^#{2,4} ${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^\\n]*\\n`, 'm'));
    if (!m) return '';
    const rest = text.slice(m.index + m[0].length);
    const next = rest.search(/^#{2,4} /m);
    return next < 0 ? rest : rest.slice(0, next);
  };

  const sharedPath = [...CC, 'shared-module.md'];
  ok(exists(...sharedPath), 'AC4.2: cross-cutting/shared-module.md tồn tại');
  if (exists(...sharedPath)) {
    const shared = read(...sharedPath);
    const has = (sec, words) => words.every((w) => sec.includes(w));
    const bulletHas = (sec, words) => words.every((w) => sec.split('\n').some((l) => l.startsWith('- ') && l.toLowerCase().includes(w.toLowerCase())));
    ok(bulletHas(section(shared, 'Được chứa'), ['hằng số', 'util tĩnh', 'KeyedException']), 'AC4.2: mục "Được chứa" nêu hằng số, util tĩnh, KeyedException');
    ok(bulletHas(section(shared, 'Không được chứa'), ['aggregate', 'quy tắc nghiệp vụ', 'Spring']), 'AC4.2: mục "Không được chứa" nêu aggregate, quy tắc nghiệp vụ, Spring');
    ok(has(section(shared, 'Util tĩnh'), ['`final`', 'constructor `private`', 'trạng thái']), 'AC4.2: mục "Util tĩnh" nêu final, constructor private, không trạng thái');
    ok(has(section(shared, 'Lên `common-*`'), ['`ARD.md` mục 6', '`common-*`']), 'AC4.2: mục "Lên common-*" trỏ ARD.md mục 6');
    ok(shared.includes('sharedDocLap') && shared.includes('utilTinhFinalPrivateCtor'), 'AC4.2: nêu hai rule sharedDocLap và utilTinhFinalPrivateCtor');
    ok(/N4/.test(shared), 'AC4.2: ghi shared là module mới thuộc nhãn N4 (backend-init dựng)');
    ok(shared.trimEnd().split('\n').length <= 150, 'AC4.2: shared-module.md không quá 150 dòng');
  }

  const feignPath = [...CC, 'feign-contract.md'];
  ok(exists(...feignPath), 'AC5.2: cross-cutting/feign-contract.md tồn tại');
  if (exists(...feignPath)) {
    const feign = read(...feignPath);
    ok(/Cấu trúc module/.test(feign), 'AC5.2: có mục cấu trúc module');
    const pom = block(feign, 'FEIGN-POM');
    ok(pom.includes('billing-api-contract') && pom.includes('spring-cloud-starter-openfeign'), 'AC5.1: FEIGN-POM khai billing-api-contract và spring-cloud-starter-openfeign');
    ok(!/billing-(domain|application|infrastructure|shared)/.test(pom), 'AC5.1: FEIGN-POM không khai domain, application, infrastructure, shared');
    ok(/`ARD\.md` mục 6\.1/.test(section(feign, 'Toạ độ')) && /semver/.test(section(feign, 'Toạ độ')), 'AC5.2: mục toạ độ + semver trỏ ARD.md mục 6.1');
    ok(/`@EnableFeignClients` chỉ ở consumer/.test(feign), 'AC5.2: @EnableFeignClients chỉ ở consumer');
    ok(/`\*Properties`/.test(feign), 'AC5.2: base-url/timeout đọc từ *Properties');
    const dec = block(feign, 'FEIGN-DECODER');
    ok(dec.includes('implements ErrorDecoder') && dec.includes('RemoteBillingException'), 'AC5.2: FEIGN-DECODER dịch lỗi HTTP thành RemoteBillingException');
    ok(!/KeyedException|\.shared\./.test(dec), 'AC5.1: FEIGN-DECODER không dùng KeyedException hay import shared');
    ok(feign.split('\n').some((l) => l.includes('HttpServiceProxyFactory') && l.includes('@FeignClient')), 'AC5.2: một dòng so sánh HttpServiceProxyFactory với @FeignClient');
    ok(/\[Inference\][^\n]*Feign không đọc `@GetExchange`/.test(feign) && /\[Unverified\][^\n]*HttpServiceProxyFactory/.test(feign),
      'AC5.3: kết luận "Feign không đọc @GetExchange" có nhãn [Inference]; phần chưa thử có nhãn [Unverified]');
    ok(/## Python\n[\s\S]*Không áp dụng/.test(feign), 'AC5.2: phần Python ghi "Không áp dụng"');
    ok(feign.trimEnd().split('\n').length <= 150, 'AC5.2: feign-contract.md không quá 150 dòng');
    for (const id of ['FEIGN-CLIENT', 'FEIGN-DECODER', 'FEIGN-POM']) {
      const n = codeLines(block(feign, id));
      ok(n > 0 && n <= 30, `AC5.2: khối ${id} có 1–30 dòng không rỗng (đếm được ${n})`);
    }
  }

  const configPath = [...CC, 'configuration.md'];
  ok(exists(...configPath), 'AC7.1: cross-cutting/configuration.md tồn tại');
  if (exists(...configPath)) {
    const cfg = read(...configPath);
    for (const id of ['PROPS', 'PLACE', 'YML', 'ENV', 'PY-SETTINGS']) {
      const n = codeLines(block(cfg, id));
      ok(n > 0 && n <= 30, `AC7.1: khối ${id} có 1–30 dòng không rỗng (đếm được ${n})`);
    }
    const props = block(cfg, 'PROPS');
    ok(props.includes('@Validated') && /\brecord\b/.test(props) && /@ConfigurationProperties\("app\.[a-z0-9-]+(\.[a-z0-9-]+)*"\)/.test(props),
      'AC7.1: PROPS là record @Validated @ConfigurationProperties với prefix app.<nhóm>');
    ok(cfg.includes('app.<nhóm>.<khoá>') && cfg.includes('backend-migrate-vault-consul'), 'AC7.1: nêu tiền tố app.<nhóm>.<khoá> khớp backend-migrate-vault-consul');
    ok(/Lõi[^\n]*không đọc cấu hình/.test(cfg), 'AC7.1: nêu lõi không đọc cấu hình');
    const place = block(cfg, 'PLACE');
    ok(['onion-ddd', 'hexagonal-ddd', 'hexagonal-cqrs', 'clean'].every((a) => place.split('\n').some((l) => l.startsWith(`| \`${a}\` |`) && l.includes('config'))),
      'AC7.1: bảng chỗ đặt có đủ bốn kiến trúc, mỗi hàng nêu gói config');
    const yml = block(cfg, 'YML');
    ok(/^app:/m.test(yml) && /\$\{[A-Z][A-Z0-9_]*:[^}]*\}/.test(yml), 'AC7.1: application.yml mẫu dưới app: dùng ${ENV_NAME:giá-trị-mặc-định}');
    const env = block(cfg, 'ENV').split('\n').filter((l) => l.trim() !== '' && !l.startsWith('```') && !l.startsWith('#'));
    ok(env.length > 0 && env.every((l) => /^[A-Z][A-Z0-9_]*=/.test(l)), 'AC7.1: .env.example chỉ gồm dòng TÊN_BIẾN=giá-trị');
    ok(cfg.includes('.env.example') && /`\.env` thật nằm trong `\.gitignore`/.test(cfg), 'AC7.1: .env.example được commit, .env nằm trong .gitignore');
    const py = block(cfg, 'PY-SETTINGS');
    ok(py.includes('BaseSettings') && py.includes('pydantic_settings') && py.includes('env_prefix'), 'AC7.1: PY-SETTINGS dùng BaseSettings từ pydantic_settings với env_prefix');
    ok(['valueChiTrongGoiConfig', 'environmentChiTrongGoiConfig', 'getenvChiTrongGoiConfig'].every((r) => cfg.includes(r)), 'AC7.2: nêu ba rule config của ArchUnit');
    ok(/`@Value` trên tham số constructor hay method cũng bị bắt/.test(cfg), 'AC7.2: @Value trên tham số constructor và method bị rule bắt');
    ok(cfg.includes('grep -rnE "os\\.(environ|getenv)" src --include=*.py --exclude-dir=config') && /import-linter[\s\S]{0,300}không bắt/.test(cfg), 'AC7.3: nêu lệnh grep os.environ và import-linter không bắt được');
    ok(/forbidden_modules =\n\s+pydantic_settings\n\s+dotenv/.test(cfg) && /ignore_imports =\n\s+\S+ -> pydantic_settings\n\s+\S+ -> dotenv/.test(cfg),
      'AC7.3: contract import-linter cấm pydantic_settings và dotenv, ngoại lệ cho cả hai ở gói config');
    ok(/## Python\n[\s\S]*\[(Unverified|Inference)\]/.test(cfg), 'AC7.1: phần Python có nhãn [Unverified]/[Inference]');
    ok(/^### Biến thể nhiều deployable$/m.test(cfg) && /[Mm]ỗi app có `application\.yml` riêng/.test(cfg) && /billing-wiring\.yml[^\n]*\[Unverified/.test(cfg),
      'AC1.3: configuration.md có mục nhiều deployable: mỗi app một application.yml, billing-wiring.yml gắn [Unverified]');
    ok(/Policy record \(`application\/policy\/`[^\n]*`BeanConfig`[^\n]*đọc `\*Properties` rồi dựng policy/.test(cfg), 'AC1.3: configuration.md nêu BeanConfig đọc *Properties rồi dựng policy record ở application/policy');
    ok(cfg.trimEnd().split('\n').length <= 150, 'AC7.1: configuration.md không quá 150 dòng');
  }

  const excPath = [...CC, 'exceptions-i18n.md'];
  ok(exists(...excPath), 'AC8.1: cross-cutting/exceptions-i18n.md tồn tại');
  if (exists(...excPath)) {
    const exc = read(...excPath);
    for (const id of ['KEYED', 'HANDLER', 'LOCALE', 'BUNDLE', 'KEYS-TEST', 'PY-ERROR']) {
      const n = codeLines(block(exc, id));
      ok(n > 0 && n <= 30, `AC8.1: khối ${id} có 1–30 dòng không rỗng (đếm được ${n})`);
    }
    const keyed = block(exc, 'KEYED');
    ok(/abstract class KeyedException extends RuntimeException/.test(keyed) && keyed.includes('ErrorKey') && keyed.includes('Object... args') && !/KeyedException\(\s*String/.test(keyed),
      'AC8.1: KEYED nhận ErrorKey và Object... args, không có constructor nhận String');
    ok(/enum \w+ implements ErrorKey/.test(keyed), 'AC8.1: KEYED có enum key hiện thực ErrorKey');
    const lits = [...keyed.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    ok(lits.length >= 2 && lits.every((s) => /^[a-z0-9]+\.[a-z0-9]+\.[a-z0-9]+(-[a-z0-9]+)*$/.test(s)), `AC8.1: mọi key của enum dạng <bc>.<aggregate>.<lý-do> kebab (đếm được ${lits.length})`);
    const handler = block(exc, 'HANDLER');
    ok(['@RestControllerAdvice', 'MessageSource', 'LocaleContextHolder', '"code"', '"message"', '"traceId"', 'MDC'].every((s) => handler.includes(s)), 'AC8.1: HANDLER dịch key bằng MessageSource và trả code/message/traceId');
    ok(exc.includes('{code, message, traceId}') && /nơi duy nhất[^\n]*MessageSource|MessageSource[^\n]*nơi duy nhất/.test(exc), 'AC8.1: nêu body {code, message, traceId} và handler là nơi duy nhất gọi MessageSource');
    const loc = block(exc, 'LOCALE');
    ok(loc.includes('AcceptHeaderLocaleResolver') && /setDefaultLocale\([^)]*"vi"/.test(loc) && loc.includes('setSupportedLocales'), 'AC8.1: LOCALE đặt AcceptHeaderLocaleResolver mặc định vi');
    ok(/spring\.messages\.basename: i18n\/messages/.test(exc) && /spring\.messages\.fallback-to-system-locale: false/.test(exc), 'AC8.1: đặt spring.messages.basename i18n/messages và fallback-to-system-locale: false');
    const bundle = block(exc, 'BUNDLE');
    ok(bundle.includes('messages_vi.properties') && bundle.includes('messages_en.properties') && (bundle.match(/^billing\.invoice\.not-draft=/gm) || []).length === 2, 'AC8.1: BUNDLE có messages_vi và messages_en, mỗi bundle một dòng billing.invoice.not-draft');
    ok(/\[Inference\][^\n]*`i18n\/messages\.properties`/.test(exc), 'AC8.1: bundle gốc messages.properties có nhãn [Inference]');
    ok(/Key thiếu ở bundle `en` không rơi về `vi`/.test(exc) && /`traceId` chỉ có khi MDC có giá trị/.test(exc), 'AC8.1: key thiếu ở en không rơi về vi; traceId chỉ có khi MDC có giá trị');
    ok(/Trạng thái HTTP theo loại exception[^\n]*409[^\n]*mặc định của spike[^\n]*404 chỉ cho `InvoiceNotFoundException`/.test(exc) && /Spike trả 502/.test(exc) && exc.includes('RemoteBillingException'), 'AC8.1: status 409 là mặc định của spike, 404 theo loại exception, lỗi feign-client trả 502');
    const kt = block(exc, 'KEYS-TEST');
    ok(kt.includes('BillingErrorKey.values()') && /"vi",\s*"en"/.test(kt) && kt.includes('thiếu key'), 'AC8.3: KEYS-TEST kiểm mọi giá trị enum ở cả hai bundle và nêu key thiếu');
    ok(/exceptionPhaiCoKey[\s\S]{0,500}không bắt/.test(exc), 'AC8.4: nêu rule exceptionPhaiCoKey kèm giới hạn "không bắt"');
    ok(/\[Unverified\][^\n]*platform-exception/.test(exc), 'AC8.1: overlay eGov dùng platform-exception là [Unverified]');
    const pyExc = block(exc, 'PY-ERROR');
    ok(/class DomainError/.test(pyExc) && pyExc.includes('Accept-Language') && /"vi"/.test(pyExc) && pyExc.includes('exception_handler'), 'AC8.1: PY-ERROR có DomainError, handler đọc Accept-Language, mặc định vi');
    ok(/## Python\n[\s\S]*vi\.json[\s\S]*en\.json/.test(exc) && /## Python\n[\s\S]*\[Unverified\]/.test(exc), 'AC8.1: phần Python nêu vi.json, en.json và nhãn [Unverified]');
    ok(exc.trimEnd().split('\n').length <= 150, 'AC8.1: exceptions-i18n.md không quá 150 dòng');
  }

  const layoutPath = [...CC, 'test-layout.md'];
  ok(exists(...layoutPath), 'AC6.1: cross-cutting/test-layout.md tồn tại');
  if (exists(...layoutPath)) {
    const tl = read(...layoutPath);
    const HEAD = '| Loại test | Module / thư mục | Hậu tố | Lệnh chạy |';
    const LOAI = ['Unit lõi', 'Use case mock port', 'Adapter persistence', 'Adapter client ra', 'Web slice', 'Kiến trúc', 'Context toàn app'];
    const ARCHS = [['ONION', 'onion-ddd'], ['HEXAGONAL', 'hexagonal-ddd'], ['CQRS', 'hexagonal-cqrs'], ['CLEAN', 'clean']];
    const cells = (l) => l.split('|').slice(1, -1).map((c) => c.trim());
    // Mỗi bảng: tiêu đề đúng chữ, dòng phân cách, đúng 7 hàng theo thứ tự LOAI, mỗi hàng đủ 4 ô không rỗng.
    const body = (b, label) => {
      const lines = b.split('\n').filter((l) => l.startsWith('|'));
      const rows = lines.slice(2).map(cells);
      const shape = lines[0]?.trim() === HEAD && /^\|[-| ]+\|$/.test(lines[1] ?? '') && rows.length === 7
        && rows.every((r, i) => r.length === 4 && r.every((c) => c !== '') && r[0] === LOAI[i]);
      ok(shape, `AC6.1: ${label} có tiêu đề "| Loại test |", 7 hàng đúng thứ tự, mỗi hàng đủ 4 ô`);
      return shape ? rows : null;
    };
    const [javaPart = '', pyPart = ''] = tl.split(/^## Python$/m);

    const JAVA_MOD = {
      ONION: ['domain', 'application', 'infrastructure', 'infrastructure', 'infrastructure', 'bootstrap', 'bootstrap'],
      HEXAGONAL: ['domain', 'application', 'infrastructure', 'infrastructure', 'web-api', 'bootstrap', 'bootstrap'],
      CQRS: ['domain', 'application', 'infrastructure', 'infrastructure', 'web-api', 'bootstrap', 'bootstrap'],
      CLEAN: ['entity', 'usecase', 'adapter', 'adapter', 'adapter', 'bootstrap', 'bootstrap'],
    };
    const JAVA_SUFFIX = ['*Test', '*Test', '*IT', '*Test', '*Test', '*Test', '*IT'];
    const STD = ['unit/billing/domain', 'unit/billing/application', 'integration/billing/infrastructure/outbound/persistence',
      'unit/billing/infrastructure/outbound/payment', 'unit/billing/infrastructure/inbound/web', null, 'integration/billing/bootstrap'];
    const PY_PATH = { ONION: STD, HEXAGONAL: STD, CQRS: STD,
      CLEAN: ['unit/billing/entity', 'unit/billing/usecase', 'integration/billing/adapter', 'unit/billing/adapter', 'unit/billing/adapter', null, 'integration/billing/framework'] };

    for (const [id, arch] of ARCHS) {
      ok(javaPart.includes(`### \`${arch}\``) && pyPart.includes(`### \`${arch}\``), `AC6.1: cả Java và Python có mục "### ${arch}"`);

      const j = body(block(javaPart, `J-${id}`), `bảng Java ${arch}`);
      if (j) {
        const bad = j.flatMap((r, i) => {
          const mod = r[1].match(/^`(billing-[a-z-]+)\/src\/test\/java\/com\/acme\/billing\//)?.[1];
          const suffix = r[2].match(/^`(\*(?:Test|IT))`/)?.[1];
          const cmd = i === 5 ? /-Dtest='\*ArchitectureTest'/.test(r[3])
            : new RegExp(`^\`mvn ${suffix === '*IT' ? 'verify' : 'test'} -pl ${mod}${i === 0 ? ' -am' : '( -am)?'}\``).test(r[3]);
          return mod === `billing-${JAVA_MOD[id][i]}` && suffix === JAVA_SUFFIX[i] && cmd ? [] : [r[0]];
        });
        ok(bad.length === 0, `AC6.1: Java ${arch}: module, hậu tố (*IT cho persistence và context; *Test cho còn lại) và lệnh (verify cho *IT) khớp từng hàng (lệch: ${bad.join(', ') || 'không'})`);
      }

      const p = body(block(pyPart, `P-${id}`), `bảng Python ${arch}`);
      if (p) {
        const bad = p.flatMap((r, i) => {
          const dir = PY_PATH[id][i];
          if (dir === null) return /importlinter/.test(r[1]) && /không áp dụng/.test(r[2]) && /^`lint-imports`/.test(r[3]) ? [] : [r[0]];
          const marker = dir.startsWith('unit/') ? 'unit' : 'integration';
          return r[1].startsWith(`\`tests/${dir}/\``) && r[2].includes('`test_*.py`') && r[2].includes(`marker \`${marker}\``)
            && r[3] === `\`pytest -m ${marker} tests/${dir}\`` ? [] : [r[0]];
        });
        ok(bad.length === 0, `AC6.1: Python ${arch}: thư mục tests/, marker unit|integration và lệnh pytest khớp từng hàng (lệch: ${bad.join(', ') || 'không'})`);
      }
    }

    const pom = block(javaPart, 'J-POM');
    const [sure = '', fail = ''] = pom.split('maven-failsafe-plugin');
    ok(/surefire[\s\S]*\*\*\/\*Test\.java/.test(sure) && !sure.includes('IT.java'), 'AC6.2: pom đặt surefire chạy *Test và không chạy *IT');
    ok(fail.includes('**/*IT.java') && fail.includes('<goal>integration-test</goal>') && fail.includes('<goal>verify</goal>'), 'AC6.2: pom đặt failsafe chạy *IT với goal integration-test và verify');
    const pyCfg = block(pyPart, 'P-PYTEST');
    ok(/addopts = "[^"]*--strict-markers/.test(pyCfg) && /"unit:/.test(pyCfg) && /"integration:/.test(pyCfg), 'AC6.2: cấu hình pytest khai marker unit, integration và --strict-markers');
    for (const [id, text] of [['J-POM', pom], ['P-PYTEST', pyCfg]]) {
      const n = codeLines(text);
      ok(n > 0 && n <= 30, `AC6.1: khối ${id} có 1–30 dòng không rỗng (đếm được ${n})`);
    }

    // Hai file đã có: tài liệu không được nói "chưa có file" về chúng nữa.
    const stale = tl.split('\n').filter((l) => /CleanArchitectureTest|clean\.importlinter/.test(l) && /chưa có file/.test(l));
    ok(stale.length === 0 && exists('plugins/backend/templates/structure/rules/java-spring/CleanArchitectureTest.java') && exists('plugins/backend/templates/structure/rules/python/clean.importlinter'),
      `AC6.1: test-layout không còn nói CleanArchitectureTest/clean.importlinter chưa có file (còn ${stale.length} dòng)`);
    ok(/\[Unverified\][^\n]*failsafe/.test(javaPart) && /\[Unverified\]/.test(pyPart), 'AC6.1: failsafe (Java) và toàn phần Python có nhãn [Unverified]');
    ok(/`backend-testing`/.test(tl) && !/docs\/requests|Task \d|chuẩn hoá template/.test(tl), 'AC6.3: trỏ skill backend-testing, không nêu request hay số task');
    ok(/^- Biến thể nhiều deployable:[^\n]*test kiến trúc[^\n]*`\*IT`[^\n]*persistence[^\n]*\[Unverified/m.test(tl),
      'AC1.3: test-layout.md có một gạch đầu dòng nhiều deployable (test kiến trúc và *IT ở từng app) và adapter theo công nghệ (*IT persistence)');
    ok(tl.trimEnd().split('\n').length <= 150, 'AC6.1: test-layout.md không quá 150 dòng');
  }

  const ARCH = ['plugins', 'backend', 'templates', 'architecture'];
  for (const stack of ['java', 'python']) {
    ok(exists(...ARCH, `${stack}-hexagonal-cqrs.template.md`), `AC10.1: ${stack}-hexagonal-cqrs.template.md tồn tại`);
    ok(!exists(...ARCH, `${stack}-${OLD_ID}.template.md`), `AC10.1: ${stack}-${OLD_ID}.template.md không còn`);
  }
  const stale = fs.readdirSync(path.join(REPO_ROOT, ...ARCH)).filter((f) => f.endsWith('.template.md') && read(...ARCH, f).includes(OLD_TPL));
  ok(stale.length === 0, `AC10.1: không template nào còn link ${OLD_TPL} (còn: ${stale.join(', ') || 'không'})`);
  for (const stack of ['java', 'python']) {
    const f = [...ARCH, `${stack}-hexagonal-cqrs.template.md`];
    if (!exists(...f)) continue;
    const t = read(...f);
    const head = [t.split('\n')[0], ...['Summary', 'Context', 'References'].map((s) => section(t, s))].join('\n');
    ok(t.startsWith('# Template: ') && t.split('\n')[0].endsWith('Hexagonal + CQRS'), `AC10.1: ${stack}-hexagonal-cqrs có tiêu đề "Hexagonal + CQRS"`);
    ok(!/clean/i.test(head), `AC10.1: ${stack}-hexagonal-cqrs không còn chữ Clean ở tiêu đề, Summary, Context, References`);
    ok(!/Hexagonal\/Clean|Hexagonal ?\+ ?Clean|Clean ?\+ ?CQRS|clean-cqrs/i.test(section(t, 'Related')), `AC10.1: ${stack}-hexagonal-cqrs không còn tên cũ Hexagonal/Clean hay Clean + CQRS ở Related (Related được trỏ python-clean/java-clean)`);
  }

  // ARD và guide HTML: không còn tên cũ; CQRS gọi là "Hexagonal + CQRS" (hàng Clean của ARD kiểm ở khối ARD mục 4–10 cuối hàm).
  for (const f of ['ARD.md', 'architecture-guide.html']) {
    const t = read(...ARCH, f);
    ok(!/clean-cqrs|Hexagonal\/Clean/.test(t), `AC10.3: ${f} không còn clean-cqrs hay "Hexagonal/Clean"`);
    ok(!/Clean \+ CQRS/i.test(t),`AC10.3: ${f} không còn "Clean + CQRS"`);
  }
  const ard12 = read(...ARCH, 'ARD.md');
  ok(ard12.includes('java-hexagonal-cqrs.template.md') && ard12.includes('python-hexagonal-cqrs.template.md') && ard12.includes('`<stack>-hexagonal-cqrs`'), 'AC10.3: ARD.md trỏ hai template hexagonal-cqrs và nêu `<stack>-hexagonal-cqrs`');
  ok((read(...ARCH, 'architecture-guide.html').match(/Hexagonal \+ CQRS/g) || []).length >= 4, 'AC10.3: architecture-guide.html có "Hexagonal + CQRS" ở mục lục, tab, bảng chọn và tiêu đề template');

  // Contract import-linter (Python). Đã chạy thật bằng lint-imports 2.13 (research/spike-python/run.md); pin khoá tên, nguồn, đích, thứ tự tầng và nhãn đã chạy.
  const PYR = ['plugins', 'backend', 'templates', 'structure', 'rules', 'python'];
  const contract = (text, name) => text.split(/^(?=\[)/m).find((p) => p.startsWith(`[importlinter:contract:${name}]`)) || '';
  const list = (body, key) => {
    const ls = body.split('\n');
    const i = ls.findIndex((l) => l.startsWith(`${key} =`));
    const out = [];
    if (i >= 0) for (let j = i + 1; j < ls.length && /^\s+\S/.test(ls[j]); j++) out.push(ls[j].trim());
    return out;
  };
  const CFG_PKGS = { onion: ['infrastructure'], hexagonal: ['infrastructure'], cqrs: ['infrastructure'], clean: ['adapter', 'framework'] };
  const LAYER_CONTRACT = { onion: 'onion-layers', hexagonal: 'hexagonal-layers', cqrs: 'cqrs-layers', clean: 'clean-layers' };
  for (const kind of ['onion', 'hexagonal', 'cqrs', 'clean']) {
    const present = exists(...PYR, `${kind}.importlinter`);
    ok(present, `AC9.2: ${kind}.importlinter tồn tại`);
    if (!present) continue;
    const il = read(...PYR, `${kind}.importlinter`);
    const cfgC = contract(il, 'config-chi-o-config');
    ok(/^type = forbidden$/m.test(cfgC) && list(cfgC, 'forbidden_modules').join() === 'pydantic_settings,dotenv', `AC7.3: ${kind} có contract forbidden config-chi-o-config cấm pydantic_settings và dotenv`);
    const want = CFG_PKGS[kind].flatMap((l) => ['pydantic_settings', 'dotenv'].map((lib) => `myapp.${l}.config.** -> ${lib}`));
    const got = list(cfgC, 'ignore_imports');
    ok(got.length === want.length && want.every((w) => got.includes(w)), `AC7.3: ${kind} chỉ miễn hai thư viện cho gói config (cần: ${want.join('; ')})`);
    const sh = contract(il, 'shared-doc-lap');
    const shNeed = kind === 'clean' ? ['myapp.entity', 'myapp.usecase', 'myapp.adapter', 'myapp.framework'] : ['myapp.domain', 'myapp.application', 'myapp.infrastructure'];
    ok(/^type = forbidden$/m.test(sh) && list(sh, 'source_modules').join() === 'myapp.shared' && [...shNeed, 'sqlalchemy', 'fastapi'].every((m) => list(sh, 'forbidden_modules').includes(m)),
      `AC4.3: ${kind} có contract forbidden shared-doc-lap: myapp.shared không import tầng nghiệp vụ, sqlalchemy, fastapi`);
    const layers = list(contract(il, LAYER_CONTRACT[kind]), 'layers');
    const wantLayers = kind === 'clean' ? ['myapp.framework', 'myapp.adapter', 'myapp.usecase', 'myapp.entity', '(myapp.shared)'] : ['myapp.infrastructure', 'myapp.application', 'myapp.domain', '(myapp.shared)'];
    ok(layers.join() === wantLayers.join(), `AC9.2: ${kind} contract layers theo thứ tự ngoài vào trong, shared ở đáy (đang có: ${layers.join(' > ') || 'không'})`);
    ok(list(cfgC, 'source_modules').join() === 'myapp' && /^unmatched_ignore_imports_alerting = none$/m.test(cfgC), `AC7.3: ${kind} config-chi-o-config xét cả gói myapp và tắt báo ignore không khớp`);
    // Nhãn nằm ở comment ngay trước từng contract mới, không chỉ ở một chỗ trong file.
    const before = (name) => il.slice(0, il.indexOf(`[importlinter:contract:${name}]`)).split('\n').slice(-6).join('\n');
    const labelled = ['config-chi-o-config', 'shared-doc-lap', ...(kind === 'clean' ? ['clean-layers', 'domain-independent', 'loi-khong-biet-kieu-bien', 'web-khong-goi-persistence'] : [])];
    const noLabel = labelled.filter((n) => !/đã chạy/i.test(before(n)));
    ok(noLabel.length === 0, `AC7.3: ${kind}.importlinter: mỗi contract mới có nhãn "đã chạy" ở comment liền trước (thiếu: ${noLabel.join(', ') || 'không'})`);
  }
  const cl = exists(...PYR, 'clean.importlinter') ? read(...PYR, 'clean.importlinter') : '';
  const clDom = contract(cl, 'domain-independent');
  ok(list(clDom, 'source_modules').join() === 'myapp.entity,myapp.usecase' && ['sqlalchemy', 'fastapi', 'myapp.adapter', 'myapp.framework'].every((m) => list(clDom, 'forbidden_modules').includes(m)),
    'AC9.2: clean.importlinter cấm entity và usecase import sqlalchemy, fastapi, adapter, framework');
  ok(list(contract(cl, 'loi-khong-biet-kieu-bien'), 'source_modules').join() === 'myapp.entity,myapp.usecase' && /^type = independence$/m.test(contract(cl, 'web-khong-goi-persistence')),
    'AC9.2: clean.importlinter giữ hai contract P-M1 và M2 viết theo tên gói Clean');
  const pyReadme = read(...PYR, 'README.md');
  ok(pyReadme.includes('`os.environ`') && pyReadme.includes('grep -rnE "os\\.(environ|getenv)" src --include=*.py --exclude-dir=config') && /import-linter[^\n]*không bắt/.test(pyReadme),
    'AC7.3: README Python nêu os.environ không bắt được, lệnh grep và giới hạn');
  const ran = pyReadme.slice(pyReadme.lastIndexOf('**Đã chạy thật'));
  ok(pyReadme.includes('**Đã chạy thật') && ['lint-imports', 'PYTHONUTF8=1', 'unmatched_ignore_imports_alerting', '`entity`', 'Chưa chạy trên project thật'].every((s) => ran.includes(s)),
    'AC9.2: đoạn "Đã chạy thật" cuối README nêu phiên bản đã chạy, PYTHONUTF8=1, unmatched_ignore_imports_alerting và phạm vi chưa chạy');
  ok(!/không có Python/.test(pyReadme) && !/Chưa chạy thật/.test(pyReadme), 'AC9.2: README Python không còn nói chưa chạy thật hay không có Python');
  ok(/\[Inference\][^\n]*vì nó dựng đồ thị từ câu lệnh import/.test(pyReadme), 'AC7.3: README gắn [Inference] cho lý do import-linter không bắt os.environ');
  ok(!/Hexagonal\/Clean/.test(pyReadme), 'AC10.3: README Python không còn Hexagonal/Clean');

  // P5 (P3a): contract inbound-khong-goi-outbound cho cả bốn kiểu; nguồn/đích theo gói từng kiểu.
  const INBOUND = {
    onion: { src: ['myapp.infrastructure.inbound.messaging', 'myapp.infrastructure.inbound.scheduler'], forbid: ['myapp.infrastructure.outbound.persistence', 'myapp.infrastructure.outbound.messaging', 'myapp.infrastructure.outbound.payment', 'myapp.infrastructure.outbound.event'] },
    hexagonal: { src: ['myapp.infrastructure.inbound.messaging', 'myapp.infrastructure.inbound.scheduler'], forbid: ['myapp.infrastructure.outbound.persistence', 'myapp.infrastructure.outbound.messaging', 'myapp.infrastructure.outbound.payment'] },
    cqrs: { src: ['myapp.infrastructure.inbound.messaging', 'myapp.infrastructure.inbound.scheduler'], forbid: ['myapp.infrastructure.outbound.persistence', 'myapp.infrastructure.outbound.messaging', 'myapp.infrastructure.outbound.payment'] },
    clean: { src: ['myapp.adapter.messaging', 'myapp.adapter.scheduler'], forbid: ['myapp.adapter.persistence', 'myapp.adapter.publisher'] },
  };
  for (const [kind, want] of Object.entries(INBOUND)) {
    const p = exists(...PYR, `${kind}.importlinter`) ? read(...PYR, `${kind}.importlinter`) : '';
    const c = contract(p, 'inbound-khong-goi-outbound');
    ok(/^type = forbidden$/m.test(c) && list(c, 'source_modules').join() === want.src.join() && list(c, 'forbidden_modules').join() === want.forbid.join(),
      `AC1.2: ${kind}.importlinter có contract forbidden inbound-khong-goi-outbound (nguồn: ${want.src.join(', ')}; đích: ${want.forbid.join(', ')})`);
    const all = [...p.matchAll(/^\[importlinter:contract:([\w-]+)\]/gm)].map((m) => m[1]);
    ok(all.length === (kind === 'cqrs' ? 8 : 7), `AC1.2: ${kind}.importlinter có ${kind === 'cqrs' ? 8 : 7} contract (đang có ${all.length})`);
  }
  ok(pyReadme.includes('inbound-khong-goi-outbound') && /`web-khong-goi-persistence`[^\n]*chỉ chặn web ↔ persistence, không phải mọi cặp inbound\/outbound/.test(pyReadme),
    'AC1.2/AC4.4: README Python nêu contract inbound-khong-goi-outbound và nói rõ web-khong-goi-persistence chỉ chặn web ↔ persistence');

  // Template java-clean: H2 như template cùng bộ, thuật ngữ Clean có nhãn, bảng "Chiều phụ thuộc" đọc theo từng hàng module, rule ArchUnit khớp file nguồn.
  const cleanPath = [...ARCH, 'java-clean.template.md'];
  ok(exists(...cleanPath), 'AC9.1: java-clean.template.md tồn tại');
  if (exists(...cleanPath)) {
    const t = read(...cleanPath);
    const prose = t.replace(/^```[\s\S]*?^```/gm, '');
    const lines = t.trimEnd().split('\n').length;
    ok(t.split('\n')[0] === '# Template: Java · Clean Architecture' && lines >= 200 && lines <= 400, `AC9.1: java-clean có tiêu đề "Java · Clean Architecture" và dài 200–400 dòng (đếm được ${lines})`);
    ok(!oldRe('Hexagonal/Clean|Clean ?\\+ ?CQRS', 'i').test(t), 'AC10.3: java-clean không dùng tên cũ Hexagonal/Clean hay Clean + CQRS');
    const H2 = ['Summary', 'Context', 'Problem', 'Solution', 'Architecture', 'Implementation', 'Standards', 'Best Practices', 'Anti-patterns', 'Examples', 'Checklist', 'References', 'Related'];
    const gotH2 = [...prose.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
    ok(gotH2.join('|') === H2.join('|'), `AC9.1: java-clean có đúng 13 H2 theo thứ tự (đang có: ${gotH2.join(', ')})`);

    // Thuật ngữ theo sách của Martin (research/clean-architecture.md, S4) chưa đọc: câu đầu tiên dùng từng thuật ngữ phải mang [Unverified].
    const body = prose.split('\n').slice(1);
    const firstSentence = (term) => {
      const re = new RegExp(`\\b${term}\\b`);
      const line = body.find((l) => re.test(l));
      return line === undefined ? null : line.split(/(?<=[.!?])\s+/).find((s) => re.test(s));
    };
    for (const term of ['Input Boundary', 'Output Boundary', 'Presenter', 'ViewModel', 'Gateway', 'Main', 'Plugin']) {
      const s = firstSentence(term);
      ok(s != null && s.includes('[Unverified]'), `AC9.4: java-clean dùng "${term}" và câu đầu tiên dùng nó mang [Unverified]`);
    }

    const diff = block(t, 'CLEAN-DIFF').split('\n').filter((l) => l.startsWith('|')).length;
    ok(diff >= 5 && diff <= 10, `AC9.1: bảng "Clean khác Hexagonal ở đâu" có 5–10 dòng kể cả tiêu đề (đếm được ${diff})`);

    const tree = block(t, 'CLEAN-TREE');
    const MODS = ['api-contract', 'entity', 'usecase', 'adapter', 'framework', 'bootstrap', 'shared', 'feign-client'];
    const missingMod = MODS.filter((m) => !tree.includes(`billing-${m}/`));
    ok(missingMod.length === 0 && tree.includes('src/main/java/com/acme/billing/'), `AC9.1: cây có đủ tám module billing-<tầng> dưới com/acme/billing (thiếu: ${missingMod.join(', ') || 'không'})`);
    ok(/billing-shared\/[^\n]*tuỳ chọn/.test(tree) && /billing-feign-client\/[^\n]*tuỳ chọn/.test(tree), 'AC4.1: cây gắn nhãn "tuỳ chọn" cho billing-shared và billing-feign-client');
    ok(['in/web/', 'in/presenter/', 'out/persistence/', 'mapper/', 'config/', 'i18n/'].every((d) => tree.includes(d)), 'AC9.1: cây adapter có in/web, in/presenter, out/persistence, mapper, config, i18n');
    ok(!/\w+Port\.java/.test(tree), 'AC9.1: cây dùng tên lớp Gateway, không có lớp kết thúc Port');
    const flow = block(t, 'CLEAN-FLOW');
    const flowN = codeLines(flow);
    ok(flowN > 0 && flowN <= 30 && ['InputBoundary', 'implements PlaceInvoiceOutputBoundary', 'new InvoiceViewModel'].every((s) => flow.includes(s)) && !/GatewayImpl/.test(flow),
      `AC9.1: khối CLEAN-FLOW 1–30 dòng, có Input Boundary, Presenter implement Output Boundary, ViewModel, không gọi Gateway implementation (đếm được ${flowN})`);

    // Bảng "Chiều phụ thuộc": mỗi hàng là một module, ô thứ hai chỉ nêu module phụ thuộc; lời phủ định để ngoài bảng.
    const deps = block(t, 'CLEAN-DEPS');
    const cell = (m) => (deps.split('\n').find((l) => l.startsWith(`| \`billing-${m}\` |`)) ?? '').split('|')[2] ?? '';
    const names = (m) => [...cell(m).matchAll(/billing-[a-z-]+/g)].map((x) => x[0].slice('billing-'.length)).sort().join(',');
    const rowsMissing = MODS.concat('bootstrap').filter((m) => cell(m) === '');
    ok(rowsMissing.length === 0, `AC4.1: bảng Chiều phụ thuộc có hàng cho từng module (thiếu: ${rowsMissing.join(', ') || 'không'})`);
    ok(names('entity') === 'shared', `AC4.1: entity phụ thuộc shared và không module BC nào khác (đang có: ${names('entity')})`);
    ok(names('usecase') === 'entity', `AC4.1: usecase chỉ phụ thuộc entity (đang có: ${names('usecase')})`);
    ok(!/adapter|framework|bootstrap|feign-client|shared/.test(names('adapter')) && names('adapter').includes('usecase'), `AC4.1: adapter phụ thuộc usecase, không framework, bootstrap, shared (đang có: ${names('adapter')})`);
    ok(!/bootstrap/.test(names('framework')) && names('framework').includes('adapter'), `AC4.1: framework phụ thuộc adapter, không bootstrap (đang có: ${names('framework')})`);
    ok(['entity', 'usecase', 'adapter', 'framework'].every((m) => names('bootstrap').includes(m)), `AC4.1: bootstrap lắp ráp đủ bốn vòng (đang có: ${names('bootstrap')})`);
    ok(names('api-contract') === '', `AC4.1: api-contract không phụ thuộc module BC nào, kể cả shared (đang có: ${names('api-contract')})`);
    ok(names('shared') === '' && !/spring-|org\.springframework/.test(cell('shared')) && /không[^|]*Spring/i.test(cell('shared')), 'AC4.1: shared không phụ thuộc module BC nào và không Spring');
    ok(names('feign-client') === 'api-contract' && cell('feign-client').includes('spring-cloud-starter-openfeign'), `AC5.1: feign-client chỉ phụ thuộc api-contract và spring-cloud-starter-openfeign (đang có: ${names('feign-client')})`);

    // Rule ArchUnit: tên trong template phải đúng bộ rule của file nguồn.
    const rules = [...read('plugins', 'backend', 'templates', 'structure', 'rules', 'java-spring', 'CleanArchitectureTest.java').matchAll(/static final ArchRule (\w+)/g)].map((m) => m[1]);
    const arch = section(t, 'Ép ranh giới');
    const noRule = rules.filter((r) => !arch.includes(`\`${r}\``));
    ok(rules.length === 11 && noRule.length === 0, `AC9.2: mục ArchUnit nêu đủ ${rules.length} rule của CleanArchitectureTest (thiếu: ${noRule.join(', ') || 'không'})`);
    ok(['org.springframework', 'jakarta.persistence', 'com.fasterxml.jackson'].every((p) => arch.includes(p)) && /jakarta\.validation[^\n]*(chưa có rule|không có rule)/.test(arch),
      'AC9.2: mục ArchUnit nêu ba gói bị chặn và nói jakarta.validation chỉ là quy ước, chưa có rule');

    // Mục "Quy ước chung": mỗi file cross-cutting một dòng, có link thật và nêu điều áp riêng cho cây Clean.
    const common = section(t, 'Quy ước chung áp vào cây này');
    const CROSS = [['mapping', 'adapter'], ['lombok', 'entity'], ['shared-module', 'entity'], ['feign-contract', 'adapter'], ['configuration', 'framework'], ['exceptions-i18n', 'adapter'], ['test-layout', 'bootstrap']];
    const badCross = CROSS.filter(([f, kw]) => {
      const l = common.split('\n').find((x) => x.includes(`](cross-cutting/${f}.md)`));
      return !(l && exists(...ARCH, 'cross-cutting', `${f}.md`) && l.replace(/\]\([^)]*\)/, '').length > 60 && l.includes(kw));
    });
    ok(badCross.length === 0, `AC9.1: mục "Quy ước chung áp vào cây này" có một dòng cho mỗi file cross-cutting, link tồn tại, nêu điều áp vào Clean (lệch: ${badCross.map((c) => c[0]).join(', ') || 'không'})`);

    // Test context toàn app nằm trong gói bootstrap/ như test-layout.md (hàng "Context toàn app").
    ok(/^\s*└── bootstrap\/BillingApplicationIT\.java\s/m.test(t) && !/^\s*└── BillingApplicationIT\.java/m.test(t), 'AC6.1: java-clean đặt BillingApplicationIT.java dưới bootstrap/, khớp test-layout.md');

    // Ràng buộc của file ship: mọi link tương đối trỏ file có thật, không nhắc request hay template chưa có.
    const dead = [...prose.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)].map((m) => m[1]).filter((l) => !/^https?:/.test(l) && !exists(...ARCH, l));
    ok(dead.length === 0, `AC9.1: java-clean không có link tương đối chết (${dead.join(', ') || 'không'})`);
    ok(!/docs\/requests|\bTask \d|chuẩn hoá template/.test(t), 'AC9.1: java-clean không nêu request hay số task');

    // P3–P8 (Clean): cây, hàng phụ thuộc, hai biến thể; OutboxRelay tách khỏi scheduler inbound; ArchUnit theo từng app; mục ArchUnit đếm 11 rule.
    const cleanGroups = [
      ['AC2.1', 'inbound messaging/scheduler, mapper inbound, OutboxRelay', ['InvoiceRequestConsumer.java', 'mapper/InvoiceRequestMapper.java', 'OverdueInvoiceScheduler.java', 'OutboxRelay.java']],
      ['AC3.1', 'db/migration', ['db/migration/', 'V1__init.sql']],
      ['AC3.2', 'billing-event-contract (schema, docs/topics.md)', ['billing-event-contract/', 'docs/topics.md', 'avro/InvoiceIssued.avsc', 'invoice-issued.schema.json']],
      ['AC4.1', 'exception, policy, kiểu cửa vào command/ và port/in, Page', ['exception/InvoiceIssueRejectedException.java', 'policy/InvoiceIssuePolicy.java', 'command/PlaceInvoiceCommand.java', 'in/PlaceInvoiceInputBoundary.java', 'Page.java']],
    ];
    for (const [ac, what, paths] of cleanGroups) {
      const miss = paths.filter((p) => !tree.includes(p));
      ok(miss.length === 0, `${ac}: java-clean cây có ${what} (thiếu: ${miss.join(', ') || 'không'})`);
    }
    ok(/OutboxRelay\.java[^\n]*KỸ THUẬT[^\n]*không gọi use case/.test(tree) && /OverdueInvoiceScheduler[^\n]*gọi Input Boundary[^\n]*OutboxRelay/.test(tree),
      'AC2.1: java-clean phân biệt OutboxRelay (kỹ thuật, không gọi use case) với OverdueInvoiceScheduler (gọi Input Boundary)');
    ok(cell('event-contract') !== '' && names('event-contract') === '' && ['entity', 'usecase', 'api-contract', 'framework'].every((m) => !cell(m).includes('event-contract')) && cell('adapter').includes('event-contract'),
      'AC3.3: java-clean event-contract có hàng riêng, không khai ở entity, usecase, api-contract, framework; adapter khai nó');
    ok(/chưa tính module của biến thể nhiều deployable và adapter theo công nghệ/.test(t) && /tối đa 9 module/.test(t) && /Mười một rule/.test(t) && !/Chín rule|bảng mười rule/.test(t),
      'java-clean đếm đúng số module (tối đa 9, kèm điều kiện biến thể) và số rule (mười một)');
    const references = section(t, 'References');
    ok(['billing-shared', 'billing-feign-client', 'billing-event-contract'].every((s) => references.includes(s)), 'java-clean References liệt kê đủ ba module tuỳ chọn');
    ok(/`archunit-junit5`[^\n]*ở từng app/.test(deps) && /@AnalyzeClasses\(packages = "com\.example"\)/.test(arch) && /packagesOf = BillingApplication\.class/.test(arch), 'AC1.1: java-clean nêu @AnalyzeClasses của nguồn (packages = "com.example") và packagesOf = BillingApplication.class khi áp, archunit-junit5 khai ở từng app');

    const multi = section(t, 'Biến thể: nhiều deployable chung lõi');
    const adapterO = section(t, 'Biến thể: adapter ra theo công nghệ');
    ok(multi !== '' && ['billing-adapter-web', 'billing-adapter-inbound', 'billing-api-app', 'billing-worker-app', 'ApiApplication', 'WorkerApplication'].every((s) => multi.includes(s)),
      'AC1.1: java-clean biến thể nhiều deployable có tiêu đề, billing-adapter-web, billing-adapter-inbound, hai app và hai main ở package gốc');
    ok(multi.includes('**không** có `main()`') && multi.includes('**không** có `application.yml`') && multi.includes('**không** repackage') && /thư viện wiring/.test(multi),
      'AC1.1: java-clean bootstrap thành thư viện wiring, không main(), không application.yml, không repackage');
    ok(multi.includes('CleanArchitectureTest.java') && multi.includes('CrossCuttingArchitectureTest.java') && multi.includes('*IT') && /packagesOf[^\n]*\[Inference/.test(multi) && /archunit-junit5[^\n]*spring-boot-starter-test/.test(multi),
      'AC1.1: java-clean mỗi app chép đủ hai file rule, có test *IT, packagesOf gắn [Inference], archunit-junit5 và spring-boot-starter-test khai ở app');
    ok(/spring\.flyway\.enabled=false[^\n]*\[Inference/.test(multi), 'AC3.1: java-clean migration chỉ chạy ở một app, gắn [Inference]');
    ok(/billing-wiring\.yml[^\n]*\[Unverified/.test(multi), 'AC1.1: java-clean billing-wiring.yml gắn [Unverified]');
    ok(adapterO !== '' && ['billing-adapter-persistence-jpa', 'billing-adapter-messaging-kafka', 'billing-adapter-payment-http', 'adapterRaKhongGoiLanNhau', 'com.acme.billing.adapter.out.<loại>'].every((s) => adapterO.includes(s)),
      'AC1.2: java-clean biến thể adapter ra có tiêu đề, ba module mẫu, package adapter.out.<loại>, rule adapterRaKhongGoiLanNhau');
    ok(/\[Unverified\][^\n]*Maven chặn/.test(adapterO), 'AC1.2: java-clean câu Maven chặn gắn [Unverified]');
    ok(/Migration Flyway nằm ở module persistence/.test(adapterO), 'AC3.1: java-clean migration nằm ở module persistence');
    ok(/application\.yml[^\n]*biến thể: mỗi app một file/.test(t), 'AC1.1: java-clean ghi application.yml theo từng app ở biến thể');
  }

  // Template python-clean: cùng bộ 13 H2 đã chốt (danh sách cứng) và thuật ngữ như java-clean; tầng, chỗ đặt config, contract và thư mục test đọc từ clean.importlinter và test-layout.md, không hard-code.
  const pyCleanPath = [...ARCH, 'python-clean.template.md'];
  ok(exists(...pyCleanPath), 'AC9.1: python-clean.template.md tồn tại');
  if (exists(...pyCleanPath)) {
    const t = read(...pyCleanPath);
    const prose = t.replace(/^```[\s\S]*?^```/gm, '');
    const lines = t.trimEnd().split('\n').length;
    ok(t.split('\n')[0] === '# Template: Python · Clean Architecture' && lines >= 200 && lines <= 400, `AC9.1: python-clean có tiêu đề "Python · Clean Architecture" và dài 200–400 dòng (đếm được ${lines})`);
    ok(!oldRe('Hexagonal/Clean|Clean ?\\+ ?CQRS', 'i').test(t), 'AC10.3: python-clean không dùng tên cũ Hexagonal/Clean hay Clean + CQRS');
    const H2 = ['Summary', 'Context', 'Problem', 'Solution', 'Architecture', 'Implementation', 'Standards', 'Best Practices', 'Anti-patterns', 'Examples', 'Checklist', 'References', 'Related'];
    const gotH2 = [...prose.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
    ok(gotH2.join('|') === H2.join('|'), `AC9.1: python-clean có đúng 13 H2 theo thứ tự (đang có: ${gotH2.join(', ')})`);

    const body = prose.split('\n').slice(1);
    const firstSentence = (term) => {
      const re = new RegExp(`\\b${term}\\b`);
      const line = body.find((l) => re.test(l));
      return line === undefined ? null : line.split(/(?<=[.!?])\s+/).find((s) => re.test(s));
    };
    for (const term of ['Input Boundary', 'Output Boundary', 'Presenter', 'ViewModel', 'Gateway', 'Main', 'Plugin']) {
      const s = firstSentence(term);
      ok(s != null && s.includes('[Unverified]'), `AC9.4: python-clean dùng "${term}" và câu đầu tiên dùng nó mang [Unverified]`);
    }

    const diff = block(t, 'CLEAN-DIFF').split('\n').filter((l) => l.startsWith('|')).length;
    ok(diff >= 5 && diff <= 10, `AC9.1: bảng "Clean khác Hexagonal ở đâu" có 5–10 dòng kể cả tiêu đề (đếm được ${diff})`);

    // Tầng đọc từ contract layers: ngoài vào trong, `(myapp.shared)` ở đáy.
    const layerNames = list(contract(cl, 'clean-layers'), 'layers').map((l) => l.replace(/^\(?myapp\./, '').replace(/\)$/, ''));
    ok(layerNames.length === 5 && layerNames[4] === 'shared', `AC4.1: contract clean-layers kết thúc bằng shared (đang có: ${layerNames.join(' > ')})`);

    // Cây: mỗi dòng `├──`/`└──` thành một đường dẫn đầy đủ (thư mục có `/` cuối).
    const tree = block(t, 'CLEAN-TREE');
    const nodes = [];
    const stack = [];
    for (const l of tree.split('\n')) {
      const m = l.match(/^((?:│   |    )*)[├└]── (\S+)/);
      if (!m) continue;
      const d = m[1].length / 4;
      stack.length = d;
      stack[d] = m[2];
      nodes.push(stack.join(''));
    }
    const has = (p) => nodes.includes(p);
    const BC = 'src/billing/';
    const missingLayer = layerNames.filter((n) => !has(`${BC}${n}/`));
    ok(missingLayer.length === 0, `AC9.1: cây có đủ tầng ${layerNames.join(', ')} dưới ${BC} (thiếu: ${missingLayer.join(', ') || 'không'})`);
    ok(has('src/main.py') && has('pyproject.toml') && has('.importlinter'), 'AC9.1: cây có src/main.py, pyproject.toml và .importlinter');
    ok(/\bshared\/[^\n]*tuỳ chọn/.test(tree) && /\bshared\/[^\n]*đáy/.test(tree), 'AC4.1: cây gắn nhãn "tuỳ chọn" và "đáy" cho shared');
    const cfgPkgs = [...new Set([...contract(cl, 'config-chi-o-config').matchAll(/myapp\.(\w+)\.config\.\*\*/g)].map((m) => m[1]))];
    const badCfg = cfgPkgs.filter((p) => !nodes.some((n) => n.startsWith(`${BC}${p}/config/`) && n.endsWith('.py')));
    ok(cfgPkgs.length === 2 && badCfg.length === 0, `AC7.3: cây đặt config thành thư mục có file .py ở mọi gói contract cho phép (${cfgPkgs.join(', ')}; thiếu: ${badCfg.join(', ') || 'không'})`);
    const needAdapter = ['web/', 'web/router.py', 'web/presenter.py', 'web/view_model.py', 'web/mapper.py', 'web/i18n/', 'persistence/', 'persistence/mapper.py'];
    const noAdapter = needAdapter.filter((p) => !has(`${BC}adapter/${p}`));
    ok(noAdapter.length === 0, `AC9.1: cây adapter có web (router, presenter, view_model, mapper, i18n) và persistence (mapper) (thiếu: ${noAdapter.join(', ') || 'không'})`);
    ok(['usecase/port/input_boundary.py', 'usecase/port/output_boundary.py', 'usecase/port/gateway.py', 'usecase/interactor/'].every((p) => has(`${BC}${p}`)), 'AC9.1: cây usecase có input_boundary, output_boundary, gateway và interactor');
    ok(!nodes.some((n) => /port\.py$|_port\//.test(n)), 'AC9.1: cây dùng tên Gateway, không có file kết thúc port');
    const testLayout = read(...ARCH, 'cross-cutting', 'test-layout.md');
    const testDirs = block(testLayout, 'P-CLEAN').split('\n').map((l) => (l.split('|')[2] ?? '').match(/^\s*`(tests\/[^`]+)`/)?.[1]).filter(Boolean);
    const noTestDir = testDirs.filter((d) => !has(d.endsWith('/') ? d : `${d}/`));
    ok(testDirs.length >= 5 && noTestDir.length === 0, `AC9.1: cây có đủ thư mục test của khối P-CLEAN (thiếu: ${noTestDir.join(', ') || 'không'})`);

    const flow = block(t, 'CLEAN-FLOW');
    const flowN = codeLines(flow);
    ok(flowN > 0 && flowN <= 30 && ['PlaceInvoiceInputBoundary', '(PlaceInvoiceOutputBoundary)', 'InvoiceViewModel('].every((s) => flow.includes(s)) && !/SqlAlchemy|Gateway\(|GatewayImpl/.test(flow),
      `AC9.1: khối CLEAN-FLOW 1–30 dòng, có Input Boundary, Presenter implement Output Boundary, ViewModel, không gọi Gateway implementation (đếm được ${flowN})`);

    // Bảng "Chiều phụ thuộc": mỗi hàng một tầng; tên tầng trong ô thứ hai chỉ là tầng bên trong nó (kể cả tầng liền kề); lời phủ định để thư viện ngoài.
    const deps = block(t, 'CLEAN-DEPS');
    const cell = (m) => (deps.split('\n').find((l) => l.startsWith(`| \`${m}\` |`)) ?? '').split('|')[2] ?? '';
    const layersIn = (m) => layerNames.filter((n) => cell(m).includes(`\`${n}\``));
    const noRow = layerNames.filter((m) => cell(m) === '');
    ok(noRow.length === 0, `AC4.1: bảng Chiều phụ thuộc có hàng cho từng tầng (thiếu: ${noRow.join(', ') || 'không'})`);
    layerNames.forEach((m, i) => {
      const inner = layerNames.slice(i + 1);
      const got = layersIn(m);
      const right = got.every((g) => inner.includes(g)) && (inner.length === 0 ? got.length === 0 : got.includes(inner[0]));
      ok(cell(m) !== '' && right, `AC4.1: ${m} chỉ phụ thuộc tầng trong nó và gồm tầng liền kề (đang có: ${got.join(',') || 'không'}; cần ⊆ ${inner.join(',') || 'rỗng'})`);
    });
    const banned = (name) => list(contract(cl, name), 'forbidden_modules').filter((m) => !m.startsWith('myapp.'));
    for (const [layer, contractName] of [['entity', 'domain-independent'], ['usecase', 'domain-independent'], ['shared', 'shared-doc-lap']]) {
      const libs = banned(contractName);
      const miss = libs.filter((lib) => !new RegExp(`không[^|]*${lib}`).test(cell(layer)));
      ok(libs.length >= 2 && miss.length === 0, `AC4.3: hàng ${layer} nêu không ${libs.join(', ')} theo contract ${contractName} (thiếu: ${miss.join(', ') || 'không'})`);
    }
    ok(layersIn('framework').includes('adapter') && /`framework`/.test(deps.split('\n').find((l) => l.startsWith('| `main.py` |')) ?? ''), 'AC9.1: bảng có hàng main.py lắp qua framework');

    // Contract import-linter: tên trong template phải đúng bộ contract của file nguồn.
    const names = [...cl.matchAll(/^\[importlinter:contract:([\w-]+)\]/gm)].map((m) => m[1]);
    const arch = section(t, 'Ép ranh giới');
    const noName = names.filter((n) => !arch.includes(`\`${n}\``));
    ok(names.length === 7 && noName.length === 0, `AC9.2: mục import-linter nêu đủ ${names.length} contract của clean.importlinter (thiếu: ${noName.join(', ') || 'không'})`);
    ok(['lint-imports', 'PYTHONUTF8=1', 'grep', 'os.environ'].every((s) => arch.includes(s)) && /\[Inference\][^\n]*(import|đồ thị)/.test(arch),
      'AC9.2: mục import-linter nêu lệnh lint-imports, PYTHONUTF8=1 trên Windows và giới hạn os.environ (grep, [Inference])');

    // Lệch nguồn: Python thực hành không có Presenter/ViewModel, template thêm Output Boundary dạng Protocol có nhãn.
    const gap = section(t, 'Điểm template lệch nguồn');
    const noPresenter = gap.split('\n').find((l) => /^- \*\*[^*]*Presenter/.test(l)) ?? '';
    ok(['Percival', 'Output Boundary', 'Protocol', '[Inference]'].every((s) => noPresenter.includes(s)), 'AC9.4: mục "Điểm template lệch nguồn" có một gạch đầu dòng nói Percival không có Presenter, template thêm Output Boundary dạng Protocol và gắn [Inference]');
    ok(/shared[^\n]*đáy|đáy[^\n]*shared/.test(prose), 'AC4.1: nói shared ở đáy contract layers');

    // Mục "Quy ước chung": một dòng cho mỗi file cross-cutting có phần Python; Lombok và Feign là Java nên không có.
    const common = section(t, 'Quy ước chung áp vào cây này');
    const CROSS = [['mapping', ['mapper.py', 'persistence']], ['shared-module', ['entity', 'đáy']], ['configuration', ['framework/config', 'adapter/config']], ['exceptions-i18n', ['entity/exception', 'i18n/']], ['test-layout', ['tests/unit', 'tests/integration']]];
    const badCross = CROSS.filter(([f, kws]) => {
      const l = common.split('\n').find((x) => x.includes(`](cross-cutting/${f}.md)`));
      return !(l && exists(...ARCH, 'cross-cutting', `${f}.md`) && l.replace(/\]\([^)]*\)/, '').length > 60 && kws.every((k) => l.includes(k)));
    });
    ok(badCross.length === 0, `AC9.1: mục "Quy ước chung áp vào cây này" có một dòng cho mỗi file cross-cutting Python, link tồn tại, nêu điều áp vào Clean (lệch: ${badCross.map((c) => c[0]).join(', ') || 'không'})`);
    ok(!/cross-cutting\/(lombok|feign-contract)\.md/.test(t), 'AC9.1: python-clean không trỏ file cross-cutting chỉ dành cho Java (lombok, feign-contract)');

    // Ràng buộc của file ship: link tương đối trỏ file có thật, link sang java-clean và ba template Python cùng bộ, không nhắc request/số task.
    const dead = [...prose.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)].map((m) => m[1]).filter((l) => !/^https?:/.test(l) && !exists(...ARCH, l));
    ok(dead.length === 0, `AC9.1: python-clean không có link tương đối chết (${dead.join(', ') || 'không'})`);
    const related = section(t, 'Related');
    const needRel = ['java-clean', 'python-hexagonal-ddd', 'python-hexagonal-cqrs', 'python-onion-ddd'].filter((n) => !related.includes(`](${n}.template.md)`));
    ok(needRel.length === 0 && related.includes('](../structure/rules/python/clean.importlinter)'), `AC9.1: mục Related trỏ java-clean, ba template Python và clean.importlinter (thiếu: ${needRel.join(', ') || 'không'})`);
    ok(!/docs\/requests|\bTask \d|chuẩn hoá template|chưa có (template|file)/i.test(t), 'AC9.1: python-clean không nêu request, số task hay file chưa có');
  }

  // Template java-hexagonal-ddd: cây thêm shared/feign-client tuỳ chọn, config, i18n, thư mục test; bảng "Chiều phụ thuộc" đọc theo từng hàng module; mục "Quy ước chung" có link sống.
  const hexPath = [...ARCH, 'java-hexagonal-ddd.template.md'];
  ok(exists(...hexPath), 'AC4.1: java-hexagonal-ddd.template.md tồn tại');
  if (exists(...hexPath)) {
    const t = read(...hexPath);
    const prose = t.replace(/^```[\s\S]*?^```/gm, '');
    const H2 = ['Summary', 'Context', 'Problem', 'Solution', 'Architecture', 'Implementation', 'Standards', 'Best Practices', 'Anti-patterns', 'Examples', 'Checklist', 'References', 'Related'];
    const gotH2 = [...prose.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
    ok(gotH2.join('|') === H2.join('|'), `AC9.1: java-hexagonal-ddd giữ đúng 13 H2 theo thứ tự (đang có: ${gotH2.join(', ')})`);
    ok(!/docs\/requests|\bTask \d|chuẩn hoá template|Hexagonal\/Clean|chưa có (template|file)/i.test(t), 'AC9.1: java-hexagonal-ddd không nêu request, số task, tên cũ Hexagonal/Clean hay file chưa có');

    // Cây: mỗi dòng `├──`/`└──` thành một đường dẫn đầy đủ (thư mục có `/` cuối), tính từ gốc billing/.
    const tree = block(t, 'HEXAGONAL-TREE');
    const nodes = [];
    const stack = [];
    for (const l of tree.split('\n')) {
      const m = l.match(/^((?:│   |    )*)[├└]── (\S+)/);
      if (!m) continue;
      const d = m[1].length / 4;
      stack.length = d;
      stack[d] = m[2];
      nodes.push(stack.join(''));
    }
    const has = (p) => nodes.includes(p);
    const MODS = ['api-contract', 'domain', 'application', 'web-api', 'infrastructure', 'bootstrap', 'shared', 'feign-client'];
    const missingMod = MODS.filter((m) => !has(`billing-${m}/`));
    ok(missingMod.length === 0, `AC4.1: cây có đủ tám module billing-<tầng> (thiếu: ${missingMod.join(', ') || 'không'})`);
    ok(/billing-shared\/[^\n]*tuỳ chọn/.test(tree) && /billing-feign-client\/[^\n]*tuỳ chọn/.test(tree), 'AC4.1: cây gắn nhãn "tuỳ chọn" cho billing-shared và billing-feign-client');
    const MAIN = (m, pkg) => `billing-${m}/src/main/java/com/acme/billing/${pkg}`;
    const needNodes = ['lombok.config', `${MAIN('shared', 'shared/')}exception/KeyedException.java`, `${MAIN('domain', 'domain/')}exception/BillingErrorKey.java`,
      `${MAIN('web-api', 'webapi/')}config/`, `${MAIN('infrastructure', 'infrastructure/')}config/`, `${MAIN('bootstrap', 'bootstrap/')}config/`,
      'billing-web-api/src/main/resources/i18n/', 'billing-bootstrap/src/main/resources/application.yml', `${MAIN('feign-client', 'feign/')}BillingFeignClient.java`];
    const noNode = needNodes.filter((p) => !has(p));
    ok(noNode.length === 0, `AC4.1: cây có lombok.config, shared, enum key, config/ ở web-api, infrastructure, bootstrap, i18n/ ở web-api, application.yml ở bootstrap, feign client (thiếu: ${noNode.join(', ') || 'không'})`);
    const i18nLine = tree.split('\n').find((l) => l.includes('i18n/')) ?? '';
    ok(['messages.properties', 'messages_vi', 'messages_en'].every((s) => i18nLine.includes(s)), 'AC8.1: dòng i18n/ nêu messages.properties (gốc), messages_vi, messages_en');
    const msgLines = tree.split('\n').filter((l) => l.includes('MessageSource'));
    ok(msgLines.length === 1 && msgLines[0].includes('ApiExceptionHandler') && has(`${MAIN('web-api', 'webapi/')}advice/ApiExceptionHandler.java`), 'AC8.1: ApiExceptionHandler ở web-api là dòng duy nhất nói tới MessageSource');
    const testLayout = read(...ARCH, 'cross-cutting', 'test-layout.md');
    const testDirs = [...new Set(block(testLayout, 'J-HEXAGONAL').split('\n').map((l) => (l.split('|')[2] ?? '').match(/^\s*`(billing-[a-z-]+\/src\/test\/java\/[^`]+\/)`/)?.[1]).filter(Boolean))];
    const noTestDir = testDirs.filter((d) => !has(d));
    ok(testDirs.length >= 5 && noTestDir.length === 0, `AC6.1: cây có đủ thư mục test của khối J-HEXAGONAL (${testDirs.length} thư mục; thiếu: ${noTestDir.join(', ') || 'không'})`);

    // Bảng "Chiều phụ thuộc": mỗi hàng là một module, ô thứ hai chỉ nêu module phụ thuộc; lời phủ định để ngoài bảng.
    const deps = block(t, 'HEXAGONAL-DEPS');
    const cell = (m) => (deps.split('\n').find((l) => l.startsWith(`| \`billing-${m}\` |`)) ?? '').split('|')[2] ?? '';
    const names = (m) => [...cell(m).matchAll(/billing-[a-z-]+/g)].map((x) => x[0].slice('billing-'.length)).sort().join(',');
    const rowsMissing = MODS.filter((m) => cell(m) === '');
    ok(rowsMissing.length === 0, `AC4.1: bảng Chiều phụ thuộc có hàng cho từng module (thiếu: ${rowsMissing.join(', ') || 'không'})`);
    ok(names('domain') === 'shared', `AC4.1: domain phụ thuộc shared và không module BC nào khác (đang có: ${names('domain')})`);
    ok(names('application') === 'domain', `AC4.1: application chỉ phụ thuộc domain (đang có: ${names('application')})`);
    ok(names('web-api') === 'api-contract,application', `AC4.1: web-api phụ thuộc application và api-contract, không infrastructure, shared (đang có: ${names('web-api')})`);
    ok(names('infrastructure') === 'api-contract,application,domain,event-contract', `AC5.1: infrastructure phụ thuộc application, domain, api-contract, event-contract (tuỳ chọn), không web-api, bootstrap (đang có: ${names('infrastructure')})`);
    ok(['api-contract', 'application', 'domain', 'infrastructure', 'web-api'].every((m) => names('bootstrap').split(',').includes(m)) && !/feign-client|shared/.test(names('bootstrap')), `AC4.1: bootstrap lắp đủ năm module, không feign-client, không shared trực tiếp (đang có: ${names('bootstrap')})`);
    ok(names('api-contract') === '', `AC4.1: api-contract không phụ thuộc module BC nào, kể cả shared (đang có: ${names('api-contract')})`);
    ok(names('shared') === '' && !/spring-|org\.springframework/.test(cell('shared')) && /không[^|]*Spring/i.test(cell('shared')), 'AC4.1: shared không phụ thuộc module BC nào và không Spring');
    ok(names('feign-client') === 'api-contract' && cell('feign-client').includes('spring-cloud-starter-openfeign'), `AC5.1: feign-client chỉ phụ thuộc api-contract và spring-cloud-starter-openfeign (đang có: ${names('feign-client')})`);
    const depsProse = section(t, 'Chiều phụ thuộc').split('\n').filter((l) => !l.startsWith('|')).join('\n');
    ok(/billing-web-api[^\n]*(KHÔNG|không)[^\n]*billing-infrastructure/.test(depsProse), 'AC4.1: lời phủ định web-api không phụ thuộc infrastructure nằm ngoài bảng, trong mục Chiều phụ thuộc');
    ok(/`api-contract`[^\n]*không[^\n]*`shared`/.test(depsProse) && /feign-client[^\n]*không[^\n]*`shared`/.test(depsProse) && /consumer[^\n]*feign-client[^\n]*`infrastructure`/i.test(depsProse),
      'AC5.1: mục Chiều phụ thuộc nói api-contract và feign-client không phụ thuộc shared, consumer khai feign-client chỉ ở infrastructure');

    // Mục "Quy ước chung": mỗi file cross-cutting một dòng, có link thật và nêu điều áp riêng cho cây Hexagonal.
    const common = section(t, 'Quy ước chung áp vào cây này');
    const CROSS = [['mapping', ['web-api', 'persistence/mapper']], ['lombok', ['domain']], ['shared-module', ['domain', 'billing-shared']], ['feign-contract', ['infrastructure']],
      ['configuration', ['webapi.config', 'infrastructure.config', 'bootstrap']], ['exceptions-i18n', ['web-api', 'i18n/']], ['test-layout', ['web-api', 'bootstrap']]];
    const badCross = CROSS.filter(([f, kws]) => {
      const l = common.split('\n').find((x) => x.includes(`](cross-cutting/${f}.md)`));
      return !(l && exists(...ARCH, 'cross-cutting', `${f}.md`) && l.replace(/\]\([^)]*\)/, '').length > 60 && kws.every((k) => l.includes(k)));
    });
    ok(badCross.length === 0, `AC9.1: mục "Quy ước chung áp vào cây này" có một dòng cho mỗi file cross-cutting, link tồn tại, nêu điều áp vào cây Hexagonal (lệch: ${badCross.map((c) => c[0]).join(', ') || 'không'})`);

    // Mọi file *ArchitectureTest.java nêu trong template phải có thật trong thư mục rule mẫu; khối ArchUnit tự dựng phải được gọi là minh hoạ.
    const ruleFiles = [...new Set([...t.matchAll(/\b(\w+ArchitectureTest)\.java\b/g)].map((m) => m[1]))];
    const missingRule = ruleFiles.filter((f) => !exists('plugins', 'backend', 'templates', 'structure', 'rules', 'java-spring', `${f}.java`));
    ok(ruleFiles.length >= 2 && missingRule.length === 0, `AC9.1: java-hexagonal-ddd chỉ nêu file rule ArchUnit có thật (${ruleFiles.length} file; thiếu: ${missingRule.join(', ') || 'không'})`);
    // P3–P8: hai biến thể H3, cây và hàng phụ thuộc của billing-inbound và billing-event-contract, rule ArchUnit mới được nêu.
    const multi = section(t, 'Biến thể: nhiều deployable');
    const adapterVar = section(t, 'Biến thể: adapter ra theo công nghệ');
    ok(multi !== '' && ['billing-api-app', 'billing-worker-app', 'ApiApplication', 'WorkerApplication'].every((s) => multi.includes(s)), 'AC1.1: biến thể nhiều deployable có tiêu đề và nêu hai app cùng hai main ở package gốc');
    ok(adapterVar !== '' && ['billing-adapter-persistence-jpa', 'billing-adapter-messaging-kafka', 'billing-adapter-storage-minio', 'adapterKhongVongLan'].every((s) => adapterVar.includes(s)), 'AC1.2: biến thể adapter ra có tiêu đề, ba module adapter mẫu và rule adapterKhongVongLan');
    ok(multi.includes('**không** có `main()`') && multi.includes('**không** có `application.yml`') && multi.includes('**không** repackage') && /thư viện wiring/.test(multi), 'AC1.1: bootstrap thành thư viện wiring, không main(), không application.yml, không repackage');
    ok(/spring\.flyway\.enabled=false[^\n]*\[Inference[^\]]*\]/.test(multi), 'AC3.1: migration chỉ chạy ở một app, gắn [Inference]');
    ok(/billing-wiring\.yml[^\n]*\[Unverified[^\]]*\]/.test(multi), 'AC1.1: billing-wiring.yml gắn [Unverified]');
    ok(multi.includes('HexagonalArchitectureTest.java') && multi.includes('CrossCuttingArchitectureTest.java') && multi.includes('*IT'), 'AC1.1: mỗi app chép đủ hai file rule và có test context *IT riêng');
    ok(['infrastructure.out.<loại>', 'infrastructure.config.<loại>', 'adapterKhongVongLan'].every((s) => adapterVar.includes(s)), 'AC1.2: biến thể adapter giữ package infrastructure.out.<loại>, config.<loại>, rule adapterKhongVongLan');
    ok(adapterVar.includes('db/migration'), 'AC3.1: biến thể adapter nêu migration ở module persistence');
    const newNodes = [
      ['AC2.1', 'billing-inbound (consumer, scheduler, config)', ['billing-inbound/', 'billing-inbound/src/main/java/com/acme/billing/inbound/messaging/PaymentReceivedConsumer.java', 'billing-inbound/src/main/java/com/acme/billing/inbound/scheduler/', 'billing-inbound/src/main/java/com/acme/billing/inbound/config/']],
      ['AC3.1', 'db/migration', ['billing-infrastructure/src/main/resources/db/migration/V1__init.sql']],
      ['AC3.2', 'billing-event-contract (schema, docs/topics.md)', ['billing-event-contract/', 'billing-event-contract/docs/topics.md', 'billing-event-contract/src/main/avro/InvoiceIssued.avsc', 'billing-event-contract/src/main/resources/schema/invoice-issued.schema.json']],
      ['AC4.1', 'exception, policy, GetInvoiceUseCase và Page', [`${MAIN('application', 'application/')}exception/`, `${MAIN('application', 'application/')}policy/`, `${MAIN('application', 'application/')}port/in/GetInvoiceUseCase.java`, `${MAIN('application', 'application/')}port/out/Page.java`]],
    ];
    for (const [ac, what, paths] of newNodes) {
      const miss = paths.filter((p) => !has(p));
      ok(miss.length === 0, `${ac}: cây có ${what} (thiếu: ${miss.join(', ') || 'không'})`);
    }
    ok(/billing-inbound\/[^\n]*tuỳ chọn/.test(tree), 'AC2.1: cây gắn nhãn "tuỳ chọn" cho billing-inbound');
    ok(/billing-event-contract\/[^\n]*tuỳ chọn/.test(tree), 'AC3.2: cây gắn nhãn "tuỳ chọn" cho billing-event-contract');
    ok(names('inbound') === 'application,event-contract' && !/infrastructure/.test(cell('inbound')), `AC2.1: billing-inbound phụ thuộc application và event-contract (tuỳ chọn), không infrastructure (đang có: ${names('inbound')})`);
    ok(cell('event-contract') !== '' && names('event-contract') === '', 'AC3.3: billing-event-contract có hàng phụ thuộc và không phụ thuộc module BC nào');
    ok(['domain', 'application', 'api-contract'].every((m) => !cell(m).includes('event-contract')) && cell('infrastructure').includes('event-contract'), 'AC3.3: hàng domain, application, api-contract không chứa event-contract; infrastructure có');
    ok(/billing-inbound[^\n]*(KHÔNG|không)[^\n]*billing-infrastructure/.test(depsProse), 'AC2.1: mục Chiều phụ thuộc nêu billing-inbound không phụ thuộc billing-infrastructure');
    const archHex = section(t, 'Ép ranh giới');
    const hexRuleSrc = read('plugins', 'backend', 'templates', 'structure', 'rules', 'java-spring', 'HexagonalArchitectureTest.java');
    for (const [ac, r] of [['AC2.2', 'inboundKhongGoiAdapterRa'], ['AC5.1', 'adapterKhongVongLan']]) {
      ok(archHex.includes(`\`${r}\``) && hexRuleSrc.includes(`static final ArchRule ${r}`), `${ac}: mục ArchUnit nêu ${r}, rule có thật trong HexagonalArchitectureTest.java`);
    }
    ok(/mẫu \*\*minh hoạ\*\*/.test(t),'AC9.1: khối ArchUnit tự dựng trong java-hexagonal-ddd được nêu là minh hoạ, không phải file rule thật');

    ok(has(`${MAIN('infrastructure', 'infrastructure/')}out/messaging/outbox/OutboxRelay.java`)
      && /OutboxRelay\.java[^\n]*kỹ thuật của adapter[^\n]*KHÔNG gọi use case/.test(tree)
      && /OverdueInvoiceScheduler\.java[^\n]*KHÁC OutboxRelay \(scheduler kỹ thuật của adapter ra\)/.test(tree)
      && /`OutboxRelay` không chuyển sang đây[^\n]*scheduler kỹ thuật của adapter ra/.test(t),
      'AC2.1: OutboxRelay ở lại adapter ra, phân biệt với scheduler inbound ở cây và bullet billing-inbound');
    ok(/GetInvoiceUseCase\.java[^\n]*GetInvoiceQuery[^\n]*InvoiceResult/.test(tree), 'AC4.1: cây nêu kiểu cửa vào GetInvoiceQuery, InvoiceResult cạnh GetInvoiceUseCase');
    const dead = [...prose.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)].map((m) => m[1]).filter((l) => !/^https?:/.test(l) && !exists(...ARCH, l));
    ok(dead.length === 0, `AC9.1: java-hexagonal-ddd không có link tương đối chết (${dead.join(', ') || 'không'})`);
    ok(!/map thủ công/.test(t.slice(t.indexOf('Checklist'))), 'AC1.1: checklist java-hexagonal-ddd không bảo adapter JPA map thủ công (Java dùng MapStruct)');
  }

  // Template java-hexagonal-cqrs: cùng bộ kiểm với java-hexagonal-ddd, thêm hai phía ghi/đọc của persistence (đọc không entity/mapper/repository) và khối J-CQRS.
  const cqrsPath = [...ARCH, 'java-hexagonal-cqrs.template.md'];
  ok(exists(...cqrsPath), 'AC4.1: java-hexagonal-cqrs.template.md tồn tại');
  if (exists(...cqrsPath)) {
    const t = read(...cqrsPath);
    const prose = t.replace(/^```[\s\S]*?^```/gm, '');
    const H2 = ['Summary', 'Context', 'Problem', 'Solution', 'Architecture', 'Implementation', 'Standards', 'Best Practices', 'Anti-patterns', 'Examples', 'Checklist', 'References', 'Related'];
    const gotH2 = [...prose.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
    ok(gotH2.join('|') === H2.join('|'), `AC9.1: java-hexagonal-cqrs giữ đúng 13 H2 theo thứ tự (đang có: ${gotH2.join(', ')})`);
    ok(!/docs\/requests|\bTask \d|chuẩn hoá template|Hexagonal\/Clean|clean-cqrs|chưa có (template|file)/i.test(t), 'AC9.1: java-hexagonal-cqrs không nêu request, số task, tên cũ Hexagonal/Clean hay file chưa có');

    const tree = block(t, 'CQRS-TREE');
    const nodes = [];
    const stack = [];
    for (const l of tree.split('\n')) {
      const m = l.match(/^((?:│   |    )*)[├└]── (\S+)/);
      if (!m) continue;
      const d = m[1].length / 4;
      stack.length = d;
      stack[d] = m[2];
      nodes.push(stack.join(''));
    }
    const has = (p) => nodes.includes(p);
    const MODS = ['api-contract', 'domain', 'application', 'web-api', 'infrastructure', 'bootstrap', 'shared', 'feign-client'];
    const missingMod = MODS.filter((m) => !has(`billing-${m}/`));
    ok(missingMod.length === 0, `AC4.1: cây cqrs có đủ tám module billing-<tầng> (thiếu: ${missingMod.join(', ') || 'không'})`);
    ok(/billing-shared\/[^\n]*tuỳ chọn/.test(tree) && /billing-feign-client\/[^\n]*tuỳ chọn/.test(tree), 'AC4.1: cây cqrs gắn nhãn "tuỳ chọn" cho billing-shared và billing-feign-client');
    const MAIN = (m, pkg) => `billing-${m}/src/main/java/com/acme/billing/${pkg}`;
    const PERSIST = `${MAIN('infrastructure', 'infrastructure/')}out/persistence/`;
    const needNodes = ['lombok.config', `${MAIN('shared', 'shared/')}exception/KeyedException.java`, `${MAIN('domain', 'domain/')}exception/BillingErrorKey.java`,
      `${MAIN('web-api', 'webapi/')}config/`, `${MAIN('infrastructure', 'infrastructure/')}config/`, `${MAIN('bootstrap', 'bootstrap/')}config/`,
      'billing-web-api/src/main/resources/i18n/', 'billing-bootstrap/src/main/resources/application.yml', `${MAIN('feign-client', 'feign/')}BillingFeignClient.java`,
      ...['adapter', 'entity', 'mapper', 'repository'].map((d) => `${PERSIST}write/${d}/`), `${PERSIST}read/adapter/InvoiceReadPersistenceAdapter.java`];
    const noNode = needNodes.filter((p) => !has(p));
    ok(noNode.length === 0, `AC4.1: cây cqrs có lombok.config, shared, enum key, config/ ở web-api, infrastructure, bootstrap, i18n/ ở web-api, application.yml ở bootstrap, feign client, write/ đủ bốn folder, read/adapter (thiếu: ${noNode.join(', ') || 'không'})`);
    const readExtra = nodes.filter((n) => n.startsWith(`${PERSIST}read/`) && /\/(entity|mapper|repository)\//.test(n));
    ok(readExtra.length === 0, `AC7.1: phía read/ của persistence không có entity, mapper, repository (SQL thuần, không MapStruct; thừa: ${readExtra.join(', ') || 'không'})`);
    const i18nLine = tree.split('\n').find((l) => l.includes('i18n/')) ?? '';
    ok(['messages.properties', 'messages_vi', 'messages_en'].every((s) => i18nLine.includes(s)), 'AC8.1: dòng i18n/ nêu messages.properties (gốc), messages_vi, messages_en');
    const msgLines = tree.split('\n').filter((l) => l.includes('MessageSource'));
    ok(msgLines.length === 1 && msgLines[0].includes('ApiExceptionHandler') && has(`${MAIN('web-api', 'webapi/')}advice/ApiExceptionHandler.java`), 'AC8.1: ApiExceptionHandler ở web-api là dòng duy nhất nói tới MessageSource');
    const testLayout = read(...ARCH, 'cross-cutting', 'test-layout.md');
    const testDirs = [...new Set(block(testLayout, 'J-CQRS').split('\n').map((l) => (l.split('|')[2] ?? '').match(/^\s*`(billing-[a-z-]+\/src\/test\/java\/[^`]+\/)`/)?.[1]).filter(Boolean))];
    const noTestDir = testDirs.filter((d) => !has(d));
    ok(testDirs.length >= 5 && noTestDir.length === 0, `AC6.1: cây cqrs có đủ thư mục test của khối J-CQRS (${testDirs.length} thư mục; thiếu: ${noTestDir.join(', ') || 'không'})`);

    const deps = block(t, 'CQRS-DEPS');
    const cell = (m) => (deps.split('\n').find((l) => l.startsWith(`| \`billing-${m}\` |`)) ?? '').split('|')[2] ?? '';
    const names = (m) => [...cell(m).matchAll(/billing-[a-z-]+/g)].map((x) => x[0].slice('billing-'.length)).sort().join(',');
    const rowsMissing = MODS.filter((m) => cell(m) === '');
    ok(rowsMissing.length === 0, `AC4.1: bảng Chiều phụ thuộc của cqrs có hàng cho từng module (thiếu: ${rowsMissing.join(', ') || 'không'})`);
    ok(names('domain') === 'shared', `AC4.1: cqrs domain phụ thuộc shared và không module BC nào khác (đang có: ${names('domain')})`);
    ok(names('application') === 'domain', `AC4.1: cqrs application chỉ phụ thuộc domain (đang có: ${names('application')})`);
    ok(names('web-api') === 'api-contract,application', `AC4.1: cqrs web-api phụ thuộc application và api-contract, không infrastructure, shared (đang có: ${names('web-api')})`);
    ok(names('infrastructure') === 'api-contract,application,domain,event-contract', `AC5.1: cqrs infrastructure phụ thuộc application, domain, api-contract, event-contract (tuỳ chọn), không web-api, bootstrap (đang có: ${names('infrastructure')})`);
    ok(['api-contract', 'application', 'domain', 'infrastructure', 'web-api'].every((m) => names('bootstrap').split(',').includes(m)) && !/feign-client|shared/.test(names('bootstrap')), `AC4.1: cqrs bootstrap lắp đủ năm module, không feign-client, không shared trực tiếp (đang có: ${names('bootstrap')})`);
    ok(names('api-contract') === '', `AC4.1: cqrs api-contract không phụ thuộc module BC nào, kể cả shared (đang có: ${names('api-contract')})`);
    ok(names('shared') === '' && !/spring-|org\.springframework/.test(cell('shared')) && /không[^|]*Spring/i.test(cell('shared')), 'AC4.1: cqrs shared không phụ thuộc module BC nào và không Spring');
    ok(names('feign-client') === 'api-contract' && cell('feign-client').includes('spring-cloud-starter-openfeign'), `AC5.1: cqrs feign-client chỉ phụ thuộc api-contract và spring-cloud-starter-openfeign (đang có: ${names('feign-client')})`);
    ok(cell('infrastructure').includes('spring-boot-starter-jdbc') && !/spring-boot-starter-jdbc/.test(cell('web-api')), 'AC7.1: spring-boot-starter-jdbc (adapter đọc SQL thuần) ở infrastructure, không ở web-api');
    const depsProse = section(t, 'Chiều phụ thuộc').split('\n').filter((l) => !l.startsWith('|')).join('\n');
    ok(/billing-web-api[^\n]*(KHÔNG|không)[^\n]*billing-infrastructure/.test(depsProse), 'AC4.1: cqrs: lời phủ định web-api không phụ thuộc infrastructure nằm ngoài bảng, trong mục Chiều phụ thuộc');
    ok(/`api-contract`[^\n]*không[^\n]*`shared`/.test(depsProse) && /feign-client[^\n]*không[^\n]*`shared`/.test(depsProse) && /consumer[^\n]*feign-client[^\n]*`infrastructure`/i.test(depsProse),
      'AC5.1: cqrs: mục Chiều phụ thuộc nói api-contract và feign-client không phụ thuộc shared, consumer khai feign-client chỉ ở infrastructure');

    const common = section(t, 'Quy ước chung áp vào cây này');
    const CROSS = [['mapping', ['web-api', 'write/mapper', 'RowMapper']], ['lombok', ['domain']], ['shared-module', ['domain', 'billing-shared']], ['feign-contract', ['infrastructure']],
      ['configuration', ['webapi.config', 'infrastructure.config', 'bootstrap']], ['exceptions-i18n', ['web-api', 'i18n/']], ['test-layout', ['web-api', 'bootstrap']]];
    const badCross = CROSS.filter(([f, kws]) => {
      const l = common.split('\n').find((x) => x.includes(`](cross-cutting/${f}.md)`));
      return !(l && exists(...ARCH, 'cross-cutting', `${f}.md`) && l.replace(/\]\([^)]*\)/, '').length > 60 && kws.every((k) => l.includes(k)));
    });
    ok(badCross.length === 0, `AC9.1: cqrs: mục "Quy ước chung áp vào cây này" có một dòng cho mỗi file cross-cutting, link tồn tại, nêu điều áp vào cây CQRS (lệch: ${badCross.map((c) => c[0]).join(', ') || 'không'})`);

    // Mọi file *ArchitectureTest.java nêu trong template phải có thật; khối ArchUnit tự dựng phải được gọi là minh hoạ.
    const ruleFiles = [...new Set([...t.matchAll(/\b(\w+ArchitectureTest)\.java\b/g)].map((m) => m[1]))];
    const missingRule = ruleFiles.filter((f) => !exists('plugins', 'backend', 'templates', 'structure', 'rules', 'java-spring', `${f}.java`));
    ok(ruleFiles.length >= 2 && ruleFiles.includes('CqrsArchitectureTest') && missingRule.length === 0, `AC9.1: java-hexagonal-cqrs chỉ nêu file rule ArchUnit có thật (${ruleFiles.length} file; thiếu: ${missingRule.join(', ') || 'không'})`);
    ok(/mẫu \*\*minh hoạ\*\*/.test(t), 'AC9.1: khối ArchUnit tự dựng trong java-hexagonal-cqrs được nêu là minh hoạ, không phải file rule thật');
    ok(!/ArchUnit[^.\n]{0,30}\sép\s[^.\n]*query[^.\n]*aggregate/i.test(t), 'AC9.1: java-hexagonal-cqrs không khẳng định ArchUnit ép query không import aggregate (CqrsArchitectureTest không có rule đó)');
    const egov = t.slice(t.indexOf('### Biến thể: nền tảng FPT eGov'));
    ok(/spring-boot-starter-jdbc/.test(egov) && /spring-boot-starter-data-jpa/.test(egov), 'AC9.1: overlay eGov của java-hexagonal-cqrs còn hàng infrastructure với jdbc và jpa');
    ok(t.split('\n').filter((l) => /bắc cầu|qua `domain`/.test(l) && /shared/.test(l)).every((l) => l.includes('[Inference]') || /^\|/.test(l)), 'AC9.1: câu nói shared đến qua domain/bắc cầu của java-hexagonal-cqrs mang [Inference] (trừ ô bảng)');

    // P3–P8 (cqrs): hai biến thể H3, cây và hàng phụ thuộc của billing-inbound và billing-event-contract, rule ArchUnit mới được nêu.
    const multi = section(t, 'Biến thể: nhiều deployable');
    const adapterVar = section(t, 'Biến thể: adapter ra theo công nghệ');
    ok(multi !== '' && ['billing-api-app', 'billing-worker-app', 'ApiApplication', 'WorkerApplication'].every((s) => multi.includes(s)), 'AC1.1: cqrs biến thể nhiều deployable có tiêu đề và nêu hai app cùng hai main ở package gốc');
    ok(adapterVar !== '' && ['billing-adapter-persistence-jpa', 'billing-adapter-messaging-kafka', 'billing-adapter-storage-minio', 'adapterKhongVongLan'].every((s) => adapterVar.includes(s)), 'AC1.2: cqrs biến thể adapter ra có tiêu đề, ba module adapter mẫu và rule adapterKhongVongLan');
    ok(multi.includes('**không** có `main()`') && multi.includes('**không** có `application.yml`') && multi.includes('**không** repackage') && /thư viện wiring/.test(multi), 'AC1.1: cqrs bootstrap thành thư viện wiring, không main(), không application.yml, không repackage');
    ok(/spring\.flyway\.enabled=false[^\n]*\[Inference[^\]]*\]/.test(multi), 'AC3.1: cqrs migration chỉ chạy ở một app, gắn [Inference]');
    ok(/billing-wiring\.yml[^\n]*\[Unverified[^\]]*\]/.test(multi), 'AC1.1: cqrs billing-wiring.yml gắn [Unverified]');
    ok(multi.includes('CqrsArchitectureTest.java') && multi.includes('CrossCuttingArchitectureTest.java') && multi.includes('*IT'), 'AC1.1: cqrs mỗi app chép đủ hai file rule và có test context *IT riêng');
    ok(['infrastructure.out.<loại>', 'infrastructure.config.<loại>', 'adapterKhongVongLan'].every((s) => adapterVar.includes(s)), 'AC1.2: cqrs biến thể adapter giữ package infrastructure.out.<loại>, config.<loại>, rule adapterKhongVongLan');
    ok(adapterVar.includes('db/migration'), 'AC3.1: cqrs biến thể adapter nêu migration ở module persistence');
    const newNodes = [
      ['AC2.1', 'billing-inbound (consumer, mapper, scheduler, config)', ['billing-inbound/', 'billing-inbound/src/main/java/com/acme/billing/inbound/messaging/PaymentReceivedConsumer.java', 'billing-inbound/src/main/java/com/acme/billing/inbound/messaging/mapper/', 'billing-inbound/src/main/java/com/acme/billing/inbound/scheduler/', 'billing-inbound/src/main/java/com/acme/billing/inbound/config/']],
      ['AC3.1', 'db/migration', ['billing-infrastructure/src/main/resources/db/migration/V1__init.sql']],
      ['AC3.2', 'billing-event-contract (schema, docs/topics.md)', ['billing-event-contract/', 'billing-event-contract/docs/topics.md', 'billing-event-contract/src/main/avro/InvoiceIssued.avsc', 'billing-event-contract/src/main/resources/schema/invoice-issued.schema.json']],
      ['AC4.1', 'exception, policy, *Command, *Query và Page', [`${MAIN('application', 'application/')}exception/`, `${MAIN('application', 'application/')}policy/`, `${MAIN('application', 'application/')}command/IssueInvoiceCommand.java`, `${MAIN('application', 'application/')}query/GetInvoiceByIdQuery.java`, `${MAIN('application', 'application/')}port/out/Page.java`]],
    ];
    for (const [ac, what, paths] of newNodes) {
      const miss = paths.filter((p) => !has(p));
      ok(miss.length === 0, `${ac}: cqrs cây có ${what} (thiếu: ${miss.join(', ') || 'không'})`);
    }
    ok(/billing-inbound\/[^\n]*tuỳ chọn/.test(tree), 'AC2.1: cqrs cây gắn nhãn "tuỳ chọn" cho billing-inbound');
    ok(/billing-event-contract\/[^\n]*tuỳ chọn/.test(tree), 'AC3.2: cqrs cây gắn nhãn "tuỳ chọn" cho billing-event-contract');
    ok(names('inbound') === 'application,event-contract' && !/infrastructure/.test(cell('inbound')), `AC2.1: cqrs billing-inbound phụ thuộc application và event-contract (tuỳ chọn), không infrastructure (đang có: ${names('inbound')})`);
    ok(cell('event-contract') !== '' && names('event-contract') === '', 'AC3.3: cqrs billing-event-contract có hàng phụ thuộc và không phụ thuộc module BC nào');
    ok(['domain', 'application', 'api-contract'].every((m) => !cell(m).includes('event-contract')) && cell('infrastructure').includes('event-contract'), 'AC3.3: cqrs hàng domain, application, api-contract không chứa event-contract; infrastructure có');
    ok(/billing-inbound[^\n]*(KHÔNG|không)[^\n]*billing-infrastructure/.test(depsProse), 'AC2.1: cqrs mục Chiều phụ thuộc nêu billing-inbound không phụ thuộc billing-infrastructure');
    const archCqrs = section(t, 'Ép ranh giới');
    const cqrsRuleSrc = read('plugins', 'backend', 'templates', 'structure', 'rules', 'java-spring', 'CqrsArchitectureTest.java');
    for (const [ac, r] of [['AC2.2', 'inboundKhongGoiAdapterRa'], ['AC5.1', 'adapterKhongVongLan']]) {
      ok(archCqrs.includes(`\`${r}\``) && cqrsRuleSrc.includes(`static final ArchRule ${r}`), `${ac}: cqrs mục ArchUnit nêu ${r}, rule có thật trong CqrsArchitectureTest.java`);
    }
    ok(/moiLopThuocMotTang[^\n]*application\.exception[^\n]*application\.policy/.test(archCqrs), 'AC4.2: cqrs mục ArchUnit nêu moiLopThuocMotTang nhận application.exception và application.policy');

    ok(has(`${MAIN('infrastructure', 'infrastructure/')}out/messaging/outbox/OutboxRelay.java`)
      && /OverdueInvoiceScheduler\.java[^\n]*KHÁC OutboxRelay \(scheduler kỹ thuật của adapter ra\)/.test(tree)
      && /`OutboxRelay` không chuyển sang đây[^\n]*scheduler kỹ thuật của adapter ra/.test(t),
      'AC2.1: cqrs OutboxRelay ở lại adapter ra, phân biệt với scheduler inbound ở cây và bullet billing-inbound');
    const dead = [...prose.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)].map((m) => m[1]).filter((l) => !/^https?:/.test(l) && !exists(...ARCH, l));
    ok(dead.length === 0, `AC9.1: java-hexagonal-cqrs không có link tương đối chết (${dead.join(', ') || 'không'})`);

    // F1 (P3a): read model CQRS Java thuộc application/query; DTO published ở api-contract; map ở biên web bằng mapper.
    const appPkg = MAIN('application', 'application/');
    const contractPkg = MAIN('api-contract', 'contract/');
    const webPkg = MAIN('web-api', 'webapi/');
    ok(has(`${appPkg}query/InvoiceView.java`), 'AC3.1: cây cqrs đặt read model InvoiceView ở application/query/InvoiceView.java');
    ok(has(`${contractPkg}dto/InvoiceResponse.java`) && has(`${contractPkg}dto/IssueInvoiceRequest.java`), 'AC3.1: billing-api-contract có DTO published InvoiceResponse và IssueInvoiceRequest');
    ok(!nodes.some((n) => n.startsWith(`${webPkg}invoice/dto/`)) && !has(`${contractPkg}dto/InvoiceView.java`), 'AC3.1: không còn InvoiceView dưới api-contract và không còn thư mục webapi/invoice/dto');
    ok(has(`${webPkg}invoice/mapper/InvoiceQueryDtoMapper.java`) && has(`${webPkg}invoice/mapper/InvoiceCommandDtoMapper.java`), 'AC3.1: web-api có InvoiceCommandDtoMapper và InvoiceQueryDtoMapper');
    const readRepoLine = tree.split('\n').find((l) => l.includes('InvoiceReadRepository.java')) ?? '';
    ok(readRepoLine.includes('InvoiceView') && readRepoLine.includes('application/query'), 'AC3.1: InvoiceReadRepository ở application/port/out trả InvoiceView của application/query');
    ok(!/response đọc dùng InvoiceView từ api-contract/.test(t) && /InvoiceQueryDtoMapper/.test(t) && /InvoiceResponse/.test(t) && /application\/query/.test(t),
      'AC3.1: template CQRS nêu mapper web map InvoiceView (application/query) sang InvoiceResponse (api-contract), không nói InvoiceView ở api-contract');
    const readmeTxt = read(...ARCH, 'cross-cutting', 'README.md');
    const readmeRows = block(readmeTxt, 'FILE-PLACEMENT').split('\n').filter((l) => l.startsWith('|')).slice(2).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
    const rowOf = (kw) => readmeRows.find((r) => r[0]?.toLowerCase().includes(kw)) ?? [];
    ok(rowOf('read model')[5]?.includes('application/query/') && rowOf('read model')[6]?.includes('application/query/') && rowOf('read model').slice(1).filter((c, i) => ![4, 5].includes(i) && c !== '—').length === 0,
      'AC3.1: README FILE-PLACEMENT có hàng "Read model (CQRS)" chỉ điền hai cột hexagonal-cqrs Java/Python application/query/, còn lại —');
    ok(rowOf('request dto')[5] === '`contract/dto/`' && rowOf('response dto')[5] === '`contract/dto/`', 'AC3.1: README đặt Request DTO và Response DTO của hexagonal-cqrs Java ở contract/dto/');
    ok(/`InvoiceResponse`/.test(readmeTxt) && /`InvoiceQueryDtoMapper`/.test(readmeTxt) && /`IssueInvoiceRequest`[^\n]*api-contract|api-contract[^\n]*`IssueInvoiceRequest`/.test(readmeTxt) && !/InvoiceView[^\n]*contract\/dto` \(Java\)/.test(readmeTxt),
      'AC3.2: README nêu InvoiceResponse/IssueInvoiceRequest ở api-contract, mapper web map InvoiceView, không còn câu InvoiceView ở contract/dto (Java)');
    const ardSec8 = section(read(...ARCH, 'ARD.md'), '8. ');
    ok(ardSec8.includes('InvoiceResponse') && ardSec8.includes('InvoiceQueryDtoMapper') && /`InvoiceView`[^\n]*application\/query|application\/query[^\n]*`InvoiceView`/.test(ardSec8) && !/read repository trả thẳng `\*View` của api-contract/.test(ardSec8),
      'AC3.2: ARD mục 8 nêu read model InvoiceView ở application/query, DTO InvoiceResponse ở api-contract, map bằng InvoiceQueryDtoMapper ở web');
    const checkTxt = read('plugins', 'backend', 'skills', 'backend-implement', 'references', 'checklist.md');
    ok(/Query \(CQRS\)[^\n]*read model[^\n]*application\/query[^\n]*InvoiceResponse[^\n]*mapper/.test(checkTxt),
      'AC3.2: checklist nêu Query CQRS trả read model ở application/query, web map sang DTO api-contract bằng mapper');
  }

  // Template java-onion-ddd: cùng bộ kiểm với java-hexagonal-ddd nhưng web ở infrastructure (không có web-api), 5 → 7 module; rule ArchUnit khớp OnionArchitectureTest; overlay eGov giữ nguyên.
  const onionPath = [...ARCH, 'java-onion-ddd.template.md'];
  ok(exists(...onionPath), 'AC4.1: java-onion-ddd.template.md tồn tại');
  if (exists(...onionPath)) {
    const t = read(...onionPath);
    const prose = t.replace(/^```[\s\S]*?^```/gm, '');
    const H2 = ['Summary', 'Context', 'Problem', 'Solution', 'Architecture', 'Implementation', 'Standards', 'Best Practices', 'Anti-patterns', 'Examples', 'Checklist', 'References', 'Related'];
    const gotH2 = [...prose.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
    ok(gotH2.join('|') === H2.join('|'), `AC9.1: java-onion-ddd giữ đúng 13 H2 theo thứ tự (đang có: ${gotH2.join(', ')})`);
    ok(!/docs\/requests|\bTask \d|chuẩn hoá template|Hexagonal\/Clean|chưa có (template|file)/i.test(t), 'AC9.1: java-onion-ddd không nêu request, số task, tên cũ Hexagonal/Clean hay file chưa có');

    const tree = block(t, 'ONION-TREE');
    const nodes = [];
    const stack = [];
    for (const l of tree.split('\n')) {
      const m = l.match(/^((?:│   |    )*)[├└]── (\S+)/);
      if (!m) continue;
      const d = m[1].length / 4;
      stack.length = d;
      stack[d] = m[2];
      nodes.push(stack.join(''));
    }
    const has = (p) => nodes.includes(p);
    const MODS = ['api-contract', 'domain', 'application', 'infrastructure', 'bootstrap', 'shared', 'feign-client'];
    const missingMod = MODS.filter((m) => !has(`billing-${m}/`));
    ok(missingMod.length === 0, `AC4.1: cây onion có đủ bảy module billing-<tầng> (thiếu: ${missingMod.join(', ') || 'không'})`);
    ok(!/web-api|webapi/.test(tree) && !/web-api/.test(block(t, 'ONION-DEPS')), 'AC4.1: Onion không có module billing-web-api (web ở infrastructure), cả trong cây lẫn bảng phụ thuộc');
    ok(/billing-shared\/[^\n]*tuỳ chọn/.test(tree) && /billing-feign-client\/[^\n]*tuỳ chọn/.test(tree), 'AC4.1: cây onion gắn nhãn "tuỳ chọn" cho billing-shared và billing-feign-client');
    const MAIN = (m, pkg) => `billing-${m}/src/main/java/com/acme/billing/${pkg}`;
    const needNodes = ['lombok.config', `${MAIN('shared', 'shared/')}exception/KeyedException.java`, `${MAIN('domain', 'domain/')}exception/BillingErrorKey.java`,
      `${MAIN('infrastructure', 'infrastructure/')}config/LocaleConfig.java`, `${MAIN('infrastructure', 'infrastructure/')}config/`, `${MAIN('bootstrap', 'bootstrap/')}config/`,
      'billing-infrastructure/src/main/resources/i18n/', 'billing-bootstrap/src/main/resources/application.yml', `${MAIN('feign-client', 'feign/')}BillingFeignClient.java`,
      `${MAIN('infrastructure', 'infrastructure/')}web/InvoiceController.java`, `${MAIN('infrastructure', 'infrastructure/')}web/mapper/InvoiceDtoMapper.java`];
    const noNode = needNodes.filter((p) => !has(p));
    ok(noNode.length === 0, `AC4.1: cây onion có lombok.config, shared, enum key, config/ và i18n/ ở infrastructure, config/ và application.yml ở bootstrap, feign client, controller và mapper ở infrastructure/web (thiếu: ${noNode.join(', ') || 'không'})`);
    const i18nLine = tree.split('\n').find((l) => l.includes('i18n/')) ?? '';
    ok(['messages.properties', 'messages_vi', 'messages_en'].every((s) => i18nLine.includes(s)), 'AC8.1: onion: dòng i18n/ nêu messages.properties (gốc), messages_vi, messages_en');
    const msgLines = tree.split('\n').filter((l) => l.includes('MessageSource'));
    ok(msgLines.length === 1 && msgLines[0].includes('ApiExceptionHandler') && has(`${MAIN('infrastructure', 'infrastructure/')}web/advice/ApiExceptionHandler.java`), 'AC8.1: onion: ApiExceptionHandler ở infrastructure/web/advice là dòng duy nhất nói tới MessageSource');
    const testLayout = read(...ARCH, 'cross-cutting', 'test-layout.md');
    const testDirs = [...new Set(block(testLayout, 'J-ONION').split('\n').map((l) => (l.split('|')[2] ?? '').match(/^\s*`(billing-[a-z-]+\/src\/test\/java\/[^`]+\/)`/)?.[1]).filter(Boolean))];
    const noTestDir = testDirs.filter((d) => !has(d));
    ok(testDirs.length >= 5 && noTestDir.length === 0, `AC6.1: cây onion có đủ thư mục test của khối J-ONION (${testDirs.length} thư mục; thiếu: ${noTestDir.join(', ') || 'không'})`);

    const deps = block(t, 'ONION-DEPS');
    const cell = (m) => (deps.split('\n').find((l) => l.startsWith(`| \`billing-${m}\` |`)) ?? '').split('|')[2] ?? '';
    const names = (m) => [...cell(m).matchAll(/billing-[a-z-]+/g)].map((x) => x[0].slice('billing-'.length)).sort().join(',');
    const rowsMissing = MODS.filter((m) => cell(m) === '');
    ok(rowsMissing.length === 0, `AC4.1: bảng Chiều phụ thuộc của onion có hàng cho từng module (thiếu: ${rowsMissing.join(', ') || 'không'})`);
    ok(names('domain') === 'shared', `AC4.1: onion domain phụ thuộc shared và không module BC nào khác (đang có: ${names('domain')})`);
    ok(names('application') === 'domain', `AC4.1: onion application chỉ phụ thuộc domain (đang có: ${names('application')})`);
    ok(names('infrastructure') === 'api-contract,application,domain,event-contract' && cell('infrastructure').includes('spring-boot-starter-web'), `AC5.1: onion infrastructure phụ thuộc application, domain, api-contract, event-contract (tuỳ chọn) và có spring-boot-starter-web, không shared, feign-client, bootstrap (đang có: ${names('infrastructure')})`);
    ok(['api-contract', 'application', 'domain', 'infrastructure'].every((m) => names('bootstrap').split(',').includes(m)) && !/feign-client|shared/.test(names('bootstrap')), `AC4.1: onion bootstrap lắp đủ bốn module, không feign-client, không shared trực tiếp (đang có: ${names('bootstrap')})`);
    ok(names('api-contract') === '', `AC4.1: onion api-contract không phụ thuộc module BC nào, kể cả shared (đang có: ${names('api-contract')})`);
    ok(names('shared') === '' && !/spring-|org\.springframework/.test(cell('shared')) && /không[^|]*Spring/i.test(cell('shared')), 'AC4.1: onion shared không phụ thuộc module BC nào và không Spring');
    ok(names('feign-client') === 'api-contract' && cell('feign-client').includes('spring-cloud-starter-openfeign'), `AC5.1: onion feign-client chỉ phụ thuộc api-contract và spring-cloud-starter-openfeign (đang có: ${names('feign-client')})`);
    const depsProse = section(t, 'Chiều phụ thuộc').split('\n').filter((l) => !l.startsWith('|')).join('\n');
    ok(/`api-contract`[^\n]*không[^\n]*`shared`/.test(depsProse) && /feign-client[^\n]*không[^\n]*`shared`/.test(depsProse) && /consumer[^\n]*feign-client[^\n]*`infrastructure`/i.test(depsProse),
      'AC5.1: onion: mục Chiều phụ thuộc nói api-contract và feign-client không phụ thuộc shared, consumer khai feign-client chỉ ở infrastructure');
    const naming = t.split('\n').find((l) => l.startsWith('> **Tên module vs tầng:**')) ?? '';
    ok(naming.includes('com.acme.billing.contract') && naming.includes('com.acme.billing.feign'), 'AC4.1: onion: dòng "Tên module vs tầng" liệt kê ngoại lệ tên package contract và feign');

    const common = section(t, 'Quy ước chung áp vào cây này');
    const CROSS = [['mapping', ['infrastructure', 'web/mapper', 'persistence/mapper']], ['lombok', ['domain']], ['shared-module', ['domain', 'billing-shared']], ['feign-contract', ['infrastructure']],
      ['configuration', ['infrastructure.config', 'bootstrap']], ['exceptions-i18n', ['infrastructure', 'i18n/']], ['test-layout', ['infrastructure', 'bootstrap']]];
    const badCross = CROSS.filter(([f, kws]) => {
      const l = common.split('\n').find((x) => x.includes(`](cross-cutting/${f}.md)`));
      return !(l && exists(...ARCH, 'cross-cutting', `${f}.md`) && l.replace(/\]\([^)]*\)/, '').length > 60 && kws.every((k) => l.includes(k)));
    });
    ok(badCross.length === 0, `AC9.1: onion: mục "Quy ước chung áp vào cây này" có một dòng cho mỗi file cross-cutting, link tồn tại, nêu điều áp vào cây Onion (lệch: ${badCross.map((c) => c[0]).join(', ') || 'không'})`);

    // Rule ArchUnit nêu trong template phải là rule thật của OnionArchitectureTest; luật không có trong file (đặt tên, cycle, vị trí repository) chỉ được nói là kiểm bằng review.
    const ruleFiles = [...new Set([...t.matchAll(/\b(\w+ArchitectureTest)\.java\b/g)].map((m) => m[1]))];
    const missingRule = ruleFiles.filter((f) => !exists('plugins', 'backend', 'templates', 'structure', 'rules', 'java-spring', `${f}.java`));
    ok(ruleFiles.includes('OnionArchitectureTest') && ruleFiles.includes('CrossCuttingArchitectureTest') && missingRule.length === 0, `AC9.1: java-onion-ddd chỉ nêu file rule ArchUnit có thật (${ruleFiles.length} file; thiếu: ${missingRule.join(', ') || 'không'})`);
    ok(/mẫu \*\*minh hoạ\*\*/.test(t), 'AC9.1: khối ArchUnit tự dựng trong java-onion-ddd được nêu là minh hoạ, không phải file rule thật');
    const onionRules = [...read('plugins', 'backend', 'templates', 'structure', 'rules', 'java-spring', 'OnionArchitectureTest.java').matchAll(/static final ArchRule (\w+)/g)].map((m) => m[1]);
    const archSec = section(t, 'Ép ranh giới');
    const noOnionRule = onionRules.filter((r) => !archSec.includes(`\`${r}\``));
    ok(onionRules.length === 15 && noOnionRule.length === 0, `AC9.2: mục ArchUnit của onion nêu đủ ${onionRules.length} rule của OnionArchitectureTest (thiếu: ${noOnionRule.join(', ') || 'không'})`);
    ok(!/Naming ép bằng ArchUnit|ArchUnit test fail/.test(prose) && !/ArchUnit[^.\n]*\sép\s[^.\n]*(cycle|naming|đặt tên|vị trí repository|repository ở)/i.test(prose), 'AC9.2: java-onion-ddd không khẳng định ArchUnit ép đặt tên, cycle hay vị trí repository (OnionArchitectureTest không có rule đó)');
    ok(!/không cycle, naming đúng|repository ở `domain`, không cycle/.test(prose), 'AC9.2: Checklist của onion không đòi ArchUnit xanh cho cycle, naming, repository');
    ok(/kiểm bằng review/.test(prose) && /\[Inference\][^\n]*(đặt tên|cycle)/.test(prose), 'AC9.2: onion nêu đặt tên, cycle, vị trí repository kiểm bằng review, có nhãn [Inference]');

    // Câu khẳng định việc chưa chạy phải mang nhãn ngay trong câu (kể cả Checklist và Best Practices).
    const unrun = t.split('\n').filter((l) => /failsafe|`mvn test` xanh|bắc cầu/.test(l) && !/^\|/.test(l));
    ok(unrun.length >= 3 && unrun.every((l) => /\[(Unverified|Inference)\]|`\[(Unverified|Inference)\]`/.test(l)), `AC9.1: onion: câu nói failsafe, mvn test xanh, bắc cầu đều mang nhãn [Unverified]/[Inference] (thiếu nhãn: ${unrun.filter((l) => !/\[(Unverified|Inference)\]/.test(l)).length})`);
    ok(t.split('\n').filter((l) => /bắc cầu|qua `domain`/.test(l) && /shared/.test(l)).every((l) => l.includes('[Inference]') || /^\|/.test(l)), 'AC9.1: câu nói shared đến qua domain/bắc cầu của java-onion-ddd mang [Inference] (trừ ô bảng)');

    // Overlay eGov giữ nguyên: vẫn 5 module Onion, hàng infrastructure vẫn có platform-webapi-starter và starter-data-jpa.
    const egov = t.slice(t.indexOf('### Biến thể: nền tảng FPT eGov'));
    const egovInfra = egov.split('\n').find((l) => l.startsWith('| `billing-infrastructure` |')) ?? '';
    ok(t.includes('### Biến thể: nền tảng FPT eGov') && /5 module Onion giữ nguyên/.test(egov) && egovInfra.includes('platform-webapi-starter') && egovInfra.includes('spring-boot-starter-data-jpa'), 'AC9.1: overlay eGov của java-onion-ddd còn 5 module Onion, hàng infrastructure có platform-webapi-starter và starter-data-jpa');

    ok(has(`${MAIN('infrastructure', 'infrastructure/')}messaging/outbox/OutboxRelay.java`)
      && /OutboxRelay\.java[^\n]*KỸ THUẬT của adapter ra[^\n]*không gọi use case/.test(tree)
      && /OverdueInvoiceScheduler\.java[^\n]*KHÁC OutboxRelay/.test(tree)
      && /Scheduler kỹ thuật khác scheduler inbound[^\n]*`OutboxRelay`[^\n]*`OverdueInvoiceScheduler`[^\n]*gọi use case/.test(t),
      'AC2.1: onion OutboxRelay ở lại adapter ra, phân biệt với scheduler inbound ở cây và đoạn giải thích');
    const dead = [...prose.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)].map((m) => m[1]).filter((l) => !/^https?:/.test(l) && !exists(...ARCH, l));
    ok(dead.length === 0, `AC9.1: java-onion-ddd không có link tương đối chết (${dead.join(', ') || 'không'})`);
    ok(/web slice \(`\*Test`\)/.test(t) && /Web slice[^|]*\|[^|]*\|\s*`\*Test`/.test(read(...ARCH, 'cross-cutting', 'test-layout.md').slice(read(...ARCH, 'cross-cutting', 'test-layout.md').indexOf('J-ONION'))), 'AC6.1: java-onion-ddd ghi web slice là *Test, khớp hàng Web slice của khối J-ONION');
    ok(!/map thủ công/.test(t.slice(t.indexOf('Checklist'))), 'AC1.1: checklist java-onion-ddd không bảo adapter JPA map thủ công (Java dùng MapStruct)');
    ok(/\*\*Ghi chú cây:\*\* \[Unverified\]/.test(t) && /billing-shared`\*\* \(tuỳ chọn\)/.test(t) && /billing-feign-client`\*\* \(tuỳ chọn\)/.test(t), 'AC4.1: java-onion-ddd giữ nhãn [Unverified] ở Ghi chú cây và "tuỳ chọn" ở bullet shared/feign-client');

    // P3–P8 (Onion): cây, hàng phụ thuộc, hai biến thể; event-contract không vào lõi, inbound không gọi adapter ra.
    ok(/billing-event-contract\/[^\n]*tuỳ chọn/.test(tree) && /billing-event-contract`\*\* \(tuỳ chọn\)/.test(t), 'AC3.2: onion cây và bullet gắn nhãn "tuỳ chọn" cho billing-event-contract');
    const newOnion = [
      ['AC2.1', 'inbound messaging/scheduler, mapper inbound', [`${MAIN('infrastructure', 'infrastructure/')}inbound/messaging/InvoiceRequestConsumer.java`, `${MAIN('infrastructure', 'infrastructure/')}inbound/messaging/mapper/InvoiceRequestMapper.java`, `${MAIN('infrastructure', 'infrastructure/')}inbound/scheduler/OverdueInvoiceScheduler.java`]],
      ['AC3.1', 'db/migration', ['billing-infrastructure/src/main/resources/db/migration/V1__init.sql']],
      ['AC3.2', 'billing-event-contract (schema, docs/topics.md)', ['billing-event-contract/docs/topics.md', 'billing-event-contract/src/main/avro/InvoiceIssued.avsc', 'billing-event-contract/src/main/resources/schema/invoice-issued.schema.json']],
      ['AC4.1', 'exception, policy, command, query và Page', [`${MAIN('application', 'application/')}exception/`, `${MAIN('application', 'application/')}policy/`, `${MAIN('application', 'application/')}command/IssueInvoiceCommand.java`, `${MAIN('application', 'application/')}query/GetInvoiceQuery.java`, `${MAIN('application', 'application/')}port/Page.java`]],
    ];
    for (const [ac, what, paths] of newOnion) {
      const miss = paths.filter((p) => !has(p));
      ok(miss.length === 0, `${ac}: onion cây có ${what} (thiếu: ${miss.join(', ') || 'không'})`);
    }
    ok(cell('event-contract') !== '' && names('event-contract') === '', 'AC3.3: onion billing-event-contract có hàng phụ thuộc và không phụ thuộc module BC nào');
    ok(['domain', 'application', 'api-contract'].every((m) => !cell(m).includes('event-contract')) && cell('infrastructure').includes('event-contract'), 'AC3.3: onion hàng domain, application, api-contract không chứa event-contract; infrastructure có');
    const multiO = section(t, 'Biến thể: nhiều deployable chung lõi');
    const adapterO = section(t, 'Biến thể: adapter ra theo công nghệ');
    ok(multiO !== '' && ['billing-web', 'billing-inbound', 'billing-api-app', 'billing-worker-app', 'ApiApplication', 'WorkerApplication'].every((s) => multiO.includes(s)), 'AC1.1: onion biến thể nhiều deployable có tiêu đề, billing-web, billing-inbound, hai app và hai main ở package gốc');
    ok(adapterO !== '' && ['billing-adapter-persistence-jpa', 'billing-adapter-messaging-kafka', 'billing-adapter-storage-minio', 'adapterRaKhongGoiLanNhau'].every((s) => adapterO.includes(s)), 'AC1.2: onion biến thể adapter ra có tiêu đề, ba module adapter mẫu và rule adapterRaKhongGoiLanNhau');
    ok(multiO.includes('**không** có `main()`') && multiO.includes('**không** có `application.yml`') && multiO.includes('**không** repackage') && /thư viện wiring/.test(multiO), 'AC1.1: onion bootstrap thành thư viện wiring, không main(), không application.yml, không repackage');
    ok(/spring\.flyway\.enabled=false[^\n]*\[Inference[^\]]*\]/.test(multiO), 'AC3.1: onion migration chỉ chạy ở một app, gắn [Inference]');
    ok(/billing-wiring\.yml[^\n]*\[Unverified[^\]]*\]/.test(multiO), 'AC1.1: onion billing-wiring.yml gắn [Unverified]');
    ok(multiO.includes('OnionArchitectureTest.java') && multiO.includes('CrossCuttingArchitectureTest.java') && multiO.includes('*IT'), 'AC1.1: onion mỗi app chép đủ hai file rule và có test context *IT riêng');
    ok(['infrastructure.<loại>', 'infrastructure.config.<loại>', 'adapterRaKhongGoiLanNhau'].every((s) => adapterO.includes(s)), 'AC1.2: onion biến thể adapter giữ package infrastructure.<loại>, config.<loại>, rule adapterRaKhongGoiLanNhau');
    ok(adapterO.includes('db/migration'), 'AC3.1: onion biến thể adapter nêu migration ở module persistence');
    ok(/Maven chặn[^\n]*\[Unverified/.test(adapterO), 'AC1.2: onion câu Maven chặn adapter import nhau gắn [Unverified]');
    ok(/application\.yml[^\n]*mỗi app một file/.test(t) && multiO.includes('`application.yml`'), 'AC1.1: onion ghi application.yml theo từng app ở biến thể');
  }

  for (const name of ['java-hexagonal-ddd', 'java-hexagonal-cqrs', 'java-onion-ddd', 'java-clean']) {
    const t = read(...ARCH, `${name}.template.md`);
    for (const [ac, title] of [['AC1.1', 'Biến thể: nhiều deployable'], ['AC1.2', 'Biến thể: adapter ra theo công nghệ']]) {
      ok(/^Điều kiện dùng: \S/m.test(section(t, title)), `${ac}: ${name} mục "${title}" nêu điều kiện dùng`);
    }
  }

  // Template python-hexagonal-ddd và python-onion-ddd: cùng bộ kiểm với python-clean; tầng, chỗ đặt config, contract, thư mục test đọc từ .importlinter, configuration.md và test-layout.md, không hard-code.
  const PY_KINDS = [
    { kind: 'hexagonal', file: 'python-hexagonal-ddd', title: 'Python · Hexagonal + DDD', up: 'HEXAGONAL', tl: 'P-HEXAGONAL', java: 'java-hexagonal-ddd', other: 'python-onion-ddd', contracts: 7, special: ['application/ports/inbound.py', 'application/ports/outbound.py', 'infrastructure/outbound/payment/http_adapter.py'] },
    { kind: 'onion', file: 'python-onion-ddd', title: 'Python · Onion + DDD', up: 'ONION', tl: 'P-ONION', java: 'java-onion-ddd', other: 'python-hexagonal-ddd', contracts: 7, special: ['domain/repository/invoice_repository.py', 'application/ports/gateways.py', 'infrastructure/outbound/event/publisher.py'] },
    // CQRS: hai router, persistence tách write/ và read/ (đọc không có mapper), port đọc nằm ở query/ để command không đi qua file chứa InvoiceView.
    { kind: 'cqrs', file: 'python-hexagonal-cqrs', title: 'Python · Hexagonal + CQRS', up: 'CQRS', tl: 'P-CQRS', java: 'java-hexagonal-cqrs', other: 'python-hexagonal-ddd', contracts: 8,
      routers: ['command_router.py', 'query_router.py'], persist: ['write/models.py', 'write/mapper.py', 'write/adapter.py', 'read/queries.py', 'read/adapter.py'],
      rel: ['java-hexagonal-cqrs', 'python-hexagonal-ddd', 'python-onion-ddd', 'python-clean'],
      special: ['application/command/issue_invoice.py', 'application/command/handlers/issue_invoice_handler.py', 'application/query/get_invoice.py', 'application/query/handlers/get_invoice_handler.py',
        'application/query/ports.py', 'application/ports/outbound.py', 'infrastructure/outbound/payment/http_adapter.py'] },
  ];
  const stripPkg = (l) => l.replace(/^\(?myapp\./, '').replace(/\)$/, '');
  for (const k of PY_KINDS) {
    const f = [...ARCH, `${k.file}.template.md`];
    ok(exists(...f), `AC4.1: ${k.file}.template.md tồn tại`);
    if (!exists(...f)) continue;
    const t = read(...f);
    const prose = t.replace(/^```[\s\S]*?^```/gm, '');
    const il = read(...PYR, `${k.kind}.importlinter`);
    const H2 = ['Summary', 'Context', 'Problem', 'Solution', 'Architecture', 'Implementation', 'Standards', 'Best Practices', 'Anti-patterns', 'Examples', 'Checklist', 'References', 'Related'];
    const gotH2 = [...prose.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
    ok(t.split('\n')[0] === `# Template: ${k.title}` && gotH2.join('|') === H2.join('|'), `AC9.1: ${k.file} giữ tiêu đề "${k.title}" và đúng 13 H2 theo thứ tự (đang có: ${gotH2.join(', ')})`);
    ok(!/docs\/requests|\bTask \d|chuẩn hoá template|Hexagonal\/Clean|chưa có (template|file)/i.test(t), `AC9.1: ${k.file} không nêu request, số task, tên cũ Hexagonal/Clean hay file chưa có`);
    ok(!/\[tool\.importlinter\]/.test(t) && t.includes(`](../structure/rules/python/${k.kind}.importlinter)`), `AC9.2: ${k.file} trỏ ${k.kind}.importlinter, không còn khối contract tự dựng trong pyproject.toml`);

    // Tầng đọc từ contract layers: ngoài vào trong, `(myapp.shared)` ở đáy.
    const layerNames = list(contract(il, LAYER_CONTRACT[k.kind]), 'layers').map(stripPkg);
    ok(layerNames.length === 4 && layerNames[3] === 'shared', `AC4.1: ${k.kind} contract layers kết thúc bằng shared (đang có: ${layerNames.join(' > ')})`);

    // Cây: mỗi dòng `├──`/`└──` thành một đường dẫn đầy đủ (thư mục có `/` cuối).
    const tree = block(t, `${k.up}-TREE`);
    const nodes = [];
    const stack = [];
    for (const l of tree.split('\n')) {
      const m = l.match(/^((?:│   |    )*)[├└]── (\S+)/);
      if (!m) continue;
      const d = m[1].length / 4;
      stack.length = d;
      stack[d] = m[2];
      nodes.push(stack.join(''));
    }
    const has = (p) => nodes.includes(p);
    const BC = 'src/billing/';
    const missingLayer = [...layerNames, 'bootstrap'].filter((n) => !has(`${BC}${n}/`));
    ok(missingLayer.length === 0, `AC4.1: ${k.kind} cây có đủ tầng ${layerNames.join(', ')} và bootstrap dưới ${BC} (thiếu: ${missingLayer.join(', ') || 'không'})`);
    ok(has('src/main.py') && has('pyproject.toml') && has('.importlinter') && has('.env.example'), `AC4.1: ${k.kind} cây có src/main.py, pyproject.toml, .importlinter và .env.example`);
    ok(/\bshared\/[^\n]*tuỳ chọn/.test(tree) && /\bshared\/[^\n]*đáy/.test(tree) && has(`${BC}shared/exception.py`), `AC4.1: ${k.kind} cây gắn nhãn "tuỳ chọn" và "đáy" cho shared và có shared/exception.py`);
    const cfgPkgs = [...new Set([...contract(il, 'config-chi-o-config').matchAll(/myapp\.(\w+)\.config\.\*\*/g)].map((m) => m[1]))];
    const badCfg = cfgPkgs.filter((p) => !nodes.some((n) => n.startsWith(`${BC}${p}/config/`) && n.endsWith('.py')));
    const cfgMd = read(...ARCH, 'cross-cutting', 'configuration.md');
    const settings = cfgMd.match(/`(infrastructure\/config\/settings\.py)`/)?.[1];
    ok(cfgPkgs.length === 1 && badCfg.length === 0 && settings !== undefined && has(`${BC}${settings}`), `AC7.3: ${k.kind} cây đặt config thành thư mục có settings.py ở gói contract cho phép (${cfgPkgs.join(', ')}; thiếu: ${badCfg.join(', ') || 'không'})`);

    // Web, persistence và i18n: đường dẫn lấy từ contract independence.
    const [web, persist] = list(contract(il, 'web-khong-goi-persistence'), 'modules').map((m) => `${BC}${stripPkg(m).replaceAll('.', '/')}/`);
    const need = [...(k.routers ?? ['router.py']).map((r) => `${web}${r}`), `${web}schemas.py`, `${web}mapper.py`, `${web}error_handler.py`, `${web}i18n/`, `${web}i18n/vi.json`, `${web}i18n/en.json`,
      ...(k.persist ?? ['adapter.py', 'models.py', 'mapper.py']).map((p) => `${persist}${p}`), `${BC}domain/exceptions.py`, ...k.special.map((s) => `${BC}${s}`)];
    const noNeed = need.filter((p) => !has(p));
    ok(noNeed.length === 0, `AC8.1: ${k.kind} cây có web (router, schemas, mapper, error_handler, i18n/vi.json, en.json), persistence (adapter, models, mapper), domain/exceptions.py và phần đặc thù (thiếu: ${noNeed.join(', ') || 'không'})`);
    const excMd = read(...ARCH, 'cross-cutting', 'exceptions-i18n.md');
    ok(excMd.includes('`domain/exceptions`') && excMd.includes('`i18n/vi.json`'), 'AC8.1: exceptions-i18n.md vẫn đặt enum key ở domain/exceptions và catalog ở i18n/vi.json (chỗ đặt trong cây bám file đó)');
    ok(tree.split('\n').filter((l) => /dịch|Accept-Language/.test(l)).length === 1 && /error_handler\.py[^\n]*(Accept-Language)/.test(tree), `AC8.1: ${k.kind} error_handler.py là dòng duy nhất trong cây nói tới dịch key theo Accept-Language`);

    // Thư mục test lấy từ khối P-* của test-layout.md; mỗi thư mục có ít nhất một file test_*.py.
    const testLayout = read(...ARCH, 'cross-cutting', 'test-layout.md');
    const testDirs = [...new Set(block(testLayout, k.tl).split('\n').map((l) => (l.split('|')[2] ?? '').match(/^\s*`(tests\/[^`]+)`/)?.[1]).filter(Boolean))];
    const noTestDir = testDirs.filter((d) => !has(d.endsWith('/') ? d : `${d}/`));
    const noTestFile = testDirs.filter((d) => !nodes.some((n) => n.startsWith(d) && /\/test_\w+\.py$/.test(n)));
    ok(testDirs.length === 6 && noTestDir.length === 0 && noTestFile.length === 0, `AC6.1: ${k.kind} cây có đủ ${testDirs.length} thư mục test của khối ${k.tl}, mỗi thư mục có test_*.py (thiếu: ${noTestDir.concat(noTestFile).join(', ') || 'không'})`);

    // Khối lắp ráp: một create_app, không đụng BillingSettings (chưa chạy).
    const wiring = block(t, `${k.up}-WIRING`);
    const wireN = codeLines(wiring);
    ok(wireN > 0 && wireN <= 30 && wiring.includes('def create_app') && wiring.includes('add_exception_handler(DomainError') && !/pydantic_settings|BillingSettings/.test(wiring), `AC9.1: ${k.kind} khối ${k.up}-WIRING 1–30 dòng, có create_app và handler DomainError, không dùng BillingSettings (đếm được ${wireN})`);

    // Bảng "Chiều phụ thuộc": mỗi hàng một tầng; tên tầng ở ô thứ hai chỉ là tầng bên trong nó (kể cả liền kề); bootstrap lắp mọi tầng và nằm ngoài layers.
    const deps = block(t, `${k.up}-DEPS`);
    const cell = (m) => (deps.split('\n').find((l) => l.startsWith(`| \`${m}\` |`)) ?? '').split('|')[2] ?? '';
    const layersIn = (m) => [...layerNames, 'bootstrap'].filter((n) => cell(m).includes(`\`${n}\``));
    const noRow = [...layerNames, 'bootstrap'].filter((m) => cell(m) === '');
    ok(noRow.length === 0, `AC4.1: ${k.kind} bảng Chiều phụ thuộc có hàng cho từng tầng và bootstrap (thiếu: ${noRow.join(', ') || 'không'})`);
    layerNames.forEach((m, i) => {
      const inner = layerNames.slice(i + 1);
      const got = layersIn(m);
      const right = got.every((g) => inner.includes(g)) && (inner.length === 0 ? got.length === 0 : got.includes(inner[0]));
      ok(cell(m) !== '' && right, `AC4.1: ${k.kind} ${m} chỉ phụ thuộc tầng trong nó và gồm tầng liền kề (đang có: ${got.join(',') || 'không'}; cần ⊆ ${inner.join(',') || 'rỗng'})`);
    });
    ok(layerNames.every((n) => layersIn('bootstrap').includes(n)) && /ngoài[^|]*layers/.test(cell('bootstrap')), `AC4.1: ${k.kind} bootstrap lắp đủ mọi tầng và được nói là nằm ngoài contract layers`);
    // Thư viện bị cấm: chỉ hàng của tầng là nguồn của contract mới được nói "không <lib>"; tầng không là nguồn thì phải nói là quy ước.
    const diSources = list(contract(il, 'domain-independent'), 'source_modules').map(stripPkg);
    const banned = (name) => list(contract(il, name), 'forbidden_modules').filter((m) => !m.startsWith('myapp.'));
    for (const [layer, contractName] of [['domain', 'domain-independent'], ['shared', 'shared-doc-lap']]) {
      const libs = banned(contractName);
      const miss = libs.filter((lib) => !new RegExp(`không[^|]*${lib}`).test(cell(layer)));
      ok(libs.length >= 2 && miss.length === 0, `AC4.3: ${k.kind} hàng ${layer} nêu không ${libs.join(', ')} theo contract ${contractName} (thiếu: ${miss.join(', ') || 'không'})`);
    }
    const noSource = ['application'].filter((n) => !diSources.includes(n));
    ok(noSource.every((n) => /quy ước[^|]*(review|contract)|review[^|]*quy ước/.test(cell(n)) && banned('domain-independent').every((lib) => cell(n).includes(lib))), `AC9.2: ${k.kind} hàng application nói fastapi/sqlalchemy là quy ước giữ bằng review vì domain-independent chỉ có ${diSources.join(', ')} làm nguồn`);

    // Contract import-linter: tên trong template phải đúng bộ contract của file nguồn; luật không có trong file chỉ được nói là review.
    const names = [...il.matchAll(/^\[importlinter:contract:([\w-]+)\]/gm)].map((m) => m[1]);
    const arch = section(t, 'Ép ranh giới');
    const row = (n) => arch.split('\n').find((l) => l.startsWith(`| \`${n}\` |`)) ?? '';
    const noName = names.filter((n) => row(n) === '');
    ok(names.length === (k.contracts ?? 6) && noName.length === 0, `AC9.2: ${k.kind} mục import-linter có một hàng bảng cho mỗi contract trong ${k.kind}.importlinter (đếm ${names.length}; thiếu: ${noName.join(', ') || 'không'})`);
    const diRow = row('domain-independent');
    const claimsApp = /`application`/.test(diRow) && !/`application`[^;|]*không phải nguồn/.test(diRow);
    ok(diSources.every((s) => diRow.includes(`\`${s}\``)) && claimsApp === diSources.includes('application'), `AC9.2: ${k.kind} hàng domain-independent nêu đúng nguồn ${diSources.join(', ')} (application chỉ được nói là nguồn khi file có)`);
    ok(['lint-imports', 'PYTHONUTF8=1', 'grep', 'os.environ'].every((s) => arch.includes(s)) && /\[Inference\][^\n]*(import|đồ thị)/.test(arch),
      `AC9.2: ${k.kind} mục import-linter nêu lệnh lint-imports, PYTHONUTF8=1 và giới hạn os.environ (grep, [Inference])`);
    ok(/application[^\n]*(fastapi|sqlalchemy)[^\n]*(review|quy ước)|(review|quy ước)[^\n]*application[^\n]*(fastapi|sqlalchemy)/.test(arch) && /đã chạy[^\n]*application[^\n]*sqlalchemy[^\n]*exit 0/i.test(arch),
      `AC9.2: ${k.kind} nói application import fastapi/sqlalchemy chỉ giữ bằng review (contract không có) và đã chạy ca exit 0`);
    // Nhãn: câu nói việc chưa chạy mang nhãn ngay trong câu; câu nói đã chạy nêu khung ngoài repo.
    const lines = t.split('\n').filter((l) => !/^\|/.test(l));
    const unrun = lines.filter((l) => /chưa chạy/i.test(l));
    const ran = lines.filter((l) => /đã chạy/i.test(l));
    ok(unrun.length >= 1 && unrun.every((l) => /\[(Unverified|Inference)\]/.test(l)), `AC9.1: ${k.kind} câu nói "chưa chạy" đều mang [Unverified]/[Inference] (thiếu nhãn: ${unrun.filter((l) => !/\[(Unverified|Inference)\]/.test(l)).length})`);
    ok(ran.length >= 1 && t.includes('không đi kèm plugin') && ran.every((l) => /khung/.test(l)) && /\[Unverified\][^\n]*pydantic-settings/.test(t) && /\[Unverified\][^\n]*uvicorn/.test(t), `AC9.1: ${k.kind} câu "đã chạy" nêu khung, không đi kèm plugin; pydantic-settings và uvicorn là [Unverified]`);
    ok(!/Testcontainers/.test(t) || lines.filter((l) => /Testcontainers/.test(l)).every((l) => /\[(Unverified|Inference)\]/.test(l)), `AC9.1: ${k.kind} câu nhắc Testcontainers (chưa chạy) mang nhãn`);

    // Mục "Quy ước chung": một dòng cho mỗi file cross-cutting có phần Python; Lombok và Feign là Java nên không có.
    const common = section(t, 'Quy ước chung áp vào cây này');
    const CROSS = [['mapping', ['mapper.py', 'infrastructure']], ['shared-module', ['domain', 'đáy']], ['configuration', ['infrastructure/config', 'bootstrap']], ['exceptions-i18n', ['domain/exceptions', 'i18n/']], ['test-layout', ['tests/unit', 'tests/integration', 'bootstrap']]];
    const badCross = CROSS.filter(([cf, kws]) => {
      const l = common.split('\n').find((x) => x.includes(`](cross-cutting/${cf}.md)`));
      return !(l && exists(...ARCH, 'cross-cutting', `${cf}.md`) && l.replace(/\]\([^)]*\)/, '').length > 60 && kws.every((kw) => l.includes(kw)));
    });
    ok(badCross.length === 0, `AC9.1: ${k.kind} mục "Quy ước chung áp vào cây này" có một dòng cho mỗi file cross-cutting Python, link tồn tại, nêu điều áp vào cây (lệch: ${badCross.map((c) => c[0]).join(', ') || 'không'})`);    ok(!/cross-cutting\/(lombok|feign-contract|README)/.test(t), `AC9.1: ${k.file} không trỏ file cross-cutting chỉ dành cho Java (lombok, feign-contract) hay README chưa có`);

    // Ràng buộc của file ship: link tương đối trỏ file có thật; Related trỏ java cùng kiểu, hai template Python còn lại, python-clean và file rule.
    const dead = [...prose.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)].map((m) => m[1]).filter((l) => !/^https?:/.test(l) && !exists(...ARCH, l));
    ok(dead.length === 0, `AC9.1: ${k.file} không có link tương đối chết (${dead.join(', ') || 'không'})`);
    const related = section(t, 'Related');
    const needRel = (k.rel ?? [k.java, k.other, 'python-hexagonal-cqrs', 'python-clean']).filter((n) => !related.includes(`](${n}.template.md)`));
    ok(needRel.length === 0 && related.includes(`](../structure/rules/python/${k.kind}.importlinter)`), `AC9.1: ${k.file} mục Related trỏ ${k.java}, hai template Python khác và ${k.kind}.importlinter (thiếu: ${needRel.join(', ') || 'không'})`);
    // Mỗi file rule nêu trong template phải có thật.
    const ruleRefs = [...new Set([...t.matchAll(/\b([\w-]+\.importlinter)\b/g)].map((m) => m[1]))];
    const noRule = ruleRefs.filter((r) => !exists(...PYR, r));
    ok(ruleRefs.length >= 1 && noRule.length === 0, `AC9.2: ${k.file} chỉ nêu file .importlinter có thật (${ruleRefs.join(', ')}; thiếu: ${noRule.join(', ') || 'không'})`);
    // Vai trò: một gạch đầu dòng cho mỗi tầng.
    const roles = section(t, 'Vai trò & ranh giới');
    const noRole = [...layerNames, 'bootstrap'].filter((n) => !roles.split('\n').some((l) => l.startsWith(`- **\`${n}\``)));
    ok(noRole.length === 0, `AC4.1: ${k.kind} mục Vai trò có một gạch đầu dòng cho mỗi tầng (thiếu: ${noRole.join(', ') || 'không'})`);
    // Không câu nào nói lint-imports chặn application import fastapi/sqlalchemy mà không kèm review/quy ước (domain-independent không có application làm nguồn).
    const overclaim = t.split('\n').filter((l) => /`application`/.test(l) && /fastapi|sqlalchemy/.test(l) && /lint-imports[^\n]*(chặn|fail)|(chặn|fail)[^\n]*lint-imports/.test(l) && !/review|quy ước|không có/.test(l));
    ok(overclaim.length === 0, `AC9.2: ${k.kind} không câu nào nói lint-imports chặn application import fastapi/sqlalchemy mà thiếu review/quy ước (còn ${overclaim.length} dòng)`);
    ok(!/`inbound`[^\n]*(KHÔNG|không)\**\s+import[^\n]*`outbound`|inbound ?↮ ?outbound|Inbound không gọi thẳng Outbound/i.test(t), `AC9.2: ${k.kind} không nói contract chặn mọi cặp inbound/outbound (chỉ web-khong-goi-persistence)`);

    if (k.kind === 'cqrs') {
      // Chỉ contract command-query-tach-roi nói về command/query; query không import domain.model là quy ước review, không có contract.
      const cqRow = row('command-query-tach-roi');
      ok(/independence/.test(cqRow) && cqRow.includes('application.command') && cqRow.includes('application.query') && /gián tiếp/.test(cqRow), `AC9.2: cqrs hàng command-query-tach-roi nêu independence, application.command, application.query và chuỗi import gián tiếp`);
      const modelLines = t.split('\n').filter((l) => /(`query`|Query handler|application\/query)[^.;\n]*import[^.;\n]*(domain\.model|aggregate)/.test(l));
      ok(modelLines.length >= 1 && modelLines.every((l) => /review|quy ước/.test(l) && !/contract "?Query không đụng/.test(l)), `AC9.2: cqrs câu nói query không import domain.model/aggregate đều ghi review hoặc quy ước (lệch: ${modelLines.filter((l) => !/review|quy ước/.test(l)).length})`);
      ok(/đã chạy[^\n]*`query`[^\n]*domain\.model[^\n]*exit 0/i.test(arch), 'AC9.2: cqrs mục import-linter nêu đã chạy ca query import domain.model vẫn exit 0');
      // Port đọc ở query/ports.py: để chung ports/outbound.py thì command → ports.outbound → query.get_invoice, contract command-query-tach-roi đỏ (đã chạy).
      const wl = tree.split('\n').find((l) => /── outbound\.py/.test(l)) ?? '';
      const rl = tree.split('\n').find((l) => /── ports\.py/.test(l)) ?? '';
      ok(wl.includes('InvoiceWriteRepository') && !wl.includes('InvoiceReadRepository') && rl.includes('InvoiceReadRepository') && /đã chạy/i.test(arch) && /ports\/outbound\.py[^\n]*InvoiceView|InvoiceView[^\n]*ports\/outbound\.py/.test(arch),
        'AC9.2: cqrs cây đặt InvoiceWriteRepository ở ports/outbound.py, InvoiceReadRepository ở query/ports.py và mục import-linter giải thích chuỗi qua ports/outbound.py tới InvoiceView');
      ok(!has(`${BC}infrastructure/outbound/persistence/read/mapper.py`) && /read\/adapter\.py[^\n]*(KHÔNG|không)[^\n]*mapper/i.test(tree + t), 'AC9.1: cqrs phía đọc không có mapper.py riêng, adapter tự dựng InvoiceView từ text()');
    }
  }

  // README cross-cutting: mục lục bảy file và bảng "loại file → thư mục", so hai chiều với tám khối cây.
  {
    const readmePath = [...ARCH, 'cross-cutting', 'README.md'];
    ok(exists(...readmePath), 'AC2.1: cross-cutting/README.md tồn tại');
    if (exists(...readmePath)) {
      const readme = read(...readmePath);
      const cells = (l) => l.split('|').slice(1, -1).map((c) => c.trim());
      const COLS = [['onion-ddd', 'Java', 'java-onion-ddd', 'ONION'], ['onion-ddd', 'Python', 'python-onion-ddd', 'ONION'],
        ['hexagonal-ddd', 'Java', 'java-hexagonal-ddd', 'HEXAGONAL'], ['hexagonal-ddd', 'Python', 'python-hexagonal-ddd', 'HEXAGONAL'],
        ['hexagonal-cqrs', 'Java', 'java-hexagonal-cqrs', 'CQRS'], ['hexagonal-cqrs', 'Python', 'python-hexagonal-cqrs', 'CQRS'],
        ['clean', 'Java', 'java-clean', 'CLEAN'], ['clean', 'Python', 'python-clean', 'CLEAN']];
      const NEED_ROWS = ['aggregate', 'value object', 'domain exception', 'use case', 'port vào', 'port ra', 'controller', 'request dto', 'response dto', 'mapper',
        'entity jpa', 'adapter persistence', 'client ra ngoài', '`*properties`', 'bundle message', 'util dùng chung'];

      const tbl = block(readme, 'FILE-PLACEMENT').split('\n').filter((l) => l.startsWith('|'));
      const head = tbl[0] ? cells(tbl[0]) : [];
      const rows = tbl.slice(2).map(cells);
      ok(tbl[0]?.startsWith('| Loại file |') && /^\|[-| ]+\|$/.test(tbl[1] ?? '') && rows.length >= 16, `AC2.1: bảng có tiêu đề "| Loại file |" và ≥ 16 hàng (đếm được ${rows.length})`);
      ok(head.length === 9 && COLS.every(([a, s], i) => head[i + 1]?.includes(a) && head[i + 1].includes(s)),
        `AC2.1: bảng có đúng 1 cột tên + 8 cột đường dẫn theo thứ tự onion-ddd, hexagonal-ddd, hexagonal-cqrs, clean (Java rồi Python) (đếm được ${head.length} cột)`);
      const missRow = NEED_ROWS.filter((n) => !rows.some((r) => r[0].toLowerCase().includes(n)));
      ok(missRow.length === 0, `AC2.1: bảng có hàng cho 16 loại file bắt buộc (thiếu: ${missRow.join(', ') || 'không'})`);
      const badCell = rows.flatMap((r) => r.length !== 9 ? [`${r[0]} (${r.length} ô)`] : r.slice(1).flatMap((c, i) => /^(—|`[^`]+`(<br>`[^`]+`)*)$/.test(c) ? [] : [`${r[0]} / ${COLS[i][2]}`]));
      ok(badCell.length === 0, `AC2.1: mỗi hàng đủ 9 ô, mỗi ô là \`—\` hoặc đường dẫn trong dấu backtick cách nhau bằng <br> (lệch: ${badCell.join('; ') || 'không'})`);

      // Đường dẫn của nút cây tính từ gói gốc (Java: com/acme/billing/, Python: src/billing/); cây test không tính.
      const treeNodes = (file, id, java) => {
        const nodes = [];
        const stack = [];
        for (const l of block(read(...ARCH, `${file}.template.md`), `${id}-TREE`).split('\n')) {
          const m = l.match(/^((?:│   |    )*)[├└]── (\S+)/);
          if (!m) continue;
          const d = m[1].length / 4;
          stack.length = d;
          stack[d] = m[2];
          nodes.push(stack.join(''));
        }
        const root = java ? /^billing-[\w-]+\/src\/main\/java\/com\/acme\/billing\// : /^src\/billing\//;
        // Một nút như `exception/KeyedException.java` hay `in/web/` chứa thư mục trung gian: tách thành mọi tiền tố thư mục.
        const all = nodes.filter((n) => !/\/src\/test\/|^tests\//.test(n)).map((n) => n.replace(root, '')).filter(Boolean)
          .flatMap((n) => [...n.matchAll(/\//g)].map((m) => n.slice(0, m.index + 1)).concat(n));
        return [...new Set(all)];
      };
      // Đoạn `<tên>` trong ô là ký tự thay cho một đoạn thư mục (tên mẫu như invoice).
      const seg = (s) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/<[^>/]+>/g, '[^/]+')}$`);
      const splitPath = (p) => p.split('/').filter(Boolean);
      const KEY = /^(config|mapper|exceptions?|i18n)$/;

      const trees = COLS.map(([, stack, file, id], i) => ({ col: i, file, nodes: treeNodes(file, id, stack === 'Java') }));
      const pairs = [];
      COLS.forEach(([arch, stack, file], i) => {
        const nodes = trees[i].nodes;
        const paths = rows.flatMap((r) => r.length === 9 && r[i + 1] !== '—' ? [...r[i + 1].matchAll(/`([^`]+)`/g)].map((m) => ({ row: r[0], p: m[1] })) : []);
        const keyNodes = nodes.filter((n) => KEY.test(splitPath(n).at(-1).replace(/\.py$/, '')));
        for (const n of keyNodes) {
          const ns = splitPath(n);
          const covered = paths.some(({ p }) => {
            const ps = splitPath(p);
            return ps.length >= ns.length && (n.endsWith('/') || ps.length === ns.length) && ns.every((s, k) => seg(ps[k]).test(s));
          });
          if (!covered) pairs.push(`${file}: cây có \`${n}\` mà không hàng nào trong bảng nêu`);
        }
        ok(nodes.length > 0 && keyNodes.length > 0, `AC2.2: đọc được cây ${file} (${nodes.length} nút, ${keyNodes.length} nút config/mapper/exception/i18n)`);
      });
      pairs.push(...placementPairs(rows, trees));
      ok(pairs.length === 0, `AC2.2: đường dẫn trong ô và cây khớp hai chiều theo đoạn thư mục nguyên vẹn (lệch: ${pairs.join(' | ') || 'không'})`);

      // Mục lục: một dòng cho mỗi file cross-cutting, link đích đúng file, câu nội dung sau link; lombok nêu điều kiện Spring Boot.
      const toc = section(readme, 'Mục lục');
      const badToc = ['mapping', 'lombok', 'shared-module', 'feign-contract', 'configuration', 'exceptions-i18n', 'test-layout'].filter((f) => {
        const l = toc.split('\n').find((x) => x.includes(`](${f}.md)`)) ?? '';
        const m = l.match(/\[([^\]]+)\]\(([^)]+)\)(.+)$/);
        const desc = m ? m[3].replace(/^:\s*/, '').trim() : '';
        const words = desc.replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(/\s+/).filter(Boolean);
        return !(m && m[2] === `${f}.md` && exists(...ARCH, 'cross-cutting', m[2]) && /[.!?]$/.test(desc) && words.length >= 4);
      });
      ok(badToc.length === 0, `AC2.1/F4: mục lục có một dòng cho mỗi file cross-cutting, link đích đúng tên file và có câu nội dung (lệch: ${badToc.join(', ') || 'không'})`);
      const lomToc = toc.split('\n').find((x) => /\]\(lombok\.md\)/.test(x)) ?? '';
      ok(/lombok\.md/.test(lomToc) && /Spring Boot/.test(lomToc), 'AC2.1/F4: dòng mục lục lombok.md nêu điều kiện chỉ Java/Spring Boot');

      // F4: quy tắc suy module gốc Java theo prefix đường dẫn, và mọi ô Java dùng prefix có quy tắc hoặc đã nêu billing-*.
      const MODULE_RULE = [['domain/', 'billing-domain'], ['application/', 'billing-application'], ['infrastructure/', 'billing-infrastructure'],
        ['inbound/', 'billing-inbound'], ['webapi/', 'billing-web-api'], ['contract/', 'billing-api-contract'], ['shared/', 'billing-shared'],
        ['bootstrap/', 'billing-bootstrap'], ['entity/', 'billing-entity'], ['usecase/', 'billing-usecase'], ['adapter/', 'billing-adapter'], ['framework/', 'billing-framework']];
      const readmeFlat = readme.replace(/\s*\n\s*/g, ' ');
      const ruleMiss = MODULE_RULE.filter(([pre, mod]) => !readmeFlat.includes(`\`${pre}\` → \`${mod}\``));
      ok(ruleMiss.length === 0, `AC2.1/F4: README nêu quy tắc suy module gốc Java theo prefix đường dẫn (thiếu: ${ruleMiss.map(([p]) => p).join(', ') || 'không'})`);
      const javaCols = COLS.map(([, stack], i) => (stack === 'Java' ? i : -1)).filter((i) => i >= 0);
      const badMod = rows.flatMap((r) => (r.length === 9 ? javaCols.flatMap((col) => {
        if (r[col + 1] === '—') return [];
        return [...r[col + 1].matchAll(/`([^`]+)`/g)].map((m) => m[1])
          .filter((p) => !/^billing-/.test(p) && !MODULE_RULE.some(([pre]) => p.startsWith(pre)))
          .map((p) => `${r[0]} / ${p}`);
      }) : []));
      ok(badMod.length === 0, `AC2.1/F4: ô Java trong bảng nêu module gốc hoặc dùng prefix có quy tắc suy module (lệch: ${badMod.join('; ') || 'không'})`);
      // Quyết định đã chốt: bundle i18n không nằm ở bootstrap (Java).
      const TREE_KEY = { 'onion-ddd': 'ONION', 'hexagonal-ddd': 'HEXAGONAL', 'hexagonal-cqrs': 'CQRS', clean: 'CLEAN' };
      const bootI18n = Object.keys(TREE_KEY).filter((k) => {
        const tl = block(read(...ARCH, `java-${k}.template.md`), `${TREE_KEY[k]}-TREE`).split('\n');
        const i = tl.findIndex((l) => /^[├└]── billing-bootstrap\//.test(l));
        if (i < 0) return true;
        const j = tl.findIndex((l, n) => n > i && /^[├└]── /.test(l));
        return tl.slice(i, j < 0 ? tl.length : j).some((l) => /i18n/.test(l));
      });
      ok(bootI18n.length === 0, `AC8.1: cây Java không đặt bundle i18n ở billing-bootstrap (lệch: ${bootI18n.join(', ') || 'không'})`);
      const dead = [...readme.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)].map((m) => m[1]).filter((l) => !/^https?:/.test(l) && !exists(...ARCH, 'cross-cutting', l));
      ok(dead.length === 0, `AC2.1: README không có link tương đối chết (${dead.join(', ') || 'không'})`);
      ok(!/docs\/requests|Task \d|chuẩn hoá template/.test(readme) && readme.trimEnd().split('\n').length <= 150, 'AC2.1: README không nêu request hay số task và không quá 150 dòng');
    }
  }

  // ARD mục 4–10 và principles.md: hàng Clean, hai module mới ở bảng mục 5, hai cách gọi client ở mục 6.2, một mục trỏ cross-cutting/, mục 8 theo phạm vi thật của backend-init.
  {
    const ard = read(...ARCH, 'ARD.md');
    const cellsOf = (l) => l.split('|').slice(1, -1).map((c) => c.trim());
    // Các dòng `|` của một mục phải liền nhau (không có dòng khác chen giữa bảng).
    const tableRun = (sec) => {
      const ls = sec.split('\n');
      const at = ls.map((l, i) => (l.startsWith('|') ? i : -1)).filter((i) => i >= 0);
      return { rows: at.map((i) => ls[i]), contiguous: at.every((v, k) => k === 0 || v === at[k - 1] + 1) };
    };

    const sec4 = section(ard, '4. ');
    const t4 = tableRun(sec4);
    const cleanRows = t4.rows.filter((r) => /\*\*Clean\*\*/.test(r));
    ok(t4.contiguous && t4.rows.every((r) => cellsOf(r).length === 3), 'AC10.3: bảng chọn kiến trúc ở ARD mục 4 là một khối liền, mỗi hàng đủ 3 ô');
    ok(cleanRows.length === 1 && cellsOf(cleanRows[0])[2] === '`<stack>-clean`', 'AC10.3: ARD mục 4 có đúng một hàng Clean và cột Template là `<stack>-clean`');
    ok(!/Clean[^\n]*`<stack>-hexagonal-ddd`|đổi tên tầng/.test(sec4), 'AC10.3: ARD mục 4 không còn ánh xạ Clean về hexagonal-ddd hay "đổi tên tầng"');
    ok(t4.rows.some((r) => /Event Sourcing/.test(r)), 'AC10.3: hàng Event Sourcing nằm trong bảng mục 4, không bị dòng ghi chú cắt đôi');
    ok(!oldRe('Hexagonal/Clean|Hexagonal-Clean').test(ard), `AC10.3: ARD không còn tên cũ ${OLD_ID}, Hexagonal/Clean, Hexagonal-Clean`);
    ok(ard.includes('](java-clean.template.md)') && ard.includes('](python-clean.template.md)'), 'AC10.3: ARD trỏ java-clean và python-clean ở phần đầu');

    const sec5 = section(ard, '5. ');
    ok(/^## 5\. Quy ước module chung \(Onion, Hexagonal, CQRS\)/m.test(ard), 'AC5.2: tiêu đề mục 5 không còn nói "cả ba template" (Clean đặt tên module theo vòng)');
    const t5 = tableRun(sec5.slice(0, sec5.indexOf('Vì sao tách')));
    const modRow = (name) => t5.rows.find((r) => cellsOf(r)[0]?.startsWith(`\`:${name}\``)) ?? '';
    ok(t5.contiguous && ['domain', 'application', 'infrastructure', 'api-contract', 'bootstrap', 'shared', 'feign-client'].every((m) => modRow(m) !== ''), 'AC5.2: bảng module mục 5 có đủ bảy hàng trong một khối liền (thêm shared và feign-client)');
    const sharedRow = cellsOf(modRow('shared'));
    ok(/N4/.test(sharedRow[0] ?? '') && /tuỳ chọn/.test(sharedRow[0] ?? '') && !/`:/.test(sharedRow[2] ?? '') && /Không/.test(sharedRow[2] ?? ''), 'AC5.2: hàng shared gắn "tuỳ chọn" và N4, không phụ thuộc module nào');
    const feignRow = cellsOf(modRow('feign-client'));
    ok(/N4/.test(feignRow[0] ?? '') && /tuỳ chọn/.test(feignRow[0] ?? '') && (feignRow[2] ?? '').includes('`:api-contract`') && (feignRow[2] ?? '').includes('spring-cloud-starter-openfeign') && !/`:(domain|application|infrastructure|shared)`/.test(feignRow[2] ?? ''),
      'AC5.2: hàng feign-client gắn "tuỳ chọn" và N4, chỉ phụ thuộc api-contract và spring-cloud-starter-openfeign');
    // Định nghĩa mapper (be-placement-gate) và nhãn N1–N3 của mục 9 phải còn nguyên.
    const KEEP = [['5. ', '**J1** interface hoặc abstract class có `@org.mapstruct.Mapper`'], ['5. ', '**J2** class viết tay tên `*Mapper`'], ['5. ', '**P1** module Python `mapper.py`'], ['5. ', '*Logic chuyển đổi nằm ngoài mapper*'],
      ['5. ', '`kieuBienChiKhoiTaoTuMapper`'], ['5. ', '`mapperChiDichDuLieu`'], ['9. ', '**N1** aggregate/tài nguyên mới'], ['9. ', '**N2** vai trò mới mà blueprint đã đặt tên thư mục'], ['9. ', '**N3** tách vì lớn']];
    const lostKeep = KEEP.filter(([h, s]) => !section(ard, h).includes(s)).map(([h, s]) => `mục ${h.trim()} ${s}`);
    ok(lostKeep.length === 0, `AC5.2: định nghĩa mapper mục 5 và nhãn N1–N3 mục 9 còn nguyên (mất: ${lostKeep.join('; ') || 'không'})`);
    const n4 = section(ard, '9. ').split('\n').find((l) => l.includes('**N4**')) ?? '';
    ok(/shared/.test(n4) && /feign-client/.test(n4) && /backend-init/.test(n4), 'AC5.2: nhãn N4 ở mục 9 nêu shared và feign-client do backend-init hoặc người chốt dựng');

    const step3 = section(ard, '6.2 ').split('\n').find((l) => l.startsWith('3. ')) ?? '';
    ok(step3.includes('HttpServiceProxyFactory') && /Feign/.test(step3) && /feign-client/.test(step3), 'AC5.2: ARD mục 6.2 bước 3 nêu cả HttpServiceProxyFactory lẫn module Feign `feign-client`');

    const secs = ard.split(/^(?=#{2,4} )/m);
    const withCC = secs.filter((s) => s.includes('cross-cutting/'));
    ok(withCC.length === 1 && /^## /.test(withCC[0]) && withCC[0].includes('](cross-cutting/README.md)'), `AC2.1: ARD có đúng một mục trỏ cross-cutting/ và mục đó link README.md (đếm được ${withCC.length})`);
    const deadArd = [...ard.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)].map((m) => m[1]).filter((l) => !/^https?:/.test(l) && !exists(...ARCH, l));
    ok(deadArd.length === 0, `AC2.1: ARD không có link tương đối chết (${deadArd.join(', ') || 'không'})`);
    const s64 = section(ard, '6.4 ');
    ok(/^### 6\.4 /m.test(ard) && s64.includes('event-contract') && s64.includes('docs/topics.md') && s64.includes('api-contract'),
      'AC3.4: ARD mục 6.4 nêu event-contract, docs/topics.md và quan hệ với api-contract');
    ok(/mỗi app[^\n]*application\.yml/.test(sec5) && /mỗi app[^\n]*test kiến trúc/.test(sec5) && !/application\.yml[^\n]*chỉ ở `bootstrap`/.test(ard),
      'AC1.3: ARD mục 5 nêu nhiều deployable (mỗi app có application.yml và test kiến trúc riêng), không còn "application.yml chỉ ở bootstrap"');

    // Mục 8 và principles.md cùng nói: backend-init dựng khung + hạ tầng kỹ thuật không nghiệp vụ, example use case thuộc backend-implement.
    const INFRA = ['lombok.config', 'application.yml', 'messages_vi', 'surefire', 'failsafe', 'pytest'];
    const principles = read('plugins', 'backend', 'shared', 'principles.md');
    const initAt = principles.indexOf('## Khởi tạo & migration');
    const prInit = initAt < 0 ? '' : principles.slice(initAt).split(/^## /m)[1] ? `## ${principles.slice(initAt).split(/^## /m)[1]}` : '';
    const sec8 = section(ard, '8. ');
    for (const [label, text] of [['ARD mục 8', sec8], ['principles.md mục "Khởi tạo & migration"', prInit]]) {
      const miss = INFRA.filter((s) => !text.includes(s));
      ok(text.includes('`backend-init`') && text.includes('hạ tầng kỹ thuật') && miss.length === 0, `AC11.1: ${label} nêu backend-init dựng khung và hạ tầng kỹ thuật, kèm ${INFRA.join(', ')} (thiếu: ${miss.join(', ') || 'không'})`);
      ok(text.split('\n').some((l) => l.includes('`backend-implement`') && /example/i.test(l)), `AC11.1: ${label} nêu example use case thuộc backend-implement`);
      ok(/không sinh code nghiệp vụ/i.test(text) && !/SINH một example|BIÊN DỊCH\/CHẠY ĐƯỢC|skeleton HẠ TẦNG chạy được/.test(text), `AC11.1: ${label} nói init không sinh code nghiệp vụ, không còn câu cũ "sinh example chạy được"`);
    }
    ok(!/SINH một example|BIÊN DỊCH\/CHẠY ĐƯỢC/.test(ard) && !/^## 8\. Sinh example/m.test(ard), 'AC11.1: ARD không còn câu "SINH một example… BIÊN DỊCH/CHẠY ĐƯỢC" hay tiêu đề mục 8 cũ');
    ok(/\[Unverified\][^\n]*chưa chạy/.test(sec8) && /\[Unverified\][^\n]*chưa chạy/.test(prInit), 'AC11.1: ARD mục 8 và principles.md gắn [Unverified] cho phần hạ tầng kỹ thuật chưa chạy trên project thật');
    // Các skill backend-implement trích hợp đồng slice ở mục 8; không được mất hai câu khoá.
    ok(sec8.includes('Tối giản, không phình') && sec8.includes('Một use case duy nhất, xuyên suốt mọi tầng') && !/lúc init/.test(sec8), 'AC11.1: ARD mục 8 giữ hợp đồng slice mà backend-implement trích, không còn "lúc init"');
    ok(!/Hexagonal-Clean/.test(principles), 'AC10.3: principles.md không còn tên cũ Hexagonal-Clean');
    ok(!/docs\/requests|\bTask \d|chuẩn hoá template/.test(ard) && !/\bTask \d|chuẩn hoá template/.test(principles), 'AC11.1: ARD không nêu request hay số task; principles.md không nêu số task (docs/requests/<...> của project đích vẫn được nêu)');
  }

  // backend-init: tên kiểu mới và ánh xạ kiểu → file rule, hỏi shared/feign-client (ngoại lệ N4 của ARD mục 9), thư mục test, hạ tầng kỹ thuật không nghiệp vụ; trỏ cross-cutting/ thay vì chép bảng.
  {
    const INIT = ['plugins', 'backend', 'skills', 'backend-init'];
    const skill = read(...INIT, 'SKILL.md');
    const ref = read(...INIT, 'references', 'new-project-structure.md');
    const RULES = ['plugins', 'backend', 'templates', 'structure', 'rules'];
    const flat = (s) => s.replace(/\s*\n\s*/g, ' ');
    const sec2 = flat(section(skill, '2. '));
    const sec2b = flat(section(skill, '2b.'));
    const lacks = (text, words) => words.filter((w) => !text.includes(w));

    for (const [name, text] of [['SKILL.md', skill], ['new-project-structure.md', ref]]) {
      ok(!oldRe('Hexagonal/Clean|Hexagonal ?\\+ ?Clean|Clean ?\\+ ?CQRS').test(text), `AC10.3: backend-init/${name} không còn tên cũ ${OLD_ID} hay Hexagonal/Clean`);
      ok(text.includes('cross-cutting/'), `AC11.2: backend-init/${name} trỏ cross-cutting/`);
      ok(!/^\| Loại (file|test) \|/m.test(text), `AC11.2: backend-init/${name} không chép tiêu đề bảng của cross-cutting`);
      ok(!/duyệt diff trước (khi )?commit/i.test(text), `AC11.2: backend-init/${name} không thêm câu "duyệt diff trước commit"`);
      ok(!/\bTask \d|chuẩn hoá template|docs\/requests\/\d/.test(text), `AC11.2: backend-init/${name} không nêu số task hay thư mục request`);
      ok(/không sinh code nghiệp vụ/i.test(text), `AC11.1: backend-init/${name} nói init không sinh code nghiệp vụ`);
      ok(!/(?<!không )sinh example|SINH một example|(example|skeleton)[^.]*chạy được/i.test(flat(text)), `AC11.1: backend-init/${name} không còn câu "sinh example" hay "skeleton chạy được"`);
      ok(/\[Unverified\][^.]*chưa chạy/.test(flat(text)), `AC11.1: backend-init/${name} gắn [Unverified] cho phần hạ tầng kỹ thuật chưa chạy`);
    }
    ok(skill.trimEnd().split('\n').length <= 300, `AC11.2: SKILL.md của backend-init không quá 300 dòng (đếm được ${skill.trimEnd().split('\n').length})`);

    // Bốn kiểu mới + layered ở câu hỏi bước 2; rule của kiểu mới được nêu ngay ở bước 2b.
    const KINDS = ['onion-ddd', 'hexagonal-ddd', 'hexagonal-cqrs', 'clean', 'layered'];
    ok(lacks(sec2, KINDS.map((k) => `\`${k}\``)).length === 0, `AC10.3: bước 2 hỏi đủ năm kiểu bằng tên mới (thiếu: ${lacks(sec2, KINDS.map((k) => `\`${k}\``)).join(', ') || 'không'})`);
    const ruleNeed = ['`clean`', 'CleanArchitectureTest', 'clean.importlinter', '`hexagonal-cqrs`', 'CqrsArchitectureTest', 'cqrs.importlinter'];
    ok(lacks(sec2b, ruleNeed).length === 0, `AC10.3: bước 2b nêu ánh xạ clean và hexagonal-cqrs sang file rule (thiếu: ${lacks(sec2b, ruleNeed).join(', ') || 'không'})`);

    // Bảng kiểu → file rule ở reference: tên file phải có thật trong structure/rules/.
    const mapSec = section(ref, 'Kiểu → file rule');
    const mapRows = mapSec.split('\n').filter((l) => l.startsWith('|'));
    const MAP = { 'onion-ddd': ['OnionArchitectureTest', 'onion'], 'hexagonal-ddd': ['HexagonalArchitectureTest', 'hexagonal'], 'hexagonal-cqrs': ['CqrsArchitectureTest', 'cqrs'], clean: ['CleanArchitectureTest', 'clean'] };
    for (const [kind, [java, py]] of Object.entries(MAP)) {
      const row = mapRows.find((l) => l.startsWith(`| \`${kind}\` |`)) ?? '';
      ok(row.includes(`\`${java}.java\``) && row.includes(`\`${py}.importlinter\``) && exists(...RULES, 'java-spring', `${java}.java`) && exists(...RULES, 'python', `${py}.importlinter`),
        `AC10.3: bảng kiểu → file rule có hàng ${kind} với ${java}.java và ${py}.importlinter, cả hai file tồn tại`);
    }
    ok(/\| `layered` \|[^\n]*không có/.test(mapSec), 'AC10.3: bảng kiểu → file rule ghi layered không có file rule');

    // Hai câu hỏi một dòng và ngoại lệ N4: nêu ở SKILL bước 2b và ở bước 1 của reference.
    ok(/`shared` \(mặc định CÓ\)/.test(sec2b) && /`feign-client` \(mặc định KHÔNG[^)]*\)/.test(sec2b), 'AC4.2: bước 2b hỏi shared (mặc định CÓ) và feign-client (mặc định KHÔNG)');
    ok(/chỉ Java\/Spring/.test(sec2b) && /service khác gọi bằng Feign/.test(sec2b), 'AC5.2: bước 2b nêu feign-client chỉ Java/Spring và chỉ khi BC publish API cho service khác gọi bằng Feign');
    ok(/N4/.test(sec2b) && /ARD\.md` mục 9/.test(sec2b) && /ngoại lệ/.test(sec2b), 'AC4.2: bước 2b ghi dựng shared/feign-client là ngoại lệ của nhãn N4 (ARD.md mục 9)');
    const ptrs = ['cross-cutting/shared-module.md', 'cross-cutting/feign-contract.md'];
    ok(lacks(sec2b, ptrs).length === 0 && ptrs.every((p) => exists(...ARCH, p)), 'AC4.2: bước 2b trỏ shared-module.md và feign-contract.md (file có thật), không chép nội dung');
    const step = (re) => ref.split('\n').find((l) => re.test(l)) ?? '';
    const step1 = step(/^1\. \*\*Điều kiện/);
    ok(/`shared` \(mặc định CÓ\)/.test(step1) && /`feign-client` \(mặc định KHÔNG/.test(step1) && /N4/.test(step1), 'AC4.2: bước Điều kiện của reference hỏi shared, feign-client và nêu N4');
    ok(!/bootstrap khai mọi module/.test(step(/^6\. \*\*Module Maven con/)) && /bootstrap khai các module đúng như bảng/.test(step(/^6\. \*\*Module Maven con/)), 'AC4.2: bước 6 để bootstrap khai module theo bảng "Chiều phụ thuộc", không "mọi module khác"');
    const step10 = step(/^10\. \*\*Chạy test kiến trúc/);
    const rjPath = ['docs', 'requests', '2026-12-30-backend-enrich', 'research', 'rules-java.md'];
    const rj = exists(...rjPath) ? read(...rjPath) : '';
    const rjNotRun = rj === '' || /not_run/.test(rj);
    if (rjNotRun) {
      ok(/\[Unverified\]/.test(step10), 'AC4.1: bước 10 ghi [Unverified] khi research rules-java không có số đo');
    } else {
      ok(['57/57', '23/23', '18/18', '21/21', '19/19'].every((n) => step10.includes(n)) && /KHÔNG có `package-info\.java`/.test(step10) && /có `package-info\.java`/.test(step10)
        && /chưa chứng minh ranh giới/.test(step10) && !/2\/6|5\/8|14\/14/.test(step10),
        'AC4.1: bước 10 dùng số đo khung rỗng thật từ research/rules-java.md (57/57; 23/23, 18/18, 21/21, 19/19), không còn số cũ 2/6, 5/8, 14/14');
    }

    // Thư mục test và cấu hình chạy test (AC6.2): bước 2b trỏ test-layout.md; reference nêu từng thư mục và khối cấu hình.
    const testNeed = ['cross-cutting/test-layout.md', 'src/test/java', '.gitkeep', 'surefire', 'failsafe', '`*Test`', '`*IT`', 'tests/unit', 'tests/integration', 'marker', '--strict-markers'];
    ok(lacks(sec2b, testNeed).length === 0, `AC6.2: bước 2b dựng thư mục test và cấu hình surefire/failsafe/pytest (thiếu: ${lacks(sec2b, testNeed).join(', ') || 'không'})`);
    const stepTest = step(/^\d+\. \*\*Thư mục test/);
    ok(stepTest !== '' && lacks(stepTest, [...testNeed, 'pom.xml', 'pyproject.toml']).length === 0, `AC6.2: bước Thư mục test của reference nêu thư mục, surefire/failsafe, marker pytest (thiếu: ${lacks(stepTest, [...testNeed, 'pom.xml', 'pyproject.toml']).join(', ') || 'không'})`);

    // Hạ tầng kỹ thuật không nghiệp vụ (D9, AC11.1) khớp ARD mục 8.
    const infraNeed = ['lombok.config', 'application.yml', 'lớp nền exception', 'messages_vi', 'MessageSource', 'cross-cutting/lombok.md', 'cross-cutting/configuration.md', 'cross-cutting/exceptions-i18n.md'];
    ok(lacks(sec2b, infraNeed).length === 0, `AC11.1: bước 2b nêu hạ tầng kỹ thuật và trỏ ba file cross-cutting (thiếu: ${lacks(sec2b, infraNeed).join(', ') || 'không'})`);
    ok(infraNeed.filter((p) => p.startsWith('cross-cutting/')).every((p) => exists(...ARCH, p)), 'AC11.1: ba file cross-cutting mà bước 2b trỏ có thật');
    const stepInfra = step(/^\d+\. \*\*Hạ tầng kỹ thuật/);
    const infraRef = [...infraNeed, 'KeyedException', 'DomainError', 'pytest', 'bootstrap'];
    ok(stepInfra !== '' && lacks(stepInfra, infraRef).length === 0, `AC11.1: bước Hạ tầng kỹ thuật của reference nêu lombok.config, application.yml, lớp nền exception, bundle, MessageSource cho Java và Python (thiếu: ${lacks(stepInfra, infraRef).join(', ') || 'không'})`);
    ok(/không sinh code nghiệp vụ/i.test(stepInfra) && /không sinh example/i.test(stepInfra), 'AC11.1: bước Hạ tầng kỹ thuật nói rõ không sinh code nghiệp vụ và không sinh example');
    ok(flat(skill).split(/(?<=\.)\s/).some((s) => s.includes('`backend-implement`') && /example/i.test(s)), 'AC11.1: SKILL nêu example use case thuộc backend-implement');

    // Không file nào dưới skills/ của backend chép tiêu đề bảng cross-cutting (chống chép lặp).
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
    const copied = walk(path.join(REPO_ROOT, 'plugins', 'backend', 'skills')).filter((f) => f.endsWith('.md') && /^\| Loại (file|test) \|/m.test(fs.readFileSync(f, 'utf8')));
    ok(copied.length === 0, `AC11.2: không file .md nào dưới plugins/backend/skills/ chứa tiêu đề bảng của cross-cutting (còn: ${copied.map((f) => path.relative(REPO_ROOT, f)).join(', ') || 'không'})`);

    // Chép rule: thêm CrossCuttingArchitectureTest cho Java; contract cross-cutting Python đã nằm sẵn trong từng file.
    const stepRules = step(/^\d+\. \*\*Chép rule/);
    ok(stepRules.includes('CrossCuttingArchitectureTest') && /xoá contract `shared-doc-lap`/.test(stepRules) && exists(...RULES, 'java-spring', 'CrossCuttingArchitectureTest.java'), 'AC10.3: bước Chép rule nêu CrossCuttingArchitectureTest (Java) và contract shared-doc-lap (Python, bỏ khi không có shared)');
    ok(/exceptionPhaiCoKey/.test(stepRules) && /Java không chọn `shared`/.test(stepRules), 'AC4.2: bước Chép rule nêu nhánh Java không chọn shared và rule exceptionPhaiCoKey');
    ok(/maven-failsafe-plugin`[^.;]*chạy `\*IT`/.test(stepTest) && /maven-surefire-plugin`[^.;]*chạy `\*Test`/.test(stepTest), 'AC6.2: bước Thư mục test gắn failsafe với `*IT` và surefire với `*Test`');
    ok(/surefire \(`\*Test`\)/.test(sec2b) && /failsafe \(`\*IT`\)/.test(sec2b), 'AC6.2: bước 2b gắn surefire với `*Test` và failsafe với `*IT`');
    ok(!/không phải ngoại lệ/i.test(sec2b + step1), 'AC4.2: SKILL và reference không phủ định ngoại lệ N4');
  }

  // backend-implement: tên kiểu mới và ánh xạ kiểu → blueprint, trỏ cross-cutting/ thay vì chép bảng, dòng checklist cấu hình/Lombok/exception/test/mapper,
  // làm rõ "KHÔNG externalize" chỉ cấm chuyển sang Consul/Vault, và câu import-linter đúng theo contract (domain-independent không có application làm nguồn).
  {
    const IMPL = ['plugins', 'backend', 'skills', 'backend-implement'];
    const FILES = { 'SKILL.md': read(...IMPL, 'SKILL.md'), 'slice-workflow.md': read(...IMPL, 'references', 'slice-workflow.md'),
      'use-case-intake.md': read(...IMPL, 'references', 'use-case-intake.md'), 'checklist.md': read(...IMPL, 'references', 'checklist.md') };
    const skill = FILES['SKILL.md'];
    const slice = FILES['slice-workflow.md'];
    const intake = FILES['use-case-intake.md'];
    const checklist = FILES['checklist.md'];
    const flat = (s) => s.replace(/\s*\n\s*/g, ' ');
    const lacks = (text, words) => words.filter((w) => !text.includes(w));
    // Một mục `- [ ]` của checklist (kể cả dòng nối tiếp) chứa `needle`, trải phẳng; '' khi thiếu.
    const item = (needle) => flat(checklist.split(/\n(?=- \[ \] )/).find((b) => b.includes(needle)) ?? '');
    const items = (needle) => checklist.split(/\n(?=- \[ \] )/).filter((b) => b.includes(needle));
    // Mỗi dòng nói "KHÔNG externalize config/secret" phải kèm "sang Consul/Vault" và, trong ngoặc ngay sau, tên skill migrate và lớp `*Properties`.
    const EXT = /KHÔNG externalize config\/secret[^()]*Consul\/Vault[^()]*\([^)]*`backend-migrate-vault-consul`[^)]*`\*Properties`[^)]*vẫn dùng bình thường\)/g;

    for (const [name, text] of Object.entries(FILES)) {
      ok(!oldRe('Hexagonal/Clean|Hexagonal ?\\+ ?Clean|Hexagonal-Clean|Clean ?\\+ ?CQRS').test(text), `AC10.3: backend-implement/${name} không còn tên cũ ${OLD_ID} hay Hexagonal/Clean`);
      ok(!/^\| Loại (file|test) \|/m.test(text), `AC11.2: backend-implement/${name} không chép tiêu đề bảng của cross-cutting`);
      ok(!/duyệt diff trước (khi )?commit/i.test(text) && !/\bTask \d|chuẩn hoá template|docs\/requests\/\d/.test(text), `AC11.2: backend-implement/${name} không thêm câu "duyệt diff trước commit" và không nêu số task hay thư mục request`);
      const dead = [...text.matchAll(/cross-cutting\/([\w-]+\.md)/g)].map((m) => m[1]).filter((f) => !exists(...ARCH, 'cross-cutting', f));
      ok(dead.length === 0, `AC11.2: backend-implement/${name} chỉ trỏ file cross-cutting có thật (chết: ${dead.join(', ') || 'không'})`);
      ok(!/externalize config\/secret(?!\*{0,2} sang Consul\/Vault)/i.test(text), `AC7.4: backend-implement/${name} không nói "externalize config/secret" mà thiếu "sang Consul/Vault"`);
      const nKhong = (text.match(/KHÔNG externalize config\/secret/g) || []).length;
      ok(nKhong === (flat(text).match(EXT) || []).length, `AC7.4: backend-implement/${name} mọi dòng "KHÔNG externalize config/secret" nêu Consul/Vault, backend-migrate-vault-consul và \`*Properties\` vẫn đúng (${nKhong} dòng)`);
    }
    ok((flat(skill).match(EXT) || []).length === 1 && (flat(checklist).match(EXT) || []).length === 1, 'AC7.4: SKILL và checklist đều có dòng "KHÔNG externalize config/secret" đã làm rõ');
    ok(!/@Transactional[^.]*Gateway implementation|Gateway implementation[^.]*@Transactional/.test(flat(skill) + flat(checklist) + flat(FILES['references/slice-workflow.md'] ?? '')), 'AC9.2: backend-implement không dẫn Clean Java đặt @Transactional ở Gateway implementation (java-clean.template.md chỉ gắn [Inference], mâu thuẫn rule "ở use-case, không ở adapter")');

    // Tên kiểu mới ở SKILL (bước 0 liệt kê, bước 4 ánh xạ vị trí port) và slice-workflow (tập `<kiểu>`, nhánh Query, vị trí port).
    const s0 = section(skill, '0.');
    const s2 = section(skill, '2.');
    const s4 = flat(section(skill, '4.'));
    const s5 = section(skill, '5.');
    ok(/`architecture\.md`[^)]*\*\*onion-ddd \/ hexagonal-ddd \/ hexagonal-cqrs \/ clean \/ layered\*\*/.test(flat(s0)), 'AC10.3: SKILL bước 0 liệt kê kiểu onion-ddd / hexagonal-ddd / hexagonal-cqrs / clean / layered');
    ok(/driven port đúng chỗ theo kiểu:\*\* Onion → `domain\/repository`; Hexagonal \(DDD, CQRS\) → `application\/port\(s\)\/out\(bound\)`; Clean → `usecase\/port\/out`/.test(s4), 'AC10.3: SKILL bước 4 đặt driven port: Onion ở domain/repository, Hexagonal ở application/port(s)/out(bound), Clean ở usecase/port/out');
    ok(/`<kiểu>` ∈ \{`onion-ddd`, `hexagonal-ddd`, `hexagonal-cqrs`, `clean`\}/.test(flat(slice)), 'AC10.3: slice-workflow nêu tập `<kiểu>` gồm onion-ddd, hexagonal-ddd, hexagonal-cqrs, clean');
    ok(/Nhánh Query \(CQRS\)[^]*?`<stack>-hexagonal-cqrs`; Clean không có nhánh Query riêng/.test(flat(slice)), 'AC10.3: slice-workflow nhánh Query trỏ `<stack>-hexagonal-cqrs` và nói Clean không có nhánh Query riêng');
    ok(/template `<stack>-hexagonal-cqrs`/.test(flat(intake)) && /không có CQRS \(Onion, Hexagonal \+ DDD, Clean\)/.test(flat(intake)), 'AC10.3: use-case-intake trỏ `<stack>-hexagonal-cqrs` và nói Onion, Hexagonal + DDD, Clean không có CQRS');
    const ports = section(slice, 'Đặt driven port đúng chỗ theo kiểu').split(/\n(?=- )/);
    const portOf = (name) => flat(ports.find((b) => b.startsWith(`- **${name}`)) ?? '');
    ok(/`application\/port\/out`/.test(portOf('Hexagonal')) && /Hexagonal \+ CQRS/.test(portOf('Hexagonal')) && !/Clean|usecase/.test(portOf('Hexagonal')), 'AC10.3: slice-workflow bullet Hexagonal (DDD, CQRS) đặt driven port ở application/port/out');
    ok(/`usecase\/port\/out`/.test(portOf('Clean')) && /Gateway/.test(portOf('Clean')) && /`usecase\/port\/in`/.test(portOf('Clean')) && !/`application\//.test(portOf('Clean')), 'AC10.3: slice-workflow bullet Clean đặt Gateway ở usecase/port/out và Input Boundary ở usecase/port/in');

    // Lượt đầu tiên của project chưa có slice là example use case xuyên tầng (hợp đồng ở ARD mục 8).
    for (const [name, text] of [['SKILL.md bước 2', s2], ['slice-workflow.md', slice]]) {
      const sent = flat(text).split(/(?<=\.)\s+/).find((x) => /example use case/.test(x)) ?? '';
      ok(/đầu tiên/.test(sent) && /ARD\.md\]\([^)]*\) mục 8/.test(sent) && /domain THẬT/.test(sent) && /`billing`/.test(sent), `AC11.2: ${name} nói lượt đầu là example use case xuyên tầng theo ARD mục 8, sinh theo domain THẬT, không dùng billing của blueprint`);
    }

    // SKILL trỏ file cross-cutting đúng bước: mục lục ở bước 0; mapper, cấu hình, exception, Lombok, test ở bước 4; shared và Feign (nhãn N4) ở bước 5.
    const need = (step, files) => files.filter((f) => !step.includes(`](architecture/cross-cutting/${f}.md)`));
    ok(need(s0, ['README']).length === 0, `AC11.2: SKILL bước 0 trỏ cross-cutting/README.md (thiếu: ${need(s0, ['README']).join(', ') || 'không'})`);
    ok(need(s4, ['mapping', 'configuration', 'exceptions-i18n', 'lombok', 'test-layout']).length === 0, `AC6.3: SKILL bước 4 trỏ mapping, configuration, exceptions-i18n, lombok, test-layout (thiếu: ${need(s4, ['mapping', 'configuration', 'exceptions-i18n', 'lombok', 'test-layout']).join(', ') || 'không'})`);
    ok(need(flat(s5), ['shared-module', 'feign-contract']).length === 0 && /N4/.test(flat(s5)), 'AC11.2: SKILL bước 5 trỏ shared-module.md và feign-contract.md và nêu nhãn N4');
    ok(/\[lombok\.md\]\([^)]*\) \(chỉ Java\/Spring Boot\)/.test(s4), 'AC11.2: SKILL bước 4 gắn "(chỉ Java/Spring Boot)" ngay sau link lombok.md');
    const cc = flat(section(slice, 'Quy ước cắt ngang'));
    const ccMiss = [['configuration', '`*Properties`'], ['exceptions-i18n', 'key'], ['lombok', '`@Data`'], ['test-layout', '`*IT`'], ['shared-module', 'N4'], ['feign-contract', 'feign-client'], ['mapping', 'MapStruct']]
      .filter(([f, kw]) => !new RegExp(`\\]\\(\\.\\./architecture/cross-cutting/${f}\\.md\\)[^\\[]*${kw.replace(/[*`$]/g, '\\$&')}`).test(cc));
    ok(ccMiss.length === 0, `AC11.2: slice-workflow có mục "Quy ước cắt ngang" trỏ từng file cross-cutting kèm điều áp vào slice (thiếu: ${ccMiss.map((c) => c[0]).join(', ') || 'không'})`);
    ok(/mapping\.md/.test(section(slice, 'Map ở biên')) && !/mapper thủ công/.test(slice), 'AC11.2: slice-workflow mục Map ở biên trỏ mapping.md và không còn "mapper thủ công" (Java dùng MapStruct)');

    // Checklist: năm dòng mới (mapper gộp vào dòng sẵn có, không nhân đôi), mỗi dòng trỏ file chủ đề và nêu điều cần kiểm.
    const cfg = item('configuration.md');
    ok(/Cấu hình chỉ qua lớp `\*Properties`\/`Settings`/.test(cfg) && lacks(cfg, ['`@Value`', '`os.environ`', 'constructor']).length === 0 && cfg.includes('](../architecture/cross-cutting/configuration.md)'), 'AC7.4: checklist có dòng "Cấu hình chỉ qua lớp `*Properties`/`Settings`" trỏ configuration.md, lõi không đọc @Value/os.environ');
    const lom = item('lombok.md');
    ok(lom.includes('](../architecture/cross-cutting/lombok.md)') && lacks(lom, ['`@Data`', '`@Setter`', 'Spring Boot']).length === 0, 'AC11.2: checklist có dòng Lombok trỏ lombok.md, nêu @Data/@Setter và chỉ áp Java/Spring Boot');
    const exc = item('exceptions-i18n.md');
    ok(exc.includes('](../architecture/cross-cutting/exceptions-i18n.md)') && lacks(exc, ['`KeyedException`', '`DomainError`', '`vi`', '`en`']).length === 0, 'AC11.2: checklist có dòng exception mang key trỏ exceptions-i18n.md, nêu KeyedException, DomainError và bundle vi/en');
    const tst = item('test-layout.md');
    ok(tst.includes('](../architecture/cross-cutting/test-layout.md)') && lacks(tst, ['`*Test`', '`*IT`', 'marker']).length === 0, 'AC6.3: checklist có dòng đặt test theo test-layout.md, nêu *Test, *IT và marker pytest');
    const mp = items('MapStruct');
    ok(mp.length === 1 && flat(mp[0]).includes('](../architecture/cross-cutting/mapping.md)') && /ACL/.test(mp[0]) && /map tay/.test(mp[0]), `AC11.2: checklist có đúng một dòng mapper (MapStruct), trỏ mapping.md, ACL map tay (đếm được ${mp.length})`);

    // Câu import-linter: contract domain-independent chỉ có `domain` (Clean: entity, usecase) làm nguồn; application ở ba kiểu còn lại chỉ giữ bằng review.
    const bound = item('Ranh giới xanh');
    const sents = bound.split(/(?<=\.)\s+/);
    const diS = sents.find((x) => x.includes('`domain-independent`')) ?? '';
    ok(/`domain-independent` chặn `domain` \(Clean: `entity`, `usecase`\) import/.test(diS) && /`application`/.test(diS) && /không bị chặn/.test(diS) && /review/.test(diS) && /`entity`/.test(diS) && /`usecase`/.test(diS) && /`fastapi`\/`sqlalchemy`/.test(diS), 'AC9.2: checklist nói domain-independent chặn fastapi/sqlalchemy ở domain (Clean: entity, usecase), application ở ba kiểu còn lại không bị chặn, chỉ giữ bằng review');
    ok(!/`domain`\/`application` KHÔNG `import fastapi`/.test(bound) && !/contract `forbidden` inbound/.test(bound), 'AC9.2: checklist không còn câu sai "domain/application KHÔNG import fastapi/sqlalchemy" do lint-imports ép, hay "forbidden inbound → outbound"');
    const wgS = sents.find((x) => x.includes('`web-khong-goi-persistence`')) ?? '';
    ok(/không phải mọi cặp/.test(wgS) && /inbound/.test(wgS) && /outbound/.test(wgS), 'AC9.2: checklist nói web-khong-goi-persistence chỉ chặn web ↔ persistence, không phải mọi cặp inbound/outbound');
    const unv = sents.find((x) => x.includes('[Unverified]')) ?? '';
    ok(/project thật/.test(unv) && /khung/.test(unv), 'AC9.1: checklist gắn [Unverified] cho câu import-linter mới chạy trên khung ngoài repo, chưa chạy trên project thật');
    ok(/\*\*ArchUnit\*\*/.test(bound) && /`lint-imports`/.test(bound), 'AC9.2: checklist mục Ranh giới xanh vẫn nêu ArchUnit (Java) và lint-imports (Python)');
  }

  // backend-migrate-architecture: đích gồm onion-ddd, hexagonal-ddd, hexagonal-cqrs, clean, layered; bỏ tên cũ; ánh xạ đích → file rule khớp bảng của backend-init;
  // description ≤ 500 ký tự và còn "Không dùng khi → backend-init"; heuristic có mục Clean khớp template; routing có positive "áp clean architecture".
  {
    const MIG = ['plugins', 'backend', 'skills', 'backend-migrate-architecture'];
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
    const files = walk(path.join(REPO_ROOT, ...MIG)).filter((f) => f.endsWith('.md'));
    const flat = (s) => s.replace(/\s*\n\s*/g, ' ');
    const skill = read(...MIG, 'SKILL.md');
    const heur = read(...MIG, 'references', 'migration-heuristic.md');
    const RULES = ['plugins', 'backend', 'templates', 'structure', 'rules'];

    for (const f of files) {
      const text = fs.readFileSync(f, 'utf8');
      const name = path.relative(path.join(REPO_ROOT, ...MIG), f).replace(/\\/g, '/');
      ok(!oldRe('Hexagonal/Clean|Hexagonal ?\\+ ?Clean|Hexagonal-Clean|Clean ?\\+ ?CQRS|(?<!\\d)4 (kiểu|chuẩn)').test(text), `AC10.3: backend-migrate-architecture/${name} không còn tên cũ ${OLD_ID}, Hexagonal/Clean hay đếm "4 kiểu"`);
      ok(!/^\| Loại (file|test) \|/m.test(text), `AC11.2: backend-migrate-architecture/${name} không chép tiêu đề bảng của cross-cutting`);
      ok(!/\bTask \d|chuẩn hoá template|docs\/requests\/\d/.test(text), `AC11.2: backend-migrate-architecture/${name} không nêu số task hay thư mục request`);
      const dead = [...text.matchAll(/cross-cutting\/([\w-]+\.md)/g)].map((m) => m[1]).filter((x) => !exists(...ARCH, 'cross-cutting', x));
      ok(dead.length === 0, `AC11.2: backend-migrate-architecture/${name} chỉ trỏ file cross-cutting có thật (chết: ${dead.join(', ') || 'không'})`);
    }
    ok(/\]\(\.\.\/architecture\/cross-cutting\/mapping\.md\)/.test(heur) && /architecture\/cross-cutting\/README\.md/.test(skill), 'AC11.2: skill trỏ cross-cutting/README.md (mục lục) và heuristic trỏ mapping.md ở dòng mapper');
    ok(/nhãn N4[^.]*`ARD\.md` mục 9/.test(flat(skill)) && /`shared`\/`feign-client`[^.]*người dùng yêu cầu thêm lúc chốt cây ở bước 3b/.test(flat(skill)), 'AC4.2: skill nói module shared/feign-client chỉ có khi người dùng yêu cầu thêm lúc chốt cây ở bước 3b (nhãn N4, ARD.md mục 9)');

    // description: danh sách đích, ≤ 500 ký tự, giữ "Không dùng khi … → backend-init".
    const descLine = skill.split('\n').find((l) => l.startsWith('description: ')) ?? '';
    const desc = descLine ? JSON.parse(descLine.slice('description: '.length)) : '';
    ok(desc.length > 0 && desc.length <= 500, `AC10.3: description của backend-migrate-architecture ≤ 500 ký tự (đếm được ${desc.length})`);
    ok(/kiến trúc đích \(onion-ddd, hexagonal-ddd, hexagonal-cqrs, clean, layered\)/.test(desc), 'AC10.3: description liệt kê đích onion-ddd, hexagonal-ddd, hexagonal-cqrs, clean, layered');
    ok(/Không dùng khi[^→]*→ backend-init\.$/.test(desc) && /"áp clean architecture"/.test(desc), 'AC11.4: description giữ "Không dùng khi … → backend-init" và cụm trigger "áp clean architecture"');

    // Bước 3 liệt kê năm kiểu; Clean là template riêng bốn vòng, không có biến thể CQRS.
    const KINDS = ['onion-ddd', 'hexagonal-ddd', 'hexagonal-cqrs', 'clean', 'layered'];
    const s3 = flat(section(skill, '3. '));
    const miss3 = KINDS.filter((k) => !s3.includes(`\`${k}\``));
    ok(miss3.length === 0, `AC10.3: bước 3 trình bày đủ năm kiểu bằng tên mới (thiếu: ${miss3.join(', ') || 'không'})`);
    ok(/`clean` là template riêng \(bốn vòng `entity`\/`usecase`\/`adapter`\/`framework`\), không quy về Hexagonal và không có biến thể CQRS/.test(s3), 'AC10.3: bước 3 nói clean là template riêng bốn vòng, không có biến thể CQRS');
    ok(/`hexagonal-cqrs` \(Hexagonal \+ CQRS\)/.test(s3), 'AC10.3: bước 3 gọi hexagonal-cqrs là Hexagonal + CQRS');

    // Bước 8: mỗi kiểu → file rule, khớp từng hàng của bảng ở backend-init và file có thật.
    const s8 = flat(section(skill, '8. '));
    const initRef = read('plugins', 'backend', 'skills', 'backend-init', 'references', 'new-project-structure.md');
    const initRows = section(initRef, 'Kiểu → file rule').split('\n').filter((l) => l.startsWith('| `'));
    const pairs = initRows.map((l) => ({ kind: l.match(/^\| `([^`]+)`/)[1], java: l.match(/`(\w+ArchitectureTest\.java)`/)?.[1], py: l.match(/`([\w.]+\.importlinter)`/)?.[1] })).filter((p) => p.java);
    ok(pairs.length === 4, `AC10.3: bảng kiểu → file rule của backend-init có bốn hàng có file rule (đếm được ${pairs.length})`);
    for (const { kind, java, py } of pairs) {
      ok(s8.includes(`\`${kind}\` → \`${java}\``) && exists(...RULES, 'java-spring', java), `AC10.3: bước 8 ghi \`${kind}\` → \`${java}\` đúng bảng của backend-init, file có thật`);
      ok(s8.includes(`\`${kind}\` → \`${py}\``) && exists(...RULES, 'python', py), `AC10.3: bước 8 ghi \`${kind}\` → \`${py}\` đúng bảng của backend-init, file có thật`);
    }
    ok(/`clean` → `CleanArchitectureTest\.java`/.test(s8) && /`clean` → `clean\.importlinter`/.test(s8) && /`hexagonal-cqrs` → `CqrsArchitectureTest\.java`/.test(s8) && /`hexagonal-cqrs` → `cqrs\.importlinter`/.test(s8), 'AC10.3: bước 8 ghi cặp clean và hexagonal-cqrs sang file rule mới');
    ok(s8.includes('backend-init') && s8.includes('references/new-project-structure.md') && !/^\| Kiểu/m.test(skill), 'AC11.2: bước 8 trỏ bảng đầy đủ của backend-init thay vì chép bảng');
    const readme = flat(read(...MIG, 'README.md'));
    ok(/\(`onion-ddd`, `hexagonal-ddd`, `hexagonal-cqrs`, `clean`, `layered`\)/.test(readme), 'AC10.3: README liệt kê đích onion-ddd, hexagonal-ddd, hexagonal-cqrs, clean, layered');
    ok(/kiểu `clean` dùng `CleanArchitectureTest\.java` và `clean\.importlinter`/.test(readme) && /kiểu `hexagonal-cqrs` dùng `CqrsArchitectureTest\.java` và `cqrs\.importlinter`/.test(readme), 'AC10.3: README nêu file rule của clean và hexagonal-cqrs');

    // Heuristic: dòng nhận diện Clean và mục B5 đọc theo từng hàng; đường dẫn khớp hai template Clean.
    ok(/\| Có tầng `entity`\/`usecase`\/`adapter`\/`framework`[^|]*\| Clean \(`clean`\)\. \[Inference\]/.test(heur), 'AC10.3: bảng nhận diện có dòng Clean (clean) gắn [Inference] cho tín hiệu rút từ tên template');
    ok(/CQRS \(`hexagonal-cqrs`: overlay trên Hexagonal[^|]*Clean không có biến thể CQRS/.test(heur), 'AC10.3: dòng CQRS của bảng nhận diện là hexagonal-cqrs, overlay trên Hexagonal, Clean không có biến thể CQRS');
    const b5 = section(heur, 'B5.');
    const javaClean = read(...ARCH, 'java-clean.template.md');
    const pyClean = read(...ARCH, 'python-clean.template.md');
    const b5Rows = b5.split('\n').filter((l) => l.startsWith('| ')).slice(1).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
    ok(b5Rows.length === 9 && b5Rows.every((r) => r.length === 4), `AC10.3: mục B5 có bảng 9 hàng, mỗi hàng đủ 4 ô (đếm được ${b5Rows.length})`);
    const ticks = (cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    // Java: đoạn cuối của đường dẫn phải xuất hiện trong template java-clean dưới dạng a/b, a.b hoặc b/.
    const javaOk = (p) => { const s = p.split('/'); const [a, b] = [s.at(-2), s.at(-1)]; return javaClean.includes(b) && (s.length === 1 || javaClean.includes(`${a}/${b}`) || javaClean.includes(`${a}.${b}`) || javaClean.includes(`${b}/`)); };
    const pyOk = (p) => pyClean.includes(p.replace(/\/$/, '').split('/').at(-1));
    const badJava = b5Rows.flatMap((r) => ticks(r[1]).filter((p) => !javaOk(p)));
    const badPy = b5Rows.flatMap((r) => ticks(r[2]).filter((p) => !pyOk(p)));
    ok(b5Rows.length > 0 && badJava.length === 0 && badPy.length === 0, `AC10.3: đường dẫn Java và Python của B5 đều có trong template java-clean/python-clean (lệch: ${[...badJava, ...badPy].join(', ') || 'không'})`);
    const row = (key) => b5Rows.find((r) => r[0].startsWith(key)) ?? ['', '', '', ''];
    ok(ticks(row('Interface cửa vào')[1]).join() === 'usecase/port/in' && ticks(row('Interface cửa ra')[1]).join() === 'usecase/port/out' && ticks(row('Interface lưu trữ')[1]).join() === 'usecase/port/out', 'AC10.3: B5 đặt Input Boundary ở usecase/port/in, Output Boundary và Gateway ở usecase/port/out');
    ok(ticks(row('Controller')[1]).join() === 'adapter/in/web' && ticks(row('Presenter')[1]).join() === 'adapter/in/presenter,adapter/in/web/view' && ticks(row('Impl Gateway')[1]).join() === 'adapter/out/persistence', 'AC10.3: B5 đặt controller ở adapter/in/web, Presenter ở adapter/in/presenter, ViewModel ở adapter/in/web/view, persistence ở adapter/out/persistence');
    ok(ticks(row('Interface cửa vào')[2]).join() === 'usecase/port/input_boundary.py' && ticks(row('Interface cửa ra')[2]).join() === 'usecase/port/output_boundary.py' && ticks(row('Interface lưu trữ')[2]).join() === 'usecase/port/gateway.py' && ticks(row('Presenter')[2]).join() === 'adapter/web/presenter.py,adapter/web/view_model.py', 'AC10.3: B5 cột Python ghi đường dẫn đầy đủ: ba file Boundary/Gateway ở usecase/port, presenter và view_model ở adapter/web');
    ok(/^### B4\.[^\n]*`hexagonal-cqrs`/m.test(heur) && !/^### B4\.[^\n]*`clean`/m.test(heur), 'AC10.3: tiêu đề B4 (CQRS) chỉ áp cho hexagonal-cqrs, không áp cho clean');
    ok(/Clean: `entity`\/`usecase` không phụ thuộc `adapter`\/`framework`/.test(s8), 'AC10.3: bước 8 nói lõi Clean (entity, usecase) không phụ thuộc adapter, framework');
    ok(ticks(row('Aggregate')[1]).join() === 'entity' && ticks(row('Điều phối')[1]).join() === 'usecase/interactor' && ticks(row('Cấu hình')[1]).join() === 'framework,bootstrap', 'AC10.3: B5 đặt aggregate ở entity, Interactor ở usecase/interactor, cấu hình ở framework và bootstrap');
    ok(!/Port/.test(row('Interface lưu trữ')[1] + row('Interface lưu trữ')[2]) && /Gateway \(không đặt tên `\*Port`\)/.test(row('Interface lưu trữ')[3]), 'AC9.1: B5 gọi interface lưu trữ là Gateway, không đặt tên *Port');
    ok(/\[Inference\] Controller[^]*?`clean`[^]*?characterization test/.test(b5) && /\[Unverified\][^\n]*chỗ đặt đúng[^\n]*`clean`/.test(flat(b5)), 'AC10.3: B5 gắn [Inference] cho việc tách Input Boundary + Presenter và [Unverified] cho chỗ domain service/specification/event');
    ok(/`CleanArchitectureTest`/.test(b5) && javaClean.includes('..adapter.in..') && javaClean.includes('..adapter.out..'), 'AC10.3: B5 nói ranh giới in/out do CleanArchitectureTest ép, template java-clean có hai pattern ..adapter.in.. và ..adapter.out..');

    // Routing: giữ mọi mẫu cũ, thêm ≥ 1 positive "áp clean architecture".
    const routing = JSON.parse(read('test', 'routing', 'backend-migrate-architecture.json'));
    ok(routing.positive.length >= 7 && routing.negative.length >= 4, `AC11.4: routing giữ 6 positive và 4 negative cũ, thêm positive mới (đếm được ${routing.positive.length}/${routing.negative.length})`);
    ok(routing.positive.some((p) => /^Áp clean architecture/.test(p)), 'AC11.4: routing có positive "Áp clean architecture …"');
  }

  // backend-testing, backend-code-review, backend-api-contract, backend-refactor: trỏ đúng file cross-cutting ở đúng mục, review-dimensions thêm ba hạng mục soát SAU Trục 2 cũ
  // (config qua *Properties/Settings, exception mang key, util tĩnh ở shared; claim công cụ khớp rule thật), review-output-template dùng tên kiểu mới,
  // lệnh pytest của backend-testing khớp marker của test-layout, description cả bốn skill không đổi (routing đang đúng ngưỡng).
  {
    const { createHash } = await import('node:crypto');
    const sha1 = (s) => createHash('sha1').update(s).digest('hex');
    const flat = (s) => s.replace(/\s*\n\s*/g, ' ');
    const SK = ['plugins', 'backend', 'skills'];
    const CCDIR = [...ARCH, 'cross-cutting'];
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
    const OLD_NAME = oldRe('Hexagonal/Clean|Hexagonal ?\\+ ?Clean|Hexagonal-Clean|Clean ?\\+ ?CQRS');
    const DESC_SHA = { 'backend-testing': '745023ee51da1f6f9b1db6ead5bdaa3f644bdf16', 'backend-code-review': '36521a7cd3a272a310ff49c71098200fc00188a4',
      'backend-api-contract': '585d6f768e3bd6930f48d6718283cf100b5a15da', 'backend-refactor': 'a58ac5e7f38b8308c8514e522d1e5358dd7ff585' };

    for (const [skill, want] of Object.entries(DESC_SHA)) {
      const line = read(...SK, skill, 'SKILL.md').split('\n').find((l) => l.startsWith('description: ')) ?? '';
      let descJson = null; try { descJson = JSON.parse(line.slice('description: '.length)); } catch { /* sai JSON thì ok() dưới báo đỏ */ }
      ok(line !== '' && descJson !== null && sha1(descJson) === want, `AC11.4: description của ${skill} không đổi (routing-score đang đúng ngưỡng)`);
      const olds = walk(path.join(REPO_ROOT, ...SK, skill)).filter((f) => f.endsWith('.md') && OLD_NAME.test(fs.readFileSync(f, 'utf8')));
      ok(olds.length === 0, `AC10.3: ${skill} không còn tên cũ ${OLD_ID}, Hexagonal/Clean hay Clean + CQRS (còn: ${olds.map((f) => path.relative(REPO_ROOT, f)).join(', ') || 'không'})`);
    }

    // Mỗi file trỏ file chủ đề bằng link đủ đường dẫn, đặt đúng mục; không file nào trỏ file cross-cutting không có thật.
    const STEP = { 'backend-testing/SKILL.md': ['2.', 'AC6.3', ['test-layout']], 'backend-api-contract/SKILL.md': ['2.', 'AC11.2', ['feign-contract']], 'backend-refactor/SKILL.md': ['2.', 'AC11.2', ['shared-module']] };
    for (const [rel, [step, ac, files]] of Object.entries(STEP)) {
      const text = read(...SK, ...rel.split('/'));
      const sec = section(text, step);
      for (const f of files) ok(sec.includes(`](architecture/cross-cutting/${f}.md)`) && exists(...CCDIR, `${f}.md`), `${ac}: ${rel} bước ${step} trỏ [${f}.md](architecture/cross-cutting/${f}.md), file có thật`);
    }
    for (const rel of ['backend-testing/SKILL.md', 'backend-api-contract/SKILL.md', 'backend-refactor/SKILL.md', 'backend-code-review/references/review-output-template.md', 'backend-code-review/references/review-dimensions.md']) {
      const text = read(...SK, ...rel.split('/'));
      const dead = [...text.matchAll(/cross-cutting\/([\w-]+\.md)/g)].map((m) => m[1]).filter((f) => !exists(...CCDIR, f));
      ok(dead.length === 0 && /cross-cutting\//.test(text), `AC11.2: ${rel} trỏ cross-cutting/ và chỉ trỏ file có thật (chết: ${dead.join(', ') || 'không'})`);
      ok(!/\bTask \d|chuẩn hoá template|docs\/requests\/\d/.test(text), `AC11.2: ${rel} không nêu số task hay thư mục request`);
    }

    // backend-testing: lệnh chính theo marker khớp test-layout; nếu giữ -m "not integration" thì ghi chú tương đương -m unit.
    const bt = read(...SK, 'backend-testing', 'SKILL.md');
    const bt0 = flat(section(bt, '0.'));
    const tlPy = block(read(...CCDIR, 'test-layout.md').split(/^## Python$/m)[1] ?? '', 'P-PYTEST');
    const markers = [...tlPy.matchAll(/^\s*"(\w+):/gm)].map((m) => m[1]);
    ok(markers.join() === 'unit,integration' && /addopts = "[^"]*--strict-markers/.test(tlPy), 'AC6.3: test-layout khai marker unit, integration và --strict-markers (nguồn để so với backend-testing)');
    const link = '[test-layout.md](architecture/cross-cutting/test-layout.md)';
    const at = bt0.indexOf(link);
    const near = at < 0 ? '' : bt0.slice(at, at + 520);
    ok(['unit', 'integration'].every((m) => near.includes(`\`pytest -m ${m}\``)) && near.includes('--strict-markers'),
      'AC6.3: backend-testing bước 0 nêu pytest -m unit / pytest -m integration là lệnh chính và --strict-markers ngay sau link test-layout.md');
    const oldNote = bt0.split(/(?<=\.)\s+/).find((s) => s.includes('"not integration"')) ?? '';
    ok(oldNote === '' || (/tương đương/.test(oldNote) && /marker `unit`/.test(oldNote)),
      'AC6.3: nếu giữ pytest -m "not integration" thì ghi chú tương đương -m unit khi mọi test unit gắn marker unit');
    const defS = bt0.split(/(?<=\.)\s+/).find((s) => /Lệnh test mặc định/.test(s)) ?? '';
    ok(/pytest -m unit/.test(defS) && !/not integration/.test(defS),
      'AC6.3: lệnh test mặc định cho Python là pytest -m unit, không dùng -m "not integration"');

    // backend-api-contract: bước 2 nói hai cách gọi client và nhãn module Feign (tuỳ chọn, chỉ Java/Spring, không dựng ở skill này); bước 3 gắn [Inference] cho semver client.
    const ac = read(...SK, 'backend-api-contract', 'SKILL.md');
    const ac2 = flat(section(ac, '2.'));
    const feignAt = ac2.indexOf('](architecture/cross-cutting/feign-contract.md)');
    const feignNear = feignAt < 0 ? '' : ac2.slice(Math.max(0, feignAt - 700), feignAt + 300);
    ok(['HttpServiceProxyFactory', '@HttpExchange', '`<bc>-feign-client`', 'tuỳ chọn', 'chỉ Java/Spring', 'mục 6.2 bước 3', 'N4'].every((s) => feignNear.includes(s)),
      'AC11.2: backend-api-contract bước 2 nêu hai cách gọi (HttpServiceProxyFactory trên @HttpExchange, module <bc>-feign-client), module tuỳ chọn, chỉ Java/Spring, ARD mục 6.2 bước 3, nhãn N4');
    ok(/`<bc>-api-contract` không kéo Feign|api-contract.{0,40}không kéo Feign/.test(ac2), 'AC11.2: backend-api-contract nói api-contract không kéo Feign');
    ok(/\[Inference\].{0,200}MAJOR của contract kéo theo MAJOR của client/.test(flat(section(ac, '3.'))) && section(ac, '3.').includes('](architecture/cross-cutting/feign-contract.md)'),
      'AC11.2: backend-api-contract bước 3 gắn [Inference] cho "MAJOR của contract kéo theo MAJOR của client" và trỏ feign-contract.md');

    // backend-refactor: gom về shared theo shared-module.md; module shared mới là nhãn N4, không tự tạo.
    const rf2 = flat(section(read(...SK, 'backend-refactor', 'SKILL.md'), '2.'));
    ok(/gom về shared\/util \*\*đúng tầng\*\*/.test(rf2) && /nhãn N4/.test(rf2) && /không tự tạo/.test(rf2) && /không nghiệp vụ|không chứa nghiệp vụ/.test(rf2), 'AC11.2: backend-refactor bước 2 giữ "gom về shared/util đúng tầng", nêu shared không nghiệp vụ và module mới là nhãn N4 không tự tạo');

    // review-output-template: tên kiểu mới ở dòng Stack + kiến trúc; mục 1 nêu quy ước cắt ngang đã soát và trỏ README của cross-cutting.
    const tmpl = read(...SK, 'backend-code-review', 'references', 'review-output-template.md');
    ok(/\*\*Stack \+ kiến trúc:\*\*[^\n]*<onion-ddd \/ hexagonal-ddd \/ hexagonal-cqrs \/ clean \/ layered>/.test(tmpl) && !OLD_NAME.test(tmpl), 'AC10.3: review-output-template dòng Stack + kiến trúc dùng onion-ddd / hexagonal-ddd / hexagonal-cqrs / clean / layered, không còn tên cũ');
    const t1 = flat(section(tmpl, '1. Phạm vi'));
    ok(t1.includes('](../architecture/cross-cutting/README.md)') && ['`*Properties`', '`KeyedException`', '`shared`'].every((s) => t1.includes(s)), 'AC11.2: review-output-template mục 1 trỏ cross-cutting/README.md và nêu ba hạng mục đã soát (*Properties, KeyedException, shared)');

    // review-dimensions (F6 + AC2.4): rút "Quy ước cắt ngang" còn lời dẫn + 3 mục ngắn, thêm 4 bullet thực hành nền; pin kiểm cấu trúc thay hash Trục 2/3 bullet cố định.
    const dim = read(...SK, 'backend-code-review', 'references', 'review-dimensions.md');
    const i2 = dim.indexOf('## Trục 2 — ');
    const j2 = i2 < 0 ? -1 : dim.indexOf('\n## ', i2 + 1);
    const t2 = i2 < 0 ? '' : dim.slice(i2, j2 < 0 ? undefined : j2);
    const flat2 = flat(t2);
    ok(t2 !== '' && t2.includes('](../architecture/cross-cutting/README.md)') && /Quy ước cắt ngang/.test(t2),
      'AC2.4/F6: review-dimensions Trục 2 có khối Quy ước cắt ngang trỏ cross-cutting/README.md');
    ok(/onion-ddd[^.]*hexagonal-ddd[^.]*hexagonal-cqrs[^.]*clean/i.test(flat2) && /layered/.test(flat2),
      'AC7.5: review-dimensions nêu áp cho bốn kiến trúc và layered đối chiếu convention');
    const ccAt = t2.indexOf('**Quy ước cắt ngang**');
    const nextH3 = ccAt < 0 ? -1 : t2.indexOf('\n### ', ccAt);
    const cc = ccAt < 0 ? '' : t2.slice(ccAt, nextH3 < 0 ? t2.length : nextH3);
    const ccBullets = cc.split(/\n(?=- \*\*)/).slice(1).map(flat);
    ok(ccBullets.length === 3
      && ccBullets.some((b) => /Cấu hình/.test(b) && /configuration\.md/.test(b) && /Properties|Settings/.test(b))
      && ccBullets.some((b) => /Exception/.test(b) && /exceptions-i18n\.md/.test(b) && /key|khóa/i.test(b))
      && ccBullets.some((b) => /Util|shared/i.test(b) && /shared-module\.md/.test(b) && /shared/.test(b)),
      `AC11.2/F6: khối Quy ước cắt ngang còn đúng 3 mục ngắn config/exception/shared, mỗi mục trỏ file cross-cutting (đếm được ${ccBullets.length})`);
    ok(cc.length <= 900 && !/```/.test(cc) && !/valueChiTrongGoiConfig|exceptionPhaiCoKey|sharedDocLap|utilTinhFinalPrivateCtor/.test(cc),
      'AC11.2/F6: khối Quy ước cắt ngang không chép lại rule từng chữ (ngắn, không mã, không tên rule)');
    ok(/\[Unverified\]/.test(t2), 'AC7.5: review-dimensions giữ ghi chú [Unverified] cho rule chưa chạy trên project thật');
    const practice = [
      ['authz', [/thiếu kiểm quyền\/ownership/i, /tin[^\n]*(tenant|user|role)[^\n]*client/i, /\b401\/403\/404\b/]],
      ['data-access', [/transaction[^\n]*ngoài use.?case/i, /thiếu lock|CAS/i, /không giới hạn|không phân trang/i]],
      ['messaging-outbox', [/dual-write/i, /idempoten/i, /\bDLQ\b/i]],
      ['resilience-cache', [/timeout/i, /retry chồng/i, /invalidation\/TTL|TTL\/invalidation/i]],
    ];
    const pAt = t2.indexOf('Thực hành nền');
    const pBlock = pAt < 0 ? '' : t2.slice(pAt);
    const pBullets = pBlock.split(/\n(?=- \*\*)/).slice(1).map(flat).filter((b) => /backend-implement/.test(b));
    for (const [file, signs] of practice) {
      const b = pBullets.find((x) => x.includes(`references/practices/${file}.md`)) ?? '';
      ok(b !== '' && b.includes('backend-implement') && signs.every((re) => re.test(b)),
        `AC2.4: review-dimensions có bullet ${file} nêu dấu hiệu rà và trỏ backend-implement + references/practices/${file}.md`);
      ok(new RegExp(`\\]\\([^)]*backend-implement/references/practices/${file}\\.md\\)`).test(b) && exists('plugins', 'backend', 'skills', 'backend-implement', 'references', 'practices', `${file}.md`),
        `AC2.4: bullet ${file} link tới file practice có thật`);
    }
    ok(pBullets.length === 4, `AC2.4: review-dimensions có đúng 4 bullet thực hành nền trỏ backend-implement (đếm được ${pBullets.length})`);
    ok(pBlock.length <= 1400 && !/```/.test(pBlock), 'AC2.4: 4 bullet thực hành nền ngắn, không chép lại nội dung reference (không khối mã)');

    // AC10.2: tên cũ chỉ còn ở ba file giữ alias; quét toàn repo (trừ docs, build, thư mục phụ thuộc, worktree).
    {
      const ALLOWED = new Set(['plugins/backend/templates/structure/structure-tool.mjs', 'plugins/backend/templates/structure/structure-schema.md', 'test/structure-arch.test.mjs']);
      const SKIP_DIR = new Set(['.git', 'node_modules', 'build', 'docs', '.aip', 'worktrees']);
      const TEXT = /.(md|mjs|js|json|java|py|html|importlinter|yml|yaml|toml|txt)$/;
      const OLD = oldRe(`${OLD_TAIL}.template`);
      const hits = [];
      const walk = (dir) => {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, e.name);
          if (e.isDirectory()) { if (!SKIP_DIR.has(e.name)) walk(full); continue; }
          const rel = path.relative(REPO_ROOT, full).split(path.sep).join('/');
          if (TEXT.test(e.name) && !ALLOWED.has(rel) && OLD.test(fs.readFileSync(full, 'utf8'))) hits.push(rel);
        }
      };
      walk(REPO_ROOT);
      ok(hits.length === 0, `AC10.2: tên cũ ${OLD_ID} chỉ còn ở structure-tool.mjs, structure-schema.md, test/structure-arch.test.mjs (còn: ${hits.join(', ') || 'không'})`);
      const rulesDir = path.join(REPO_ROOT, 'plugins', 'backend', 'templates', 'structure', 'rules');
      const proseOld = fs.readdirSync(rulesDir, { recursive: true }).filter((f) => /\.(java|importlinter)$/.test(f) && /Hexagonal\/Clean|Hexagonal ?\+ ?Clean|Clean ?\+ ?CQRS/.test(fs.readFileSync(path.join(rulesDir, f), 'utf8')));
      ok(proseOld.length === 0, `AC10.3: file rule ArchUnit/import-linter không còn tên cũ Hexagonal/Clean hay Clean + CQRS (còn: ${proseOld.join(', ') || 'không'})`);
    }
  }

  // P5–P8 (P3a): cây, vai trò, test và liên kết cross-cutting của bốn template Python.
  {
    const PYF = ['python-onion-ddd', 'python-hexagonal-ddd', 'python-hexagonal-cqrs'];
    for (const file of PYF) {
      const p = [...ARCH, `${file}.template.md`];
      if (!exists(...p)) continue;
      const t = read(...p);
      const lines = t.trimEnd().split('\n').length;
      const treeB = t.match(/<!-- block:(?:ONION|HEXAGONAL|CQRS)-TREE -->\n```\n([\s\S]*?)\n```/)?.[1] ?? '';
      const nodes = [];
      const stk = [];
      for (const l of treeB.split('\n')) {
        const m = l.match(/^((?:│   |    )*)[├└]── (\S+)/);
        if (!m) continue;
        const d = m[1].length / 4;
        stk.length = d; stk[d] = m[2];
        nodes.push(stk.join('').replace(/^src\/billing\//, ''));
      }
      const nodeSet = new Set(nodes.flatMap((n) => [...n.matchAll(/\//g)].map((mm) => n.slice(0, mm.index + 1)).concat(n)));
      const hasNode = (s) => nodeSet.has(s);
      const need = ['alembic.ini', 'migrations/env.py', 'migrations/versions/', 'docs/contracts/topics.md', 'docs/contracts/asyncapi.yaml', 'docs/contracts/events/invoice-issued.schema.json',
        'infrastructure/inbound/messaging/payment_received_consumer.py', 'infrastructure/inbound/messaging/mapper.py', 'infrastructure/inbound/scheduler/overdue_invoice_scheduler.py',
        'infrastructure/outbound/messaging/publisher_adapter.py', 'infrastructure/outbound/messaging/outbox/outbox_model.py', 'infrastructure/outbound/messaging/outbox/outbox_relay.py',
        'application/exceptions.py', 'application/policy/dunning_policy.py',
        'tests/unit/billing/contract/test_invoice_issued_schema.py', 'tests/unit/billing/infrastructure/inbound/messaging/test_payment_received_consumer.py',
        'tests/unit/billing/infrastructure/inbound/scheduler/test_overdue_invoice_scheduler.py', 'tests/integration/billing/infrastructure/inbound/messaging/test_payment_received_consumer_it.py',
        'tests/integration/billing/infrastructure/outbound/messaging/test_outbox_relay.py', 'tests/integration/billing/infrastructure/outbound/persistence/test_migrations.py'];
      const miss = need.filter((s) => !hasNode(s));
      ok(lines <= 400 && miss.length === 0, `AC1.1: ${file} có cây P5–P8 (node, test consumer/scheduler/outbox/migration/contract) và ≤ 400 dòng (${lines}; thiếu: ${miss.join(', ') || 'không'})`);
      ok(/inbound-khong-goi-outbound/.test(t) && /outbox_relay\.py/.test(t) && /application\/exceptions\.py/.test(t) && /application\/policy\//.test(t),
        `AC1.1: ${file} nêu contract inbound-khong-goi-outbound, outbox relay khác scheduler inbound, exception application và policy`);
      const links = ['mapping.md', 'shared-module.md', 'configuration.md', 'exceptions-i18n.md', 'test-layout.md'].filter((l) => !t.includes(`](cross-cutting/${l})`));
      ok(links.length === 0 && !/cross-cutting\/(lombok|feign-contract)\.md/.test(t), `AC1.6: ${file} chỉ link 5 file cross-cutting dành cho Python (thiếu: ${links.join(', ') || 'không'})`);
    }
    const oc = read(...ARCH, 'python-onion-ddd.template.md');
    ok(/invoice_repository\.py[^\n]*Page/.test(oc) && /get_invoice_query\.py/.test(oc), 'AC1.1: python-onion-ddd đặt Page ở domain/repository/invoice_repository.py và có application/queries/get_invoice_query.py');
    const cq = read(...ARCH, 'python-hexagonal-cqrs.template.md');
    ok(/query\/ports\.py[^\n]*Page|Page[^\n]*query\/ports\.py/.test(cq), 'AC1.1: python-hexagonal-cqrs đặt Page ở application/query/ports.py');

    const cleanT = read(...ARCH, 'python-clean.template.md');
    const cleanLines = cleanT.trimEnd().split('\n').length;
    const cleanTreeB = cleanT.match(/<!-- block:CLEAN-TREE -->\n```\n([\s\S]*?)\n```/)?.[1] ?? '';
    const cleanNodes = [];
    const cleanStk = [];
    for (const l of cleanTreeB.split('\n')) {
      const m = l.match(/^((?:│   |    )*)[├└]── (\S+)/);
      if (!m) continue;
      const d = m[1].length / 4;
      cleanStk.length = d; cleanStk[d] = m[2];
      cleanNodes.push(cleanStk.join('').replace(/^src\/billing\//, ''));
    }
    const cleanSet = new Set(cleanNodes.flatMap((n) => [...n.matchAll(/\//g)].map((mm) => n.slice(0, mm.index + 1)).concat(n)));
    const cleanNeed = ['alembic.ini', 'migrations/env.py', 'migrations/versions/0001_init.py', 'docs/contracts/topics.md', 'docs/contracts/asyncapi.yaml', 'docs/contracts/events/invoice-issued.schema.json',
      'adapter/messaging/payment_received_consumer.py', 'adapter/messaging/mapper.py', 'adapter/scheduler/overdue_invoice_scheduler.py',
      'adapter/publisher/publisher_adapter.py', 'adapter/publisher/outbox/outbox_model.py', 'adapter/publisher/outbox/outbox_relay.py',
      'usecase/exception/invoice_not_found_error.py', 'usecase/policy/invoice_issue_policy.py', 'usecase/port/gateway.py',
      'tests/unit/billing/contract/test_invoice_issued_schema.py', 'tests/unit/billing/adapter/test_payment_received_consumer.py',
      'tests/unit/billing/adapter/test_overdue_invoice_scheduler.py', 'tests/integration/billing/adapter/test_payment_received_consumer_it.py',
      'tests/integration/billing/adapter/test_outbox_relay.py', 'tests/integration/billing/adapter/test_migrations.py'];
    const cleanMiss = cleanNeed.filter((s) => !cleanSet.has(s));
    ok(cleanLines <= 400 && cleanMiss.length === 0, `AC1.1: python-clean có cây P5–P8 với adapter phẳng, migrations/docs contracts, exception/policy/Page và ≤ 400 dòng (${cleanLines}; thiếu: ${cleanMiss.join(', ') || 'không'})`);
    ok(/gateway\.py[^\n]*Page|Page[^\n]*gateway\.py/.test(cleanT) && /usecase\/exception\//.test(cleanT) && /usecase\/policy\//.test(cleanT),
      'AC1.1: python-clean đặt Page ở usecase/port/gateway.py, exception ở usecase/exception/, policy ở usecase/policy/');
    ok(/outbox_relay\.py/.test(cleanT) && /inbound-khong-goi-outbound/.test(cleanT), 'AC1.1: python-clean nêu outbox relay khác scheduler và contract inbound-khong-goi-outbound');
    const cleanCl = read('plugins', 'backend', 'templates', 'structure', 'rules', 'python', 'clean.importlinter');
    const cleanContractNames = [...cleanCl.matchAll(/^\[importlinter:contract:([\w-]+)\]/gm)].map((m) => m[1]);
    ok(cleanContractNames.length === 7 && cleanContractNames.includes('inbound-khong-goi-outbound'), `AC1.4: clean.importlinter có đúng 7 contract gồm inbound-khong-goi-outbound (đang có: ${cleanContractNames.length})`);
    // README: các hàng loại file mới có ô hợp lệ cho cả 4 cột Python.
    const readmeTxt = read(...ARCH, 'cross-cutting', 'README.md');
    const rows = block(readmeTxt, 'FILE-PLACEMENT').split('\n').filter((l) => l.startsWith('|')).slice(2).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
    const rowOf = (kw) => rows.find((r) => r[0]?.toLowerCase().includes(kw)) ?? [];
    const cols = [2, 4, 6]; // onion P, hexagonal-ddd P, hexagonal-cqrs P (1-based sau tên = index 2/4/6)
    const want = {
      'inbound consumer': 'infrastructure/inbound/messaging/',
      'inbound scheduler': 'infrastructure/inbound/scheduler/',
      'outbound messaging / outbox': 'infrastructure/outbound/messaging/',
      'migration': 'alembic.ini',
      'event contract': 'docs/contracts/topics.md',
      'policy': 'application/policy/',
      'exception tầng application': 'application/exceptions.py',
      'mapper inbound': 'infrastructure/inbound/messaging/mapper.py',
    };
    for (const [kw, sub] of Object.entries(want)) {
      const r = rowOf(kw);
      ok(r.length === 9 && cols.every((c) => (r[c] ?? '').includes(sub)), `AC1.4: README FILE-PLACEMENT hàng "${kw}" có ô 3 cột Python chứa ${sub}`);
    }
    ok(cols.every((c) => (rowOf('page')[c] ?? '') !== '—' && (rowOf('page')[c] ?? '').includes('`')), 'AC1.4: README FILE-PLACEMENT hàng Page điền đường dẫn cho 3 cột Python');
    const cleanWant = {
      'inbound consumer': 'adapter/messaging/',
      'inbound scheduler': 'adapter/scheduler/',
      'outbound messaging / outbox': 'adapter/publisher/',
      'migration': 'alembic.ini',
      'event contract': 'docs/contracts/topics.md',
      'policy': 'usecase/policy/',
      'exception tầng application': 'usecase/exception/',
      'mapper inbound': 'adapter/messaging/mapper.py',
    };
    for (const [kw, sub] of Object.entries(cleanWant)) {
      const r = rowOf(kw);
      ok(r.length === 9 && (r[8] ?? '').includes(sub), `AC1.4: README FILE-PLACEMENT hàng "${kw}" có ô clean Python chứa ${sub}`);
    }
    ok((rowOf('page')[8] ?? '').includes('usecase/port/gateway.py'), 'AC1.4: README FILE-PLACEMENT hàng Page điền usecase/port/gateway.py cho cột clean Python');
  }

  // Task 6 (AC1.5, AC5.5): bố trí test P5–P8, tên contract theo kiểu, Clean web/client tách file, checklist exception, Summary python-clean.
  {
    const tl = read(...ARCH, 'cross-cutting', 'test-layout.md');
    const jPart = tl.split(/^## Python$/m)[0] ?? '';
    const pPart = tl.split(/^## Python$/m)[1] ?? '';
    const bullet = (part) => part.split('\n').find((l) => /^- /.test(l) && /consumer/i.test(l) && /scheduler/i.test(l) && /outbox/i.test(l) && /migration/i.test(l) && /(contract|schema)/i.test(l)) ?? '';
    const jb = bullet(jPart);
    ok(jb !== '' && /\*Test/.test(jb) && /\*IT/.test(jb) && /(billing-inbound|billing-infrastructure|billing-adapter)/.test(jb),
      'AC1.5: test-layout có gạch đầu dòng chỗ đặt test consumer/scheduler/outbox/migration/contract schema cho Java (*Test/*IT)');
    const pb = bullet(pPart);
    ok(pb !== '' && /marker `unit`/.test(pb) && /marker `integration`/.test(pb) && /test_\*\.py|test_\w+\.py/.test(pb) && /PYTHONUTF8=1/.test(pb),
      'AC1.5: test-layout có gạch đầu dòng chỗ đặt test consumer/scheduler/outbox/migration/contract schema cho Python (marker unit/integration, PYTHONUTF8=1)');
    const pTbl = (id) => block(pPart, `P-${id}`).split('\n');
    const archRow = (id) => pTbl(id).find((l) => l.startsWith('| Kiến trúc |')) ?? '';
    const archBad = ['ONION', 'HEXAGONAL', 'CQRS', 'CLEAN'].filter((id) => !archRow(id).includes(`\`${id.toLowerCase()}.importlinter\``));
    ok(archBad.length === 0 && !/ba file còn lại/.test(tl), `AC5.5: test-layout hàng Kiến trúc mỗi kiểu nêu đúng tên file .importlinter, không còn "ba file còn lại" (lệch: ${archBad.join(', ') || 'không'})`);
    const rowOf = (id, label) => pTbl(id).find((l) => l.startsWith(`| ${label} |`)) ?? '';
    const cleanWeb = rowOf('CLEAN', 'Web slice');
    const cleanCli = rowOf('CLEAN', 'Adapter client ra');
    ok(cleanWeb !== cleanCli && /test_\w+\.py/.test(cleanWeb.split('|')[2] ?? '') && /test_\w+\.py/.test(cleanCli.split('|')[2] ?? ''),
      'AC5.5: test-layout Clean tách Web slice và Adapter client ra bằng tên file cụ thể');
    const ck = read('plugins', 'backend', 'skills', 'backend-implement', 'references', 'checklist.md');
    const excItem = ck.split(/\n(?=- \[ \] )/).find((b) => b.includes('Exception mang key')) ?? '';
    ok(/`domain\/exception\/`/.test(excItem) && /`domain\/exceptions\.py`/.test(excItem) && /`entity\/exception\/`/.test(excItem) && /Java/.test(excItem) && /Python/.test(excItem),
      'AC5.5: checklist dùng domain/exception/ cho Java, domain/exceptions.py cho Python, entity/exception/ cho Clean');
    for (const f of ['python-onion-ddd', 'python-hexagonal-ddd', 'python-hexagonal-cqrs', 'python-clean']) {
      const t = read(...ARCH, `${f}.template.md`);
      ok(!/domain\/exception(?!s)/.test(t), `AC5.5: ${f} không dùng domain/exception/ cho Python (dùng domain/exceptions.py)`);
    }
    const sum = section(read(...ARCH, 'python-clean.template.md'), 'Summary');
    ok(!/blog 2012 không dùng phần lớn|không dùng phần lớn các từ này/.test(sum) && /\[Unverified\]/.test(sum) && /2017/.test(sum),
      'AC5.5: python-clean Summary bỏ khẳng định blog 2012 không dùng thuật ngữ, giữ [Unverified] khớp Context');
  }

  // Task 8 (AC4.1, AC4.2): @Value tham số constructor, Lombok mọi method trong domain, allowEmptyShould, README hệ quả M3.
  {
    const RULES = ['plugins', 'backend', 'templates', 'structure', 'rules', 'java-spring'];
    const cct = read(...RULES, 'CrossCuttingArchitectureTest.java');
    ok(/getConstructors\(\)/.test(cct) && /getMethods\(\)/.test(cct) && /getParameters\(\)/.test(cct) && /khongDungValue/.test(cct),
      'AC4.2: CrossCuttingArchitectureTest có nhánh kiểm @Value trên method và tham số constructor qua getConstructors() + getParameters()');
    ok(/getConstructors\(\)\.stream\(\)[\s\S]{0,260}getParameters\(\)/.test(cct),
      'AC4.2: nhánh constructor của khongDungValue đọc getParameters() để bắt @Value trên tham số');
    ok(/noMethods\(\)[\s\S]{0,300}resideInAPackage\("\.\.domain\.\."\)[\s\S]{0,300}lombok\.Generated/.test(cct) && !/lombokDataSetterKhongODomain/.test(cct),
      'AC4.2: rule Lombok domain bắt mọi method mang lombok.Generated trong ..domain.., không chỉ setter');
    const allow = (cct.match(/allowEmptyShould\(true\)/g) ?? []).length;
    const archRules = (cct.match(/static final ArchRule /g) ?? []).length;
    ok(allow === archRules && archRules >= 8, `AC4.1: mọi rule ArchUnit trong CrossCuttingArchitectureTest còn allowEmptyShould(true) (${allow}/${archRules})`);
    ok(['exceptionPhaiCoKey', 'sharedDocLap', 'utilTinhFinalPrivateCtor'].every((r) => cct.includes(`static final ArchRule ${r} =`)),
      'AC4.1: exceptionPhaiCoKey, sharedDocLap, utilTinhFinalPrivateCtor còn nguyên trong CrossCuttingArchitectureTest');
    const rReadme = read(...RULES, 'README.md');
    ok(/(M3|mapperChiDichDuLieu)/.test(rReadme) && /Presenter[^\n]*(Output Data|Output Boundary)/.test(rReadme) && /(giữ[^\n]*rule|không nới|không[^\n]*mở[^\n]*rule)/.test(rReadme),
      'AC4.1: README rules/java-spring nêu hệ quả M3: Presenter nhận Output Data/Output Boundary, giữ rule không nới');
  }

  // Task 9 (AC1.3, AC5.1): init không còn src/shared luôn có; Python hỏi inbound/event-contract; mapping shared/api-contract/i18n/migrations.
  {
    const INIT = ['plugins', 'backend', 'skills', 'backend-init'];
    const skill = read(...INIT, 'SKILL.md');
    const ref = read(...INIT, 'references', 'new-project-structure.md');
    const flat = (s) => s.replace(/\s*\n\s*/g, ' ');
    const sec2b = flat(section(skill, '2b.'));
    const step1 = ref.split('\n').find((l) => /^1\. \*\*Điều kiện/.test(l)) ?? '';
    const step2 = ref.split('\n').find((l) => /^2\. \*\*Bản nháp/.test(l)) ?? '';
    const step7 = ref.split('\n').find((l) => /^\d+\. \*\*Thư mục test/.test(l)) ?? '';
    ok(!/`src\/shared\/`/.test(skill), 'AC5.1: backend-init SKILL không còn liệt kê src/shared/ như luôn có');
    ok(!/`inbound` và `event-contract` chỉ có ở Java|Python chưa có template cho hai module này/.test(ref), 'AC1.3: new-project-structure bỏ câu inbound/event-contract chỉ có ở Java, Python chưa có template');
    ok(/Python[^.]*inbound|inbound[^.]*Python/.test(step1) && /Python[^.]*event-contract|event-contract[^.]*Python/.test(step1) && /docs\/contracts\/topics\.md/.test(step1) && /docs\/contracts\/events\//.test(step1),
      'AC1.3: bước 1 hỏi inbound (thư mục consumer/scheduler) và event-contract (docs/contracts/topics.md + docs/contracts/events/) cho cả Python');
    ok(/src\/<bc>\/shared\/__init__\.py/.test(step2) && /exception\.py/.test(step2) && /DomainError/.test(step2) && /`shared`[^.]*mặc định CÓ[^.]*Python|Python[^.]*`shared`[^.]*mặc định CÓ/i.test(flat(step2 + ' ' + sec2b)),
      'AC5.1: bước 2b/2 mapping shared mặc định CÓ cho Python: src/<bc>/shared/__init__.py + exception.py với DomainError');
    ok(['api-contract', 'i18n/', 'migrations/'].every((s) => step2.includes(s)) && ['api-contract', 'i18n/', 'migrations/'].every((s) => sec2b.includes(s)),
      'AC1.3/AC5.1: bước 2b/2 mapping có node api-contract, i18n/, migrations/');
    ok(/pyproject\.toml/.test(step7) && /alembic/i.test(step7) && /sqlalchemy/i.test(step7), 'AC1.3: bước 7 ghi chú dependency Alembic/SQLAlchemy trong pyproject.toml cho Python có migrations/');
  }

  // Task 10 (AC4.3, AC4.5, AC7.5): claim ArchUnit khớp file rule, số module guide, sharedDocLap, trích dẫn và eGov [Unverified].
  {
    const RULES = ['plugins', 'backend', 'templates', 'structure', 'rules', 'java-spring'];
    const ruleNames = (file) => [...read(...RULES, file).matchAll(/static final ArchRule (\w+)/g)].map((m) => m[1]);
    const EXPECT = [
      ['java-onion-ddd', 'OnionArchitectureTest.java', 15],
      ['java-hexagonal-ddd', 'HexagonalArchitectureTest.java', 10],
      ['java-hexagonal-cqrs', 'CqrsArchitectureTest.java', 13],
      ['java-clean', 'CleanArchitectureTest.java', 11],
    ];
    for (const [tpl, file, n] of EXPECT) {
      const t = read(...ARCH, `${tpl}.template.md`);
      const names = ruleNames(file);
      const archSec = section(t, 'Ép ranh giới');
      ok(names.length === n && names.every((r) => archSec.includes(`\`${r}\``)) && archSec.includes(`${n} rule`),
        `AC4.3: ${tpl} nêu đúng ${n} rule của ${file} (tên rule khớp file, đếm được ${names.length})`);
      ok(new RegExp(`${n} rule`).test(t) && /CrossCuttingArchitectureTest\.java[^\n]*8 rule|8 rule[^\n]*CrossCuttingArchitectureTest\.java/.test(t),
        `AC4.3: ${tpl} nêu ${n} rule và CrossCuttingArchitectureTest 8 rule`);
      ok(/sharedDocLap/.test(t), `AC4.3: ${tpl} nêu sharedDocLap kiểm shared thay vì chỉ dựa vào pom`);
      ok(!/ArchUnit[^.\n]{0,40}\bép\b[^.\n]*(cycle|naming|đặt tên|layered|query[^.\n]*aggregate)/i.test(t)
        && !/\(cycle, naming, layered\)/.test(t) && !/ArchUnit[^.\n]*ép[^.\n]*query[^.\n]*aggregate/i.test(t),
        `AC4.3: ${tpl} không khẳng định ArchUnit ép cycle/naming/layered hay query không dùng aggregate khi file rule không có rule tương ứng`);
      ok(/kiểm bằng review/.test(t), `AC4.3: ${tpl} nói rõ quy ước không có rule thì kiểm bằng review`);
    }
    const cleanT = read(...ARCH, 'java-clean.template.md');
    ok(/Mười một rule|11 rule/.test(cleanT), 'AC4.3: java-clean nêu 11 rule (Mười một rule)');
    const guide = read(...ARCH, 'architecture-guide.html');
    ok(/Onion \+ DDD[\s\S]{0,260}5 module[\s\S]{0,200}tối đa 8/.test(guide) && /Hexagonal \+ DDD[\s\S]{0,400}6 module[\s\S]{0,300}tối đa 10/.test(guide) && /Clean[\s\S]{0,500}6 module[\s\S]{0,500}tối đa 9/.test(guide),
      'AC4.3: architecture-guide nêu số module theo kiểu khớp template: Onion 5 + 3 tuỳ chọn tối đa 8; Hex/CQRS 6 + 4 tối đa 10; Clean 6 + 3 tối đa 9');
    for (const tpl of ['java-onion-ddd', 'java-hexagonal-ddd', 'java-hexagonal-cqrs', 'java-clean']) {
      const t = read(...ARCH, `${tpl}.template.md`);
      const badCite = t.split('\n').filter((l) => /(Vernon|Ford\/Parsons\/Kua|Young\/Dahan)/.test(l) && !/\[(Unverified|Inference)/.test(l));
      ok(badCite.length === 0, `AC7.5: ${tpl} mọi trích dẫn Vernon/Ford/Parsons/Kua/Young/Dahan mang [Unverified] hoặc [Inference] (còn: ${badCite.length} dòng)`);
      const egov = section(t, 'Biến thể: nền tảng FPT eGov');
      if (egov !== '') {
        ok(['be-egov-parent', 'platform-exception', 'platform-security-core'].every((s) => egov.includes(s)) && /\[(Unverified|Inference)/.test(egov),
          `AC7.5: ${tpl} overlay eGov (be-egov-parent, platform-exception, platform-security-core) mang [Unverified]/[Inference]`);
      }
    }
    const jsReadme = read(...RULES, 'README.md');
    ok(/sharedDocLap/.test(jsReadme) && /CrossCuttingArchitectureTest[^\n]*8 rule|8 rule[^\n]*CrossCuttingArchitectureTest/.test(jsReadme) && ['OnionArchitectureTest.java', 'HexagonalArchitectureTest.java', 'CqrsArchitectureTest.java', 'CleanArchitectureTest.java'].every((f) => jsReadme.includes(f)),
      'AC4.5: rules/java-spring/README nêu danh sách file rule, số rule CrossCutting 8 và sharedDocLap kiểm shared');
  }

  // Task 11 (AC5.2): pom gốc/junit-jupiter/Lombok dependencyManagement, bundle gốc, comment rule, chủ sở hữu lớp nền.
  {
    const INIT = ['plugins', 'backend', 'skills', 'backend-init'];
    const IMPL = ['plugins', 'backend', 'skills', 'backend-implement'];
    const skill = read(...INIT, 'SKILL.md');
    const ref = read(...INIT, 'references', 'new-project-structure.md');
    const impl = read(...IMPL, 'SKILL.md');
    const ck = read(...IMPL, 'references', 'checklist.md');
    const exc = read(...ARCH, 'cross-cutting', 'exceptions-i18n.md');
    const flat = (s) => s.replace(/\s*\n\s*/g, ' ');
    const step = (re) => ref.split('\n').find((l) => re.test(l)) ?? '';
    const step6 = step(/^6\. \*\*Module Maven con/);
    const step8 = step(/^8\. \*\*Hạ tầng kỹ thuật/);
    const step9 = step(/^9\. \*\*Chép rule/);
    const sec2b = flat(section(skill, '2b.'));
    ok(/packaging `pom`[^.]*liệt kê[^.]*module/.test(step6 + ' ' + sec2b), 'AC5.2: init nêu pom gốc packaging pom liệt kê module');
    ok(/junit-jupiter[^.]*<scope>test<\/scope>/.test(step6) && /junit-jupiter/.test(sec2b), 'AC5.2: init nêu junit-jupiter test scope ở đúng module bảng ghi');
    ok(/dependencyManagement/.test(step6 + step8 + sec2b) && /lombok/i.test(step6 + ' ' + step8)
      && /shared[^.]*api-contract[^.]*feign-client[^.]*event-contract/.test(step6 + ' ' + step8 + ' ' + sec2b),
      'AC5.2: Lombok khai qua dependencyManagement parent, chỉ ở module được phép, không xuống shared/api-contract/feign-client/event-contract');
    ok(['messages.properties', 'messages_vi', 'messages_en'].every((s) => (step8 + ' ' + sec2b).includes(s)), 'AC5.2: init nêu messages.properties gốc + messages_vi + messages_en');
    ok(/com\.example/.test(step9) && /không sửa comment đầu file rule|comment[^.]*(không còn|đã bỏ)[^.]*com\.example/.test(step9),
      'AC5.2: bước 9 hướng dẫn thay com.example cẩn thận, không sửa comment đầu file rule');
    for (const f of ['OnionArchitectureTest.java', 'HexagonalArchitectureTest.java', 'CqrsArchitectureTest.java', 'CleanArchitectureTest.java', 'CrossCuttingArchitectureTest.java']) {
      const src = read('plugins', 'backend', 'templates', 'structure', 'rules', 'java-spring', f);
      ok(!src.split('\n').slice(0, 40).some((l) => /^\s*\/\//.test(l) && l.includes('com.example')), `AC5.4: ${f} không còn com.example trong comment đầu file`);
    }
    const owners = [['backend-init/SKILL.md', skill], ['new-project-structure.md', ref], ['backend-implement/SKILL.md', impl], ['checklist.md', ck], ['exceptions-i18n.md', exc]];
    for (const [name, text] of owners) {
      const f = flat(text);
      ok(['ApiExceptionHandler', 'LocaleConfig', 'MessageKeysTest', 'error_handler.py'].every((s) => f.includes(s)) && /backend-implement/.test(f) && /slice đầu/i.test(f),
        `AC5.2: ${name} nêu chủ sở hữu ApiExceptionHandler, LocaleConfig, MessageKeysTest, error_handler.py do backend-implement lượt slice đầu`);
      ok(!/không dựng ở bước này/.test(f), `AC5.2: ${name} không còn câu "không dựng ở bước này" mà giao việc`);
    }
  }

  // Task 12 (AC5.4): backend-migrate-architecture G4 chép CrossCuttingArchitectureTest cùng file rule kiến trúc đích.
  {
    const skill = read('plugins', 'backend', 'skills', 'backend-migrate-architecture', 'SKILL.md');
    const flat = (s) => s.replace(/\s*\n\s*/g, ' ');
    const g4 = flat(section(skill, '8. Kiểm chứng ranh giới kiến trúc — CỔNG G4'));
    ok(/CrossCuttingArchitectureTest\.java/.test(g4) && /structure\/rules\/java-spring\//.test(g4) && /cùng file rule kiến trúc đích/.test(g4),
      'AC5.4: migrate-architecture G4 nêu chép CrossCuttingArchitectureTest.java từ structure/rules/java-spring/ cùng file rule kiến trúc đích');
    ok(/không sửa comment đầu|comment[^.]*đã bỏ[^.]*`?com\.example|chỉ đổi[^.]*package[^.]*@AnalyzeClasses/.test(g4),
      'AC5.4: G4 hướng dẫn thay com.example cẩn thận (không sửa comment đầu file rule / chỉ đổi package và @AnalyzeClasses)');
  }

  // Task 13 (AC7.1, AC7.2, AC7.3): KEYED null args, secret masking, Feign path-only decoder + timeout.
  {
    const exc = read(...ARCH, 'cross-cutting', 'exceptions-i18n.md');
    const cfg = read(...ARCH, 'cross-cutting', 'configuration.md');
    const feign = read(...ARCH, 'cross-cutting', 'feign-contract.md');
    const keyed = block(exc, 'KEYED');
    ok(/args\s*==\s*null\s*\?\s*new Object\[0\]\s*:\s*args\.clone\(\)/.test(keyed) && /KeyedException\(ErrorKey errorKey, Object\.\.\. args\)/.test(keyed) && !/KeyedException\(\s*String/.test(keyed),
      'AC7.1: KEYED chuẩn hoá args null (args == null ? new Object[0] : args.clone()) và giữ constructor (ErrorKey, Object...)');
    for (const [name, text] of [['exceptions-i18n.md', exc], ['configuration.md', cfg], ['feign-contract.md', feign]]) {
      ok(text.trimEnd().split('\n').length <= 150, `AC7.1: ${name} không quá 150 dòng`);
    }
    const props = block(cfg, 'PROPS');
    ok(/toString\(\)\s*\{[\s\S]*apiKey\s*=\s*\*{3}/.test(props),
      'AC7.1: PROPS ghi đè toString che apiKey (apiKey=***), không in giá trị bí mật');
    const pySet = block(cfg, 'PY-SETTINGS');
    ok(/from pydantic import[^\n]*SecretStr/.test(pySet) && /api_key:\s*SecretStr/.test(pySet) && /\[Unverified\]/.test(cfg.split('\n').find((l) => /SecretStr/.test(l) && !/\bapi_key:/.test(l) && !/^\s*(from|import)\b/.test(l)) ?? ''),
      'AC7.2: PY-SETTINGS dùng SecretStr cho api_key và câu về SecretStr có [Unverified]');
    const dec = block(feign, 'FEIGN-DECODER');
    ok(/URI\.create\([^\n;]*\.url\(\)\)\.getPath\(\)/.test(dec) && !/url\.substring|url\.split|query/i.test(dec.replace(/\/\/.*$/gm, '')),
      'AC7.3: FEIGN-DECODER lấy đoạn path bằng URI.create(...).getPath(), không cắt chuỗi URL hay đưa query vào message');
    ok(/connectTimeout/.test(feign) && /readTimeout/.test(feign) && /\*Properties[^\n]*(connectTimeout|readTimeout)|(connectTimeout|readTimeout)[^\n]*\*Properties/.test(feign) && /\[Unverified\][^\n]*(Timeout|timeout)/.test(feign),
      'AC7.3: Feign nêu timeout mặc định connectTimeout/readTimeout trong *Properties kèm câu [Unverified]');
  }

  // Task 14 (AC7.4): bảng "Map ở biên" của bốn template Java có hàng ACL và CQRS có hàng RowMapper đọc.
  {
    const implRows = (tpl) => section(read(...ARCH, tpl), 'Implementation').split('\n').filter((l) => /^\|/.test(l));
    const hasRow = (rows, checks) => rows.some((l) => checks.every((re) => re.test(l)));
    const cqrsRows = implRows('java-hexagonal-cqrs.template.md');
    ok(hasRow(cqrsRows, [/InvoiceReadPersistenceAdapter/, /RowMapper/, /InvoiceView/, /JdbcTemplate/, /không dùng MapStruct/i]),
      'AC7.4: CQRS Java có hàng Row SQL → read view nêu InvoiceReadPersistenceAdapter, RowMapper (JdbcTemplate) dựng InvoiceView, không dùng MapStruct');
    ok(hasRow(cqrsRows, [/Anti-Corruption|ACL/, /PaymentGatewayAdapter/, /infrastructure\/out\/payment\//, /PaymentClient/, /MinioStorageAdapter/, /infrastructure\/out\/storage\//, /map tay|viết tay/]),
      'AC7.4: CQRS Java có hàng ACL PaymentGatewayAdapter (infrastructure/out/payment/) và MinioStorageAdapter (infrastructure/out/storage/), map tay');
    for (const tpl of ['java-onion-ddd.template.md', 'java-hexagonal-ddd.template.md']) {
      const rows = implRows(tpl);
      ok(hasRow(rows, [/Anti-Corruption|ACL/, /PaymentGatewayAdapter/, /infrastructure\/out\/payment\//, /PaymentClient/, /MinioStorageAdapter/, /infrastructure\/out\/storage\//, /map tay|viết tay/]),
        `AC7.4: ${tpl} có hàng ACL PaymentGatewayAdapter (infrastructure/out/payment/) và MinioStorageAdapter (infrastructure/out/storage/), map tay`);
    }
    const cleanRows = implRows('java-clean.template.md');
    ok(hasRow(cleanRows, [/Anti-Corruption|ACL/, /PaymentGatewayImpl/, /adapter\/out\/payment\//, /PaymentClient/, /PaymentAclMapper/, /adapter\/out\/payment\/mapper\//, /viết tay|map tay/]),
      'AC7.4: Clean Java có hàng ACL PaymentGatewayImpl (adapter/out/payment/) và PaymentAclMapper viết tay khuôn J2');
  }

  // Task 15 (AC7.4): bảng "Map ở biên" Python có hàng read adapter ở CQRS và hàng ACL nơi cây có adapter payment.
  {
    const implRows = (tpl) => section(read(...ARCH, tpl), 'Implementation').split('\n').filter((l) => /^\|/.test(l));
    const hasRow = (rows, checks) => rows.some((l) => checks.every((re) => re.test(l)));
    const cqrsRead = implRows('python-hexagonal-cqrs.template.md');
    ok(hasRow(cqrsRead, [/read\/adapter\.py/, /InvoiceView/, /text\(\)/, /Row SQL|read view/, /không[^\n]*mapper\.py|KHÔNG cần[^\n]*mapper\.py/i]),
      'AC7.4: Python CQRS có hàng read adapter (read/adapter.py dựng InvoiceView từ text(), không mapper.py riêng)');
    const pyAcl = [
      ['python-hexagonal-cqrs.template.md', /PaymentPort/],
      ['python-hexagonal-ddd.template.md', /PaymentPort/],
      ['python-onion-ddd.template.md', /PaymentGateway/],
    ];
    for (const [tpl, portRe] of pyAcl) {
      const text = read(...ARCH, tpl);
      ok(/HttpPaymentAdapter/.test(text) && /payment\//.test(text) && /http_adapter\.py/.test(text), `AC7.4: ${tpl} có HttpPaymentAdapter trong cây`);
      const rows = implRows(tpl);
      ok(hasRow(rows, [/Anti-Corruption|ACL/, /HttpPaymentAdapter/, /infrastructure\/outbound\/payment\/http_adapter\.py/, portRe, /map tay|viết tay|hand-written/i, /không tách mapper|không[^\n]*mapper riêng|không[^\n]*mapper\.py/i]),
        `AC7.4: ${tpl} có hàng ACL HttpPaymentAdapter (infrastructure/outbound/payment/http_adapter.py), nêu port và map tay không tách mapper`);
    }
    const cleanText = read(...ARCH, 'python-clean.template.md');
    ok(!/HttpPaymentAdapter/.test(cleanText), 'AC7.4: Python Clean không có adapter payment trong cây nên không bắt hàng ACL');
  }

  // Task 20 (AC7.5/F6): CQRS là pattern áp được cho mọi kiến trúc; principles không trỏ ADR-0004; giữ [Unverified] eGov/citation.
  {
    const ard = read(...ARCH, 'ARD.md');
    const guide = read(...ARCH, 'architecture-guide.html');
    const principles = read('plugins', 'backend', 'shared', 'principles.md');
    const flat = (s) => s.replace(/\s*\n\s*/g, ' ');
    const hasCqrsPattern = (s) => {
      const f = flat(s);
      return /CQRS[^.]{0,160}pattern/i.test(f) && /(áp được|dùng được)[^.]{0,100}(mọi kiến trúc|Clean)/i.test(f);
    };
    ok(hasCqrsPattern(ard) && hasCqrsPattern(guide),
      'AC7.5: ARD và architecture-guide nêu CQRS là pattern áp/dùng được cho mọi kiến trúc (kể cả Clean)');
    const noCleanNoCqrs = (s) => {
      const f = flat(s);
      return !/Clean[^.]{0,80}(không có|không áp dụng|không dùng được)[^.]{0,60}CQRS/i.test(f)
        && !/CQRS[^.]{0,80}chỉ[^.]{0,60}Hexagonal/i.test(f)
        && !/thêm\s+(?:\*\*|<em>)?CQRS(?:\*\*|<\/em>)?\s+lên\s+(?:trên\s+)?Hexagonal/i.test(f);
    };
    ok(noCleanNoCqrs(ard) && noCleanNoCqrs(guide),
      'AC7.5: ARD/guide không còn câu ngụ ý Clean không có CQRS hoặc CQRS chỉ có ở Hexagonal');
    ok(!/Hexagonal\/CQRS|Hexagonal\+CQRS/.test(ard + guide),
      'AC7.5: ARD/guide không còn cách viết Hexagonal/CQRS gây hiểu CQRS chỉ có ở Hexagonal');
    ok(!/ADR-0004/.test(principles), 'AC7.5: shared/principles.md không trỏ ADR-0004 của repo aip');
    ok(!/xem ADR chốt ở init/i.test(principles) && /project-knowledge\/architecture\.md/.test(principles) && /ADR của project/i.test(principles),
      'AC7.5: shared/principles.md nói quy ước kiến trúc chốt ở init, ghi vào project-knowledge/architecture.md hoặc ADR của project');
    for (const tpl of ['java-onion-ddd.template.md', 'java-hexagonal-ddd.template.md', 'java-hexagonal-cqrs.template.md', 'java-clean.template.md']) {
      const t = read(...ARCH, tpl);
      const egov = section(t, 'Biến thể: nền tảng FPT eGov');
      if (egov !== '') ok(/\[(Unverified|Inference)/.test(egov), `AC7.5: ${tpl} overlay eGov giữ [Unverified]/[Inference]`);
      const badCite = t.split('\n').filter((l) => /(Vernon|Ford\/Parsons\/Kua|Young\/Dahan)/.test(l) && !/\[(Unverified|Inference)/.test(l));
      ok(badCite.length === 0, `AC7.5: ${tpl} trích dẫn vẫn mang [Unverified]/[Inference] (còn ${badCite.length} dòng thiếu)`);
    }
  }

  // Task 21 (AC6.2, AC4.4): helper bảng FILE-PLACEMENT + ca âm, siết cấu trúc python-clean, rule predicate từ .java, contract inbound.
  {
    // Ca âm dữ liệu giả: helper phải báo lệch, không được chỉ khớp prefix hay bỏ qua ô —.
    const fakeRow = (label, cells) => [label, ...cells];
    const prefixRows = [fakeRow('Inbound consumer (messaging)', ['`adapter/messaging`', ...Array(7).fill('—')])];
    const prefixTrees = [{ col: 0, file: 'fixture', nodes: ['adapter/', 'adapter/messagingx/', 'adapter/messagingx/consumer.py'] }];
    const prefixMis = placementPairs(prefixRows, prefixTrees);
    ok(prefixMis.some((m) => m.includes('adapter/messaging')),
      'AC6.2 fixture: đường dẫn chỉ khớp prefix (adapter/messaging với cây adapter/messagingx/) phải bị báo lệch');
    const dashRows = [fakeRow('Read model (CQRS)', Array(8).fill('—'))];
    const dashTrees = [{ col: 0, file: 'fixture', nodes: ['application/', 'application/query/', 'application/query/InvoiceView.java'] }];
    const dashMis = placementPairs(dashRows, dashTrees);
    ok(dashMis.some((m) => m.includes('Read model (CQRS)')),
      'AC6.2 fixture: ô — khi cây có node khớp mẫu của hàng phải bị báo lệch');
    ok(cellPairMismatches([{ row: 'x', p: 'adapter/messaging' }], ['adapter/messagingx/'], 'fixture').length === 1
      && reverseDashMismatches(dashRows, dashTrees[0].nodes, 'fixture', 0).length === 1,
      'AC6.2 fixture: cellPairMismatches và reverseDashMismatches báo đúng ca âm');

    // F4(e): đọc predicate thật từ rules/java-spring/*.java thay sha1 Trục 2.
    const JDIR = ['plugins', 'backend', 'templates', 'structure', 'rules', 'java-spring'];
    const ruleFiles = ['OnionArchitectureTest.java', 'HexagonalArchitectureTest.java', 'CqrsArchitectureTest.java', 'CleanArchitectureTest.java', 'CrossCuttingArchitectureTest.java'];
    for (const f of ruleFiles) {
      const src = read(...JDIR, f);
      const bodies = [...src.matchAll(/static final ArchRule (\w+) =([\s\S]*?);/g)].map((m) => ({ name: m[1], body: m[2] }));
      ok(bodies.length >= 8 && bodies.every((b) => /allowEmptyShould\(true\)/.test(b.body) && /(noClasses|noMethods|classes|slices|layeredArchitecture)\(\)/.test(b.body)),
        `AC4.4/F4: ${f} đọc được ${bodies.length} predicate ArchRule thật, mỗi rule có allowEmptyShould(true)`);
    }
    const dimTxt = read('plugins', 'backend', 'skills', 'backend-code-review', 'references', 'review-dimensions.md');
    ok(!/\b[0-9a-f]{40}\b/.test(dimTxt), 'AC7.5/F4: review-dimensions không còn sha1 Trục 2 (pin đọc predicate từ file .java thay hash)');

    // AC4.4: danh sách rule trong template khớp đúng tên + số lượng rule thật (fail khi thiếu hoặc nêu rule không có).
    const actualRules = (f) => [...read(...JDIR, f).matchAll(/static final ArchRule (\w+)/g)].map((m) => m[1]);
    const listed = {};
    {
      const onion = read(...ARCH, 'java-onion-ddd.template.md');
      const chunk = onion.slice(onion.indexOf('Rule của `OnionArchitectureTest`'));
      const afterHead = chunk.indexOf('\n') < 0 ? '' : chunk.slice(chunk.indexOf('\n') + 1).replace(/^\s*\n/, '');
      const stop = afterHead.indexOf('\n\n');
      listed['OnionArchitectureTest.java'] = [...afterHead.slice(0, stop < 0 ? afterHead.length : stop).matchAll(/^- ((?:`[^`]+`(?:, )?)+):/gm)]
        .flatMap((m) => [...m[1].matchAll(/`([^`]+)`/g)].map((x) => x[1]));
    }
    {
      const hex = read(...ARCH, 'java-hexagonal-ddd.template.md');
      const hm = hex.match(/`HexagonalArchitectureTest\.java` \(`10 rule`: ([^)\n]+)\)/);
      listed['HexagonalArchitectureTest.java'] = hm ? [...hm[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]) : [];
    }
    {
      const cqrs = read(...ARCH, 'java-hexagonal-cqrs.template.md');
      const cm = cqrs.match(/`CqrsArchitectureTest\.java` \(13 rule: ([^;\n]+);/);
      listed['CqrsArchitectureTest.java'] = cm ? [...cm[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]) : [];
    }
    {
      const clean = read(...ARCH, 'java-clean.template.md');
      const at = clean.indexOf('| Rule | Chặn gì |');
      const seg = at < 0 ? '' : clean.slice(at, clean.indexOf('\n\n', at) < 0 ? clean.length : clean.indexOf('\n\n', at));
      listed['CleanArchitectureTest.java'] = [...seg.matchAll(/^\| `([^`]+)`(?: \([^)]*\))? \|/gm)].map((m) => m[1]);
    }
    for (const f of ['OnionArchitectureTest.java', 'HexagonalArchitectureTest.java', 'CqrsArchitectureTest.java', 'CleanArchitectureTest.java']) {
      const actual = actualRules(f);
      const got = listed[f] ?? [];
      const miss = actual.filter((n) => !got.includes(n));
      const extra = got.filter((n) => !actual.includes(n));
      ok(got.length === actual.length && miss.length === 0 && extra.length === 0,
        `AC4.4: template nêu đúng danh sách rule của ${f} (thiếu: ${miss.join(', ') || 'không'}; thừa: ${extra.join(', ') || 'không'})`);
    }

    // AC4.4: inbound-khong-goi-outbound có trong bốn file .importlinter và template nêu đúng tên.
    const PYR = ['plugins', 'backend', 'templates', 'structure', 'rules', 'python'];
    for (const [k, tpl] of [['onion', 'python-onion-ddd.template.md'], ['hexagonal', 'python-hexagonal-ddd.template.md'],
      ['cqrs', 'python-hexagonal-cqrs.template.md'], ['clean', 'python-clean.template.md']]) {
      const il = read(...PYR, `${k}.importlinter`);
      const t = read(...ARCH, tpl);
      ok(il.includes('[importlinter:contract:inbound-khong-goi-outbound]') && t.includes('inbound-khong-goi-outbound'),
        `AC4.4: ${k}.importlinter và ${tpl} nêu đúng tên contract inbound-khong-goi-outbound`);
    }

    // F4(f): kiểm python-clean theo cấu trúc cây/contract (gồm usecase/port/), không dựa câu chữ.
    const pyClean = read(...ARCH, 'python-clean.template.md');
    const parseNodes = (raw) => {
      const nodes = [];
      const stack = [];
      for (const l of raw.split('\n')) {
        const m = l.match(/^((?:│   |    )*)[├└]── (\S+)/);
        if (!m) continue;
        const d = m[1].length / 4;
        stack.length = d;
        stack[d] = m[2];
        nodes.push(stack.join(''));
      }
      return [...new Set(nodes)];
    };
    const cleanNodes = parseNodes(block(pyClean, 'CLEAN-TREE'));
    const needStruct = ['alembic.ini', 'migrations/', 'migrations/env.py', 'migrations/versions/0001_init.py',
      'docs/contracts/topics.md', 'docs/contracts/asyncapi.yaml', 'docs/contracts/events/invoice-issued.schema.json',
      'src/billing/entity/', 'src/billing/entity/exception/', 'src/billing/usecase/', 'src/billing/usecase/port/',
      'src/billing/usecase/port/input_boundary.py', 'src/billing/usecase/port/output_boundary.py', 'src/billing/usecase/port/gateway.py',
      'src/billing/usecase/exception/', 'src/billing/usecase/policy/', 'src/billing/adapter/web/', 'src/billing/adapter/persistence/',
      'src/billing/adapter/messaging/', 'src/billing/adapter/scheduler/', 'src/billing/adapter/publisher/', 'src/billing/adapter/publisher/outbox/',
      'src/billing/framework/', 'src/billing/shared/'];
    const missStruct = needStruct.filter((n) => !cleanNodes.includes(n));
    ok(missStruct.length === 0, `AC1.1/F4: python-clean có cây cấu trúc đủ node (thiếu: ${missStruct.join(', ') || 'không'})`);
    const cleanIl = read(...PYR, 'clean.importlinter');
    const cleanContracts = [...cleanIl.matchAll(/^\[importlinter:contract:([\w-]+)\]/gm)].map((m) => m[1]);
    const ctAt = pyClean.indexOf('Bảy contract:');
    const thAt = ctAt < 0 ? -1 : pyClean.indexOf('| Contract | Chặn gì |', ctAt);
    const ctEnd = thAt < 0 ? -1 : pyClean.indexOf('\n\n', thAt);
    const ctBlock = thAt < 0 ? '' : pyClean.slice(thAt, ctEnd < 0 ? undefined : ctEnd);
    const listedContracts = [...ctBlock.matchAll(/^\| `([\w-]+)` \|/gm)].map((m) => m[1]);
    ok(cleanContracts.length === 7 && listedContracts.slice().sort().join(',') === cleanContracts.slice().sort().join(','),
      `AC9.2/F4: python-clean liệt kê đúng ${cleanContracts.length} contract của clean.importlinter theo cấu trúc bảng (đang: ${listedContracts.join(', ') || 'không'})`);
  }
}
