package ru.pdval.bubooshka.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import ru.pdval.bubooshka.dto.ReceiptDraftDto;
import ru.pdval.bubooshka.exception.ReceiptException;

@ExtendWith(MockitoExtension.class)
class ReceiptServiceTest {

    private static final String QR = "t=20261205T1842&s=150.00&fn=9287440300000001&i=12345&fp=1234567890&n=1";

    @Mock
    private ReceiptProvider provider;

    @InjectMocks
    private ReceiptService service;

    @Test
    void passesValidQrToProvider() {
        ReceiptDraftDto draft = new ReceiptDraftDto(null, null, null, null, List.of(), "qr", null);
        when(provider.fetchByQr(QR)).thenReturn(draft);

        assertThat(service.scanQr("  " + QR + " ")).isSameAs(draft);
        verify(provider).fetchByQr(QR);
    }

    @Test
    void rejectsQrWithoutRequiredParameters() {
        assertThatThrownBy(() -> service.scanQr("t=20261205T1842&s=150.00"))
                .isInstanceOfSatisfying(ReceiptException.class,
                        e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
        verifyNoInteractions(provider);
    }

    @Test
    void rejectsArbitraryText() {
        assertThatThrownBy(() -> service.scanQr("hello"))
                .isInstanceOfSatisfying(ReceiptException.class,
                        e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
        verifyNoInteractions(provider);
    }
}
