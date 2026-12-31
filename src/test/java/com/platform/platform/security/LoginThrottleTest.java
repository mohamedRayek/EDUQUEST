package com.platform.platform.security;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Item 7: the login throttle cannot be sidestepped with a header.
 *
 * It used to key on the first X-Forwarded-For value, which the client writes,
 * so rotating that header gave an attacker a fresh bucket per attempt. With no
 * proxy configured the key is the socket address, so the same client is locked
 * out no matter what it claims in the header.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class LoginThrottleTest {

    @Autowired
    MockMvc mvc;

    @Test
    void forgedForwardedForDoesNotResetTheThrottle() throws Exception {
        String email = "nobody-" + System.nanoTime() + "@test.local";
        String body = "{\"email\":\"" + email + "\",\"password\":\"wrong-password\"}";

        for (int attempt = 1; attempt <= 5; attempt++) {
            // The outcome of each attempt is "not a token"; only the lockout below
            // is what this test asserts.
            mvc.perform(post("/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Forwarded-For", "203.0.113." + attempt)
                    .with(request -> { request.setRemoteAddr("198.51.100.7"); return request; })
                    .content(body));
        }

        // Sixth attempt, another fresh forged address: still blocked.
        mvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Forwarded-For", "203.0.113.99")
                        .with(request -> { request.setRemoteAddr("198.51.100.7"); return request; })
                        .content(body))
                .andExpect(status().isTooManyRequests());
    }
}
