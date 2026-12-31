package com.platform.platform.Services;

/** Thrown when a student acts on a course they are not enrolled in. */
public class NotEnrolledException extends RuntimeException {
    public NotEnrolledException(String message) {
        super(message);
    }
}
