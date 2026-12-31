package com.platform.platform.entity.dto;

/** Somebody the current user may start a conversation with. */
public record ContactDTO(
        Integer id,
        String role,
        String name,
        String subtitle
) {
}
