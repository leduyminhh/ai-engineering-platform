# Phân quyền (authz) và multi-tenant

Tài liệu này là checklist thiết kế cho slice backend: xác thực trả lời **ai đang gọi**, phân quyền trả lời **người đó được làm gì trên tài nguyên nào**. Dùng cùng [checklist.md](../checklist.md) và [slice-workflow.md](../slice-workflow.md) khi thiết kế và review slice.

## Mục lục

- Authn vs authz
- Nơi ép quyền
- Không tin dữ liệu định danh từ client
- 401, 403 hay 404
- Multi-tenant
- Ma trận test phân quyền
- Ghi chú Java/Spring Security và Python/FastAPI
- Checklist nhanh

## Authn vs authz

- **Authn (xác thực):** xác minh danh tính từ token/session đã ký hoặc cơ chế tin cậy; thất bại trả `401`. Principal phải lấy từ token/session ở adapter, không tự dựng lại từ field client gửi.
- **Authz (phân quyền):** quyết định principal được thực hiện `action` nào trên `resource` nào; thất bại trả `403` hoặc `404` có chủ đích. Authz phụ thuộc cả role lẫn quan hệ `ownership` trên dữ liệu thật.

## Nơi ép quyền

Ép quyền ở **hai lớp** và fail closed:

- **Route/endpoint:** mặc định **default-deny** (không có khai báo cho phép thì từ chối), chỉ mở các route công khai tối thiểu như health/login. Kiểm role/scope thô ở đây để chặn sớm.
- **Use case:** kiểm quyền theo tài nguyên và `ownership` ngay trong use case (hoặc service) trước khi đọc/ghi, vì chỉ use case mới biết tài nguyên thuộc tenant/người nào. Không chỉ ẩn nút ở frontend và không tin việc FE đã kiểm.

## Không tin dữ liệu định danh từ client

- Không tin `tenant`, `userId`, `role` hoặc `ownerId` gửi từ body/query/header tự đặt; chỉ lấy từ principal đã xác thực. Client gửi kèm thì bỏ qua hoặc từ chối nếu gây nhập nhằng.
- Id truyền vào route chỉ là dữ liệu tra cứu, sau đó phải so với principal/tenant trước khi hành động (chống IDOR).

## 401, 403 hay 404

- `401`: thiếu hoặc sai thông tin xác thực (token hết hạn, sai chữ ký).
- `403`: đã xác thực nhưng role/scope không đủ.
- `404`: dùng khi trả 403 sẽ làm lộ tài nguyên của tenant/người khác tồn tại (ví dụ id thuộc tenant khác); chọn cách này **có chủ đích**, nhất quán giữa các endpoint để không tạo oracle dò id.
- Ghi rõ mã dự kiến trong spec/test cho từng nhánh; không để exception rơi thành `500`.

## Multi-tenant

Mọi bảng thuộc tenant phải có cột `tenant_id` (kể cả bảng con, bảng outbox, bảng audit cần giữ). Tenant lấy từ principal, không lấy từ payload.

- Lọc **mọi truy vấn** theo tenant từ principal: đọc theo id, list, đếm, update, delete, báo cáo; câu `WHERE tenant_id = :tenant` (hoặc filter toàn cục tương đương) không được thiếu ở repository/query nào.
- Khoá duy nhất và chỉ mục tính cả `tenant_id`; không dùng id đơn lẻ làm duy nhất toàn hệ nếu dữ liệu tách tenant.
- Test cách ly chéo: tenant B dùng id hợp lệ của tenant A phải nhận `404`/`403`, không trả dữ liệu và không thay đổi hàng của A. Kiểm cả list, get theo id, update và delete.
- Cache, khoá idempotency, file/object key và log phải mang hoặc tách theo tenant; migration thêm `tenant_id` cho dữ liệu cũ cần backfill có kiểm soát và rà lại đường đọc.
- `[Unverified]` Cơ chế lọc toàn cục theo tenant (row-level security, Hibernate filter, middleware) khác nhau theo stack/DB; mẫu dưới đây chỉ minh hoạ cách kéo principal vào use case, chưa chạy trên project thật.

## Ma trận test phân quyền

Viết bảng trước khi code để không bỏ sót tổ hợp quan trọng:

| Role | Action | Resource | Kỳ vọng |
|---|---|---|---|
| anonymous | GET /invoices/{id} | invoice | 401 |
| owner | GET /invoices/{id} | invoice của mình | 200 |
| user khác | GET /invoices/{id} | invoice cùng tenant | 403/404 |
| user tenant B | PATCH /invoices/{id} | invoice tenant A | 404 |
| admin tenant | DELETE /invoices/{id} | invoice tenant mình | 204 hoặc 403 nếu không có quyền xoá |

Bảng tối thiểu phủ role × action × resource chính, gồm đường **thiếu quyền** và đường **khác tenant**; mỗi dòng có test tương ứng.

## Ghi chú Java/Spring Security và Python/FastAPI

- **Java/Spring Security:** cấu hình `SecurityFilterChain` với `authorizeHttpRequests` default-deny; principal lấy từ `SecurityContextHolder` hoặc `@AuthenticationPrincipal`; kiểm role bằng `@PreAuthorize`/`hasAuthority` ở route và kiểm ownership/resource trong use case. Không nhận principal từ `@RequestBody`.
- **Python/FastAPI:** dependency `Depends(get_current_principal)` xác thực token và trả principal; khai dependency cho router/route theo hướng default-deny; truyền principal vào use case để kiểm ownership/resource, không lấy user/tenant từ Pydantic body.

```java
@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
  return http.authorizeHttpRequests(a -> a
      .requestMatchers("/health").permitAll()
      .anyRequest().authenticated())   // default-deny, route khác phải khai thêm
    .build();
}
```

```python
def get_principal(token: str = Depends(bearer_scheme)) -> Principal:
    return verify_jwt(token)  # thiếu/sai token -> 401, không đọc tenant từ body

@router.get("/invoices/{invoice_id}")
def get_invoice(invoice_id: str, p: Principal = Depends(get_principal)) -> InvoiceResponse:
    return service.get_invoice(invoice_id, tenant_id=p.tenant_id)  # use case kiểm ownership
```

`[Unverified]` Tên lớp/annotation cụ thể của Spring Security 6 và thư viện JWT phía FastAPI phụ thuộc phiên bản project; đối chiếu tài liệu phiên bản thật trước khi dùng.

## Checklist nhanh

- [ ] Route mới có khai báo quyền rõ ràng (không lọt vào nhánh permit-all) và test 401/403.
- [ ] Use case kiểm ownership/resource và tenant từ principal; test cross-tenant trả 404/403.
- [ ] Không đọc tenant/user/role từ body/query; có test chứng minh field client gửi bị bỏ qua hoặc từ chối.
- [ ] Bảng test role × action × resource cập nhật cho action mới.
