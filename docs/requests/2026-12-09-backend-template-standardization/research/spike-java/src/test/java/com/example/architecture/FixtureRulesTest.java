package com.example.architecture;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.lang.ArchRule;
import java.lang.reflect.Field;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/**
 * Chứng minh từng rule của CrossCuttingArchitectureTest bắt được fixture vi phạm: rule.check phải ném
 * AssertionError nêu đúng tên lớp. Khung tuân thủ (com.example.billing) do chính CrossCuttingArchitectureTest kiểm xanh.
 */
class FixtureRulesTest {

  @ParameterizedTest(name = "{0} bắt {2}")
  @CsvSource({
    "lombokDataSetterKhongODomain, com.fixture.lombokdata, OrderAggregate",
    "lombokDataEqualsKhongOEntity, com.fixture.lombokdata, OrderEntity",
    "valueChiTrongGoiConfig,       com.fixture.cfg,        ValueService",
    "environmentChiTrongGoiConfig, com.fixture.cfg,        EnvironmentService",
    "getenvChiTrongGoiConfig,      com.fixture.cfg,        GetenvService",
    "sharedDocLap,                 com.fixture.shared,     ImportsDomain",
    "sharedDocLap,                 com.fixture.shared,     ImportsSpring",
    "utilTinhFinalPrivateCtor,     com.fixture.shared,     NonFinalUtils",
    "utilTinhFinalPrivateCtor,     com.fixture.shared,     PublicCtorUtils",
    "exceptionPhaiCoKey,           com.fixture.exc,        PlainBusinessException",
  })
  void ruleBatDuocFixture(String ruleName, String fixturePackage, String violator) throws Exception {
    Field field = CrossCuttingArchitectureTest.class.getDeclaredField(ruleName);
    field.setAccessible(true);
    ArchRule rule = (ArchRule) field.get(null);
    JavaClasses classes = new ClassFileImporter().importPackages(fixturePackage);

    assertThatThrownBy(() -> rule.check(classes)).isInstanceOf(AssertionError.class).hasMessageContaining(violator);
  }
}
