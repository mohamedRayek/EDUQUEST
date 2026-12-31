package com.platform.platform.entity.dto;

import java.time.LocalDateTime;

public record WithdrawalDTO(
        Integer id,
        double amount,
        String status,
        String method,
        LocalDateTime requestedAt,
        LocalDateTime processedAt
) {
}
