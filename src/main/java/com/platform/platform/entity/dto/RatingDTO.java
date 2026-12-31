package com.platform.platform.entity.dto;

import java.time.LocalDateTime;

/** A rating as returned to a client: no student record, no course record. */
public record RatingDTO(
        Integer id,
        Integer courseId,
        Integer stars,
        LocalDateTime createdAt
) {
}
