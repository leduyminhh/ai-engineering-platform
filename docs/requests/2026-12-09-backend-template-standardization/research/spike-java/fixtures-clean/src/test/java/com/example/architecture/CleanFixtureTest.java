package com.example.architecture;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.lang.ArchRule;
import java.lang.reflect.Field;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/**
 * Chứng minh từng rule của CleanArchitectureTest bắt được fixture vi phạm: rule.check phải ném AssertionError nêu đúng tên lớp.
 * Khung tuân thủ (com.example.billing) do chính CleanArchitectureTest kiểm xanh.
 */
class CleanFixtureTest {

  private static final String ROOT = "com.fixture.clean.";

  @ParameterizedTest(name = "{0} bắt {2}")
  @CsvSource({
    "dependencyRule,                  entitytousecase,    Order",
    "dependencyRule,                  usecasetoadapter,   PlaceOrderInteractor",
    "adapterVaoKhongGoiAdapterRa,     webtopersistence,   OrderController",
    "adapterRaKhongGoiAdapterVao,     persistencetoweb,   OrderGatewayImpl",
    "kieuBienChiKhoiTaoTuMapper,      newresponse,        OrderController",
    "loiKhongPhuThuocFramework,       corespring,         PlaceOrderService",
    "lombokSetterKhongOVongLoi,       lombokentity,       OrderAggregate",
    "mapperChiONgoai,                 mapperlech,         OrderMapper",
    "mapperChiDichDuLieu,             mapperdepends,      OrderMapper",
    "usecaseKhongVongTron,            usecasecycle,       OrderPort",
  })
  void ruleBatDuocFixture(String ruleName, String fixture, String violator) throws Exception {
    assertThatThrownBy(() -> rule(ruleName).check(new ClassFileImporter().importPackages(ROOT + fixture)))
        .isInstanceOf(AssertionError.class)
        .hasMessageContaining(violator);
  }

  /** Khung rỗng (chưa có lớp nào): mọi rule phải xanh, kể cả Dependency Rule có layer rỗng. */
  @Test
  void khungRongXanh() throws Exception {
    checkAll(new ClassFileImporter().importPackages(ROOT + "khongtontai"));
  }

  /**
   * Chạy mọi rule trên MỘT fixture để thấy lỗi thật: mvn -q test -Dtest=CleanFixtureTest#chayMoiRuleTrenFixture -Dclean.fixture=entitytousecase
   * Mong đợi exit khác 0 với thông báo của ArchUnit; không đặt property thì test bị bỏ qua.
   */
  @Test
  @EnabledIfSystemProperty(named = "clean.fixture", matches = ".+")
  void chayMoiRuleTrenFixture() throws Exception {
    checkAll(new ClassFileImporter().importPackages(ROOT + System.getProperty("clean.fixture")));
  }

  private static void checkAll(JavaClasses classes) throws Exception {
    for (Field field : CleanArchitectureTest.class.getDeclaredFields()) {
      if (ArchRule.class.isAssignableFrom(field.getType())) {
        field.setAccessible(true);
        ((ArchRule) field.get(null)).check(classes);
      }
    }
  }

  private static ArchRule rule(String name) throws Exception {
    Field field = CleanArchitectureTest.class.getDeclaredField(name);
    field.setAccessible(true);
    return (ArchRule) field.get(null);
  }
}
