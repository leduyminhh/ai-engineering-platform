package com.example.architecture;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchCondition;
import com.tngtech.archunit.lang.ArchRule;
import com.tngtech.archunit.lang.ConditionEvents;
import com.tngtech.archunit.lang.SimpleConditionEvent;

import static com.tngtech.archunit.core.domain.JavaCall.Predicates.target;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.assignableTo;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.simpleName;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.type;
import static com.tngtech.archunit.core.domain.properties.HasName.Predicates.name;
import static com.tngtech.archunit.core.domain.properties.HasOwner.Predicates.With.owner;
import static com.tngtech.archunit.lang.conditions.ArchPredicates.have;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noMethods;

// Rule chung cho cả bốn kiến trúc (onion-ddd, hexagonal-ddd, hexagonal-cqrs, clean): Lombok, cấu hình, exception, shared.
// Thay "com.example" (dòng package và packages bên dưới) bằng basePackage của project-knowledge/structure.json.
// Lombok: @Data/@Setter có retention SOURCE nên ArchUnit không thấy chúng trong bytecode. Rule dựa vào @lombok.Generated
// trên method sinh ra, nên lombok.config của project phải có `lombok.addLombokGeneratedAnnotation = true` (mẫu ở cross-cutting/lombok.md).
// Tầng lõi của Clean tên `entity`: CleanArchitectureTest nhắc lại rule setter Lombok cho gói đó; rule equals/hashCode nhắm theo @Entity nên Clean dùng thẳng bản ở đây.
@AnalyzeClasses(packages = "com.example", importOptions = ImportOption.DoNotIncludeTests.class)
class CrossCuttingArchitectureTest {

    // Domain không có method do Lombok sinh (@Data, @Setter, @Value, @Builder...): trạng thái đổi qua hành vi của aggregate.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule lombokGeneratedKhongODomain = noMethods()
            .that().areDeclaredInClassesThat().resideInAPackage("..domain..")
            .should().beAnnotatedWith("lombok.Generated")
            .allowEmptyShould(true);

    // Entity JPA không có equals/hashCode do Lombok sinh (@Data hoặc @EqualsAndHashCode): so sánh theo trường đổi được và
    // proxy lazy của Hibernate làm hai hàm này sai; nếu cần thì viết tay theo id.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule lombokDataEqualsKhongOEntity = noMethods()
            .that().areDeclaredInClassesThat().areAnnotatedWith("jakarta.persistence.Entity")
            .and().haveNameMatching("equals|hashCode")
            .should().beAnnotatedWith("lombok.Generated")
            .allowEmptyShould(true);

    // Cấu hình chỉ đọc trong gói `config` (Properties/Settings); lớp khác nhận giá trị qua constructor.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule valueChiTrongGoiConfig = classes()
            .that().resideOutsideOfPackage("..config..")
            .should(khongDungValue())
            .allowEmptyShould(true);

    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule environmentChiTrongGoiConfig = noClasses()
            .that().resideOutsideOfPackage("..config..")
            .should().dependOnClassesThat().haveFullyQualifiedName("org.springframework.core.env.Environment")
            .allowEmptyShould(true);

    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule getenvChiTrongGoiConfig = noClasses()
            .that().resideOutsideOfPackage("..config..")
            .should().callMethodWhere(target(name("getenv")).and(target(owner(type(System.class)))))
            .allowEmptyShould(true);

    // `shared` là mức nền kỹ thuật: không phụ thuộc domain/application/adapter của BC, không Spring, không JPA.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule sharedDocLap = noClasses()
            .that().resideInAPackage("..shared..")
            .should().dependOnClassesThat().resideInAnyPackage(
                    "..domain..", "..application..", "..infrastructure..", "..webapi..", "..inbound..",
                    "..entity..", "..usecase..", "..adapter..", "..framework..",
                    "org.springframework..", "jakarta.persistence..")
            .allowEmptyShould(true);

    // Lớp tiện ích tĩnh (tên kết thúc Utils/Constants) là `final` với constructor `private`: không ai khởi tạo hay kế thừa.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule utilTinhFinalPrivateCtor = classes()
            .that().haveSimpleNameEndingWith("Utils").or().haveSimpleNameEndingWith("Constants")
            .should().haveOnlyPrivateConstructors()
            .andShould().haveModifier(com.tngtech.archunit.core.domain.JavaModifier.FINAL)
            .allowEmptyShould(true);

    // Exception nghiệp vụ ở lõi phải kế thừa KeyedException (mang key + tham số, không mang câu chữ người đọc).
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule exceptionPhaiCoKey = classes()
            .that().areAssignableTo(RuntimeException.class)
            .and().resideInAnyPackage("..domain..", "..application..", "..entity..", "..usecase..")
            .should().beAssignableTo(simpleName("KeyedException"))
            .allowEmptyShould(true);

    // @Value trên field, method hay tham số (constructor injection) đều là đọc cấu hình tại chỗ.
    private static ArchCondition<JavaClass> khongDungValue() {
        String value = "org.springframework.beans.factory.annotation.Value";
        return new ArchCondition<>("không dùng @Value") {
            @Override
            public void check(JavaClass lop, ConditionEvents events) {
                lop.getFields().stream()
                        .filter(field -> field.isAnnotatedWith(value))
                        .forEach(field -> events.add(SimpleConditionEvent.violated(lop, field.getDescription() + " có @Value")));
                lop.getMethods().stream()
                        .filter(method -> method.isAnnotatedWith(value)
                                || method.getParameters().stream().anyMatch(p -> p.isAnnotatedWith(value)))
                        .forEach(method -> events.add(SimpleConditionEvent.violated(lop, method.getDescription() + " có @Value")));
                lop.getConstructors().stream()
                        .filter(ctor -> ctor.isAnnotatedWith(value)
                                || ctor.getParameters().stream().anyMatch(p -> p.isAnnotatedWith(value)))
                        .forEach(ctor -> events.add(SimpleConditionEvent.violated(lop, ctor.getDescription() + " có @Value")));
            }
        };
    }
}
