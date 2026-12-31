package com.platform.platform.config;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Item 6 of the security review: no silent development secret in a deployment.
 *
 * The old application.properties defaulted the active profile to "dev", and
 * application-dev.properties carried a working JWT secret, so a deployment that
 * forgot to set JWT_SECRET still started with a secret that is public in git.
 */
class JwtSecretGuardTest {

    @Test
    void applicationPropertiesDoesNotDefaultToTheDevProfile() throws Exception {
        String props = new String(new ClassPathResource("application.properties")
                .getInputStream().readAllBytes(), StandardCharsets.UTF_8);

        assertThat(props)
                .as("a deployment must not fall back to the development profile")
                .doesNotContain("spring.profiles.default=dev");
    }

    @Test
    void theAppRefusesToStartWithoutASecret() {
        JwtGenerator generator = new JwtGenerator();
        ReflectionTestUtils.setField(generator, "jwtSecret", "");
        ReflectionTestUtils.setField(generator, "jwtExpirationMs", 3600000L);

        assertThatThrownBy(generator::init)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT secret");
    }

    @Test
    void aRealSecretStillStarts() {
        JwtGenerator generator = new JwtGenerator();
        ReflectionTestUtils.setField(generator, "jwtSecret",
                "VEVTVC1PTkxZLXRlc3Qtc2VjcmV0LWZvci1FZHVxdWVzdC11bml0LXRlc3RzLTEyMzQ1Njc4OTBhYmNkZWZnaGlqa2xtbm9wcXJzdHV2d3h5ejA=");
        ReflectionTestUtils.setField(generator, "jwtExpirationMs", 3600000L);

        generator.init();
        assertThat(generator.getExpirationMs()).isEqualTo(3600000L);
    }
}
