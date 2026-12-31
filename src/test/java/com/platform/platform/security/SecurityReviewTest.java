package com.platform.platform.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.platform.platform.config.CustomUserDetails;
import com.platform.platform.entity.Admin;
import com.platform.platform.entity.Course;
import com.platform.platform.entity.Enrollment;
import com.platform.platform.entity.File;
import com.platform.platform.entity.Image;
import com.platform.platform.entity.Quiz;
import com.platform.platform.entity.Student;
import com.platform.platform.entity.Teacher;
import com.platform.platform.entity.Video;
import com.platform.platform.repo.AdminRepository;
import com.platform.platform.repo.CourseRepository;
import com.platform.platform.repo.EnrollmentRepository;
import com.platform.platform.repo.QuizRepository;
import com.platform.platform.repo.StudentRepository;
import com.platform.platform.repo.TeacherRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.io.FileOutputStream;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The security review, as executable assertions.
 *
 * Each test drives the real Spring context (H2 + the real Flyway migrations)
 * through MockMvc with a real principal, and asserts the authorization outcome
 * the review asked for - not that a method exists.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityReviewTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired TeacherRepository teachers;
    @Autowired StudentRepository students;
    @Autowired AdminRepository admins;
    @Autowired CourseRepository courses;
    @Autowired EnrollmentRepository enrollments;
    @Autowired QuizRepository quizzes;
    @Value("${file.upload-dir}") String uploadDir;

    Teacher owner;
    Teacher other;
    Student student;
    Admin admin;
    Course course;

    @BeforeEach
    void seed() throws Exception {
        enrollments.deleteAll();
        quizzes.deleteAll();
        courses.deleteAll();

        owner = new Teacher();
        owner.setName("Owner Teacher");
        owner.setEmail("owner-" + System.nanoTime() + "@test.local");
        owner.setPassword("x");
        owner.setRole("TEACHER");
        owner.setSubject("Math");
        owner = teachers.save(owner);

        other = new Teacher();
        other.setName("Other Teacher");
        other.setEmail("other-" + System.nanoTime() + "@test.local");
        other.setPassword("x");
        other.setRole("TEACHER");
        other = teachers.save(other);

        student = new Student();
        student.setName("Enrolled Student");
        student.setEmail("student-" + System.nanoTime() + "@test.local");
        student.setPhone("+201000000000");
        student.setPassword("x");
        student.setRole("STUDENT");
        student = students.save(student);

        admin = new Admin();
        admin.setName("Admin");
        admin.setEmail("admin-" + System.nanoTime() + "@test.local");
        admin.setPassword("x");
        admin.setRole("ADMIN");
        admin = admins.save(admin);

        course = new Course();
        course.setTitle("Paid Course");
        course.setSubTitle("sub");
        course.setSubject("Math");
        course.setDescription("desc");
        course.setPrice(100f);
        course.setDiscount(0f);
        course.setStudentNumber(1);
        course.setMode("ONLINE");
        course.setTeacher(owner);

        Video v1 = new Video();
        v1.setTitle("Lesson 1");
        v1.setUrl("/uploads/test-lesson-1.mp4");
        v1.setDuration(60.0);
        v1.setCourse(course);
        Video v2 = new Video();
        v2.setTitle("Lesson 2");
        v2.setUrl("/uploads/test-lesson-2.mp4");
        v2.setDuration(60.0);
        v2.setCourse(course);
        List<Video> videos = new ArrayList<>();
        videos.add(v1);
        videos.add(v2);
        course.setVideos(videos);

        File doc = new File();
        doc.setName("notes.pdf");
        doc.setUrl("/uploads/test-notes.pdf");
        doc.setCourse(course);
        List<File> files = new ArrayList<>();
        files.add(doc);
        course.setFiles(files);

        Image cover = new Image();
        cover.setName("cover.png");
        cover.setUrl("/uploads/test-cover.png");
        cover.setCourse(course);
        List<Image> images = new ArrayList<>();
        images.add(cover);
        course.setImages(images);

        course = courses.save(course);

        // The student is enrolled: course_student (the access check) and the dated row.
        if (course.getStudents() == null) {
            course.setStudents(new ArrayList<>());
        }
        course.getStudents().add(student);
        courses.save(course);
        Enrollment e = new Enrollment();
        e.setStudentId(student.getId());
        e.setCourseId(course.getId());
        e.setEnrolledAt(LocalDateTime.now());
        enrollments.save(e);

        // Real files so the media endpoint has something to serve.
        Path root = Paths.get(uploadDir);
        java.nio.file.Files.createDirectories(root);
        for (String name : List.of("test-lesson-1.mp4", "test-lesson-2.mp4", "test-notes.pdf", "test-cover.png")) {
            try (FileOutputStream out = new FileOutputStream(root.resolve(name).toFile())) {
                out.write(new byte[] { 1, 2, 3 });
            }
        }
    }

    private Authentication as(com.platform.platform.entity.User user) {
        CustomUserDetails details = new CustomUserDetails(user);
        return new UsernamePasswordAuthenticationToken(details, null, details.getAuthorities());
    }

    private MockHttpServletRequestBuilder withUser(MockHttpServletRequestBuilder builder,
                                                  com.platform.platform.entity.User user) {
        return user == null ? builder : builder.with(authentication(as(user)));
    }

    // ---- item 1: no student identity leaves the API ------------------------
    @Test
    void courseResponsesNeverCarryStudentIdentity() throws Exception {
        String body = mvc.perform(withUser(get("/courses/search").param("subject", "Math"), admin))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain(student.getEmail());
        assertThat(body).doesNotContain(student.getPhone());
        assertThat(body).doesNotContain("\"students\"");
        assertThat(body).doesNotContain("\"password\"");
    }

    @Test
    void ratingResponseHasNoStudentOrCourseRecord() throws Exception {
        String body = mvc.perform(withUser(
                        post("/courses/ratings/" + course.getId() + "/rate").param("stars", "5"), student))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain(student.getEmail());
        assertThat(body).doesNotContain("\"student\"");
        assertThat(body).contains("\"stars\":5");
    }

    // ---- item 2: only the owner may edit or delete -------------------------
    @Test
    void anotherTeacherCannotEditOrDeleteTheCourse() throws Exception {
        mvc.perform(withUser(put("/courses/" + course.getId()), other)
                        .contentType("application/json")
                        .content("{\"title\":\"Hijacked\"}"))
                .andExpect(status().isForbidden());

        mvc.perform(withUser(delete("/courses/" + course.getId()), other))
                .andExpect(status().isForbidden());

        assertThat(courses.findById(course.getId())).isPresent();

        mvc.perform(withUser(delete("/courses/" + course.getId()), owner))
                .andExpect(status().isNoContent());
    }

    // ---- item 3: analytics is the teacher's own ----------------------------
    @Test
    void analyticsRefusesStudentsAndOtherTeachers() throws Exception {
        mvc.perform(withUser(get("/analytics/teacher/" + owner.getId()), student))
                .andExpect(status().isForbidden());
        mvc.perform(withUser(get("/analytics/teacher/" + owner.getId()), other))
                .andExpect(status().isForbidden());
        mvc.perform(withUser(get("/analytics/teacher/" + owner.getId()), owner))
                .andExpect(status().isOk());
        mvc.perform(withUser(get("/analytics/teacher/" + owner.getId()), admin))
                .andExpect(status().isOk());
    }

    // ---- item 4: withdrawals are the teacher's own -------------------------
    @Test
    void withdrawalsRefuseAStudentEvenWithACollidingId() throws Exception {
        mvc.perform(withUser(get("/wallet/withdrawals"), student))
                .andExpect(status().isForbidden());
        mvc.perform(withUser(get("/wallet/withdrawals"), owner))
                .andExpect(status().isOk());
    }

    // ---- item 5: paid media ------------------------------------------------
    @Test
    void publicViewerGetsTheFirstLessonOnlyAndNoFiles() throws Exception {
        String body = mvc.perform(get("/courses/" + course.getId()))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode node = json.readTree(body);

        assertThat(node.get("videos")).hasSize(1);
        assertThat(node.get("videos").get(0).get("title").asText()).isEqualTo("Lesson 1");
        assertThat(node.get("files")).isEmpty();
        // The one URL that is handed out is signed.
        assertThat(node.get("videos").get(0).get("url").asText()).contains("s=");
    }

    @Test
    void enrolledStudentOwnerAndAdminGetEveryLessonAndTheFiles() throws Exception {
        for (com.platform.platform.entity.User viewer : List.of(student, owner, admin)) {
            String body = mvc.perform(withUser(get("/courses/" + course.getId()), viewer))
                    .andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString();
            JsonNode node = json.readTree(body);
            assertThat(node.get("videos")).hasSize(2);
            assertThat(node.get("files")).hasSize(1);
            assertThat(node.get("files").get(0).get("url").asText()).contains("s=");
        }
    }

    @Test
    void mediaEndpointRefusesAnUnsignedPaidFileAndServesASignedOne() throws Exception {
        mvc.perform(get("/uploads/test-lesson-1.mp4"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/uploads/test-notes.pdf"))
                .andExpect(status().isForbidden());

        String body = mvc.perform(withUser(get("/courses/" + course.getId()), student))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String signed = json.readTree(body).get("videos").get(1).get("url").asText();

        mvc.perform(get(signed)).andExpect(status().isOk());
        // The cover image stays public.
        mvc.perform(get("/uploads/test-cover.png")).andExpect(status().isOk());
    }

    // ---- item 9: quizzes belong to a teacher -------------------------------
    @Test
    void aQuizIsScopedToItsOwnerAndNotToTheNewestRow() throws Exception {
        mvc.perform(withUser(post("/quizzes/create"), owner)
                        .contentType("application/json")
                        .content("{\"name\":\"Owner quiz\",\"subject\":\"Math\"}"))
                .andExpect(status().isOk());

        // The other teacher has no quiz of their own, so there is nothing to edit.
        mvc.perform(withUser(get("/quizzes/active"), other))
                .andExpect(status().isNoContent());
        mvc.perform(withUser(post("/quizzes/questions"), other)
                        .contentType("application/json")
                        .content("{\"question\":\"q\",\"option1\":\"a\",\"option2\":\"b\",\"option3\":\"c\",\"option4\":\"d\",\"rightChoice\":\"A\"}"))
                .andExpect(status().isForbidden());

        // The owner does get their quiz back.
        mvc.perform(withUser(get("/quizzes/active"), owner))
                .andExpect(status().isOk());
    }
}
