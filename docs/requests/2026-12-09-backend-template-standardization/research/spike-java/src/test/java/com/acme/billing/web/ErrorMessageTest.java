package com.acme.billing.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class ErrorMessageTest {

  @Autowired MockMvc mvc;

  @Test
  void khongCoAcceptLanguageThiTiengViet() throws Exception {
    mvc.perform(get("/probe/not-draft"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("billing.invoice.not-draft"))
        .andExpect(jsonPath("$.message").value("Hóa đơn INV-9 không còn ở trạng thái nháp."));
  }

  @Test
  void acceptLanguageEnThiTiengAnh() throws Exception {
    mvc.perform(get("/probe/not-draft").header("Accept-Language", "en"))
        .andExpect(jsonPath("$.message").value("Invoice INV-9 is no longer a draft."));
  }

  @Test
  void localeKhongHoTroRoiVeTiengViet() throws Exception {
    mvc.perform(get("/probe/not-draft").header("Accept-Language", "fr"))
        .andExpect(jsonPath("$.message").value("Hóa đơn INV-9 không còn ở trạng thái nháp."));
  }

  @Test
  void loiTuFeignClientDuocConsumerDichThanhTiengViet() throws Exception {
    mvc.perform(get("/probe/remote"))
        .andExpect(status().isBadGateway())
        .andExpect(jsonPath("$.code").value("billing.remote.not-found"))
        .andExpect(jsonPath("$.message").value("Dịch vụ billing không có tài nguyên INV-7."));
  }

  @Test
  void trangThaiTheoLoaiExceptionVaBoTraceIdKhiMdcRong() throws Exception {
    mvc.perform(get("/probe/not-found"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.traceId").doesNotExist());
  }
}
