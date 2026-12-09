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
}
