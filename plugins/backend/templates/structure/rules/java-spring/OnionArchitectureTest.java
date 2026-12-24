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
import static com.tngtech.archunit.library.Architectures.onionArchitecture;

// Mẫu ArchUnit cho Onion+DDD. Đổi "com.example" thành base package thật của project.
@AnalyzeClasses(packages = "com.example", importOptions = ImportOption.DoNotIncludeTests.class)
class OnionArchitectureTest {

    @ArchTest
    static final ArchRule onion = onionArchitecture()
            .domainModels("..domain.model..")
            .domainServices("..domain.service..")
            .applicationServices("..application..")
            .adapter("persistence", "..infrastructure.persistence..")
            .adapter("web", "..infrastructure.web..");

    @ArchTest
    static final ArchRule domainDocKhongPhuThuocHaTang = noClasses()
            .that().resideInAPackage("..domain..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("..infrastructure..", "..application..");

    // Mapper (MapStruct) chỉ ở adapter (infrastructure, hoặc webapi nếu project tách), không lọt vào domain/application.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule mapperChiONgoai = classes()
            .that().haveSimpleNameEndingWith("Mapper")
            .should().resideInAnyPackage("..webapi..", "..infrastructure..")
            .allowEmptyShould(true);

    // M1: kiểu biên (dto của web, entity của infrastructure) chỉ được khởi tạo từ mapper. Controller Onion nằm ở
    // `..infrastructure.web..` nên dto web là `..infrastructure.web..dto..`.
    // Ngoại lệ: lớp *Mapper/*MapperImpl (MapStruct sinh vào gói mapper), `..advice..` (@RestControllerAdvice dựng error response) và `..read..`.
    // Chỉ thấy việc khởi tạo, không thấy setter hàng loạt.
    @ArchTest
    static final ArchRule kieuBienChiKhoiTaoTuMapper = noClasses()
            .that().resideOutsideOfPackages("..mapper..", "..dto..", "..entity..", "..advice..", "..read..")
            .and().haveSimpleNameNotEndingWith("Mapper")
            .and().haveSimpleNameNotEndingWith("MapperImpl")
            .should().callConstructorWhere(target(owner(resideInAnyPackage(
                    "..infrastructure.web..dto..", "..contract.dto..", "..infrastructure..entity.."))))
            .allowEmptyShould(true);

    // M3: mapper chỉ dịch dữ liệu, không phụ thuộc repository hay service (Onion đặt repository interface ở domain.repository).
    @ArchTest
    static final ArchRule mapperChiDichDuLieu = noClasses()
            .that().resideInAPackage("..mapper..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("..port.out..", "..repository..", "..service..")
            .allowEmptyShould(true);

    // M2: adapter web không gọi thẳng persistence; phải đi qua use case.
    @ArchTest
    static final ArchRule webKhongGoiThangInfrastructure = noClasses()
            .that().resideInAPackage("..infrastructure.web..")
            .should().dependOnClassesThat().resideInAPackage("..infrastructure.persistence..")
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
            .should().resideInAnyPackage("com.example", "..domain..", "..application..", "..webapi..", "..infrastructure..", "..bootstrap..", "..shared..", "..contract..", "..feign..")
            .allowEmptyShould(true);
}
