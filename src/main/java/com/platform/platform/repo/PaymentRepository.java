package com.platform.platform.repo;

import com.platform.platform.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Integer> {

    List<Payment> findByTeacherIdOrderByCreatedAtDesc(Integer teacherId);

    List<Payment> findByStudentIdOrderByCreatedAtDesc(Integer studentId);

    List<Payment> findByTeacherIdAndCreatedAtAfter(Integer teacherId, LocalDateTime after);
}
