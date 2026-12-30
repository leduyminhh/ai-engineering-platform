package com.example.architecture;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

import static com.tngtech.archunit.base.DescribedPredicate.alwaysTrue;
import static com.tngtech.archunit.base.DescribedPredicate.not;
import static com.tngtech.archunit.core.domain.JavaCall.Predicates.target;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.resideInAPackage;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.resideInAnyPackage;
import static com.tngtech.archunit.core.domain.properties.HasName.Predicates.nameMatching;
import static com.tngtech.archunit.core.domain.properties.HasOwner.Predicates.With.owner;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

// Mẫu ArchUnit cho Onion+DDD. Đổi package và @AnalyzeClasses(packages = ...) thành basePackage thật của project.
@AnalyzeClasses(packages = "com.example", importOptions = ImportOption.DoNotIncludeTests.class)
class OnionArchitectureTest {

    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule domainDocKhongPhuThuocHaTang = noClasses()
            .that().resideInAPackage("..domain..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("..infrastructure..", "..application..")
            .allowEmptyShould(true);

    // Application chỉ gọi ra ngoài qua interface; không phụ thuộc infrastructure.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule applicationKhongPhuThuocHaTang = noClasses()
            .that().resideInAPackage("..application..")
            .should().dependOnClassesThat().resideInAPackage("..infrastructure..")
            .allowEmptyShould(true);

    // Aggregate và value object không gọi domain service.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule modelKhongPhuThuocDomainService = noClasses()
            .that().resideInAPackage("..domain.model..")
            .should().dependOnClassesThat().resideInAPackage("..domain.service..")
            .allowEmptyShould(true);

    // Web và persistence là hai adapter được giữ kín: chỉ chính nó và `config` (lắp bean) được phụ thuộc vào.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule adapterKhacKhongGoiWeb = noClasses()
            .that().resideInAPackage("..infrastructure..")
            .and().resideOutsideOfPackages("..infrastructure.web..", "..infrastructure.config..")
            .should().dependOnClassesThat().resideInAPackage("..infrastructure.web..")
            .allowEmptyShould(true);

    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule adapterKhacKhongGoiPersistence = noClasses()
            .that().resideInAnyPackage("..infrastructure..", "..webapi..")
            .and().resideOutsideOfPackages("..infrastructure.persistence..", "..infrastructure.config..")
            .should().dependOnClassesThat().resideInAPackage("..infrastructure.persistence..")
            .allowEmptyShould(true);

    // Consumer và scheduler inbound chỉ phụ thuộc `inbound` và `config` trong infrastructure; việc gọi use case qua application kiểm bằng review.
    @ArchTest
    static final ArchRule inboundKhongGoiAdapterRa = noClasses()
            .that().resideInAPackage("..infrastructure.inbound..")
            .should().dependOnClassesThat(resideInAPackage("..infrastructure..")
                    .and(not(resideInAnyPackage("..infrastructure.inbound..", "..infrastructure.config.."))))
            .allowEmptyShould(true);

    // Mỗi nhóm adapter dưới infrastructure (cũng là mỗi module khi tách adapter theo công nghệ) không phụ thuộc nhóm khác.
    // `config` là chỗ lắp bean và *Properties dùng chung nên không tính là một adapter.
    @ArchTest
    static final ArchRule adapterRaKhongGoiLanNhau = slices()
            .matching("..infrastructure.(*)..")
            .should().notDependOnEachOther()
            .ignoreDependency(resideInAPackage("..infrastructure.config.."), alwaysTrue())
            .ignoreDependency(alwaysTrue(), resideInAPackage("..infrastructure.config.."))
            .allowEmptyShould(true);

    // Hợp đồng published (contract, feign) không kéo theo lõi hay infrastructure của service.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule contractKhongPhuThuocLoi = noClasses()
            .that().resideInAnyPackage("..contract..", "..feign..")
            .and().resideOutsideOfPackages("..domain..", "..application..", "..infrastructure..", "..webapi..", "..bootstrap..")
            .should().dependOnClassesThat(
                    // `org.springframework.data.domain.Page` cũng khớp `..domain..`
                    resideInAnyPackage("..domain..", "..application..", "..infrastructure..")
                            .and(not(resideInAnyPackage("org.springframework.."))))
            .allowEmptyShould(true);

    // Mapper (MapStruct) chỉ ở adapter (infrastructure, hoặc webapi nếu project tách), không lọt vào domain/application.
    // Lớp *Mapper (MapStruct hay viết tay) nằm trong gói `mapper`; RowMapper phía đọc được ở `read`.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule mapperChiONgoai = classes()
            .that().haveSimpleNameEndingWith("Mapper")
            .should().resideInAnyPackage("..webapi..", "..infrastructure..")
            .andShould().resideInAnyPackage("..mapper..", "..read..")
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
