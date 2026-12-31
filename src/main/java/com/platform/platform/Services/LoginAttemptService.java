package com.platform.platform.Services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Brute-force brake for /auth/login: after N failures for the same
 * email+address the pair is locked out for a cool-down window.
 *
 * In-memory, per instance. That is enough to stop a password-spraying script
 * against one node; a cluster needs a shared store (see README, "Known limits").
 */
@Service
public class LoginAttemptService {

    private final int maxAttempts;
    private final long lockMillis;

    private final Map<String, Attempt> attempts = new ConcurrentHashMap<>();

    public LoginAttemptService(@Value("${app.login.max-attempts:5}") int maxAttempts,
                               @Value("${app.login.lock-minutes:15}") long lockMinutes) {
        this.maxAttempts = maxAttempts;
        this.lockMillis = lockMinutes * 60_000L;
    }

    public boolean isBlocked(String key) {
        Attempt attempt = attempts.get(key);
        if (attempt == null) {
            return false;
        }
        if (attempt.lockedUntil > 0 && attempt.lockedUntil < System.currentTimeMillis()) {
            attempts.remove(key);
            return false;
        }
        return attempt.count >= maxAttempts;
    }

    public void loginFailed(String key) {
        Attempt attempt = attempts.computeIfAbsent(key, k -> new Attempt());
        synchronized (attempt) {
            attempt.count++;
            attempt.lastSeen = System.currentTimeMillis();
            if (attempt.count >= maxAttempts) {
                attempt.lockedUntil = System.currentTimeMillis() + lockMillis;
            }
        }
        if (attempts.size() > 10_000) {
            purgeStale();
        }
    }

    public void loginSucceeded(String key) {
        attempts.remove(key);
    }

    public int getMaxAttempts() {
        return maxAttempts;
    }

    public long getLockMillis() {
        return lockMillis;
    }

    private void purgeStale() {
        long cutoff = System.currentTimeMillis() - lockMillis;
        attempts.entrySet().removeIf(e -> e.getValue().lastSeen < cutoff);
    }

    private static final class Attempt {
        private int count;
        private long lastSeen = System.currentTimeMillis();
        private long lockedUntil;
    }
}
