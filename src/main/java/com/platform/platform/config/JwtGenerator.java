package com.platform.platform.config;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.util.Base64;
import java.util.Date;
import java.util.UUID;

@Component
@Slf4j
public class JwtGenerator {

    /** HS512 needs at least 512 bits = 64 bytes of key material. */
    private static final int MIN_KEY_BYTES = 64;

    @Value("${app.jwt-secret}")
    private String jwtSecret;

    @Value("${app.jwt-expiration-ms}")
    private long jwtExpirationMs;

    private Key signingKey;

    /**
     * Fail at startup, with a message that says what to do, instead of throwing
     * on the first login attempt. The old placeholder secret
     * ("your-strong-secret-key-base64-encoded") is not valid Base64, so token
     * generation blew up and /auth/login answered 401 for everybody.
     */
    @PostConstruct
    void init() {
        if (jwtSecret == null || jwtSecret.isBlank()) {
            throw new IllegalStateException(
                    "JWT secret is not configured. Set the JWT_SECRET environment variable to a "
                            + "Base64-encoded 64-byte (512-bit) random value. See README.md, "
                            + "\"Generate a JWT secret\".");
        }

        byte[] keyBytes;
        try {
            keyBytes = Base64.getDecoder().decode(jwtSecret.trim());
        } catch (IllegalArgumentException e) {
            throw new IllegalStateException(
                    "JWT secret is not valid Base64. Set JWT_SECRET to a Base64-encoded 64-byte "
                            + "(512-bit) random value. See README.md, \"Generate a JWT secret\".", e);
        }

        if (keyBytes.length < MIN_KEY_BYTES) {
            throw new IllegalStateException(
                    "JWT secret is too short: " + keyBytes.length + " bytes, HS512 needs at least "
                            + MIN_KEY_BYTES + ". Set JWT_SECRET to a Base64-encoded 64-byte value. "
                            + "See README.md, \"Generate a JWT secret\".");
        }

        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        log.info("JWT signing key loaded ({} bytes, {} minute token lifetime)",
                keyBytes.length, jwtExpirationMs / 60000);
    }

    public String generateToken(Authentication authentication) {
        String username = authentication.getName();
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + jwtExpirationMs);

        return Jwts.builder()
                .setId(UUID.randomUUID().toString())          // jti: lets a token be revoked
                .setSubject(username)
                .claim("role", primaryRole(authentication))
                .setIssuedAt(now)
                .setExpiration(expiryDate)
                .signWith(signingKey, SignatureAlgorithm.HS512)
                .compact();
    }

    private String primaryRole(Authentication authentication) {
        if (authentication == null || authentication.getAuthorities() == null) {
            return "";
        }
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .filter(a -> a.startsWith("ROLE_"))
                .map(a -> a.substring("ROLE_".length()))
                .findFirst()
                .orElse("");
    }

    public String getUsernameFromToken(String token) {
        return parseClaims(token).getSubject();
    }

    public String getTokenId(String token) {
        return parseClaims(token).getId();
    }

    public Date getExpiration(String token) {
        return parseClaims(token).getExpiration();
    }

    public long getExpirationMs() {
        return jwtExpirationMs;
    }

    private Claims parseClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(signingKey)
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    public boolean validateToken(String token) {
        try {
            parseClaims(token);
            return true;
        } catch (Exception ex) {
            log.debug("Rejected JWT: {}", ex.getMessage());
            return false;
        }
    }
}
