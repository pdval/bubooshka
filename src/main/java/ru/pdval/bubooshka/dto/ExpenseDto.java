package ru.pdval.bubooshka.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record ExpenseDto(
        Long id,
        @NotNull LocalDate date,
        @Size(max = 1000) String description,
        @NotNull Long categoryId,
        Long shopId,
        @NotNull Long productId,
        @NotNull @PositiveOrZero BigDecimal cost,
        @NotNull @Positive BigDecimal quantity) {

    public ExpenseDto withId(Long newId) {
        return new ExpenseDto(newId, date, description, categoryId, shopId, productId, cost, quantity);
    }
}
