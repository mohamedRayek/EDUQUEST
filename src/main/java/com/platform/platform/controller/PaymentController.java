package com.platform.platform.controller;

import com.platform.platform.Services.EnrollmentService;
import com.platform.platform.config.CustomUserDetails;
import com.platform.platform.entity.Course;
import com.platform.platform.entity.Payment;
import com.platform.platform.repo.PaymentRepository;
import com.platform.platform.entity.dto.PaymentRequest;
import com.platform.platform.repo.CourseRepository;
import com.stripe.Stripe;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.exception.StripeException;
import com.stripe.model.Event;
import com.stripe.model.PaymentIntent;
import com.stripe.net.Webhook;
import com.stripe.param.PaymentIntentCreateParams;
import jakarta.annotation.PostConstruct;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/payments")
@Slf4j
public class PaymentController {

    private final CourseRepository courseRepository;
    private final EnrollmentService enrollmentService;
    private final PaymentRepository paymentRepository;

    @Value("${stripe.secret-key:}")
    private String stripeSecretKey;

    @Value("${stripe.webhook-secret:}")
    private String webhookSecret;

    @Value("${stripe.currency:EGP}")
    private String currency;

    public PaymentController(CourseRepository courseRepository,
                             EnrollmentService enrollmentService,
                             PaymentRepository paymentRepository) {
        this.courseRepository = courseRepository;
        this.enrollmentService = enrollmentService;
        this.paymentRepository = paymentRepository;
    }

    @PostConstruct
    public void init() {
        if (isConfigured(stripeSecretKey)) {
            Stripe.apiKey = stripeSecretKey;
        } else {
            log.warn("STRIPE_SECRET_KEY is not set: checkout will answer 503 until it is.");
        }
    }

    /**
     * Creates a payment intent for a course. The amount comes from the course
     * row, never from the request body: the browser cannot name its own price.
     */
    @PostMapping("/create-intent")
    public ResponseEntity<?> createPaymentIntent(
            @Valid @RequestBody PaymentRequest request,
            BindingResult bindingResult,
            Authentication authentication) {

        if (bindingResult.hasErrors()) {
            List<String> errors = bindingResult.getAllErrors().stream()
                    .map(e -> e.getDefaultMessage())
                    .collect(Collectors.toList());
            return ResponseEntity.badRequest().body(Map.of("errors", errors));
        }

        if (!isConfigured(stripeSecretKey)) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("error", "Payments are not configured on this server"));
        }

        if (authentication == null
                || !(authentication.getPrincipal() instanceof CustomUserDetails userDetails)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Sign in first"));
        }
        if (!"STUDENT".equals(userDetails.getUserRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "Only students can buy a course"));
        }

        Course course = courseRepository.findById(request.getCourseId()).orElse(null);
        if (course == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Course not found"));
        }

        long amountInPiasters = Math.round(course.getPrice() * 100.0);
        if (amountInPiasters <= 0) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "This course has no price set"));
        }

        try {
            PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
                    .setAmount(amountInPiasters)
                    .setCurrency(currency.toLowerCase(Locale.ROOT))
                    .setDescription(request.getDescription() != null
                            ? request.getDescription()
                            : "Course: " + course.getTitle())
                    .setAutomaticPaymentMethods(
                            PaymentIntentCreateParams.AutomaticPaymentMethods.builder()
                                    .setEnabled(true)
                                    .build())
                    .putMetadata("studentId", String.valueOf(userDetails.getUserId()))
                    .putMetadata("courseId", String.valueOf(course.getId()))
                    .build();

            PaymentIntent intent = PaymentIntent.create(params);

            return ResponseEntity.ok(Map.of(
                    "clientSecret", intent.getClientSecret(),
                    "paymentIntentId", intent.getId(),
                    "amount", amountInPiasters,
                    "currency", currency));

        } catch (StripeException e) {
            log.error("Stripe error during payment intent creation: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
                    "error", "Stripe processing failed",
                    "details", e.getMessage()));
        }
    }

    /**
     * Stripe webhook. Public route (see SecurityConfig) because Stripe has no
     * JWT; the signature is the authentication.
     */
    @PostMapping("/webhook")
    public ResponseEntity<String> handleWebhook(
            @RequestBody String payload,
            @RequestHeader(value = "Stripe-Signature", required = false) String sigHeader) {

        if (!isConfigured(webhookSecret)) {
            log.error("STRIPE_WEBHOOK_SECRET is not set: cannot verify webhooks");
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body("Webhook secret not configured");
        }
        if (sigHeader == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Missing signature");
        }

        Event event;
        try {
            event = Webhook.constructEvent(payload, sigHeader, webhookSecret);
        } catch (SignatureVerificationException e) {
            log.warn("Webhook signature verification failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Invalid signature");
        }

        switch (event.getType()) {
            case "payment_intent.succeeded" -> handleSuccessfulPayment(event);
            case "payment_intent.payment_failed" -> handleFailedPayment(event);
            default -> log.info("Unhandled event type: {}", event.getType());
        }

        return ResponseEntity.ok("Received");
    }

    private void handleSuccessfulPayment(Event event) {
        PaymentIntent intent = (PaymentIntent) event.getDataObjectDeserializer().getObject().orElse(null);
        if (intent == null) {
            log.error("payment_intent.succeeded without a readable PaymentIntent: {}", event.getId());
            return;
        }

        Map<String, String> metadata = intent.getMetadata();
        String studentId = metadata == null ? null : metadata.get("studentId");
        String courseId = metadata == null ? null : metadata.get("courseId");

        if (studentId == null || courseId == null) {
            log.error("Payment {} succeeded without studentId/courseId metadata", intent.getId());
            return;
        }

        try {
            recordPayment(intent, Integer.valueOf(studentId), Integer.valueOf(courseId));
            boolean enrolled = enrollmentService.enroll(Integer.valueOf(studentId), Integer.valueOf(courseId));
            log.info("Payment {} succeeded: student {} course {} ({})",
                    intent.getId(), studentId, courseId,
                    enrolled ? "enrolled now" : "already enrolled");
        } catch (Exception e) {
            // Stripe retries on a non-2xx, so let it retry by rethrowing would be
            // wrong here: the money is taken and the metadata is ours. Log loudly.
            log.error("Payment {} succeeded but enrolment failed for student {} course {}",
                    intent.getId(), studentId, courseId, e);
        }
    }

    /**
     * Writes the money row the instructor's dashboard reads. Amount comes from
     * Stripe's own intent, never from our request, and a retry of the same
     * intent does not double count.
     */
    private void recordPayment(PaymentIntent intent, Integer studentId, Integer courseId) {
        if (paymentRepository.findAll().stream().anyMatch(p -> intent.getId().equals(p.getStripeIntent()))) {
            return;
        }
        Course course = courseRepository.findById(courseId).orElse(null);
        Payment p = new Payment();
        p.setStudentId(studentId);
        p.setCourseId(courseId);
        p.setTeacherId(course != null && course.getTeacher() != null ? course.getTeacher().getId() : null);
        p.setAmount(intent.getAmount() == null ? 0 : intent.getAmount() / 100.0);
        p.setCurrency(intent.getCurrency() == null ? currency : intent.getCurrency().toUpperCase(Locale.ROOT));
        p.setStatus("SUCCEEDED");
        p.setStripeIntent(intent.getId());
        p.setCreatedAt(java.time.LocalDateTime.now());
        paymentRepository.save(p);
    }

    private void handleFailedPayment(Event event) {
        PaymentIntent intent = (PaymentIntent) event.getDataObjectDeserializer().getObject().orElse(null);
        if (intent == null) {
            return;
        }
        log.warn("Payment failed for intent: {} ({})", intent.getId(), intent.getLastPaymentError());
    }

    private boolean isConfigured(String value) {
        return value != null
                && !value.isBlank()
                && !value.equals("whsec_...")
                && !value.startsWith("your-");
    }
}
