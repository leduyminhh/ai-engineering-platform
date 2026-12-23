# Thiết kế: agent chỉ đọc không nạp `CLAUDE.md` (P6)

- Ngày: 2026-12-23
- Trạng thái: in-progress — G1 và G2 duyệt 2026-12-23; thực thi xong, chờ G3 (chưa merge)
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Mỗi lần gọi `backend-reviewer`, `frontend-reviewer` hay `engineering-quality-auditor`, subagent nạp lại `CLAUDE.md` của project cùng khối baseline `@AGENTS.md`
(ở repo này 16.290 ký tự, `calc: 4854 + 11436 = 16290`). Các agent này đọc tài liệu project bằng lệnh Read khi cần, nên phần lớn ngữ cảnh nạp sẵn là thừa. Claude Code có khoá
frontmatter `omitClaudeMd` đúng cho việc này.

### Số đo nền

| Đại lượng | Giá trị | Nguồn đo |
|---|---|---|
| Ngữ cảnh bỏ được mỗi lần chạy (repo này) | 16.290 ký tự, ≈ 6.500 token [Inference, 2,5 ký tự mỗi token] | `node scripts/floor-score.mjs --json` (chỉ đọc) |
| Số lần gọi agent chỉ đọc, tháng 10–12/2026 | 610 (`backend-reviewer` 472, `frontend-reviewer` 54, `engineering-quality-auditor` 84) | đếm `subagent_type` trong transcript cục bộ |
| Chi phí ngữ cảnh đó nếu không cache | khoảng 8 USD cả ba tháng (`calc: 610 * 6500 * 2 / 1000000 = 7.93`, giá Sonnet 5.6 $2 mỗi MTok) [Inference] | tính tay, chưa đo trên hoá đơn |
| `claude plugin validate --strict` với khoá | exit 0 cả khi khoá lạ | spike S1, 2026-12-23 |

Ghi chú: bản nháp đầu của request ước khoảng 18 USD; phép tính đúng theo giá trên là khoảng 8 USD, và đọc cache còn rẻ hơn. Cả hai đều là ước lượng chưa đo, và khoản này nhỏ. Số đo thật ở S2 lớn hơn ước tính 16.290 ký tự (xem report.md, mục Spike S2).

## Quyết định đã chốt

Của người dùng: làm đủ P6. Phần còn lại là quyết định của agent, người dùng sửa ở G1.

### Phương án cho cách ghi khoá

- **A. Khoá nguồn tường minh `omitClaudeMd: true` trong frontmatter từng agent (khuyến nghị).** Cùng kiểu `maxTurns`, `isolation`; thêm vào `SOURCE_KEYS.agent`, loader đọc, `claudeAgentMd` ghi. Nhìn thấy ngay ở file agent, tắt riêng được từng agent.
- **B. Suy ra từ `mode: read-only` trong `claudeAgentMd`, không thêm khoá nguồn.** Ít code hơn (một dòng), nhưng ẩn: người đọc file agent không thấy, không tắt riêng được, và agent chỉ đọc mới thêm sau cũng bị áp mà không ai nhắc.
- **C. Không làm.** Lợi ích khoảng 8 USD và vài nghìn token mỗi lần chạy; rủi ro chất lượng chưa đo được.

Chọn A.

### Phạm vi: năm agent chỉ đọc

| Agent | Nguồn quy tắc nó cần | Trước khi bỏ `CLAUDE.md` |
|---|---|---|
| `backend-reviewer` | ngôn ngữ tiếng Việt có dấu: `backend-code-review/SKILL.md:42-43`; đọc `project-knowledge/`: `SKILL.md:54-55`; chỉ đọc: thân agent `backend-reviewer.md:17-18`; severity, contract đầu ra: `core:principles` (thân agent dòng 46) | đủ, không chép gì |
| `frontend-reviewer` | ngôn ngữ: `frontend-code-review/SKILL.md:46`; đọc `project-knowledge/`: thân agent `frontend-reviewer.md:25`; chỉ đọc: `frontend-reviewer.md:19` | đủ |
| `data-schema-reviewer` | ngôn ngữ: `data-db-migration/SKILL.md:41`; đọc `schema-conventions.md`, `docs/contracts/`: thân agent `data-schema-reviewer.md:17`; chỉ đọc: dòng 18 | đủ |
| `engineering-quality-auditor` | chỉ đọc: thân agent `engineering-quality-auditor.md:21`; đọc `CLAUDE.md` và `project-knowledge/`: `engineering-quality-gate/SKILL.md:64` (đọc tường minh, vẫn chạy); ngôn ngữ: **không có ở thân agent lẫn skill** (grep "Việt\|dấu" 2026-12-23: không khớp luật ngôn ngữ) | chép một dòng luật ngôn ngữ vào thân agent |
| `ops-incident-investigator` | chỉ đọc, không thực thi: thân agent `ops-incident-investigator.md:22`; đọc `CLAUDE.md`: `ops-incident-troubleshooting/SKILL.md:40`; ngôn ngữ: **không có** (cùng grep) | chép một dòng luật ngôn ngữ vào thân agent |

Dòng chép (hai agent cuối, mục `Phạm vi`): "Báo cáo cho người dùng viết tiếng Việt có dấu (UTF-8); mã, tên file, lệnh giữ nguyên." Chỉ một dòng, không chép khối baseline.

Các quy tắc baseline khác (Comments, Testing, Safety) không nằm trong việc của reviewer: finding "coverage có thể rộng hơn" là minor do prompt `task-review.md:34` của `plan-execution` đã nêu; ngoài vòng task reviewer dùng các trục của skill của nó.

### Cơ chế

- `cli/lib/conventions.mjs:166`: thêm `omitClaudeMd` vào `SOURCE_KEYS.agent`; thêm hàm kiểm kiểu riêng cho khoá agent (một bảng nhỏ `AGENT_TYPES`, không đụng `PASSTHROUGH_TYPES` dùng chung với skill và workflow), trả thông điệp cùng dạng `khoá "omitClaudeMd" sai kiểu (cần true/false)`.
- `cli/lib/plugins.mjs:254-277` (`loadAgents`, export để test gọi trực tiếp; kiểm kiểu nằm ở `assertSourceKeys`): sau `assertSourceKeys`, gọi hàm kiểm kiểu và ném lỗi nêu file khi sai; đọc `omitClaudeMd: typeof meta.omitClaudeMd === 'boolean' ? meta.omitClaudeMd : null`. Parser đã trả boolean cho `true`/`false` (`plugins.mjs:148`).
- `adapters/_shared/agents.mjs:16` `claudeAgentMd`: thêm cặp `['omitClaudeMd', agent.omitClaudeMd === true ? true : null]` sau `isolation`. `frontmatter()` ghi boolean thành dạng trần (`write.mjs:57`) và bỏ cặp `null`. `false` không được ghi ra (mặc định của Claude Code là bật nạp). Bản Codex (`codexAgentToml`) không đụng.
- Năm file nguồn thêm `omitClaudeMd: true` sau `effort:`. Thân agent thêm vào mục `Phạm vi`: hai agent `engineering-quality-auditor` và `ops-incident-investigator` một dòng ngôn ngữ; bốn agent có `Bash` (`backend-reviewer`, `data-schema-reviewer`, `frontend-reviewer`, `engineering-quality-auditor`) một dòng an toàn: "Không đọc file bí mật (`.env`, khoá, credentials) và không chạy lệnh phá huỷ hay đổi schema." (reviewer frontend và auditor bỏ cụm "hay đổi schema" vì không liên quan). `ops-incident-investigator` không có `Bash` và đã cấm lệnh phá huỷ, đọc secret ở thân (dòng 23-24), nên không thêm. Lúc thực thi Task 2 auditor từng bị bỏ vì tưởng thân đã đủ; review cuối chỉ ra thân auditor chỉ cấm in/log secret, luật phá huỷ nằm ở skill preload, nên dòng được thêm lại cho đúng kế hoạch.
- Bump `.manifest.json` mức patch của `backend`, `frontend`, `data`, `engineering`, `ops` (`cli/lib/versions.mjs` chỉ đòi version cao hơn bản trong lock của master; patch vì không thêm năng lực mới), `npm run build`, `node cli/lib/versions.mjs --lock`.

### Thứ tự (S2 trước khi bump)

1. Task đầu: chạy `node test/validate.mjs` và `npm test`, ghi danh sách ca đỏ cơ sở vào ledger (AC4.1).
2. Cơ chế, test, năm file agent, dòng ngôn ngữ và an toàn; build; chạy contract.
3. Spike S2 trên bản build (cần người dùng đồng ý và nêu chi phí trước). Khoá không có hiệu lực, hoặc không bỏ khối baseline như mong, thì dừng ở đây: hỏi người dùng rút khoá khỏi năm file hay giữ cơ chế và để khoá tắt (`false`).
4. Chỉ sau S2: bump một lần, `build`, `versions.mjs --lock`, `npm test`.

### Bảng pin và test (đổi pin phải ghi ở đây trước)

| File | Nội dung | Việc làm |
|---|---|---|
| `test/contract/80-frontmatter.contract.mjs:157-168` | `SOURCE_KEYS.agent` có `tools/maxTurns/isolation`, không `permissionMode`; một agent mẫu build ra `maxTurns: 20`, không `isolation:` | thêm `omitClaudeMd` vào danh sách khoá kỳ vọng; thêm một ca: agent mẫu `omitClaudeMd: true` build ra dòng đó, `null` thì không có dòng, giá trị sai kiểu bị báo |
| `test/contract/40-conventions.contract.mjs`, `00-unit.contract.mjs`, `20-build.contract.mjs` | đã nhắc `SOURCE_KEYS.agent` / `disallowedTools` | đọc lại khi viết plan; chỉ sửa nếu đang ghim danh sách khoá agent đầy đủ |
| `test/floor/floor.lock.json` | `agentListing` | không đổi, không `--lock` |

Một assertion duyệt mọi agent `mode: read-only` và đòi `omitClaudeMd` đã khai (`true`, hoặc `false` tường minh để tắt riêng), thêm vào contract 80 một lần; không dùng danh sách năm tên cứng, nên agent chỉ đọc thêm sau này không bị bỏ sót và rút một agent không làm đỏ test.

### Kết quả đối chiếu sau khi sửa (Task 2, 2026-12-23; số dòng theo file sau sửa)

| Agent | Chỉ đọc | An toàn (bí mật, phá huỷ) | Ngôn ngữ | Đường đọc tài liệu project |
|---|---|---|---|---|
| `backend-reviewer` | thân `:19` | thân `:20` (mới) | `backend-code-review/SKILL.md:42-43` | skill `:54-55` |
| `frontend-reviewer` | thân `:20` | thân `:21` (mới, không có cụm "đổi schema") | `frontend-code-review/SKILL.md:46` | thân `:26-28` |
| `data-schema-reviewer` | thân `:19` | thân `:20` (mới) | `data-db-migration/SKILL.md:41` | thân `:18` |
| `engineering-quality-auditor` | thân `:22-24` | thân `:25` (mới; skill `engineering-quality-gate/SKILL.md:42,46` giữ thêm luật phá huỷ và secret) | thân `:26` (mới) | `engineering-quality-gate/SKILL.md:64` |
| `ops-incident-investigator` | thân `:23-24` | thân `:23-24` (đã có) | thân `:25` (mới) | `ops-incident-troubleshooting/SKILL.md:40` |

Severity và contract đầu ra: `core:principles` (thân agent mục `Report trả về`), nên không phụ thuộc `CLAUDE.md`. Không ô nào trỏ chỉ về `CLAUDE.md` hay `AGENTS.md`.

## Quyết định của agent từ builder check (người dùng sửa ở G1)

Builder check chạy một lần (subagent sonnet, tám câu). Phân nhóm:

- **Đã sửa tài liệu:** kiểu `omitClaudeMd` kiểm ở loader và bảng riêng của agent (câu 1); số `CLAUDE.md` 5.739 trong worktree là nền cũ trước P3, nhánh nay cắt từ master `e2029d55` và đo lại được 4.854 (câu 4); luật an toàn khi có `Bash` thêm vào AC3.1 và vào bốn agent có `Bash` (câu 5); đường cơ sở `npm test` đo ở task đầu (câu 8); mức bump patch (câu 7).
- **Nhỏ, đã quyết:** assertion theo `mode: read-only`, cho phép `omitClaudeMd: false` tường minh (câu 6); S2 phải nạp agent từ bản build của plugin, không từ `.claude/agents/` (câu 2, đưa vào AC2.1).
- **Của người dùng (hỏi ở G1):** S2 đạt trước khi bump và merge (mặc định của design), hay chấp nhận merge khi chưa kiểm hiệu lực (câu 3). Cùng thẻ có việc đồng ý chi phí S2.
- [Unverified] hook H3 (chặn đọc file bí mật) có áp cho tool call của subagent không; dòng an toàn chép vào thân agent là lớp thứ hai, không thay hook.

## Ảnh hưởng spec

Không ảnh hưởng: grep `maxTurns|isolation|omitClaudeMd` trong `docs/specs/` (2026-12-23) chỉ khớp `workflows/R22` ở chuyện `isolation: worktree` của part chạy song song, không có R nào về khoá frontmatter của agent; không thêm năng lực mới.

## Rủi ro và giả định

- **[Unverified]** khoá có hiệu lực thật trên Claude Code (S1 chỉ cho biết validator không từ chối; không phân biệt khoá đúng và sai). AC2.1 kiểm bằng S2.
- Đã kiểm ở S2: `omitClaudeMd` bỏ cả khối `@AGENTS.md` (baseline) và chỉ mục bộ nhớ tự động cùng `CLAUDE.md`. **[Unverified]** còn lại: `.claude/rules/` và `CLAUDE.md` cấp user có bị bỏ không; tài liệu tóm tắt chỉ nói rule theo đường dẫn vẫn nạp.
- **[Inference]** chất lượng review có thể đổi: reviewer mất quy ước project nằm riêng trong `CLAUDE.md` của project đích (vd lệnh build, quy ước viết test riêng) mà `project-knowledge/` không chép. Skill của reviewer yêu cầu đọc `project-knowledge/` và báo thiếu (fail-loud), nhưng chưa có phép đo. Phép đo cần eval chạy model, đang bị chặn đăng nhập (P1). `report.md` ghi rõ điều này.
- Hướng giảm rủi ro: chỉ áp cho năm agent chỉ đọc; không áp cho agent ghi, vì agent ghi cần luật commit/test/comment của baseline.
- Rút lui rẻ: xoá dòng `omitClaudeMd: true` khỏi từng file agent; cơ chế vẫn nằm yên.
- Spike S2 (AC2.1) tốn một lời gọi model nhỏ; cần người dùng đồng ý trước, và cần phiên đăng nhập được trong sandbox [Unverified: P1 từng gặp "Not logged in" ở `claude plugin eval`; `claude -p` thường có thể dùng phiên đang đăng nhập, chưa thử].

## Ngoài phạm vi

Agent ghi, `maxTurns` hay `effort` của agent, nội dung `AGENTS.md`/`CLAUDE.md`, mô tả agent, adapter Codex/Cursor/Antigravity, đo chất lượng review (chờ P1).
