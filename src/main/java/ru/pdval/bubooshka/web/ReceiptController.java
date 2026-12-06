package ru.pdval.bubooshka.web;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import ru.pdval.bubooshka.dto.ReceiptDraftDto;
import ru.pdval.bubooshka.dto.ReceiptScanRequest;
import ru.pdval.bubooshka.service.ReceiptService;

@RestController
@RequestMapping("/receipts")
@RequiredArgsConstructor
public class ReceiptController {

    private final ReceiptService service;

    @PostMapping("/scan")
    public ReceiptDraftDto scan(@Valid @RequestBody ReceiptScanRequest request) {
        return service.scanQr(request.qr());
    }
}
