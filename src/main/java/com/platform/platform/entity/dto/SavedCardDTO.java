package com.platform.platform.entity.dto;

/** Only what a card display needs: brand, last four, expiry. Never a number. */
public record SavedCardDTO(
        Integer id,
        String brand,
        String last4,
        Integer expMonth,
        Integer expYear,
        String holder,
        boolean isDefault
) {
}
