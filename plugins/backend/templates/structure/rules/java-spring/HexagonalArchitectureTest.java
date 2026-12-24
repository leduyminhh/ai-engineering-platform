package com.example.architecture;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

import static com.tngtech.archunit.base.DescribedPredicate.not;
import static com.tngtech.archunit.core.domain.JavaCall.Predicates.target;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.resideInAnyPackage;
import static com.tngtech.archunit.core.domain.properties.HasName.Predicates.nameMatching;
import static com.tngtech.archunit.core.domain.properties.HasOwner.Predicates.With.owner;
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
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule loiKhongPhuThuocAdapter = noClasses()
            .that().resideInAnyPackage("..domain..", "..application..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("..webapi..", "..inbound..", "..infrastructure..")
            .allowEmptyShould(true);

    // Adapter vào (web) không gọi thẳng adapter ra; defense-in-depth khi chưa tách module Maven.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule webKhongGoiThangInfrastructure = noClasses()
            .that().resideInAPackage("..webapi..")
            .should().dependOnClassesThat()
            .resideInAPackage("..infrastructure..")
            .allowEmptyShould(true);

    // Consumer và scheduler gọi use case (module inbound) không gọi thẳng adapter ra, như web.
    @ArchTest
    static final ArchRule inboundKhongGoiAdapterRa = noClasses()
            .that().resideInAPackage("..inbound..")
            .should().dependOnClassesThat()
            .resideInAPackage("..infrastructure..")
            .allowEmptyShould(true);

    // Adapter ra (persistence, messaging, ...) hiện thực port; mỗi nhóm adapter dưới infrastructure/out không phụ thuộc nhóm khác.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule adapterKhongVongLan = slices()
            .matching("..infrastructure.out.(*)..")
            .should().notDependOnEachOther()
            .allowEmptyShould(true);

    // Mapper (MapStruct) chỉ ở adapter (webapi hoặc infrastructure), không lọt vào domain/application.
    // Lớp *Mapper (MapStruct hay viết tay) nằm trong gói `mapper`; RowMapper phía đọc được ở `read`.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule mapperChiONgoai = classes()
            .that().haveSimpleNameEndingWith("Mapper")
            .should().resideInAnyPackage("..webapi..", "..inbound..", "..infrastructure..")
            .andShould().resideInAnyPackage("..mapper..", "..read..")
            .allowEmptyShould(true);

    // M1: kiểu biên (dto của webapi/contract, entity của infrastructure) chỉ được khởi tạo từ mapper.
    // Ngoại lệ: lớp *Mapper/*MapperImpl (MapStruct sinh vào gói mapper), `..advice..` (@RestControllerAdvice dựng error response)
    // và `..read..` (adapter đọc CQRS dựng *View bằng SQL thuần). Chỉ thấy việc khởi tạo, không thấy setter hàng loạt.
    @ArchTest
    static final ArchRule kieuBienChiKhoiTaoTuMapper = noClasses()
            .that().resideOutsideOfPackages("..mapper..", "..dto..", "..entity..", "..advice..", "..read..")
            .and().haveSimpleNameNotEndingWith("Mapper")
            .and().haveSimpleNameNotEndingWith("MapperImpl")
            .should().callConstructorWhere(target(owner(resideInAnyPackage(
                    "..webapi..dto..", "..contract.dto..", "..infrastructure..entity.."))))
            .allowEmptyShould(true);

    // M3: mapper chỉ dịch dữ liệu, không phụ thuộc port ra, repository hay service.
    @ArchTest
    static final ArchRule mapperChiDichDuLieu = noClasses()
            .that().resideInAPackage("..mapper..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("..port.out..", "..repository..", "..service..")
            .allowEmptyShould(true);

    // Domain là Java thuần: không Spring, JPA hay JDBC.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule domainKhongPhuThuocFramework = noClasses()
            .that().resideInAPackage("..domain..")
            .should().dependOnClassesThat().resideInAnyPackage("org.springframework..", "jakarta.persistence..", "java.sql..", "javax.sql..")
            .allowEmptyShould(true);

    // Application được khai bean (@Service, @Component) và ranh giới giao dịch (@Transactional); phần còn lại của Spring vẫn cấm.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule applicationChiDungAnnotationSpring = noClasses()
            .that().resideInAPackage("..application..")
            .should().dependOnClassesThat(
                    resideInAnyPackage("org.springframework..", "jakarta.persistence..", "java.sql..", "javax.sql..")
                            .and(not(nameMatching("org\\.springframework\\.(stereotype\\.(Service|Component)|transaction\\.annotation\\..+)"))))
            .allowEmptyShould(true);

    // Các rule ranh giới chọn lớp theo tên package: lớp nằm ngoài mọi tầng thì không rule nào kiểm, nên báo đỏ thay vì xanh giả.
    // Project đặt tên tầng khác hoặc có gói code sinh tự động thì sửa danh sách này cùng các pattern ở rule khác.
    @ArchTest
    static final ArchRule moiLopThuocMotTang = classes()
            .should().resideInAnyPackage("com.example", "..domain..", "..application..", "..webapi..", "..inbound..", "..infrastructure.out..", "..infrastructure.config..", "..bootstrap..", "..shared..", "..contract..", "..feign..")
            .allowEmptyShould(true);
}
