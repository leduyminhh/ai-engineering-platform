// Pin request 2026-12-09-backend-template-standardization: tài liệu chéo và research của template backend.
// Khối mã/bảng được pin đặt ngay sau một dòng `<!-- block:<ID> -->`; mỗi task thêm assertion của AC mình ở cuối hàm.

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8');
  const exists = (...p) => fs.existsSync(path.join(REPO_ROOT, ...p));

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
    const sourceRows = research.split('\n').filter((l) => /^\| S\d+ \|/.test(l) && /https?:\/\/|sách/.test(l));
    ok(sourceRows.length >= 3, `AC9.4: research nêu ≥ 3 nguồn (đếm được ${sourceRows.length})`);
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
    ok(/\[Inference\][^\n]*tham số constructor không bị bắt[^\n]*chỉ xét field/.test(cfg), 'AC7.2: giới hạn @Value trên tham số constructor có nhãn [Inference]');
    ok(cfg.includes('grep -rnE "os\\.(environ|getenv)" src --include=*.py --exclude-dir=config') && /import-linter[\s\S]{0,300}không bắt/.test(cfg), 'AC7.3: nêu lệnh grep os.environ và import-linter không bắt được');
    ok(/forbidden_modules =\n\s+pydantic_settings\n\s+dotenv/.test(cfg) && /ignore_imports =\n\s+\S+ -> pydantic_settings\n\s+\S+ -> dotenv/.test(cfg),
      'AC7.3: contract import-linter cấm pydantic_settings và dotenv, ngoại lệ cho cả hai ở gói config');
    ok(/## Python\n[\s\S]*\[(Unverified|Inference)\]/.test(cfg), 'AC7.1: phần Python có nhãn [Unverified]/[Inference]');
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
}
