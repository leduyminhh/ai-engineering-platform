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
    "OnionArchitectureTest,     com.fixture.onionmau",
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

  @ParameterizedTest(name = "{0}: lớp *Mapper ngoài gói mapper thì đỏ")
  @CsvSource({
    "HexagonalArchitectureTest, lechmapper.webapi.StrayDtoMapper",
    "CqrsArchitectureTest,      lechmapper.webapi.StrayDtoMapper",
    "OnionArchitectureTest,     lechmapper.infrastructure.web.StrayDtoMapper",
    "CleanArchitectureTest,     lechmapper.adapter.in.web.StrayDtoMapper",
  })
  void mapperNgoaiGoiMapperThiBao(String rules, String violator) throws Exception {
    assertThat(loi(rules, "com.fixture.lechmapper"))
        .anyMatch(m -> m.startsWith("mapperChiONgoai") && m.contains(violator));
  }

  @Test
  void cqrsDatNhamTenGoiQueryThiBao() throws Exception {
    assertThat(loi("CqrsArchitectureTest", "com.fixture.lechqueries"))
        .anyMatch(m -> m.contains("lechqueries.application.queries.GetOrder"));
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
        .filteredOn(m -> m.startsWith("applicationChiDungAnnotationSpring"))
        .noneMatch(m -> m.contains("ApplicationSpring") || m.contains("ApplicationComponent"));
  }

  @ParameterizedTest(name = "Onion vẫn chặn {0}")
  @CsvSource({
    "onionsai.infrastructure.persistence.Store",
    "onionsai.application.UseStore",
    "onionsai.domain.model.Thing",
    "onionsai.contract.ThingDto",
    "onionsai.infrastructure.notification.Sender",
    "onionsai.infrastructure.messaging.Relay",
    "onionsai.webapi.Endpoint",
  })
  void onionVanChanPhuThuocNguoc(String violator) throws Exception {
    assertThat(loi("OnionArchitectureTest", "com.fixture.onionsai")).anyMatch(m -> m.contains(violator));
  }

  @ParameterizedTest(name = "{0} xanh trên khung dựng dở {1}")
  @CsvSource({
    "HexagonalArchitectureTest,    com.fixture.khung",
    "CqrsArchitectureTest,         com.fixture.khung",
    "OnionArchitectureTest,        com.fixture.khung",
    "CleanArchitectureTest,        com.fixture.khung",
    "CrossCuttingArchitectureTest, com.fixture.khung",
    "HexagonalArchitectureTest,    com.fixture.khungdomain",
    "CqrsArchitectureTest,         com.fixture.khungdomain",
    "OnionArchitectureTest,        com.fixture.khungdomain",
    "CleanArchitectureTest,        com.fixture.khungentity",
  })
  void khungDungDoThiXanh(String rules, String pkg) throws Exception {
    assertThat(loi(rules, pkg)).isEmpty();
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

  @ParameterizedTest(name = "{0}: consumer gọi thẳng adapter ra thì đỏ")
  @CsvSource({
    "HexagonalArchitectureTest, com.fixture.lechinbound.hex, inboundKhongGoiAdapterRa, BadConsumer",
    "CqrsArchitectureTest,      com.fixture.lechinbound.hex, inboundKhongGoiAdapterRa, BadConsumer",
    "OnionArchitectureTest,     com.fixture.lechinbound.onion, inboundKhongGoiAdapterRa, BadConsumer",
    "CleanArchitectureTest,     com.fixture.lechinbound.clean, adapterVaoKhongGoiAdapterRa, BadConsumer",
  })
  void inboundGoiAdapterRaThiBao(String rules, String pkg, String rule, String violator) throws Exception {
    assertThat(loi(rules, pkg)).anyMatch(m -> m.startsWith(rule) && m.contains(violator));
  }

  @ParameterizedTest(name = "{0}: hai nhóm adapter ra gọi nhau thì đỏ")
  @CsvSource({
    "HexagonalArchitectureTest, com.fixture.lechadapter.hex, adapterKhongVongLan, ExportPublisher",
    "CqrsArchitectureTest,      com.fixture.lechadapter.hex, adapterKhongVongLan, ExportPublisher",
    "OnionArchitectureTest,     com.fixture.lechadapter.onion, adapterRaKhongGoiLanNhau, ExportPublisher",
    "CleanArchitectureTest,     com.fixture.lechadapter.clean, adapterRaKhongGoiLanNhau, ExportPublisher",
  })
  void adapterRaGoiNhauThiBao(String rules, String pkg, String rule, String violator) throws Exception {
    assertThat(loi(rules, pkg)).anyMatch(m -> m.startsWith(rule) && m.contains(violator));
  }

  @ParameterizedTest(name = "{0}: application phụ thuộc inbound thì đỏ")
  @CsvSource({"HexagonalArchitectureTest", "CqrsArchitectureTest"})
  void loiPhuThuocInboundThiBao(String rules) throws Exception {
    assertThat(loi(rules, "com.fixture.lechloi"))
        .anyMatch(m -> m.startsWith("loiKhongPhuThuocAdapter") && m.contains("lechloi.application.command.PlaceOrder"));
  }

  @Test
  void sharedPhuThuocInboundThiBao() throws Exception {
    assertThat(loi("CrossCuttingArchitectureTest", "com.fixture.lechshared"))
        .anyMatch(m -> m.startsWith("sharedDocLap") && m.contains("lechshared.shared.Ids"));
  }

  // Mỗi app chỉ thấy lõi chung cộng inbound của chính nó, như classpath của từng module app.
  @Test
  void appApiDungThiXanh() throws Exception {
    assertThat(loi("HexagonalArchitectureTest", "com.fixture.nhieuapp.api", "com.fixture.nhieuapp.core")).isEmpty();
  }

  @Test
  void appWorkerCoConsumerGoiAdapterRaThiDo() throws Exception {
    assertThat(loi("HexagonalArchitectureTest", "com.fixture.nhieuapp.worker", "com.fixture.nhieuapp.core"))
        .anyMatch(m -> m.startsWith("inboundKhongGoiAdapterRa") && m.contains("nhieuapp.worker.inbound.messaging.OrderConsumer"));
  }

  private static List<String> loi(String rulesClass, String pkg, String... more) throws Exception {
    List<String> pkgs = new ArrayList<>(List.of(pkg, "com.example"));
    pkgs.addAll(List.of(more));
    JavaClasses classes = new ClassFileImporter()
        .withImportOption(ImportOption.Predefined.DO_NOT_INCLUDE_TESTS)
        .importPackages(pkgs);
    assertThat(classes).anyMatch(c -> (c.getPackageName() + ".").startsWith(pkg + "."));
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
