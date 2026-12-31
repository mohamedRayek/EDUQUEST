package com.platform.platform.Services;

import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Revoked-token (jti) list. Entries are dropped once the token would have
 * expired anyway, so the map cannot grow without bound.
 *
 * In-memory on purpose for now: it makes logout effective immediately on this
 * instance. A multi-instance deployment needs this in Redis or a DB table
 * (see README, "Known limits").
 */
@Service
public class TokenBlacklistService {

    private final Map<String, Long> revokedUntil = new ConcurrentHashMap<>();

    public void revoke(String tokenId, Date expiresAt) {
        if (tokenId == null) {
            return;
        }
        long until = expiresAt != null ? expiresAt.getTime() : System.currentTimeMillis();
        revokedUntil.put(tokenId, until);
        purgeExpired();
    }

    public boolean isRevoked(String tokenId) {
        if (tokenId == null) {
            return false;
        }
        Long until = revokedUntil.get(tokenId);
        if (until == null) {
            return false;
        }
        if (until < System.currentTimeMillis()) {
            revokedUntil.remove(tokenId);
            return false;
        }
        return true;
    }

    private void purgeExpired() {
        long now = System.currentTimeMillis();
        revokedUntil.entrySet().removeIf(e -> e.getValue() < now);
    }
}
