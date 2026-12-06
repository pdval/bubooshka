package ru.pdval.bubooshka.web;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import ru.pdval.bubooshka.dto.ReceiptDraftDto;
import ru.pdval.bubooshka.dto.ReceiptItemDto;
import ru.pdval.bubooshka.exception.ReceiptException;
import ru.pdval.bubooshka.service.ReceiptService;

@WebMvcTest(ReceiptController.class)
class ReceiptControllerTest {

    private static final String BODY = "{\"qr\":\"t=20261205T1842&s=150.00&fn=1&i=2&fp=3&n=1\"}";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ReceiptService service;

    @Test
    void returnsDraft() throws Exception {
        ReceiptDraftDto draft = new ReceiptDraftDto(
                LocalDateTime.of(2026, 12, 5, 18, 42),
                "ООО Ромашка",
                "Магазин Ромашка",
                new BigDecimal("90.00"),
                List.of(new ReceiptItemDto("Молоко", new BigDecimal("90.00"), BigDecimal.ONE, new BigDecimal("90.00"))),
                "qr",
                null);
        when(service.scanQr(anyString())).thenReturn(draft);

        mockMvc.perform(post("/receipts/scan").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.source").value("qr"))
                .andExpect(jsonPath("$.seller").value("ООО Ромашка"))
                .andExpect(jsonPath("$.place").value("Магазин Ромашка"))
                .andExpect(jsonPath("$.items[0].name").value("Молоко"))
                .andExpect(jsonPath("$.items[0].price").value(90.00));
    }

    @Test
    void rejectsBlankQr() throws Exception {
        mockMvc.perform(post("/receipts/scan").contentType(MediaType.APPLICATION_JSON).content("{\"qr\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.qr").exists());
    }

    @Test
    void mapsReceiptExceptionToProblemDetail() throws Exception {
        when(service.scanQr(anyString()))
                .thenThrow(new ReceiptException(HttpStatus.TOO_MANY_REQUESTS, "Превышено количество обращений по чеку."));

        mockMvc.perform(post("/receipts/scan").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.detail").value("Превышено количество обращений по чеку."));
    }
}
