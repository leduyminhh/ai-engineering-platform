# Đếm ngưỡng go-live

Dùng khi đợt có report các nguồn go-live. Script đếm bốn chỉ tiêu (0 secret, 0 Critical/High,
0 RCE, 0 KEV) từ file đã có. Script không gọi mạng và không cài tool:
```bash
node <thư mục skill>/scripts/go-live-gate.mjs --gitleaks-tree <file> --gitleaks-history <file> --trivy <file> --coverity <file> --zap <file> --nessus <file.csv> --blackduck <file.json> --sonar <file.json> --sarif <file> --kev <file.json> --fp <file.json> --accepted <file.json> --na <nguồn>=<bằng chứng>
```
- Truyền cờ của nguồn có report; cần ít nhất một cờ nguồn, không thì exit 2. `--sarif` lặp được, `--na` lặp được
  cho các nguồn khác nhau; các cờ còn lại chỉ dùng một lần.
- Exit 0 nghĩa là đọc được input, KHÔNG nghĩa là đạt. Exit 2 là lỗi đầu vào: không có kết luận; báo tên cờ và
  tên file rồi dừng. Kết luận nằm ở `overall` và `status` trong stdout JSON.
- Tên nguồn hợp lệ và điều kiện dùng `--na` ghi ở `SKILL.md`. `kev` và `sarif` không dùng được với `--na` (exit 2): file KEV là danh mục để so, không phải bề mặt hệ thống. Nguồn đã có cờ riêng cũng không khai `--na` được (exit 2).
  Mỗi `--na` hợp lệ làm `warnings` có đúng một dòng "N/A tự khai, cần người dùng xác nhận bề mặt không tồn tại"; dòng này chỉ nêu tên nguồn, bằng chứng nằm ở `thresholds.<khoá>.na`.
- `--fp` và `--accepted` là JSON mảng `{source, key, reason}`; quy tắc nhãn ở [triage-and-fix.md](triage-and-fix.md).
- File `--kev` có `vulnerabilities` rỗng, `dateReleased` thiếu hoặc không đọc được, hoặc cũ hơn 7 ngày so với ngày chạy: script ghi warning và coi nguồn `kev` như chưa có. Chỉ tiêu KEV là `chưa đo` khi không có finding KEV đếm được; finding khớp KEV vẫn `không đạt`. `dateReleased` ở tương lai không bị coi là cũ.
- Có `--trivy` thì `warnings` luôn có một dòng: script không xác minh được report đã quét với `--scanners secret`. Giữ dòng đó trong report và kiểm lệnh quét thực tế với người dùng.
- Đợt có nhiều image: `--trivy` chỉ nhận một file mỗi lần chạy (lặp cờ thì exit 2). Chạy script cho từng image với report Trivy của image đó; trạng thái chung của mỗi chỉ tiêu lấy mức xấu nhất theo thứ tự `không đạt` > `chưa đo` > `không áp dụng` > `đạt`; image thiếu report Trivy là `chưa đo`. Script không tự gộp nhiều image: người lập report gộp tay. Số đếm giữ theo từng lần chạy, không cộng giữa các image. Cách lập report: [report-template.md](report-template.md); đối chiếu digest từng image: skill `ops-deploy-release`.

| Nguồn | Cách lấy | Cờ script | Tài liệu |
|---|---|---|---|
| Gitleaks working tree | chạy tại chỗ, `--redact` | `--gitleaks-tree` | [gitleaks.md](gitleaks.md) |
| Gitleaks lịch sử git | chạy tại chỗ, `--redact` | `--gitleaks-history` | [gitleaks.md](gitleaks.md) |
| Trivy image | chạy tại chỗ, `--scanners vuln,secret` | `--trivy` | [trivy-image.md](trivy-image.md) |
| Coverity | đọc JSON đã xuất | `--coverity` | [coverity.md](coverity.md) |
| SARIF | đọc file đã xuất, lặp được | `--sarif` | [coverity.md](coverity.md) (mục SARIF) |
| ZAP | đọc JSON đã xuất; XML đọc tay | `--zap` | [zap-nessus.md](zap-nessus.md) |
| Nessus | đọc CSV đã xuất; `.nessus` đọc tay | `--nessus` | [zap-nessus.md](zap-nessus.md) |
| BlackDuck | đọc CycloneDX JSON đã xuất | `--blackduck` | [blackduck.md](blackduck.md) (mục Đọc cho ngưỡng go-live) |
| SonarQube | đọc issues JSON đã xuất | `--sonar` | [sonarqube.md](sonarqube.md) (mục Đọc cho ngưỡng go-live) |
| CISA KEV | file JSON người dùng tải về | `--kev` | [Unverified] tên trường `vulnerabilities[].cveID` và `dateReleased` theo file CISA, chưa kiểm với file thật; file rỗng, thiếu ngày hoặc cũ hơn 7 ngày thì KEV `chưa đo` (xem [report-template.md](report-template.md)) |
| Pentest | PDF hoặc md do đơn vị ATTT cung cấp; không qua script | — | [pentest.md](pentest.md) |
| ASVS L2 | checklist csv hoặc md của tổ chức; không qua script | — | [asvs-l2.md](asvs-l2.md) |
