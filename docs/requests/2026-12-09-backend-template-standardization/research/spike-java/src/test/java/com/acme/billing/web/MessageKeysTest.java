package com.acme.billing.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.acme.billing.domain.exception.BillingErrorKey;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Properties;
import org.junit.jupiter.api.Test;

/** Chống thiếu key: mọi giá trị enum phải có trong bundle mặc định `messages_vi`. */
class MessageKeysTest {

  @Test
  void moiKeyCoTrongMessagesVi() throws Exception {
    Properties vi = new Properties();
    try (InputStream in = getClass().getResourceAsStream("/i18n/messages_vi.properties")) {
      vi.load(new InputStreamReader(in, StandardCharsets.UTF_8));
    }

    for (BillingErrorKey k : BillingErrorKey.values()) {
      assertThat(vi.getProperty(k.key())).as("thiếu key %s trong messages_vi", k.key()).isNotBlank();
    }
  }
}
