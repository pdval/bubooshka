package ru.pdval.bubooshka.service;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import com.fasterxml.jackson.databind.JsonNode;

import lombok.extern.slf4j.Slf4j;
import ru.pdval.bubooshka.config.ReceiptProperties;
import ru.pdval.bubooshka.dto.ReceiptDraftDto;
import ru.pdval.bubooshka.exception.ReceiptException;

/**
 * Данные чека по строке QR через POST /api/v1/check/get сервиса proverkacheka.com.
 * Успех определяется только верхним полем code (1); поле code внутри data.json — это тип чека, а не ошибка.
 */
@Slf4j
@Component
public class ProverkachekaReceiptProvider implements ReceiptProvider {

    private static final int CODE_OK = 1;
    private static final int CODE_TOO_MANY_REQUESTS = 3;

    private final RestClient restClient;
    private final ReceiptProperties properties;

    public ProverkachekaReceiptProvider(RestClient receiptRestClient, ReceiptProperties properties) {
        this.restClient = receiptRestClient;
        this.properties = properties;
    }

    @Override
    public ReceiptDraftDto fetchByQr(String qr) {
        String token = properties.token();
        if (token == null || token.isBlank()) {
            throw new ReceiptException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Сервис распознавания чеков не настроен: не задан токен");
        }

        JsonNode response;
        try {
            response = restClient.post()
                    .uri("/api/v1/check/get")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("token", token, "qrraw", qr))
                    .retrieve()
                    .body(JsonNode.class);
        } catch (ResourceAccessException e) {
            log.warn("Receipt service is unavailable: {}", e.getMessage());
            throw new ReceiptException(HttpStatus.GATEWAY_TIMEOUT, "Сервис проверки чеков не отвечает", e);
        } catch (RestClientResponseException e) {
            log.warn("Receipt service returned HTTP {}", e.getStatusCode().value());
            throw new ReceiptException(HttpStatus.BAD_GATEWAY,
                    "Сервис проверки чеков вернул ошибку HTTP " + e.getStatusCode().value(), e);
        } catch (RestClientException e) {
            log.warn("Receipt service response is not readable: {}", e.getMessage());
            throw new ReceiptException(HttpStatus.BAD_GATEWAY, "Не удалось прочитать ответ сервиса проверки чеков", e);
        }

        if (response == null || !response.isObject()) {
            throw new ReceiptException(HttpStatus.BAD_GATEWAY, "Сервис проверки чеков вернул пустой ответ");
        }

        int code = response.path("code").asInt(-1);
        if (code == CODE_OK) {
            JsonNode receipt = response.path("data").path("json");
            if (!receipt.isObject()) {
                throw new ReceiptException(HttpStatus.BAD_GATEWAY, "В ответе сервиса проверки чеков нет данных чека");
            }
            return ProverkachekaReceiptMapper.toDraft(receipt, "qr");
        }

        String message = response.path("data").isTextual()
                ? response.path("data").asText()
                : "Неизвестная ошибка сервиса проверки чеков";
        log.warn("Receipt service returned code {}: {}", code, message);
        if (code == CODE_TOO_MANY_REQUESTS) {
            throw new ReceiptException(HttpStatus.TOO_MANY_REQUESTS, message);
        }
        if (message.toLowerCase().contains("не найден")) {
            throw new ReceiptException(HttpStatus.NOT_FOUND, message);
        }
        throw new ReceiptException(HttpStatus.BAD_GATEWAY, message);
    }
}
