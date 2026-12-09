package com.acme.billing.web;

import java.util.List;
import java.util.Locale;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver;

@Configuration
public class LocaleConfig {

  // Mặc định `vi`: thiếu header hoặc locale không hỗ trợ (vd `fr`) đều rơi về tiếng Việt.
  @Bean
  LocaleResolver localeResolver() {
    AcceptHeaderLocaleResolver resolver = new AcceptHeaderLocaleResolver();
    resolver.setSupportedLocales(List.of(Locale.forLanguageTag("vi"), Locale.ENGLISH));
    resolver.setDefaultLocale(Locale.forLanguageTag("vi"));
    return resolver;
  }
}
