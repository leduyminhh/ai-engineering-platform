---
name: engineering-quality-gate
description: "Chạy quality gate (SonarQube, Black Duck), review bảo mật source theo OWASP/ASVS, map lỗ hổng sang CWE. Đọc report SARIF, bump dependency dính CVE, đếm ngưỡng go-live từ Gitleaks, Trivy. Dùng khi người dùng muốn \"quét sonar\", \"dependency dính CVE\", \"finding trong report SARIF\", \"ngưỡng go-live\". Không dùng khi cần quy trình bảo mật đầy đủ → workflow-security-review."
order: 9
title: "[Chất lượng] Quality Gate — SonarQube + Black Duck + review bảo mật source-first, triage, fix, report"
runsIn: execute
invoke: per-request
---

# Quality Gate (capability engineering)

Điều phối một vòng **quality + security gate** trên mã nguồn qua **hai chiều bổ trợ nhau**:

1. **Tool gate** — findings **chất lượng** (SonarQube) và **lỗ hổng phụ thuộc** (Black Duck SCA mặc định;
   **Trivy** thay thế cho SCA/filesystem scan).
2. **Security review source-first** — **review thủ công là chính**, theo **vùng rủi ro**, **ánh xạ mỗi finding về
   OWASP Top 10 / ASVS / CWE**. Scanner chỉ **enrichment**: im lặng của scanner KHÔNG phải bằng chứng an toàn.

Sau đó **gộp**, **triage** theo severity + exploitability, **áp fix cho lỗi rõ ràng** theo `code-convention`,
rồi **xuất report** có evidence + residual risk. Đây là hướng dẫn chạy/đọc công cụ và review source (docs-only),
KHÔNG phải scanner, CI code hay codegen.

Hai chế độ truy cập, **KHÔNG dùng web API**: (a) **chạy scanner tại chỗ qua CLI** khi project có cấu hình + token
qua biến môi trường; (b) **đọc report/BOM/SARIF đã xuất sẵn**. Ngoài ra có **fix-từ-report**: đọc report cũ rồi
**áp fix an toàn trong đúng scope** của report.

Con người giữ chốt: **duyệt diff** trước merge/push (protected branch: mỗi commit). Kiểm quy ước đặt tên và
cấu trúc thư mục/file (không phải chất lượng hay bảo mật) → `engineering-convention-enforce`.

## Ranh giới an toàn

- **KHÔNG** nhập, in, log token/secret. Token đi qua **biến môi trường**; chỉ nêu **tên biến** (vd `SONAR_TOKEN`,
  `SONAR_HOST_URL`, `BLACKDUCK_URL`, `BLACKDUCK_API_TOKEN`). **Mask** mọi secret trong report/log (vd
  `sk_live_****1234`): chỉ nêu tên khoá + file:line.
- **Scope-bound.** Chỉ review/sửa trong **đúng phạm vi người dùng nêu** (diff / module / `--scope` / scope của
  report). KHÔNG lan sang module anh em, thư mục cha hay cả repo; dependency ngoài scope → cảnh báo, không phân tích.
- Không chạy lệnh phá huỷ; không đổi cấu hình server, quality gate profile, rule pack hay CI pipeline.
- **Go-live:** không ZAP active scan, không quét Nessus, không gọi server SonarQube hay Black Duck (chỉ đọc file đã
  xuất); không lệnh ghi lên SIT/UAT; không cài tool vào project (thiếu tool thì nguồn đó `chưa đo`, đề nghị người
  dùng cài hoặc đưa report đã xuất).
- **Không đọc và không in giá trị secret.** Gitleaks chạy với `--redact`; script không đọc `Secret`, `Match`,
  `Code`. Báo cáo chỉ nêu tên luật, `file:line` hoặc layer.
- **Thiếu report của nguồn bắt buộc → `chưa đo`, không ghi `đạt`** (đã có finding thì `không đạt`), theo `statusOf`
  trong `scripts/go-live-gate.mjs`. `không áp dụng` chỉ khi mọi nguồn bắt buộc của chỉ tiêu có `--na` kèm bằng chứng.
- **ASVS L2:** thiếu checklist thì ASVS `chưa đo`; agent không soạn yêu cầu ASVS, không suy ra yêu cầu từ tên mục.
- **Pentest:** agent không tự pentest, không gửi payload; chỉ đọc report đã có.
- **Áp fix** chỉ cho lỗi/vuln **rõ ràng** theo `code-convention`, giữ nguyên hành vi nghiệp vụ. Breaking-change
  thiếu test và thay đổi bảo mật rủi ro cao (viết lại auth/authorization, vòng đời JWT/session, bump major
  dependency, đổi hành vi API công khai) → **đánh dấu để người quyết**, KHÔNG auto-fix.
- Không tự commit; con người **duyệt diff** trước merge/push.
- Ngôn ngữ report **đo được** (đếm được; có file:line, CVE/CVSS, OWASP/ASVS/CWE); LUÔN nêu **residual risk**.
  KHÔNG tuyên bố "chặn / đảm bảo / loại bỏ / sửa triệt để": findings phản ánh thời điểm quét, có thể sót.

## Quy trình — quality + security gate

1. **Nạp context + dò cấu hình (trước khi quét/review).**
   Đọc CLAUDE.md / project-knowledge để nắm **ranh giới an toàn** + `code-convention.md`, và **chốt scope +
   stack** (Java/Spring, Node/React, Python, Docker…). Dò: `sonar-project.properties`, cấu hình Black Duck
   (`detect`) hoặc `trivy`, **file report có sẵn** (issues JSON, SARIF, BOM SPDX/CycloneDX, report bảo mật
   cũ), và **tên biến môi trường** chứa token. Từ đó **chọn chế độ**: chạy scanner vs đọc report vs
   fix-từ-report. Thiếu tất cả → nói rõ (fail-loud), đề nghị người cung cấp cấu hình/report thay vì tự bịa.

2. **Thu thập findings — hai chiều.**
   - *Tool gate:* chạy `sonar-scanner` + Black Duck `detect` (hoặc `trivy fs`) nếu có cấu hình + token; hoặc
     đọc report đã xuất. Chi tiết: [references/sonarqube.md](references/sonarqube.md) +
     [references/blackduck.md](references/blackduck.md).
   - *Đếm ngưỡng go-live (khi đợt có report các nguồn go-live):* chạy `node <thư mục skill>/scripts/go-live-gate.mjs`
     để đếm bốn chỉ tiêu (0 secret, 0 Critical/High, 0 RCE, 0 KEV) từ file đã có. Đọc
     [references/go-live.md](references/go-live.md) trước khi chạy: cờ, exit code, nhiều image, bảng nguồn.
     - `--na <nguồn>=<bằng chứng>` chỉ khi bề mặt đó không tồn tại và người dùng đã xác nhận; bằng chứng không được để trống.
       Tên nguồn hợp lệ: `gitleaks-tree`, `gitleaks-history`, `trivy`, `coverity`, `zap`, `nessus`, `blackduck`, `sonar`.
   - *Security review source-first:* review thủ công theo **vùng rủi ro** dùng
     [references/security-review-areas.md](references/security-review-areas.md), áp **rule engine**
     [references/security-rule-engine.md](references/security-rule-engine.md), ánh xạ OWASP/ASVS/CWE qua
     [references/owasp-asvs-cwe-mapping.md](references/owasp-asvs-cwe-mapping.md). Dùng output scanner **chỉ
     làm enrichment**, không thay cho review source. Phạm vi là diff hoặc PR thì thêm
     [references/diff-security-review.md](references/diff-security-review.md) cho dòng kiểm quyền, validate bị gỡ
     hay nới.
   **Gộp** tất cả vào một danh sách chung; mỗi finding có nguồn, severity, vị trí (`file:line` hoặc
   `component@version`), và (nếu là bảo mật) OWASP/ASVS/CWE + evidence (trích code/config/manifest).

3. **Triage.**
   Xác minh từng finding bảo mật trước theo
   [references/finding-verification.md](references/finding-verification.md): `xác nhận`, `bác bỏ` hoặc
   `chưa kiểm được`, kèm bằng chứng.
   Phân loại severity (chuẩn hoá về một trục chung), gom theo file/component, ưu tiên **blocker/critical**,
   **vulnerability có bản vá**, và **finding bảo mật có exploitability + impact rõ**. Quyết mỗi finding
   **fix / propose / defer** theo bảng quyết định trong [references/triage-and-fix.md](references/triage-and-fix.md).

4. **Fix (người duyệt diff).**
   Áp fix cho **lỗi/vuln rõ ràng** theo `code-convention`: code smell rõ, dead code, đặt tên, bug đơn giản;
   bump version dependency có bản vá; các **safe fix bảo mật** (mask/loại secret ví dụ, thay hardcoded config
   bằng biến môi trường, thêm validate khi hành vi rõ, thay API an toàn hơn khi ánh xạ hiển nhiên). **KHÔNG**
   auto-fix breaking-change thiếu test hay thay đổi bảo mật rủi ro cao — đánh dấu để người quyết. Với
   **fix-từ-report**: chỉ sửa các finding trong report, **trong đúng scope** của report. Xem
   [references/triage-and-fix.md](references/triage-and-fix.md).

5. **Verify + report.**
   Chạy lại build/test/lint (rescan nếu nhanh) xác nhận không vỡ. Xuất report theo
   [references/report-template.md](references/report-template.md): quality-gate status, bảng findings theo
   nguồn/severity/vị trí **+ cột OWASP/ASVS/CWE** cho finding bảo mật, mục **Đã sửa / Hoãn (kèm lý do) /
   Residual risk**, các bước verify đã chạy, secret đã mask. Con người **duyệt diff** trước merge/push
   (protected branch: mỗi commit).

## Dấu hiệu đang tự biện minh

| Suy nghĩ | Thực tế |
|---|---|
| "Không có token Sonar, tự suy ra kết quả quét" | Bước 1: thiếu cấu hình và report thì nói rõ (fail-loud) và xin người dùng cung cấp, không tự bịa. |
| "Scanner sạch là xong, bỏ review source" | Bước 2: output scanner chỉ là enrichment; security review source-first vẫn phải chạy và gộp chung danh sách. |
| "Auto-fix luôn lỗi auth cho nhanh" | Bước 4: thay đổi bảo mật rủi ro cao hoặc breaking thiếu test thì đánh dấu để người quyết, không auto-fix. |
| "Ghi giá trị secret vào report cho rõ" | Ranh giới an toàn: mask mọi giá trị secret, chỉ nêu tên khoá và `file:line`. |
| "Quét sạch nghĩa là đã loại bỏ lỗ hổng" | Bước 5 và ranh giới an toàn: report nêu residual risk, kết quả chỉ phản ánh thời điểm quét. |

## Quan hệ với các skill khác

- **`workflow-security-review`**: cần quy trình bảo mật đầy đủ → dùng workflow đó.
- **`backend-code-review`**: review correctness/thiết kế phần backend → dùng skill đó.
- **`frontend-code-review`**: review phần frontend → dùng skill đó.
- **`engineering-convention-enforce`**: kiểm quy ước đặt tên và cấu trúc thư mục/file, không phải chất lượng hay bảo mật → dùng skill đó.

## Verification (trước khi báo hoàn thành)

- Đã dò cấu hình, **chốt scope + stack**, và **nêu rõ chế độ** đang dùng (chạy scanner / đọc report /
  fix-từ-report).
- Findings gộp từ **cả tool gate và security review source-first**; mỗi finding có severity + vị trí; finding
  bảo mật có evidence + ánh xạ OWASP/ASVS/CWE (khi ánh xạ được).
- Fix đã áp bám `code-convention`, **trong đúng scope**; build/test/lint xanh, hoặc phần bị bỏ qua đã báo rõ.
- Report có đủ **Đã sửa / Hoãn (lý do) / Residual risk**; ngôn ngữ đo được, không tuyên bố tuyệt đối.
- Không token/secret nào lọt vào output (đã mask); con người duyệt diff trước merge/push
  (protected branch: mỗi commit).

## Bản đồ tài liệu

Nạp đúng file khi cần:

- [references/sonarqube.md](references/sonarqube.md): chạy `sonar-scanner` / đọc report, severity, quality gate.
- [references/blackduck.md](references/blackduck.md): Black Duck `detect` / BOM, Trivy thay thế, CVE + license, bump version.
- [references/security-rule-engine.md](references/security-rule-engine.md): phương pháp **review source-first**, rule theo stack, mask secret.
- [references/security-review-areas.md](references/security-review-areas.md): checklist 6 vùng rủi ro, gồm ứng dụng gọi LLM.
- [references/owasp-asvs-cwe-mapping.md](references/owasp-asvs-cwe-mapping.md): ánh xạ OWASP Top 10 ↔ ASVS ↔ CWE.
- [references/finding-verification.md](references/finding-verification.md): xác minh finding, ba kết luận kèm bằng chứng.
- [references/diff-security-review.md](references/diff-security-review.md): review theo diff, lịch sử dòng bị gỡ, nơi gọi.
- [references/triage-and-fix.md](references/triage-and-fix.md): quyết fix/propose/defer, luồng **fix-từ-report**.
- [references/report-template.md](references/report-template.md): mẫu report.
- [references/go-live.md](references/go-live.md): đếm ngưỡng go-live (cờ script, bảng nguồn).
- Nguồn go-live: [gitleaks](references/gitleaks.md), [trivy-image](references/trivy-image.md),
  [coverity](references/coverity.md) (kèm SARIF), [zap-nessus](references/zap-nessus.md),
  [pentest](references/pentest.md), [asvs-l2](references/asvs-l2.md).
