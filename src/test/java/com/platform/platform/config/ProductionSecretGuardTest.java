package com.platform.platform.config;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Production must not start on a missing or shared secret.
 *
 * Four cases, the three the review asked for plus the one that has to keep
 * working: missing JWT secret, missing media secret, identical values, and a
 * valid pair.
 */
class ProductionSecretGuardTest {

    private static final String JWT = "ZmFrZS1qd3Qtc2VjcmV0LWZvci10ZXN0cy1vbmx5LTEyMzQ1Njc4OTBhYmNkZWZnaGlqa2xtbm9wcXJzdHV2";
    private static final String MEDIA = "ZmFrZS1tZWRpYS1zZWNyZXQtZm9yLXRlc3RzLW9ubHktYWJjZGVmZ2hpamtsbW5vcHFyc3R1dnd4eXo=";

    @Test
    void productionRefusesToStartWithoutAJwtSecret() {
        assertThatThrownBy(() -> ProductionSecretGuard.validate(true, "", MEDIA))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT_SECRET");
    }

    @Test
    void productionRefusesToStartWithoutAMediaSecret() {
        assertThatThrownBy(() -> ProductionSecretGuard.validate(true, JWT, ""))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("MEDIA_SECRET");
    }

    @Test
    void productionRefusesToStartWhenBothSecretsAreTheSame() {
        assertThatThrownBy(() -> ProductionSecretGuard.validate(true, JWT, JWT))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("same value");
    }

    @Test
    void productionStartsWithTwoDifferentSecrets() {
        assertThatCode(() -> ProductionSecretGuard.validate(true, JWT, MEDIA))
                .doesNotThrowAnyException();
    }

    @Test
    void developmentIsNotSubjectToTheProductionRule() {
        assertThatCode(() -> ProductionSecretGuard.validate(false, "", ""))
                .doesNotThrowAnyException();
    }
}
