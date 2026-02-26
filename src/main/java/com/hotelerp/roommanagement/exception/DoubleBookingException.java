package com.hotelerp.roommanagement.exception;

public class DoubleBookingException extends IllegalStateException {
    public DoubleBookingException(String message) {
        super(message);
    }
}
