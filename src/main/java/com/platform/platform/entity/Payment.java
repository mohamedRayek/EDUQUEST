package com.platform.platform.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/** A completed checkout: who paid what for which course, and when. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "payment")
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "payment_id")
    private Integer id;

    @Column(name = "student_id")
    private Integer studentId;

    @Column(name = "course_id")
    private Integer courseId;

    /** Denormalised so the instructor's totals never depend on the course row surviving. */
    @Column(name = "teacher_id")
    private Integer teacherId;

    @Column(name = "amount", nullable = false)
    private double amount;

    @Column(name = "currency", nullable = false, length = 8)
    private String currency = "EGP";

    @Column(name = "status", nullable = false, length = 20)
    private String status = "SUCCEEDED";

    @Column(name = "stripe_intent", length = 255)
    private String stripeIntent;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
