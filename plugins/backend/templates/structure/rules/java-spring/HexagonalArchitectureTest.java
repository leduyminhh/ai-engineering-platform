package com.example.architecture;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

// Mẫu ArchUnit cho Hexagonal (ports & adapters), khớp java-hexagonal-ddd.template.md:
// adapter vào nằm ở package `..webapi..`, adapter ra ở `..infrastructure.out..`.
// Thay "com.example" (dòng package và packages bên dưới) bằng basePackage của project-knowledge/structure.json.
@AnalyzeClasses(packages = "com.example", importOptions = ImportOption.DoNotIncludeTests.class)
class HexagonalArchitectureTest {

    // Lõi (domain + application/ports) KHÔNG được phụ thuộc adapter vào hay adapter ra.
    @ArchTest
    static final ArchRule loiKhongPhuThuocAdapter = noClasses()
            .that().resideInAnyPackage("..domain..", "..application..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("..webapi..", "..infrastructure..");

    // Adapter vào (web) không gọi thẳng adapter ra; defense-in-depth khi chưa tách module Maven.
    @ArchTest
    static final ArchRule webKhongGoiThangInfrastructure = noClasses()
            .that().resideInAPackage("..webapi..")
            .should().dependOnClassesThat()
            .resideInAPackage("..infrastructure..");

    // Adapter ra (persistence, messaging, ...) hiện thực port; mỗi nhóm adapter dưới infrastructure/out không phụ thuộc nhóm khác.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule adapterKhongVongLan = slices()
            .matching("..infrastructure.out.(*)..")
            .should().notDependOnEachOther()
            .allowEmptyShould(true);

    // Mapper (MapStruct) chỉ ở adapter (webapi hoặc infrastructure), không lọt vào domain/application.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule mapperChiONgoai = classes()
            .that().haveSimpleNameEndingWith("Mapper")
            .should().resideInAnyPackage("..webapi..", "..infrastructure..")
            .allowEmptyShould(true);
}
