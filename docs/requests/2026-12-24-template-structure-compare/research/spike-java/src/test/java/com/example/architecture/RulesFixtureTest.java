package com.example.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.lang.ArchRule;
import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** Chạy mọi ArchRule của file rule mẫu trên từng gói fixture. */
class RulesFixtureTest {

  @ParameterizedTest(name = "{0} xanh trên bố cục đúng")
  @CsvSource({
    "HexagonalArchitectureTest, com.fixture.dunghex",
    "CqrsArchitectureTest,      com.fixture.dunghex",
    "OnionArchitectureTest,     com.fixture.dungonion",
    "CleanArchitectureTest,     com.fixture.dungclean",
  })
  void boCucDungThiXanh(String rules, String pkg) throws Exception {
    assertThat(loi(rules, pkg)).isEmpty();
  }

  @ParameterizedTest(name = "{0} không xanh giả khi tên package khác mẫu")
  @CsvSource({
    "HexagonalArchitectureTest, lechten.adapter.OrderJpaAdapter",
    "CqrsArchitectureTest,      lechten.adapter.OrderJpaAdapter",
    "OnionArchitectureTest,     lechten.adapter.OrderJpaAdapter",
    "CleanArchitectureTest,     lechten.domain.Order",
  })
  void tenPackageKhacThiBaoLopVipham(String rules, String violator) throws Exception {
    assertThat(loi(rules, "com.fixture.lechten")).anyMatch(m -> m.contains(violator));
  }

  @ParameterizedTest(name = "{0} không xanh giả khi tên gói con của adapter khác mẫu")
  @CsvSource({
    "HexagonalArchitectureTest, lechcon.infrastructure.messaging.EventPublisher",
    "CqrsArchitectureTest,      lechcon.infrastructure.messaging.EventPublisher",
    "CleanArchitectureTest,     lechcon.adapter.web.InvoiceController",
  })
  void tenGoiConKhacThiBaoLopVipham(String rules, String violator) throws Exception {
    assertThat(loi(rules, "com.fixture.lechcon")).anyMatch(m -> m.contains(violator));
  }

  @ParameterizedTest(name = "{0}: domain cấm Spring/JPA, application chỉ được @Service và @Transactional")
  @CsvSource({
    "HexagonalArchitectureTest",
    "CqrsArchitectureTest",
    "OnionArchitectureTest",
  })
  void loiDungFramework(String rules) throws Exception {
    List<String> loi = loi(rules, "com.fixture.framework");

    assertThat(loi)
        .anyMatch(m -> m.startsWith("domainKhongPhuThuocFramework") && m.contains("DomainEntity") && m.contains("DomainService"))
        .anyMatch(m -> m.startsWith("applicationChiDungAnnotationSpring") && m.contains("ApplicationContextUser"))
        .anyMatch(m -> m.startsWith("applicationChiDungAnnotationSpring") && m.contains("ApplicationRepository"))
        .noneMatch(m -> m.contains("ApplicationSpring") || m.contains("ApplicationComponent"));
  }

  @Test
  void valueNgoaiConfigBiBatOConstructorVaMethod() throws Exception {
    List<String> loi = loi("CrossCuttingArchitectureTest", "com.fixture.value").stream()
        .filter(m -> m.startsWith("valueChiTrongGoiConfig"))
        .toList();

    assertThat(loi).singleElement().asString()
        .contains("ValueCtorService", "ValueMethodService", "ValueParamService")
        .doesNotContain("OkProperties");
  }

  private static List<String> loi(String rulesClass, String pkg) throws Exception {
    JavaClasses classes = new ClassFileImporter()
        .withImportOption(ImportOption.Predefined.DO_NOT_INCLUDE_TESTS)
        .importPackages(pkg, "com.example");
    assertThat(classes).anyMatch(c -> c.getPackageName().startsWith(pkg));
    List<String> loi = new ArrayList<>();
    for (Field field : Class.forName("com.example.architecture." + rulesClass).getDeclaredFields()) {
      if (!Modifier.isStatic(field.getModifiers()) || !ArchRule.class.isAssignableFrom(field.getType())) {
        continue;
      }
      field.setAccessible(true);
      try {
        ((ArchRule) field.get(null)).check(classes);
      } catch (AssertionError e) {
        loi.add(field.getName() + ": " + e.getMessage());
      }
    }
    return loi;
  }
}
