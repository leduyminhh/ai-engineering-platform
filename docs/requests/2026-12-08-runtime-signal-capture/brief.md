# Brief: Bắt tín hiệu lỗi lúc agent đang chạy làm nguồn cho evol
- Ngày: 2026-12-08
- Trạng thái: approved

## Vấn đề và loại việc
Vòng evol hiện chấm lỗi của aip **một lần, cuối request**: bước 5 của tự rà soát (`core/skills/plan-execution/references/self-review.md`) đưa cho grader diff cả nhánh, ledger, cảnh báo `check-request` và kết quả bước 1–4. **Transcript của phiên không nằm trong đầu vào**, nên các khoảnh khắc sau mất hẳn:
- người dùng **ngắt** agent giữa chừng hoặc **từ chối** một lần gọi tool;
- người dùng gõ **câu sửa** ("sai rồi", "không phải", "đã bảo là…");
- agent **tự nhận sai** ("tôi nhầm", "my mistake") rồi làm lại.

Người dùng muốn các sự kiện này thành nguồn dữ liệu cho `evol.jsonl`, để `aip-evolve` gom cụm cùng các sự cố đang có.

Loại việc: **feature cho aip**, mở rộng capability `evolution` (`docs/specs/evolution/spec.md`, R1–R5).

Điểm đặc biệt:
- Tín hiệu nằm trong **transcript của Claude Code** (`~/.claude/projects/<thư mục mã hoá>/*.jsonl`) nằm ngoài repo của project. Phiên chạy trong worktree lưu ở **thư mục khác** với gốc repo.
- Transcript chứa nguyên văn prompt và output, nên **dữ liệu nhạy cảm** hơn diff và ledger.
- Nhiều lần bị sửa là do model chứ không do aip. Chỉ những lần quy được về skill, hook, workflow hay template mới là sự cố của aip.

## Vì sao bây giờ và thành công trông thế nào
Vòng evol vừa xong part 02 (`aip-evolve`, 2026-12-08), nhưng dữ liệu chỉ có từ grader cuối request. Đếm chuỗi trên 56 transcript của repo aip (chỉ đếm, không chép nội dung): 42 lần `Request interrupted by user`, 25 lần `doesn't want to proceed`, 23 lần `tool use was rejected`. Các tín hiệu này đang có sẵn mà chưa được dùng.

Thành công (đo được):
- Ở bước tự rà soát, một script **chỉ đọc** lọc ra **danh sách tín hiệu ứng viên** từ các transcript thuộc request (gồm phiên trong worktree của request), cộng các dòng `Sự cố:` trong ledger. Mỗi tín hiệu gồm loại, thời điểm, tool liên quan và một đoạn trích ngắn đã lọc.
- Grader nhận danh sách đó làm đầu vào. Tín hiệu quy được về artifact của aip thì thành dòng `incident` với **`origin` mới cho tín hiệu runtime**, qua `evol.mjs validate` và xác nhận ở G3 như các sự cố khác.
- Agent ghi một dòng `Sự cố:` vào ledger khi tự nhận sai trong lúc chạy `plan-execution`.
- `aip-evolve` gom các incident runtime chung bảng với sự cố hiện có, không cần nhánh đọc riêng.
- Request không có transcript nào khớp (đã bị dọn, hoặc chạy bằng công cụ khác) vẫn đi hết tự rà soát như hiện nay, chỉ thiếu phần runtime.

## Goal, non-goal, anti-goal
- Goal:
  - script lọc tín hiệu từ transcript;
  - **lọc bí mật** (token, JWT, `password=`, IP) trên trích đoạn transcript trước khi đưa cho grader, và `evol.mjs validate` từ chối `evidence`/`proposal` khớp mẫu bí mật (người dùng chốt đưa vào phạm vi; phần lọc ở `aip-evolve` vẫn là follow-up riêng);
  - dòng `Sự cố:` tự ghi trong ledger;
  - đầu vào mới cho grader;
  - `origin` mới trong schema `evol.jsonl`, với số version schema và bảng phân loại tăng theo nếu cần;
  - cập nhật `self-review.md` và spec `evolution`.
- Non-goal:
  - hook mới (`UserPromptSubmit`, `PostToolUse`);
  - xuất OTel;
  - đọc transcript của Codex, Cursor, Antigravity;
  - quét transcript không gắn với request (kiểu `/insights`);
  - tự ghi vào CLAUDE.md hay memory (kiểu claude-reflect).
- Anti-goal:
  - **không chép transcript** hay đoạn trích thô vào repo của project hoặc repo aip (`evidence` vẫn ≤ 200 ký tự, qua bộ lọc);
  - không gửi dữ liệu ra dịch vụ ngoài;
  - không ghi gì khi người dùng chưa xác nhận ở G3;
  - không để phần runtime chặn merge hay làm hỏng tự rà soát khi thiếu transcript.

## Hiện trạng và tham khảo đã thấy
Đã đọc trong repo:
- `docs/specs/evolution/spec.md` (R1–R5); `docs/requests/2026-12-07-aip-evolution-loop/design.md` mục Follow-up (lọc bí mật trong `evidence`/`proposal`, biến thể tên project, ref theo cụm) và brief của request đó. Brief đó đã loại hướng "ghi sự cố ngay khi xảy ra" vì phải sửa nhiều hook và dữ liệu nhiễu.
- `core/skills/plan-execution/references/self-review.md`, `evol-schema.md` (`origin` chỉ có `grader | sweep | eval`), `evol-taxonomy.json` (13 loại, 3 nhóm, version 1), `prompts/aip-grader.md` (đầu vào không có transcript).
- `core/hooks/scripts/evol-remind.mjs` (hook chỉ ghi `os.tmpdir()`, số thao tác đọc có giới hạn), `core/hooks/hooks.json` (chưa có `UserPromptSubmit`/`PostToolUse`).
- `.claude/skills/aip-evolve/SKILL.md`: gom theo (loại, `cause.id`), lọc trước khi ghi `evolution/clusters.md`.
- `scripts/rules-audit.mjs`: đã parse transcript `~/.claude/projects` ở chế độ chỉ đọc (loại `attachment`, `assistant`, `tool_use`, gom phiên theo project và worktree). Script này dùng lại được.

Đã xem trên máy (người dùng đồng ý, chỉ đếm chuỗi): 56 transcript của repo aip; file cũ nhất là 2026-09-05, nên ở máy này transcript giữ ít nhất khoảng 3 tháng.

Tham khảo ngoài, chỉ đọc đoạn trích kết quả tìm kiếm, chưa mở toàn văn [Unverified]:
- OTel của Claude Code: event `tool_decision` (accept/reject, nguồn `user_reject`, `user_abort`…) và `user_prompt` (nội dung bị che theo mặc định), ghép theo `prompt.id`. [monitoring-usage](https://code.claude.com/docs/en/monitoring-usage), [Panther](https://docs.panther.com/data-onboarding/supported-logs/claude-code).
- Plugin cộng đồng `claude-reflect`: hook chạy mỗi prompt bắt câu sửa, xếp hàng đợi, lệnh riêng duyệt rồi ghi CLAUDE.md. [agentskill.sh](https://agentskill.sh/plugins/jeremylongshore/claude-reflect), [smithery](https://smithery.ai/skills/BayramAnnakov/claude-reflect). Một biến thể quét transcript ở hook Stop: [Worclaude](https://sefaertunc.github.io/Worclaude/reference/learnings.html).
- `/insights` của Claude Code: đọc khoảng 30 ngày phiên gần nhất, xếp điểm vướng theo tần suất, ví dụ "misunderstood intent". Chỉ có nguồn blog: [dev.to](https://dev.to/aguilera_ee/learn-claude-code-insights-40l3).
- Nghiên cứu:
  - tín hiệu cảm xúc ngầm trong prompt có ở khoảng 8% tương tác, nhiều hơn phản hồi tường minh hơn 13 lần: [arXiv 2509.18361](https://arxiv.org/html/2509.18361v1);
  - SWE-chat tách sửa, từ chối, báo lỗi, ngắt cứng: [arXiv 2604.20779](https://arxiv.org/pdf/2604.20779);
  - lần ngắt không luôn mang ý cấm hay bất mãn: [NeurIPS 2026](https://neurips.cc/virtual/2026/169099).
- Langfuse và LangSmith: tín hiệu ngầm lưu thành score trên trace; trace điểm thấp hoặc bị thumbs-down đi vào annotation queue để người xem; chưa thấy tính năng tự gom cụm. [Langfuse](https://langfuse.com/docs/observability/features/user-feedback.md), [LangChain](https://www.langchain.com/conceptual-guides/traces-start-agent-improvement-loop).
- ACE (Generator → Reflector → Curator, học từ phản hồi thực thi tự nhiên): [arXiv 2510.04618](https://arxiv.org/html/2510.04618v3).

Chưa xem:
- cấu trúc chi tiết dòng transcript cho ngắt, từ chối và lời sửa (mới đếm chuỗi);
- transcript của phiên trong worktree;
- tỉ lệ câu sửa tiếng Việt mà heuristic bắt được;
- toàn văn các bài báo.

## Hướng đã cân nhắc
- **A (chọn, người dùng chọn nguồn bắt "Transcript + tự ghi"):** ở bước tự rà soát, script chỉ đọc lọc transcript của các phiên thuộc request, cộng dòng `Sự cố:` trong ledger, thành danh sách tín hiệu ứng viên. Grader chấm danh sách này thành incident `origin` runtime, rồi qua G3. Đánh đổi:
  - không cần hook hay cấu hình mới, dùng lại parser của `rules-audit`;
  - heuristic câu sửa và lần ngắt gây nhiễu, nhưng grader và G3 lọc lại;
  - phải ghép đúng phiên với request;
  - grader tốn thêm token vì đọc thêm đầu vào.
- **B (loại): hook `UserPromptSubmit`/`PostToolUse` ghi lúc chạy, kiểu claude-reflect.** Loại vì:
  - phải nới quy tắc "hook chỉ ghi `os.tmpdir()`", mà ghi vào tmpdir thì mất khi khởi động lại máy;
  - tốn thêm một lượt node cho mỗi prompt;
  - chỉ chép lại thứ transcript đã có.
- **C (loại): xuất OTel `tool_decision`/`user_prompt` ra collector cục bộ.** Tín hiệu từ chối chuẩn nhất nhưng loại vì:
  - người dùng phải tự cài collector và biến môi trường, aip không kiểm soát được;
  - nội dung prompt bị che theo mặc định nên không thấy câu sửa;
  - lệch nguyên tắc "JSONL cục bộ, không xuất OTel" của research evolution-loop.
- **D (loại lần này): `aip-evolve` quét thẳng transcript của các project mẫu, không gắn request, kiểu `/insights`.** Bắt được cả phiên không chạy workflow. Loại vì không có bước xác nhận G3 cho từng sự cố, và bản thân transcript là dữ liệu nhạy cảm nhất. Có thể làm sau khi A cho thấy dữ liệu có ích.

## Quyết định của agent
- **Tín hiệu được tính** (người dùng chọn ba nhóm, bỏ hoàn tác git):
  - ngắt giữa chừng và từ chối tool;
  - câu sửa của người dùng, bắt bằng heuristic tiếng Việt và tiếng Anh;
  - agent tự nhận sai.

  Tín hiệu ngắt luôn đi kèm prompt kế tiếp của người dùng (nếu có) để grader phân biệt ngắt vì bất mãn với ngắt vì đổi ý.
- **Đầu ra** (người dùng chọn): incident trong `evol.jsonl`, không có file riêng.
- **Danh sách tín hiệu ứng viên** chỉ sống trong file tạm ngoài cây làm việc, giống file tạm của `evol.mjs append`. Không commit. Grader chỉ trả `evidence` ≤ 200 ký tự đã lọc.
- **Chỉ Claude Code** ở lần này. Các provider khác không có transcript cùng dạng.
- **Chỉ phiên chính** đọc ngắt, từ chối và câu sửa. Câu tự nhận sai đọc ở cả phiên chính và subagent.
- **Tự ghi `Sự cố:`** chỉ dặn trong `plan-execution` (task loop và inline), là nơi đã có ledger. Ngoài `plan-execution` chỉ dựa vào transcript.
- **Ghép phiên với request:** tên nhánh worktree không chứa slug (vd `claude/<tên ngẫu nhiên>`), nên không ghép theo tên nhánh. Ghép theo phiên mà transcript **có nhắc đường dẫn** `docs/requests/<request>` hoặc `.aip/runs/<request>`, trong thư mục transcript của gốc repo chính và của các worktree của repo đó, lọc theo khoảng thời gian từ ngày của request tới lúc chạy tự rà soát. Thẻ G3 nêu **số phiên đã ghép và số tín hiệu**; ghép được 0 phiên thì nêu rõ "không tìm thấy transcript", không báo lỗi và không chặn.
- **Lỗi của model, không quy về artifact nào của aip:** grader chỉ ghi incident khi nêu được artifact gây ra (skill, hook, workflow, template) và chỗ trong artifact đó lẽ ra phải dẫn agent làm đúng. Không nêu được thì không ghi, chỉ đưa vào `declined_to_judge`.
- **Kiểm cấu trúc transcript trước:** bước design đọc cấu trúc JSON thật của dòng ngắt, từ chối và lời người dùng (gồm phiên trong worktree và transcript subagent) trước khi chốt AC của script. Parser tách phiên chính với subagent theo cách `rules-audit.mjs` đang làm (cờ `sidechain`).
- **Schema:** thêm giá trị `origin: runtime`, giữ `schema: 1`, vì chỉ thêm giá trị nên file cũ vẫn hợp lệ. `origin: runtime` không ép loại. Loại mới trong `evol-taxonomy.json` chỉ thêm khi design có bằng chứng từ transcript thật, và khi thêm thì tăng `version`.
- **Trần cho grader:** mỗi tín hiệu trích tối đa 300 ký tự, đã qua lọc bí mật. Tối đa 50 tín hiệu mỗi request, ưu tiên từ chối tool và ngắt trước câu sửa. File tạm đặt trong `os.tmpdir()`, xoá ngay sau khi grader trả kết quả.
- **Dòng `Sự cố:`** theo mẫu dòng `Ruling:` của `ledger.mjs` (một dòng, tiền tố cố định), kèm lệnh đọc kiểu `--rulings`. Lời dặn ghi dòng này chỉ là văn bản skill, không có code kiểm, nên tần suất thấp là có thể đoán trước; transcript vẫn là nguồn chính.
- **Vị trí script:** `core/skills/plan-execution/scripts/` để được ship và chạy ở project đích. `scripts/rules-audit.mjs` không ship nên không import được; chỉ mượn cách parse, không tách lib chung.
- **Đo thành công:** tỉ lệ bác ở G3 của incident `origin: runtime` (`aip-evolve` đã báo tỉ lệ bác theo loại). Lần này không đặt ngưỡng.

## Phần đoán
- [giả định] Dòng transcript có dấu hiệu ổn định cho ngắt (`Request interrupted by user`) và từ chối tool (`tool use was rejected`, `doesn't want to proceed`) qua các bản Claude Code. Mới đếm chuỗi, chưa kiểm cấu trúc JSON hay thay đổi giữa các phiên bản.
- [giả định] Ghép phiên theo đường dẫn request được nhắc trong transcript cộng khoảng thời gian là đủ đúng. Một phiên làm hai request sẽ đóng góp tín hiệu cho cả hai.
- [giả định] Transcript còn giữ tới lúc tự rà soát. `cleanupPeriodDays` mặc định của Claude Code chưa kiểm, ở máy này thấy giữ khoảng 3 tháng.
- [giả định] 13 loại hiện có đủ chứa phần lớn tín hiệu runtime. Có thể cần thêm loại như "hiểu sai ý định" hoặc "khẳng định chưa kiểm". Nếu thêm thì tăng `version` của `evol-taxonomy.json`, và `evol.mjs validate` phải nhận cả file version cũ.
- [giả định] Đưa trích đoạn transcript vào grader (một subagent trong cùng phiên) không làm dữ liệu đi xa hơn so với phiên đang chạy.

## Định tuyến
loại-việc: feature
phạm-vi: code-be
đầu-ra-mong-đợi: script chỉ đọc lọc tín hiệu ngắt, từ chối, câu sửa và tự nhận sai từ transcript cùng dòng Sự cố trong ledger, lọc bí mật, grader chấm thành incident origin runtime trong evol.jsonl qua xác nhận G3
rủi-ro: nội dung transcript hoặc bí mật lọt vào evol.jsonl, heuristic câu sửa nhiễu làm cụm sai, ghép nhầm phiên với request, thêm chi phí token cho grader
ứng-viên-route: [workflow-feature, engineering-spec-writing]
route-đã-duyệt: workflow-feature
