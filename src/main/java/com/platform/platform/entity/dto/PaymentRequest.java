package com.platform.platform.entity.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * Checkout request. The amount is NOT taken from the caller: the server reads
 * the price of the course named by courseId. `amount` is kept only so old
 * clients that still send it do not fail validation; it is ignored.
 */
@Data
public class PaymentRequest {

    @NotNull(message = "courseId is required")
    private Integer courseId;

    /** Ignored. Kept for backwards compatibility with the old frontend. */
    @Deprecated
    private Long amount;

    private String description;

    /** Ignored: the student is taken from the authenticated principal. */
    @Deprecated
    private String studentId;

    /** Ignored: the currency comes from stripe.currency. */
    @Deprecated
    private String currency;
}
