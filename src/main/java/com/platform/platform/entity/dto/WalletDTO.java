package com.platform.platform.entity.dto;

import java.util.List;

/** A teacher's earnings, rebuilt from payment and withdrawal rows on every read. */
public record WalletDTO(
        double totalEarned,
        double todayRevenue,
        double withdrawn,
        double balance,
        List<SavedCardDTO> cards
) {
}
