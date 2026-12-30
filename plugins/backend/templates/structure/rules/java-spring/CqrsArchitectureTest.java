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

// Mẫu ArchUnit cho Hexagonal + CQRS (kiểu hexagonal-cqrs). Đổi package và @AnalyzeClasses(packages = ...) cho khớp project.
@AnalyzeClasses(packages = "com.example", importOptions = ImportOption.DoNotIncludeTests.class)
class CqrsArchitectureTest {

    // Luồng đọc (query) KHÔNG đi qua aggregate lệnh (command) và ngược lại.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule queryKhongChamCommand = noClasses()
            .that().resideInAPackage("..application.query..")
            .should().dependOnClassesThat().resideInAPackage("..application.command..")
            .allowEmptyShould(true);

    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule commandKhongChamQuery = noClasses()
            .that().resideInAPackage("..application.command..")
            .should().dependOnClassesThat().resideInAPackage("..application.query..")
            .allowEmptyShould(true);

    // Lõi (domain + application) KHÔNG phụ thuộc adapter vào (webapi) hay adapter ra (infrastructure).
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule loiKhongPhuThuocAdapter = noClasses()
            .that().resideInAnyPackage("..domain..", "..application..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("..webapi..", "..inbound..", "..infrastructure..")
            .allowEmptyShould(true);

    // web-api không gọi thẳng infrastructure; Maven đã ép, giữ làm lớp phòng thủ thứ hai.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule webKhongGoiThangInfrastructure = noClasses()
            .that().resideInAPackage("..webapi..")
            .should().dependOnClassesThat().resideInAPackage("..infrastructure..")
            .allowEmptyShould(true);

    // Consumer và scheduler gọi handler (module inbound) không gọi thẳng adapter ra, như web.
    @ArchTest
    static final ArchRule inboundKhongGoiAdapterRa = noClasses()
            .that().resideInAPackage("..inbound..")
            .should().dependOnClassesThat().resideInAPackage("..infrastructure..")
            .allowEmptyShould(true);

    // Mỗi nhóm adapter dưới infrastructure/out (cũng là mỗi module khi tách adapter theo công nghệ) không phụ thuộc nhóm khác.
    @ArchTest
    static final ArchRule adapterKhongVongLan = slices()
            .matching("..infrastructure.out.(*)..")
            .should().notDependOnEachOther()
            .allowEmptyShould(true);

    // Domain vẫn độc lập hạ tầng.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule domainDocLap = noClasses()
            .that().resideInAPackage("..domain..")
            .should().dependOnClassesThat().resideInAPackage("..infrastructure..")
            .allowEmptyShould(true);

    // Mapper chỉ ở adapter: DtoMapper ở webapi, MapStruct phía ghi và RowMapper phía đọc ở infrastructure; không lọt vào domain/application.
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
    // và `..read..` (adapter đọc dựng *View bằng SQL thuần, không dùng MapStruct). Chỉ thấy việc khởi tạo, không thấy setter hàng loạt.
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
            .should().resideInAnyPackage("com.example", "..domain..", "..application.command..", "..application.query..", "..application.port..", "..application.exception..", "..application.policy..", "..webapi..", "..inbound..", "..infrastructure.out..", "..infrastructure.config..", "..bootstrap..", "..shared..", "..contract..", "..feign..")
            .allowEmptyShould(true);
}
