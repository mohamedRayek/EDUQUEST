package com.platform.platform.repo;

import com.platform.platform.entity.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Integer> {

    List<Enrollment> findByStudentId(Integer studentId);

    List<Enrollment> findByCourseIdIn(List<Integer> courseIds);

    Optional<Enrollment> findByStudentIdAndCourseId(Integer studentId, Integer courseId);

    long countByCourseIdInAndCompletedAtIsNotNull(List<Integer> courseIds);

    long countByStudentIdAndCompletedAtIsNotNull(Integer studentId);
}
