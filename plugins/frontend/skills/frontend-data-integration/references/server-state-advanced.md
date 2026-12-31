# Server-state nâng cao — query key, cache, mutation, phân trang

Tài liệu tham chiếu cho `frontend-data-integration`, bước I4–I5. Áp cho TanStack Query; đối chiếu phiên bản
thật của project (v4 hay v5) trước khi dùng tên API.

## 1. Query key

- Key là **hợp đồng cache**: dùng mảng có cấu trúc `['<domain>', ...tham số]`; mọi tham số ảnh hưởng dữ liệu
  (id, bộ lọc, trang, ngôn ngữ) phải nằm trong `queryKey`. Thiếu một tham số → cache trả dữ liệu của bộ lọc
  khác; thừa tham số không ảnh hưởng → cache bị chia nhỏ vô ích.
- Tập trung hằng key cạnh hook ở segment `api`; v4 và v5 đều nhận mảng, khác chữ ký hook (`useQuery({ queryKey, queryFn })`
  ở v5, `useQuery(queryKey, queryFn, options)` ở v4).

## 2. Cache: `staleTime` và `gcTime`

- `staleTime`: thời gian dữ liệu còn được coi là tươi, không tự refetch khi mount/focus. `gcTime` (v5; v4 tên
  là `cacheTime`): thời gian giữ cache sau khi không còn observer.
- Đặt theo loại dữ liệu (danh mục ít đổi: `staleTime` dài; dữ liệu giao dịch: ngắn hoặc mặc định). Không đặt
  `staleTime: 0` cho toàn app rồi tự refetch bằng `useEffect`.

## 3. Invalidate và mutation

- Mutation xong thì `invalidateQueries({ queryKey: ['<domain>'] })` đúng nhánh key liên quan (kể cả danh sách
  chứa bản ghi vừa đổi), không `invalidateQueries()` toàn bộ.
- Optimistic update chỉ khi cần phản hồi tức thì và có đường `rollback`: `cancelQueries` → chụp snapshot →
  `setQueryData` → trong `onError` khôi phục snapshot → `onSettled` invalidate để đồng bộ lại server.
  Không optimistic cho thao tác tiền/không thể hoàn tác nếu server từ chối.

## 4. Phân trang, vô hạn và prefetch

- Lọc, tab, trang, sắp xếp cần chia sẻ, bookmark hoặc quay lại bằng Back: đặt ở URL search params và lấy
  `queryKey` từ đó (đọc, kiểm kiểu, đặt mặc định rồi đưa vào key). Không chép sang store hay `useState` để đồng bộ
  hai chiều; store chỉ giữ trạng thái tạm. Không đưa token hay dữ liệu cá nhân lên URL.
- React Router: `setSearchParams` mặc định thêm một mục lịch sử; ô tìm kiếm ghi URL theo từng phím thì truyền
  `{ replace: true }` ([setter](https://api.reactrouter.com/v7/types/react-router.SetURLSearchParams.html),
  [`NavigateOptions`](https://api.reactrouter.com/v7/interfaces/react-router.NavigateOptions.html)).
- Danh sách phân trang thường: đưa số trang vào `queryKey`; giữ dữ liệu trang trước bằng `placeholderData`
  (v5) / `keepPreviousData` (v4) khi cần tránh nháy.
- Cuộn vô hạn: `useInfiniteQuery` với `getNextPageParam` và key không chứa trang; không tự gộp mảng bằng state.
- `prefetchQuery` khi biết trước người dùng sắp mở (hover/chuyển trang) và dữ liệu dùng chung `staleTime`;
  không prefetch tràn các trang chưa chắc mở.

## 5. Huỷ request và race

- `queryFn` nhận `signal`: truyền `AbortSignal` xuống `api-client` để huỷ request cũ khi key đổi hoặc component
  unmount. Không bỏ qua signal rồi tự tin dữ liệu đến không lệch thứ tự.
- Không tự `fetch` trong `useEffect` rồi `useState`; mọi server-state đi qua hook TanStack Query.

## 6. Đăng xuất và phạm vi cache

- `logout` phải xoá cache người dùng: `queryClient.clear()` hoặc `removeQueries` theo key gắn `userId`; nếu
  không, người đăng nhập sau đọc thấy dữ liệu người trước.
- Khi dữ liệu phụ thuộc người dùng, gắn `userId` vào `queryKey` để không dùng chung cache; không lưu token vào
  cache hay query key. Luồng 401/xoá phiên theo `architecture/references/security-and-auth.md`.

## 7. Đặt chỗ theo kiến trúc

- **Feature-Based:** hook và hằng key trong `features/<domain>/api`; không đặt trong `components`.
- **FSD:** hook ở segment `api` của `entities/<x>` hoặc `features/<x>`; key công khai qua public API nếu slice khác cần.
- **Micro-FE:** mỗi remote tự sở hữu client/cache của mình; nếu host chia sẻ cache thì chốt contract key, không
  import chéo key giữa các remote.

## 8. Test bằng msw

- Kiểm qua thứ người dùng thấy (Testing Library) với handler **msw**, không soi ruột cache hay gọi API nội bộ của
  TanStack Query.
- Invalidation: handler trả dữ liệu mới ở lần gọi thứ hai, assert UI cập nhật sau mutation.
- Optimistic/rollback: handler mutation trả lỗi, assert UI trở về giá trị cũ và hiện thông báo.
