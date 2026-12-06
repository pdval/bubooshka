package ru.pdval.bubooshka.service;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;
import ru.pdval.bubooshka.dto.ReceiptDraftDto;
import ru.pdval.bubooshka.exception.ReceiptException;

@Service
@RequiredArgsConstructor
public class ReceiptService {

    private static final Set<String> REQUIRED_QR_KEYS = Set.of("t", "s", "fn", "i", "fp");

    private final ReceiptProvider provider;

    public ReceiptDraftDto scanQr(String qr) {
        String trimmed = qr == null ? "" : qr.trim();
        Set<String> keys = Arrays.stream(trimmed.split("&"))
                .map(part -> part.contains("=") ? part.substring(0, part.indexOf('=')) : part)
                .collect(Collectors.toSet());
        if (!keys.containsAll(REQUIRED_QR_KEYS)) {
            throw new ReceiptException(HttpStatus.BAD_REQUEST,
                    "Некорректная строка QR: ожидаются параметры t, s, fn, i, fp");
        }
        return provider.fetchByQr(trimmed);
    }
}
