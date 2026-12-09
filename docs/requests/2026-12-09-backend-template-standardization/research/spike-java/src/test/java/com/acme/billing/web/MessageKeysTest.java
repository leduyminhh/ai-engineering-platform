package com.acme.billing.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.acme.billing.domain.exception.BillingErrorKey;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Properties;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** Chống thiếu key: mọi giá trị enum phải có ở từng bundle (key thiếu ở `en` không rơi về `vi`). */
class MessageKeysTest {

  @ParameterizedTest
  @ValueSource(strings = {"vi", "en"})
  void moiKeyCoTrongBundle(String lang) throws Exception {
    Properties bundle = new Properties();
    try (InputStream in = getClass().getResourceAsStream("/i18n/messages_" + lang + ".properties")) {
      bundle.load(new InputStreamReader(in, StandardCharsets.UTF_8));
    }

    for (BillingErrorKey k : BillingErrorKey.values()) {
      assertThat(bundle.getProperty(k.key())).as("thiếu key %s trong messages_%s", k.key(), lang).isNotBlank();
    }
  }
}
