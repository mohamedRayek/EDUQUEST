package com.platform.platform.config;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

/**
 * Refuses to start a production deployment with a missing or shared secret.
 *
 * Development runs on a throwaway secret that is committed to the repository,
 * which is fine locally and fatal in production. Two things are checked there:
 * both secrets must be present, and they must differ, so a leaked JWT secret
 * cannot also sign media URLs (or the other way round).
 *
 * The rule itself lives in validate(...) so it can be tested without booting a
 * context with a deliberately broken configuration.
 */
@Component
public class ProductionSecretGuard {

    private final Environment environment;
    private final String jwtSecret;
    private final String mediaSecret;

    public ProductionSecretGuard(Environment environment,
                                 @Value("${app.jwt-secret:}") String jwtSecret,
                                 @Value("${app.media-secret:}") String mediaSecret) {
        this.environment = environment;
        this.jwtSecret = jwtSecret;
        this.mediaSecret = mediaSecret;
    }

    @PostConstruct
    void check() {
        boolean prod = environment.acceptsProfiles(Profiles.of("prod"));
        validate(prod, jwtSecret, mediaSecret);
    }

    /**
     * @param prod whether the production profile is active
     * @throws IllegalStateException with a message that says what to set
     */
    public static void validate(boolean prod, String jwtSecret, String mediaSecret) {
        if (!prod) {
            return;
        }
        if (jwtSecret == null || jwtSecret.isBlank()) {
            throw new IllegalStateException(
                    "JWT_SECRET is not set. Production refuses to start without a Base64-encoded "
                            + "64-byte secret. See README.md, \"Generate a JWT secret\".");
        }
        if (mediaSecret == null || mediaSecret.isBlank()) {
            throw new IllegalStateException(
                    "MEDIA_SECRET is not set. Production refuses to start without a separate "
                            + "secret for signing course media URLs.");
        }
        if (jwtSecret.equals(mediaSecret)) {
            throw new IllegalStateException(
                    "JWT_SECRET and MEDIA_SECRET are the same value. Use two different secrets: "
                            + "a leaked token secret must not also sign media links.");
        }
    }
}
