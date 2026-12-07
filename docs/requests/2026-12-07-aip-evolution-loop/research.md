# Research: chuẩn, SDK và project tham khảo cho vòng tiến hoá plugin aip
- Ngày: 2026-12-07
- Phạm vi: tìm kiếm web (kết quả tìm kiếm và trích đoạn), chưa đọc toàn văn bài báo hay tài liệu nào.
- Nhãn: **[Unverified]** = chỉ thấy qua trích đoạn hoặc trang của nhà cung cấp; **[Inference]** = suy luận của agent khi áp vào aip.

## Tóm tắt

Chưa thấy một chuẩn chính thức nào cho "plugin tự tiến hoá". Có ba nhóm nguồn dùng được:

1. **Phân loại lỗi agent** (MAST, bảng của Microsoft): cho bảng phân loại sự cố có căn cứ thay vì tự nghĩ.
2. **Vòng sửa nội dung từ phản hồi** (ACE, GEPA, các bài về thư viện skill tự tiến hoá, skill-creator của Anthropic, cookbook của OpenAI): cho cấu trúc vòng sinh → phản tư → tuyển chọn, và bài học về quản lý vòng đời thư viện skill.
3. **Hạ tầng đo và ghi** (OpenTelemetry GenAI, Inspect AI, LangSmith/Braintrust, postmortem của Google SRE, telemetry của VS Code): cho hình dạng bản ghi, cách biến lỗi thật thành ca hồi quy, cách theo dõi việc sửa và nguyên tắc thu dữ liệu tối thiểu.

Kết luận áp cho brief (chi tiết ở mục cuối): giữ hướng A, nhưng (a) lấy bảng phân loại từ MAST làm khung, (b) đo độ khớp giữa agent chấm và người xác nhận, (c) mỗi cụm lỗi đã sửa phải sinh một ca eval hồi quy, (d) skill `aip-evolve` theo ba vai sinh, phản tư, tuyển chọn, có bước loại bỏ chứ không chỉ thêm.

## 1. Phân loại lỗi agent

| Nguồn | Nội dung chính | Dùng cho aip |
|---|---|---|
| [MAST: Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) | 14 kiểu lỗi trong 3 nhóm: đặc tả và thiết kế hệ thống, lệch giữa các agent, kiểm chứng và kết thúc. Độ khớp giữa người gán nhãn Cohen's κ = 0,88 **[Unverified: số lấy từ trích đoạn]**. Có bộ chấm LLM theo bảng này. | Khung cho bảng phân loại sự cố: 13 loại trong brief xếp được vào 3 nhóm của MAST. |
| [Taxonomy of failure modes in agentic AI systems (Microsoft)](https://www.microsoft.com/en-us/security/blog/2025/04/24/new-whitepaper-outlines-the-taxonomy-of-failure-modes-in-ai-agents/) | Tách lỗi an toàn và lỗi bảo mật, lỗi mới riêng của agent và lỗi có sẵn. Có bản cập nhật 2026 **[Unverified]**. | Gợi ý tách trục "mức" khỏi trục "an toàn": hook để lọt là lỗi bảo mật, khác lỗi chất lượng. |

[Inference] Bảng có phiên bản và có định nghĩa từng loại là điều kiện để hai lần chấm cùng một request ra cùng loại; MAST đo điều này bằng κ.

## 2. Vòng sửa nội dung từ phản hồi

| Nguồn | Nội dung chính | Dùng cho aip |
|---|---|---|
| [ACE: Agentic Context Engineering](https://arxiv.org/abs/2510.04618) | Coi context như "playbook" tiến hoá qua ba vai: sinh (generation), phản tư (reflection), tuyển chọn (curation). Cập nhật từng mục nhỏ thay vì viết lại cả bản, để tránh "brevity bias" (tóm gọn làm mất chi tiết) và "context collapse" (viết lại nhiều vòng làm mất dần nội dung). | Skill aip là playbook. `aip-evolve` nên đề xuất sửa cục bộ (một mục, một dòng) có bằng chứng, không viết lại cả skill. |
| [GEPA: Reflective Prompt Evolution](https://arxiv.org/abs/2507.19457), có trong [DSPy](https://dspy.ai/api/optimizers/GEPA/overview/) | Tối ưu prompt bằng phản tư trên vết chạy, giữ tập ứng viên trên biên Pareto (mỗi ứng viên giỏi ở ít nhất một ca) thay vì chỉ giữ bản điểm cao nhất. | [Inference] Khi hai bản sửa skill cùng đạt, giữ bản không làm tụt ca nào; khớp với cổng "không tụt" của `eval-baseline.mjs`. |
| [Anthropic skill-creator](https://github.com/anthropics/skills/tree/main/skills/skill-creator) | Vòng viết skill → chạy eval → đo (tỉ lệ đạt, thời gian, token) → sửa; dùng agent độc lập context sạch để chấm **[Unverified: chi tiết các vai Executor/Grader/Comparator/Analyzer lấy từ bản sao, chưa đối chiếu repo gốc]**. | Agent chấm của aip nên chạy context sạch, chỉ nhận diff, ledger và bảng phân loại, không nhận hội thoại đã làm việc. |
| [OpenAI cookbook: self-evolving agents](https://cookbook.openai.com/examples/partners/self_evolving_agents/autonomous_agent_retraining) **[Unverified: URL theo kết quả tìm kiếm]** | Vòng: chạy → LLM-as-judge chấm → người phản hồi → sửa prompt → chạy lại; người giữ quyền duyệt bản sửa. | Khớp với lựa chọn "agent độc lập + người dùng xác nhận". |
| [Ratchet (arXiv 2605.22148)](https://arxiv.org/html/2605.22148v1) **[Unverified]** | Cho rằng điểm nghẽn của thư viện skill tự tiến hoá là quản lý vòng đời (loại bỏ, giới hạn dung lượng, hướng dẫn viết), không phải chất lượng từng skill: thư viện tụt vì phình, trùng, hoặc cắt quá sớm. | `aip-evolve` cần đề xuất cả gộp và bỏ nội dung, không chỉ thêm. aip đã có `npm run overlap` để thấy trùng. |
| [Dynamic Agent Skills: lifecycle survey (arXiv 2607.10113)](https://arxiv.org/abs/2607.10113) **[Unverified]** | Mô tả thư viện skill: agent đề xuất cập nhật, kiểm, rồi mới nhận; nêu benchmark còn thiếu số đo theo thời gian và khoảng cách giữa dùng và có ích. | Ủng hộ việc ghi version core/plugin trong mỗi bản ghi để đo trước/sau. |
| [EvoSkills (arXiv 2604.01687)](https://arxiv.org/abs/2604.01687), [OpenSkill (arXiv 2606.06741)](https://arxiv.org/pdf/2606.06741), [Skill-V (arXiv 2610.11781)](https://arxiv.org/pdf/2610.11781) **[Unverified: chỉ thấy tóm tắt hoặc tiêu đề]** | Kiểm skill mới bằng bộ kiểm thay thế (surrogate verifier) hoặc tác vụ ảo tự dựng khi không có đáp án thật. | [Inference] Với aip, bộ kiểm là `evals/` và `npm test`; không cần tự dựng tác vụ ảo. |
| [Voyager](https://arxiv.org/abs/2305.16291), [Reflexion](https://arxiv.org/abs/2303.11366) | Thư viện skill tăng dần có kiểm; phản tư bằng lời sau mỗi lần thất bại. | Nền của các nguồn trên; không thêm gì riêng. |

## 3. Hạ tầng đo, ghi và theo dõi

| Nguồn | Nội dung chính | Dùng cho aip |
|---|---|---|
| [OpenTelemetry GenAI semantic conventions](https://opentelemetry.io/docs/specs/semconv/gen-ai/) | Tên thuộc tính chuẩn cho span của agent và model (`gen_ai.*`); phần event còn ở trạng thái development. Chưa thấy quy ước cho kết quả eval **[Unverified]**. | [Inference] Không cần xuất OTel. Chỉ mượn tên trường khi trùng nghĩa (vd tên model) để sau này đổi được. |
| [Inspect AI (UK AISI)](https://inspect.aisi.org.uk/) | Eval gồm dataset, solver, scorer; log `.eval` có cấu trúc, xem lại được. | [Inference] Ca hồi quy sinh từ sự cố giữ đúng hình dạng case hiện có của `evals/` (prompt + grader), không đổi khung. |
| [LangSmith](https://www.langchain.com/conceptual-guides/traces-start-agent-improvement-loop), [Braintrust: biến lỗi production thành test hồi quy](https://www.braintrust.dev/articles/turn-llm-production-failures-into-regression-tests) **[Unverified: trang của nhà cung cấp]** | Vết chạy điểm thấp vào hàng đợi người xem; người duyệt xong mới thành ca hồi quy cố định. LangSmith có "Align Evals" để hiệu chỉnh bộ chấm LLM theo nhãn người. | Hai ý dùng trực tiếp: (1) sự cố đã xác nhận mới vào bộ dữ liệu; (2) đo độ khớp giữa agent chấm và người xác nhận. |
| Hiệu chỉnh LLM-as-judge (nhiều bài, vd [Judging LLM-as-a-Judge](https://arxiv.org/abs/2306.05685)) | Bộ chấm LLM lệch theo vị trí, độ dài, tự ưu tiên; đo độ khớp với người bằng kappa; hiệu chỉnh lại khi đổi model hay prompt **[Unverified: tổng hợp từ trích đoạn]**. | Mỗi lần người dùng sửa hay bác một sự cố ở G3 là một nhãn người; tỉ lệ bác theo loại là số đo độ tin của agent chấm. |
| [Google SRE: Postmortem culture](https://sre.google/sre-book/postmortem-culture/) và [workbook](https://sre.google/workbook/postmortem-culture/) | Postmortem không đổ lỗi; mỗi postmortem có action item có người nhận và được theo dõi tới khi đóng; phân loại action item (Investigate, Mitigate, Repair, Detect, Prevent). | Cụm lỗi trong `evolution/clusters.md` cần trạng thái và request sửa, như action item. Loại "Detect" khớp việc thêm check vào `check-request.mjs`. |
| [VS Code telemetry](https://code.visualstudio.com/docs/configure/telemetry) và [hướng dẫn cho extension](https://code.visualstudio.com/api/extension-guides/telemetry) | Extension phải tôn trọng cài đặt tắt telemetry, thu tối thiểu, không thu dữ liệu cá nhân. | Bản ghi chỉ ở máy người dùng; gom là lệnh người dùng tự chạy; mặc định không có mã nguồn. Khớp brief. |
| [Claude Code hooks](https://code.claude.com/docs/en/hooks) | `SessionEnd` chạy khi phiên kết thúc, hợp cho ghi số liệu; `Stop` có `stop_hook_active` để tránh lặp **[Unverified: từ trích đoạn; chưa xác nhận `Stop` nhận `additionalContext`]**. | Hook nhắc nên dùng cơ chế mà `gate-stop.mjs` đang dùng (đã chạy được), không dựa vào trường chưa kiểm. |
| [Agent Skills (agentskills.io)](https://agentskills.io/) | Định dạng skill mở, đã chuyển cho tổ chức trung lập quản lý **[Unverified]**. Không có phần nào về tiến hoá hay telemetry. | Không ảnh hưởng thiết kế. |

## 4. Điều chưa tìm thấy

- Chuẩn chung cho định dạng "bản ghi sự cố của agent": không có. MAST là bảng phân loại, không phải định dạng.
- Quy ước OTel cho kết quả eval: chưa thấy.
- Số đo công khai về việc "lượt quét độc lập sau review" bắt thêm bao nhiêu bug: không thấy.
- Chưa đọc toàn văn bài nào; mọi con số trong file này lấy từ trích đoạn.

## 5. Áp vào brief `aip-evolution-loop`

Mỗi điểm dưới đây là đề xuất của agent, sẽ ghi vào brief dưới dạng quyết định của agent:

1. **Bảng phân loại theo 3 nhóm của MAST**: quy trình và đặc tả (bỏ cổng, sai route hoặc skill, AC phải nới, tràn phạm vi, request chưa đóng, docs lệch code, skill dạy lệnh sai); phối hợp agent (vòng sửa nhiều, review bỏ sót); kiểm chứng và kết thúc (test đỏ sau merge, eval tụt, hook chặn nhầm, hook để lọt). Mỗi loại một câu định nghĩa và một ví dụ, để hai lần chấm ra cùng loại. Thêm trục `an-toàn` (có/không) theo Microsoft.
2. **Đo độ tin của agent chấm**: mỗi sự cố ghi `xác-nhận: đồng ý | sửa | bác`; `aip-evolve` báo tỉ lệ bác theo loại. Loại có tỉ lệ bác cao thì sửa định nghĩa trước khi tin cụm của nó. Chưa cần tính kappa (chỉ có một người gán nhãn).
3. **Lỗi đã sửa thành ca hồi quy**: mỗi cụm đóng trong `evolution/clusters.md` phải trỏ tới một ca `evals/` hoặc một check tất định (test, `check-request`, hook) bắt lại lỗi đó; không có thì cụm chưa đóng. Theo LangSmith/Braintrust và action item loại Detect/Prevent của SRE.
4. **`aip-evolve` theo ba vai của ACE**: sinh (gom cụm từ bản ghi), phản tư (tìm skill, mục, dòng gây ra), tuyển chọn (đề xuất sửa cục bộ, gồm cả gộp và bỏ nội dung theo Ratchet, kiểm `npm run overlap`). Không viết lại cả skill.
5. **Cổng không tụt khi nhận bản sửa**: bản sửa skill chỉ nhận khi `eval-baseline compare` không tụt ca nào (ý Pareto của GEPA, dùng công cụ sẵn có).
6. **Agent chấm chạy context sạch**: chỉ nhận diff nhánh, ledger, cảnh báo `check-request`, bảng phân loại; không nhận hội thoại đã làm việc (theo skill-creator).
7. **Không xuất OTel, không dịch vụ ngoài**: JSONL cục bộ, mượn tên trường khi trùng nghĩa.
