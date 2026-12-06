package ru.pdval.bubooshka.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import ru.pdval.bubooshka.config.ReceiptProperties;
import ru.pdval.bubooshka.dto.ReceiptDraftDto;
import ru.pdval.bubooshka.exception.ReceiptException;

class ProverkachekaReceiptProviderTest {

    private static final String BASE_URL = "https://proverkacheka.test";
    private static final String TOKEN = "secret-token";
    private static final String QR = "t=20261205T1842&s=150.00&fn=9287440300000001&i=12345&fp=1234567890&n=1";

    /** Структура ответа сокращена по реальному чеку: лишние поля позиций и метаданные убраны. */
    private static final String REAL_RECEIPT = """
            {"code":1,"first":0,"data":{"json":{
              "code":3,
              "user":"ЗАО Т и К Продукты",
              "dateTime":"2026-11-18T17:45:00",
              "totalSum":99594,
              "retailPlace":"Магазин <Магнолия>",
              "items":[
                {"nds":2,"sum":18999,"name":"Масло подсолнечное Альтеро Голден раф.0,81л","price":18999,"quantity":1},
                {"nds":2,"sum":8999,"name":"БЗМЖ Молоко Экомилк пастер.2,5% 900мл","price":8999,"quantity":1},
                {"nds":2,"sum":8999,"name":"БЗМЖ Молоко Экомилк пастер.2,5% 900мл","price":8999,"quantity":1},
                {"nds":2,"sum":21999,"name":"Морской микс в рассоле  180г Меридиан","price":21999,"quantity":1},
                {"nds":11,"sum":11999,"name":"Напиток Эвервесс Тоник б/а с/г 1л пэт","price":11999,"quantity":1},
                {"nds":2,"sum":27600,"name":"Улитка с маком Магнолия 80г","price":6900,"quantity":4},
                {"nds":11,"sum":999,"name":"Пакет-майка Магнолия","price":999,"quantity":1}
              ]},
              "pdfurl":"https://proverkacheka.test/check/x?format=pdf"}}
            """;

    private MockRestServiceServer server;
    private RestClient.Builder builder;

    @BeforeEach
    void setUp() {
        builder = RestClient.builder().baseUrl(BASE_URL);
        server = MockRestServiceServer.bindTo(builder).build();
    }

    private ProverkachekaReceiptProvider provider(String token) {
        return new ProverkachekaReceiptProvider(builder.build(), new ReceiptProperties(token, BASE_URL));
    }

    private static String receiptJson(int totalKopecks) {
        return """
                {"code":1,"data":{"json":{
                  "user":"ООО Ромашка",
                  "retailPlace":"Магазин Ромашка",
                  "dateTime":"2026-12-05T18:42:00",
                  "totalSum":%d,
                  "items":[
                    {"name":"Молоко 3,2%%","price":9000,"quantity":1,"sum":9000},
                    {"name":"Яблоки","price":3000,"quantity":2,"sum":6000}
                  ]}}}
                """.formatted(totalKopecks);
    }

    @Test
    void mapsItemsFromKopecksToRubles() {
        server.expect(requestTo(BASE_URL + "/api/v1/check/get"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(jsonPath("$.token").value(TOKEN))
                .andExpect(jsonPath("$.qrraw").value(QR))
                .andRespond(withSuccess(receiptJson(15000), MediaType.APPLICATION_JSON));

        ReceiptDraftDto draft = provider(TOKEN).fetchByQr(QR);

        assertThat(draft.source()).isEqualTo("qr");
        assertThat(draft.seller()).isEqualTo("ООО Ромашка");
        assertThat(draft.place()).isEqualTo("Магазин Ромашка");
        assertThat(draft.dateTime()).isEqualTo(LocalDateTime.of(2026, 12, 5, 18, 42));
        assertThat(draft.total()).isEqualByComparingTo(new BigDecimal("150.00"));
        assertThat(draft.warning()).isNull();
        assertThat(draft.items()).hasSize(2);
        assertThat(draft.items().get(0).name()).isEqualTo("Молоко 3,2%");
        assertThat(draft.items().get(0).price()).isEqualByComparingTo(new BigDecimal("90.00"));
        assertThat(draft.items().get(1).quantity()).isEqualByComparingTo(new BigDecimal("2"));
        assertThat(draft.items().get(1).sum()).isEqualByComparingTo(new BigDecimal("60.00"));
    }

    @Test
    void parsesRealReceiptStructure() {
        server.expect(requestTo(BASE_URL + "/api/v1/check/get"))
                .andRespond(withSuccess(REAL_RECEIPT, MediaType.APPLICATION_JSON));

        ReceiptDraftDto draft = provider(TOKEN).fetchByQr(QR);

        assertThat(draft.seller()).isEqualTo("ЗАО Т и К Продукты");
        assertThat(draft.place()).isEqualTo("Магазин <Магнолия>");
        assertThat(draft.dateTime()).isEqualTo(LocalDateTime.of(2026, 11, 18, 17, 45));
        assertThat(draft.total()).isEqualByComparingTo(new BigDecimal("995.94"));
        assertThat(draft.warning()).isNull();
        assertThat(draft.items()).hasSize(7);
        assertThat(draft.items().get(5).name()).isEqualTo("Улитка с маком Магнолия 80г");
        assertThat(draft.items().get(5).price()).isEqualByComparingTo(new BigDecimal("69.00"));
        assertThat(draft.items().get(5).quantity()).isEqualByComparingTo(new BigDecimal("4"));
        assertThat(draft.items().get(5).sum()).isEqualByComparingTo(new BigDecimal("276.00"));
    }

    @Test
    void warnsWhenItemsDoNotMatchTotal() {
        server.expect(requestTo(BASE_URL + "/api/v1/check/get"))
                .andRespond(withSuccess(receiptJson(16000), MediaType.APPLICATION_JSON));

        ReceiptDraftDto draft = provider(TOKEN).fetchByQr(QR);

        assertThat(draft.warning()).contains("150.00").contains("160.00");
        assertThat(draft.items()).hasSize(2);
    }

    @Test
    void mapsTooManyRequestsCode() {
        server.expect(requestTo(BASE_URL + "/api/v1/check/get"))
                .andRespond(withSuccess("{\"code\":3,\"data\":\"Превышено количество обращений по чеку.\"}",
                        MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> provider(TOKEN).fetchByQr(QR))
                .isInstanceOfSatisfying(ReceiptException.class, e -> {
                    assertThat(e.getStatus()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
                    assertThat(e.getMessage()).contains("Превышено");
                });
    }

    @Test
    void mapsNotFoundMessage() {
        server.expect(requestTo(BASE_URL + "/api/v1/check/get"))
                .andRespond(withSuccess("{\"code\":4,\"data\":\"Чек не найден\"}", MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> provider(TOKEN).fetchByQr(QR))
                .isInstanceOfSatisfying(ReceiptException.class,
                        e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void mapsUnknownErrorToBadGateway() {
        server.expect(requestTo(BASE_URL + "/api/v1/check/get"))
                .andRespond(withSuccess("{\"code\":5,\"data\":\"Что-то пошло не так\"}", MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> provider(TOKEN).fetchByQr(QR))
                .isInstanceOfSatisfying(ReceiptException.class,
                        e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.BAD_GATEWAY));
    }

    @Test
    void mapsHttpErrorToBadGateway() {
        server.expect(requestTo(BASE_URL + "/api/v1/check/get")).andRespond(withServerError());

        assertThatThrownBy(() -> provider(TOKEN).fetchByQr(QR))
                .isInstanceOfSatisfying(ReceiptException.class, e -> {
                    assertThat(e.getStatus()).isEqualTo(HttpStatus.BAD_GATEWAY);
                    assertThat(e.getMessage()).doesNotContain(TOKEN);
                });
    }

    @Test
    void failsWhenTokenIsNotConfigured() {
        assertThatThrownBy(() -> provider("").fetchByQr(QR))
                .isInstanceOfSatisfying(ReceiptException.class,
                        e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
        server.verify();
    }
}
