package com.acme.billing.feign;

import feign.Response;
import feign.codec.ErrorDecoder;

/** Dịch trạng thái HTTP thành KeyedException; tham số là đoạn cuối của URL (id tài nguyên). */
public class FeignErrorDecoder implements ErrorDecoder {

  @Override
  public Exception decode(String methodKey, Response response) {
    String url = response.request().url();
    String resource = url.substring(url.lastIndexOf('/') + 1);
    RemoteBillingException.Key key =
        response.status() == 404 ? RemoteBillingException.Key.NOT_FOUND : RemoteBillingException.Key.FAILED;
    return new RemoteBillingException(key, resource);
  }
}
