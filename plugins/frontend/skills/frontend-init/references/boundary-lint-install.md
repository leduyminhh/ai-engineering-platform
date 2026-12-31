# Cài boundary lint từ cấu hình có sẵn

Tài liệu cho `frontend-init` (bước chọn kiến trúc): cài luật ép ranh giới import vào project đích theo đúng kiến trúc đã chốt. Công cụ chính là **`eslint-plugin-boundaries`** cho cả Feature-Based, FSD và Micro-FE (G1 P3b, 2026-12-30). Lint hooks và a11y ở mục 5.

## 1. Chọn nguồn theo kiến trúc

| Kiến trúc đích | File nguồn (ship cùng skill tại `architecture/references/`) | Ghi chú |
|---|---|---|
| Feature-Based | `eslint-boundaries.feature-based.jsonc` | Dùng biến thể B (`boundaries/element-types` + `boundaries/entry-point`); luật `shared → features → app`, cấm cross-import feature |
| FSD | `eslint-boundaries.fsd.jsonc` | Bổ sung luật layer cho `eslint`; khuyến nghị kèm `steiger.config.js` |
| Micro-FE | `eslint-boundaries.fsd.jsonc` cho từng `apps/<remote>` | Remote nội bộ theo FSD; ghi chú ranh giới `packages/*` trong `project-knowledge/architecture.md` |

Dự án không dùng ESLint: ghi lý do vào báo cáo, không tạo file, không đề xuất cài thay thế.

## 2. Dò stack thật trước khi ghi

- Đọc `package.json` để biết phiên bản ESLint, có `eslint-plugin-boundaries` chưa, và alias `@/*` trong `tsconfig.json`.
- Phát hiện kiểu cấu hình ESLint: flat (`eslint.config.js` / `.mjs` / `.cjs` / `.ts`) hay legacy (`.eslintrc*` hoặc khóa `eslintConfig` trong `package.json`).
- Thiếu plugin: nêu lệnh cài đề xuất (`npm i -D eslint-plugin-boundaries`). **Không tự cài package**; chưa được đồng ý thì dừng ở đề xuất.

## 3. Cổng đồng ý trước khi sửa cấu hình

- Hỏi người dùng rõ trước khi tạo hoặc sửa cấu hình ESLint; chỉ làm khi người dùng **đồng ý** trong lượt này.
- Chưa có cấu hình: tạo file đúng định dạng dự án đang dùng (không tạo cả hai). Đã có: chỉ thêm khối boundary, giữ nguyên plugin/rule khác.
- Không đè `## Rule lint đề xuất` và các rule riêng của `frontend-ui-inventory`; nếu trùng tên rule, giữ bản của `frontend-ui-inventory` hoặc hỏi để hợp nhất.

## 4. Chuyển khối JSONC sang cấu hình thật

- Flat config: import `boundaries` từ `eslint-plugin-boundaries`, đặt `settings['boundaries/elements']` và rule `boundaries/element-types`/`boundaries/entry-point` trong block áp cho `src/**`; giữ các block khác của project.
- Legacy (`.eslintrc`): thêm `plugins: ['boundaries']`, `settings` và `rules` tương ứng; không đổi `parser`/`extends` đang có.
- Giữ đúng `default: 'disallow'` và danh sách `allow` theo file nguồn; với Feature-Based thêm một dòng `rules` cho mỗi feature thật trong `src/features/` khi dùng biến thể theo đường dẫn, còn biến thể `eslint-plugin-boundaries` tự nhận `src/features/*`.
- Nếu dự án mới chưa có `src/features/`, vẫn giữ pattern cho thư mục; feature thêm sau không cần sửa rule.
- Giới thiệu dần: dự án đang có vi phạm thì đặt `warn` trước rồi nâng `error` theo lộ trình ghi trong báo cáo, không nới rule để "cho qua".

## 5. Lint hooks và a11y

Ngoài luật ranh giới, project dùng ESLint nên có [`eslint-plugin-react-hooks`](https://github.com/facebook/react/blob/main/packages/eslint-plugin-react-hooks/README.md) và [`eslint-plugin-jsx-a11y`](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/blob/main/README.md). Vẫn theo mục 2 và 3: dò cái đã có, hỏi trước khi sửa cấu hình, không tự cài.

- Kiểm dải peer trước: so phiên bản ESLint của project với `peerDependencies` của đúng bản plugin sẽ cài (`npm view <plugin>@<bản> peerDependencies`). Tại 2026-12-30, [`jsx-a11y` 6.10.2](https://registry.npmjs.org/eslint-plugin-jsx-a11y/latest) khai tới ESLint 9, [`react-hooks` 7.1.1](https://registry.npmjs.org/eslint-plugin-react-hooks/latest) khai tới ESLint 10.
- ESLint ngoài dải của plugin nào thì báo, không cài plugin đó, không ép bằng `--force` hay `--legacy-peer-deps`. Trong dải thì đề xuất `npm i -D <plugin>` và chờ đồng ý.
- Plugin đã có trong cấu hình (khai trực tiếp hoặc qua cấu hình chia sẻ) thì không thêm lần nữa.
- Plugin nào không cài thì bỏ dòng import, preset và rule của plugin đó khỏi các mẫu dưới đây.

`[Unverified]` Hai mẫu cấu hình dưới đây chưa chạy với ESLint thật; chạy lint trên project trước khi commit.

```js
// eslint.config.js: thêm vào mảng đang có, không thay cả file
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';

export default [
  // ...các khối đang có của project
  reactHooks.configs.flat.recommended,
  jsxA11y.flatConfigs.recommended,
];
```

- Hai preset không khai `files`: chúng áp cho những file mà cấu hình đang lint sẵn. `.ts`/`.tsx` vẫn cần parser TypeScript đã cấu hình.
- Mẫu theo `react-hooks` 7.x và `jsx-a11y` từ 6.9.0 (bản thêm [flat config](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/blob/main/CHANGELOG.md)). Tên preset của `react-hooks` đã đổi qua các bản, nên project giữ bản cũ hơn thì đối chiếu [CHANGELOG](https://github.com/facebook/react/blob/main/packages/eslint-plugin-react-hooks/CHANGELOG.md) trước khi chép.
- Preset `react-hooks` bật cả [rule của React Compiler](https://react.dev/reference/eslint-plugin-react-hooks), không chỉ `rules-of-hooks` và `exhaustive-deps`; không dùng `recommended-latest` (thêm rule thử nghiệm).
- Legacy (`.eslintrc*`): thêm `plugin:react-hooks/recommended` và `plugin:jsx-a11y/recommended` vào cuối `extends`, giữ nguyên các mục đang có.

Project đang chạy: nhiều rule của hai preset ở mức `error`, bật thẳng dễ làm đỏ CI. Thêm trên máy, chạy lint, đếm lỗi theo rule trước khi commit. Rule còn lỗi thì tạm hạ `warn` bằng khối đặt sau hai preset, dọn xong rule nào nâng `error` rule đó; số lỗi và lộ trình ghi vào báo cáo.

```js
// đặt sau hai preset; tên rule lấy từ kết quả lint thật của project
{
  rules: {
    'react-hooks/set-state-in-effect': 'warn',
    'jsx-a11y/click-events-have-key-events': 'warn',
  },
},
```

Script lint chạy [`--max-warnings 0`](https://eslint.org/docs/latest/use/command-line-interface#--max-warnings) thì `warn` vẫn đỏ: báo người dùng chọn ngưỡng tạm, không tự nới.

## 6. Ghi nhận và báo cáo

- Ghi file đã tạo/sửa (đường dẫn + định dạng flat/legacy), lệnh kiểm đề xuất (`npx eslint src` hoặc `npm run lint`) và plugin còn thiếu vào báo cáo cuối của `frontend-init`.
- Cập nhật `project-knowledge/tech-stack.yml` (mục ESLint/boundary tool) và một dòng trong `project-knowledge/architecture.md` nếu đã cài thành công.
- Không sinh mã ứng dụng, không tự chạy `npm install`, không sửa `eslint-boundaries.*.jsonc` tại chỗ của skill.
