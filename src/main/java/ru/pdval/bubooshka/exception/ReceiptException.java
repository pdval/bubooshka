package ru.pdval.bubooshka.exception;

import org.springframework.http.HttpStatus;

/** Ошибка распознавания чека; статус ответа задаётся при создании. */
public class ReceiptException extends RuntimeException {

    private final HttpStatus status;

    public ReceiptException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public ReceiptException(HttpStatus status, String message, Throwable cause) {
        super(message, cause);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
