package com.platform.platform.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * One message in a conversation between a student and a teacher.
 *
 * A conversation is not a stored row of its own: the pair
 * (senderRole, senderId) - (recipientRole, recipientId) identifies it, which
 * keeps the table flat and makes "who wrote to whom" answerable with one query.
 * Roles are stored next to the ids because student and teacher ids come from
 * different tables and can collide.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "message")
public class Message {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "message_id")
    private Integer id;

    @Column(name = "sender_id", nullable = false)
    private Integer senderId;

    /** STUDENT or TEACHER. */
    @Column(name = "sender_role", nullable = false, length = 20)
    private String senderRole;

    @Column(name = "recipient_id", nullable = false)
    private Integer recipientId;

    /** STUDENT or TEACHER. */
    @Column(name = "recipient_role", nullable = false, length = 20)
    private String recipientRole;

    @Column(name = "body", nullable = false, length = 4000)
    private String body;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "read_at")
    private LocalDateTime readAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
