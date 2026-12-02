package ru.pdval.bubooshka.web;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import ru.pdval.bubooshka.dto.ExpenseFilter;
import ru.pdval.bubooshka.dto.ExpenseTotalDto;
import ru.pdval.bubooshka.exception.NotFoundException;
import ru.pdval.bubooshka.service.ExpenseService;

@WebMvcTest(ExpenseController.class)
class ExpenseTotalControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ExpenseService service;

    @Test
    void totalPassesFilterToService() throws Exception {
        ExpenseFilter filter = new ExpenseFilter(LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30), 1L, 2L, 3L);
        when(service.total(any(ExpenseFilter.class))).thenReturn(new ExpenseTotalDto(new BigDecimal("1234.50")));

        mockMvc.perform(get("/expenses/total")
                        .param("dateFrom", "2026-11-01")
                        .param("dateTo", "2026-11-30")
                        .param("categoryId", "1")
                        .param("shopId", "2")
                        .param("productId", "3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1234.50));

        verify(service).total(eq(filter));
    }

    @Test
    void totalWithoutParamsUsesEmptyFilter() throws Exception {
        when(service.total(any(ExpenseFilter.class))).thenReturn(new ExpenseTotalDto(BigDecimal.ZERO));

        mockMvc.perform(get("/expenses/total"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0));

        verify(service).total(eq(new ExpenseFilter(null, null, null, null, null)));
    }

    @Test
    void unknownCategoryReturns404() throws Exception {
        when(service.total(any(ExpenseFilter.class))).thenThrow(new NotFoundException("Category", 99L));

        mockMvc.perform(get("/expenses/total").param("categoryId", "99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Category with id 99 not found"));
    }

    @Test
    void invalidDateReturns400() throws Exception {
        mockMvc.perform(get("/expenses/total").param("dateFrom", "not-a-date"))
                .andExpect(status().isBadRequest());
    }
}
