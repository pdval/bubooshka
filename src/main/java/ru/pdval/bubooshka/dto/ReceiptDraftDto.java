package ru.pdval.bubooshka.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Черновик расходов по чеку, в БД не сохраняется.
 * seller — юридическое лицо, place — место расчёта (название магазина, например «Магазин Магнолия»).
 * Суммы в рублях; warning заполнен, если сумма позиций не совпала с итогом чека.
 */
public record ReceiptDraftDto(
        LocalDateTime dateTime,
        String seller,
        String place,
        BigDecimal total,
        List<ReceiptItemDto> items,
        String source,
        String warning) {
}
