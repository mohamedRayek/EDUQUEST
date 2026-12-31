package com.platform.platform.entity.dto;

import java.time.LocalDateTime;

/** One row of the message list: the other person plus the last thing said. */
public record ThreadDTO(
        Integer userId,
        String role,
        String name,
        String subtitle,
        String lastMessage,
        LocalDateTime lastAt,
        long unread
) {
}
