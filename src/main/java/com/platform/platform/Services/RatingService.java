package com.platform.platform.Services;

import com.platform.platform.entity.Course;
import com.platform.platform.entity.Rating;
import com.platform.platform.entity.RatingDistribution;
import com.platform.platform.entity.Student;
import com.platform.platform.repo.CourseRepository;
import com.platform.platform.repo.RatingDistributionRepository;
import com.platform.platform.repo.RatingRepository;
import com.platform.platform.repo.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class RatingService {

    private final RatingRepository ratingRepository;
    private final CourseRepository courseRepository;
    private final RatingDistributionRepository ratingDistributionRepository;
    private final StudentRepository studentRepository;

    public RatingService(RatingRepository ratingRepository,
                         CourseRepository courseRepository,
                         RatingDistributionRepository ratingDistributionRepository,
                         StudentRepository studentRepository) {
        this.ratingRepository = ratingRepository;
        this.courseRepository = courseRepository;
        this.ratingDistributionRepository = ratingDistributionRepository;
        this.studentRepository = studentRepository;
    }

    @Transactional
    public Rating addRating(Integer courseId, Integer studentId, Integer stars) {
        if (stars == null || stars < 1 || stars > 5) {
            throw new IllegalArgumentException("Rating must be between 1 and 5 stars");
        }
        if (studentId == null) {
            throw new IllegalArgumentException("Student is required");
        }

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new IllegalArgumentException("Course not found"));

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new IllegalArgumentException("Student not found"));

        // Only people who are actually in the course may rate it.
        boolean enrolled = course.getStudents() != null && course.getStudents().stream()
                .anyMatch(s -> s.getId() != null && s.getId().equals(studentId));
        if (!enrolled) {
            throw new NotEnrolledException("You are not enrolled in this course");
        }

        Optional<Rating> existingRating =
                ratingRepository.findByCourseIdAndStudentId(courseId, studentId);

        RatingDistribution distribution = course.getRatingDistribution();
        if (distribution == null) {
            distribution = new RatingDistribution();
            distribution.setCourse(course);
            course.setRatingDistribution(distribution);
        }

        Rating rating;
        if (existingRating.isPresent()) {
            rating = existingRating.get();
            updateDistribution(distribution, rating.getStars(), false); // remove old stars
            rating.setStars(stars);
        } else {
            rating = new Rating();
            rating.setStars(stars);
            rating.setCourse(course);
            rating.setStudent(student);   // was missing: student_id is NOT NULL
        }

        updateDistribution(distribution, stars, true);
        ratingDistributionRepository.save(distribution);

        updateCourseAverageRating(course, distribution);
        courseRepository.save(course);

        return ratingRepository.save(rating);
    }

    private void updateDistribution(RatingDistribution distribution, Integer stars, boolean isAdd) {
        if (stars == null) {
            return;
        }
        int change = isAdd ? 1 : -1;

        switch (stars) {
            case 1 -> distribution.setOneStars(Math.max(0, distribution.getOneStars() + change));
            case 2 -> distribution.setTwoStars(Math.max(0, distribution.getTwoStars() + change));
            case 3 -> distribution.setThreeStars(Math.max(0, distribution.getThreeStars() + change));
            case 4 -> distribution.setFourStars(Math.max(0, distribution.getFourStars() + change));
            case 5 -> distribution.setFiveStars(Math.max(0, distribution.getFiveStars() + change));
            default -> {
            }
        }
    }

    private void updateCourseAverageRating(Course course, RatingDistribution distribution) {
        int totalRatings = distribution.getOneStars()
                + distribution.getTwoStars()
                + distribution.getThreeStars()
                + distribution.getFourStars()
                + distribution.getFiveStars();

        if (totalRatings > 0) {
            float sum = distribution.getOneStars() * 1
                    + distribution.getTwoStars() * 2
                    + distribution.getThreeStars() * 3
                    + distribution.getFourStars() * 4
                    + distribution.getFiveStars() * 5;
            course.setRate(sum / totalRatings);
        } else {
            course.setRate(0);
        }
    }

    /**
     * A course nobody has rated yet returns an all-zero distribution instead of
     * a 500, so the front end can render empty stars.
     */
    @Transactional(readOnly = true)
    public RatingDistribution getRatingDistribution(Integer courseId) {
        return ratingDistributionRepository.findByCourseId(courseId)
                .orElseGet(() -> {
                    RatingDistribution empty = new RatingDistribution();
                    courseRepository.findById(courseId).ifPresent(empty::setCourse);
                    return empty;
                });
    }
}
