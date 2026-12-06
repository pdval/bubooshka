package ru.pdval.bubooshka.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Настройки сервиса проверки чеков proverkacheka.com.
 * Токен задаётся только переменной окружения RECEIPTS_PROVERKACHEKA_TOKEN и нигде не логируется.
 */
@ConfigurationProperties(prefix = "receipts.proverkacheka")
public record ReceiptProperties(
        String token,
        @DefaultValue("https://proverkacheka.com") String baseUrl) {
}
