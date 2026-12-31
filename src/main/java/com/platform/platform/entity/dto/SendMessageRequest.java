package com.platform.platform.entity.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SendMessageRequest(
        @NotNull Integer recipientId,
        @NotNull String recipientRole,
        @NotBlank @Size(max = 4000) String body
) {
}
