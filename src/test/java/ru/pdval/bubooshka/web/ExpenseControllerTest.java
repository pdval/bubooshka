package ru.pdval.bubooshka.web;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import ru.pdval.bubooshka.dto.ExpenseDto;
import ru.pdval.bubooshka.dto.ExpenseFilter;
import ru.pdval.bubooshka.service.ExpenseService;

@WebMvcTest(ExpenseController.class)
class ExpenseControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ExpenseService service;

    @Test
    void listPassesFilterToService() throws Exception {
        ExpenseDto dto = new ExpenseDto(1L, LocalDate.of(2026, 11, 30), "milk", 1L, 2L, 3L,
                new BigDecimal("99.90"), BigDecimal.ONE);
        when(service.findAll(any(ExpenseFilter.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(dto), PageRequest.of(0, 20), 1));

        mockMvc.perform(get("/expenses")
                        .param("dateFrom", "2026-11-01")
                        .param("dateTo", "2026-11-30")
                        .param("categoryId", "1")
                        .param("shopId", "2")
                        .param("productId", "3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].description").value("milk"));

        verify(service).findAll(
                eq(new ExpenseFilter(LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30), 1L, 2L, 3L)),
                any(Pageable.class));
    }

    @Test
    void updateTakesIdFromPath() throws Exception {
        ExpenseDto expected = new ExpenseDto(7L, LocalDate.of(2026, 11, 30), null, 1L, null, 3L,
                new BigDecimal("10.00"), BigDecimal.ONE);
        when(service.save(any(ExpenseDto.class))).thenReturn(expected);

        mockMvc.perform(put("/expenses/7")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":99,\"date\":\"2026-11-30\",\"categoryId\":1,\"productId\":3,"
                                + "\"cost\":10.00,\"quantity\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(7));

        verify(service).save(eq(expected));
    }
}
