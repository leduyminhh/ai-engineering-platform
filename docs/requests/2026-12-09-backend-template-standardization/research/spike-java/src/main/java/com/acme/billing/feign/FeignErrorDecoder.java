package com.acme.billing.feign;

import feign.Response;
import feign.codec.ErrorDecoder;

/** Dịch trạng thái HTTP thành RemoteBillingException; tham số là đoạn cuối của path (giả định URL không có query). */
public class FeignErrorDecoder implements ErrorDecoder {

  @Override
  public Exception decode(String methodKey, Response response) {
    String url = response.request().url();
    String resource = url.substring(url.lastIndexOf('/') + 1);
    String key = response.status() == 404 ? RemoteBillingException.NOT_FOUND : RemoteBillingException.FAILED;
    return new RemoteBillingException(key, resource);
  }
}
