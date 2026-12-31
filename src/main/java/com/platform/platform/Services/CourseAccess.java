package com.platform.platform.Services;

import com.platform.platform.config.CustomUserDetails;
import com.platform.platform.entity.Course;
import com.platform.platform.entity.Student;
import com.platform.platform.repo.CourseRepository;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * One place that answers "may this caller see the paid part of this course".
 *
 * OWNER  - the teacher who owns it, or an admin
 * ENROLLED - a student with a row in course_student
 * PUBLIC - everybody else, which gets the course page and the first lesson only
 */
@Service
public class CourseAccess {

    public enum Level { PUBLIC, ENROLLED, OWNER }

    private final CourseRepository courseRepository;

    public CourseAccess(CourseRepository courseRepository) {
        this.courseRepository = courseRepository;
    }

    @Transactional(readOnly = true)
    public Level level(Integer courseId, Authentication authentication) {
        CustomUserDetails me = principal(authentication);
        if (me == null) {
            return Level.PUBLIC;
        }
        Course course = courseRepository.findById(courseId).orElse(null);
        if (course == null) {
            return Level.PUBLIC;
        }
        if ("ADMIN".equals(me.getUserRole())) {
            return Level.OWNER;
        }
        if ("TEACHER".equals(me.getUserRole())
                && course.getTeacher() != null
                && me.getUserId().equals(course.getTeacher().getId())) {
            return Level.OWNER;
        }
        if ("STUDENT".equals(me.getUserRole()) && course.getStudents() != null) {
            boolean enrolled = course.getStudents().stream()
                    .anyMatch((Student s) -> s.getId() != null && s.getId().equals(me.getUserId()));
            if (enrolled) {
                return Level.ENROLLED;
            }
        }
        return Level.PUBLIC;
    }

    public boolean owns(Integer courseId, Authentication authentication) {
        return level(courseId, authentication) == Level.OWNER;
    }

    public CustomUserDetails principal(Authentication authentication) {
        if (authentication != null && authentication.getPrincipal() instanceof CustomUserDetails details) {
            return details;
        }
        return null;
    }
}
