package com.example.architecture;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

import static com.tngtech.archunit.core.domain.JavaCall.Predicates.target;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.resideInAnyPackage;
import static com.tngtech.archunit.core.domain.properties.HasOwner.Predicates.With.owner;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

// Mẫu ArchUnit cho Hexagonal + CQRS (kiểu hexagonal-cqrs). Đổi "com.example" cho khớp project.
@AnalyzeClasses(packages = "com.example", importOptions = ImportOption.DoNotIncludeTests.class)
class CqrsArchitectureTest {

    // Luồng đọc (query) KHÔNG đi qua aggregate lệnh (command) và ngược lại.
    @ArchTest
    static final ArchRule queryKhongChamCommand = noClasses()
            .that().resideInAPackage("..application.query..")
            .should().dependOnClassesThat().resideInAPackage("..application.command..");

    @ArchTest
    static final ArchRule commandKhongChamQuery = noClasses()
            .that().resideInAPackage("..application.command..")
            .should().dependOnClassesThat().resideInAPackage("..application.query..");

    // Lõi (domain + application) KHÔNG phụ thuộc adapter vào (webapi) hay adapter ra (infrastructure).
    @ArchTest
    static final ArchRule loiKhongPhuThuocAdapter = noClasses()
            .that().resideInAnyPackage("..domain..", "..application..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("..webapi..", "..infrastructure..");

    // web-api không gọi thẳng infrastructure; Maven đã ép, giữ làm lớp phòng thủ thứ hai.
    @ArchTest
    static final ArchRule webKhongGoiThangInfrastructure = noClasses()
            .that().resideInAPackage("..webapi..")
            .should().dependOnClassesThat().resideInAPackage("..infrastructure..");

    // Domain vẫn độc lập hạ tầng.
    @ArchTest
    static final ArchRule domainDocLap = noClasses()
            .that().resideInAPackage("..domain..")
            .should().dependOnClassesThat().resideInAPackage("..infrastructure..");

    // Mapper chỉ ở adapter: DtoMapper ở webapi, MapStruct phía ghi và RowMapper phía đọc ở infrastructure; không lọt vào domain/application.
    @ArchTest
    // Khung rỗng chưa có lớp nào khớp; ArchUnit 1.x mặc định coi rule không kiểm được lớp nào là đỏ.
    static final ArchRule mapperChiONgoai = classes()
            .that().haveSimpleNameEndingWith("Mapper")
            .should().resideInAnyPackage("..webapi..", "..infrastructure..")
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
}
