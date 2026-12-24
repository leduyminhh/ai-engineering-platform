package com.example.architecture;

import com.tngtech.archunit.base.DescribedPredicate;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

import static com.tngtech.archunit.core.domain.JavaCall.Predicates.target;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.resideInAPackage;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.resideInAnyPackage;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.resideOutsideOfPackages;
import static com.tngtech.archunit.core.domain.properties.HasOwner.Predicates.With.owner;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noMethods;
import static com.tngtech.archunit.library.Architectures.layeredArchitecture;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

// Mẫu ArchUnit cho Clean Architecture: bốn vòng `entity` → `usecase` → `adapter` → `framework`; `bootstrap` chỉ lắp ráp nên không thuộc vòng nào.
// Adapter vào ở `..adapter.in..` (web, presenter, messaging, scheduler), adapter ra ở `..adapter.out..` (persistence).
// Thay "com.example" (dòng package và packages bên dưới) bằng basePackage của project-knowledge/structure.json.
@AnalyzeClasses(packages = "com.example", importOptions = ImportOption.DoNotIncludeTests.class)
class CleanArchitectureTest {

    // Entity JPA của persistence nằm ở `adapter.out.persistence.entity` nên cũng khớp `..entity..`; vòng lõi phải loại gói adapter/framework.
    private static final DescribedPredicate<JavaClass> VONG_LOI =
            resideInAPackage("..entity..").and(resideOutsideOfPackages("..adapter..", "..framework.."));

    // Dependency Rule: phụ thuộc chỉ trỏ vào trong. Vòng ngoài được dùng mọi vòng trong, không có chiều ngược lại.
    // Layer rỗng mặc định là đỏ trong ArchUnit 1.x; khung mới chưa có lớp nào ở vòng ngoài nên cho phép layer tuỳ chọn.
    @ArchTest
    static final ArchRule dependencyRule = layeredArchitecture()
            .consideringOnlyDependenciesInLayers()
            .withOptionalLayers(true)
            .layer("Entity").definedBy(VONG_LOI)
            .layer("Usecase").definedBy("..usecase..")
            .layer("Adapter").definedBy("..adapter..")
            .layer("Framework").definedBy("..framework..")
            .whereLayer("Framework").mayNotBeAccessedByAnyLayer()
            .whereLayer("Adapter").mayOnlyBeAccessedByLayers("Framework")
            .whereLayer("Usecase").mayOnlyBeAccessedByLayers("Adapter", "Framework")
            .whereLayer("Entity").mayOnlyBeAccessedByLayers("Usecase", "Adapter", "Framework")
            .allowEmptyShould(true);

    // Vòng lõi (entity, usecase) không biết Spring, JPA hay Jackson: framework và cơ sở dữ liệu là chi tiết ở vòng ngoài. Validation chưa bị chặn.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule loiKhongPhuThuocFramework = noClasses()
            .that(VONG_LOI.or(resideInAPackage("..usecase..")))
            .should().dependOnClassesThat().resideInAnyPackage("org.springframework..", "jakarta.persistence..", "com.fasterxml.jackson..")
            .allowEmptyShould(true);

    // Controller (adapter vào) đi qua Input Boundary; không gọi thẳng Gateway implementation của adapter ra, và ngược lại.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule adapterVaoKhongGoiAdapterRa = noClasses()
            .that().resideInAPackage("..adapter.in..")
            .should().dependOnClassesThat().resideInAPackage("..adapter.out..")
            .allowEmptyShould(true);

    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule adapterRaKhongGoiAdapterVao = noClasses()
            .that().resideInAPackage("..adapter.out..")
            .should().dependOnClassesThat().resideInAPackage("..adapter.in..")
            .allowEmptyShould(true);

    // Mỗi nhóm adapter ra (cũng là mỗi module khi tách adapter theo công nghệ) không phụ thuộc nhóm khác.
    @ArchTest
    static final ArchRule adapterRaKhongGoiLanNhau = slices()
            .matching("..adapter.out.(*)..")
            .should().notDependOnEachOther()
            .allowEmptyShould(true);

    // Gói con của usecase (port, interactor, command, ...) không phụ thuộc vòng tròn; vòng giữa bốn tầng đã bị dependencyRule chặn.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule usecaseKhongVongTron = slices()
            .matching("..usecase.(*)..")
            .should().beFreeOfCycles()
            .allowEmptyShould(true);

    // Aggregate ở vòng lõi không có setter do Lombok sinh (@Data hoặc @Setter); CrossCuttingArchitectureTest chỉ nhắm `..domain..`.
    // Entity JPA ở adapter được loại vì nó cần setter.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule lombokSetterKhongOVongLoi = noMethods()
            .that().areDeclaredInClassesThat(VONG_LOI)
            .and().haveNameMatching("set[A-Z].*")
            .should().beAnnotatedWith("lombok.Generated")
            .allowEmptyShould(true);

    // Mapper (MapStruct) chỉ ở adapter, không lọt vào entity/usecase/framework.
    // Lớp *Mapper (MapStruct hay viết tay) nằm trong gói `mapper`; RowMapper phía đọc được ở `read`.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule mapperChiONgoai = classes()
            .that().haveSimpleNameEndingWith("Mapper")
            .should().resideInAPackage("..adapter..")
            .andShould().resideInAnyPackage("..mapper..", "..read..")
            .allowEmptyShould(true);

    // M1: kiểu biên (dto của web/contract, entity JPA của persistence) chỉ được khởi tạo từ mapper.
    // Ngoại lệ: lớp *Mapper/*MapperImpl (MapStruct sinh vào gói mapper), `..advice..` (@RestControllerAdvice dựng error response)
    // và `..read..` (adapter đọc dựng *View bằng SQL thuần). Chỉ thấy việc khởi tạo, không thấy setter hàng loạt.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule kieuBienChiKhoiTaoTuMapper = noClasses()
            .that().resideOutsideOfPackages("..mapper..", "..dto..", "..entity..", "..advice..", "..read..")
            .and().haveSimpleNameNotEndingWith("Mapper")
            .and().haveSimpleNameNotEndingWith("MapperImpl")
            .should().callConstructorWhere(target(owner(resideInAnyPackage(
                    "..adapter.in.web..dto..", "..contract.dto..", "..adapter.out.persistence..entity.."))))
            .allowEmptyShould(true);

    // M3: mapper chỉ dịch dữ liệu, không phụ thuộc Output Boundary/Gateway (`usecase.port.out`), repository hay service.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule mapperChiDichDuLieu = noClasses()
            .that().resideInAPackage("..mapper..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("..port.out..", "..repository..", "..service..")
            .allowEmptyShould(true);

    // Các rule ranh giới chọn lớp theo tên package: lớp nằm ngoài mọi tầng thì không rule nào kiểm, nên báo đỏ thay vì xanh giả.
    // Project đặt tên tầng khác hoặc có gói code sinh tự động thì sửa danh sách này cùng các pattern ở rule khác.
    @ArchTest
    static final ArchRule moiLopThuocMotTang = classes()
            .should().resideInAnyPackage("com.example", "..entity..", "..usecase..", "..adapter.in..", "..adapter.out..", "..adapter.config..", "..framework..", "..bootstrap..", "..shared..", "..contract..", "..feign..")
            .allowEmptyShould(true);
}
