# Kiểm tay AC2.8: chạy thật và so với mục 7 của báo cáo

- Ngày chạy: 2026-12-08, máy của người dùng (Windows), nhánh `feature/rules-audit-tool`.
- Lệnh: `node scripts/rules-audit.mjs --md --since 2026-11-04 --anon` (và bản JSON cùng tham số). Thời gian chạy khoảng 24–27 giây mỗi lần, exit 0.
- Nguồn so: mục 7 của báo cáo `.aip/runs/project-rules-audit/report.md` (cửa sổ 2026-11-04 → 12-08, 24 project).
- Không đưa tên hay đường dẫn project vào file này. Số của công cụ lấy từ lần chạy sau khi sửa hai lỗi bên dưới; số của phiên đang chạy (phiên này) tăng nhẹ giữa các lần chạy, nên con số thứ ba trở đi có thể lệch vài đơn vị so với lần chạy khác.

## Hai lỗi lộ ra ở lần chạy thật đầu tiên (đã sửa, commit `e6796d65` test đỏ rồi `1ce7e488`)

| Triệu chứng lần 1 | Nguyên nhân | Sửa |
|---|---|---|
| 42 project thay vì khoảng 24 | Subagent chạy ở thư mục con hoặc repo con có `cwd` khác phiên cha, nên mỗi thư mục thành một project 0 phiên chính | `discoverProjects` lấy `cwd` của file subagent từ phiên cha |
| Tổng trailer trước 11-24 là 44 thay vì 31 | Project cha không có `.git` quét repo con, repo con lại là project riêng nên bị đếm hai lần (báo cáo gốc đã ghi tay "không cộng dồn") | `audit` gán repo cho project sâu nhất, đếm một lần |

## So sánh sau khi sửa

| Chỉ số | Mục 7 báo cáo | Công cụ | Chênh lệch và lý do |
|---|---|---|---|
| Số project dùng aip | 24 | 26 | +2: hai thư mục scratch mỗi thư mục 1 phiên chính, báo cáo gốc không có. [Inference] báo cáo lọc tay thư mục scratch; công cụ chỉ loại thư mục tạm của hệ điều hành và đường dẫn có `scratchpad`. 24 project còn lại khớp theo tên với danh sách ở 7.1 |
| Phiên chính | 212 | 220 | +8: 2 từ hai thư mục scratch; phần còn lại [Inference] là phiên phát sinh sau lúc đo báo cáo (báo cáo ghi phiên hiện tại còn chạy; công cụ thấy project của repo này 79 phiên so với 76, và thêm vài phiên ở hai project khác); chưa quy đủ từng phiên |
| Rule 8 đã nạp, phiên chính | 81/212 (38%) | 86/220 (39,1%) | Cùng mức; chênh theo số phiên thêm |
| `&&`, rule nạp, phiên chính | 3238/10546 (31%) | 3482/11557 (30,1%) | Cùng mức |
| `&&`, rule chưa nạp, phiên chính | 3497/6277 (56%) | 5483/8873 (61,8%) | **Chênh lớn** (+2596 lệnh, +6 điểm). Chưa xác minh nguyên nhân. [Inference] mẫu số báo cáo loại một số project hoặc phiên (hai thư mục scratch và phiên mới đều có thể nằm trong chênh). Đối chiếu tay từng project chưa làm |
| `&&`, rule nạp, subagent | 3939/7494 (53%) | 3995/7722 (51,7%) | Cùng mức |
| `&&`, rule chưa nạp, subagent | 5942/8317 (71%) | 6471/9031 (71,7%) | Cùng mức |
| Skill-first, đạt/áp dụng | 92/152 (61%) | 108/188 (57,4%) | Số phiên áp dụng 188 so với 152. [Inference] định nghĩa khác: công cụ tính `MultiEdit`, `NotebookEdit` và lệnh Bash có `git commit` là hành động; báo cáo gốc chưa kiểm cùng tập; chưa đối chiếu từng phiên |
| Trailer `Co-Authored-By` trước 11-24 | 31 | 31 | Khớp (sau khi sửa đếm đôi) |
| Trailer từ 11-24 | 0 | 0 | Khớp |
| Commit của tác giả trong cửa sổ | 1439 ("commit của phiên chính") | 2213 | Khác định nghĩa: công cụ đếm mọi commit không-merge của tác giả trên nhánh đang checkout của các repo thuộc project, báo cáo gốc đếm commit của phiên chính. Không so được |
| Baseline `current` | 2 (repo này, `be-iam-parent`) | 1 | Repo này chuyển từ `current` sang `stale` giữa hai lần chạy của tôi: `AGENTS.md` ở master đổi lúc 10:09 hôm nay (commit `1a830b8e` do phiên khác), còn công cụ so với template của checkout đang chạy script (nhánh này cắt trước commit đó). Công cụ đúng với định nghĩa; số của báo cáo là trước thay đổi |
| Baseline `stale` | 9 (4 có rule 8 + 5 chưa có) | 10 | +1 là repo này (xem trên); 9 còn lại khớp |
| Baseline `no-block` | 2 | 2 | Khớp |
| Baseline `no-agents` | 11 | 13 | +2 là hai thư mục scratch |

## Điều chưa kiểm

- Chênh lệch `&&` chưa nạp phiên chính chưa tìm ra nguyên nhân; số này chưa nên dùng để so sánh với báo cáo gốc cho tới khi đối chiếu từng project.
- Không so được các chỉ số R2, R4, R6 vì công cụ không đo (đã ghi trong `--help`).
- Chưa chạy trên Linux hoặc macOS.
