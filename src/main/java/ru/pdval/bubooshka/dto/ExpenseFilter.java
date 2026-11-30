package ru.pdval.bubooshka.dto;

import java.time.LocalDate;

public record ExpenseFilter(
        LocalDate dateFrom,
        LocalDate dateTo,
        Long categoryId,
        Long shopId,
        Long productId) {
}
