package com.platform.platform.Services;

import com.platform.platform.entity.Course;
import com.platform.platform.entity.Enrollment;
import com.platform.platform.entity.Student;
import com.platform.platform.repo.EnrollmentRepository;
import com.platform.platform.repo.CourseRepository;
import com.platform.platform.repo.StudentRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** Puts a paying student into a course. Used by the Stripe webhook. */
@Service
@Slf4j
public class EnrollmentService {

    private final CourseRepository courseRepository;
    private final StudentRepository studentRepository;
    private final EnrollmentRepository enrollmentRepository;

    public EnrollmentService(CourseRepository courseRepository,
                             StudentRepository studentRepository,
                             EnrollmentRepository enrollmentRepository) {
        this.courseRepository = courseRepository;
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    /** The enrollment rows for one student, newest first. */
    public List<Enrollment> forStudent(Integer studentId) {
        return enrollmentRepository.findByStudentId(studentId);
    }

    /** Marks a course finished for one student; idempotent. */
    @Transactional
    public Enrollment complete(Integer studentId, Integer courseId) {
        Enrollment e = enrollmentRepository.findByStudentIdAndCourseId(studentId, courseId)
                .orElseThrow(() -> new IllegalArgumentException("You are not enrolled in that course"));
        if (e.getCompletedAt() == null) {
            e.setCompletedAt(LocalDateTime.now());
            e.setProgress(100);
            e = enrollmentRepository.save(e);
        }
        return e;
    }

    /**
     * Idempotent: Stripe retries webhooks, and a retry must not duplicate
     * anything. Returns true when this call was the one that enrolled.
     */
    @Transactional
    public boolean enroll(Integer studentId, Integer courseId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new IllegalArgumentException("Student not found: " + studentId));
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new IllegalArgumentException("Course not found: " + courseId));

        if (course.getStudents() == null) {
            course.setStudents(new ArrayList<>());
        }

        boolean alreadyEnrolled = course.getStudents().stream()
                .anyMatch(s -> s.getId() != null && s.getId().equals(studentId));
        if (alreadyEnrolled) {
            log.info("Student {} was already enrolled in course {}", studentId, courseId);
            return false;
        }

        course.getStudents().add(student);
        courseRepository.save(course);

        // Keep the dated row too: course_student says "linked", this says when.
        Optional<Enrollment> existing = enrollmentRepository.findByStudentIdAndCourseId(studentId, courseId);
        if (existing.isEmpty()) {
            Enrollment row = new Enrollment();
            row.setStudentId(studentId);
            row.setCourseId(courseId);
            row.setEnrolledAt(LocalDateTime.now());
            row.setProgress(0);
            enrollmentRepository.save(row);
        }
        log.info("Enrolled student {} in course {}", studentId, courseId);
        return true;
    }
}
