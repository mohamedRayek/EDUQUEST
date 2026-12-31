package com.platform.platform.Services;

import com.platform.platform.entity.Course;
import com.platform.platform.entity.Student;
import com.platform.platform.repo.CourseRepository;
import com.platform.platform.repo.StudentRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;

/** Puts a paying student into a course. Used by the Stripe webhook. */
@Service
@Slf4j
public class EnrollmentService {

    private final CourseRepository courseRepository;
    private final StudentRepository studentRepository;

    public EnrollmentService(CourseRepository courseRepository,
                             StudentRepository studentRepository) {
        this.courseRepository = courseRepository;
        this.studentRepository = studentRepository;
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
        log.info("Enrolled student {} in course {}", studentId, courseId);
        return true;
    }
}
