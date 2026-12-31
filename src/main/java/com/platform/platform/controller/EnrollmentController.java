package com.platform.platform.controller;

import com.platform.platform.Services.EnrollmentService;
import com.platform.platform.config.CustomUserDetails;
import com.platform.platform.entity.Enrollment;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** What a student is enrolled in, and marking a course finished. */
@RestController
@RequestMapping("/enrollments")
public class EnrollmentController {

    private final EnrollmentService enrollmentService;

    public EnrollmentController(EnrollmentService enrollmentService) {
        this.enrollmentService = enrollmentService;
    }

    @GetMapping("/mine")
    public ResponseEntity<List<Enrollment>> mine(Authentication auth) {
        CustomUserDetails me = (CustomUserDetails) auth.getPrincipal();
        return ResponseEntity.ok(enrollmentService.forStudent(me.getUserId()));
    }

    @PostMapping("/{courseId}/complete")
    public ResponseEntity<?> complete(@PathVariable Integer courseId, Authentication auth) {
        CustomUserDetails me = (CustomUserDetails) auth.getPrincipal();
        if (!"STUDENT".equals(me.getUserRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(enrollmentService.complete(me.getUserId(), courseId));
    }
}
