package com.platform.platform.entity.dto;

import java.time.LocalDateTime;

/** One message as the frontend renders it: body, direction, timestamp. */
public record MessageDTO(
        Integer id,
        boolean mine,
        String body,
        LocalDateTime createdAt
) {
}
