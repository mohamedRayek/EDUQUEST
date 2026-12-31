package com.platform.platform.controller;

import com.platform.platform.Services.LoginAttemptService;
import com.platform.platform.Services.TokenBlacklistService;
import com.platform.platform.config.CustomUserDetails;
import com.platform.platform.config.JwtGenerator;
import com.platform.platform.config.StrongPasswordPolicy;
import com.platform.platform.entity.Student;
import com.platform.platform.entity.Teacher;
import com.platform.platform.entity.dto.AuthRequest;
import com.platform.platform.entity.dto.AuthResponse;
import com.platform.platform.entity.dto.StudentRegistrationRequest;
import com.platform.platform.entity.dto.TeacherRegistrationRequest;
import com.platform.platform.repo.AdminRepository;
import com.platform.platform.repo.StudentRepository;
import com.platform.platform.repo.TeacherRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@Slf4j
public class AuthController {
    /** Set to true only when a reverse proxy you control sets X-Forwarded-For. */
    @org.springframework.beans.factory.annotation.Value("${app.trust-proxy:false}")
    private boolean trustProxy;


    private final AuthenticationManager authenticationManager;
    private final AdminRepository adminRepository;
    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtGenerator jwtGenerator;
    private final LoginAttemptService loginAttemptService;
    private final TokenBlacklistService tokenBlacklistService;

    @PostMapping("/register/student")
    public ResponseEntity<String> registerStudent(
            @Valid @RequestBody StudentRegistrationRequest request) {

        String email = normalizeEmail(request.getEmail());
        if (emailTaken(email)) {
            return new ResponseEntity<>("Email is already taken!", HttpStatus.BAD_REQUEST);
        }

        try {
            StrongPasswordPolicy.validatePassword(request.getPassword());
        } catch (IllegalArgumentException e) {
            return new ResponseEntity<>(e.getMessage(), HttpStatus.BAD_REQUEST);
        }

        Student student = new Student();
        student.setName(request.getName());
        student.setEmail(email);
        student.setPhone(request.getPhone());
        student.setLevel(request.getLevel());
        student.setPassword(passwordEncoder.encode(request.getPassword()));
        student.setRole("STUDENT");          // server decides the role, not the caller
        studentRepository.save(student);

        return new ResponseEntity<>("Student registered successfully!", HttpStatus.CREATED);
    }

    @PostMapping("/register/teacher")
    public ResponseEntity<String> registerTeacher(
            @Valid @RequestBody TeacherRegistrationRequest request) {

        String email = normalizeEmail(request.getEmail());
        if (emailTaken(email)) {
            return new ResponseEntity<>("Email is already taken!", HttpStatus.BAD_REQUEST);
        }

        try {
            StrongPasswordPolicy.validatePassword(request.getPassword());
        } catch (IllegalArgumentException e) {
            return new ResponseEntity<>(e.getMessage(), HttpStatus.BAD_REQUEST);
        }

        Teacher teacher = new Teacher();
        teacher.setName(request.getName());
        teacher.setEmail(email);
        teacher.setPhone(request.getPhone());
        teacher.setSubject(request.getSubject());
        teacher.setBio(request.getBio());
        teacher.setPassword(passwordEncoder.encode(request.getPassword()));
        teacher.setRole("TEACHER");          // server decides the role, not the caller
        teacher.setRate(0.0f);               // rating is earned, never supplied
        teacherRepository.save(teacher);

        return new ResponseEntity<>("Teacher registered successfully!", HttpStatus.CREATED);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody AuthRequest authRequest,
                                   HttpServletRequest httpRequest) {

        String email = normalizeEmail(authRequest.getEmail());
        String throttleKey = email + "|" + clientAddress(httpRequest);

        if (loginAttemptService.isBlocked(throttleKey)) {
            long minutes = Math.max(1, loginAttemptService.getLockMillis() / 60_000L);
            log.warn("Login blocked for {} after too many failures", email);
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of(
                            "error", "Too many failed login attempts. Try again in "
                                    + minutes + " minutes."));
        }

        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, authRequest.getPassword()));

            SecurityContextHolder.getContext().setAuthentication(authentication);
            loginAttemptService.loginSucceeded(throttleKey);

            CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
            String token = jwtGenerator.generateToken(authentication);

            return new ResponseEntity<>(
                    new AuthResponse(token, userDetails.getUserRole(), userDetails.getUserId()),
                    HttpStatus.OK);

        } catch (BadCredentialsException e) {
            loginAttemptService.loginFailed(throttleKey);
            log.info("Failed login for {}", email);
            return new ResponseEntity<>(HttpStatus.UNAUTHORIZED);

        } catch (Exception e) {
            // A broken token secret or a database problem is not "wrong password".
            log.error("Login error for {}", email, e);
            return new ResponseEntity<>(HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    /**
     * Revokes the bearer token in the request. New route, additive: it does not
     * change login or any existing response.
     */
    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(HttpServletRequest httpRequest) {
        String header = httpRequest.getHeader("Authorization");
        if (StringUtils.hasText(header) && header.startsWith("Bearer ")) {
            String token = header.substring(7);
            try {
                tokenBlacklistService.revoke(
                        jwtGenerator.getTokenId(token),
                        jwtGenerator.getExpiration(token));
            } catch (Exception e) {
                log.debug("Logout with an unusable token: {}", e.getMessage());
            }
        }
        return ResponseEntity.ok(Map.of("message", "Logged out"));
    }

    private boolean emailTaken(String email) {
        return adminRepository.existsByEmail(email)
                || teacherRepository.existsByEmail(email)
                || studentRepository.existsByEmail(email);
    }

    private String normalizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    /**
     * The address used for login throttling.
     *
     * X-Forwarded-For is written by the client and can name any address, so
     * trusting it lets an attacker rotate the key and never trip the lockout.
     * It is only read when the deployment says a proxy sits in front
     * (app.trust-proxy=true); otherwise the socket address is the truth.
     */
    private String clientAddress(HttpServletRequest request) {
        if (trustProxy) {
            String forwarded = request.getHeader("X-Forwarded-For");
            if (StringUtils.hasText(forwarded)) {
                return forwarded.split(",")[0].trim();
            }
        }
        return request.getRemoteAddr();
    }
}
