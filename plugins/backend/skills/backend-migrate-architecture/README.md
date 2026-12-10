# backend-migrate-architecture (recipe on-demand)

Skill migrate KIỂU kiến trúc mã nguồn của một backend project đã tồn tại sang kiểu đích
(`onion-ddd`, `hexagonal-ddd`, `hexagonal-cqrs`, `clean`, `layered`), giữ nguyên hành vi. Recipe on-demand, gọi
khi cần — không thuộc chuỗi bắt buộc init→…→implement. Project chưa có mã nguồn nghiệp vụ
thì không migrate: skill dừng và chuyển sang `backend-init`.

- Nguồn kiểu kiến trúc đích: `plugins/backend/templates/architecture/` (ship kèm qua
  `sharedAssets`).
- `plugins/backend/templates/structure/` (ship kèm qua `sharedAssets`, thư mục `structure/` cạnh
  `SKILL.md`): `structure-tool.mjs` (kiểm scan, mapping, cấu trúc; dựng trang chốt cây thư mục),
  `scan-format.md`, `structure-schema.md` và `rules/` (ArchUnit cho Java/Spring, import-linter cho
  Python; kiểu `clean` dùng `CleanArchitectureTest.java` và `clean.importlinter`, kiểu
  `hexagonal-cqrs` dùng `CqrsArchitectureTest.java` và `cqrs.importlinter`).
- `references/` chứa heuristic nhận diện + ánh xạ file→tầng, quy trình quét và bảng ánh xạ theo
  lô, vòng chốt cấu trúc thư mục đích.
- Đảm bảo production-ready qua 6 gate G1–G6 (xem SKILL.md): baseline xanh, characterization
  test, xanh-mỗi-bước, kiểm chiều phụ thuộc, hồi quy toàn bộ, 1 task = 1 commit.
