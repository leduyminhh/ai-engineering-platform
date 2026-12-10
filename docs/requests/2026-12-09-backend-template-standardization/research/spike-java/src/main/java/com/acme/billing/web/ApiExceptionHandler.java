package com.acme.billing.web;

import com.acme.billing.domain.exception.InvoiceNotFoundException;
import com.acme.billing.feign.RemoteBillingException;
import com.acme.billing.shared.KeyedException;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.MDC;
import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Nơi duy nhất dịch key thành câu chữ: gọi MessageSource với locale của request. */
@RestControllerAdvice
public class ApiExceptionHandler {
  private final MessageSource messages;

  public ApiExceptionHandler(MessageSource messages) {
    this.messages = messages;
  }

  @ExceptionHandler(KeyedException.class)
  ResponseEntity<Map<String, String>> onKeyed(KeyedException e) {
    String code = e.errorKey().key();
    String message = messages.getMessage(code, e.args(), LocaleContextHolder.getLocale());
    Map<String, String> body = new LinkedHashMap<>();
    body.put("code", code);
    body.put("message", message);
    // Không có traceId trong MDC thì bỏ khoá, tránh trả chuỗi "null".
    if (MDC.get("traceId") != null) {
      body.put("traceId", MDC.get("traceId"));
    }
    return ResponseEntity.status(statusOf(e)).body(body);
  }

  // Consumer dịch lỗi của feign-client: key là chuỗi vì module đó không phụ thuộc `shared`.
  @ExceptionHandler(RemoteBillingException.class)
  ResponseEntity<Map<String, String>> onRemote(RemoteBillingException e) {
    String message = messages.getMessage(e.key(), e.args(), LocaleContextHolder.getLocale());
    return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(Map.of("code", e.key(), "message", message));
  }

  // Trạng thái HTTP theo loại exception, không theo chuỗi key.
  private static HttpStatus statusOf(KeyedException e) {
    return e instanceof InvoiceNotFoundException ? HttpStatus.NOT_FOUND : HttpStatus.CONFLICT;
  }
}
