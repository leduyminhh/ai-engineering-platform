# Luồng Gitflow của git-release

## Vai trò branch

| Vai trò | Ví dụ | Ghi chú |
|---|---|---|
| integration | `develop` | Có thể không có. Nguồn tách `release/*`, nhận merge-back |
| promotion chain | `staging, main` | Thứ tự merge; chặng cuối = production, nơi đặt tag. Không có `staging` → `main` |
| release | `release/1.3.0` | Tách từ integration (không có → từ chặng cuối) |
| hotfix | `hotfix/1.2.4` | Tách từ tag gần nhất trên chặng cuối |

Nguồn merge vào MỌI chặng là chính `release/*` (`hotfix/*`), không merge chặng này sang chặng khác: production chỉ
nhận đúng những gì thuộc release, kể cả khi `staging` đang lẫn code khác.

## Release

```text
develop ──●──●──────────────────────────●── (merge-back, + commit nâng dev suffix nếu có)
           \                           /
release/1.3.0 ●(chore(release))──●(fix)
               \                  \    \
staging         ●(lần finish 1)    ●(lại, vì có fix)
                                        \
main                                     ●  tag v1.3.0
```

- `release start` dừng sau khi push `release/1.3.0`.
- Mỗi lần `release finish` làm một chặng. Chặng trước chỉ xong khi chứa HEAD hiện tại của `release/*`; fix hoặc
  merge-back hotfix tạo commit mới → phải đi lại từ `staging`.

## Hotfix

- Lỗi tìm thấy khi test `release/*` (chưa lên production) → KHÔNG dùng hotfix; commit fix thẳng lên `release/*`.
- Lỗi trên production → hotfix từ tag gần nhất trên chặng cuối.
- Merge-back của hotfix: `release/*` đang mở → vào `release/*` (release sẽ mang fix về `develop` khi finish);
  không có release mở → vào integration; không có integration → bỏ merge-back.
- Hotfix không bao giờ tách từ `release/*`: branch đó chứa code chưa lên production.

## Hotfix chen ngang release đang mở

1. `release/1.3.0` đang test trên `staging`; production `v1.2.3` lỗi.
2. `hotfix start` → bảng branch ghi merge-back = `release/1.3.0` → `hotfix/1.2.4` từ `v1.2.3`.
3. `hotfix finish` (lần 1) → bump 1.2.4 + CHANGELOG ⏸ → merge vào `staging` ⏸ push → dừng test.
4. `hotfix finish` (lần 2) → merge `main` + tag `v1.2.4` → merge-back vào `release/1.3.0` (conflict dòng version và
   đầu CHANGELOG xử lý theo `conflict-rules.md`) ⏸ → `push --atomic origin main release/1.3.0 v1.2.4` ⏸.
5. `release finish` thấy `release/1.3.0` có commit mới → đưa lại lên `staging` trước, rồi mới tới `main`.

## File preview trước khi tag

Trước khi merge vào chặng cuối (release và hotfix) ghi `.aip/release/<version>-preview.md` ở gốc repo chính, tạo
`.aip/.gitignore` chứa `*` khi thiếu để file không vào commit. Chưa có "Xác nhận" của người dùng thì không merge, không tag.

```text
# Preview vX.Y.Z
- HEAD: release/X.Y.Z (hoặc hotfix/X.Y.Z) <hash>
- Điều kiện chặn (mỗi mục: có | không | chưa kiểm): worktree bẩn; tag đã tồn tại; build/test đỏ; conflict ngoài conflict-rules.md
- Version đề xuất: X.Y.Z (đã xác nhận ở `start`), trước đó <tag>
- Kế hoạch: merge vào chặng cuối → tag → merge-back → commit hậu tố dev (nếu có, chỉ release) → push (liệt kê đúng từng lệnh)
- Xác nhận: <chờ | đồng ý, ngày>
```

Trước khi ghi preview phải kiểm: chạy (hoặc nhờ người dùng chạy) build/test trên HEAD của `release/*`, và xem
conflict bằng `git merge-tree --write-tree <đích> release/X.Y.Z` cho chặng cuối và từng đích merge-back (git 2.38+, exit 1 là có conflict).
Mục nào "có" thì dừng, không xin xác nhận (conflict trong conflict-rules.md không tính); mục "chưa kiểm" nêu trong câu hỏi xác nhận.
Mỗi mục ghi kèm lệnh đã chạy; không chạy được thì ghi "chưa kiểm", không ghi "không". Chạy lại
`finish` mà HEAD của `release/*` khác dòng HEAD thì lập lại preview, "Xác nhận" về `chờ`.

## Không có integration branch

`release/*` tách từ chặng cuối; `finish` không merge-back; hotfix merge-back vào `release/*` nếu đang mở, không
thì bỏ.
