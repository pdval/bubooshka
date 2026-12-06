package ru.pdval.bubooshka.dto;

import java.math.BigDecimal;

/** Позиция чека: цена за единицу и сумма позиции в рублях. */
public record ReceiptItemDto(String name, BigDecimal price, BigDecimal quantity, BigDecimal sum) {
}
