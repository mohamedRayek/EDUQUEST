package com.platform.platform.controller;

import com.platform.platform.Services.AnalyticsService;
import com.platform.platform.Services.CourseAccess;
import com.platform.platform.Services.CourseService;
import com.platform.platform.Services.MediaSigner;
import com.platform.platform.Services.FileUploadUtil;
import com.platform.platform.Services.RatingService;
import com.platform.platform.config.CustomUserDetails;
import com.platform.platform.entity.Course;
import com.platform.platform.entity.Image;
import com.platform.platform.entity.Rating;
import com.platform.platform.entity.RatingDistribution;
import com.platform.platform.entity.Video;
import com.platform.platform.entity.dto.CourseDTO;
import com.platform.platform.entity.dto.RatingDTO;
import com.platform.platform.entity.dto.FileDTO;
import com.platform.platform.entity.dto.VideoDTO;
import com.platform.platform.entity.dto.ImageDTO;
import com.platform.platform.repo.CourseRepository;
import io.swagger.v3.oas.annotations.Parameter;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import ws.schild.jave.EncoderException;
import ws.schild.jave.MultimediaInfo;
import ws.schild.jave.MultimediaObject;

import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/courses")
@RequiredArgsConstructor
@Slf4j
public class CourseController {

    private final CourseService courseService;
    private final RatingService ratingService;
    private final AnalyticsService analyticsService;
    private final CourseAccess courseAccess;
    private final MediaSigner mediaSigner;
    private final CourseRepository courseRepository;

    @Value("${file.upload-dir}")
    private String uploadDir;

    @GetMapping
    public ResponseEntity<List<CourseDTO>> getAllCourses() {
        return new ResponseEntity<>(courseService.getAllCourses(), HttpStatus.OK);
    }

    /**
     * Serving a course page also records that it was viewed: the instructor
     * dashboard's Profile View chart is built from those rows, so the number on
     * the chart is real traffic rather than a stored figure.
     */
    @GetMapping("/{id}")
    public ResponseEntity<CourseDTO> getCourseById(@PathVariable int id, Authentication auth) {
        Optional<CourseDTO> found = courseService.getCourseById(id);
        if (found.isEmpty()) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }
        CourseAccess.Level level = courseAccess.level(id, auth);
        CourseDTO shaped = shape(found.get(), level);

        CustomUserDetails me = courseAccess.principal(auth);
        analyticsService.recordView(id, me != null && "STUDENT".equals(me.getUserRole()) ? me.getUserId() : null);
        return new ResponseEntity<>(shaped, HttpStatus.OK);
    }

    /**
     * Public callers get the course page and the first lesson as a free preview;
     * files and every other lesson are removed rather than hidden in the client.
     * The URLs that survive are signed and short-lived.
     */
    private CourseDTO shape(CourseDTO course, CourseAccess.Level level) {
        boolean full = level != CourseAccess.Level.PUBLIC;
        List<VideoDTO> videos = course.videos() == null ? List.of() : course.videos();
        if (!full && videos.size() > 1) {
            videos = List.of(videos.get(0));
        }
        List<VideoDTO> signedVideos = videos.stream()
                .map(v -> new VideoDTO(v.id(), mediaSigner.sign(v.url()), v.title()))
                .toList();
        List<FileDTO> files = full && course.files() != null
                ? course.files().stream().map(f -> new FileDTO(f.id(), mediaSigner.sign(f.url()), f.name())).toList()
                : List.of();
        return new CourseDTO(course.id(), course.title(), course.subTitle(), course.subject(),
                course.description(), course.price(), course.discount(), course.duration(),
                course.lessonNumber(), course.level(), course.studentNumber(), course.rate(),
                course.teacherId(), course.teacherName(), course.teacherSubject(), course.studentCount(),
                course.mode(), course.imageUrl(), course.goals(), signedVideos, course.images(), files);
    }

    /**
     * Creates a course with optional media.
     *
     * Declared as multipart/form-data and bound through a form object, so
     * springdoc documents one multipart request body: text fields plus real
     * file pickers. With plain @RequestParam MultipartFile[] the file arrays
     * were documented as query parameters of type array<string>, which Swagger
     * UI cannot send ("Value must be a string" for every element).
     *
     * Field names (title, subTitle, description, price, files, videos, images)
     * are unchanged, so existing clients keep working.
     */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> createCourse(@ModelAttribute CourseUploadForm form) {

        if (!StringUtils.hasText(form.getSubTitle()) || !StringUtils.hasText(form.getDescription())) {
            throw new IllegalArgumentException("subTitle and description are required");
        }

        String title = form.getTitle();
        String subTitle = form.getSubTitle();
        String description = form.getDescription();
        float price = form.getPrice();
        MultipartFile[] files = form.getFiles();
        MultipartFile[] videos = form.getVideos();
        MultipartFile[] images = form.getImages();

        try {
            File uploadDirectory = new File(uploadDir);
            if (!uploadDirectory.exists() && !uploadDirectory.mkdirs()) {
                throw new IOException("Failed to create upload directory: " + uploadDir);
            }

            Course course = new Course();
            course.setTitle(title);
            course.setSubTitle(subTitle);
            course.setDescription(description);
            course.setPrice(price);
            course.setMode(StringUtils.hasText(form.getMode()) ? form.getMode().trim().toUpperCase() : "ONLINE");

            // Documents
            if (files != null && files.length > 0) {
                List<com.platform.platform.entity.File> fileList = new ArrayList<>();
                for (MultipartFile file : files) {
                    if (!file.isEmpty()) {
                        String savedFileName = FileUploadUtil.saveFile(
                                uploadDir, file, FileUploadUtil.DOCUMENT_EXTENSIONS);

                        com.platform.platform.entity.File fileEntity =
                                new com.platform.platform.entity.File();
                        fileEntity.setName(file.getOriginalFilename());
                        fileEntity.setUrl("/uploads/" + savedFileName);
                        fileEntity.setCourse(course);
                        fileList.add(fileEntity);
                    }
                }
                course.setFiles(fileList);
            }

            // Videos
            double totalDuration = 0;
            if (videos != null && videos.length > 0) {
                List<Video> videoList = new ArrayList<>();
                for (MultipartFile video : videos) {
                    if (!video.isEmpty()) {
                        String fileName = FileUploadUtil.saveFile(
                                uploadDir, video, FileUploadUtil.VIDEO_EXTENSIONS);
                        File savedVideo = new File(uploadDir + File.separator + fileName);

                        try {
                            MultimediaObject multimediaObject = new MultimediaObject(savedVideo);
                            MultimediaInfo info = multimediaObject.getInfo();
                            totalDuration += info.getDuration() / 1000.0;
                        } catch (EncoderException e) {
                            log.warn("Could not read the duration of {}: {}", fileName, e.getMessage());
                        }

                        Video videoEntity = new Video();
                        videoEntity.setTitle(video.getOriginalFilename());
                        videoEntity.setUrl("/uploads/" + fileName);
                        videoEntity.setCourse(course);
                        videoList.add(videoEntity);
                    }
                }
                course.setVideos(videoList);
                course.setDuration(totalDuration);
            }

            // Images
            if (images != null && images.length > 0) {
                List<Image> imageList = new ArrayList<>();
                for (MultipartFile image : images) {
                    if (!image.isEmpty()) {
                        String fileName = FileUploadUtil.saveFile(
                                uploadDir, image, FileUploadUtil.IMAGE_EXTENSIONS);

                        Image imageEntity = new Image();
                        imageEntity.setName(image.getOriginalFilename());
                        imageEntity.setUrl("/uploads/" + fileName);
                        imageEntity.setCourse(course);
                        imageList.add(imageEntity);
                    }
                }
                course.setImages(imageList);
            }

            Course savedCourse = courseService.saveCourse(course);
            return new ResponseEntity<>(courseService.getCourseById(savedCourse.getId())
                    .orElseThrow(() -> new IllegalStateException("Course disappeared after save")), HttpStatus.CREATED);

        } catch (IOException e) {
            log.error("Upload failed", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("File upload failed: " + e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateCourse(@PathVariable int id,
                                          @RequestBody Course courseDetails,
                                          Authentication auth) {
        if (!courseAccess.owns(id, auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(java.util.Map.of("error", "You do not own this course"));
        }
        Course updatedCourse = courseService.updateCourse(id, courseDetails);
        return ResponseEntity.ok(courseService.getCourseById(updatedCourse.getId()).orElse(null));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCourse(@PathVariable int id, Authentication auth) {
        if (!courseAccess.owns(id, auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(java.util.Map.of("error", "You do not own this course"));
        }
        courseService.deleteCourse(id);
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    /**
     * Search courses by subject (limit 5). Excludes the caller's own courses
     * when the caller is a teacher. This route is public, so there may be no
     * principal at all, and an admin has no teacher id: both cases now skip the
     * exclusion instead of casting null / using the admin's id as a teacher id.
     */
    @GetMapping("/search")
    public ResponseEntity<List<CourseDTO>> searchCoursesBySubject(
            @RequestParam String subject,
            Authentication authentication) {

        Integer currentTeacherId = null;
        if (authentication != null
                && authentication.getPrincipal() instanceof CustomUserDetails userDetails
                && "TEACHER".equals(userDetails.getUserRole())) {
            currentTeacherId = userDetails.getUserId();
        }

        Pageable limit = PageRequest.of(0, 5);
        List<Course> courses = (currentTeacherId == null
                ? courseRepository.findBySubjectContainingIgnoreCase(subject, limit)
                : courseRepository.findBySubjectContainingIgnoreCaseAndTeacherIdNot(
                        subject, currentTeacherId, limit))
                .getContent();

        return ResponseEntity.ok(courses.stream()
                .map(c -> courseService.getCourseById(c.getId()).orElse(null))
                .filter(java.util.Objects::nonNull)
                .toList());
    }

    /**
     * Rate a course. The student is whoever holds the token: studentId is no
     * longer read from the request, and the service checks enrolment.
     */
    @PostMapping("/ratings/{courseId}/rate")
    public ResponseEntity<RatingDTO> rateCourse(
            @PathVariable Integer courseId,
            @RequestParam Integer stars,
            Authentication authentication) {

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
        Rating rating = ratingService.addRating(courseId, userDetails.getUserId(), stars);
        return ResponseEntity.ok(new RatingDTO(rating.getId(), courseId, rating.getStars(), rating.getCreatedAt()));
    }

    @GetMapping("/ratings/{courseId}/distribution")
    public ResponseEntity<RatingDistribution> getRatingDistribution(@PathVariable Integer courseId) {
        return ResponseEntity.ok(ratingService.getRatingDistribution(courseId));
    }

    /**
     * Adds one image to an existing course and makes it the cover: the card
     * shows images[0], so the newest upload leads. Only image extensions pass.
     */
    @PostMapping(value = "/{id}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> addImage(@PathVariable int id,
                                      @RequestParam("image") MultipartFile image,
                                      Authentication auth) {
        Course course = courseRepository.findById(id).orElse(null);
        if (course == null) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }
        if (image == null || image.isEmpty()) {
            return ResponseEntity.badRequest().body(java.util.Map.of("error", "An image file is required"));
        }
        if (auth != null && auth.getPrincipal() instanceof CustomUserDetails details
                && "TEACHER".equals(details.getUserRole())
                && (course.getTeacher() == null || !details.getUserId().equals(course.getTeacher().getId()))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(java.util.Map.of("error", "Not your course"));
        }
        try {
            String saved = FileUploadUtil.saveFile(uploadDir, image, FileUploadUtil.IMAGE_EXTENSIONS);
            Image row = new Image();
            row.setName(image.getOriginalFilename());
            row.setUrl("/uploads/" + saved);
            row.setCourse(course);
            if (course.getImages() == null) {
                course.setImages(new ArrayList<>());
            }
            course.getImages().add(0, row);
            courseRepository.save(course);
            return new ResponseEntity<>(new ImageDTO(row.getId(), row.getUrl()), HttpStatus.CREATED);
        } catch (IOException e) {
            log.error("Could not store image for course {}", id, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(java.util.Map.of("error", "Could not store the image"));
        }
    }

    /** Form object for POST /courses (multipart/form-data). */
    @Getter
    @Setter
    public static class CourseUploadForm {

        @Parameter(description = "Course title (optional)")
        private String title;

        @Parameter(description = "Short subtitle (required)")
        private String subTitle;

        @Parameter(description = "Course description (required)")
        private String description;

        @Parameter(description = "Price in EGP (required)", example = "250")
        private float price;

        @Parameter(description = "Documents: pdf, doc, docx, ppt, pptx, xls, xlsx, txt, csv, zip")
        private MultipartFile[] files;

        @Parameter(description = "Videos: mp4, webm, mov, m4v, avi, mkv")
        private MultipartFile[] videos;

        @Parameter(description = "Images: jpg, jpeg, png, gif, webp, bmp")
        private MultipartFile[] images;

        @Parameter(description = "ONLINE or OFFLINE; defaults to ONLINE")
        private String mode;
    }
}
