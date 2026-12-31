package com.platform.platform.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * A card a user can pay with. Only the brand, the last four digits and the
 * expiry are stored: a full card number never reaches this table.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "saved_card")
public class SavedCard {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "card_id")
    private Integer id;

    /** STUDENT or TEACHER: the two account tables have separate id spaces. */
    @Column(name = "owner_role", nullable = false, length = 20)
    private String ownerRole;

    @Column(name = "owner_id", nullable = false)
    private Integer ownerId;

    @Column(name = "brand", nullable = false, length = 20)
    private String brand;

    @Column(name = "last4", nullable = false, length = 4)
    private String last4;

    @Column(name = "exp_month", nullable = false)
    private Integer expMonth;

    @Column(name = "exp_year", nullable = false)
    private Integer expYear;

    @Column(name = "holder", length = 120)
    private String holder;

    /** 1 marks the card to use by default. Kept as a number so the column type is unambiguous. */
    @Column(name = "is_default", nullable = false)
    private Integer isDefault = 0;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (isDefault == null) {
            isDefault = 0;
        }
    }
}
