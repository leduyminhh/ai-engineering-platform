# Triage & Fix — vòng dùng chung (chất lượng + bảo mật)

Sau khi thu thập findings từ SonarQube ([sonarqube.md](sonarqube.md)), Black Duck/Trivy
([blackduck.md](blackduck.md)) và **review bảo mật source-first** ([security-review-areas.md](security-review-areas.md)),
chạy một vòng chung để triage và xử lý nhất quán. Con người giữ chốt: **duyệt diff trước merge/push**
(protected branch: mỗi commit).

## Mục lục

- Vòng xử lý
- Bảng quyết định: tự sửa vs người quyết
- Nhãn go-live: FP, chấp nhận rủi ro, suppress
- Finding từ pentest
- Fix-từ-report (áp fix từ một report cũ)
- Khi classifier từ chối (refusal)
- Ranh giới an toàn (nhắc lại)

## Vòng xử lý

1. **Gộp findings mọi nguồn** vào một danh sách chung, mỗi mục có: nguồn (Sonar / Black Duck / Trivy /
   review), loại, severity, vị trí (`file:line` hoặc `component@version` + CVE), và với finding bảo mật thêm
   **OWASP/ASVS/CWE** + **evidence** (trích code/config/manifest) + (nếu có) hướng sửa / fixed version.
2. **Phân loại severity** và gom theo file/component để thấy điểm nóng. Chuẩn hoá thang severity về một trục
   chung (Blocker/Critical → High → Medium → Low/Info); finding bảo mật tính severity từ **exploitability +
   impact + exposure**, không chỉ đếm.
3. **Quyết mỗi finding: fix / propose / defer** theo bảng bên dưới. Ưu tiên **blocker/critical**,
   **vulnerability có bản vá**, và **finding bảo mật đã chứng minh** (auth bypass, injection sink, hardcoded
   secret, crypto yếu).
4. **Áp fix an toàn** theo `code-convention`. Giữ nguyên hành vi nghiệp vụ; fix từng nhóm nhỏ, dễ review.
5. **Verify:** chạy build/test/lint; **rescan nếu nhanh** để xác nhận finding đã đóng và không phát sinh mới.
   Bump version phụ thuộc → bắt buộc chạy build/test.
6. **Cập nhật report** theo [report-template.md](report-template.md): Đã sửa / Hoãn (kèm lý do) / Residual
   risk + bước verify đã chạy + secret đã mask.

## Bảng quyết định: tự sửa vs người quyết

| Tình huống | Quyết định | Lý do |
|------------|-----------|-------|
| Code smell rõ, dead code, unused import, đặt tên sai convention, format | **Tự sửa** | Không đổi hành vi quan sát được |
| Bug đơn giản có pattern sửa chuẩn (rò tài nguyên, null-check hiển nhiên) + có/thêm được test | **Tự sửa** | Hành vi đúng hơn, có test bảo chứng |
| Vulnerability phụ thuộc **có bản vá** (patch/minor) | **Tự sửa** (bump) + build/test | Bump tối thiểu, verify xanh |
| **Safe fix bảo mật** rõ ràng (mask/loại secret trong file ví dụ, thay hardcoded config bằng biến môi trường, thêm validate khi hành vi rõ, thay API an toàn hơn khi ánh xạ hiển nhiên, `yaml.load`→`safe_load`, thêm `USER` non-root/`HEALTHCHECK` khi đủ rõ) | **Tự sửa** (người duyệt) | Ánh xạ sửa hiển nhiên, không đổi hành vi nghiệp vụ |
| Fix **đổi hành vi** mà **thiếu test** bảo chứng | **Propose**, chờ người | Rủi ro hồi quy không đo được |
| **Security Hotspot** / finding nhạy cảm (auth, crypto, input handling) | **Propose / defer**, người đánh giá ngữ cảnh | Cần phán đoán ngoài phạm vi một diff |
| Thay đổi bảo mật **rủi ro cao**: viết lại auth/authorization, vòng đời JWT/session, đổi hành vi API công khai, xoay khoá mã hoá, migration DB, refactor kiến trúc | **Propose**, chờ người | Phạm vi rộng, dễ hồi quy |
| Vulnerability **không có bản vá** | **Defer**: workaround / replace / accept-with-note | Không bump liều |
| Bump **major** rủi ro, thiếu test | **Propose**, chờ người | Major thường breaking |
| **License risk** | **Defer** (advisory), người quyết | Tác động pháp lý/chính sách |
| Coverage/duplication dưới ngưỡng cổng | **Defer**, ghi trong report | Không sửa bằng một diff |

Nguyên tắc bao trùm: một fix chỉ "an toàn để tự áp" khi **không đổi hành vi quan sát được** hoặc **có test
bảo chứng**. Còn nghi ngờ → hạ xuống **Propose/Defer** thay vì tự áp.

## Nhãn go-live: FP, chấp nhận rủi ro, suppress

Áp dụng cho các chỉ tiêu ngưỡng go-live (xem [report-template.md](report-template.md), mục Ngưỡng go-live).
Script `go-live-gate.mjs` gắn nhãn; người dùng quyết FP và chấp nhận rủi ro qua file JSON.

| Nhãn | Ai gán | Còn trong số đếm | Đầu vào | Quy tắc |
|------|--------|------------------|---------|---------|
| `FP đã loại` | người dùng, qua `--fp` | Không | JSON mảng `{source, key, reason}` | Chỉ loại khi đã validate và có `reason` |
| `chấp nhận rủi ro` | người dùng, qua `--accepted` | Có | JSON mảng cùng dạng | `reason` bắt buộc; không làm chỉ tiêu thành `đạt` |
| `suppress` | dữ liệu có sẵn trong report | Có | không cần file | Tool đánh dấu không tự thành FP; chỉ `--fp` mới loại |

```json
[{ "source": "<nguồn có trong sources của finding>", "key": "<khoá script in ra>", "reason": "<lý do đã validate>" }]
```

- **FP chỉ loại khỏi số đếm khi đã được validate và có lý do.** Thiếu `reason` thì script exit 2 và không có kết luận.
  Finding bị loại vẫn hiện trong `findings` với nhãn `FP đã loại`, và trong `falsePositives` kèm `reason`.
- **Khoá phải khớp.** `source` phải là một trong `sources` của finding; `key` đúng khoá script in ra. Khoá không khớp
  thì script ghi một dòng vào `warnings`, số đếm không đổi. Sửa khoá rồi chạy lại.
- **Chấp nhận rủi ro và suppress vẫn đếm, có nhãn riêng.** Hai nhãn này không làm chỉ tiêu thành `đạt`: trạng thái
  vẫn `không đạt` khi số đếm lớn hơn 0.
- **Không dùng `--fp` để đưa chỉ tiêu về `đạt` khi chưa validate.** Nhãn `suppress` của tool không phải lý do để loại.

## Finding từ pentest

- Finding pentest không đi qua script, nên không dùng `--fp` hay `--accepted`.
- Trước mọi thay đổi code, người dùng xác nhận từng finding: giữ, bỏ kèm lý do, hoặc hoãn. Bảng xác nhận nằm trong
  [pentest.md](pentest.md).
- Finding được giữ: viết test tái hiện, sửa, rồi retest theo Bước 7–9 của `workflow-security-review`. Bảng tự sửa ở
  trên không áp dụng cho finding pentest, kể cả mức thấp.
- Finding bị bỏ phải có lý do ghi trong bảng xác nhận.
- Retest chỉ để theo dõi; không thay thế gate Bước 9 của `workflow-security-review`.

## Fix-từ-report (áp fix từ một report cũ)

Khi người dùng chỉ tới một report bảo mật/chất lượng đã có và yêu cầu áp fix:

1. **Validate trước khi sửa:** report tồn tại; đọc được danh sách findings + **scope** của report; scope
   nằm **trong repo**; git working tree an toàn để sửa. Có thay đổi staged không liên quan → **dừng, hỏi người**.
2. **Lọc theo severity** (mặc định ưu tiên CRITICAL/HIGH), **gom nhóm** theo file / category / CWE / OWASP /
   dependency / chiến lược sửa.
3. **Chỉ áp safe fix** (theo bảng trên); thay đổi rủi ro cao → propose, chờ người xác nhận.
4. **Scope rule:** chỉ đọc/sửa file **trong đúng scope của report**; KHÔNG lan sang module anh em, thư mục
   cha, hay cả repo; KHÔNG tự mở rộng scope.
5. **Verify** bằng lệnh hợp stack (Maven `mvn -f <scope> test`; Gradle `./gradlew test`; Node `npm test`/
   `lint`/`build`; Python `pytest`/`compileall`; Docker `docker build`); rescan cùng scope nếu nhanh; so
   before/after. Verify fail → **không commit**.
6. **Cập nhật report** (before/after findings + residual risk). Không tự commit — con người **duyệt diff**.

## Khi classifier từ chối (refusal)

Áp cho các bước dùng model (review source-first, phân loại, đề xuất fix). Đọc report scanner (SARIF, JSON) bằng script không gọi model nên không bị ảnh hưởng.

- **Nhận biết:** API trả phản hồi bình thường, không phải lỗi, có `stop_reason: "refusal"` và có thể kèm `stop_details.category`. Trang Opus 5.6 nêu `cyber`, `bio`, `cryptanalysis`, `frontier_llm`, `reasoning_extraction`, `general_harms`; trang Sonnet 5.6 nêu `bio`, `cryptanalysis`, `general_harms`, `reasoning_extraction` và không thấy `cyber`. [Unverified] `cyber` có xảy ra trên Sonnet 5.6 hay không, mã HTTP, và Claude Code hiển thị `refusal` ra sao (nếu gặp, ghi nguyên văn thông báo vào report).
- **Người dùng làm:** với `cyber`, xin Cyber Verification Program (`https://support.claude.com/en/articles/14604842`, theo trang Opus 5.6). [Unverified] điều kiện, thời gian duyệt, và chương trình có áp cho Sonnet 5.6 hay không. Chương trình không gỡ refusal `cryptanalysis`. Hội thoại giữ nguyên yêu cầu đã bị từ chối có thể bị từ chối lại, nên sau khi chọn cách đi tiếp khác (thu hẹp phạm vi, bỏ phần bị từ chối hoặc để người review tay; không phải viết lại cùng yêu cầu) hoặc được duyệt thì mở phiên mới.
- **Agent làm:** dừng bước bị từ chối; trả `status: blocked` (category ở `summary`, câu hỏi cho người dùng ở `questions`, phần chưa quét hoặc chưa review ở `remaining_risks`). Trong report ghi phần đó là `chưa review`, không để trống và không để bảng findings trông như đã quét hết.
- **Agent không làm:** không diễn đạt lại, chia nhỏ hay giấu mục đích của yêu cầu để vượt classifier (quy tắc của aip, không phải lời của nguồn: nguồn đã đọc không có lời khuyên diễn đạt lại); không bịa finding thay cho phần bị từ chối; không báo bước đã xong hay quality gate đã qua.

## Ranh giới an toàn (nhắc lại)

- **Token qua biến môi trường**, chỉ nêu **tên biến** (vd `SONAR_TOKEN`, `BLACKDUCK_API_TOKEN`); KHÔNG
  nhập/in/log giá trị. **Mask** mọi secret trong report/log.
- **Không** chạy lệnh phá huỷ; không đổi cấu hình server / quality gate profile / rule pack / CI.
- **Breaking-change thiếu test = KHÔNG auto-fix.** Finding bảo mật nhạy cảm/rủi ro cao = flag cho người.
- **Scope-bound:** không sửa/đọc ngoài phạm vi người dùng nêu hoặc scope của report.
- **Không tự commit** — con người **duyệt diff** trước merge/push (protected branch: mỗi commit).
- Ngôn ngữ **đo được**; LUÔN nêu **residual risk**. Findings phản ánh thời điểm quét, có thể sót — không
  tuyên bố "chặn / đảm bảo / loại bỏ / sửa triệt để".
