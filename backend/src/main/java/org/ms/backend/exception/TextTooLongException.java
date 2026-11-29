package org.ms.backend.exception;

public class TextTooLongException extends RuntimeException {
    public TextTooLongException(String message) {
        super(message);
    }
}
