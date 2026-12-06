package ru.pdval.bubooshka.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.databind.JsonNode;

import ru.pdval.bubooshka.dto.ReceiptDraftDto;
import ru.pdval.bubooshka.dto.ReceiptItemDto;

/** Преобразует data.json ответа proverkacheka.com (суммы в копейках) в черновик в рублях. */
final class ProverkachekaReceiptMapper {

    private ProverkachekaReceiptMapper() {
    }

    static ReceiptDraftDto toDraft(JsonNode receipt, String source) {
        List<ReceiptItemDto> items = new ArrayList<>();
        for (JsonNode node : receipt.path("items")) {
            BigDecimal quantity = node.path("quantity").isNumber()
                    ? node.path("quantity").decimalValue()
                    : BigDecimal.ONE;
            BigDecimal price = kopecksToRubles(node.path("price"));
            BigDecimal sum = node.path("sum").isNumber()
                    ? kopecksToRubles(node.path("sum"))
                    : price.multiply(quantity).setScale(2, RoundingMode.HALF_UP);
            items.add(new ReceiptItemDto(node.path("name").asText("").trim(), price, quantity, sum));
        }

        BigDecimal total = receipt.path("totalSum").isNumber() ? kopecksToRubles(receipt.path("totalSum")) : null;
        return new ReceiptDraftDto(
                parseDateTime(receipt.path("dateTime").asText(null)),
                textOrNull(receipt.path("user").asText(null)),
                textOrNull(receipt.path("retailPlace").asText(null)),
                total,
                items,
                source,
                warning(items, total));
    }

    private static BigDecimal kopecksToRubles(JsonNode node) {
        return node.decimalValue().movePointLeft(2).setScale(2, RoundingMode.HALF_UP);
    }

    private static LocalDateTime parseDateTime(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return LocalDateTime.parse(value.trim());
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    private static String textOrNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static String warning(List<ReceiptItemDto> items, BigDecimal total) {
        if (total == null) {
            return null;
        }
        BigDecimal itemsSum = items.stream().map(ReceiptItemDto::sum).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (itemsSum.compareTo(total) == 0) {
            return null;
        }
        return "Сумма позиций (" + itemsSum.toPlainString() + ") не совпадает с итогом чека ("
                + total.toPlainString() + ")";
    }
}
