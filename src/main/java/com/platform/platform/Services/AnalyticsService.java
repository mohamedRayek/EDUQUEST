package com.platform.platform.Services;

import com.platform.platform.entity.Course;
import com.platform.platform.entity.CourseView;
import com.platform.platform.entity.Message;
import com.platform.platform.entity.Rating;
import com.platform.platform.entity.Student;
import com.platform.platform.entity.dto.TeacherAnalyticsDTO;
import com.platform.platform.entity.dto.WalletDTO;
import com.platform.platform.repo.CourseRepository;
import com.platform.platform.repo.EnrollmentRepository;
import com.platform.platform.repo.CourseViewRepository;
import com.platform.platform.repo.MessageRepository;
import com.platform.platform.repo.RatingRepository;
import com.platform.platform.repo.StudentRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Numbers behind the dashboard charts, computed from rows that actually exist.
 *
 * Every series names what it counts:
 *  - revenuePerCourse / studentsPerCourse / ratingPerCourse: one point per course
 *  - viewsPerDay: course_view rows per calendar day, last 18 days, zero filled
 *  - ratings: star counts from the rating table across the teacher's courses
 *  - activity: recent ratings and recent incoming messages
 */
@Service
@Slf4j
public class AnalyticsService {

    private static final int VIEW_DAYS = 18;
    private static final int ACTIVITY_LIMIT = 6;

    private final CourseRepository courseRepository;
    private final CourseViewRepository courseViewRepository;
    private final RatingRepository ratingRepository;
    private final MessageRepository messageRepository;
    private final StudentRepository studentRepository;
    private final WalletService walletService;
    private final EnrollmentRepository enrollmentRepository;

    public AnalyticsService(CourseRepository courseRepository,
                            CourseViewRepository courseViewRepository,
                            RatingRepository ratingRepository,
                            MessageRepository messageRepository,
                            StudentRepository studentRepository,
                            WalletService walletService,
                            EnrollmentRepository enrollmentRepository) {
        this.courseRepository = courseRepository;
        this.courseViewRepository = courseViewRepository;
        this.ratingRepository = ratingRepository;
        this.messageRepository = messageRepository;
        this.studentRepository = studentRepository;
        this.walletService = walletService;
        this.enrollmentRepository = enrollmentRepository;
    }

    /** Records that a course page was opened. Never lets a view break the page. */
    @Transactional
    public void recordView(Integer courseId, Integer studentId) {
        try {
            CourseView v = new CourseView();
            v.setCourseId(courseId);
            v.setStudentId(studentId);
            v.setViewedAt(LocalDateTime.now());
            courseViewRepository.save(v);
        } catch (RuntimeException e) {
            log.warn("Could not record view of course {}: {}", courseId, e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public TeacherAnalyticsDTO teacherSummary(Integer teacherId) {
        List<Course> mine = new ArrayList<>();
        for (Course c : courseRepository.findAll()) {
            if (c.getTeacher() != null && teacherId.equals(c.getTeacher().getId())) {
                mine.add(c);
            }
        }

        List<TeacherAnalyticsDTO.CoursePoint> revenue = new ArrayList<>();
        List<TeacherAnalyticsDTO.CoursePoint> students = new ArrayList<>();
        List<TeacherAnalyticsDTO.CoursePoint> ratingPoints = new ArrayList<>();
        List<Integer> ids = new ArrayList<>();
        Map<Integer, String> titles = new HashMap<>();

        for (Course c : mine) {
            ids.add(c.getId());
            titles.put(c.getId(), c.getTitle() == null ? "Course " + c.getId() : c.getTitle());
            double price = priceOf(c);
            int enrolled = enrolledCount(c);
            String label = shortLabel(titles.get(c.getId()));
            revenue.add(new TeacherAnalyticsDTO.CoursePoint(c.getId(), label, price * enrolled));
            students.add(new TeacherAnalyticsDTO.CoursePoint(c.getId(), label, enrolled));
            ratingPoints.add(new TeacherAnalyticsDTO.CoursePoint(c.getId(), label, c.getRate()));
        }

        return new TeacherAnalyticsDTO(
                revenue,
                students,
                ratingPoints,
                viewsPerDay(ids),
                ratingSpread(ids),
                activity(teacherId, ids, titles),
                money(teacherId),
                completedCount(ids)
        );
    }

    /** Finished enrollments across the teacher's courses, from enrollment rows. */
    private long completedCount(List<Integer> courseIds) {
        return courseIds.isEmpty() ? 0 : enrollmentRepository.countByCourseIdInAndCompletedAtIsNotNull(courseIds);
    }

    private TeacherAnalyticsDTO.Money money(Integer teacherId) {
        WalletDTO wallet = walletService.wallet(teacherId);
        return new TeacherAnalyticsDTO.Money(
                wallet.todayRevenue(), wallet.totalEarned(), wallet.withdrawn(), wallet.balance());
    }

    private List<TeacherAnalyticsDTO.DayPoint> viewsPerDay(List<Integer> courseIds) {
        Map<String, Double> counts = new LinkedHashMap<>();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        LocalDate today = LocalDate.now();
        for (int i = VIEW_DAYS - 1; i >= 0; i--) {
            counts.put(today.minusDays(i).format(fmt), 0.0);
        }
        if (!courseIds.isEmpty()) {
            LocalDateTime since = today.minusDays(VIEW_DAYS - 1L).atStartOfDay();
            for (CourseView v : courseViewRepository.findByCourseIdInAndViewedAtAfter(courseIds, since)) {
                String key = v.getViewedAt().format(fmt);
                counts.merge(key, 1.0, Double::sum);
            }
        }
        List<TeacherAnalyticsDTO.DayPoint> out = new ArrayList<>();
        for (Map.Entry<String, Double> e : counts.entrySet()) {
            out.add(new TeacherAnalyticsDTO.DayPoint(e.getKey(), e.getValue()));
        }
        return out;
    }

    private TeacherAnalyticsDTO.RatingSpread ratingSpread(List<Integer> courseIds) {
        long five = 0, four = 0, three = 0, two = 0, one = 0;
        long sum = 0, total = 0;
        if (!courseIds.isEmpty()) {
            for (Rating r : ratingRepository.findAll()) {
                if (r.getCourse() == null || !courseIds.contains(r.getCourse().getId())) {
                    continue;
                }
                int stars = r.getStars() == null ? 0 : r.getStars();
                switch (stars) {
                    case 5 -> five++;
                    case 4 -> four++;
                    case 3 -> three++;
                    case 2 -> two++;
                    case 1 -> one++;
                    default -> {
                        continue;
                    }
                }
                sum += stars;
                total++;
            }
        }
        double average = total == 0 ? 0 : (double) sum / total;
        return new TeacherAnalyticsDTO.RatingSpread(average, total, five, four, three, two, one);
    }

    private List<TeacherAnalyticsDTO.Activity> activity(Integer teacherId, List<Integer> courseIds,
                                                        Map<Integer, String> titles) {
        List<TeacherAnalyticsDTO.Activity> items = new ArrayList<>();

        for (Rating r : ratingRepository.findAll()) {
            if (r.getCourse() == null || !courseIds.contains(r.getCourse().getId()) || r.getCreatedAt() == null) {
                continue;
            }
            String who = r.getStudent() == null ? "A student" : nameOr(r.getStudent(), "A student");
            String what = titles.getOrDefault(r.getCourse().getId(), "your course");
            items.add(new TeacherAnalyticsDTO.Activity(
                    who + " rated " + what + " " + r.getStars() + " stars", r.getCreatedAt(), "rating"));
        }

        for (Message m : messageRepository.findByRecipientIdAndRecipientRoleOrderByCreatedAtDesc(teacherId, MessageService.TEACHER)) {
            String who = MessageService.STUDENT.equals(m.getSenderRole())
                    ? studentRepository.findById(m.getSenderId()).map(Student::getName).orElse("A student")
                    : "Someone";
            items.add(new TeacherAnalyticsDTO.Activity(
                    who + " sent you a message", m.getCreatedAt(), "message"));
        }

        items.sort(Comparator.comparing(TeacherAnalyticsDTO.Activity::at,
                Comparator.nullsLast(Comparator.reverseOrder())));
        return items.size() > ACTIVITY_LIMIT ? new ArrayList<>(items.subList(0, ACTIVITY_LIMIT)) : items;
    }

    private String nameOr(Student s, String fallback) {
        return s.getName() == null || s.getName().isBlank() ? fallback : s.getName();
    }

    /** Real enrollment rows when they exist, the stored aggregate otherwise. */
    private int enrolledCount(Course c) {
        if (c.getStudents() != null && !c.getStudents().isEmpty()) {
            return c.getStudents().size();
        }
        return c.getStudentNumber() == null ? 0 : c.getStudentNumber();
    }

    /** The price a student actually pays, the same rule the frontend uses. */
    private double priceOf(Course c) {
        double price = c.getPrice();
        double discount = c.getDiscount();
        if (discount > 0 && discount < price) {
            return price - discount;
        }
        return price;
    }

    private String shortLabel(String title) {
        if (title == null) {
            return "";
        }
        String[] words = title.trim().split("\\s+");
        String out = words.length <= 2 ? title.trim() : words[0] + " " + words[1];
        return out.replaceAll("[^A-Za-z0-9)\\]]+$", "");
    }
}
