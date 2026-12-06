package ru.pdval.bubooshka.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Строка QR-кода чека: t=...&s=...&fn=...&i=...&fp=...&n=... */
public record ReceiptScanRequest(@NotBlank @Size(max = 500) String qr) {
}
