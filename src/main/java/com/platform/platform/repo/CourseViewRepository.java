package com.platform.platform.repo;

import com.platform.platform.entity.CourseView;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

public interface CourseViewRepository extends JpaRepository<CourseView, Integer> {

    List<CourseView> findByCourseIdInAndViewedAtAfter(Collection<Integer> courseIds, LocalDateTime after);

    long countByCourseId(Integer courseId);
}
