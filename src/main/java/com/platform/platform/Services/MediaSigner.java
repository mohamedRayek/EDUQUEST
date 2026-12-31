package com.platform.platform.Services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;

/**
 * Signs the URLs of paid media.
 *
 * Videos and course files are not reachable by guessing a path: a URL handed to
 * a viewer carries an expiry and an HMAC over the file name and that expiry. A
 * signed URL stops working when it expires, so a link forwarded to somebody
 * else is useless after a short window.
 *
 * Cover images are public and are not signed.
 */
@Service
public class MediaSigner {

    /** Ten minutes is long enough to load a lecture, short enough to limit sharing. */
    private static final long TTL_SECONDS = 600;

    private final byte[] key;

    public MediaSigner(@Value("${app.media-secret:}") String mediaSecret,
                       @Value("${app.jwt-secret:}") String jwtSecret) {
        // Development falls back to the JWT secret; production must supply its
        // own MEDIA_SECRET, which ProductionSecretGuard enforces at startup.
        String chosen = mediaSecret == null || mediaSecret.isBlank() ? jwtSecret : mediaSecret;
        this.key = chosen == null ? new byte[0] : chosen.getBytes(StandardCharsets.UTF_8);
    }

    public boolean configured() {
        return key.length > 0;
    }

    /** "/uploads/lesson1.mp4" -> "/uploads/lesson1.mp4?e=1700000000&s=..." */
    public String sign(String url) {
        if (url == null || !url.startsWith("/uploads/") || isImage(url) || !configured()) {
            return url;
        }
        long expires = System.currentTimeMillis() / 1000L + TTL_SECONDS;
        String name = url.substring("/uploads/".length());
        return url + "?e=" + expires + "&s=" + hmac(name, expires);
    }

    public boolean verify(String name, Long expires, String signature) {
        if (!configured() || name == null || expires == null || signature == null) {
            return false;
        }
        if (expires < System.currentTimeMillis() / 1000L) {
            return false;
        }
        byte[] expected = hmac(name, expires).getBytes(StandardCharsets.UTF_8);
        byte[] given = signature.getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(expected, given);
    }

    public boolean isImage(String url) {
        String lower = url.toLowerCase();
        return lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg")
                || lower.endsWith(".webp") || lower.endsWith(".gif") || lower.endsWith(".svg");
    }

    private String hmac(String name, long expires) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            byte[] out = mac.doFinal((name + "|" + expires).getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(out);
        } catch (Exception e) {
            throw new IllegalStateException("Could not sign media url", e);
        }
    }
}
