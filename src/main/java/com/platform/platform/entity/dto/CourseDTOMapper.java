package com.platform.platform.entity.dto;

import com.platform.platform.entity.Course;
import com.platform.platform.entity.File;
import com.platform.platform.entity.Image;
import com.platform.platform.entity.Video;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class CourseDTOMapper implements Function<Course, CourseDTO> {

    private final Function<Video, VideoDTO> videoDTOMapper;
    private final Function<Image, ImageDTO> imageDTOMapper;
    private final Function<File, FileDTO> fileDTOMapper;

    public CourseDTOMapper(
            Function<Video, VideoDTO> videoDTOMapper,
            Function<Image, ImageDTO> imageDTOMapper,
            Function<File, FileDTO> fileDTOMapper
    ) {
        this.videoDTOMapper = videoDTOMapper;
        this.imageDTOMapper = imageDTOMapper;
        this.fileDTOMapper = fileDTOMapper;
    }

    @Override
    public CourseDTO apply(Course course) {
        // A course with no media yet is normal: an empty list, not an NPE.
        List<VideoDTO> videos = course.getVideos() == null ? List.of()
                : course.getVideos().stream().map(videoDTOMapper).collect(Collectors.toList());
        List<ImageDTO> images = course.getImages() == null ? List.of()
                : course.getImages().stream().map(imageDTOMapper).collect(Collectors.toList());
        List<FileDTO> files = course.getFiles() == null ? List.of()
                : course.getFiles().stream().map(fileDTOMapper).collect(Collectors.toList());

        return new CourseDTO(
                course.getId(),
                course.getTitle(),
                course.getSubTitle(),
                course.getSubject(),
                course.getDescription(),
                course.getPrice(),
                course.getDiscount(),
                course.getDuration(),
                course.getLessonNumber(),
                course.getLevel(),
                course.getStudentNumber(),
                course.getRate(),
                course.getTeacher() == null ? null : course.getTeacher().getId(),
                course.getTeacher() == null ? null : course.getTeacher().getName(),
                course.getTeacher() == null ? null : course.getTeacher().getSubject(),
                course.getStudents() == null ? 0 : course.getStudents().size(),
                course.getMode(),
                images.isEmpty() ? null : images.get(0).url(),
                course.getGoals(),
                videos,
                images,
                files
        );
    }
}
