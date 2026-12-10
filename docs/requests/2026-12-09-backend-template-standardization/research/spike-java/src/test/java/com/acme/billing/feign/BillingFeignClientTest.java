package com.acme.billing.feign;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.acme.billing.contract.InvoiceResponse;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.cloud.openfeign.support.SpringMvcContract;
import org.springframework.context.annotation.Configuration;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest(classes = BillingFeignClientTest.Cfg.class)
class BillingFeignClientTest {

  @Configuration
  @EnableAutoConfiguration
  @EnableFeignClients(basePackageClasses = BillingFeignClient.class)
  static class Cfg {}

  static final HttpServer SERVER = startServer();

  static HttpServer startServer() {
    try {
      HttpServer s = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
      s.createContext("/invoices/INV-1", ex -> reply(ex, 200, "{\"id\":\"INV-1\",\"status\":\"DRAFT\"}"));
      s.createContext("/invoices/INV-500", ex -> reply(ex, 500, "{}"));
      s.createContext("/", ex -> reply(ex, 404, "{}"));
      s.start();
      return s;
    } catch (IOException e) {
      throw new IllegalStateException(e);
    }
  }

  static void reply(com.sun.net.httpserver.HttpExchange ex, int status, String body) throws IOException {
    byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
    ex.getResponseHeaders().add("Content-Type", "application/json");
    ex.sendResponseHeaders(status, bytes.length);
    ex.getResponseBody().write(bytes);
    ex.close();
  }

  @DynamicPropertySource
  static void url(DynamicPropertyRegistry r) {
    r.add("billing.client.url", () -> "http://127.0.0.1:" + SERVER.getAddress().getPort());
  }

  @AfterAll
  static void stop() {
    SERVER.stop(0);
  }

  @Autowired BillingFeignClient client;

  @Test
  void goiThanhCongTraDtoCuaContract() {
    InvoiceResponse r = client.get("INV-1");

    assertThat(r).isEqualTo(new InvoiceResponse("INV-1", "DRAFT"));
  }

  @Test
  void loi404ThanhExceptionCoKey() {
    assertThatThrownBy(() -> client.get("INV-404"))
        .isInstanceOfSatisfying(
            RemoteBillingException.class,
            e -> {
              assertThat(e.key()).isEqualTo(RemoteBillingException.NOT_FOUND);
              assertThat(e.args()).containsExactly("INV-404");
            });
  }

  @Test
  void loi500ThanhKeyFailed() {
    assertThatThrownBy(() -> client.get("INV-500"))
        .isInstanceOfSatisfying(
            RemoteBillingException.class, e -> assertThat(e.key()).isEqualTo(RemoteBillingException.FAILED));
  }

  // Hai ca dùng cùng builder và chữ ký method, chỉ khác annotation: ca đối chứng build được, ca @GetExchange thì không.
  @Test
  void feignDocDuocGetMappingNhungKhongDocDuocGetExchange() {
    assertThat(build(GetMappingProbe.class)).isNotNull();
    assertThatThrownBy(() -> build(HttpExchangeProbe.class)).isInstanceOf(IllegalStateException.class);
  }

  private static <T> T build(Class<T> type) {
    return feign.Feign.builder().contract(new SpringMvcContract()).target(type, "http://127.0.0.1:1");
  }
}
