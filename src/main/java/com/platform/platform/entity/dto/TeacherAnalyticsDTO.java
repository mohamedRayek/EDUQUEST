package com.platform.platform.entity.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Everything the instructor dashboard's charts draw, computed from real rows.
 * Each series names the dimension it is aggregated over, so the chart never
 * has to guess what a point means.
 */
public record TeacherAnalyticsDTO(
        List<CoursePoint> revenuePerCourse,
        List<CoursePoint> studentsPerCourse,
        List<CoursePoint> ratingPerCourse,
        List<DayPoint> viewsPerDay,
        RatingSpread ratings,
        List<Activity> activity,
        Money money,
        long completedCourses
) {

    /** One value for one course. */
    public record CoursePoint(Integer courseId, String label, double value) {
    }

    /** One value for one calendar day, yyyy-MM-dd. */
    public record DayPoint(String date, double value) {
    }

    /** Star counts across every course the teacher owns. */
    public record RatingSpread(double average, long total, long five, long four, long three, long two, long one) {
    }

    /** Money the instructor can see and act on, all derived from payment and withdrawal rows. */
    public record Money(double todayRevenue, double totalEarned, double withdrawn, double balance) {
    }

    /** A real event: a new rating, a new message, a new student. */
    public record Activity(String text, LocalDateTime at, String kind) {
    }
}
