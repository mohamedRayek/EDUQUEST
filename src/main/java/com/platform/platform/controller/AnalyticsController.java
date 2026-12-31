package com.platform.platform.controller;

import com.platform.platform.Services.AnalyticsService;
import com.platform.platform.config.CustomUserDetails;
import com.platform.platform.entity.dto.TeacherAnalyticsDTO;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/** The series behind the instructor dashboard's charts. */
@RestController
@RequestMapping("/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/teacher/{teacherId}")
    public ResponseEntity<TeacherAnalyticsDTO> teacher(@PathVariable Integer teacherId, Authentication auth) {
        CustomUserDetails me = (CustomUserDetails) auth.getPrincipal();
        // Only an admin or that exact teacher. A student used to pass this check
        // because it only rejected other teachers.
        boolean admin = "ADMIN".equals(me.getUserRole());
        boolean self = "TEACHER".equals(me.getUserRole()) && teacherId.equals(me.getUserId());
        if (!admin && !self) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(analyticsService.teacherSummary(teacherId));
    }
}
