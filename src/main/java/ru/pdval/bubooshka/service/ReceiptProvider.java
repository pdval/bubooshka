package ru.pdval.bubooshka.service;

import ru.pdval.bubooshka.dto.ReceiptDraftDto;

/** Источник данных чека; реализацию можно заменить (например, на ОФД «QR Cash» или API ФНС). */
public interface ReceiptProvider {

    ReceiptDraftDto fetchByQr(String qr);
}
