# Bất đồng bộ: `@Async`, ngữ cảnh qua thread, event loop

Reference thực hành cho slice có việc chạy bất đồng bộ. Lỗi ở đây thường lọt test luồng chính. Đọc cùng [resilience-cache.md](resilience-cache.md) (timeout, bulkhead) và [messaging-outbox.md](messaging-outbox.md) khi việc phải sống qua restart.

## Mục lục

- `@Async` đi qua proxy
- Ngữ cảnh bảo mật và log
- Executor có giới hạn
- Blocking trong `async def`
- Checklist nhanh

## `@Async` đi qua proxy

- Cần `@EnableAsync` trên một lớp `@Configuration` ([Spring: scheduling](https://docs.spring.io/spring-framework/reference/integration/scheduling.html)); thiếu thì `@Async` không có tác dụng và method chạy đồng bộ.
- Ở chế độ mặc định (proxy), **gọi nội bộ** trong cùng class không qua proxy: method chạy đồng bộ trên thread của người gọi, không báo lỗi ([Spring: scheduling](https://docs.spring.io/spring-framework/reference/integration/scheduling.html)). Tách method sang bean khác.
- Kiểu trả về là `void` hoặc kiểu `Future` như `CompletableFuture`. Với `void`, exception không về tới người gọi và mặc định chỉ được log; cần xử lý thì khai `AsyncUncaughtExceptionHandler` ([cùng trang](https://docs.spring.io/spring-framework/reference/integration/scheduling.html)).

## Ngữ cảnh bảo mật và log

- `SecurityContext` mặc định gắn theo thread. Bọc executor bằng `DelegatingSecurityContextAsyncTaskExecutor` và không truyền `SecurityContext` cố định, để lấy context của thread gửi việc ([Spring Security: concurrency](https://docs.spring.io/spring-security/reference/features/integrations/concurrency.html)).
- `MDC` không tự sang thread của executor ([Logback: MDC](https://logback.qos.ch/manual/mdc.html)): chép bằng `MDC.getCopyOfContextMap()` ở thread gửi, đặt lại ở thread chạy, xong thì trả lại MDC cũ của thread chạy. Không xoá trắng: với [`CallerRunsPolicy`](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.CallerRunsPolicy.html), task chạy ngay trên thread gửi. Gắn bằng [`TaskDecorator`](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/core/task/TaskDecorator.html).

`[Unverified]` Hai mẫu mã trong file này chưa chạy trên project thật. Với mẫu dưới, test rằng việc bất đồng bộ đọc được đúng user và `traceId`.

```java
@Bean
ThreadPoolTaskExecutor mailPool() {
  var pool = new ThreadPoolTaskExecutor();
  pool.setCorePoolSize(4);
  pool.setMaxPoolSize(8);
  pool.setQueueCapacity(100);
  pool.setTaskDecorator(task -> {
    var mdc = MDC.getCopyOfContextMap();   // chụp ở thread gửi việc
    return () -> {
      var previous = MDC.getCopyOfContextMap();
      putMdc(mdc);
      try { task.run(); } finally { putMdc(previous); }
    };
  });
  return pool;
}

@Bean
AsyncTaskExecutor mailExecutor(ThreadPoolTaskExecutor mailPool) {
  return new DelegatingSecurityContextAsyncTaskExecutor(mailPool);  // dùng: @Async("mailExecutor")
}

private static void putMdc(Map<String, String> context) {
  if (context == null) MDC.clear(); else MDC.setContextMap(context);
}
```

**Cảnh báo khi chép mẫu:** hai bean trên đều là `TaskExecutor` và không bean nào tên `taskExecutor`. `@Async` không ghi tên sẽ rơi về `SimpleAsyncTaskExecutor`, trừ khi có bean `@Primary` hoặc `AsyncConfigurer` ([Javadoc `@EnableAsync`](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/scheduling/annotation/EnableAsync.html)); Boot cũng thôi tạo executor tự cấu hình. Muốn giữ executor đó, Boot nêu `@Bean(defaultCandidate = false)` kèm `@Qualifier` ([Spring Boot: task execution](https://docs.spring.io/spring-boot/reference/features/task-execution-and-scheduling.html), thuộc tính có từ [Spring 6.2](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/context/annotation/Bean.html)); `[Unverified]` chưa thử với mẫu hai bean này.

## Executor có giới hạn

- `ThreadPoolTaskExecutor` mặc định core 1, max và hàng đợi không giới hạn ([Javadoc](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/scheduling/concurrent/ThreadPoolTaskExecutor.html)): đặt cả ba và chọn cách xử lý khi đầy.
- Spring Boot tự cấu hình pool 8 core thread, chỉnh bằng `spring.task.execution.pool.*`; bật virtual thread thì thay bằng `SimpleAsyncTaskExecutor`. Khai bean `Executor` riêng thì Boot mặc định không tạo executor tự cấu hình nữa ([Spring Boot: task execution](https://docs.spring.io/spring-boot/reference/features/task-execution-and-scheduling.html)).
- `SimpleAsyncTaskExecutor` không tái dùng thread và mặc định không giới hạn số việc song song; đặt `setConcurrencyLimit` ([Javadoc](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/core/task/SimpleAsyncTaskExecutor.html)).

## Blocking trong `async def`

- FastAPI chạy route và dependency khai `def` ở threadpool ngoài; `async def` thì không. Hàm `def` mà code của bạn gọi trực tiếp cũng chạy ngay tại chỗ ([FastAPI: async](https://fastapi.tiangolo.com/async/)).
- Vì vậy lời gọi **blocking** (`requests`, driver DB đồng bộ, `time.sleep`) trong `async def` chặn event loop, kéo theo mọi request cùng loop. Chọn một: dùng thư viện async, khai route là `def`, hoặc `await asyncio.to_thread(...)`.
- `to_thread` chép `contextvars.Context` hiện tại sang thread mới. Việc nặng CPU vẫn làm chậm event loop khi còn GIL ([asyncio](https://docs.python.org/3/library/asyncio-task.html#asyncio.to_thread)): đẩy sang process hoặc worker riêng.
- `[Unverified]` Thread hay pool tự tạo: đừng mặc định context đi theo; truyền tường minh và test.

```python
legacy_slots = asyncio.Semaphore(8)  # trần số coroutine gọi SDK cùng lúc

@router.get("/rates/{code}")
async def get_rate(code: str) -> Rate:
    async with legacy_slots:
        return await asyncio.to_thread(legacy_client.fetch_rate, code)  # SDK chỉ có bản blocking
```

## Checklist nhanh

- [ ] Method `@Async` được gọi từ bean khác; test xác nhận nó chạy ở thread khác.
- [ ] Việc chạy ở thread khác nhận đúng `SecurityContext` và `MDC`, hoặc nhận dữ liệu cần dùng qua tham số.
- [ ] Executor, semaphore có trần; lỗi của việc `void` được log kèm ngữ cảnh.
- [ ] Không có lời gọi blocking trong `async def`.
